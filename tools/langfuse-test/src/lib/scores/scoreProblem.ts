import type { ExpectedScore, FoundScore } from "./ScoreCheck.js";

/** What is wrong with one generation's scores, or undefined when it has exactly the expected one. */
export function scoreProblem(expected: ExpectedScore, found: FoundScore[]): string | undefined {
  const mine = found.filter((score) => score.observationId === expected.observationId);
  const where = expected.observationId;
  if (!mine.length) return `${where}: no score`;
  if (mine.length > 1) return `${where}: ${mine.length} scores, expected 1`;
  const [score] = mine;
  if (score.id !== expected.scoreId) return `${where}: score ID ${score.id}, expected ${expected.scoreId}`;
  if (!score.configId) return `${where}: not linked to the config (no config ID)`;
  if (score.configId !== expected.configId) return `${where}: linked to another config, not the looked-up one`;
  return undefined;
}
