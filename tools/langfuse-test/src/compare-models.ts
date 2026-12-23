// Compare Gemini text models on the same scenes and the same prompt version. One execution makes
// one Experiment run per model on the dataset, and every trace shares one session ID and the tags
// `compare-models` (`compare-models-mock` for --mock) + run ID. Default is a dry run; only --run pays.
// First: the settings file is read and shell LANGFUSE_* values are dropped before the Langfuse SDK loads.
import "./lib/langfuse/otel.js";
import { startObservation } from "@langfuse/tracing";
import { checkExport } from "./lib/compare/checkExport.js";
import { loadCheckedDataset } from "./lib/compare/loadCheckedDataset.js";
import { CompareFlag, CompareMode, parseCompareArgs } from "./lib/compare/parseCompareArgs.js";
import { planRun } from "./lib/compare/planRun.js";
import { printEstimate } from "./lib/compare/printEstimate.js";
import { runEachModel } from "./lib/compare/runEachModel.js";
import { runOneModel } from "./lib/compare/runOneModel.js";
import type { Dataset, ModeSettings, RunPlan, RunRecords, ScoredPlan, Scoring } from "./lib/compare/RunPlan.js";
import { summaryTable } from "./lib/compare/summaryTable.js";
import { FIRST_USER_ARGUMENT } from "./lib/args/firstUserArgument.js";
import { readPriceTable } from "./lib/cost/readPriceTable.js";
import { datasetSuffix } from "./lib/datasets/datasetSuffix.js";
import { DATASET_SUFFIX_ENV } from "./lib/datasets/datasetSuffixEnv.js";
import { langfuse } from "./lib/langfuse/langfuse.js";
import { mockText } from "./lib/gemini/mockText.js";
import { findScoreConfigId } from "./lib/scoreConfigs/findScoreConfigId.js";
import { ConfigDataType } from "./lib/scoreConfigs/ScoreConfigDefinition.js";
import { itemConstraints } from "./lib/scores/itemConstraints.js";
import { ScoreName } from "./lib/scores/ScoreName.js";
import { runScript } from "./lib/observe/runScript.js";

/** What each mode means for this script. */
const MODE_SETTINGS: Record<CompareMode, ModeSettings> = {
  [CompareMode.Dry]: { requiresSuffix: false, runIdPrefix: "compare-", tag: "compare-models" },
  [CompareMode.Mock]: { requiresSuffix: true, runIdPrefix: "compare-mock-", tag: "compare-models-mock", loadModel: async () => mockText },
  [CompareMode.Run]: {
    requiresSuffix: false,
    runIdPrefix: "compare-",
    tag: "compare-models",
    loadModel: async () => (await import("./lib/gemini/geminiText.js")).geminiText,
  },
};

runScript(async () => {
  const table = readPriceTable().filter((modelEntry) => modelEntry.compared);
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

function printSummary(plan: RunPlan, records: RunRecords): void {
  for (const line of summaryTable(records.rows)) console.log(line);
  console.log(`session ${plan.runId} | tags ${plan.tags.join(", ")} | runs: ${records.runNames.join(", ")}`);
}

function setExitCode(failed: string[], missing: string[], scoreFailures: string[]): void {
  if (failed.length) console.error(`failed models: ${failed.join(", ")}`);
  if (scoreFailures.length) console.error(`score step failed for ${scoreFailures.length} item run(s); run the retry command above`);
  if (failed.length || missing.length || scoreFailures.length) process.exitCode = 1;
}
