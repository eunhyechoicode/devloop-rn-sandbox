import type { TextPromptClient } from "@langfuse/client";
import { PromptLabel } from "../prompts/PromptLabel.js";
import { SHOT_DIRECTION_PROMPT } from "../prompts/shotDirectionPrompt.js";

export const PROMPT = SHOT_DIRECTION_PROMPT;
export const LABEL = PromptLabel.Staging;

export function compileFor(prompt: TextPromptClient, item: { input?: unknown }): string {
  return prompt.compile({ scene: (item.input as { scene: string }).scene });
}
