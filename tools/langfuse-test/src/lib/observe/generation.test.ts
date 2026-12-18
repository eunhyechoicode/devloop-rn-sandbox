import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { generation, runStep } from "./generation.js";

// No settings file and no network: without a started tracing SDK the observation is a no-op span.
// gemini-3.8-flash is priced in models/compare-models.yaml; generation() still reads that table.
const PRICED = { model: "gemini-3.8-flash", input: "a scene" };
// The cost tests pass their own price, so they do not depend on the committed table.
const TEST_PRICE = { inputUsdPer1M: 2, outputUsdPer1M: 10, checked: "2026-01-01" };
const USAGE = { input: 1000, output: 200 };
const COST = { input: 0.002, output: 0.002, total: 0.004 };

function captureLines(context: TestContext) {
  const lines = { log: [] as string[], error: [] as string[] };
  context.mock.method(console, "log", (line: string) => lines.log.push(line));
  context.mock.method(console, "error", (line: string) => lines.error.push(line));
  return lines;
}

test("runStep: an ok step gives the value, the usage, the cost from its price and the ✓ line", async (context) => {
  const lines = captureLines(context);
  const outcome = await runStep("ok-step", PRICED, async () => ({ value: "shot", output: "shot", usage: USAGE }), TEST_PRICE);
  assert.equal(outcome.ok, true);
  assert.equal(outcome.ok && outcome.value, "shot");
  assert.deepEqual([outcome.name, outcome.usage, outcome.costDetails], ["ok-step", USAGE, COST]);
  assert.match(lines.log.join("\n"), /^✓ ok-step \d+\.\ds$/);
  assert.deepEqual(lines.error, []);
});

test("runStep: a failed step does not throw: it gives the error, the usage it carries, its cost and the ✗ line", async (context) => {
  const lines = captureLines(context);
  const error = Object.assign(new Error("No text in response"), { usage: USAGE });
  const outcome = await runStep("failing-step", PRICED, async () => Promise.reject(error), TEST_PRICE);
  assert.equal(outcome.ok, false);
  assert.equal(!outcome.ok && outcome.error, error);
  assert.deepEqual([outcome.usage, outcome.costDetails], [USAGE, COST]);
  assert.match(lines.error.join("\n"), /^✗ failing-step \d+\.\ds$/);
  assert.deepEqual(lines.log, []);
});

test("runStep: a model with no price gives no cost at all, never 0", async (context) => {
  captureLines(context);
  const outcome = await runStep("unpriced", { model: "not-in-the-table" }, async () => ({ value: 1, output: 1, usage: USAGE }));
  assert.equal(outcome.costDetails, undefined);
});

test("generation: returns the value, and throws the same error with `step` set", async (context) => {
  captureLines(context);
  assert.equal(await generation("ok-step", PRICED, async () => ({ value: "shot", output: "shot" })), "shot");
  const error = new Error("boom");
  await assert.rejects(generation("failing-step", PRICED, async () => Promise.reject(error)), (thrown) => {
    assert.equal(thrown, error);
    assert.equal((thrown as { step?: string }).step, "failing-step");
    return true;
  });
});
