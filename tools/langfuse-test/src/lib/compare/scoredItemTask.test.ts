import assert from "node:assert/strict";
import { test } from "node:test";
import { mockText } from "../gemini/mockText.js";
import { GENERATION_TYPE, ITEM_SPAN_NAME, type Obs } from "../langfuse/Obs.js";
import { generationVerdict, NO_OUTPUT_COMMENT } from "../scores/generationVerdict.js";
import { GenerationOutcome, sessionGenerations } from "../scores/sessionGenerations.js";
import { scoredItemTask, type ItemSink } from "./scoredItemTask.js";

const DATASET = "shot-scenes-test";
const constraints = { colour: "red", action: "stops" };
const PRICED_MODEL = "gemini-3.8-flash";
const itemRun = (itemId: string) => ({
  itemId, scene: itemId, model: PRICED_MODEL, runName: "run-1", constraints, configId: "c1", retry: "npm run score-run -- --session s1 --run",
  attrs: { model: PRICED_MODEL, input: "a scene" },
});

test("one failed score write and one failed model call in one run: both item spans are marked; the session retry scores both", async (context) => {
  for (const method of ["log", "error"] as const) context.mock.method(console, method, () => undefined);
  let writes = 0;
  const api = { scores: { create: async () => (writes++ ? { message: "Accepted" } : Promise.reject(new Error("write failed"))) } } as never;
  const sink: ItemSink = { rows: [], failedCalls: [], attemptedScenes: [], scoreFailures: [] };
  const marked = new Map<string, unknown>();
  const mark = (itemId: string) => (metadata: unknown) => marked.set(itemId, metadata);
  const draft = await scoredItemTask(api, itemRun(`${DATASET}.sh012`), () => mockText(PRICED_MODEL, "a scene"), sink, mark("a"));
  const modelError = new Error("No text in response");
  await assert.rejects(scoredItemTask(api, itemRun(`${DATASET}.sh013`), async () => Promise.reject(modelError), sink, mark("b")), modelError);
  assert.deepEqual([sink.scoreFailures, sink.failedCalls, writes], [[`${DATASET}.sh012`], [`${DATASET}.sh013`], 2]);
  assert.deepEqual([marked.get("a"), marked.get("b")], [
    { dataset_item_id: `${DATASET}.sh012`, experiment_run_name: "run-1" },
    { dataset_item_id: `${DATASET}.sh013`, experiment_run_name: "run-1" },
  ]);

  // score-run --session reads the item spans as marked: every generation is scored, the failed call false.
  const observations: Obs[] = [["a", draft], ["b", null]].flatMap(([key, output]) => [
    { id: `span-${key}`, traceId: `t-${key}`, type: "SPAN", name: ITEM_SPAN_NAME, parentObservationId: null, metadata: marked.get(String(key)) as Record<string, unknown> },
    { id: `gen-${key}`, traceId: `t-${key}`, type: GENERATION_TYPE, name: "draft-gemini", parentObservationId: `span-${key}`, startTime: "2026-12-18T01:15:01.575Z", output },
  ]);
  const planned = await sessionGenerations("Session s1", async () => observations, async () => constraints, DATASET);
  const scored = planned.flatMap((entry) => (entry.outcome === GenerationOutcome.Score ? [entry.generation] : []));
  assert.deepEqual(scored.map((generation) => generation.itemId), [`${DATASET}.sh012`, `${DATASET}.sh013`]);
  assert.deepEqual(generationVerdict(scored[1]), { verdict: "fail", comment: NO_OUTPUT_COMMENT });
});
