// Compare Gemini text models on the same scenes and the same prompt version. One execution makes
// one Experiment run per model on the dataset, and every trace shares one session ID and the tags
// `compare-models` (`compare-models-mock` for --mock) + run ID. Default is a dry run; only --run pays.
import { randomBytes } from "node:crypto";
import { propagateAttributes, startObservation } from "@langfuse/tracing";
import { CHARACTERS_PER_TOKEN, estimateCost } from "./lib/compare/estimateCost.js";
import { CompareFlag, CompareMode, parseCompareArgs } from "./lib/compare/parseCompareArgs.js";
import { runEachModel } from "./lib/compare/runEachModel.js";
import { runStamp } from "./lib/compare/runStamp.js";
import { summaryTable, type CallRow } from "./lib/compare/summaryTable.js";
import { verifyExport, type Obs, type Pair } from "./lib/compare/verifyExport.js";
import { costFromUsage } from "./lib/cost/costFromUsage.js";
import { readPriceTable } from "./lib/cost/readPriceTable.js";
import { datasetItemBody } from "./lib/datasets/datasetItemBody.js";
import { DATASET_SUFFIX_ENV } from "./lib/datasets/datasetSuffixEnv.js";
import { readDatasetFiles } from "./lib/datasets/readDatasetFiles.js";
import { serverDatasetName } from "./lib/datasets/serverDatasetName.js";
import { isNotFound } from "./lib/http/isNotFound.js";
import { stableJson } from "./lib/json/stableJson.js";
import { langfuse } from "./lib/langfuse/langfuse.js";
import { flush } from "./lib/langfuse/otel.js";
import { generation } from "./lib/observe/generation.js";
import { runScript } from "./lib/observe/runScript.js";
import type { StepResult } from "./lib/observe/StepResult.js";
import { PromptLabel } from "./lib/prompts/PromptLabel.js";

const PROMPT = "shot-direction";
const LABEL = PromptLabel.Staging;
const DATASET = "shot-scenes";
const ESTIMATE_OUTPUT_TOKENS = 1500;
const ESTIMATE_USD_DECIMALS = 4;
/** process.argv holds node and the script path before the user's arguments. */
const FIRST_USER_ARGUMENT = 2;
const RUN_ID_RANDOM_BYTES = 2;
const ROW_ERROR_MAX_CHARS = 80;
const OBSERVATION_FETCH_LIMIT = 1000;
const MOCK_INPUT_TOKENS = 120;
const MOCK_OUTPUT_TOKENS = 80;

type ModelCaller = (model: string, prompt: string) => Promise<StepResult<string>>;

const mockModel: ModelCaller = async (_model, prompt) => {
  const text = `Mock shot for a ${prompt.length}-character prompt. The camera pushes in slowly.`;
  return { value: text, output: text, usage: { input: MOCK_INPUT_TOKENS, output: MOCK_OUTPUT_TOKENS } };
};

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
  [CompareMode.Mock]: { requiresSuffix: true, runIdPrefix: "compare-mock-", tag: "compare-models-mock", loadModel: async () => mockModel },
  [CompareMode.Run]: {
    requiresSuffix: false,
    runIdPrefix: "compare-",
    tag: "compare-models",
    loadModel: async () => (await import("./lib/gemini/geminiText.js")).geminiText,
  },
};

runScript(async () => {
  const table = readPriceTable();
  const { mode, models } = parseCompareArgs(process.argv.slice(FIRST_USER_ARGUMENT), table.map((modelEntry) => modelEntry.id));
  const settings = MODE_SETTINGS[mode];
  const suffix = process.env[DATASET_SUFFIX_ENV];
  if (settings.requiresSuffix && suffix === undefined) {
    throw new Error(`${CompareFlag.Mock} needs ${DATASET_SUFFIX_ENV} (e.g. -test), so mock runs never land on the real dataset`);
  }

  // The dataset in Langfuse must match the YAML file exactly (active items only).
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

  // One prompt version for every call. Mock runs are marked in the run ID and the tag.
  const prompt = await langfuse.prompt.get(PROMPT, { label: LABEL, type: "text", cacheTtlSeconds: 0 });
  const runId = `${settings.runIdPrefix}${runStamp(new Date())}-${randomBytes(RUN_ID_RANDOM_BYTES).toString("hex")}`;
  const tags = [settings.tag, runId];
  const prompts = dataset.items.map((item) => prompt.compile({ scene: (item.input as { scene: string }).scene }));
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
  const loadModel = settings.loadModel;
  if (!loadModel) {
    console.log(`dry run: no model call, nothing written. Use ${CompareFlag.Mock} (with ${DATASET_SUFFIX_ENV}) or ${CompareFlag.Run}.`);
    return;
  }
  // Tracing must be on before the first call; this probe span is never ended, so never sent.
  if (!startObservation("compare-preflight").otelSpan.isRecording()) {
    throw new Error("Tracing is off (no span is recorded): stopping before any model call");
  }

  const callModel = await loadModel();
  const rows: CallRow[] = [];
  const runNames: string[] = [];
  const planned: Pair[] = [];
  const failed = await runEachModel(models, async (model) => {
    const runName = `${PROMPT}-v${prompt.version}-${model}-${runStamp(new Date())}`;
    runNames.push(runName);
    planned.push(...dataset.items.map((item) => ({ model, runName, itemId: item.id })));
    const price = table.find((modelEntry) => modelEntry.id === model)?.price;
    const failedCalls: string[] = [];
    const result = await dataset.runExperiment({
      name: `compare-models ${model}`,
      runName,
      metadata: { run_id: runId, model, prompt_version: prompt.version, mode },
      maxConcurrency: 1, // sequential; the runner never retries a failed item
      task: (item) =>
        propagateAttributes({ sessionId: runId, tags, traceName: "compare-models" }, async () => {
          const input = prompt.compile({ scene: (item.input as { scene: string }).scene });
          const row: CallRow = { model, scene: String((item.metadata as { shot_id?: string })?.shot_id), ms: 0 };
          rows.push(row);
          const started = Date.now();
          try {
            const attrs = { model, input, prompt, metadata: { label: LABEL, run_id: runId, mode } };
            return await generation("draft-gemini", attrs, async () => {
              const stepResult = await callModel(model, input);
              Object.assign(row, { usage: stepResult.usage, text: stepResult.value });
              return stepResult;
            });
          } catch (error) {
            failedCalls.push((item as { id: string }).id);
            row.usage = (error as { usage?: Record<string, number> }).usage ?? row.usage;
            row.error = error instanceof Error ? error.message.slice(0, ROW_ERROR_MAX_CHARS) : "Error";
            throw error;
          } finally {
            row.cost = costFromUsage(price, row.usage);
            row.ms = Date.now() - started;
          }
        }),
    });
    const returned = result.itemResults.map((itemResult) => (itemResult.item as { id: string }).id);
    return { planned: dataset.items.map((item) => item.id), returned, failedCalls };
  });

  for (const line of summaryTable(rows)) console.log(line);
  console.log(`session ${runId} | tags ${tags.join(", ")} | runs: ${runNames.join(", ")}`);

  // Every planned pair must be in Langfuse: item span + generation under it. Calls are never repeated.
  await flush();
  const fetchObs = async () =>
    (await langfuse.api.observations.getMany({ sessionId: runId, fields: "core,basic,model,metadata", limit: OBSERVATION_FETCH_LIMIT })).data as Obs[];
  const missing = await verifyExport(fetchObs, planned);
  for (const problem of missing) console.error(`export check: ${problem} (calls are not repeated)`);
  if (failed.length) console.error(`failed models: ${failed.join(", ")}`);
  if (failed.length || missing.length) process.exitCode = 1;
});
