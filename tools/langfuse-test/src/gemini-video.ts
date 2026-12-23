// 4. Gemini writes a video prompt (dynamic prompt), scored in the run (keeps_constraints, 60 words) →
//    Gemini Omni renders a short video → the file is saved under outputs/<run_id>/ and checked with
//    ffprobe → gemini-decision-2 judges it (video_judge) → it waits for a hand score. The whole run is one trace. Paid. --mock calls no model: fixed prompt text and a fixed small video file.
import { randomUUID } from "node:crypto";
import { FIRST_USER_ARGUMENT } from "./lib/args/firstUserArgument.js";
import { MockFlag, parseMockArgs, RunMode, runTraceOptions } from "./lib/args/parseMockArgs.js";
import { TEXT_MODEL, VIDEO_MODEL } from "./lib/gemini/geminiModels.js";
import type { Video } from "./lib/gemini/geminiVideo.js";
import type { ModelCaller } from "./lib/gemini/geminiText.js";
import { mockText } from "./lib/gemini/mockText.js";
import { MOCK_VIDEO_REQUEST, mockDecide, mockVideo } from "./lib/gemini/mockVideo.js";
import type { Decide } from "./lib/judge/decideJudgment.js";
import { judgeVideo } from "./lib/judge/judgeVideo.js";
import { findScoreConfigId } from "./lib/scoreConfigs/findScoreConfigId.js";
import { ConfigDataType } from "./lib/scoreConfigs/ScoreConfigDefinition.js";
import { langfuse } from "./lib/langfuse/langfuse.js";
import { runStep, stepValue } from "./lib/observe/generation.js";
import { GenerationName } from "./lib/observe/GenerationName.js";
import { runScript } from "./lib/observe/runScript.js";
import type { StepResult } from "./lib/observe/StepResult.js";
import { trace } from "./lib/observe/trace.js";
import { mediaField } from "./lib/output/mediaField.js";
import { METADATA_FILE, saveMetadata } from "./lib/output/saveMetadata.js";
import { saveVideo } from "./lib/output/saveVideo.js";
import { trySave } from "./lib/output/trySave.js";
import { getPrompt } from "./lib/prompts/getPrompt.js";
import { sceneScoring, scoreTraceOutcome, type SceneScoring } from "./lib/scores/sceneScoring.js";
import { ScoreName } from "./lib/scores/ScoreName.js";
import { ScoreStepResult } from "./lib/scores/scoreStep.js";
import { checkVideoFile, recordFileCheck, type RequestedVideo } from "./lib/video/checkVideoFile.js";
import { requireFfprobe } from "./lib/video/ffprobe.js";
import { SCENE, SHOT_ID } from "./sampleShot.js";

const SCRIPT = "gemini-video";
const RESOLUTION = process.env.GEMINI_VIDEO_RESOLUTION ?? "360p";
const DURATION = process.env.GEMINI_VIDEO_DURATION ?? "5s"; // the API default is 10s: twice the cost
const SHA256_PREVIEW_CHARS = 12;
const runId = randomUUID();
const input = { scene: SCENE, shot_id: SHOT_ID, run_id: runId };

/** The two model calls of a run: the paid Gemini ones, or the mocks. */
type Models = { text: ModelCaller; video: (prompt: string) => Promise<StepResult<Video>>; decide: Decide };

/** What one run works with: its models, what it scores against, the judge's config and what the render is asked for. */
type VideoRun = { models: Models; scoring: SceneScoring; judgeConfigId: string; requested: RequestedVideo };

runScript(async () => {
  const mode = parseMockArgs(SCRIPT, process.argv.slice(FIRST_USER_ARGUMENT));
  await requireFfprobe(); // each saved video is checked with it: missing stops the run before any model call
  // Before any model call: the score config and the scene's constraints, from the dataset score-run reads.
  const scoring = await sceneScoring(langfuse.api, SHOT_ID, mode === RunMode.Mock ? MockFlag.Mock : undefined);
  const judgeConfig = await findScoreConfigId(langfuse.api, ScoreName.VideoJudge, ConfigDataType.Numeric);
  const isMock = mode === RunMode.Mock;
  if (isMock) console.log(`mock: the fixed video is ${MOCK_VIDEO_REQUEST.resolution}, ${MOCK_VIDEO_REQUEST.duration}; GEMINI_VIDEO_RESOLUTION and GEMINI_VIDEO_DURATION are not used`);
  const models = isMock ? { text: mockText, video: mockVideo, decide: mockDecide } : await paidModels();
  const run: VideoRun = { models, scoring, judgeConfigId: judgeConfig.id, requested: isMock ? MOCK_VIDEO_REQUEST : { resolution: RESOLUTION, duration: DURATION } };
  await trace("shot-gemini-video", runTraceOptions(SCRIPT, mode, input), (traceId) => videoRun(run, traceId));
});

/** Loaded before the trace, so the first call's recorded latency does not include loading the client. */
async function paidModels(): Promise<Models> {
  const { geminiText } = await import("./lib/gemini/geminiText.js");
  const { geminiVideo } = await import("./lib/gemini/geminiVideo.js");
  const { geminiDecide } = await import("./lib/gemini/geminiDecide.js");
  return { text: geminiText, decide: geminiDecide, video: (prompt) => geminiVideo(VIDEO_MODEL, prompt, { resolution: RESOLUTION, duration: DURATION }) };
}

/** Prompt, prompt score, render, save, file check, waiting line; the exit code from all that failed, at the end. */
async function videoRun(run: VideoRun, traceId: string) {
  const { writer, videoPrompt, scoreFailed } = await writeVideoPrompt(run);
  const rendered = await renderVideo(run.models, videoPrompt);
  const file = stepValue(rendered); // a failed render throws its own error: no file, nothing to check
  console.log(`saved ${file.path} (${file.bytes} bytes, sha256 ${file.sha256.slice(0, SHA256_PREVIEW_CHARS)}…)`);
  // A metadata write that fails is printed and counted; the check and the waiting line still run.
  const metadataSaved = trySave(METADATA_FILE, () => saveMetadata(runId, {
    trace_id: traceId,
    scene: SCENE,
    video_prompt: videoPrompt,
    writer_prompt: { name: writer.template.name, version: writer.template.version, label: writer.label },
    text_model: TEXT_MODEL,
    video_model: VIDEO_MODEL,
    resolution: run.requested.resolution,
    duration: run.requested.duration,
    file,
  }));
  const check = await checkVideoFile(file.path, run.requested);
  recordFileCheck(check);
  const judge = { decide: run.models.decide, api: langfuse.api, configId: run.judgeConfigId, scene: SCENE, videoPath: file.path, render: rendered.generation };
  const judged = await judgeVideo({ ...judge, hasVideoStream: check.measured?.hasVideo !== false }); // a failed judge is printed, never thrown
  console.log(`waiting for a hand score: ${ScoreName.HumanQuality} on ${GenerationName.RenderVideo} ${rendered.generation.observationId} in trace ${traceId}`);
  if (scoreFailed || !metadataSaved || !check.passed || !judged) process.exitCode = 1;
  return { path: file.path, bytes: file.bytes, sha256: file.sha256 };
}

/** Fixed prompt → text model → dynamic video prompt, scored right away (kept in the trace and the metadata file). */
async function writeVideoPrompt({ models, scoring }: VideoRun) {
  const writer = await getPrompt("video-prompt-writer", { scene: SCENE });
  const attrs = { model: TEXT_MODEL, input: writer.text, prompt: writer.template, metadata: { label: writer.label } };
  const outcome = await runStep(GenerationName.WriteVideoPrompt, attrs, () => models.text(TEXT_MODEL, writer.text));
  // Scored first, also a failed call (false, no output). A false score still renders.
  const scoreFailed = (await scoreTraceOutcome(langfuse.api, outcome, scoring)) === ScoreStepResult.Failed;
  const videoPrompt = stepValue(outcome); // a failed model call throws its own error here: nothing is rendered
  console.log("video prompt:", videoPrompt);
  return { writer, videoPrompt, scoreFailed };
}

// Dynamic prompt → video model → local file, plus a copy in Langfuse media.
function renderVideo(models: Models, videoPrompt: string) {
  return runStep(
    GenerationName.RenderVideo,
    { model: VIDEO_MODEL, input: videoPrompt, metadata: { prompt_source: `dynamic:${GenerationName.WriteVideoPrompt}` } },
    async () => {
      const rendered = await models.video(videoPrompt);
      const file = saveVideo(runId, rendered.value);
      return { ...rendered, value: file, output: { file, video: mediaField(rendered.value, file.bytes) } };
    },
  );
}
