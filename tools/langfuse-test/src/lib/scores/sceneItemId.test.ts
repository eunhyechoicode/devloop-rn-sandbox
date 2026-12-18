import assert from "node:assert/strict";
import { test } from "node:test";
import type { Obs } from "../langfuse/Obs.js";
import { sceneItemId } from "./sceneItemId.js";

const generation: Obs = { id: "g1", traceId: "t1", type: "GENERATION", name: "draft-gemini", parentObservationId: "span" };

test("the experiment item span comes first, then the root span's shot_id, only from the same trace", () => {
  const span: Obs = { id: "span", traceId: "t1", type: "SPAN", name: "experiment-item-run", metadata: { dataset_item_id: "shot-scenes-test.sh021" } };
  const root: Obs = { id: "root", traceId: "t1", type: "SPAN", name: "shot-gemini-text", input: { shot_id: "sh012" } };
  assert.equal(sceneItemId(generation, [root, span], "shot-scenes"), "shot-scenes-test.sh021");
  assert.equal(sceneItemId(generation, [root], "shot-scenes"), "shot-scenes.sh012");
  assert.equal(sceneItemId(generation, [root], "shot-scenes-test"), "shot-scenes-test.sh012");
  assert.equal(sceneItemId(generation, [{ ...root, traceId: "t2" }], "shot-scenes"), undefined);
  assert.equal(sceneItemId(generation, [{ ...root, input: { shot_id: "" } }], "shot-scenes"), undefined);
  const otherRoot: Obs = { ...root, id: "other", input: { scene: "no shot id" } };
  assert.equal(sceneItemId(generation, [otherRoot, root], "shot-scenes"), "shot-scenes.sh012");
  assert.equal(sceneItemId(generation, [root, otherRoot], "shot-scenes"), "shot-scenes.sh012");
});
