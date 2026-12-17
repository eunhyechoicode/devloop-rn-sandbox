import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

/** USD per 1M tokens, as listed on the official pricing page on `checked` (YYYY-MM-DD). */
export type ModelPrice = { inputUsdPer1M: number; outputUsdPer1M: number; checked: string };
export type ModelEntry = { id: string; role: string; price?: ModelPrice };

export const PRICE_TABLE = join(dirname(fileURLToPath(import.meta.url)), "../../../models/compare-models.yaml");

/** Read and check the model list with prices (models/compare-models.yaml by default). */
export function readPriceTable(path = PRICE_TABLE): ModelEntry[] {
  const doc = parse(readFileSync(path, "utf8")) as { models?: unknown };
  if (!Array.isArray(doc?.models) || doc.models.length === 0) throw new Error(`${path}: no models`);
  const seen = new Set<string>();
  return doc.models.map((raw: Record<string, unknown>, i: number) => {
    const where = `${path}: models[${i}]`;
    if (typeof raw?.id !== "string" || !raw.id || raw.id.trim() !== raw.id) {
      throw new Error(`${where}: id must be a non-empty string without outer spaces`);
    }
    if (seen.has(raw.id)) throw new Error(`${where}: duplicate id ${raw.id}`);
    seen.add(raw.id);
    if (typeof raw.role !== "string" || !raw.role.trim()) throw new Error(`${where}: role must not be blank`);
    const entry: ModelEntry = { id: raw.id, role: raw.role };
    if (raw.price == null) return entry;
    const p = raw.price as Record<string, unknown>;
    const usd = (key: string) => {
      const v = p[key];
      if (typeof v !== "number" || !Number.isFinite(v) || v < 0) throw new Error(`${where}: price.${key} must be a number >= 0`);
      return v;
    };
    // A real calendar day: "2026-02-30" is rejected because Date would roll it into March.
    const isDay = (s: string) => {
      const t = Date.parse(`${s}T00:00:00Z`);
      return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(t) && new Date(t).toISOString().startsWith(s);
    };
    if (typeof p.checked !== "string" || !isDay(p.checked)) {
      throw new Error(`${where}: price.checked must be a date like "2026-12-17"`);
    }
    entry.price = { inputUsdPer1M: usd("input_usd_per_1m"), outputUsdPer1M: usd("output_usd_per_1m"), checked: p.checked };
    return entry;
  });
}
