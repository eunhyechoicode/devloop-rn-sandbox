import { isNotFound } from "../http/isNotFound.js";
import { langfuse } from "../langfuse/langfuse.js";
import { PromptLabel } from "./PromptLabel.js";

/** The newest version of a prompt in Langfuse, or undefined when it was never created. */
export async function findLatestPrompt(name: string) {
  try {
    return await langfuse.prompt.get(name, { label: PromptLabel.Latest, cacheTtlSeconds: 0, type: "text" });
  } catch (error) {
    if (isNotFound(error, { orMessage: true })) return undefined;
    throw error;
  }
}
