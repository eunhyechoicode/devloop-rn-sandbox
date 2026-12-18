import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { ScoreName } from "../scores/ScoreName.js";
import { readScoreConfigFile } from "./readScoreConfigFile.js";
import { ConfigDataType } from "./ScoreConfigDefinition.js";

const folder = mkdtempSync(join(tmpdir(), "score-configs-"));
const readYaml = (yaml: string) => {
  const path = join(folder, "configs.yaml");
  writeFileSync(path, yaml);
  return readScoreConfigFile(path);
};

test("the definition file holds exactly the ScoreName names, keeps_constraints BOOLEAN and human_quality 1 to 5", () => {
  const definitions = readScoreConfigFile();
  assert.deepEqual(definitions.map((definition) => definition.name).sort(), Object.values(ScoreName).sort());
  const byName = new Map(definitions.map((definition) => [definition.name, definition]));
  assert.equal(byName.get(ScoreName.KeepsConstraints)?.dataType, ConfigDataType.Boolean);
  assert.deepEqual([byName.get(ScoreName.HumanQuality)?.minValue, byName.get(ScoreName.HumanQuality)?.maxValue], [1, 5]);
});

test("invalid definitions are refused, naming the config", () => {
  const refused: [string, RegExp][] = [
    ["configs: []", /configs must be a non-empty list/],
    ["configs:\n  - data_type: BOOLEAN", /configs\[0\]: name must be/],
    ["configs:\n  - {name: \"a/b\", data_type: BOOLEAN}", /configs\[0\]: name must be 1 to 80/],
    [`configs:\n  - {name: ${"x".repeat(81)}, data_type: BOOLEAN}`, /configs\[0\]: name must be 1 to 80/],
    ["configs:\n  - {name: a, data_type: TEXT}", /score config a: data_type must be one of BOOLEAN, NUMERIC/],
    ["configs:\n  - {name: a, data_type: BOOLEAN, min_value: 1}", /score config a: min_value and max_value are only for NUMERIC/],
    ["configs:\n  - {name: a, data_type: NUMERIC, max_value: five}", /score config a: min_value and max_value must be numbers/],
    ["configs:\n  - {name: a, data_type: NUMERIC, min_value: 5, max_value: 5}", /score config a: min_value must be below max_value/],
    ["configs:\n  - {name: a, data_type: BOOLEAN}\n  - {name: a, data_type: BOOLEAN}", /score config a: the name is used twice/],
  ];
  for (const [yaml, message] of refused) assert.throws(() => readYaml(yaml), message, yaml);
  assert.deepEqual(readYaml("configs:\n  - {name: a, data_type: NUMERIC, min_value: 0}"), [{ name: "a", dataType: ConfigDataType.Numeric, minValue: 0 }]);
});
