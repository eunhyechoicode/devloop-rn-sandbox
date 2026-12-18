import type { LangfuseClient } from "@langfuse/client";
import { parseRawJson } from "../json/parseRawJson.js";
import type { Obs } from "./Obs.js";

const OBSERVATION_PAGE_SIZE = 1000;

type Api = { observations: Pick<LangfuseClient["api"]["observations"], "getMany"> };
/** Which observations to read: one session's or one trace's. */
export type ObservationFilter = { sessionId: string } | { traceId: string };

/**
 * Every observation of one session or one trace, with the given field groups. Follows the cursor
 * until it is absent; a page may be empty while a cursor is still present. `input` arrives as a raw
 * string and is parsed here, once.
 */
export async function fetchObservations(api: Api, filter: ObservationFilter, fields: string): Promise<Obs[]> {
  const observations: Obs[] = [];
  let cursor: string | undefined;
  do {
    const page = await api.observations.getMany({ ...filter, fields, limit: OBSERVATION_PAGE_SIZE, cursor });
    for (const observation of page.data) observations.push({ ...observation, input: parseRawJson(observation.input) } as Obs);
    cursor = page.meta.cursor;
  } while (cursor);
  return observations;
}
