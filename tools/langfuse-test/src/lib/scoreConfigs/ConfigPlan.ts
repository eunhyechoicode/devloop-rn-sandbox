import type { ScoreConfigDefinition } from "./ScoreConfigDefinition.js";

export enum ConfigAction {
  /** No config of this name exists in Langfuse, archived or not. */
  Create = "create",
  /** Every config of this name has the same data type, minimum and maximum. */
  Present = "present",
  /** A config of this name has other settings. Nothing is created while any mismatch remains. */
  Mismatch = "mismatch",
}

/** What the sync does for one definition. Notes never block; differences do. */
export type ConfigPlanEntry =
  | { action: ConfigAction.Create; definition: ScoreConfigDefinition }
  | { action: ConfigAction.Present; definition: ScoreConfigDefinition; notes: string[] }
  | { action: ConfigAction.Mismatch; definition: ScoreConfigDefinition; differences: string[] };
