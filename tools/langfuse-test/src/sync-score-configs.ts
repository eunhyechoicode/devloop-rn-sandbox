// Create the score configs of score-configs/score-configs.yaml in Langfuse. Default is a dry run that
// prints the plan; --run creates the missing configs. A config with other settings (a mismatch)
// stops the run with a non-zero exit and nothing created. Configs are never updated or deleted.
// First: runScript reads the settings file before the Langfuse SDK loads.
import { runScript } from "./lib/observe/runScript.js";
import { FIRST_USER_ARGUMENT } from "./lib/args/firstUserArgument.js";
import { langfuse } from "./lib/langfuse/langfuse.js";
import { ConfigAction, type ConfigPlanEntry } from "./lib/scoreConfigs/ConfigPlan.js";
import { parseSyncConfigArgs, SyncConfigFlag } from "./lib/scoreConfigs/parseSyncConfigArgs.js";
import { readScoreConfigFile } from "./lib/scoreConfigs/readScoreConfigFile.js";
import { syncScoreConfigs } from "./lib/scoreConfigs/syncScoreConfigs.js";

runScript(async () => {
  const { write } = parseSyncConfigArgs(process.argv.slice(FIRST_USER_ARGUMENT));
  const plan = await syncScoreConfigs(langfuse.api, readScoreConfigFile(), write);
  for (const entry of plan) console.log(planLine(entry, write));
  if (plan.some((entry) => entry.action === ConfigAction.Mismatch)) {
    console.error("mismatch: fix the config in Langfuse or the file; nothing was written");
    process.exitCode = 1;
  } else if (!write) {
    console.log(`dry run: nothing written. Add ${SyncConfigFlag.Run} to create the missing configs.`);
  }
});

function planLine(entry: ConfigPlanEntry, write: boolean): string {
  const { name } = entry.definition;
  if (entry.action === ConfigAction.Create) return `${name}: ${write ? "created" : "would create"}`;
  if (entry.action === ConfigAction.Mismatch) return `${name}: mismatch: ${entry.differences.join("; ")}`;
  return [`${name}: already present`, ...entry.notes].join("; ");
}
