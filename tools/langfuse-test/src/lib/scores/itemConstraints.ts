import type { SceneConstraints } from "../datasets/readDatasetFiles.js";
import { isRecord } from "../json/isRecord.js";

/** What of a scene the rule check looks at. */
export type ItemConstraints = Pick<SceneConstraints, "colour" | "action">;

/** The constraints in a dataset item's expected output; colour and action must be non-empty text. */
export function itemConstraints(itemId: string, expectedOutput: unknown): ItemConstraints {
  const constraints = isRecord(expectedOutput) ? expectedOutput.constraints : undefined;
  const { colour, action } = isRecord(constraints) ? constraints : {};
  if (typeof colour !== "string" || !colour.trim() || typeof action !== "string" || !action.trim()) {
    throw new Error(`Dataset item ${itemId}: expected output needs constraints with non-empty colour and action text`);
  }
  return { colour, action };
}
