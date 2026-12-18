import type { ExpectedScore, FoundScore } from "./ScoreCheck.js";
import { scoreProblem } from "./scoreProblem.js";

const SCORE_POLL_TRIES = 20;
const SCORE_POLL_WAIT_MS = 1500;

/**
 * Polls until every generation has exactly one score with the expected ID, linked to the expected
 * config (ingestion is asynchronous, and the server may drop an invalid rewrite without an error,
 * so a count alone does not prove the link). Returns what is still wrong after the last try.
 */
export async function verifyScores(fetchFound: () => Promise<FoundScore[]>, expected: ExpectedScore[], tries = SCORE_POLL_TRIES, waitMs = SCORE_POLL_WAIT_MS) {
  let problems: string[] = [];
  for (let attempt = 0; attempt < tries; attempt++) {
    const found = await fetchFound();
    problems = expected.flatMap((generation) => scoreProblem(generation, found) ?? []);
    if (!problems.length) break;
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }
  return problems;
}
