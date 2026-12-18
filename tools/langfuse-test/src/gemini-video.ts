// 4. Gemini writes a video prompt (dynamic prompt), scored in the run (keeps_constraints, 60 words) →
//    Gemini Omni renders a short video → the file is saved under outputs/<run_id>/ and the whole run
//    is one trace. Paid. --mock calls no model: fixed prompt text and a fixed small video file.
import { randomUUID } from "node:crypto";
import { FIRST_USER_ARGUMENT } from "./lib/args/firstUserArgument.js";
import { MockFlag, parseMockArgs, RunMode, runTraceOptions } from "./lib/args/parseMockArgs.js";
import { TEXT_MODEL, VIDEO_MODEL } from "./lib/gemini/geminiModels.js";
import type { Video } from "./lib/gemini/geminiVideo.js";
import { mockText, type ModelCaller } from "./lib/gemini/mockText.js";
import { mockVideo } from "./lib/gemini/mockVideo.js";
import { langfuse } from "./lib/langfuse/langfuse.js";
import { generation, runStep, stepValue } from "./lib/observe/generation.js";
import { runScript } from "./lib/observe/runScript.js";
import type { StepResult } from "./lib/observe/StepResult.js";
import { trace } from "./lib/observe/trace.js";
import { mediaField } from "./lib/output/mediaField.js";
import { saveMetadata } from "./lib/output/saveMetadata.js";
import { saveVideo } from "./lib/output/saveVideo.js";
import { getPrompt } from "./lib/prompts/getPrompt.js";
import { sceneScoring, scoreTraceOutcome, type SceneScoring } from "./lib/scores/sceneScoring.js";
import { ScoreStepResult } from "./lib/scores/scoreStep.js";
import { SCENE, SHOT_ID } from "./sampleShot.js";

const SCRIPT = "gemini-video";
const RESOLUTION = process.env.GEMINI_VIDEO_RESOLUTION ?? "360p";
const DURATION = process.env.GEMINI_VIDEO_DURATION ?? "5s"; // the API default is 10s: twice the cost
const SHA256_PREVIEW_CHARS = 12;
const runId = randomUUID();
const input = { scene: SCENE, shot_id: SHOT_ID, run_id: runId };

/** The two model calls of a run: the paid Gemini ones, or the mocks. */
type Models = { text: ModelCaller; video: (prompt: string) => Promise<StepResult<Video>> };

runScript(async () => {
  const mode = parseMockArgs(SCRIPT, process.argv.slice(FIRST_USER_ARGUMENT));
  // Before any model call: the score config and the scene's constraints, from the dataset score-run reads.
  const scoring = await sceneScoring(langfuse.api, SHOT_ID, mode === RunMode.Mock ? MockFlag.Mock : undefined);
  const models = mode === RunMode.Mock ? { text: mockText, video: mockVideo } : await paidModels();
  await trace("shot-gemini-video", runTraceOptions(SCRIPT, mode, input), (traceId) => videoRun(models, scoring, traceId));
});

/** Loaded before the trace, so the first call's recorded latency does not include loading the client. */
async function paidModels(): Promise<Models> {
  const { geminiText } = await import("./lib/gemini/geminiText.js");
  const { geminiVideo } = await import("./lib/gemini/geminiVideo.js");
  return { text: geminiText, video: (prompt) => geminiVideo(VIDEO_MODEL, prompt, { resolution: RESOLUTION, duration: DURATION }) };
}

async function videoRun(models: Models, scoring: SceneScoring, traceId: string) {
  // Fixed prompt → text model → dynamic video prompt (kept only as trace data).
  const writer = await getPrompt("video-prompt-writer", { scene: SCENE });
  const attrs = { model: TEXT_MODEL, input: writer.text, prompt: writer.template, metadata: { label: writer.label } };
  const outcome = await runStep("write-video-prompt", attrs, () => models.text(TEXT_MODEL, writer.text));
  // Scored first, also a failed call (false, no output). A false score still renders; a failed score
  // step keeps the prompt and ends with exit 1 after the render and the save.
  if ((await scoreTraceOutcome(langfuse.api, outcome, scoring)) === ScoreStepResult.Failed) process.exitCode = 1;
  const videoPrompt = stepValue(outcome); // a failed model call throws its own error here: nothing is rendered
  console.log("video prompt:", videoPrompt);
  const file = await renderVideo(models, videoPrompt);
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
}

// Dynamic prompt → video model → local file, plus a copy in Langfuse media.
function renderVideo(models: Models, videoPrompt: string) {
  return generation(
    "render-video",
    { model: VIDEO_MODEL, input: videoPrompt, metadata: { prompt_source: "dynamic:write-video-prompt" } },
    async () => {
      const rendered = await models.video(videoPrompt);
      const file = saveVideo(runId, rendered.value);
      return { ...rendered, value: file, output: { file, video: mediaField(rendered.value, file.bytes) } };
    },
  );
}
