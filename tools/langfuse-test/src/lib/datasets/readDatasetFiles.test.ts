import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { datasetItemBody } from "./datasetItemBody.js";
import { readDatasetFiles } from "./readDatasetFiles.js";

const root = mkdtempSync(join(tmpdir(), "datasets-"));
let folderNumber = 0;
/** A folder holding one dataset file with the given YAML. */
function folder(yaml: string): string {
  const dir = join(root, String(folderNumber++));
  mkdirSync(dir);
  writeFileSync(join(dir, "d.yaml"), yaml);
  return dir;
}
const item = (extra = "") =>
  `  - id: a1\n    scene: A scene.\n    constraints: { colour: red, action: stops, camera_moves: 1${extra} }\n`;
const file = (items: string, head = "name: t\ndescription: d\n") => `${head}items:\n${items}`;

test("the committed shot-scenes file has three scenes with constraints", () => {
  const [dataset] = readDatasetFiles();
  assert.equal(dataset.name, "shot-scenes");
  assert.deepEqual(dataset.items.map((datasetItem) => datasetItem.id), ["sh012", "sh021", "sh034"]);
  assert.equal(
    dataset.items[0].scene,
    "An alley just after the rain. A figure holding a red umbrella stops in front of a puddle.",
  );
  for (const datasetItem of dataset.items) {
    assert.ok(datasetItem.constraints.colour && datasetItem.constraints.action, datasetItem.id);
    assert.equal(datasetItem.constraints.camera_moves, 1);
  }
});

test("a valid file is read with typed fields", () => {
  const [dataset] = readDatasetFiles(folder(file(item())));
  assert.deepEqual(dataset, {
    name: "t",
    description: "d",
    items: [{ id: "a1", scene: "A scene.", constraints: { colour: "red", action: "stops", camera_moves: 1 } }],
  });
});

test("bad files are rejected with the exact message", () => {
  const withConstraints = (body: string) => file(`  - id: a1\n    scene: s\n    constraints: { ${body} }\n`);
  const bad: [string, string][] = [
    [file(item(), "name: Bad Name\ndescription: d\n"), "name must be lowercase letters, digits and dashes"],
    ["", "name must be lowercase letters, digits and dashes"],
    [file(item(), "name: t\n"), "description must be a non-empty string without outer spaces"],
    ["name: t\ndescription: d\nitems: []\n", "items must be a non-empty list"],
    ["name: t\ndescription: d\n", "items must be a non-empty list"],
    [file(item() + item()), "duplicate item id a1"],
    [file("  - id: A 1\n    scene: s\n    constraints: { colour: red, action: a, camera_moves: 1 }\n"), "items[0].id must be lowercase letters, digits and dashes"],
    [file("  - id: a1\n    scene: ' s'\n    constraints: { colour: red, action: a, camera_moves: 1 }\n"), "items[0].scene must be a non-empty string without outer spaces"],
    [file("  - id: a1\n    scene: s\n"), "items[0].constraints is missing"],
    [file(item() + "  - id: b1\n    scene: s\n"), "items[1].constraints is missing"],
    [withConstraints("colour: '', action: a, camera_moves: 1"), "items[0].constraints.colour must be a non-empty string without outer spaces"],
    [withConstraints("colour: red, camera_moves: 1"), "items[0].constraints.action must be a non-empty string without outer spaces"],
    [withConstraints("colour: red, action: a, camera_moves: 0"), "items[0].constraints.camera_moves must be a whole number >= 1"],
    [withConstraints("colour: red, action: a, camera_moves: 1.5"), "items[0].constraints.camera_moves must be a whole number >= 1"],
    // camera_moves is checked before scene and colour, so it is named first.
    [file("  - id: a1\n    constraints: { camera_moves: 0 }\n"), "items[0].constraints.camera_moves must be a whole number >= 1"],
    // items are checked before description.
    ["name: t\nitems: []\n", "items must be a non-empty list"],
  ];
  for (const [yaml, message] of bad) assert.throws(() => readDatasetFiles(folder(yaml)), { message: `d.yaml: ${message}` }, yaml);
});

test("two files with the same dataset name are refused, naming both files", () => {
  const dir = folder(file(item()));
  writeFileSync(join(dir, "e.yaml"), file(item().replace("a1", "b1")));
  assert.throws(() => readDatasetFiles(dir), { message: "e.yaml: dataset name t is also used by d.yaml" });
});

test("the server item id starts with the dataset name, so test and real datasets never share items", () => {
  const [dataset] = readDatasetFiles(folder(file(item())));
  const real = datasetItemBody("shot-scenes", dataset.items[0]);
  const test = datasetItemBody("shot-scenes-test", dataset.items[0]);
  assert.equal(real.id, "shot-scenes.a1");
  assert.equal(test.id, "shot-scenes-test.a1");
  assert.deepEqual(real.input, { scene: "A scene." });
  assert.deepEqual(real.expectedOutput, { constraints: { colour: "red", action: "stops", camera_moves: 1 } });
});
