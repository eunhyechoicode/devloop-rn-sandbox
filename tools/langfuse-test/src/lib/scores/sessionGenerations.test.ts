import assert from "node:assert/strict";
import { test } from "node:test";
import type { Obs } from "../langfuse/Obs.js";
import { sessionGenerations } from "./sessionGenerations.js";

const startTime = "2026-12-18T01:15:01.575Z";
const observation = (id: string, traceId: string, fields: Partial<Obs>): Obs => ({ id, traceId, type: "SPAN", name: "experiment-item-run", ...fields });

test("a span ID used in two traces pairs each generation with the item of its own trace", async () => {
  const observations = [
    observation("span", "t1", { metadata: { dataset_item_id: "i1" } }),
    observation("span", "t2", { metadata: { dataset_item_id: "i2" } }),
    observation("g2", "t2", { type: "GENERATION", name: "draft", parentObservationId: "span", startTime }),
    observation("g1", "t1", { type: "GENERATION", name: "draft", parentObservationId: "span", startTime }),
  ];
  const found = await sessionGenerations("sess", async () => observations, async () => ({ colour: "red", action: "stops" }));
  assert.deepEqual(found.map((generation) => [generation.observationId, generation.itemId]), [["g2", "i2"], ["g1", "i1"]]);
});
