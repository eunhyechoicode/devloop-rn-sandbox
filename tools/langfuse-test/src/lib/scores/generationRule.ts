import { GenerationName } from "../observe/GenerationName.js";
import { SHOT_TEXT_LIMIT, VIDEO_PROMPT_LIMIT, type LengthLimit } from "./lengthLimit.js";
import { ScoreName } from "./ScoreName.js";

/** What happens to a generation, chosen by its name: which score with which length limit, or why it is skipped. */
export type GenerationRule = { score: ScoreName; length: LengthLimit } | { skip: string };

export const NO_RULE_REASON = "no rule for this generation name";

/**
 * The one table of generation names: draft-gemini and write-video-prompt are scored; every other name is skipped. A
 * Map, so a name like "constructor" or "__proto__" finds no inherited entry.
 */
const RULES = new Map<string, GenerationRule>([
  [GenerationName.DraftGemini, { score: ScoreName.KeepsConstraints, length: SHOT_TEXT_LIMIT }],
  [GenerationName.WriteVideoPrompt, { score: ScoreName.KeepsConstraints, length: VIDEO_PROMPT_LIMIT }],
  [GenerationName.MockScript, { skip: "fixed mock text from the smoke script" }],
  [GenerationName.RenderVideo, { skip: "a video: judged in the gemini-video run, then scored by hand" }],
  [GenerationName.JudgeVideo, { skip: "the video judge's own call, made only in the gemini-video run" }],
]);

export function generationRule(name: string): GenerationRule {
  return RULES.get(name) ?? { skip: NO_RULE_REASON };
}
