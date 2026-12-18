import assert from "node:assert/strict";
import { test } from "node:test";
import { itemConstraints } from "./itemConstraints.js";

test("constraints: a valid item passes; missing or malformed constraints name the item", () => {
  const valid = { constraints: { colour: "red", action: "stops", camera_moves: 1 } };
  assert.deepEqual(itemConstraints("i1", valid), { colour: "red", action: "stops" });
  const broken = [null, {}, { constraints: null }, { constraints: { colour: "red" } }, { constraints: { colour: " ", action: "stops" } }, { constraints: { colour: "red", action: 3 } }];
  for (const expectedOutput of broken) assert.throws(() => itemConstraints("i1", expectedOutput), /^Error: Dataset item i1: /, JSON.stringify(expectedOutput));
});
