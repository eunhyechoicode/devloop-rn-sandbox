import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { datasetItemBody } from "./datasetItemBody.js";
import { readDatasetFiles } from "./readDatasetFiles.js";

const root = mkdtempSync(join(tmpdir(), "datasets-"));
let n = 0;
/** A folder holding one dataset file with the given YAML. */
function folder(yaml: string): string {
  const dir = join(root, String(n++));
  mkdirSync(dir);
  writeFileSync(join(dir, "d.yaml"), yaml);
  return dir;
}
const item = (extra = "") =>
  `  - id: a1\n    scene: A scene.\n    constraints: { colour: red, action: stops, camera_moves: 1${extra} }\n`;
const file = (items: string, head = "name: t\ndescription: d\n") => `${head}items:\n${items}`;

test("the committed shot-scenes file has three scenes with constraints", () => {
  const [d] = readDatasetFiles();
  assert.equal(d.name, "shot-scenes");
  assert.deepEqual(d.items.map((i) => i.id), ["sh012", "sh021", "sh034"]);
  assert.equal(
    d.items[0].scene,
    "An alley just after the rain. A figure holding a red umbrella stops in front of a puddle.",
  );
  for (const i of d.items) {
    assert.ok(i.constraints.colour && i.constraints.action, i.id);
    assert.equal(i.constraints.camera_moves, 1);
  }
});

test("a valid file is read with typed fields", () => {
  const [d] = readDatasetFiles(folder(file(item())));
  assert.deepEqual(d, {
    name: "t",
    description: "d",
    items: [{ id: "a1", scene: "A scene.", constraints: { colour: "red", action: "stops", camera_moves: 1 } }],
  });
});

test("bad files are rejected", () => {
  const bad: [string, RegExp][] = [
    [file(item(), "name: Bad Name\ndescription: d\n"), /name must be/],
    [file(item(), "name: t\n"), /description must be/],
    ["name: t\ndescription: d\nitems: []\n", /items must be a non-empty list/],
    [file(item() + item()), /duplicate item id a1/],
    [file("  - id: A 1\n    scene: s\n    constraints: { colour: red, action: a, camera_moves: 1 }\n"), /id must be/],
    [file("  - id: a1\n    scene: ' s'\n    constraints: { colour: red, action: a, camera_moves: 1 }\n"), /scene must be/],
    [file("  - id: a1\n    scene: s\n"), /constraints is missing/],
    [file("  - id: a1\n    scene: s\n    constraints: { colour: '', action: a, camera_moves: 1 }\n"), /colour must be/],
    [file("  - id: a1\n    scene: s\n    constraints: { colour: red, camera_moves: 1 }\n"), /action must be/],
    [file("  - id: a1\n    scene: s\n    constraints: { colour: red, action: a, camera_moves: 0 }\n"), /camera_moves must be/],
    [file("  - id: a1\n    scene: s\n    constraints: { colour: red, action: a, camera_moves: 1.5 }\n"), /camera_moves must be/],
  ];
  for (const [yaml, error] of bad) assert.throws(() => readDatasetFiles(folder(yaml)), error, yaml);
});

test("two files with the same dataset name are refused, naming both files", () => {
  const dir = folder(file(item()));
  writeFileSync(join(dir, "e.yaml"), file(item().replace("a1", "b1")));
  assert.throws(() => readDatasetFiles(dir), /e\.yaml: dataset name t is also used by d\.yaml/);
});

test("the server item id starts with the dataset name, so test and real datasets never share items", () => {
  const [d] = readDatasetFiles(folder(file(item())));
  const real = datasetItemBody("shot-scenes", d.items[0]);
  const test = datasetItemBody("shot-scenes-test", d.items[0]);
  assert.equal(real.id, "shot-scenes.a1");
  assert.equal(test.id, "shot-scenes-test.a1");
  assert.deepEqual(real.input, { scene: "A scene." });
  assert.deepEqual(real.expectedOutput, { constraints: { colour: "red", action: "stops", camera_moves: 1 } });
});
