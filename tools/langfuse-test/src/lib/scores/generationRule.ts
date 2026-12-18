import { ScoreName } from "./ScoreName.js";

/** What happens to a generation, chosen by its name. */
export type GenerationRule = { score: ScoreName } | { skip: string };

export const NO_RULE_REASON = "no rule for this generation name";

/** The one table of generation names: only draft-gemini is scored; every other name is skipped. */
const RULES: Record<string, GenerationRule> = {
  "draft-gemini": { score: ScoreName.KeepsConstraints },
  "mock-script": { skip: "fixed mock text from the smoke script" },
  "render-video": { skip: "a video, scored by hand" },
};

export function generationRule(name: string): GenerationRule {
  return RULES[name] ?? { skip: NO_RULE_REASON };
}
