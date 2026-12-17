import assert from "node:assert/strict";
import { test } from "node:test";
import { datasetItemBody } from "./datasetItemBody.js";
import { serverDatasetName } from "./serverDatasetName.js";

const sources = ["shot-scenes", "shot"];

test("suffix: unset, valid, empty, malformed, colliding or protected", () => {
  assert.equal(serverDatasetName("shot-scenes", undefined, sources), "shot-scenes");
  assert.equal(serverDatasetName("shot-scenes", "-test", sources), "shot-scenes-test");
  const refused: [string, string | undefined, RegExp][] = [
    ["shot-scenes", "", /must look like "-test" or be unset/],
    ["shot-scenes", "_x", /must look like/],
    ["shot-scenes", "-", /must look like/],
    ["shot", "-scenes", /turns shot into the real dataset shot-scenes/],
    ["shot-", "scenes", /must look like/],
    ["demo-shot-scenes", undefined, /protected/],
    ["demo-shot", "-scenes", /protected/],
  ];
  for (const [name, suffix, error] of refused) {
    assert.throws(() => serverDatasetName(name, suffix, sources), error, `${name} + ${suffix}`);
  }
  // A single source named "shot": the real name is not among the sources, and still refused.
  assert.throws(() => serverDatasetName("shot", "-scenes", ["shot"]), /real dataset shot-scenes/);
  assert.equal(serverDatasetName("shot", "-test", ["shot"]), "shot-test");
});

test("a composed item id over 255 characters is refused", () => {
  const item = { id: "a", scene: "s", constraints: { colour: "c", action: "a", camera_moves: 1 } };
  assert.equal(datasetItemBody("x".repeat(253), item).id.length, 255);
  assert.throws(() => datasetItemBody("x".repeat(254), item), /longer than the 255 characters/);
});
