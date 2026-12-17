import type { StepResult } from "../observe/StepResult.js";
import { gemini } from "./gemini.js";
import { geminiTextResult } from "./geminiTextResult.js";

/** Ask a Gemini text model once (the client never retries). */
export async function geminiText(model: string, prompt: string): Promise<StepResult<string>> {
  const res = await gemini.models.generateContent({ model, contents: prompt });
  return geminiTextResult(res, model);
}
