import assert from "node:assert/strict";
import { test } from "node:test";
import { ConfigAction } from "./ConfigPlan.js";
import { fakeScoreConfigsApi } from "./fakeScoreConfigsApi.js";
import { ConfigDataType } from "./ScoreConfigDefinition.js";
import { syncScoreConfigs } from "./syncScoreConfigs.js";

const keeps = { name: "keeps_constraints", dataType: ConfigDataType.Boolean };
const quality = { name: "human_quality", dataType: ConfigDataType.Numeric, minValue: 1, maxValue: 5 };
const serverQuality = { id: "c1", name: "human_quality", dataType: "NUMERIC" as const, minValue: 1, maxValue: 5, isArchived: false };

test("with write, only the missing configs are created; present ones are left alone", async () => {
  const fake = fakeScoreConfigsApi([[serverQuality]]);
  const plan = await syncScoreConfigs(fake.api, [keeps, quality], true);
  assert.deepEqual(plan.map((entry) => entry.action), [ConfigAction.Create, ConfigAction.Present]);
  assert.deepEqual(fake.created, [{ name: "keeps_constraints", dataType: "BOOLEAN", minValue: undefined, maxValue: undefined, description: undefined }]);
});

test("one mismatch creates nothing, not even another missing config, and names the difference", async () => {
  const fake = fakeScoreConfigsApi([[{ ...serverQuality, maxValue: 10 }]]);
  await assert.rejects(syncScoreConfigs(fake.api, [keeps, quality], true), /nothing created:\nhuman_quality: maximum is 10 in Langfuse \(config c1\), 5 in the file/);
  assert.deepEqual(fake.created, []);
});

test("without write nothing is created, even when configs are missing or differ", async () => {
  const fake = fakeScoreConfigsApi([[], [{ ...serverQuality, minValue: 0 }]]);
  const plan = await syncScoreConfigs(fake.api, [keeps, quality], false);
  assert.deepEqual(plan.map((entry) => entry.action), [ConfigAction.Create, ConfigAction.Mismatch]);
  assert.deepEqual(fake.created, []);
});
