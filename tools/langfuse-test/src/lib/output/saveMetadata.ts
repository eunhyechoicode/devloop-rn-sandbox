import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { outputDir } from "./outputDir.js";

export const METADATA_FILE = "metadata.json";
const JSON_INDENT = 2;

/** Write outputs/<run_id>/metadata.json: what was made, from which prompt and models. */
export function saveMetadata(runId: string, metadata: Record<string, unknown>): void {
  const body = { run_id: runId, ...metadata, created_at: new Date().toISOString() };
  writeFileSync(join(outputDir(runId), METADATA_FILE), JSON.stringify(body, null, JSON_INDENT));
}
