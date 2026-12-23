import assert from "node:assert/strict";
import { test } from "node:test";
import { estimateCost } from "./estimateCost.js";
import { missingCallRows, NO_OUTCOME_ERROR } from "./missingCallRows.js";
import { parseCompareArgs } from "./parseCompareArgs.js";
import { runEachModel } from "./runEachModel.js";
import { runStamp } from "./runStamp.js";
import { callRow, costText, summaryTable, type CallRow } from "./summaryTable.js";
import { verifyExport } from "./verifyExport.js";
import type { StepOutcome } from "../observe/generation.js";

const known = ["a", "b", "c"];

test("arguments: dry run by default, --mock or --run, a model subset, refusals", () => {
  assert.deepEqual(parseCompareArgs([], known), { mode: "dry", models: known });
  assert.deepEqual(parseCompareArgs(["--mock", "--models", "c,a"], known), { mode: "mock", models: ["c", "a"] });
  assert.deepEqual(parseCompareArgs(["--run"], known), { mode: "run", models: known });
  assert.deepEqual(parseCompareArgs(["--models", " b , b,,a "], known), { mode: "dry", models: ["b", "a"] });
  const usage = "Usage: compare-models [--mock | --run] [--models a,b]";
  const refused: [string[], string][] = [
    [["--mock", "--run"], "Pass only one of --mock and --run"],
    [["--run", "--run"], "Pass only one of --mock and --run"],
    [["--models", "a,x,y"], "Unknown or no models: x, y; known: a, b, c"],
    [["--models"], "Unknown or no models: (none); known: a, b, c"],
    [["--models", " , "], "Unknown or no models: (none); known: a, b, c"],
    // --models takes the next argument as its list, even when that is a flag.
    [["--models", "--run"], "Unknown or no models: --run; known: a, b, c"],
    [["--dry"], `Unknown argument --dry. ${usage}`],
    [["a"], `Unknown argument a. ${usage}`],
  ];
  for (const [argv, message] of refused) assert.throws(() => parseCompareArgs(argv, known), { message }, argv.join(" "));
});

test("run stamps carry the UTC time, so two runs on one day differ", () => {
  assert.equal(runStamp(new Date("2026-12-17T13:48:05.123Z")), "20261217T134805123Z");
  assert.notEqual(runStamp(new Date("2026-12-17T13:48:05.123Z")), runStamp(new Date("2026-12-17T13:48:05.124Z")));
});

test("estimate: priced models summed, an unpriced model listed apart and never counted as 0", () => {
  const price = { inputUsdPer1M: 1, outputUsdPer1M: 10, checked: "2026-12-17" };
  const estimate = estimateCost([{ id: "p", price }, { id: "u" }], ["x".repeat(400), "y".repeat(400)], 1000);
  // input 2 x 100 tokens = 200 -> $0.0002; output 2 x 1000 = 2000 -> $0.02
  assert.ok(Math.abs((estimate.perModel[0].usd ?? 0) - 0.0202) < 1e-12);
  assert.equal(estimate.perModel[1].usd, undefined);
  assert.deepEqual(estimate.excluded, ["u"]);
  assert.ok(Math.abs(estimate.total - 0.0202) < 1e-12);
});

test("summary: n/a for no cost, partial for half a cost, totals per model with failures", () => {
  assert.equal(costText(undefined), "n/a");
  assert.equal(costText({ input: 0.001, output: 0.002, total: 0.003 }), "$0.003000");
  assert.equal(costText({ output: 0.002 }), "$0.002000 (partial)");
  const lines = summaryTable([
    { model: "p", scene: "s1", ms: 1500, usage: { input: 10, output: 20 }, cost: { input: 1, output: 2, total: 3 }, text: "ok\n  text" },
    { model: "p", scene: "s2", ms: 500, error: "boom" },
    { model: "u", scene: "s1", ms: 1000, usage: { input: 10, output: 20 }, text: "x" },
    { model: "h", scene: "s1", ms: 1049, usage: { input: 5 }, cost: { input: 0.00075 }, text: "y".repeat(60) },
    { model: "h", scene: "s2", ms: 0, usage: { input: 7, output: 3 }, cost: { input: 0.001, output: 0.002, total: 0.003 }, error: "late", text: "t" },
    { model: "e", scene: "s1", ms: 20, cost: { input: 1, output: 2, total: 3 }, text: "z" },
  ]);
  assert.deepEqual(lines, [
    "model | scene | sec | in | out | cost | output",
    "p | s1 | 1.5 | 10 | 20 | $3.000000 | ok text",
    "p | s2 | 0.5 | n/a | n/a | n/a | ERROR boom",
    "u | s1 | 1.0 | 10 | 20 | n/a | x",
    `h | s1 | 1.0 | 5 | n/a | $0.000750 (partial) | ${"y".repeat(50)}`,
    "h | s2 | 0.0 | 7 | 3 | $0.003000 | ERROR late",
    "e | s1 | 0.0 | n/a | n/a | $3.000000 | z",
    "TOTAL p | 2 calls, 1 failed | in 10 | out 20 | $3.000000 (partial)",
    "TOTAL u | 1 calls, 0 failed | in 10 | out 20 | n/a",
    "TOTAL h | 2 calls, 1 failed | in 12 | out 3 | $0.003750 (partial)",
    "TOTAL e | 1 calls, 0 failed | in 0 | out 0 | $3.000000",
  ]);
  assert.deepEqual(summaryTable([]), ["model | scene | sec | in | out | cost | output"]);
});

test("failure accounting: failed calls, skipped items and a skipped model are named, the rest still run", async (context) => {
  const errors: string[] = [];
  context.mock.method(console, "error", (line: string) => errors.push(line));
  const planned = ["i1", "i2", "i3"];
  const runs: Record<string, { returned: string[]; failedCalls: string[] } | Error> = {
    ok: { returned: planned, failedCalls: [] },
    callFails: { returned: ["i1", "i3"], failedCalls: ["i2"] },
    itemSkipped: { returned: ["i1", "i2"], failedCalls: [] },
    wholeModelSkipped: { returned: [], failedCalls: [] },
    throws: new Error("whole run failed"),
    last: { returned: planned, failedCalls: [] },
  };
  const ran: string[] = [];
  const failed = await runEachModel(Object.keys(runs), async (model) => {
    ran.push(model);
    const modelRun = runs[model];
    if (modelRun instanceof Error) throw modelRun;
    return { planned, ...modelRun };
  });
  assert.deepEqual(ran, Object.keys(runs));
  assert.deepEqual(failed, ["callFails", "itemSkipped", "wholeModelSkipped", "throws"]);
  assert.deepEqual(errors, [
    "callFails: 1 calls failed: i2",
    "itemSkipped: 1 items missing a result: i3",
    "wholeModelSkipped: 3 items missing a result: i1, i2, i3",
    "throws: whole run failed",
  ]);
});

test("export check: every pair needs its item span and a generation of its model under it", async () => {
  const meta = (item: string) => ({ experiment_run_name: "r-a", dataset_item_id: item });
  const item = (id: string, itemId: string, traceId = "t1") => ({ id, traceId, type: "SPAN", name: "experiment-item-run", metadata: meta(itemId) });
  const gen = (parent: string, traceId = "t1", model = "a") => ({ id: `g-${parent}`, traceId, type: "GENERATION", name: "g", parentObservationId: parent, model });
  const planned = [{ model: "a", runName: "r-a", itemId: "i1" }];
  const cases: [string, object[], string[]][] = [
    ["all present", [item("s1", "i1"), gen("s1")], []],
    ["item span missing", [gen("s1")], ["a i1: no matching item span"]],
    ["generation missing", [item("s1", "i1")], ["a i1: no generation under its item span"]],
    ["wrong parent", [item("s1", "i1"), gen("other")], ["a i1: no generation under its item span"]],
    ["other trace", [item("s1", "i1"), gen("s1", "t2")], ["a i1: no generation under its item span"]],
    ["other model", [item("s1", "i1"), gen("s1", "t1", "b")], ["a i1: no generation under its item span"]],
  ];
  for (const [name, obs, missing] of cases) assert.deepEqual(await verifyExport(async () => obs as never, planned, 2, 1), missing, name);
  let calls = 0; // late arrival is waited for
  assert.deepEqual(await verifyExport(async () => (calls++ ? [item("s1", "i1"), gen("s1")] : []) as never, planned, 3, 1), []);
});

test("call rows: built from the step outcome, with the error cut to 80 characters", () => {
  const usage = { input: 120, output: 30 };
  const cost = { input: 0.00009, output: 0.00011, total: 0.0002 };
  const generation = { observationId: "o1", traceId: "t1", startTime: "2026-12-18T01:15:01.575Z" };
  const ok: StepOutcome<string> = { name: "draft", generation, ms: 1500, usage, costDetails: cost, ok: true, value: "a shot" };
  assert.deepEqual(callRow("p", "s1", ok), { model: "p", scene: "s1", ms: 1500, usage, cost, text: "a shot" });
  const failed: StepOutcome<string> = { name: "draft", generation, ms: 500, usage, costDetails: cost, ok: false, error: new Error("x".repeat(90)) };
  assert.deepEqual(callRow("p", "s2", failed), { model: "p", scene: "s2", ms: 500, usage, cost, error: "x".repeat(80) });
  const thrownString: StepOutcome<string> = { name: "draft", generation, ms: 0, ok: false, error: "boom" };
  assert.deepEqual(callRow("u", "s1", thrownString), { model: "u", scene: "s1", ms: 0, usage: undefined, cost: undefined, error: "Error" });
  assert.equal(summaryTable([callRow("p", "s2", failed)])[1], `p | s2 | 0.5 | 120 | 30 | $0.000200 | ERROR ${"x".repeat(80)}`);
});

const reportedRow = (model: string, scene: string): CallRow => ({
  model,
  scene,
  ms: 100,
  usage: { input: 10, output: 5 },
  cost: { input: 1, output: 2, total: 3 },
  text: "a shot",
});

test("missing call rows: only a scene with no row gets a failed row, and models do not hide each other", () => {
  // A normal run: every scene has a row, so nothing is added.
  assert.deepEqual(missingCallRows("p", ["s1", "s2"], [reportedRow("p", "s1"), reportedRow("p", "s2")]), []);
  // p has no row for s2 and q has none for s1; the other model's row for the same scene hides neither.
  const rows = [reportedRow("p", "s1"), reportedRow("q", "s2")];
  assert.deepEqual(missingCallRows("p", ["s1", "s2"], rows), [{ model: "p", scene: "s2", error: NO_OUTCOME_ERROR }]);
  assert.deepEqual(missingCallRows("q", ["s1", "s2"], rows), [{ model: "q", scene: "s1", error: NO_OUTCOME_ERROR }]);
  assert.deepEqual(missingCallRows("p", [], rows), []);
});

test("summary: a row without an outcome shows n/a for time, tokens and cost, and counts as a failed call", () => {
  const rows = [reportedRow("p", "s1")];
  assert.deepEqual(summaryTable([...rows, ...missingCallRows("p", ["s1", "s2"], rows)]), [
    "model | scene | sec | in | out | cost | output",
    "p | s1 | 0.1 | 10 | 5 | $3.000000 | a shot",
    "p | s2 | n/a | n/a | n/a | n/a | ERROR no outcome: the step failed before it could report",
    "TOTAL p | 2 calls, 1 failed | in 10 | out 5 | $3.000000 (partial)",
  ]);
});

test("missing call rows: a skipped item gets no row, a rejected step gets a failed row", () => {
  // Planned s1, s2, s3: s1 reported, s2 reached runStep and rejected, s3 never reached runStep.
  const attemptedScenes = ["s1", "s2"];
  const rows = [reportedRow("p", "s1")];
  assert.deepEqual(missingCallRows("p", attemptedScenes, rows), [{ model: "p", scene: "s2", error: NO_OUTCOME_ERROR }]);
  assert.equal(summaryTable([...rows, ...missingCallRows("p", attemptedScenes, rows)]).at(-1), "TOTAL p | 2 calls, 1 failed | in 10 | out 5 | $3.000000 (partial)");
});
