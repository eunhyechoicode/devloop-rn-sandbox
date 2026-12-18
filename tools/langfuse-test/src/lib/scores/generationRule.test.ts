import assert from "node:assert/strict";
import { test } from "node:test";
import { generationRule, NO_RULE_REASON } from "./generationRule.js";
import { LengthUnit } from "./lengthLimit.js";
import { ScoreName } from "./ScoreName.js";

test("draft-gemini (two sentences) and write-video-prompt (60 words) are scored; known names skip with their reason, others with no rule", () => {
  assert.deepEqual(generationRule("draft-gemini"), { score: ScoreName.KeepsConstraints, length: { unit: LengthUnit.Sentence, max: 2 } });
  assert.deepEqual(generationRule("write-video-prompt"), { score: ScoreName.KeepsConstraints, length: { unit: LengthUnit.Word, max: 60 } });
  assert.deepEqual(generationRule("render-video"), { skip: "a video: judged in the gemini-video run, then scored by hand" });
  assert.match(String((generationRule("judge-video") as { skip?: string }).skip), /video judge's own call/);
  assert.deepEqual(generationRule("mock-script"), { skip: "fixed mock text from the smoke script" });
  assert.deepEqual(generationRule("Draft-Gemini"), { skip: NO_RULE_REASON });
  for (const inherited of ["constructor", "toString", "hasOwnProperty", "__proto__"]) assert.deepEqual(generationRule(inherited), { skip: NO_RULE_REASON }, inherited);
});
