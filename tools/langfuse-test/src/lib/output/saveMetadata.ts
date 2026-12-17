import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { outputDir } from "./outputDir.js";

const JSON_INDENT = 2;

/** Write outputs/<run_id>/metadata.json: what was made, from which prompt and models. */
export function saveMetadata(runId: string, metadata: Record<string, unknown>): void {
  const body = { run_id: runId, ...metadata, created_at: new Date().toISOString() };
  writeFileSync(join(outputDir(runId), "metadata.json"), JSON.stringify(body, null, JSON_INDENT));
}
