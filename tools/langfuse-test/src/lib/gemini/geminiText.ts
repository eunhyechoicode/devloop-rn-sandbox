import type { StepResult } from "../observe/StepResult.js";
import { gemini } from "./gemini.js";
import { geminiUsage } from "./geminiUsage.js";

/** Ask a Gemini text model. Thinking tokens are billed as output, so they are added to it. */
export async function geminiText(model: string, prompt: string): Promise<StepResult<string>> {
  const res = await gemini.models.generateContent({ model, contents: prompt });
  const text = res.text?.trim();
  if (!text) throw new Error("No text in response");

  const u = res.usageMetadata;
  const output = u?.candidatesTokenCount;
  return {
    value: text,
    output: text,
    usage: geminiUsage(u?.promptTokenCount, output == null ? undefined : output + (u?.thoughtsTokenCount ?? 0)),
    metadata: { returned_model: res.modelVersion ?? model },
  };
}
