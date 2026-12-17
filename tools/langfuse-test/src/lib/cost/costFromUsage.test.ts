import assert from "node:assert/strict";
import { test } from "node:test";
import { costFromUsage } from "./costFromUsage.js";

const price = { inputUsdPer1M: 0.75, outputUsdPer1M: 3.75, checked: "2026-12-17" };
const close = (actual: number | undefined, expected: number) =>
  assert.ok(actual != null && Math.abs(actual - expected) < 1e-12, `${actual} ~= ${expected}`);

test("input, output and total from token counts", () => {
  const cost = costFromUsage(price, { input: 1000, output: 2000 });
  assert.deepEqual(Object.keys(cost ?? {}).sort(), ["input", "output", "total"]);
  close(cost?.input, 0.00075);
  close(cost?.output, 0.0075);
  close(cost?.total, 0.00825);
});

test("a model without a price gets no cost, not 0", () => {
  assert.equal(costFromUsage(undefined, { input: 1000, output: 2000 }), undefined);
});

test("no usage, or no token counts at all, gets no cost", () => {
  assert.equal(costFromUsage(price, undefined), undefined);
  assert.equal(costFromUsage(price, {}), undefined);
});

test("a missing token count leaves its part and the total out", () => {
  const onlyOutput = costFromUsage(price, { output: 1000 });
  assert.deepEqual(Object.keys(onlyOutput ?? {}), ["output"]);
  close(onlyOutput?.output, 0.00375);
  assert.deepEqual(Object.keys(costFromUsage(price, { input: 1000 }) ?? {}), ["input"]);
});

test("zero tokens cost zero", () => {
  assert.deepEqual(costFromUsage(price, { input: 0, output: 0 }), { input: 0, output: 0, total: 0 });
});
