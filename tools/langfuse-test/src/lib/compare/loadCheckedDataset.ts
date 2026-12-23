import { datasetItemBody } from "../datasets/datasetItemBody.js";
import { readDatasetFiles } from "../datasets/readDatasetFiles.js";
import { SCENE_DATASET } from "../datasets/sceneDataset.js";
import { serverDatasetName } from "../datasets/serverDatasetName.js";
import { isNotFound } from "../http/isNotFound.js";
import { stableJson } from "../json/stableJson.js";
import { langfuse } from "../langfuse/langfuse.js";
import type { Dataset } from "./RunPlan.js";

const DATASET = SCENE_DATASET;

/** The dataset in Langfuse must match the YAML file exactly (active items only). */
export async function loadCheckedDataset(suffix: string | undefined): Promise<{ datasetName: string; dataset: Dataset }> {
  const files = readDatasetFiles();
  const file = files.find((datasetFile) => datasetFile.name === DATASET);
  if (!file) throw new Error(`datasets/ has no ${DATASET} file`);
  const datasetName = serverDatasetName(DATASET, suffix, files.map((datasetFile) => datasetFile.name));
  const dataset = await langfuse.dataset.get(datasetName).catch((error) => {
    if (isNotFound(error)) return undefined;
    throw error;
  });
  const key = (item: { id: string; input?: unknown; expectedOutput?: unknown; metadata?: unknown }) =>
    stableJson([item.id, item.input, item.expectedOutput, item.metadata]);
  const wanted = file.items.map((item) => key(datasetItemBody(datasetName, item))).sort();
  if (!dataset || stableJson(dataset.items.map(key).sort()) !== stableJson(wanted)) {
    throw new Error(`Dataset ${datasetName} is missing or differs from datasets/${DATASET}.yaml: run npm run sync-datasets`);
  }
  return { datasetName, dataset };
}
