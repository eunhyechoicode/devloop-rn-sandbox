import assert from "node:assert/strict";
import { test } from "node:test";
import { ConfigAction } from "./ConfigPlan.js";
import type { ScoreConfig } from "./fetchScoreConfigs.js";
import { planScoreConfigs } from "./planScoreConfigs.js";
import { ConfigDataType } from "./ScoreConfigDefinition.js";

const quality = { name: "human_quality", dataType: ConfigDataType.Numeric, minValue: 1, maxValue: 5, description: "Hand score" };
const server = (fields: Partial<ScoreConfig>) =>
  ({ id: "c1", name: "human_quality", dataType: "NUMERIC", minValue: 1, maxValue: 5, isArchived: false, ...fields }) as ScoreConfig;

test("missing is created; equal settings are present whatever the description", () => {
  assert.deepEqual(planScoreConfigs([quality], []), [{ action: ConfigAction.Create, definition: quality }]);
  assert.deepEqual(planScoreConfigs([quality], [server({ description: "Hand score" })])[0], { action: ConfigAction.Present, definition: quality, notes: [] });
  for (const description of [undefined, null, "other"]) {
    assert.deepEqual(planScoreConfigs([quality], [server({ description })])[0], { action: ConfigAction.Present, definition: quality, notes: ["the description differs (not compared)"] });
  }
});

test("a different data type, minimum or maximum is a mismatch that names what differs", () => {
  const cases: [Partial<ScoreConfig>, string][] = [
    [{ dataType: "BOOLEAN", minValue: null, maxValue: null }, "data type is BOOLEAN in Langfuse (config c1), NUMERIC in the file"],
    [{ minValue: 0 }, "minimum is 0 in Langfuse (config c1), 1 in the file"],
    [{ maxValue: 10 }, "maximum is 10 in Langfuse (config c1), 5 in the file"],
  ];
  for (const [fields, difference] of cases) {
    const [entry] = planScoreConfigs([quality], [server(fields)]);
    assert.equal(entry.action, ConfigAction.Mismatch);
    assert.ok(entry.action === ConfigAction.Mismatch && entry.differences.includes(difference), difference);
  }
});

test("an archived config or several configs of one name are never created again", () => {
  const archived = planScoreConfigs([quality], [server({ isArchived: true, description: "Hand score" })])[0];
  assert.deepEqual(archived, { action: ConfigAction.Present, definition: quality, notes: ["archived in Langfuse; unarchive it by hand to use it"] });
  const twins = planScoreConfigs([quality], [server({ description: "Hand score" }), server({ id: "c2", isArchived: true, description: "Hand score" })])[0];
  assert.deepEqual(twins, { action: ConfigAction.Present, definition: quality, notes: ["2 configs in Langfuse share this name"] });
  const [split] = planScoreConfigs([quality], [server({}), server({ id: "c2", maxValue: 7 })]);
  assert.ok(split.action === ConfigAction.Mismatch && split.differences.length === 1 && split.differences[0].includes("config c2"));
});
