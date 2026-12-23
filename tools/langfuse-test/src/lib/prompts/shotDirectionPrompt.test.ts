import assert from "node:assert/strict";
import { test } from "node:test";
import { SHOT_DIRECTION_PROMPT } from "./shotDirectionPrompt.js";

test("gemini-text and compare-models ask Langfuse for the prompt shot-direction", () => {
  assert.equal(SHOT_DIRECTION_PROMPT, "shot-direction");
});
