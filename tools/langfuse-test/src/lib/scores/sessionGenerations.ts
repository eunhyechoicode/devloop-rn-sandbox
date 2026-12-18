import { GENERATION_TYPE, type Obs } from "../langfuse/Obs.js";
import type { SceneConstraints } from "../datasets/readDatasetFiles.js";
import { generationRule } from "./generationRule.js";
import type { LengthLimit } from "./lengthLimit.js";
import { sceneItemId } from "./sceneItemId.js";

export type ItemConstraints = Pick<SceneConstraints, "colour" | "action">;

/** A generation with what scoring it needs. */
export type SessionGeneration = {
  traceId: string;
  observationId: string;
  startTime: string;
  environment?: string;
  output?: string;
  itemId: string;
  constraints: ItemConstraints;
  /** From the generation's rule: shot text in sentences, a video prompt in words. */
  lengthLimit: LengthLimit;
};

export enum GenerationOutcome {
  Score = "score",
  Skip = "skip",
}

/** Per generation: to score, or skipped with the reason its name gives. */
export type PlannedGeneration =
  | { outcome: GenerationOutcome.Score; generation: SessionGeneration }
  | { outcome: GenerationOutcome.Skip; observationId: string; name: string; reason: string };

/**
 * Every generation of a session or a trace (`label` names it in errors). A generation whose name
 * has a rule is paired with its scene's dataset item (see sceneItemId) and that item's constraints,
 * fetched once per item; any other generation is skipped. No generations at all, or a scored one
 * without a scene item or start time, is an error.
 */
export async function sessionGenerations(label: string, fetchObs: () => Promise<Obs[]>, fetchConstraints: (itemId: string) => Promise<ItemConstraints>, datasetName: string) {
  const observations = await fetchObs();
  const generations = observations.filter((observation) => observation.type === GENERATION_TYPE);
  if (!generations.length) throw new Error(`${label} has no generations`);
  const constraintsByItem = new Map<string, Promise<ItemConstraints>>();
  return Promise.all(generations.map(async (generation): Promise<PlannedGeneration> => {
    const rule = generationRule(generation.name);
    if ("skip" in rule) return { outcome: GenerationOutcome.Skip, observationId: generation.id, name: generation.name, reason: rule.skip };
    const itemId = sceneItemId(generation, observations, datasetName);
    if (!itemId) throw new Error(`Generation ${generation.id} has no experiment item span and no shot_id in its trace's root span input (${generation.name})`);
    if (!generation.startTime) throw new Error(`Generation ${generation.id} has no start time (${generation.name})`);
    const constraints = constraintsByItem.get(itemId) ?? fetchConstraints(itemId);
    constraintsByItem.set(itemId, constraints);
    const { traceId, id: observationId, startTime, environment, output } = generation;
    return {
      outcome: GenerationOutcome.Score,
      generation: { traceId, observationId, startTime, environment: environment ?? undefined, output: output || undefined, itemId, constraints: await constraints, lengthLimit: rule.length },
    };
  }));
}
