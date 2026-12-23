import { mkdirSync } from "node:fs";
import { join } from "node:path";

const OUT_ROOT = join(import.meta.dirname, "../../../outputs");

/** outputs/<run_id>/, created on first use. The folder is git-ignored. */
export function outputDir(runId: string): string {
  const dir = join(OUT_ROOT, runId);
  mkdirSync(dir, { recursive: true });
  return dir;
}
