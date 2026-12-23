import type { TextPromptClient } from "@langfuse/client";
import { PromptLabel } from "../prompts/PromptLabel.js";

export const PROMPT = "shot-direction";
export const LABEL = PromptLabel.Staging;

export function compileFor(prompt: TextPromptClient, item: { input?: unknown }): string {
  return prompt.compile({ scene: (item.input as { scene: string }).scene });
}
