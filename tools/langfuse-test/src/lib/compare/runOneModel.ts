import { propagateAttributes } from "@langfuse/tracing";
import type { ModelCaller } from "../gemini/geminiText.js";
import { langfuse } from "../langfuse/langfuse.js";
import { ScoreFlag, scoreRetryCommand } from "../scores/parseScoreArgs.js";
import { compileFor, LABEL, PROMPT } from "./comparePrompt.js";
import { missingCallRows } from "./missingCallRows.js";
import type { Dataset, RunRecords, ScoredPlan } from "./RunPlan.js";
import { runStamp } from "./runStamp.js";
import { scoredItemTask, type ItemSink } from "./scoredItemTask.js";

type ExperimentItem = Parameters<Parameters<Dataset["runExperiment"]>[0]["task"]>[0];

/** One Experiment run of one model over every dataset item. */
export async function runOneModel(plan: ScoredPlan, callModel: ModelCaller, model: string, records: RunRecords) {
  const { dataset, prompt, runId, mode } = plan;
  const runName = `${PROMPT}-v${prompt.version}-${model}-${runStamp(new Date())}`;
  records.runNames.push(runName);
  // One push per item, not push(...list): a spread of a very large list throws RangeError.
  for (const item of dataset.items) records.planned.push({ model, runName, itemId: item.id });
  const sink: ItemSink = { rows: records.rows, failedCalls: [], attemptedScenes: [], scoreFailures: records.scoreFailures };
  const result = await dataset.runExperiment({
    name: `compare-models ${model}`,
    runName,
    metadata: { run_id: runId, model, prompt_version: prompt.version, mode },
    maxConcurrency: 1, // sequential; the runner never retries a failed item
    task: (item) => runOneItem(plan, callModel, { model, runName }, item, sink),
  });
  // An item whose step rejected has no row yet: it gets a failed row with nothing made up. An item
  // that never reached runStep (skipped, or failed before it) gets none.
  for (const row of missingCallRows(model, sink.attemptedScenes, records.rows)) records.rows.push(row);
  const returned = result.itemResults.map((itemResult) => (itemResult.item as { id: string }).id);
  return { planned: dataset.items.map((item) => item.id), returned, failedCalls: sink.failedCalls };
}

/** One model call on one dataset item, traced in the run's session, then its score step. */
function runOneItem(plan: ScoredPlan, callModel: ModelCaller, run: { model: string; runName: string }, item: ExperimentItem, sink: ItemSink) {
  const { prompt, runId, tags, mode, scoring } = plan;
  const itemId = (item as { id: string }).id;
  return propagateAttributes({ sessionId: runId, tags, traceName: "compare-models" }, () => {
    const input = compileFor(prompt, item);
    const itemRun = {
      ...run, itemId, scene: sceneOf(item), constraints: scoring.constraints.get(itemId), configId: scoring.configId,
      attrs: { model: run.model, input, prompt, metadata: { label: LABEL, run_id: runId, mode } },
      retry: scoreRetryCommand(ScoreFlag.Session, runId),
    };
    return scoredItemTask(langfuse.api, itemRun, () => callModel(run.model, input), sink);
  });
}

/** The scene shown in a row: the item's shot id. */
function sceneOf(item: { metadata?: unknown }): string {
  return String((item.metadata as { shot_id?: string })?.shot_id);
}
