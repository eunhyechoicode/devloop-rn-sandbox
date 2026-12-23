import type { LangfuseClient } from "@langfuse/client";
import { updateActiveObservation, type LangfuseGenerationAttributes } from "@langfuse/tracing";
import { runStep } from "../observe/generation.js";
import { GenerationName } from "../observe/GenerationName.js";
import type { StepResult } from "../observe/StepResult.js";
import { scoreOutcome, ScoreStepResult } from "../scores/scoreStep.js";
import type { ItemConstraints } from "../scores/sessionGenerations.js";
import { callRow, type CallRow } from "./summaryTable.js";

/** One item of one model's experiment run, as the item task needs it. */
export type ItemRun = {
  itemId: string;
  scene: string;
  model: string;
  runName: string;
  attrs: LangfuseGenerationAttributes;
  /** Undefined only if the dataset changed after the check: a failed score step, not a throw. */
  constraints: ItemConstraints | undefined;
  configId: string;
  retry: string;
};
/** What one model's run collects about its own items. */
export type ItemSink = { rows: CallRow[]; failedCalls: string[]; attemptedScenes: string[]; scoreFailures: string[] };
/** The metadata the experiment runner puts on the item span only after the task resolves. */
type ItemSpanMetadata = { dataset_item_id: string; experiment_run_name: string };

/**
 * The item task: mark the item span first (the runner sets these only when the task does not throw,
 * and score-run --session and the export check need them), one model call, its score step, then the
 * value or the model's error. The score step never throws.
 */
export async function scoredItemTask(
  api: Pick<LangfuseClient["api"], "scores">,
  run: ItemRun,
  callModel: () => Promise<StepResult<string>>,
  sink: ItemSink,
  markItemSpan: (metadata: ItemSpanMetadata) => void = (metadata) => updateActiveObservation({ metadata }),
): Promise<string> {
  markItemSpan({ dataset_item_id: run.itemId, experiment_run_name: run.runName });
  sink.attemptedScenes.push(run.scene);
  const outcome = await runStep(GenerationName.DraftGemini, run.attrs, callModel);
  const { itemId, constraints } = run;
  if (!constraints) console.error(`score step failed for ${itemId}: no constraints for this item. Retry: ${run.retry}`);
  const result = constraints ? await scoreOutcome(api, outcome, { itemId, constraints }, run.configId, run.retry) : ScoreStepResult.Failed;
  if (result === ScoreStepResult.Failed) sink.scoreFailures.push(run.itemId);
  sink.rows.push(callRow(run.model, run.scene, outcome));
  if (outcome.ok) return outcome.value;
  // The runner counts the item as failed only when the task throws; it logs only the message.
  sink.failedCalls.push(run.itemId);
  throw outcome.error;
}
