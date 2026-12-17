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

test("the committed table lists the four compared models", () => {
  const models = readPriceTable();
  assert.deepEqual(
    models.map((m) => m.id),
    ["gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-pro-latest", "gemini-4-hydrogen"],
  );
  for (const m of models) assert.ok(m.role, `${m.id} has a role note`);
  assert.deepEqual(models[0].price, { inputUsdPer1M: 0.75, outputUsdPer1M: 3.75, checked: "2026-12-17" });
  assert.equal(models[2].price, undefined, "gemini-pro-latest has no price");
});

test("a model without price is read without one", () => {
  const [m] = readPriceTable(table("models:\n  - id: a\n    role: test\n"));
  assert.deepEqual(m, { id: "a", role: "test" });
  assert.equal("price" in m, false);
});

test("prices are read as numbers with the checked date", () => {
  const path = table(
    'models:\n  - id: a\n    role: r\n    price: { input_usd_per_1m: 1.5, output_usd_per_1m: 7.5, checked: "2026-12-17" }\n',
  );
  assert.deepEqual(readPriceTable(path)[0].price, { inputUsdPer1M: 1.5, outputUsdPer1M: 7.5, checked: "2026-12-17" });
});

test("bad tables are rejected", () => {
  assert.throws(() => readPriceTable(table("models: []\n")), /no models/);
  assert.throws(() => readPriceTable(table("models:\n  - role: r\n")), /id must be a non-empty string/);
  assert.throws(() => readPriceTable(table('models:\n  - id: ""\n    role: r\n')), /id must be a non-empty string/);
  assert.throws(() => readPriceTable(table('models:\n  - id: " a"\n    role: r\n')), /without outer spaces/);
  assert.throws(() => readPriceTable(table("models:\n  - id: a\n")), /role must not be blank/);
  assert.throws(() => readPriceTable(table('models:\n  - id: a\n    role: "  "\n')), /role must not be blank/);
  assert.throws(() => readPriceTable(table("models:\n  - id: a\n    role: r\n  - id: a\n    role: r\n")), /duplicate id a/);
  assert.throws(
    () => readPriceTable(table('models:\n  - id: a\n    role: r\n    price: { input_usd_per_1m: "1", output_usd_per_1m: 2, checked: "2026-12-17" }\n')),
    /input_usd_per_1m must be a number/,
  );
  assert.throws(
    () => readPriceTable(table('models:\n  - id: a\n    role: r\n    price: { input_usd_per_1m: 1, output_usd_per_1m: -2, checked: "2026-12-17" }\n')),
    /output_usd_per_1m must be a number/,
  );
  assert.throws(
    () => readPriceTable(table("models:\n  - id: a\n    role: r\n    price: { input_usd_per_1m: 1, output_usd_per_1m: 2 }\n")),
    /checked must be a date/,
  );
  for (const day of ["2026-02-30", "2026-13-01", "2026-00-10", "2026-4-1"]) {
    assert.throws(
      () => readPriceTable(table(`models:\n  - id: a\n    role: r\n    price: { input_usd_per_1m: 1, output_usd_per_1m: 2, checked: "${day}" }\n`)),
      /checked must be a date/,
      day,
    );
  }
});

test("modelPrice looks models up in the committed table", () => {
  assert.equal(modelPrice("gemini-4-hydrogen")?.inputUsdPer1M, 1.5);
  assert.equal(modelPrice("gemini-pro-latest"), undefined);
  assert.equal(modelPrice("demo-local"), undefined);
  assert.equal(modelPrice(undefined), undefined);
});
