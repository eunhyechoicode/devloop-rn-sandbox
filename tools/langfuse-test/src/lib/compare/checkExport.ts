import { fetchObservations } from "../langfuse/fetchObservations.js";
import { langfuse } from "../langfuse/langfuse.js";
import { flush } from "../langfuse/otel.js";
import { verifyExport, type Pair } from "./verifyExport.js";

/** Every planned pair must be in Langfuse: item span + generation under it. Calls are never repeated. */
export async function checkExport(runId: string, planned: Pair[]): Promise<string[]> {
  await flush();
  const fetchObs = () => fetchObservations(langfuse.api, { sessionId: runId }, "core,basic,model,metadata");
  const missing = await verifyExport(fetchObs, planned);
  for (const problem of missing) console.error(`export check: ${problem} (calls are not repeated)`);
  return missing;
}
