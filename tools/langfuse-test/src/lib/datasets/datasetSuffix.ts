import { DATASET_SUFFIX_ENV } from "./datasetSuffixEnv.js";

/** The shell's LF_DATASET_SUFFIX. A mock run (`mockFlag`) requires it, so it never reads or writes the real dataset. */
export function datasetSuffix(mockFlag?: string): string | undefined {
  const suffix = process.env[DATASET_SUFFIX_ENV];
  if (mockFlag && suffix === undefined) {
    throw new Error(`${mockFlag} needs ${DATASET_SUFFIX_ENV} (e.g. -test), so mock runs never land on the real dataset`);
  }
  return suffix;
}
