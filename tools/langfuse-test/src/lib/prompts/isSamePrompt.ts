import { stableJson as stable } from "../json/stableJson.js";
import { PromptLabel } from "./PromptLabel.js";
import type { PromptFile } from "./readPromptFiles.js";

type Remote = { prompt: string; config: unknown; labels: string[] };

/** True when the YAML file and the Langfuse version have the same text, config and labels. */
export function isSamePrompt(file: PromptFile, remote: Remote): boolean {
  return (
    file.prompt === remote.prompt &&
    stable(file.config ?? {}) === stable(remote.config ?? {}) &&
    labelKey(file.labels ?? []) === labelKey(remote.labels)
  );
}

// "latest" is managed by Langfuse, so it never counts as a difference.
const labelKey = (labels: string[]) => labels.filter((label) => label !== PromptLabel.Latest).sort().join();
