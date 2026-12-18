import assert from "node:assert/strict";
import { test } from "node:test";
import { ScoreName } from "../scores/ScoreName.js";
import { fakeScoreConfigsApi } from "./fakeScoreConfigsApi.js";
import { findScoreConfigId } from "./findScoreConfigId.js";
import { ConfigDataType } from "./ScoreConfigDefinition.js";

const keeps = { id: "c1", name: "keeps_constraints", dataType: "BOOLEAN" as const, isArchived: false };
const find = (pages: Partial<typeof keeps>[][]) => findScoreConfigId(fakeScoreConfigsApi(pages).api, ScoreName.KeepsConstraints, ConfigDataType.Boolean);

test("the one active config of the name with the expected type gives its ID, also from a later page", async () => {
  assert.deepEqual(await find([[keeps]]), { name: "keeps_constraints", id: "c1" });
  assert.deepEqual(await find([[{ ...keeps, id: "c0", name: "other" }], [{ ...keeps, id: "c0", isArchived: true }, keeps]]), { name: "keeps_constraints", id: "c1" });
});

test("a missing, archived-only, duplicated or wrongly typed config is an error, never a pick", async () => {
  const cases: [Partial<typeof keeps>[], string][] = [
    [[{ ...keeps, name: "other" }], "Score config keeps_constraints: not found in Langfuse; run npm run sync-score-configs -- --run"],
    [[{ ...keeps, isArchived: true }], "Score config keeps_constraints: only archived configs have this name; unarchive one in Langfuse"],
    [[keeps, { ...keeps, id: "c2" }], "Score config keeps_constraints: 2 active configs have this name; archive all but one in Langfuse"],
    [[keeps, { ...keeps, id: "c2", dataType: "NUMERIC" as never }], "Score config keeps_constraints: 2 active configs have this name; archive all but one in Langfuse"],
    [[{ ...keeps, name: "Keeps_Constraints" }], "Score config keeps_constraints: not found in Langfuse; run npm run sync-score-configs -- --run"],
    [[{ ...keeps, dataType: "NUMERIC" as never }], "Score config keeps_constraints: data type is NUMERIC in Langfuse, expected BOOLEAN"],
  ];
  for (const [configs, message] of cases) await assert.rejects(find([configs]), { message }, message);
});
