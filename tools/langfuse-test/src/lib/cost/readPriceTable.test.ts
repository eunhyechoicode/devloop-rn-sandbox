import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { modelPrice } from "./modelPrice.js";
import { readPriceTable } from "./readPriceTable.js";

const dir = mkdtempSync(join(tmpdir(), "price-table-"));
function table(yaml: string): string {
  const path = join(dir, `t${Math.random().toString(36).slice(2)}.yaml`);
  writeFileSync(path, yaml);
  return path;
}

test("the committed table lists the four compared models, and the judge for its price only", () => {
  const models = readPriceTable();
  assert.deepEqual(
    models.map((modelEntry) => `${modelEntry.id}${modelEntry.compared ? "" : " (not compared)"}`),
    ["gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-pro-latest", "gemini-4-hydrogen", "gemini-decision-2 (not compared)"],
  );
  assert.deepEqual(models[4].price, { inputUsdPer1M: 0.1, outputUsdPer1M: 0, checked: "2026-12-18" });
  for (const modelEntry of models) assert.ok(modelEntry.role, `${modelEntry.id} has a role note`);
  assert.deepEqual(models[0].price, { inputUsdPer1M: 0.75, outputUsdPer1M: 3.75, checked: "2026-12-17" });
  assert.equal(models[2].price, undefined, "gemini-pro-latest has no price");
});

test("a model without price is read without one", () => {
  const [modelEntry] = readPriceTable(table("models:\n  - id: a\n    role: test\n"));
  assert.deepEqual(modelEntry, { id: "a", role: "test", compared: true });
  assert.equal("price" in modelEntry, false);
});

test("prices are read as numbers with the checked date", () => {
  const path = table(
    'models:\n  - id: a\n    role: r\n    price: { input_usd_per_1m: 1.5, output_usd_per_1m: 7.5, checked: "2026-12-17" }\n',
  );
  assert.deepEqual(readPriceTable(path)[0].price, { inputUsdPer1M: 1.5, outputUsdPer1M: 7.5, checked: "2026-12-17" });
});

test("bad tables are rejected with the exact message", () => {
  const price = (body: string) => `models:\n  - id: a\n    role: r\n    price: { ${body} }\n`;
  const bad: [string, string][] = [
    ["models: []\n", "no models"],
    ["", "no models"],
    ["other: 1\n", "no models"],
    ["models:\n  - role: r\n", "models[0]: id must be a non-empty string without outer spaces"],
    ['models:\n  - id: ""\n    role: r\n', "models[0]: id must be a non-empty string without outer spaces"],
    ['models:\n  - id: " a"\n    role: r\n', "models[0]: id must be a non-empty string without outer spaces"],
    ["models:\n  - id: 7\n    role: r\n", "models[0]: id must be a non-empty string without outer spaces"],
    ["models:\n  - id: a\n", "models[0]: role must not be blank"],
    ['models:\n  - id: a\n    role: "  "\n', "models[0]: role must not be blank"],
    ["models:\n  - id: a\n    role: r\n  - id: a\n    role: r\n", "models[1]: duplicate id a"],
    [price('input_usd_per_1m: "1", output_usd_per_1m: 2, checked: "2026-12-17"'), "models[0]: price.input_usd_per_1m must be a number >= 0"],
    [price('input_usd_per_1m: 1, output_usd_per_1m: -2, checked: "2026-12-17"'), "models[0]: price.output_usd_per_1m must be a number >= 0"],
    [price('output_usd_per_1m: 2, checked: "2026-12-17"'), "models[0]: price.input_usd_per_1m must be a number >= 0"],
    // checked is tested before the two prices, so a bad input price with no checked date names checked.
    [price("input_usd_per_1m: x, output_usd_per_1m: 2"), 'models[0]: price.checked must be a date like "2026-12-17"'],
    ...["2026-02-30", "2026-13-01", "2026-00-10", "2026-4-1"].map((day): [string, string] => [
      price(`input_usd_per_1m: 1, output_usd_per_1m: 2, checked: "${day}"`),
      'models[0]: price.checked must be a date like "2026-12-17"',
    ]),
  ];
  for (const [yaml, message] of bad) {
    const path = table(yaml);
    assert.throws(() => readPriceTable(path), { message: `${path}: ${message}` }, yaml);
  }
});

test("modelPrice looks models up in the committed table", () => {
  assert.equal(modelPrice("gemini-4-hydrogen")?.inputUsdPer1M, 1.5);
  assert.equal(modelPrice("gemini-pro-latest"), undefined);
  assert.equal(modelPrice("demo-local"), undefined);
  assert.equal(modelPrice(undefined), undefined);
});
