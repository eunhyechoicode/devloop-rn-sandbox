import type { LangfuseClient } from "@langfuse/client";
import type { Obs } from "./Obs.js";

const OBSERVATION_PAGE_SIZE = 1000;

type Api = { observations: Pick<LangfuseClient["api"]["observations"], "getMany"> };

/**
 * Every observation of one session, with the given field groups. Follows the cursor until it is
 * absent; a page may be empty while a cursor is still present.
 */
export async function fetchSessionObservations(api: Api, sessionId: string, fields: string): Promise<Obs[]> {
  const observations: Obs[] = [];
  let cursor: string | undefined;
  do {
    const page = await api.observations.getMany({ sessionId, fields, limit: OBSERVATION_PAGE_SIZE, cursor });
    for (const observation of page.data) observations.push(observation as Obs);
    cursor = page.meta.cursor;
  } while (cursor);
  return observations;
}
