import { serverItemId } from "../datasets/serverItemId.js";
import { isRecord } from "../json/isRecord.js";
import { ITEM_SPAN_NAME, type Obs } from "../langfuse/Obs.js";

/**
 * The dataset item of a generation's scene, from two sources in this order: the experiment item
 * span above it (compare-models), else the shot_id in the input of its trace's root span (the
 * single-trace scripts), as an item of `datasetName`. Undefined when neither has one.
 */
export function sceneItemId(generation: Obs, observations: Obs[], datasetName: string): string | undefined {
  const sameTrace = observations.filter((observation) => observation.traceId === generation.traceId);
  const span = sameTrace.find((observation) => observation.id === generation.parentObservationId && observation.name === ITEM_SPAN_NAME);
  const itemId = span?.metadata?.dataset_item_id;
  if (typeof itemId === "string") return itemId;
  const root = sameTrace.find((observation) => !observation.parentObservationId);
  const shotId = isRecord(root?.input) ? root.input.shot_id : undefined;
  return typeof shotId === "string" && shotId ? serverItemId(datasetName, shotId) : undefined;
}
