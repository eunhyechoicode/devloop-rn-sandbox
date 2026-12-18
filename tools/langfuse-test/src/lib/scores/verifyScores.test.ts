import assert from "node:assert/strict";
import { test } from "node:test";
import { verifyScores } from "./verifyScores.js";

const expected = ["a", "b"].map((observationId) => ({ observationId, scoreId: `${observationId}-keeps_constraints`, configId: "c1" }));
const score = (observationId: string, configId: string | null = "c1") => ({ id: `${observationId}-keeps_constraints`, observationId, configId });

test("polls until every generation has its linked score, and stops as soon as all hold", async () => {
  const pages = [[score("a")], [score("a"), score("b", null)], [score("a"), score("b")], []];
  let calls = 0;
  assert.deepEqual(await verifyScores(async () => (calls++, pages.shift() ?? []), expected, 5, 0), []);
  assert.equal(calls, 3);
});

test("after the last try each remaining problem is reported per generation", async () => {
  assert.deepEqual(await verifyScores(async () => [score("a", null)], expected, 2, 0), ["a: not linked to the config (no config ID)", "b: no score"]);
});
