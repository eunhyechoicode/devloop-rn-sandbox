import type { StepResult } from "../observe/StepResult.js";
import { geminiUsage } from "./geminiUsage.js";

type Response = {
  text?: string;
  modelVersion?: string;
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number };
};

/**
 * A Gemini text response as a StepResult. Usage is read first: thinking tokens are billed as
 * output, and a response without text throws an error that still carries the usage it billed.
 */
export function geminiTextResult(res: Response, model: string): StepResult<string> {
  const u = res.usageMetadata;
  const billedOutput = u?.candidatesTokenCount == null && u?.thoughtsTokenCount == null
    ? undefined
    : (u?.candidatesTokenCount ?? 0) + (u?.thoughtsTokenCount ?? 0);
  const usage = geminiUsage(u?.promptTokenCount, billedOutput);
  const text = res.text?.trim();
  if (!text) throw Object.assign(new Error("No text in response"), { usage });
  return { value: text, output: text, usage, metadata: { returned_model: res.modelVersion ?? model } };
}
