import { fetchScoreConfigs, type ScoreConfigsApi } from "./fetchScoreConfigs.js";
import type { ScoreName } from "../scores/ScoreName.js";
import { SyncConfigFlag } from "./parseSyncConfigArgs.js";
import type { ConfigDataType } from "./ScoreConfigDefinition.js";

/** The score config a score is linked to. */
export type ScoreConfigRef = { name: ScoreName; id: string };

const SYNC_HINT = `run npm run sync-score-configs -- ${SyncConfigFlag.Run}`;

/**
 * The config to use is the one active (not archived) config of the name, with the expected data
 * type. Anything else is an error, never a silent pick: no config at all (sync it), only archived
 * ones (unarchive one by hand), several active ones (archive all but one), or another data type.
 */
export async function findScoreConfigId(api: ScoreConfigsApi, name: ScoreName, dataType: ConfigDataType): Promise<ScoreConfigRef> {
  const sameName = (await fetchScoreConfigs(api)).filter((config) => config.name === name);
  const active = sameName.filter((config) => !config.isArchived);
  const fail = (problem: string): never => {
    throw new Error(`Score config ${name}: ${problem}`);
  };
  if (!sameName.length) fail(`not found in Langfuse; ${SYNC_HINT}`);
  if (!active.length) fail("only archived configs have this name; unarchive one in Langfuse");
  if (active.length > 1) fail(`${active.length} active configs have this name; archive all but one in Langfuse`);
  const [config] = active;
  if (config.dataType !== dataType) fail(`data type is ${config.dataType} in Langfuse, expected ${dataType}`);
  return { name, id: config.id };
}
