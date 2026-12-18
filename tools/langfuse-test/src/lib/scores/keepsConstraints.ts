import type { SceneConstraints } from "../datasets/readDatasetFiles.js";
import { LengthUnit, measureLength, SHOT_TEXT_LIMIT, type LengthLimit } from "./lengthLimit.js";
import { findWordForm } from "./findWordForm.js";
import { hasWholeWord } from "./hasWholeWord.js";


export enum Verdict {
  Pass = "pass",
  Fail = "fail",
}

export enum ConstraintRule {
  Colour = "colour",
  Action = "action",
  Sentences = "sentences",
  Words = "words",
}

const LENGTH_RULE: Record<LengthUnit, ConstraintRule> = { [LengthUnit.Sentence]: ConstraintRule.Sentences, [LengthUnit.Word]: ConstraintRule.Words };

export type RuleResult = { rule: ConstraintRule; passed: boolean; reason: string };
export type ConstraintCheck = { verdict: Verdict; rules: RuleResult[] };

/**
 * Whether a generated text keeps its dataset item's colour and action and stays within its length
 * limit (two sentences for shot text unless given), with one short reason per rule. The action word matches its regular verb forms. `camera_moves` is not checked.
 */
export function keepsConstraints(output: string, constraints: Pick<SceneConstraints, "colour" | "action">, limit: LengthLimit = SHOT_TEXT_LIMIT): ConstraintCheck {
  const colour = constraints.colour.trim();
  const actionWord = constraints.action.trim().split(/\s+/)[0] ?? "";
  const length = measureLength(output, limit.unit);
  const colourFound = hasWholeWord(output, colour);
  const action = findWordForm(output, actionWord);
  const withinLimit = length <= limit.max;
  const rules: RuleResult[] = [
    { rule: ConstraintRule.Colour, passed: colourFound, reason: `colour "${colour}" ${colourFound ? "found" : "missing"}` },
    { rule: ConstraintRule.Action, passed: action.found, reason: `action word "${actionWord}" ${action.found ? `found as "${action.form}"` : "missing"}` },
    { rule: LENGTH_RULE[limit.unit], passed: withinLimit, reason: `${length} ${limit.unit}(s), ${withinLimit ? "within" : "over"} the limit of ${limit.max}` },
  ];
  return { verdict: rules.every((result) => result.passed) ? Verdict.Pass : Verdict.Fail, rules };
}
