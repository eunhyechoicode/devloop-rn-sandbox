import { readPriceTable, type ModelPrice } from "./readPriceTable.js";

let prices: Map<string, ModelPrice | undefined> | undefined;

/** The price of a model from models/compare-models.yaml; undefined when it has none or is not listed. */
export function modelPrice(model: string | undefined): ModelPrice | undefined {
  if (!model) return undefined;
  prices ??= new Map(readPriceTable().map((m) => [m.id, m.price]));
  return prices.get(model);
}
