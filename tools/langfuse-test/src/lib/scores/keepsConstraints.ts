import type { SceneConstraints } from "../datasets/readDatasetFiles.js";
import { countSentences } from "./countSentences.js";
import { findWordForm } from "./findWordForm.js";
import { hasWholeWord } from "./hasWholeWord.js";

/** A shot direction may have at most this many sentences. */
export const MAX_SENTENCES = 2;

export enum Verdict {
  Pass = "pass",
  Fail = "fail",
}

export enum ConstraintRule {
  Colour = "colour",
  Action = "action",
  Sentences = "sentences",
}

export type RuleResult = { rule: ConstraintRule; passed: boolean; reason: string };
export type ConstraintCheck = { verdict: Verdict; rules: RuleResult[] };

/**
 * Whether a generated shot text keeps its dataset item's colour and action and stays within
 * MAX_SENTENCES, with one short reason per rule. The action word matches its regular verb forms. `camera_moves` is not checked.
 */
export function keepsConstraints(output: string, constraints: Pick<SceneConstraints, "colour" | "action">): ConstraintCheck {
  const colour = constraints.colour.trim();
  const actionWord = constraints.action.trim().split(/\s+/)[0] ?? "";
  const sentences = countSentences(output);
  const colourFound = hasWholeWord(output, colour);
  const action = findWordForm(output, actionWord);
  const withinLimit = sentences <= MAX_SENTENCES;
  const rules: RuleResult[] = [
    { rule: ConstraintRule.Colour, passed: colourFound, reason: `colour "${colour}" ${colourFound ? "found" : "missing"}` },
    { rule: ConstraintRule.Action, passed: action.found, reason: `action word "${actionWord}" ${action.found ? `found as "${action.form}"` : "missing"}` },
    {
      rule: ConstraintRule.Sentences,
      passed: withinLimit,
      reason: `${sentences} sentence(s), ${withinLimit ? "within" : "over"} the limit of ${MAX_SENTENCES}`,
    },
  ];
  return { verdict: rules.every((result) => result.passed) ? Verdict.Pass : Verdict.Fail, rules };
}
