import { ConfigAction, type ConfigPlanEntry } from "./ConfigPlan.js";
import type { ScoreConfigsApi } from "./fetchScoreConfigs.js";

/**
 * Creates every config the plan marks create, in order. When one create fails, the error names
 * the configs created before it and the one that failed; a re-run then plans the rest.
 */
export async function createMissingConfigs(api: ScoreConfigsApi, plan: ConfigPlanEntry[]): Promise<void> {
  const created: string[] = [];
  for (const entry of plan) {
    if (entry.action !== ConfigAction.Create) continue;
    const { name, dataType, minValue, maxValue, description } = entry.definition;
    try {
      await api.scoreConfigs.create({ name, dataType, minValue, maxValue, description });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`created: ${created.join(", ") || "(none)"}; failed: ${name}: ${message}`, { cause: error });
    }
    created.push(name);
  }
}
