import type { StepResult } from "../observe/StepResult.js";
import { gemini } from "./gemini.js";
import { geminiTextResult } from "./geminiTextResult.js";

/** A text model call: what geminiText does, and what the mock stands in for. */
export type ModelCaller = (model: string, prompt: string) => Promise<StepResult<string>>;

/** Ask a Gemini text model once (the client never retries). */
export async function geminiText(model: string, prompt: string): Promise<StepResult<string>> {
  const res = await gemini.models.generateContent({ model, contents: prompt });
  return geminiTextResult(res, model);
}
