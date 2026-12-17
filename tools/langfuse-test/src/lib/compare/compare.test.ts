import assert from "node:assert/strict";
import { test } from "node:test";
import { estimateCost } from "./estimateCost.js";
import { parseCompareArgs } from "./parseCompareArgs.js";
import { runEachModel } from "./runEachModel.js";
import { runStamp } from "./runStamp.js";
import { costText, summaryTable } from "./summaryTable.js";

const known = ["a", "b", "c"];

test("arguments: dry run by default, --mock or --run, a model subset, refusals", () => {
  assert.deepEqual(parseCompareArgs([], known), { mode: "dry", models: known });
  assert.deepEqual(parseCompareArgs(["--mock", "--models", "c,a"], known), { mode: "mock", models: ["c", "a"] });
  assert.deepEqual(parseCompareArgs(["--run"], known), { mode: "run", models: known });
  const refused: [string[], RegExp][] = [
    [["--mock", "--run"], /only one of/],
    [["--models", "a,x"], /Unknown or no models: x/],
    [["--models"], /no models/],
    [["--dry"], /Unknown argument --dry/],
  ];
  for (const [argv, error] of refused) assert.throws(() => parseCompareArgs(argv, known), error, argv.join(" "));
});

test("run stamps carry the UTC time, so two runs on one day differ", () => {
  assert.equal(runStamp(new Date("2026-12-17T13:48:05.123Z")), "20261217T134805Z");
  assert.notEqual(runStamp(new Date("2026-12-17T09:00:00Z")), runStamp(new Date("2026-12-17T10:00:00Z")));
});

test("estimate: priced models summed, an unpriced model listed apart and never counted as 0", () => {
  const price = { inputUsdPer1M: 1, outputUsdPer1M: 10, checked: "2026-12-17" };
  const e = estimateCost([{ id: "p", price }, { id: "u" }], ["x".repeat(400), "y".repeat(400)], 1000);
  // input 2 x 100 tokens = 200 -> $0.0002; output 2 x 1000 = 2000 -> $0.02
  assert.ok(Math.abs((e.perModel[0].usd ?? 0) - 0.0202) < 1e-12);
  assert.equal(e.perModel[1].usd, undefined);
  assert.deepEqual(e.excluded, ["u"]);
  assert.ok(Math.abs(e.total - 0.0202) < 1e-12);
});

test("summary: n/a for no cost, partial for half a cost, totals per model with failures", () => {
  assert.equal(costText(undefined), "n/a");
  assert.equal(costText({ input: 0.001, output: 0.002, total: 0.003 }), "$0.003000");
  assert.equal(costText({ output: 0.002 }), "$0.002000 (partial)");
  const lines = summaryTable([
    { model: "p", scene: "s1", ms: 1500, usage: { input: 10, output: 20 }, cost: { input: 1, output: 2, total: 3 }, text: "ok text" },
    { model: "p", scene: "s2", ms: 500, error: "boom" },
    { model: "u", scene: "s1", ms: 1000, usage: { input: 10, output: 20 }, text: "x" },
  ]);
  assert.equal(lines[1], "p | s1 | 1.5 | 10 | 20 | $3.000000 | ok text");
  assert.equal(lines[2], "p | s2 | 0.5 | n/a | n/a | n/a | ERROR boom");
  assert.equal(lines[4], "TOTAL p | 2 calls, 1 failed | in 10 | out 20 | $3.000000 (partial)");
  assert.equal(lines[5], "TOTAL u | 1 calls, 0 failed | in 10 | out 20 | n/a");
});

test("failure accounting: one failing model does not stop the others and is named", async () => {
  const ran: string[] = [];
  const failed = await runEachModel(["a", "b", "c", "d"], async (m) => {
    ran.push(m);
    if (m === "b") throw new Error("whole run failed");
    return { failedCalls: m === "c" ? 1 : 0 };
  });
  assert.deepEqual(ran, ["a", "b", "c", "d"]);
  assert.deepEqual(failed, ["b", "c"]);
});
