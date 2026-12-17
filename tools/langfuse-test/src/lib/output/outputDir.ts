import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT_ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../../outputs");

/** outputs/<run_id>/, created on first use. The folder is git-ignored. */
export function outputDir(runId: string): string {
  const dir = join(OUT_ROOT, runId);
  mkdirSync(dir, { recursive: true });
  return dir;
}
