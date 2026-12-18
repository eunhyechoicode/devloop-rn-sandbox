import assert from "node:assert/strict";
import { test } from "node:test";
import { verbStem } from "./verbStem.js";

test("regular forms of one verb share a stem; doubled consonants and a final e are undone", () => {
  const verbs = [
    ["stops", "stop", "stopping", "stopped", "STOPS"],
    ["pulls", "pull", "pulling", "pulled"],
    ["flips", "flip", "flipping", "flipped"],
    ["closes", "close", "closing", "closed"],
    ["passes", "pass", "passing", "passed"],
    ["crosses", "cross", "crossing", "crossed"],
    ["carries", "carry", "carrying", "carried"],
  ];
  for (const forms of verbs) assert.equal(new Set(forms.map(verbStem)).size, 1, forms.join(" "));
});

test("other words keep their own stem, and short words are not cut to one letter", () => {
  assert.notEqual(verbStem("stopwatch"), verbStem("stops"));
  assert.notEqual(verbStem("pulley"), verbStem("pulls"));
  assert.notEqual(verbStem("backstops"), verbStem("stops"));
  assert.equal(verbStem("red"), "red");
  assert.equal(verbStem("sing"), "sing");
});
