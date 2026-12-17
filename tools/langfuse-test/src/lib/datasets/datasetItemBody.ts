import type { DatasetItemFile } from "./readDatasetFiles.js";

/**
 * The Langfuse item for a scene. Item ids are unique per project, so the server id starts with
 * the dataset name: a test dataset never takes over the real dataset's items.
 */
export function datasetItemBody(datasetName: string, item: DatasetItemFile) {
  return {
    id: `${datasetName}.${item.id}`,
    input: { scene: item.scene },
    expectedOutput: { constraints: item.constraints },
    metadata: { shot_id: item.id },
  };
}
