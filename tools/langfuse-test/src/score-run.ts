// Put the rule-check score keeps_constraints on every generation of one compare-models session.
// No model calls. Default is a dry run that prints the verdicts; only --run writes. Writing again
// updates the same scores in place. Ends by reading the scores back: one per generation.
// First: runScript reads the settings file before the Langfuse SDK loads.
import { runScript } from "./lib/observe/runScript.js";
import { fetchSessionObservations } from "./lib/langfuse/fetchSessionObservations.js";
import { langfuse } from "./lib/langfuse/langfuse.js";
import { generationVerdict } from "./lib/scores/generationVerdict.js";
import { parseScoreArgs, ScoreFlag } from "./lib/scores/parseScoreArgs.js";
import { ScoreName } from "./lib/scores/ScoreName.js";
import { sessionGenerations, type ItemConstraints, type SessionGeneration } from "./lib/scores/sessionGenerations.js";
import { verifyScores } from "./lib/scores/verifyScores.js";
import { writeScore } from "./lib/scores/writeScore.js";

/** process.argv holds node and the script path before the user's arguments. */
const FIRST_USER_ARGUMENT = 2;
const OBSERVATION_FIELDS = "core,basic,time,io,metadata";
/** The largest page the scores API allows. */
const SCORE_PAGE_SIZE = 100;
const OBSERVATION_SUBJECT = "observation";

runScript(async () => {
  const { sessionId, write } = parseScoreArgs(process.argv.slice(FIRST_USER_ARGUMENT));
  const generations = await sessionGenerations(sessionId, () => fetchSessionObservations(sessionId, OBSERVATION_FIELDS), fetchConstraints);
  console.log(`session ${sessionId} | ${generations.length} generations | ${write ? "writing" : "dry run"} ${ScoreName.KeepsConstraints}`);
  for (const generation of generations) {
    const result = generationVerdict(generation);
    console.log(`${generation.itemId} | ${generation.observationId} | ${result.verdict} | ${result.comment}`);
    if (write) await writeScore(langfuse.api, generation, result);
  }
  if (!write) return console.log(`dry run: nothing written. Add ${ScoreFlag.Run} to write the scores.`);
  const problems = await verifyScores(() => fetchScored(generations), generations.map((generation) => generation.observationId));
  for (const problem of problems) console.error(`score check: ${problem}`);
  if (problems.length) process.exitCode = 1;
  else console.log(`score check: ${generations.length} generations, ${generations.length} ${ScoreName.KeepsConstraints} scores`);
});

/** The constraints the dataset item stores in its expected output. */
async function fetchConstraints(itemId: string): Promise<ItemConstraints> {
  const item = await langfuse.api.datasetItems.get(itemId);
  const constraints = (item.expectedOutput as { constraints?: ItemConstraints } | null)?.constraints;
  if (!constraints) throw new Error(`Dataset item ${itemId} has no constraints in its expected output`);
  return constraints;
}

/** The observation ID of every keeps_constraints score on the traces of these generations. */
async function fetchScored(generations: SessionGeneration[]): Promise<string[]> {
  const traceId = [...new Set(generations.map((generation) => generation.traceId))].join(",");
  const scored: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await langfuse.api.scores.getMany({ traceId, name: ScoreName.KeepsConstraints, fields: "subject", limit: SCORE_PAGE_SIZE, cursor });
    for (const score of page.data) if (score.subject?.kind === OBSERVATION_SUBJECT) scored.push(score.subject.id);
    cursor = page.meta.cursor;
  } while (cursor);
  return scored;
}
