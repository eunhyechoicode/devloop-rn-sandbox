export type Obs = {
  id: string;
  traceId: string;
  type: string;
  name: string;
  parentObservationId?: string | null;
  model?: string | null;
  metadata?: Record<string, unknown> | null;
  /** Only with the "time" field group. */
  startTime?: string;
  /** Only with the "io" field group; Langfuse returns it as a raw string. */
  output?: string | null;
  environment?: string | null;
};
/** The span name Langfuse gives each item of an experiment run. */
export const ITEM_SPAN_NAME = "experiment-item-run";
export const GENERATION_TYPE = "GENERATION";
const EXPORT_POLL_TRIES = 20;
const EXPORT_POLL_WAIT_MS = 1500;

export type Pair = { model: string; runName: string; itemId: string };

/**
 * After flushing, wait until the session in Langfuse holds, for every planned (model, item) pair,
 * its experiment item span (run name + dataset item ID) AND a generation of that model directly
 * under it in the same trace. Ingestion is asynchronous, so it polls. Returns what is missing.
 */
export async function verifyExport(fetchObs: () => Promise<Obs[]>, planned: Pair[], tries = EXPORT_POLL_TRIES, waitMs = EXPORT_POLL_WAIT_MS) {
  let missing: string[] = [];
  for (let i = 0; i < tries; i++) {
    const obs = await fetchObs();
    missing = planned.flatMap(({ model, runName, itemId }) => {
      const item = obs.find((observation) => observation.name === ITEM_SPAN_NAME &&
        observation.metadata?.experiment_run_name === runName && String(observation.metadata?.dataset_item_id) === itemId);
      if (!item) return [`${model} ${itemId}: no matching item span`];
      const gen = obs.find((observation) => observation.type === GENERATION_TYPE && observation.parentObservationId === item.id && observation.traceId === item.traceId && observation.model === model);
      return gen ? [] : [`${model} ${itemId}: no generation under its item span`];
    });
    if (!missing.length) break;
    await new Promise((res) => setTimeout(res, waitMs));
  }
  return missing;
}
