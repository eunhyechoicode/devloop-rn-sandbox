export type CallRow = {
  model: string;
  scene: string;
  ms: number;
  usage?: Record<string, number>;
  cost?: Record<string, number>;
  text?: string;
  error?: string;
};

/** The total cost, or input plus output when only part of the call was priced. */
const costSum = (cost: Record<string, number>) => cost.total ?? (cost.input ?? 0) + (cost.output ?? 0);

/** "$0.001650", "$0.000750 (partial)" when only input or output was priced, or "n/a". */
export function costText(cost?: Record<string, number>): string {
  if (!cost) return "n/a";
  return `$${costSum(cost).toFixed(6)}${cost.total === undefined ? " (partial)" : ""}`;
}

/** One line per call, then one total line per model. */
export function summaryTable(rows: CallRow[]): string[] {
  const lines = ["model | scene | sec | in | out | cost | output"];
  for (const row of rows) {
    const out = row.error ? `ERROR ${row.error}` : (row.text ?? "").replace(/\s+/g, " ").slice(0, 50);
    lines.push([row.model, row.scene, (row.ms / 1000).toFixed(1), row.usage?.input ?? "n/a", row.usage?.output ?? "n/a", costText(row.cost), out].join(" | "));
  }
  for (const model of [...new Set(rows.map((row) => row.model))]) {
    const mine = rows.filter((row) => row.model === model);
    const sum = (key: "input" | "output") => mine.reduce((tokens, row) => tokens + (row.usage?.[key] ?? 0), 0);
    const total = mine.reduce((runningTotal, row) => runningTotal + (row.cost ? costSum(row.cost) : 0), 0);
    const exact = mine.every((row) => row.cost?.total !== undefined);
    const cost = mine.every((row) => !row.cost) ? "n/a" : `$${total.toFixed(6)}${exact ? "" : " (partial)"}`;
    lines.push(`TOTAL ${model} | ${mine.length} calls, ${mine.filter((row) => row.error).length} failed | in ${sum("input")} | out ${sum("output")} | ${cost}`);
  }
  return lines;
}
