import type { ScoreConfigRef } from "../scoreConfigs/findScoreConfigId.js";
import type { ScoreArgs } from "./parseScoreArgs.js";
import type { ExpectedScore } from "./ScoreCheck.js";
import { scoreId } from "./scoreId.js";
import { GenerationOutcome, type PlannedGeneration, type SessionGeneration } from "./sessionGenerations.js";

/** What score-run prints before scoring, what it scores, and what the read-back must then find. */
export type ScoreRunPlan = { header: string; skipLines: string[]; generations: SessionGeneration[]; expected: ExpectedScore[] };

/** Printed, with exit 0, when every generation was skipped: there is nothing to write or check. */
export const NOTHING_TO_SCORE = "nothing to score: every generation was skipped, nothing written";

export function scoreRunPlan(args: ScoreArgs, planned: PlannedGeneration[], config: ScoreConfigRef): ScoreRunPlan {
  const generations = planned.flatMap((entry) => (entry.outcome === GenerationOutcome.Score ? [entry.generation] : []));
  const skipLines = planned.flatMap((entry) => (entry.outcome === GenerationOutcome.Skip ? [`skipped | ${entry.name} | ${entry.observationId} | ${entry.reason}`] : []));
  const mode = args.write ? `writing: scores link to config ${config.name}` : `dry run: scores will link to config ${config.name}`;
  return {
    header: `${args.target} ${args.id} | ${generations.length} to score, ${skipLines.length} skipped | ${mode}`,
    skipLines,
    generations,
    expected: generations.map(({ observationId }) => ({ observationId, scoreId: scoreId(observationId, config.name), configId: config.id })),
  };
}
