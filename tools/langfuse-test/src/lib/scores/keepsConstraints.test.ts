import assert from "node:assert/strict";
import { test } from "node:test";
import { ConstraintRule, keepsConstraints, Verdict } from "./keepsConstraints.js";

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
