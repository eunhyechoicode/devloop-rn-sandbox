import type { LangfuseClient } from "@langfuse/client";
import type { FoundScore } from "./ScoreCheck.js";
import { ScoreName } from "./ScoreName.js";

/** The largest page the scores API allows. */
const SCORE_PAGE_SIZE = 100;
const OBSERVATION_SUBJECT = "observation";

type Api = { scores: Pick<LangfuseClient["api"]["scores"], "getMany"> };

/** Every keeps_constraints score on these traces that belongs to an observation, page by page. */
export async function fetchFoundScores(api: Api, traceIds: string[]): Promise<FoundScore[]> {
  const traceId = [...new Set(traceIds)].join(",");
  const found: FoundScore[] = [];
  let cursor: string | undefined;
  do {
    const page = await api.scores.getMany({ traceId, name: ScoreName.KeepsConstraints, fields: "subject,details", limit: SCORE_PAGE_SIZE, cursor });
    for (const score of page.data) {
      if (score.subject?.kind === OBSERVATION_SUBJECT) found.push({ id: score.id, observationId: score.subject.id, configId: score.configId });
    }
    cursor = page.meta.cursor;
  } while (cursor);
  return found;
}
