import { serverItemId } from "../datasets/serverItemId.js";
import { isRecord } from "../json/isRecord.js";
import { ITEM_SPAN_NAME, type Obs } from "../langfuse/Obs.js";

/**
 * The dataset item of a generation's scene, from two sources in this order: the experiment item
 * span above it (compare-models), else the shot_id in the input of its trace's root span (the
 * single-trace scripts), as an item of `datasetName`. The root span is the parentless observation
 * that has a shot_id. Undefined when neither source has one.
 */
export function sceneItemId(generation: Obs, observations: Obs[], datasetName: string): string | undefined {
  const sameTrace = observations.filter((observation) => observation.traceId === generation.traceId);
  const span = sameTrace.find((observation) => observation.id === generation.parentObservationId && observation.name === ITEM_SPAN_NAME);
  const itemId = span?.metadata?.dataset_item_id;
  if (typeof itemId === "string") return itemId;
  // The parentless observation whose input carries a shot_id, whatever order the API returns.
  const shotIds = sameTrace.map((observation) => (!observation.parentObservationId && isRecord(observation.input) ? observation.input.shot_id : undefined));
  const shotId = shotIds.find((value): value is string => typeof value === "string" && value !== "");
  return shotId ? serverItemId(datasetName, shotId) : undefined;
}
