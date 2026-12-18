import type { ScoreConfig } from "./fetchScoreConfigs.js";
import { ConfigAction, type ConfigPlanEntry } from "./ConfigPlan.js";
import type { ScoreConfigDefinition } from "./ScoreConfigDefinition.js";

/** What a server config and a definition both have. */
type Settings = { dataType: string; minValue?: number | null; maxValue?: number | null };

/** The settings that must agree. The description is not one of them. */
const SETTINGS = [
  { label: "data type", read: (config: Settings) => config.dataType },
  { label: "minimum", read: (config: Settings) => config.minValue ?? null },
  { label: "maximum", read: (config: Settings) => config.maxValue ?? null },
];

/**
 * One action per definition. Every server config with the same name counts, archived or not, and
 * whoever created it: a name that exists is never created again. With several configs of one
 * name, each must agree; an archived match is present with a note (unarchive it by hand).
 */
export function planScoreConfigs(definitions: ScoreConfigDefinition[], existing: ScoreConfig[]): ConfigPlanEntry[] {
  return definitions.map((definition): ConfigPlanEntry => {
    const sameName = existing.filter((config) => config.name === definition.name);
    if (!sameName.length) return { action: ConfigAction.Create, definition };
    const differences = sameName.flatMap((config) =>
      SETTINGS.filter((setting) => setting.read(config) !== setting.read(definition)).map(
        (setting) => `${setting.label} is ${setting.read(config)} in Langfuse (config ${config.id}), ${setting.read(definition)} in the file`,
      ),
    );
    if (differences.length) return { action: ConfigAction.Mismatch, definition, differences };
    return { action: ConfigAction.Present, definition, notes: presentNotes(definition, sameName) };
  });
}

function presentNotes(definition: ScoreConfigDefinition, sameName: ScoreConfig[]): string[] {
  const notes = sameName.length > 1 ? [`${sameName.length} configs in Langfuse share this name`] : [];
  if (sameName.every((config) => config.isArchived)) notes.push("archived in Langfuse; unarchive it by hand to use it");
  if (sameName.some((config) => (config.description ?? "") !== (definition.description ?? ""))) notes.push("the description differs (not compared)");
  return notes;
}
