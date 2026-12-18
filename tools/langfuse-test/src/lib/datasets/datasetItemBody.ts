import type { DatasetItemFile } from "./readDatasetFiles.js";
import { serverItemId } from "./serverItemId.js";

/** The longest item id Langfuse accepts, in characters. */
const MAX_ITEM_ID_LENGTH = 255;
const ID_PREVIEW_CHARS = 40;

/**
 * The Langfuse item for a scene. Item ids are unique per project, so the server id starts with
 * the dataset name: a test dataset never takes over the real dataset's items.
 */
export function datasetItemBody(datasetName: string, item: DatasetItemFile) {
  const id = serverItemId(datasetName, item.id);
  if (id.length > MAX_ITEM_ID_LENGTH) throw new Error(`Item id ${id.slice(0, ID_PREVIEW_CHARS)}... is longer than the ${MAX_ITEM_ID_LENGTH} characters Langfuse allows`);
  return {
    id,
    input: { scene: item.scene },
    expectedOutput: { constraints: item.constraints },
    metadata: { shot_id: item.id },
  };
}
