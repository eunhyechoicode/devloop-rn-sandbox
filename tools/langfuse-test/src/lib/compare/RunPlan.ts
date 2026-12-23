import type { TextPromptClient } from "@langfuse/client";
import type { ModelCaller } from "../gemini/mockText.js";
import type { langfuse } from "../langfuse/langfuse.js";
import type { ItemConstraints } from "../scores/sessionGenerations.js";
import type { CompareMode } from "./parseCompareArgs.js";
import type { CallRow } from "./summaryTable.js";
import type { Pair } from "./verifyExport.js";

export type ModeSettings = {
  /** LF_DATASET_SUFFIX must be set, so the run never lands on the real dataset. */
  requiresSuffix: boolean;
  runIdPrefix: string;
  tag: string;
  /** Left out for a dry run, which stops after the estimate. Loaded lazily: only --run loads the Gemini client. */
  loadModel?: () => Promise<ModelCaller>;
};
export type Dataset = Awaited<ReturnType<typeof langfuse.dataset.get>>;
/** What every step after the dataset check works on. */
export type RunPlan = {
  mode: CompareMode;
  models: string[];
  datasetName: string;
  dataset: Dataset;
  prompt: TextPromptClient;
  runId: string;
  tags: string[];
  prompts: string[];
};
/** What the in-run score step needs, ready before the first model call. */
export type Scoring = { configId: string; constraints: Map<string, ItemConstraints> };
export type ScoredPlan = RunPlan & { scoring: Scoring };
/** What the model runs collect for the summary, the export check and the exit code. */
export type RunRecords = { rows: CallRow[]; runNames: string[]; planned: Pair[]; scoreFailures: string[] };
