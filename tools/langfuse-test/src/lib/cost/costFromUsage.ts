import type { ModelPrice } from "./readPriceTable.js";

const TOKENS_PER_MILLION = 1e6;

/**
 * Langfuse `costDetails` in USD from a price and token usage (`input`, `output`).
 * No price, or no token count at all: undefined, so no cost is recorded (never 0).
 * A missing count leaves its part out, and `total` is set only when both parts are known.
 */
export function costFromUsage(
  price: ModelPrice | undefined,
  usage: Record<string, number> | undefined,
): Record<string, number> | undefined {
  if (!price || !usage) return undefined;
  const cost: Record<string, number> = {};
  if (Number.isFinite(usage.input)) cost.input = (usage.input * price.inputUsdPer1M) / TOKENS_PER_MILLION;
  if (Number.isFinite(usage.output)) cost.output = (usage.output * price.outputUsdPer1M) / TOKENS_PER_MILLION;
  if (cost.input == null && cost.output == null) return undefined;
  if (cost.input != null && cost.output != null) cost.total = cost.input + cost.output;
  return cost;
}
