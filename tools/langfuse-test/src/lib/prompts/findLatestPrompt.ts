import { isNotFound } from "../http/isNotFound.js";
import { langfuse } from "../langfuse/langfuse.js";

/** The newest version of a prompt in Langfuse, or undefined when it was never created. */
export async function findLatestPrompt(name: string) {
  try {
    return await langfuse.prompt.get(name, { label: "latest", cacheTtlSeconds: 0, type: "text" });
  } catch (error) {
    if (isNotFound(error, { orMessage: true })) return undefined;
    throw error;
  }
}
