import type { LangfuseClient } from "@langfuse/client";
import { Verdict } from "./keepsConstraints.js";
import { scoreId } from "./scoreId.js";
import { ScoreName } from "./ScoreName.js";
import type { SessionGeneration } from "./sessionGenerations.js";

type Api = Pick<LangfuseClient["api"], "scores">;

const BOOLEAN_DATA_TYPE = "BOOLEAN";
/** A BOOLEAN score is sent as 1 (true) or 0 (false). */
const TRUE_VALUE = 1;
const FALSE_VALUE = 0;

/**
 * Writes the keeps_constraints BOOLEAN score on a generation and waits for the answer, so a
 * rejection throws. The ID and the timestamp (the generation's start) never change, so a second
 * write updates the score in place instead of adding one. `configId` links the score to its score
 * config (see findScoreConfigId).
 */
export async function writeScore(api: Api, generation: SessionGeneration, result: { verdict: Verdict; comment: string }, configId: string): Promise<void> {
  const response = await api.scores.create([{
    id: scoreId(generation.observationId, ScoreName.KeepsConstraints),
    traceId: generation.traceId,
    observationId: generation.observationId,
    name: ScoreName.KeepsConstraints,
    value: result.verdict === Verdict.Pass ? TRUE_VALUE : FALSE_VALUE,
    dataType: BOOLEAN_DATA_TYPE,
    configId,
    comment: result.comment,
    timestamp: generation.startTime,
    ...(generation.environment && { environment: generation.environment }),
  }]);
  if ("rejected" in response && response.rejected > 0) {
    throw new Error(`Score on ${generation.observationId} rejected: ${response.errors.map((error) => error.message).join("; ")}`);
  }
}
