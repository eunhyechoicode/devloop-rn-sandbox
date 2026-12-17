import { costFromUsage } from "../cost/costFromUsage.js";
import type { ModelPrice } from "../cost/readPriceTable.js";

/** Rough input tokens of a prompt: one token per 4 characters. */
export const inputTokens = (text: string) => Math.ceil(text.length / 4);

/**
 * Estimated USD per model for the given prompts, assuming `outputTokens` per call (thinking
 * included). A model without a price is `undefined` and left out of the total, never counted as 0.
 */
export function estimateCost(models: { id: string; price?: ModelPrice }[], prompts: string[], outputTokens: number) {
  const input = prompts.reduce((n, p) => n + inputTokens(p), 0);
  const usage = { input, output: outputTokens * prompts.length };
  const perModel = models.map((m) => ({ model: m.id, usd: costFromUsage(m.price, usage)?.total }));
  const priced = perModel.filter((m) => m.usd !== undefined);
  return {
    perModel,
    total: priced.reduce((sum, m) => sum + (m.usd ?? 0), 0),
    excluded: perModel.filter((m) => m.usd === undefined).map((m) => m.model),
  };
}
