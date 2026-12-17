// Step 5: fetch the staging prompt, fill {{scene}}, call a Gemini text model, trace it.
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
import { randomUUID } from "node:crypto";

const MODEL = process.env.GEMINI_TEXT_MODEL ?? "gemini-3.8-flash";
const LABEL = process.env.LF_PROMPT_LABEL ?? "staging";
const SCENE = "비가 그친 골목. 붉은 우산을 든 인물이 물웅덩이 앞에 멈춘다.";

async function main() {
  if (!config.geminiApiKey) throw new Error(`GEMINI_API_KEY is missing in ${config.envFile}`);
  const langfuse = new LangfuseClient({
    baseUrl: config.baseUrl,
    publicKey: config.publicKey,
    secretKey: config.secretKey,
  });
  const ai = new GoogleGenAI({ apiKey: config.geminiApiKey });

  // Fail rather than fall back: a run must not mix prompt versions (guide section 5).
  const template = await langfuse.prompt.get("shot-direction", { label: LABEL, type: "text" });
  const prompt = template.compile({ scene: SCENE });
  const runId = randomUUID();

  await startActiveObservation("shot-gemini-text", async (root) => {
    await propagateAttributes({ sessionId: "demo-ep01", tags: ["gemini-text"] }, async () => {
      root.update({ input: { scene: SCENE, shot_id: "sh012", run_id: runId } });
      console.log("trace_id", getActiveTraceId());

      const g = startObservation(
        "draft-gemini",
        { model: MODEL, input: prompt, prompt: template, metadata: { label: LABEL } },
        { asType: "generation" },
      );
      try {
        const res = await ai.models.generateContent({ model: MODEL, contents: prompt });
        const text = res.text;
        if (!text) throw new Error("No text in response");
        const u = res.usageMetadata;
        const usage: Record<string, number> = {};
        if (u?.promptTokenCount != null) usage.input = u.promptTokenCount;
        if (u?.candidatesTokenCount != null)
          usage.output = u.candidatesTokenCount + (u.thoughtsTokenCount ?? 0);
        g.update({
          output: text,
          usageDetails: usage,
          metadata: { label: LABEL, returned_model: res.modelVersion ?? MODEL },
        });
        root.update({ output: { status: "ok" } });
        console.log(`prompt v${template.version} → ${text}`);
      } catch (err) {
        g.update({ level: "ERROR", statusMessage: err instanceof Error ? err.name : "Error" });
        root.update({ output: { status: "failed" } });
        throw err;
      } finally {
        g.end();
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
