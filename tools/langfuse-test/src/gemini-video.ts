// 4. Gemini writes a video prompt (dynamic prompt) → Gemini Omni renders a short video →
//    the file is saved under outputs/<run_id>/ and the whole run is one trace. Paid.
import { randomUUID } from "node:crypto";
import { TEXT_MODEL, VIDEO_MODEL } from "./lib/gemini/geminiModels.js";
import { geminiText } from "./lib/gemini/geminiText.js";
import { geminiVideo } from "./lib/gemini/geminiVideo.js";
import { generation } from "./lib/observe/generation.js";
import { runScript } from "./lib/observe/runScript.js";
import { trace } from "./lib/observe/trace.js";
import { mediaField } from "./lib/output/mediaField.js";
import { saveMetadata } from "./lib/output/saveMetadata.js";
import { saveVideo } from "./lib/output/saveVideo.js";
import { getPrompt } from "./lib/prompts/getPrompt.js";
import { SCENE, SHOT_ID } from "./sampleShot.js";

const RESOLUTION = process.env.GEMINI_VIDEO_RESOLUTION ?? "360p";
const DURATION = process.env.GEMINI_VIDEO_DURATION ?? "5s"; // the API default is 10s: twice the cost
const SHA256_PREVIEW_CHARS = 12;
const runId = randomUUID();
const input = { scene: SCENE, shot_id: SHOT_ID, run_id: runId };

runScript(() =>
  trace("shot-gemini-video", { tags: ["gemini-video"], input }, async (traceId) => {
    // Fixed prompt → text model → dynamic video prompt (kept only as trace data).
    const writer = await getPrompt("video-prompt-writer", { scene: SCENE });
    const videoPrompt = await generation(
      "write-video-prompt",
      { model: TEXT_MODEL, input: writer.text, prompt: writer.template, metadata: { label: writer.label } },
      () => geminiText(TEXT_MODEL, writer.text),
    );
    console.log("video prompt:", videoPrompt);

    const file = await renderVideo(videoPrompt);
    console.log(`saved ${file.path} (${file.bytes} bytes, sha256 ${file.sha256.slice(0, SHA256_PREVIEW_CHARS)}…)`);

    saveMetadata(runId, {
      trace_id: traceId,
      scene: SCENE,
      video_prompt: videoPrompt,
      writer_prompt: { name: writer.template.name, version: writer.template.version, label: writer.label },
      text_model: TEXT_MODEL,
      video_model: VIDEO_MODEL,
      resolution: RESOLUTION,
      duration: DURATION,
      file,
    });
    return { path: file.path, bytes: file.bytes, sha256: file.sha256 };
  }),
);

// Dynamic prompt → video model → local file, plus a copy in Langfuse media.
function renderVideo(videoPrompt: string) {
  return generation(
    "render-video",
    { model: VIDEO_MODEL, input: videoPrompt, metadata: { prompt_source: "dynamic:write-video-prompt" } },
    async () => {
      const rendered = await geminiVideo(VIDEO_MODEL, videoPrompt, { resolution: RESOLUTION, duration: DURATION });
      const file = saveVideo(runId, rendered.value);
      return { ...rendered, value: file, output: { file, video: mediaField(rendered.value, file.bytes) } };
    },
  );
}
