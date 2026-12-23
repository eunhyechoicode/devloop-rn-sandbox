import type { LangfuseClient } from "@langfuse/client";
import { errorMessage } from "../error/errorMessage.js";
import type { StepOutcome } from "../observe/generation.js";
import type { GenerationRef } from "../observe/GenerationRef.js";
import { generationRule } from "./generationRule.js";
import { generationVerdict } from "./generationVerdict.js";
import type { ItemConstraints } from "./itemConstraints.js";
import { ScoreName } from "./ScoreName.js";
import type { SessionGeneration } from "./sessionGenerations.js";
import { writeScore } from "./writeScore.js";

/** One generation just made in this run, with the scene it should keep. */
export type FinishedGeneration = { name: string; generation: GenerationRef; output?: string; itemId: string; constraints: ItemConstraints };

export enum ScoreStepResult {
  Scored = "scored",
  /** The generation's name has no rule (see generationRule): nothing is written. */
  Skipped = "skipped",
  /** Scoring or writing threw: reported with the retry command, never thrown. */
  Failed = "failed",
}

/**
 * The in-run score step, right after a generation: the same verdict, score ID, timestamp and config
 * link as score-run, from what the run already has (nothing is read back). A false verdict is a
 * score, not a failure.
 */
export async function scoreStep(api: Pick<LangfuseClient["api"], "scores">, finished: FinishedGeneration, configId: string, retryCommand: string): Promise<ScoreStepResult> {
  const rule = generationRule(finished.name);
  if ("skip" in rule) return ScoreStepResult.Skipped;
  const { observationId } = finished.generation;
  try {
    const target: SessionGeneration = { ...finished.generation, output: finished.output, itemId: finished.itemId, constraints: finished.constraints, lengthLimit: rule.length };
    const result = generationVerdict(target);
    await writeScore(api, target, result, configId);
    console.log(`score ${ScoreName.KeepsConstraints} | ${observationId} | ${result.verdict} | ${result.comment}`);
    return ScoreStepResult.Scored;
  } catch (error) {
    console.error(`score step failed for ${observationId}: ${errorMessage(error)}. Retry: ${retryCommand}`);
    return ScoreStepResult.Failed;
  }
}

/** The scene a generation should keep: its dataset item and that item's constraints. */
export type SceneItem = { itemId: string; constraints: ItemConstraints };

/** scoreStep on a runStep outcome: a failed model call has no output and scores false, as in score-run. */
export function scoreOutcome(api: Pick<LangfuseClient["api"], "scores">, outcome: StepOutcome<string>, scene: SceneItem, configId: string, retryCommand: string) {
  const output = outcome.ok ? outcome.value : undefined;
  return scoreStep(api, { name: outcome.name, generation: outcome.generation, output, ...scene }, configId, retryCommand);
}
