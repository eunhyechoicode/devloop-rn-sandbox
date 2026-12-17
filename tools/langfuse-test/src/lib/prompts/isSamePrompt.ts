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
const labelKey = (labels: string[]) => labels.filter((l) => l !== "latest").sort().join();

/** JSON with object keys sorted at every depth, so key order never counts as a difference. */
const stable = (value: unknown) =>
  JSON.stringify(value, (_key, v) =>
    v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v,
  );
