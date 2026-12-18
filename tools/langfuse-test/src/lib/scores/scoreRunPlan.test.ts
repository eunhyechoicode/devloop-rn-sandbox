import assert from "node:assert/strict";
import { test } from "node:test";
import { ScoreName } from "./ScoreName.js";
import { SHOT_TEXT_LIMIT } from "./lengthLimit.js";
import { ScoreTarget } from "./parseScoreArgs.js";
import { NOTHING_TO_SCORE, scoreCheckLine, scoreRunPlan } from "./scoreRunPlan.js";
import { GenerationOutcome, type PlannedGeneration } from "./sessionGenerations.js";

const config = { name: ScoreName.KeepsConstraints, id: "c1" };
const generation = { traceId: "t1", observationId: "g1", startTime: "2026-12-18T01:15:01.575Z", itemId: "shot-scenes.sh012", constraints: { colour: "red", action: "stops" }, lengthLimit: SHOT_TEXT_LIMIT };
const scored: PlannedGeneration = { outcome: GenerationOutcome.Score, generation };
const skipped = (observationId: string, name: string, reason: string): PlannedGeneration => ({ outcome: GenerationOutcome.Skip, observationId, name, reason });

test("a trace with one scored and two skipped generations: header, one line per skip, read-back for the scored one only", () => {
  const planned = [skipped("g0", "write-video-prompt", "no rule for this generation name"), scored, skipped("g2", "render-video", "a video, scored by hand")];
  const plan = scoreRunPlan({ target: ScoreTarget.Trace, id: "t1", write: false }, planned, config);
  assert.equal(plan.header, "trace t1 | 1 to score, 2 skipped | dry run: scores will link to config keeps_constraints");
  assert.deepEqual(plan.skipLines, ["skipped | write-video-prompt | g0 | no rule for this generation name", "skipped | render-video | g2 | a video, scored by hand"]);
  assert.deepEqual(plan.generations, [generation]);
  assert.deepEqual(plan.expected, [{ observationId: "g1", scoreId: "g1-keeps_constraints", configId: "c1" }]);
});

test("all skipped: nothing to score or check; a session with --run says the scores link to the config", () => {
  const plan = scoreRunPlan({ target: ScoreTarget.Trace, id: "t1", write: true }, [skipped("g1", "mock-script", "fixed mock text from the smoke script")], config);
  assert.deepEqual([plan.generations, plan.expected], [[], []]);
  assert.equal(plan.header, "trace t1 | 0 to score, 1 skipped | writing: scores link to config keeps_constraints");
  assert.match(NOTHING_TO_SCORE, /^nothing to score/);
  const session = scoreRunPlan({ target: ScoreTarget.Session, id: "s1", write: true }, [scored], config);
  assert.equal(session.header, "session s1 | 1 to score, 0 skipped | writing: scores link to config keeps_constraints");
});

test("the read-back line uses the singular for one", () => {
  assert.equal(scoreCheckLine(1, "keeps_constraints"), "score check: 1 generation, 1 keeps_constraints score, all linked to the config");
  assert.equal(scoreCheckLine(12, "keeps_constraints"), "score check: 12 generations, 12 keeps_constraints scores, all linked to the config");
});
