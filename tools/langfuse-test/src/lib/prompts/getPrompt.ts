import { langfuse } from "../langfuse/langfuse.js";
import { PromptLabel } from "./PromptLabel.js";

const LABEL = process.env.LF_PROMPT_LABEL ?? PromptLabel.Staging;

/**
 * Fetch a fixed prompt from Langfuse and fill in its variables.
 * Fails rather than falling back: a run must not mix prompt versions (guide section 5).
 */
export async function getPrompt(name: string, variables: Record<string, string>) {
  const template = await langfuse.prompt.get(name, { label: LABEL, type: "text" });
  return { text: template.compile(variables), template, label: LABEL };
}
