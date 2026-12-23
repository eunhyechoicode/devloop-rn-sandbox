import type { SceneConstraints } from "../datasets/readDatasetFiles.js";
import { measureLength, type LengthLimit } from "./lengthLimit.js";
import { findWordForm } from "./findWordForm.js";
import { hasWholeWord } from "./hasWholeWord.js";


export enum Verdict {
  Pass = "pass",
  Fail = "fail",
}

export type RuleResult = { passed: boolean; reason: string };
export type ConstraintCheck = { verdict: Verdict; rules: RuleResult[] };

/**
 * Whether a generated text keeps its dataset item's colour and action and stays within its length
 * limit, with one short reason per rule. The action word matches its regular verb forms. `camera_moves` is not checked.
 */
export function keepsConstraints(output: string, constraints: Pick<SceneConstraints, "colour" | "action">, limit: LengthLimit): ConstraintCheck {
  const colour = constraints.colour.trim();
  const actionWord = constraints.action.trim().split(/\s+/)[0] ?? "";
  const length = measureLength(output, limit.unit);
  const colourFound = hasWholeWord(output, colour);
  const action = findWordForm(output, actionWord);
  const withinLimit = length <= limit.max;
  const rules: RuleResult[] = [
    { passed: colourFound, reason: `colour "${colour}" ${colourFound ? "found" : "missing"}` },
    { passed: action.found, reason: `action word "${actionWord}" ${action.found ? `found as "${action.form}"` : "missing"}` },
    { passed: withinLimit, reason: `${length} ${limit.unit}(s), ${withinLimit ? "within" : "over"} the limit of ${limit.max}` },
  ];
  return { verdict: rules.every((result) => result.passed) ? Verdict.Pass : Verdict.Fail, rules };
}
