import assert from "node:assert/strict";
import { test } from "node:test";
import type { Decisions } from "@google/genai";
import { mockDecide } from "../gemini/mockVideo.js";
import { parseJudgment } from "./parseJudgment.js";

const good = () => mockDecide({} as never);
const withQuality = async (probabilities: Record<string, number>) => {
  const response = await good();
  return { ...response, answers: { ...response.answers, overall_quality: { type: "score", score: 0, confidence: 0.5, legend: {}, probabilities } } } as Decisions.CreateDecisionResponse;
};

test("parsing: the most probable level index + 1 is the score, at both ends; yes from P(true) >= 0.5", async () => {
  const judgment = parseJudgment(await good());
  assert.deepEqual([judgment.level, judgment.score, judgment.answers.action_matches], [3, 4, { yes: false, confidence: 0.8 }]);
  assert.equal(parseJudgment(await withQuality({ "0": 0.7, "1": 0, "2": 0, "3": 0, "4": 0.3 })).score, 1);
  assert.equal(parseJudgment(await withQuality({ "0": 0.1, "1": 0, "2": 0, "3": 0, "4": 0.9 })).score, 5);
});

test("a blocked, incomplete or out-of-range answer is a failed judge", async () => {
  assert.throws(() => parseJudgment({ prompt_feedback: { block_reason: "safety" } }), /judge blocked: safety/);
  const { no_glitches: _dropped, ...incomplete } = (await good()).answers ?? {};
  assert.throws(() => parseJudgment({ answers: incomplete }), /no_glitches missing or out of range/);
  const invalid: Record<string, number>[] = [
    { "0": 0, "1": 0, "2": 0, "3": 0, "4": 1.1 }, // a probability above 1
    { "0": -0.1, "1": 0, "2": 0, "3": 0.9, "4": 0 }, // a negative one
    { "0": 0, "1": 0, "2": 0, "3": 0.5, "4": 0.4, "5": 0.1 }, // a sixth level
    { "": 1 }, // not a level
    { "0": 0, "1": 0, "2": 0, "3": 0, "4": 0 }, // no winner above 0
  ];
  for (const probabilities of invalid) {
    const answer = await withQuality(probabilities);
    assert.throws(() => parseJudgment(answer), /overall_quality missing or out of range/, JSON.stringify(probabilities));
  }
});
