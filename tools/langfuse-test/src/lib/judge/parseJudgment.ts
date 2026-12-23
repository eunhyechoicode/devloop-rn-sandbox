import type { Decisions } from "@google/genai";
import { QUALITY_LEVELS, QUALITY_QUESTION, YesNoQuestion } from "./judgeQuestions.js";

/** A yes/no answer is yes when its calibrated P(true) is at least this. */
const YES_FROM = 0.5;
const FIRST_SCORE = 1;

export type YesNo = { yes: boolean; confidence: number };
/** The judge's answer, parsed once: four yes/no answers and one quality level. */
export type VideoJudgment = { answers: Record<YesNoQuestion, YesNo>; level: number; levelConfidence: number; score: number };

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
