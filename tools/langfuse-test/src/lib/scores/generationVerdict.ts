import { keepsConstraints, Verdict } from "./keepsConstraints.js";
import type { SessionGeneration } from "./sessionGenerations.js";

/** Joins the per-rule reasons in the score comment. */
const REASON_SEPARATOR = "; ";
export const NO_OUTPUT_COMMENT = "no output text: the generation failed or returned nothing";

/** The keeps_constraints verdict of a generation and its comment. A generation without output text fails. */
export function generationVerdict(generation: Pick<SessionGeneration, "output" | "constraints" | "lengthLimit">): { verdict: Verdict; comment: string } {
  if (!generation.output?.trim()) return { verdict: Verdict.Fail, comment: NO_OUTPUT_COMMENT };
  const check = keepsConstraints(generation.output, generation.constraints, generation.lengthLimit);
  return { verdict: check.verdict, comment: check.rules.map((result) => result.reason).join(REASON_SEPARATOR) };
}
