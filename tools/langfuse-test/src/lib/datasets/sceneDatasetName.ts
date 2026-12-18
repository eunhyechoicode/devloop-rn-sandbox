import { readDatasetFiles } from "./readDatasetFiles.js";
import { SCENE_DATASET } from "./sceneDataset.js";
import { serverDatasetName } from "./serverDatasetName.js";

/** The scene dataset's name in Langfuse with this suffix: shot-scenes, or e.g. shot-scenes-test. */
export function sceneDatasetName(suffix: string | undefined): string {
  return serverDatasetName(SCENE_DATASET, suffix, readDatasetFiles().map((file) => file.name));
}
