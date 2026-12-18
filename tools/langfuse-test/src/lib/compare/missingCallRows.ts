import type { CallRow } from "./summaryTable.js";

/** The error of a row whose step ended without an outcome. */
export const NO_OUTCOME_ERROR = "no outcome: the step failed before it could report";

/**
 * Failed rows for the scenes of one model's run that reached runStep but have no row, because the step
 * rejected instead of returning an outcome. Time, tokens and cost stay unset: nothing about the call is known.
 */
export function missingCallRows(model: string, attemptedScenes: string[], rows: CallRow[]): CallRow[] {
  const reported = new Set(rows.filter((row) => row.model === model).map((row) => row.scene));
  return attemptedScenes.filter((scene) => !reported.has(scene)).map((scene) => ({ model, scene, error: NO_OUTCOME_ERROR }));
}
