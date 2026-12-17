export type CallRow = {
  model: string;
  scene: string;
  ms: number;
  usage?: Record<string, number>;
  cost?: Record<string, number>;
  text?: string;
  error?: string;
};

/** "$0.001650", "$0.000750 (partial)" when only input or output was priced, or "n/a". */
export function costText(cost?: Record<string, number>): string {
  if (!cost) return "n/a";
  if (cost.total !== undefined) return `$${cost.total.toFixed(6)}`;
  return `$${((cost.input ?? 0) + (cost.output ?? 0)).toFixed(6)} (partial)`;
}

/** One line per call, then one total line per model. */
export function summaryTable(rows: CallRow[]): string[] {
  const lines = ["model | scene | sec | in | out | cost | output"];
  for (const r of rows) {
    const out = r.error ? `ERROR ${r.error}` : (r.text ?? "").replace(/\s+/g, " ").slice(0, 50);
    lines.push([r.model, r.scene, (r.ms / 1000).toFixed(1), r.usage?.input ?? "n/a", r.usage?.output ?? "n/a", costText(r.cost), out].join(" | "));
  }
  for (const model of [...new Set(rows.map((r) => r.model))]) {
    const mine = rows.filter((r) => r.model === model);
    const sum = (key: "input" | "output") => mine.reduce((n, r) => n + (r.usage?.[key] ?? 0), 0);
    const total = mine.reduce((n, r) => n + (r.cost ? (r.cost.total ?? (r.cost.input ?? 0) + (r.cost.output ?? 0)) : 0), 0);
    const exact = mine.every((r) => r.cost?.total !== undefined);
    const cost = mine.every((r) => !r.cost) ? "n/a" : `$${total.toFixed(6)}${exact ? "" : " (partial)"}`;
    lines.push(`TOTAL ${model} | ${mine.length} calls, ${mine.filter((r) => r.error).length} failed | in ${sum("input")} | out ${sum("output")} | ${cost}`);
  }
  return lines;
}
