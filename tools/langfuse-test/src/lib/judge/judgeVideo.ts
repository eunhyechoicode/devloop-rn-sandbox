import { readFileSync } from "node:fs";
import type { LangfuseClient } from "@langfuse/client";
import { runStep } from "../observe/generation.js";
import { GenerationName } from "../observe/GenerationName.js";
import type { GenerationRef } from "../observe/GenerationRef.js";
import { ConfigDataType } from "../scoreConfigs/ScoreConfigDefinition.js";
import { ScoreName } from "../scores/ScoreName.js";
import { sendScore } from "../scores/writeScore.js";
import { decideJudgment, type Decide } from "./decideJudgment.js";
import { QUALITY_LEVELS, QUALITY_QUESTION } from "./judgeQuestions.js";
import { JUDGE_MODEL } from "./judgeRequest.js";
import type { VideoJudgment } from "./parseJudgment.js";

/** Gemini takes inline media up to a 20 MB request; the video goes as base64, so its encoded size counts. */
const BYTES_PER_MB = 1_000_000;
const INLINE_REQUEST_MAX_MB = 20;
export const INLINE_REQUEST_MAX_BYTES = INLINE_REQUEST_MAX_MB * BYTES_PER_MB;
const CONFIDENCE_DIGITS = 2;

/** The score comment: a model judgment, the four answers with confidence, the level. */
export function judgeComment(judgment: VideoJudgment): string {
  const answers = Object.entries(judgment.answers).map(([key, { yes, confidence }]) => `${key} ${yes ? "yes" : "no"} (${confidence.toFixed(CONFIDENCE_DIGITS)})`);
  return `model judgment by ${JUDGE_MODEL}: ${answers.join("; ")}; ${QUALITY_QUESTION} ${QUALITY_LEVELS[judgment.level]} (${judgment.levelConfidence.toFixed(CONFIDENCE_DIGITS)})`;
}

/** What the judge step needs: the call, where to write, the saved video and the render it scores. */
export type JudgeRun = {
  decide: Decide; api: Pick<LangfuseClient["api"], "scores">; configId: string; scene: string; videoPath: string; render: GenerationRef;
  /** From the file check: false skips the judge, so no paid call is made on a file that is not a video. */
  hasVideoStream: boolean;
};

/** Judge one saved video and write video_judge on render-video. False when the judge failed; never throws. */
export async function judgeVideo(run: JudgeRun): Promise<boolean> {
  if (!run.hasVideoStream) return (console.log("judge skipped: the file check found no video stream"), true);
  const base64 = readBase64(run.videoPath);
  if (base64 instanceof Error) return failed(`video not read: ${base64.message}`);
  if (base64.length > INLINE_REQUEST_MAX_BYTES) return failed(`the video is ${base64.length} bytes as base64, over the inline limit of ${INLINE_REQUEST_MAX_BYTES}`);
  const outcome = await runStep(GenerationName.JudgeVideo, { model: JUDGE_MODEL, input: run.scene }, () => decideJudgment(run.decide, run.scene, base64));
  if (!outcome.ok) return failed(outcome.error instanceof Error ? outcome.error.message : String(outcome.error));
  try {
    const comment = judgeComment(outcome.value);
    await sendScore(run.api, run.render, { name: ScoreName.VideoJudge, value: outcome.value.score, dataType: ConfigDataType.Numeric, comment }, run.configId);
    console.log(`judge ${ScoreName.VideoJudge} | ${run.render.observationId} | ${outcome.value.score} | ${comment}`);
    return true;
  } catch (error) {
    return failed(`score not written: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function readBase64(path: string): string | Error {
  try {
    return readFileSync(path).toString("base64");
  } catch (error) {
    return error instanceof Error ? error : new Error(String(error));
  }
}

const failed = (reason: string) => (console.error(`judge failed: ${reason}`), false);
