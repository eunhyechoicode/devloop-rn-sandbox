import assert from "node:assert/strict";
import { test } from "node:test";
import { scoreProblem } from "./scoreProblem.js";

const expected = { observationId: "o1", scoreId: "o1-keeps_constraints", configId: "c1" };
const linked = { id: "o1-keeps_constraints", observationId: "o1", configId: "c1" };

test("one score with the expected ID, linked to the expected config, is right", () => {
  assert.equal(scoreProblem(expected, [linked, { ...linked, id: "o2-keeps_constraints", observationId: "o2" }]), undefined);
});

test("missing, duplicate, wrong ID, unlinked and linked elsewhere are each reported", () => {
  const cases: [object[], string][] = [
    [[], "o1: no score"],
    [[linked, { ...linked, id: "other" }], "o1: 2 scores, expected 1"],
    [[{ ...linked, id: "random" }], "o1: score ID random, expected o1-keeps_constraints"],
    [[{ ...linked, configId: null }], "o1: not linked to the config (no config ID)"],
    [[{ ...linked, configId: undefined }], "o1: not linked to the config (no config ID)"],
    [[{ ...linked, configId: "c2" }], "o1: linked to another config, not the looked-up one"],
  ];
  for (const [found, problem] of cases) assert.equal(scoreProblem(expected, found as never), problem);
});
