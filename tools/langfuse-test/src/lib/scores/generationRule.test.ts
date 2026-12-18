import assert from "node:assert/strict";
import { test } from "node:test";
import { generationRule, NO_RULE_REASON } from "./generationRule.js";
import { ScoreName } from "./ScoreName.js";

test("only draft-gemini has a score; known names skip with their reason, others with no rule", () => {
  assert.deepEqual(generationRule("draft-gemini"), { score: ScoreName.KeepsConstraints });
  assert.deepEqual(generationRule("render-video"), { skip: "a video, scored by hand" });
  assert.deepEqual(generationRule("mock-script"), { skip: "fixed mock text from the smoke script" });
  assert.deepEqual(generationRule("Draft-Gemini"), { skip: NO_RULE_REASON });
  for (const inherited of ["constructor", "toString", "hasOwnProperty", "__proto__"]) assert.deepEqual(generationRule(inherited), { skip: NO_RULE_REASON }, inherited);
});
