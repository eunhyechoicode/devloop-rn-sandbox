import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { isRecord } from "../json/isRecord.js";

/** USD per 1M tokens, as listed on the official pricing page on `checked` (YYYY-MM-DD). */
export type ModelPrice = { inputUsdPer1M: number; outputUsdPer1M: number; checked: string };
/** `compared` is false only for a model listed for its price alone, such as the video judge. */
export type ModelEntry = { id: string; role: string; compared: boolean; price?: ModelPrice };

export const PRICE_TABLE = join(dirname(fileURLToPath(import.meta.url)), "../../../models/compare-models.yaml");

/** Read and check the model list with prices (models/compare-models.yaml by default). */
export function readPriceTable(path = PRICE_TABLE): ModelEntry[] {
  const doc: unknown = parse(readFileSync(path, "utf8"));
  const models = isRecord(doc) ? doc.models : undefined;
  if (!Array.isArray(models) || models.length === 0) throw new Error(`${path}: no models`);
  const seen = new Set<string>();
  return models.map((raw: unknown, index: number) => parseModelEntry(raw, `${path}: models[${index}]`, seen));
}

/** One entry of the list; `seen` holds the ids of the entries before it. */
function parseModelEntry(raw: unknown, where: string, seen: Set<string>): ModelEntry {
  const fields: Record<string, unknown> = isRecord(raw) ? raw : {};
  const { id, role, price, compared = true } = fields;
  if (typeof id !== "string" || !id || id.trim() !== id) {
    throw new Error(`${where}: id must be a non-empty string without outer spaces`);
  }
  if (seen.has(id)) throw new Error(`${where}: duplicate id ${id}`);
  seen.add(id);
  if (typeof role !== "string" || !role.trim()) throw new Error(`${where}: role must not be blank`);
  if (typeof compared !== "boolean") throw new Error(`${where}: compared must be true or false`);
  return price == null ? { id, role, compared } : { id, role, compared, price: parsePrice(price, where) };
}

/** The price block. `checked` is tested before the two prices, which keeps the reported order. */
function parsePrice(raw: unknown, where: string): ModelPrice {
  const fields: Record<string, unknown> = isRecord(raw) ? raw : {};
  const { checked } = fields;
  if (typeof checked !== "string" || !isCalendarDay(checked)) {
    throw new Error(`${where}: price.checked must be a date like "2026-12-17"`);
  }
  return {
    inputUsdPer1M: nonNegativeNumber(fields.input_usd_per_1m, "input_usd_per_1m", where),
    outputUsdPer1M: nonNegativeNumber(fields.output_usd_per_1m, "output_usd_per_1m", where),
    checked,
  };
}

function nonNegativeNumber(value: unknown, key: string, where: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) throw new Error(`${where}: price.${key} must be a number >= 0`);
  return value;
}

/** A real calendar day: "2026-02-30" is rejected because Date would roll it into March. */
function isCalendarDay(day: string): boolean {
  const timestamp = Date.parse(`${day}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(timestamp) && new Date(timestamp).toISOString().startsWith(day);
}
