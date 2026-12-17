import assert from "node:assert/strict";
import { test } from "node:test";
import { geminiTextResult } from "./geminiTextResult.js";

test("gemini responses: usage is kept, also when there is no text or only thinking", () => {
  const usageMetadata = { promptTokenCount: 100, candidatesTokenCount: 20, thoughtsTokenCount: 30 };
  assert.deepEqual(geminiTextResult({ text: " hi ", usageMetadata: usageMetadata }, "m").usage, { input: 100, output: 50 });
  const noText: [object, Record<string, number>][] = [
    [{ text: "", usageMetadata: usageMetadata }, { input: 100, output: 50 }],
    [{ usageMetadata: { promptTokenCount: 100, thoughtsTokenCount: 30 } }, { input: 100, output: 30 }],
    [{ text: "  " }, {}],
  ];
  for (const [res, usage] of noText) {
    assert.throws(() => geminiTextResult(res, "m"), (error: { message: string; usage: unknown }) => {
      assert.equal(error.message, "No text in response");
      assert.deepEqual(error.usage, usage);
      return true;
    });
  }
});
