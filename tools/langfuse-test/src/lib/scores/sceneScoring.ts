import type { LangfuseClient } from "@langfuse/client";
import { datasetSuffix } from "../datasets/datasetSuffix.js";
import { DATASET_SUFFIX_ENV } from "../datasets/datasetSuffixEnv.js";
import { sceneDatasetName } from "../datasets/sceneDatasetName.js";
import { serverItemId } from "../datasets/serverItemId.js";
import type { StepOutcome } from "../observe/generation.js";
import { findScoreConfigId } from "../scoreConfigs/findScoreConfigId.js";
import { ConfigDataType } from "../scoreConfigs/ScoreConfigDefinition.js";
import { fetchItemConstraints } from "./fetchItemConstraints.js";
import { ScoreFlag, scoreRetryCommand } from "./parseScoreArgs.js";
import { ScoreName } from "./ScoreName.js";
import { scoreOutcome, type SceneItem } from "./scoreStep.js";

/** What a single-trace script scores against, looked up before its first model call. */
export type SceneScoring = { scene: SceneItem; configId: string; suffix: string | undefined };
type Api = Pick<LangfuseClient["api"], "scoreConfigs" | "datasetItems">;

/** The score config and the scene item of `shotId`, with score-run's dataset name and suffix; a mock needs the suffix. */
export async function sceneScoring(api: Api, shotId: string, mockFlag: string | undefined): Promise<SceneScoring> {
  const suffix = datasetSuffix(mockFlag);
  const itemId = serverItemId(sceneDatasetName(suffix), shotId);
  const config = await findScoreConfigId(api, ScoreName.KeepsConstraints, ConfigDataType.Boolean);
  return { scene: { itemId, constraints: await fetchItemConstraints(api, itemId) }, configId: config.id, suffix };
}

/** The in-run score step of a single-trace script; the retry is score-run --trace, with the run's suffix. */
export function scoreTraceOutcome(api: Pick<LangfuseClient["api"], "scores">, outcome: StepOutcome<string>, scoring: SceneScoring) {
  const prefix = scoring.suffix === undefined ? "" : `${DATASET_SUFFIX_ENV}=${scoring.suffix} `;
  const retry = `${prefix}${scoreRetryCommand(ScoreFlag.Trace, outcome.generation.traceId)}`;
  return scoreOutcome(api, outcome, scoring.scene, scoring.configId, retry);
}
