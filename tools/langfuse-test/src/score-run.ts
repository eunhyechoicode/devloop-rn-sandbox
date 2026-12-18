// Put the rule-check score keeps_constraints on the draft-gemini generations of one compare-models
// session (--session) or one trace (--trace); other generations are skipped with a reason. No model
// calls. Default is a dry run that prints the verdicts; only --run writes. Writing again updates the
// same scores in place. Each score is linked to the keeps_constraints score config;
// the script ends by reading the scores back: one per generation, with its ID and the config link.
// First: runScript reads the settings file before the Langfuse SDK loads.
import { runScript } from "./lib/observe/runScript.js";
import { FIRST_USER_ARGUMENT } from "./lib/args/firstUserArgument.js";
import { DATASET_SUFFIX_ENV } from "./lib/datasets/datasetSuffixEnv.js";
import { readDatasetFiles } from "./lib/datasets/readDatasetFiles.js";
import { SCENE_DATASET } from "./lib/datasets/sceneDataset.js";
import { serverDatasetName } from "./lib/datasets/serverDatasetName.js";
import { fetchObservations } from "./lib/langfuse/fetchObservations.js";
import { langfuse } from "./lib/langfuse/langfuse.js";
import { itemConstraints } from "./lib/scores/itemConstraints.js";
import { findScoreConfigId } from "./lib/scoreConfigs/findScoreConfigId.js";
import { ConfigDataType } from "./lib/scoreConfigs/ScoreConfigDefinition.js";
import { generationVerdict } from "./lib/scores/generationVerdict.js";
import { parseScoreArgs, ScoreFlag, ScoreTarget } from "./lib/scores/parseScoreArgs.js";
import { ScoreName } from "./lib/scores/ScoreName.js";
import { sessionGenerations, type ItemConstraints } from "./lib/scores/sessionGenerations.js";
import { fetchFoundScores } from "./lib/scores/fetchFoundScores.js";
import { NOTHING_TO_SCORE, scoreRunPlan, type ScoreRunPlan } from "./lib/scores/scoreRunPlan.js";
import { verifyScores } from "./lib/scores/verifyScores.js";
import { writeScore } from "./lib/scores/writeScore.js";

const OBSERVATION_FIELDS = "core,basic,time,io,metadata";

runScript(async () => {
  const args = parseScoreArgs(process.argv.slice(FIRST_USER_ARGUMENT));
  // Looked up in both modes before any scoring: a dry run predicts --run, and a bad config writes nothing.
  const config = await findScoreConfigId(langfuse.api, ScoreName.KeepsConstraints, ConfigDataType.Boolean);
  // The item a trace's root span names is resolved like compare-models resolves its dataset.
  const datasetName = serverDatasetName(SCENE_DATASET, process.env[DATASET_SUFFIX_ENV], readDatasetFiles().map((file) => file.name));
  const filter = args.target === ScoreTarget.Session ? { sessionId: args.id } : { traceId: args.id };
  const label = `${args.target === ScoreTarget.Session ? "Session" : "Trace"} ${args.id}`;
  const planned = await sessionGenerations(label, () => fetchObservations(langfuse.api, filter, OBSERVATION_FIELDS), fetchConstraints, datasetName);
  const plan = scoreRunPlan(args, planned, config);
  for (const line of [plan.header, ...plan.skipLines]) console.log(line);
  if (!plan.generations.length) return console.log(NOTHING_TO_SCORE);
  for (const generation of plan.generations) {
    const result = generationVerdict(generation);
    console.log(`${generation.itemId} | ${generation.observationId} | ${result.verdict} | ${result.comment}`);
    if (args.write) await writeScore(langfuse.api, generation, result, config.id);
  }
  if (!args.write) return console.log(`dry run: nothing written. Add ${ScoreFlag.Run} to write the scores.`);
  await checkScores(plan, config.name);
});

/** Reads the scores back until each scored generation has its one linked score; exit 1 otherwise. */
async function checkScores(plan: ScoreRunPlan, scoreName: string): Promise<void> {
  const problems = await verifyScores(() => fetchFoundScores(langfuse.api, plan.generations.map((generation) => generation.traceId)), plan.expected);
  for (const problem of problems) console.error(`score check: ${problem}`);
  if (problems.length) process.exitCode = 1;
  else console.log(`score check: ${plan.generations.length} generations, ${plan.generations.length} ${scoreName} scores, all linked to the config`);
}

/** The constraints the dataset item stores in its expected output. */
async function fetchConstraints(itemId: string): Promise<ItemConstraints> {
  return itemConstraints(itemId, (await langfuse.api.datasetItems.get(itemId)).expectedOutput);
}
