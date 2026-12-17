import { costFromUsage } from "../cost/costFromUsage.js";
import type { ModelPrice } from "../cost/readPriceTable.js";

export const CHARACTERS_PER_TOKEN = 4;

/** Rough input tokens of a prompt: one token per 4 characters. */
export const inputTokens = (text: string) => Math.ceil(text.length / CHARACTERS_PER_TOKEN);

/**
 * Estimated USD per model for the given prompts, assuming `outputTokens` per call (thinking
 * included). A model without a price is `undefined` and left out of the total, never counted as 0.
 */
export function estimateCost(models: { id: string; price?: ModelPrice }[], prompts: string[], outputTokens: number) {
  const input = prompts.reduce((tokens, prompt) => tokens + inputTokens(prompt), 0);
  const usage = { input, output: outputTokens * prompts.length };
  const perModel = models.map((modelEntry) => ({ model: modelEntry.id, usd: costFromUsage(modelEntry.price, usage)?.total }));
  const priced = perModel.filter((modelEstimate) => modelEstimate.usd !== undefined);
  return {
    perModel,
    total: priced.reduce((sum, modelEstimate) => sum + (modelEstimate.usd ?? 0), 0),
    excluded: perModel.filter((modelEstimate) => modelEstimate.usd === undefined).map((modelEstimate) => modelEstimate.model),
  };
}
