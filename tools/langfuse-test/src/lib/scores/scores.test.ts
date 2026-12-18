import assert from "node:assert/strict";
import { test } from "node:test";
import { countSentences } from "./countSentences.js";
import { hasWholeWord } from "./hasWholeWord.js";
import { ConstraintRule, keepsConstraints, Verdict } from "./keepsConstraints.js";
import { SHOT_TEXT_LIMIT } from "./lengthLimit.js";

const MAX_SENTENCES = SHOT_TEXT_LIMIT.max;
import { ScoreName } from "./ScoreName.js";

const constraints = { colour: "red", action: "stops in front of a puddle" };
const keeping = "Slow dolly in on the RED umbrella. The figure Stops at the puddle's edge.";

const ruleOf = (output: string, rule: ConstraintRule) => keepsConstraints(output, constraints).rules.find((result) => result.rule === rule);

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
  assert.deepEqual(ruleOf(keeping, ConstraintRule.Colour), { rule: ConstraintRule.Colour, passed: true, reason: 'colour "red" found' });
  assert.deepEqual(ruleOf("A reddish umbrella stops.", ConstraintRule.Colour), {
    rule: ConstraintRule.Colour,
    passed: false,
    reason: 'colour "red" missing',
  });
});

test("action rule: only the first word of the action is needed", () => {
  assert.deepEqual(ruleOf("Red umbrella; she stops.", ConstraintRule.Action), {
    rule: ConstraintRule.Action,
    passed: true,
    reason: 'action word "stops" found as "stops"',
  });
  assert.equal(ruleOf("Red umbrella in front of a puddle.", ConstraintRule.Action)?.passed, false);
  assert.equal(ruleOf("Red umbrella by the backstops.", ConstraintRule.Action)?.reason, 'action word "stops" missing');
});

test(`sentence rule: at most ${MAX_SENTENCES} sentences`, () => {
  assert.deepEqual(ruleOf(keeping, ConstraintRule.Sentences), {
    rule: ConstraintRule.Sentences,
    passed: true,
    reason: "2 sentence(s), within the limit of 2",
  });
  assert.deepEqual(ruleOf(`${keeping} Cut.`, ConstraintRule.Sentences), {
    rule: ConstraintRule.Sentences,
    passed: false,
    reason: "3 sentence(s), over the limit of 2",
  });
});

test("verdict: pass only when every rule passes, one reason per rule", () => {
  const passing = keepsConstraints(keeping, constraints);
  assert.equal(passing.verdict, Verdict.Pass);
  assert.deepEqual(passing.rules.map((result) => result.rule), [ConstraintRule.Colour, ConstraintRule.Action, ConstraintRule.Sentences]);
  for (const output of ["Blue umbrella stops.", "Red umbrella waits.", `${keeping} Cut.`]) {
    assert.equal(keepsConstraints(output, constraints).verdict, Verdict.Fail, output);
  }
});
