import { DATASET_SUFFIX_ENV } from "./datasetSuffixEnv.js";

/** Datasets that sync and compare runs must never read or write. */
const PROTECTED = new Set(["demo-shot-scenes"]);
/** Real datasets: a run with a suffix may never resolve to one, whatever the YAML files say. */
const REAL = new Set(["shot-scenes"]);

/**
 * The dataset name in Langfuse: the file's name plus the shell's LF_DATASET_SUFFIX (e.g. "-test"
 * gives "shot-scenes-test"), so mock and test runs never write to a real dataset. Unset means the
 * real name; an explicitly empty suffix, or one that turns a name into a real dataset name
 * (REAL or any of `sourceNames`), is refused before any network call.
 */
export function serverDatasetName(name: string, suffix: string | undefined, sourceNames: string[]): string {
  if (suffix !== undefined && !/^(-[a-z0-9]+)+$/.test(suffix)) {
    throw new Error(`${DATASET_SUFFIX_ENV} must look like "-test" or be unset, got "${suffix}"`);
  }
  const server = name + (suffix ?? "");
  if (suffix !== undefined && (REAL.has(server) || sourceNames.includes(server))) {
    throw new Error(`${DATASET_SUFFIX_ENV} "${suffix}" turns ${name} into the real dataset ${server}`);
  }
  if (PROTECTED.has(server)) throw new Error(`Dataset ${server} is protected and is never touched`);
  return server;
}
