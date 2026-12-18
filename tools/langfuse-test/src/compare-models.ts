// Compare Gemini text models on the same scenes and the same prompt version. One execution makes
// one Experiment run per model on the dataset, and every trace shares one session ID and the tags
// `compare-models` (`compare-models-mock` for --mock) + run ID. Default is a dry run; only --run pays.
// First: the settings file is read and shell LANGFUSE_* values are dropped before the Langfuse SDK loads.
import { flush } from "./lib/langfuse/otel.js";
import { randomBytes } from "node:crypto";
import type { TextPromptClient } from "@langfuse/client";
import { propagateAttributes, startObservation } from "@langfuse/tracing";
import { CHARACTERS_PER_TOKEN, estimateCost } from "./lib/compare/estimateCost.js";
import { CompareFlag, CompareMode, parseCompareArgs } from "./lib/compare/parseCompareArgs.js";
import { missingCallRows } from "./lib/compare/missingCallRows.js";
import { runEachModel } from "./lib/compare/runEachModel.js";
import { runStamp } from "./lib/compare/runStamp.js";
import { callRow, summaryTable, type CallRow } from "./lib/compare/summaryTable.js";
import { verifyExport, type Pair } from "./lib/compare/verifyExport.js";
import { FIRST_USER_ARGUMENT } from "./lib/args/firstUserArgument.js";
import { readPriceTable, type ModelEntry } from "./lib/cost/readPriceTable.js";
import { datasetItemBody } from "./lib/datasets/datasetItemBody.js";
import { datasetSuffix } from "./lib/datasets/datasetSuffix.js";
import { DATASET_SUFFIX_ENV } from "./lib/datasets/datasetSuffixEnv.js";
import { readDatasetFiles } from "./lib/datasets/readDatasetFiles.js";
import { SCENE_DATASET } from "./lib/datasets/sceneDataset.js";
import { serverDatasetName } from "./lib/datasets/serverDatasetName.js";
import { isNotFound } from "./lib/http/isNotFound.js";
import { stableJson } from "./lib/json/stableJson.js";
import { fetchObservations } from "./lib/langfuse/fetchObservations.js";
import { langfuse } from "./lib/langfuse/langfuse.js";
import { mockText, type ModelCaller } from "./lib/gemini/mockText.js";
import { runStep, type StepOutcome } from "./lib/observe/generation.js";
import { findScoreConfigId } from "./lib/scoreConfigs/findScoreConfigId.js";
import { ConfigDataType } from "./lib/scoreConfigs/ScoreConfigDefinition.js";
import { itemConstraints } from "./lib/scores/itemConstraints.js";
import { ScoreName } from "./lib/scores/ScoreName.js";
import { scoreStep, ScoreStepResult } from "./lib/scores/scoreStep.js";
import type { ItemConstraints } from "./lib/scores/sessionGenerations.js";
import { runScript } from "./lib/observe/runScript.js";
import { PromptLabel } from "./lib/prompts/PromptLabel.js";

const PROMPT = "shot-direction";
const LABEL = PromptLabel.Staging;
const DATASET = SCENE_DATASET;
const ESTIMATE_OUTPUT_TOKENS = 1500;
const ESTIMATE_USD_DECIMALS = 4;
const RUN_ID_RANDOM_BYTES = 2;

/** What each mode means for this script. */
const MODE_SETTINGS: Record<CompareMode, {
  /** LF_DATASET_SUFFIX must be set, so the run never lands on the real dataset. */
  requiresSuffix: boolean;
  runIdPrefix: string;
  tag: string;
  /** Left out for a dry run, which stops after the estimate. Loaded lazily: only --run loads the Gemini client. */
  loadModel?: () => Promise<ModelCaller>;
}> = {
  [CompareMode.Dry]: { requiresSuffix: false, runIdPrefix: "compare-", tag: "compare-models" },
  [CompareMode.Mock]: { requiresSuffix: true, runIdPrefix: "compare-mock-", tag: "compare-models-mock", loadModel: async () => mockText },
  [CompareMode.Run]: {
    requiresSuffix: false,
    runIdPrefix: "compare-",
    tag: "compare-models",
    loadModel: async () => (await import("./lib/gemini/geminiText.js")).geminiText,
  },
};

type ModeSettings = (typeof MODE_SETTINGS)[CompareMode];
type Dataset = Awaited<ReturnType<typeof langfuse.dataset.get>>;
type ExperimentItem = Parameters<Parameters<Dataset["runExperiment"]>[0]["task"]>[0];
/** What every step after the dataset check works on. */
type RunPlan = {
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
type Scoring = { configId: string; constraints: Map<string, ItemConstraints> };
type ScoredPlan = RunPlan & { scoring: Scoring };
/** What the model runs collect for the summary, the export check and the exit code. */
type RunRecords = { rows: CallRow[]; runNames: string[]; planned: Pair[]; scoreFailures: string[] };
/** What one model's run collects about its own items. */
type ItemSink = { rows: CallRow[]; failedCalls: string[]; attemptedScenes: string[]; scoreFailures: string[] };

runScript(async () => {
  const table = readPriceTable();
  const { mode, models } = parseCompareArgs(process.argv.slice(FIRST_USER_ARGUMENT), table.map((modelEntry) => modelEntry.id));
  const settings = MODE_SETTINGS[mode];
  const { datasetName, dataset } = await loadCheckedDataset(datasetSuffix(settings.requiresSuffix ? CompareFlag.Mock : undefined));
  const plan = await planRun(mode, models, settings, datasetName, dataset);
  printEstimate(plan, table);
  const loadModel = settings.loadModel;
  if (!loadModel) return printDryRunStop();
  const scoredPlan: ScoredPlan = { ...plan, scoring: await prepareScoring(dataset) };
  checkTracingIsOn();
  const callModel = await loadModel();
  const records: RunRecords = { rows: [], runNames: [], planned: [], scoreFailures: [] };
  const failed = await runEachModel(models, (model) => runOneModel(scoredPlan, callModel, model, records));
  printSummary(plan, records);
  const missing = await checkExport(plan.runId, records.planned);
  setExitCode(failed, missing, records.scoreFailures);
});

/** The dataset in Langfuse must match the YAML file exactly (active items only). */
async function loadCheckedDataset(suffix: string | undefined): Promise<{ datasetName: string; dataset: Dataset }> {
  const files = readDatasetFiles();
  const file = files.find((datasetFile) => datasetFile.name === DATASET);
  if (!file) throw new Error(`datasets/ has no ${DATASET} file`);
  const datasetName = serverDatasetName(DATASET, suffix, files.map((datasetFile) => datasetFile.name));
  const dataset = await langfuse.dataset.get(datasetName).catch((error) => {
    if (isNotFound(error)) return undefined;
    throw error;
  });
  const key = (item: { id: string; input?: unknown; expectedOutput?: unknown; metadata?: unknown }) =>
    stableJson([item.id, item.input, item.expectedOutput, item.metadata]);
  const wanted = file.items.map((item) => key(datasetItemBody(datasetName, item))).sort();
  if (!dataset || stableJson(dataset.items.map(key).sort()) !== stableJson(wanted)) {
    throw new Error(`Dataset ${datasetName} is missing or differs from datasets/${DATASET}.yaml: run npm run sync-datasets`);
  }
  return { datasetName, dataset };
}

/** One prompt version for every call. Mock runs are marked in the run ID and the tag. */
async function planRun(mode: CompareMode, models: string[], settings: ModeSettings, datasetName: string, dataset: Dataset): Promise<RunPlan> {
  const prompt = await langfuse.prompt.get(PROMPT, { label: LABEL, type: "text", cacheTtlSeconds: 0 });
  const runId = `${settings.runIdPrefix}${runStamp(new Date())}-${randomBytes(RUN_ID_RANDOM_BYTES).toString("hex")}`;
  const tags = [settings.tag, runId];
  const prompts = dataset.items.map((item) => compileFor(prompt, item));
  return { mode, models, datasetName, dataset, prompt, runId, tags, prompts };
}

function compileFor(prompt: TextPromptClient, item: { input?: unknown }): string {
  return prompt.compile({ scene: (item.input as { scene: string }).scene });
}

function printEstimate(plan: RunPlan, table: ModelEntry[]): void {
  const { mode, models, runId, datasetName, prompt, prompts } = plan;
  const estimate = estimateCost(table.filter((modelEntry) => models.includes(modelEntry.id)), prompts, ESTIMATE_OUTPUT_TOKENS);
  console.log(`mode ${mode} | run ${runId} | dataset ${datasetName} | prompt ${PROMPT} v${prompt.version} (${LABEL})`);
  console.log(`models ${models.join(", ")} | ${models.length} x ${prompts.length} scenes = ${models.length * prompts.length} calls, each once, no retry`);
  console.log(
    `estimate basis: input = prompt characters / ${CHARACTERS_PER_TOKEN}; output = an assumed ${ESTIMATE_OUTPUT_TOKENS} tokens per call, ` +
      "thinking included (an assumption, not a limit: no output cap is set)",
  );
  for (const modelEstimate of estimate.perModel) console.log(`  ${modelEstimate.model}: ${modelEstimate.usd === undefined ? "no price" : `$${modelEstimate.usd.toFixed(ESTIMATE_USD_DECIMALS)}`}`);
  const excluded = estimate.excluded.length ? ` (excludes ${estimate.excluded.join(", ")}: no price)` : "";
  console.log(`  total: $${estimate.total.toFixed(ESTIMATE_USD_DECIMALS)}${excluded}`);
}

function printDryRunStop(): void {
  console.log(`dry run: no model call, nothing written. Use ${CompareFlag.Mock} (with ${DATASET_SUFFIX_ENV}) or ${CompareFlag.Run}.`);
}

function checkTracingIsOn(): void {
  // Tracing must be on before the first call; this probe span is never ended, so never sent.
  if (!startObservation("compare-preflight").otelSpan.isRecording()) {
    throw new Error("Tracing is off (no span is recorded): stopping before any model call");
  }
}

/** Before the first model call: the score config and every item's constraints, so a gap stops the run first. */
async function prepareScoring(dataset: Dataset): Promise<Scoring> {
  const config = await findScoreConfigId(langfuse.api, ScoreName.KeepsConstraints, ConfigDataType.Boolean);
  const constraints = new Map(dataset.items.map((item) => [item.id, itemConstraints(item.id, item.expectedOutput)]));
  return { configId: config.id, constraints };
}

/** One Experiment run of one model over every dataset item. */
async function runOneModel(plan: ScoredPlan, callModel: ModelCaller, model: string, records: RunRecords) {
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
    task: (item) => runOneItem(plan, callModel, model, item, sink),
  });
  // An item whose step rejected has no row yet: it gets a failed row with nothing made up. An item
  // that never reached runStep (skipped, or failed before it) gets none.
  for (const row of missingCallRows(model, sink.attemptedScenes, records.rows)) records.rows.push(row);
  const returned = result.itemResults.map((itemResult) => (itemResult.item as { id: string }).id);
  return { planned: dataset.items.map((item) => item.id), returned, failedCalls: sink.failedCalls };
}

/** One model call on one dataset item, traced in the run's session, then its score step. */
function runOneItem(plan: ScoredPlan, callModel: ModelCaller, model: string, item: ExperimentItem, sink: ItemSink) {
  const { prompt, runId, tags, mode } = plan;
  return propagateAttributes({ sessionId: runId, tags, traceName: "compare-models" }, async () => {
    const input = compileFor(prompt, item);
    const scene = sceneOf(item);
    const attrs = { model, input, prompt, metadata: { label: LABEL, run_id: runId, mode } };
    sink.attemptedScenes.push(scene);
    const outcome = await runStep("draft-gemini", attrs, () => callModel(model, input));
    await scoreItem(plan, item, outcome, sink);
    sink.rows.push(callRow(model, scene, outcome));
    if (outcome.ok) return outcome.value;
    // The runner counts the item as failed only when the task throws; it logs only the message.
    sink.failedCalls.push((item as { id: string }).id);
    throw outcome.error;
  });
}

/** The in-run score step for one item's generation (a failed call scores false: no output). Never throws. */
async function scoreItem(plan: ScoredPlan, item: ExperimentItem, outcome: StepOutcome<string>, sink: ItemSink): Promise<void> {
  const { id: itemId, expectedOutput } = item as { id: string; expectedOutput?: unknown };
  const constraints = plan.scoring.constraints.get(itemId) ?? itemConstraints(itemId, expectedOutput);
  const finished = { name: outcome.name, generation: outcome.generation, output: outcome.ok ? outcome.value : undefined, itemId, constraints };
  const result = await scoreStep(langfuse.api, finished, plan.scoring.configId, `npm run score-run -- --session ${plan.runId} --run`);
  if (result === ScoreStepResult.Failed) sink.scoreFailures.push(itemId);
}

/** The scene shown in a row: the item's shot id. */
function sceneOf(item: { metadata?: unknown }): string {
  return String((item.metadata as { shot_id?: string })?.shot_id);
}

function printSummary(plan: RunPlan, records: RunRecords): void {
  for (const line of summaryTable(records.rows)) console.log(line);
  console.log(`session ${plan.runId} | tags ${plan.tags.join(", ")} | runs: ${records.runNames.join(", ")}`);
}

/** Every planned pair must be in Langfuse: item span + generation under it. Calls are never repeated. */
async function checkExport(runId: string, planned: Pair[]): Promise<string[]> {
  await flush();
  const fetchObs = () => fetchObservations(langfuse.api, { sessionId: runId }, "core,basic,model,metadata");
  const missing = await verifyExport(fetchObs, planned);
  for (const problem of missing) console.error(`export check: ${problem} (calls are not repeated)`);
  return missing;
}

function setExitCode(failed: string[], missing: string[], scoreFailures: string[]): void {
  if (failed.length) console.error(`failed models: ${failed.join(", ")}`);
  if (scoreFailures.length) console.error(`score step failed for ${scoreFailures.length} item run(s); run the retry command above`);
  if (failed.length || missing.length || scoreFailures.length) process.exitCode = 1;
}
