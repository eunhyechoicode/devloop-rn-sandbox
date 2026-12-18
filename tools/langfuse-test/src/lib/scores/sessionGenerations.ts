import { GENERATION_TYPE, ITEM_SPAN_NAME, type Obs } from "../langfuse/Obs.js";
import type { SceneConstraints } from "../datasets/readDatasetFiles.js";

export type ItemConstraints = Pick<SceneConstraints, "colour" | "action">;

/** A generation of the session with what scoring it needs. */
export type SessionGeneration = {
  traceId: string;
  observationId: string;
  startTime: string;
  environment?: string;
  output?: string;
  itemId: string;
  constraints: ItemConstraints;
};

/**
 * Every generation of a session, paired with the dataset item of the experiment item span above it
 * and that item's constraints. A generation without such a span, or a session without generations,
 * is an error. Each item's constraints are fetched once.
 */
export async function sessionGenerations(sessionId: string, fetchObs: () => Promise<Obs[]>, fetchConstraints: (itemId: string) => Promise<ItemConstraints>) {
  const observations = await fetchObs();
  const generations = observations.filter((observation) => observation.type === GENERATION_TYPE);
  if (!generations.length) throw new Error(`Session ${sessionId} has no generations`);
  const constraintsByItem = new Map<string, Promise<ItemConstraints>>();
  return Promise.all(generations.map(async (generation): Promise<SessionGeneration> => {
    const span = observations.find((observation) => observation.id === generation.parentObservationId && observation.traceId === generation.traceId && observation.name === ITEM_SPAN_NAME);
    const itemId = span?.metadata?.dataset_item_id;
    if (typeof itemId !== "string" || !generation.startTime) throw new Error(`Generation ${generation.id} has no experiment item span or start time`);
    const constraints = constraintsByItem.get(itemId) ?? fetchConstraints(itemId);
    constraintsByItem.set(itemId, constraints);
    return {
      traceId: generation.traceId,
      observationId: generation.id,
      startTime: generation.startTime,
      environment: generation.environment ?? undefined,
      output: generation.output || undefined,
      itemId,
      constraints: await constraints,
    };
  }));
}
