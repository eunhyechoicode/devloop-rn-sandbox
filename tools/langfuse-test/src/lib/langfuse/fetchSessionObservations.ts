import type { Obs } from "../compare/verifyExport.js";
import { langfuse } from "./langfuse.js";

const OBSERVATION_FETCH_LIMIT = 1000;

/** The observations of one session (one page of up to 1000), with the given field groups. */
export async function fetchSessionObservations(sessionId: string, fields: string): Promise<Obs[]> {
  return (await langfuse.api.observations.getMany({ sessionId, fields, limit: OBSERVATION_FETCH_LIMIT })).data as Obs[];
}
