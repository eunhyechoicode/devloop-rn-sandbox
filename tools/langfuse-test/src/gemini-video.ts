// Step 6: Gemini writes a video prompt (dynamic prompt), Gemini Omni renders a short video,
// the file is saved locally under outputs/<run_id>/, and the whole run is one trace.
import { config } from "./env.js";
import { shutdown } from "./instrumentation.js";
import { GoogleGenAI } from "@google/genai";
import { LangfuseClient } from "@langfuse/client";
import {
  getActiveTraceId,
  propagateAttributes,
  startActiveObservation,
  startObservation,
} from "@langfuse/tracing";
import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const TEXT_MODEL = process.env.GEMINI_TEXT_MODEL ?? "gemini-3.8-flash";
const VIDEO_MODEL = process.env.GEMINI_VIDEO_MODEL ?? "gemini-omni-1.2-flash";
const RESOLUTION = process.env.GEMINI_VIDEO_RESOLUTION ?? "360p";
const DURATION = process.env.GEMINI_VIDEO_DURATION ?? "5s"; // default is 10s, which doubles the cost
const LABEL = process.env.LF_PROMPT_LABEL ?? "staging";
// Videos up to this size are also uploaded to Langfuse so they play in the UI.
const MEDIA_MAX_BYTES = Number(process.env.LF_MEDIA_MAX_BYTES ?? 10 * 1024 * 1024);
const SCENE = "비가 그친 골목. 붉은 우산을 든 인물이 물웅덩이 앞에 멈춘다.";
const OUT_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "outputs");

async function main() {
  if (!config.geminiApiKey) throw new Error(`GEMINI_API_KEY is missing in ${config.envFile}`);
  const langfuse = new LangfuseClient({
    baseUrl: config.baseUrl,
    publicKey: config.publicKey,
    secretKey: config.secretKey,
  });
  const ai = new GoogleGenAI({ apiKey: config.geminiApiKey, apiVersion: "v1beta" }); // Interactions API is v1beta-only

  const template = await langfuse.prompt.get("video-prompt-writer", { label: LABEL, type: "text" });
  const writerPrompt = template.compile({ scene: SCENE });
  const runId = randomUUID();
  const outDir = join(OUT_ROOT, runId);

  await startActiveObservation("shot-gemini-video", async (root) => {
    await propagateAttributes({ sessionId: "demo-ep01", tags: ["gemini-video"] }, async () => {
      const traceId = getActiveTraceId();
      root.update({ input: { scene: SCENE, shot_id: "sh012", run_id: runId } });
      console.log("trace_id", traceId);

      // 1. Fixed prompt → Gemini text → dynamic video prompt.
      const g1 = startObservation(
        "write-video-prompt",
        { model: TEXT_MODEL, input: writerPrompt, prompt: template, metadata: { label: LABEL } },
        { asType: "generation" },
      );
      let videoPrompt: string;
      try {
        const res = await ai.models.generateContent({ model: TEXT_MODEL, contents: writerPrompt });
        videoPrompt = res.text?.trim() ?? "";
        if (!videoPrompt) throw new Error("No text in response");
        const u = res.usageMetadata;
        const usage: Record<string, number> = {};
        if (u?.promptTokenCount != null) usage.input = u.promptTokenCount;
        if (u?.candidatesTokenCount != null)
          usage.output = u.candidatesTokenCount + (u.thoughtsTokenCount ?? 0);
        g1.update({ output: videoPrompt, usageDetails: usage });
      } catch (err) {
        g1.update({ level: "ERROR", statusMessage: err instanceof Error ? err.name : "Error" });
        root.update({ output: { status: "failed", step: "write-video-prompt" } });
        throw err;
      } finally {
        g1.end();
      }
      console.log("video prompt:", videoPrompt);

      // 2. Dynamic prompt → Gemini Omni → mp4 (base64 in the response).
      const g2 = startObservation(
        "render-video",
        {
          model: VIDEO_MODEL,
          input: videoPrompt,
          metadata: { resolution: RESOLUTION, duration: DURATION, prompt_source: "dynamic:write-video-prompt" },
        },
        { asType: "generation" },
      );
      try {
        const started = Date.now();
        const interaction = await ai.interactions.create({
          model: VIDEO_MODEL,
          input: videoPrompt,
          response_format: { type: "video", resolution: RESOLUTION, duration: DURATION },
        });
        const data = interaction.output_video?.data;
        if (!data) throw new Error(`No video in response (status ${interaction.status})`);
        const mime = interaction.output_video?.mime_type ?? "video/mp4";
        const bytes = Buffer.from(data, "base64");
        const sha256 = createHash("sha256").update(bytes).digest("hex");

        mkdirSync(outDir, { recursive: true });
        const videoPath = join(outDir, "video.mp4");
        writeFileSync(videoPath, bytes);
        const meta = {
          run_id: runId,
          trace_id: traceId,
          scene: SCENE,
          video_prompt: videoPrompt,
          writer_prompt: { name: template.name, version: template.version, label: LABEL },
          text_model: TEXT_MODEL,
          video_model: VIDEO_MODEL,
          resolution: RESOLUTION,
          duration: DURATION,
          file: { path: videoPath, mime, bytes: bytes.length, sha256 },
          seconds: (Date.now() - started) / 1000,
          usage: interaction.usage ?? null,
          created_at: new Date().toISOString(),
        };
        writeFileSync(join(outDir, "metadata.json"), JSON.stringify(meta, null, 2));

        const u = interaction.usage;
        const usage: Record<string, number> = {};
        if (u?.total_input_tokens != null) usage.input = u.total_input_tokens;
        if (u?.total_output_tokens != null) usage.output = u.total_output_tokens;
        const uploadable = bytes.length <= MEDIA_MAX_BYTES;
        g2.update({
          // A data URI is extracted by the span processor and uploaded as Langfuse media.
          output: {
            file: meta.file,
            video: uploadable ? `data:${mime};base64,${data}` : "skipped: larger than LF_MEDIA_MAX_BYTES",
          },
          usageDetails: usage,
          metadata: { resolution: RESOLUTION, seconds: meta.seconds, status: interaction.status },
        });
        root.update({ output: { status: "ok", path: videoPath, bytes: bytes.length, sha256 } });
        console.log(`saved ${videoPath} (${bytes.length} bytes, sha256 ${sha256.slice(0, 12)}…)`);
      } catch (err) {
        g2.update({ level: "ERROR", statusMessage: err instanceof Error ? err.message.slice(0, 200) : "Error" });
        root.update({ output: { status: "failed", step: "render-video" } });
        throw err;
      } finally {
        g2.end();
      }
    });
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(shutdown);
