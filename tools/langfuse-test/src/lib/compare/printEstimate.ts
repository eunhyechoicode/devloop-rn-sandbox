import type { ModelEntry } from "../cost/readPriceTable.js";
import { LABEL, PROMPT } from "./comparePrompt.js";
import { CHARACTERS_PER_TOKEN, estimateCost } from "./estimateCost.js";
import type { RunPlan } from "./RunPlan.js";

const ESTIMATE_OUTPUT_TOKENS = 1500;
const ESTIMATE_USD_DECIMALS = 4;

export function printEstimate(plan: RunPlan, table: ModelEntry[]): void {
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
