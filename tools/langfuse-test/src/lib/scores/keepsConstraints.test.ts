import assert from "node:assert/strict";
import { test } from "node:test";
import { keepsConstraints, Verdict } from "./keepsConstraints.js";
import { LengthUnit, measureLength, SHOT_TEXT_LIMIT, VIDEO_PROMPT_LIMIT } from "./lengthLimit.js";

const constraints = { colour: "red", action: "stops in front of a puddle" };
// The results come in the order of the score comment: colour, action, length.
const actionRule = (output: string) => keepsConstraints(output, constraints, SHOT_TEXT_LIMIT).rules[1];

test("action rule: an inflected form passes and the reason names the form found", () => {
  assert.deepEqual(actionRule("The red umbrella stopping at the edge."), {
    passed: true,
    reason: 'action word "stops" found as "stopping"',
  });
  assert.equal(keepsConstraints("A red coat. She stopped.", constraints, SHOT_TEXT_LIMIT).verdict, Verdict.Pass);
  assert.equal(actionRule("A red stopwatch.").reason, 'action word "stops" missing');
});

test("colour rule: an exact whole word, any case; another form or another colour word fails", () => {
  const colourOf = (output: string) => keepsConstraints(output, { colour: "yellow", action: "flips" }, SHOT_TEXT_LIMIT).rules[0];
  assert.deepEqual(colourOf("A YELLOW apron."), { passed: true, reason: 'colour "yellow" found' });
  for (const output of ["A yellowish apron.", "A golden apron."]) {
    assert.deepEqual(colourOf(output), { passed: false, reason: 'colour "yellow" missing' }, output);
  }
});

test("word rule for a video prompt: 60 words pass, 61 fail; punctuation and line breaks are not words", () => {
  const prompt = (words: number) => `A red umbrella stops.\n${Array.from({ length: words - 4 }, () => "rain-soaked,").join(" ")} — !`;
  const lengthOf = (words: number) => keepsConstraints(prompt(words), constraints, VIDEO_PROMPT_LIMIT).rules[2];
  assert.deepEqual(lengthOf(60), { passed: true, reason: "60 word(s), within the limit of 60" });
  assert.deepEqual(lengthOf(61), { passed: false, reason: "61 word(s), over the limit of 60" });
  assert.equal(keepsConstraints(prompt(60), constraints, VIDEO_PROMPT_LIMIT).verdict, Verdict.Pass);
  assert.equal(measureLength("It's\n\na red, wet...  night", LengthUnit.Word), 5);
  // draft-gemini keeps the sentence rule and its comment.
  assert.equal(keepsConstraints("A red coat. She stops.", constraints, SHOT_TEXT_LIMIT).rules[2].reason, "2 sentence(s), within the limit of 2");
});
