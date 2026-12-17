export type Obs = {
  id: string;
  traceId: string;
  type: string;
  name: string;
  parentObservationId?: string | null;
  model?: string | null;
  metadata?: Record<string, unknown> | null;
};
export type Pair = { model: string; runName: string; itemId: string };

/**
 * After flushing, wait until the session in Langfuse holds, for every planned (model, item) pair,
 * its experiment item span (run name + dataset item ID) AND a generation of that model directly
 * under it in the same trace. Ingestion is asynchronous, so it polls. Returns what is missing.
 */
export async function verifyExport(fetchObs: () => Promise<Obs[]>, planned: Pair[], tries = 20, waitMs = 1500) {
  let missing: string[] = [];
  for (let i = 0; i < tries; i++) {
    const obs = await fetchObs();
    missing = planned.flatMap(({ model, runName, itemId }) => {
      const item = obs.find((o) => o.name === "experiment-item-run" &&
        o.metadata?.experiment_run_name === runName && String(o.metadata?.dataset_item_id) === itemId);
      if (!item) return [`${model} ${itemId}: no experiment item span`];
      const gen = obs.find((o) => o.type === "GENERATION" && o.parentObservationId === item.id && o.traceId === item.traceId && o.model === model);
      return gen ? [] : [`${model} ${itemId}: no generation under its item span`];
    });
    if (!missing.length) break;
    await new Promise((res) => setTimeout(res, waitMs));
  }
  return missing;
}
