import assert from "node:assert/strict";
import { test } from "node:test";
import { countSentences } from "./countSentences.js";
import { hasWholeWord } from "./hasWholeWord.js";
import { keepsConstraints, Verdict } from "./keepsConstraints.js";
import { SHOT_TEXT_LIMIT } from "./lengthLimit.js";

const MAX_SENTENCES = SHOT_TEXT_LIMIT.max;
import { ScoreName } from "./ScoreName.js";

const constraints = { colour: "red", action: "stops in front of a puddle" };
const keeping = "Slow dolly in on the RED umbrella. The figure Stops at the puddle's edge.";

// The results come in the order of the score comment.
const resultsOf = (output: string) => {
  const [colour, action, sentences] = keepsConstraints(output, constraints, SHOT_TEXT_LIMIT).rules;
  return { colour, action, sentences };
};

test("score names are the ones Langfuse shows", () => {
  assert.equal(ScoreName.KeepsConstraints, "keeps_constraints");
  assert.equal(ScoreName.HumanQuality, "human_quality");
});

test("whole words only, ignoring case", () => {
  assert.equal(hasWholeWord("A Red coat.", "red"), true);
  assert.equal(hasWholeWord("red, then blue", "red"), true);
  assert.equal(hasWholeWord("A reddish glow, a tired face.", "red"), false);
  assert.equal(hasWholeWord("a.b", "a+"), false);
});

test("sentences end at . ! or ?; a trailing part without an end counts", () => {
  assert.equal(countSentences(""), 0);
  assert.equal(countSentences("One shot"), 1);
  assert.equal(countSentences("One. Two! Three?"), 3);
  assert.equal(countSentences("Wait... then go."), 2);
  assert.equal(countSentences("Pan left. Then hold"), 2);
});

test("colour rule: passes on the colour word, fails on a missing or partial one", () => {
  assert.deepEqual(resultsOf(keeping).colour, { passed: true, reason: 'colour "red" found' });
  assert.deepEqual(resultsOf("A reddish umbrella stops.").colour, {
    passed: false,
    reason: 'colour "red" missing',
  });
});

test("action rule: only the first word of the action is needed", () => {
  assert.deepEqual(resultsOf("Red umbrella; she stops.").action, {
    passed: true,
    reason: 'action word "stops" found as "stops"',
  });
  assert.deepEqual(resultsOf("Red umbrella in front of a puddle.").action, { passed: false, reason: 'action word "stops" missing' });
  assert.equal(resultsOf("Red umbrella by the backstops.").action.reason, 'action word "stops" missing');
});

test(`sentence rule: at most ${MAX_SENTENCES} sentences`, () => {
  assert.deepEqual(resultsOf(keeping).sentences, {
    passed: true,
    reason: "2 sentence(s), within the limit of 2",
  });
  assert.deepEqual(resultsOf(`${keeping} Cut.`).sentences, {
    passed: false,
    reason: "3 sentence(s), over the limit of 2",
  });
});

test("verdict: pass only when every rule passes, one reason per rule", () => {
  const passing = keepsConstraints(keeping, constraints, SHOT_TEXT_LIMIT);
  assert.equal(passing.verdict, Verdict.Pass);
  assert.deepEqual(passing.rules.map((result) => result.reason), ['colour "red" found', 'action word "stops" found as "Stops"', "2 sentence(s), within the limit of 2"]);
  for (const output of ["Blue umbrella stops.", "Red umbrella waits.", `${keeping} Cut.`]) {
    assert.equal(keepsConstraints(output, constraints, SHOT_TEXT_LIMIT).verdict, Verdict.Fail, output);
  }
});
