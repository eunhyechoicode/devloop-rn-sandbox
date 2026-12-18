import assert from "node:assert/strict";
import { test } from "node:test";
import { ConstraintRule, keepsConstraints, Verdict } from "./keepsConstraints.js";
import { LengthUnit, measureLength, VIDEO_PROMPT_LIMIT } from "./lengthLimit.js";

const constraints = { colour: "red", action: "stops in front of a puddle" };
const actionRule = (output: string) => keepsConstraints(output, constraints).rules.find((result) => result.rule === ConstraintRule.Action);

test("action rule: an inflected form passes and the reason names the form found", () => {
  assert.deepEqual(actionRule("The red umbrella stopping at the edge."), {
    rule: ConstraintRule.Action,
    passed: true,
    reason: 'action word "stops" found as "stopping"',
  });
  assert.equal(keepsConstraints("A red coat. She stopped.", constraints).verdict, Verdict.Pass);
  assert.equal(actionRule("A red stopwatch.")?.reason, 'action word "stops" missing');
});

test("colour rule: an exact whole word, any case; another form or another colour word fails", () => {
  const colourOf = (output: string) => keepsConstraints(output, { colour: "yellow", action: "flips" }).rules.find((result) => result.rule === ConstraintRule.Colour);
  assert.equal(colourOf("A YELLOW apron.")?.passed, true);
  for (const output of ["A yellowish apron.", "A golden apron."]) {
    assert.deepEqual(colourOf(output), { rule: ConstraintRule.Colour, passed: false, reason: 'colour "yellow" missing' }, output);
  }
});

test("word rule for a video prompt: 60 words pass, 61 fail; punctuation and line breaks are not words", () => {
  const prompt = (words: number) => `A red umbrella stops.\n${Array.from({ length: words - 4 }, () => "rain-soaked,").join(" ")} — !`;
  const lengthOf = (words: number) => keepsConstraints(prompt(words), constraints, VIDEO_PROMPT_LIMIT).rules.find((result) => result.rule === ConstraintRule.Words);
  assert.deepEqual(lengthOf(60), { rule: ConstraintRule.Words, passed: true, reason: "60 word(s), within the limit of 60" });
  assert.deepEqual(lengthOf(61), { rule: ConstraintRule.Words, passed: false, reason: "61 word(s), over the limit of 60" });
  assert.equal(keepsConstraints(prompt(60), constraints, VIDEO_PROMPT_LIMIT).verdict, Verdict.Pass);
  assert.equal(measureLength("It's\n\na red, wet...  night", LengthUnit.Word), 5);
  // draft-gemini keeps the sentence rule and its comment.
  assert.equal(keepsConstraints("A red coat. She stops.", constraints).rules[2].reason, "2 sentence(s), within the limit of 2");
});
