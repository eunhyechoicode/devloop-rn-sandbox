import type { ScoreName } from "./ScoreName.js";

/** The same ID for the same observation and score name, so writing a score again updates it. */
export function scoreId(observationId: string, name: ScoreName): string {
  return `${observationId}-${name}`;
}
