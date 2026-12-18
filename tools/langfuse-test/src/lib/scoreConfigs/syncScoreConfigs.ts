import { ConfigAction, type ConfigPlanEntry } from "./ConfigPlan.js";
import { fetchScoreConfigs, type ScoreConfigsApi } from "./fetchScoreConfigs.js";
import { planScoreConfigs } from "./planScoreConfigs.js";
import type { ScoreConfigDefinition } from "./ScoreConfigDefinition.js";

/**
 * Plans every definition against the configs in Langfuse and returns the plan. With `write`, it
 * creates the missing configs, but only when no definition is a mismatch: one mismatch creates
 * nothing and throws an error naming each one. It never updates, archives or deletes a config.
 */
export async function syncScoreConfigs(api: ScoreConfigsApi, definitions: ScoreConfigDefinition[], write: boolean): Promise<ConfigPlanEntry[]> {
  const plan = planScoreConfigs(definitions, await fetchScoreConfigs(api));
  if (!write) return plan;
  const mismatches = plan.flatMap((entry) => (entry.action === ConfigAction.Mismatch ? [`${entry.definition.name}: ${entry.differences.join("; ")}`] : []));
  if (mismatches.length) throw new Error(`Score configs differ from the file, nothing created:\n${mismatches.join("\n")}`);
  for (const entry of plan) {
    if (entry.action !== ConfigAction.Create) continue;
    const { name, dataType, minValue, maxValue, description } = entry.definition;
    await api.scoreConfigs.create({ name, dataType, minValue, maxValue, description });
  }
  return plan;
}
