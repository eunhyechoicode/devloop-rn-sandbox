// Put the rule-check score keeps_constraints on every generation of one compare-models session.
// No model calls. Default is a dry run that prints the verdicts; only --run writes. Writing again
// updates the same scores in place. Each score is linked to the keeps_constraints score config;
// the script ends by reading the scores back: one per generation, with its ID and the config link.
// First: runScript reads the settings file before the Langfuse SDK loads.
import { runScript } from "./lib/observe/runScript.js";
import { FIRST_USER_ARGUMENT } from "./lib/args/firstUserArgument.js";
import { fetchSessionObservations } from "./lib/langfuse/fetchSessionObservations.js";
import { langfuse } from "./lib/langfuse/langfuse.js";
import { itemConstraints } from "./lib/scores/itemConstraints.js";
import { findScoreConfigId } from "./lib/scoreConfigs/findScoreConfigId.js";
import { ConfigDataType } from "./lib/scoreConfigs/ScoreConfigDefinition.js";
import { generationVerdict } from "./lib/scores/generationVerdict.js";
import { parseScoreArgs, ScoreFlag } from "./lib/scores/parseScoreArgs.js";
import { ScoreName } from "./lib/scores/ScoreName.js";
import { sessionGenerations, type ItemConstraints } from "./lib/scores/sessionGenerations.js";
import { fetchFoundScores } from "./lib/scores/fetchFoundScores.js";
import { scoreId } from "./lib/scores/scoreId.js";
import { verifyScores } from "./lib/scores/verifyScores.js";
import { writeScore } from "./lib/scores/writeScore.js";

const OBSERVATION_FIELDS = "core,basic,time,io,metadata";

runScript(async () => {
  const { sessionId, write } = parseScoreArgs(process.argv.slice(FIRST_USER_ARGUMENT));
  // Looked up in both modes before any scoring: a dry run predicts --run, and a bad config writes nothing.
  const config = await findScoreConfigId(langfuse.api, ScoreName.KeepsConstraints, ConfigDataType.Boolean);
  const generations = await sessionGenerations(sessionId, () => fetchSessionObservations(langfuse.api, sessionId, OBSERVATION_FIELDS), fetchConstraints);
  console.log(`session ${sessionId} | ${generations.length} generations | ${write ? "writing" : "dry run"} | scores linked to config ${config.name}`);
  for (const generation of generations) {
    const result = generationVerdict(generation);
    console.log(`${generation.itemId} | ${generation.observationId} | ${result.verdict} | ${result.comment}`);
    if (write) await writeScore(langfuse.api, generation, result, config.id);
  }
  if (!write) return console.log(`dry run: nothing written. Add ${ScoreFlag.Run} to write the scores.`);
  const expected = generations.map(({ observationId }) => ({ observationId, scoreId: scoreId(observationId, config.name), configId: config.id }));
  const problems = await verifyScores(() => fetchFoundScores(langfuse.api, generations.map((generation) => generation.traceId)), expected);
  for (const problem of problems) console.error(`score check: ${problem}`);
  if (problems.length) process.exitCode = 1;
  else console.log(`score check: ${generations.length} generations, ${generations.length} ${config.name} scores, all linked to the config`);
});

/** The constraints the dataset item stores in its expected output. */
async function fetchConstraints(itemId: string): Promise<ItemConstraints> {
  return itemConstraints(itemId, (await langfuse.api.datasetItems.get(itemId)).expectedOutput);
}
