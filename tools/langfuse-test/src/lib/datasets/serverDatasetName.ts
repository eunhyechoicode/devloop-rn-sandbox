// Read after ../env/env.ts so LF_DATASET_SUFFIX may also come from the settings file.
import "../env/env.js";

/** Datasets that sync and compare runs must never read or write. */
const PROTECTED = new Set(["demo-shot-scenes"]);

/**
 * The dataset name in Langfuse: the file's name plus LF_DATASET_SUFFIX (e.g. "-test" gives
 * "shot-scenes-test"), so mock and test runs never write to the real dataset.
 */
export function serverDatasetName(name: string): string {
  const suffix = process.env.LF_DATASET_SUFFIX ?? "";
  if (!/^(-[a-z0-9]+)*$/.test(suffix)) throw new Error(`LF_DATASET_SUFFIX must look like "-test", got "${suffix}"`);
  const server = name + suffix;
  if (PROTECTED.has(server)) throw new Error(`Dataset ${server} is protected and is never touched`);
  return server;
}
