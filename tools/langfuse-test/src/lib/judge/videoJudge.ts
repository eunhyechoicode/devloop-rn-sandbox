import { readFileSync } from "node:fs";
import type { LangfuseClient } from "@langfuse/client";
import type { Decisions } from "@google/genai";
import { geminiUsage } from "../gemini/geminiUsage.js";
import { runStep } from "../observe/generation.js";
import { GenerationName } from "../observe/GenerationName.js";
import type { GenerationRef } from "../observe/GenerationRef.js";
import type { StepResult } from "../observe/StepResult.js";
import { ConfigDataType } from "../scoreConfigs/ScoreConfigDefinition.js";
import { ScoreName } from "../scores/ScoreName.js";
import { sendScore } from "../scores/writeScore.js";

export const JUDGE_MODEL = "gemini-decision-2";
/** Gemini takes inline media up to a 20 MB request; the video goes as base64, so its encoded size counts. */
const BYTES_PER_MB = 1_000_000;
const INLINE_REQUEST_MAX_MB = 20;
export const INLINE_REQUEST_MAX_BYTES = INLINE_REQUEST_MAX_MB * BYTES_PER_MB;
/** A yes/no answer is yes when its calibrated P(true) is at least this. */
const YES_FROM = 0.5;

export enum YesNoQuestion {
  Colours = "colours_match",
  Action = "action_matches",
  OneCameraMove = "one_camera_move",
  NoGlitches = "no_glitches",
}
const YES_NO_INSTRUCTIONS: Record<YesNoQuestion, string> = {
  [YesNoQuestion.Colours]: "Do the colours in the video match the colours the scene describes?",
  [YesNoQuestion.Action]: "Does the action in the video match the action the scene describes?",
  [YesNoQuestion.OneCameraMove]: "Does the video use exactly one camera move?",
  [YesNoQuestion.NoGlitches]: "Is the video free of visible glitches (warping, flicker, broken objects or bodies)?",
};
const QUALITY_QUESTION = "overall_quality";
/** Five levels; the API numbers them from 0, so the score is the level index + 1 (1 to 5). */
const QUALITY_LEVELS = ["poor", "weak", "acceptable", "good", "excellent"];
const FIRST_SCORE = 1;
const CONFIDENCE_DIGITS = 2;

export type YesNo = { yes: boolean; confidence: number };
/** The judge's answer, parsed once: four yes/no answers and one quality level. */
export type VideoJudgment = { answers: Record<YesNoQuestion, YesNo>; level: number; levelConfidence: number; score: number };
export type Decide = (request: Decisions.CreateDecisionRequest) => Promise<Decisions.CreateDecisionResponse>;

/** One call: the scene text, then the video inline at high media resolution, and the five questions. */
export function judgeRequest(scene: string, video: { base64: string; mime: string }): Decisions.CreateDecisionRequest {
  const yesNo = Object.entries(YES_NO_INSTRUCTIONS).map(([key, instructions]) => [key, { type: "noul" as const, instructions }]);
  return {
    model: JUDGE_MODEL,
    input: [{ type: "text", text: `Scene: ${scene}` }, { type: "video", data: video.base64, mime_type: video.mime, resolution: "high" }],
    questions: {
      ...Object.fromEntries(yesNo),
      [QUALITY_QUESTION]: { type: "score", instructions: "Rate the overall quality of the video as a shot of this scene.", criteria: QUALITY_LEVELS },
    },
  };
}

const inUnit = (value: unknown): value is number => typeof value === "number" && value >= 0 && value <= 1;

/** A blocked, missing or out-of-range answer throws: a failed judge, never a made-up score. */
export function parseJudgment(response: Decisions.CreateDecisionResponse): VideoJudgment {
  const blocked = response.prompt_feedback?.block_reason;
  if (blocked) throw new Error(`judge blocked: ${blocked}`);
  const answers = Object.fromEntries(Object.values(YesNoQuestion).map((key) => {
    const answer = response.answers?.[key];
    if (answer?.type !== "noul" || !inUnit(answer.noul) || !inUnit(answer.confidence)) throw new Error(`judge answer ${key} missing or out of range`);
    return [key, { yes: answer.noul >= YES_FROM, confidence: answer.confidence }];
  })) as Record<YesNoQuestion, YesNo>;
  const quality = response.answers?.[QUALITY_QUESTION];
  const level = quality?.type === "score" && inUnit(quality.confidence) ? topLevel(quality.probabilities) : undefined;
  if (level === undefined) throw new Error(`judge answer ${QUALITY_QUESTION} missing or out of range`);
  return { answers, level, levelConfidence: (quality as Decisions.ScoreAnswer).confidence, score: level + FIRST_SCORE };
}

/** The most probable level, only when the keys are exactly 0 to 4, each in [0, 1], and the winner is above 0. */
function topLevel(probabilities: Record<string, number>): number | undefined {
  const values = QUALITY_LEVELS.map((_level, index) => probabilities[String(index)]);
  if (Object.keys(probabilities).length !== QUALITY_LEVELS.length || !values.every(inUnit)) return undefined;
  const best = Math.max(...values);
  return best > 0 ? values.indexOf(best) : undefined;
}

/** The score comment: a model judgment, the four answers with confidence, the level. */
export function judgeComment(judgment: VideoJudgment): string {
  const answers = Object.entries(judgment.answers).map(([key, { yes, confidence }]) => `${key} ${yes ? "yes" : "no"} (${confidence.toFixed(CONFIDENCE_DIGITS)})`);
  return `model judgment by ${JUDGE_MODEL}: ${answers.join("; ")}; ${QUALITY_QUESTION} ${QUALITY_LEVELS[judgment.level]} (${judgment.levelConfidence.toFixed(CONFIDENCE_DIGITS)})`;
}

/** The judge call as a step result. Usage is read first: an unusable answer was still billed, so its error carries the usage. */
export async function decideJudgment(decide: Decide, scene: string, base64: string): Promise<StepResult<VideoJudgment>> {
  const response = await decide(judgeRequest(scene, { base64, mime: "video/mp4" }));
  const usage = geminiUsage(response.usage?.total_input_tokens, 0);
  try {
    const judgment = parseJudgment(response);
    return { value: judgment, output: judgment, usage };
  } catch (error) {
    throw Object.assign(error as Error, { usage });
  }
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
