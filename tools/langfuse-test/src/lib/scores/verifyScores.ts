const SCORE_POLL_TRIES = 20;
const SCORE_POLL_WAIT_MS = 1500;

/**
 * Polls until every generation has exactly one score (ingestion is asynchronous). `fetchScored`
 * returns the observation ID of every score found. Returns what is still wrong after the last try.
 */
export async function verifyScores(fetchScored: () => Promise<string[]>, observationIds: string[], tries = SCORE_POLL_TRIES, waitMs = SCORE_POLL_WAIT_MS) {
  let problems: string[] = [];
  for (let attempt = 0; attempt < tries; attempt++) {
    const scored = await fetchScored();
    problems = observationIds.flatMap((observationId) => {
      const count = scored.filter((scoredId) => scoredId === observationId).length;
      return count === 1 ? [] : [`${observationId}: ${count} scores, expected 1`];
    });
    if (!problems.length) break;
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }
  return problems;
}
