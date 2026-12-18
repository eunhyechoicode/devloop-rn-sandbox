import assert from "node:assert/strict";
import { test } from "node:test";
import type { Obs } from "../langfuse/Obs.js";
import { generationVerdict, NO_OUTPUT_COMMENT } from "./generationVerdict.js";
import { Verdict } from "./keepsConstraints.js";
import { parseScoreArgs } from "./parseScoreArgs.js";
import { scoreId } from "./scoreId.js";
import { ScoreName } from "./ScoreName.js";
import { sessionGenerations, type SessionGeneration } from "./sessionGenerations.js";
import { verifyScores } from "./verifyScores.js";
import { writeScore } from "./writeScore.js";

const constraints = { colour: "red", action: "stops in front of a puddle" };
const span = (id: string, itemId: string): Obs => ({ id, traceId: `t-${id}`, type: "SPAN", name: "experiment-item-run", metadata: { dataset_item_id: itemId } });
const gen = (id: string, parent: string, output?: string): Obs => ({
  id, traceId: `t-${parent}`, type: "GENERATION", name: "draft-gemini", parentObservationId: parent, startTime: "2026-12-18T01:15:01.575Z", output,
});
const generation: SessionGeneration = { traceId: "t1", observationId: "o1", startTime: "2026-12-18T01:15:01.575Z", itemId: "i1", constraints, output: "Red. Stops." };

test("arguments: a session ID is required, --run writes, anything else is refused", () => {
  assert.deepEqual(parseScoreArgs(["--session", "s1"]), { sessionId: "s1", write: false });
  assert.deepEqual(parseScoreArgs(["--run", "--session", "s1"]), { sessionId: "s1", write: true });
  for (const argv of [[], ["--run"], ["--session"], ["--session", "--run"], ["--session", " "]]) {
    assert.throws(() => parseScoreArgs(argv), /A session ID is required/, argv.join(" "));
  }
  for (const argv of [["--session", "s1", "--mock"], ["--session", "s1", "--run", "--run"], ["--session", "a", "--session", "b"]]) {
    assert.throws(() => parseScoreArgs(argv), /Unknown or repeated argument/, argv.join(" "));
  }
});

test("score IDs depend only on the observation and the score name", () => {
  assert.equal(scoreId("o1", ScoreName.KeepsConstraints), "o1-keeps_constraints");
  assert.notEqual(scoreId("o1", ScoreName.KeepsConstraints), scoreId("o1", ScoreName.HumanQuality));
});

test("generations are paired with their item span's dataset item; constraints fetched once per item", async () => {
  const fetched: string[] = [];
  const fetchConstraints = async (itemId: string) => (fetched.push(itemId), constraints);
  const observations = [span("s1", "i1"), gen("g1", "s1", "text"), gen("g2", "s1")];
  const found = await sessionGenerations("sess", async () => observations, fetchConstraints);
  assert.deepEqual(found.map((paired) => [paired.observationId, paired.traceId, paired.itemId, paired.output]), [["g1", "t-s1", "i1", "text"], ["g2", "t-s1", "i1", undefined]]);
  assert.deepEqual(fetched, ["i1"]);
  await assert.rejects(sessionGenerations("sess", async () => [span("s1", "i1")], fetchConstraints), { message: "Session sess has no generations" });
  await assert.rejects(sessionGenerations("sess", async () => [gen("g1", "nowhere", "text")], fetchConstraints), /g1 has no experiment item span/);
});

test("verdict: the rule check's reasons are the comment; no output text fails", () => {
  assert.deepEqual(generationVerdict({ output: "A red coat. She stops.", constraints }), {
    verdict: Verdict.Pass,
    comment: 'colour "red" found; action word "stops" found as "stops"; 2 sentence(s), within the limit of 2',
  });
  for (const output of [undefined, "", "  "]) assert.deepEqual(generationVerdict({ output, constraints }), { verdict: Verdict.Fail, comment: NO_OUTPUT_COMMENT });
});

test("a score is a BOOLEAN on the generation with a fixed ID and timestamp; a rejection throws", async () => {
  const sent: unknown[] = [];
  const api = { scores: { create: async (body: unknown[]) => (sent.push(...body), { message: "Accepted" }) } } as never;
  await writeScore(api, generation, { verdict: Verdict.Pass, comment: "ok" }, "c1");
  await writeScore(api, generation, { verdict: Verdict.Fail, comment: "no" }, "c1");
  const expected = { id: "o1-keeps_constraints", traceId: "t1", observationId: "o1", name: "keeps_constraints", dataType: "BOOLEAN", configId: "c1", timestamp: generation.startTime };
  assert.deepEqual(sent, [{ ...expected, value: 1, comment: "ok" }, { ...expected, value: 0, comment: "no" }]);
  const rejecting = { scores: { create: async () => ({ accepted: 0, rejected: 1, errors: [{ message: "bad value" }] }) } } as never;
  await assert.rejects(writeScore(rejecting, generation, { verdict: Verdict.Pass, comment: "ok" }, "c1"), { message: "Score on o1 rejected: bad value" });
});

test("score check: polls until each generation has exactly one score, else reports it", async () => {
  const pages = [["a"], ["a", "b"]];
  assert.deepEqual(await verifyScores(async () => pages.shift() ?? [], ["a", "b"], 3, 0), []);
  assert.deepEqual(await verifyScores(async () => ["a", "a"], ["a", "b"], 2, 0), ["a: 2 scores, expected 1", "b: 0 scores, expected 1"]);
});
