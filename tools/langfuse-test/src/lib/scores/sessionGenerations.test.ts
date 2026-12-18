import assert from "node:assert/strict";
import { test } from "node:test";
import type { Obs } from "../langfuse/Obs.js";
import { VIDEO_PROMPT_LIMIT } from "./lengthLimit.js";
import { GenerationOutcome, sessionGenerations } from "./sessionGenerations.js";

const startTime = "2026-12-18T01:15:01.575Z";
const observation = (id: string, traceId: string, fields: Partial<Obs>): Obs => ({ id, traceId, type: "SPAN", name: "experiment-item-run", ...fields });
const root = (name: string, input: unknown) => observation("root", "t1", { name, input });
const child = (id: string, name: string) => observation(id, "t1", { type: "GENERATION", name, parentObservationId: "root", startTime, output: "text" });
const plan = (observations: Obs[]) => sessionGenerations("Trace t1", async () => observations, async () => ({ colour: "red", action: "stops" }), "shot-scenes");

test("a span ID used in two traces pairs each generation with the item of its own trace", async () => {
  const observations = [
    observation("span", "t1", { metadata: { dataset_item_id: "i1" } }),
    observation("span", "t2", { metadata: { dataset_item_id: "i2" } }),
    observation("g2", "t2", { type: "GENERATION", name: "draft-gemini", parentObservationId: "span", startTime }),
    observation("g1", "t1", { type: "GENERATION", name: "draft-gemini", parentObservationId: "span", startTime }),
  ];
  const found = await plan(observations);
  assert.deepEqual(found.map((planned) => planned.outcome === GenerationOutcome.Score && [planned.generation.observationId, planned.generation.itemId]), [["g2", "i2"], ["g1", "i1"]]);
});

test("a single-script trace: draft-gemini is scored with the item its root span's shot_id names", async () => {
  const [planned] = await plan([root("shot-gemini-text", { scene: "An alley", shot_id: "sh012" }), child("g1", "draft-gemini")]);
  assert.ok(planned.outcome === GenerationOutcome.Score);
  assert.deepEqual([planned.generation.observationId, planned.generation.itemId, planned.generation.constraints], ["g1", "shot-scenes.sh012", { colour: "red", action: "stops" }]);
});

test("a video trace scores its prompt with the word limit and skips the video; a smoke trace is skipped", async () => {
  const video = await plan([root("shot-gemini-video", { shot_id: "sh012" }), child("g1", "write-video-prompt"), child("g2", "render-video")]);
  assert.deepEqual(video.map((entry) => entry.outcome === GenerationOutcome.Score ? entry.generation.lengthLimit : entry.reason), [VIDEO_PROMPT_LIMIT, "a video: judged in the gemini-video run, then scored by hand"]);
  const smoke = await plan([root("shot-smoke", { shot_id: "sh012" }), child("g1", "mock-script")]);
  assert.deepEqual(smoke, [{ outcome: GenerationOutcome.Skip, observationId: "g1", name: "mock-script", reason: "fixed mock text from the smoke script" }]);
});

test("a draft-gemini without a scene item, or without a start time, is an error naming it", async () => {
  await assert.rejects(plan([root("shot-gemini-text", { scene: "no shot id" }), child("g1", "draft-gemini")]), /Generation g1 has no experiment item span and no shot_id in its trace's root span input \(draft-gemini\)/);
  await assert.rejects(plan([root("shot-gemini-text", "not json"), child("g1", "draft-gemini")]), /g1 has no experiment item span and no shot_id/);
  const noStart = { ...child("g1", "draft-gemini"), startTime: undefined };
  await assert.rejects(plan([root("shot-gemini-text", { shot_id: "sh012" }), noStart]), { message: "Generation g1 has no start time (draft-gemini)" });
  await assert.rejects(plan([root("shot-gemini-text", { shot_id: "sh012" })]), { message: "Trace t1 has no generations" });
});

test("a generation named after an inherited object property is skipped and fetches no constraints", async () => {
  const fetched: string[] = [];
  const names = ["constructor", "toString", "hasOwnProperty", "__proto__"];
  const observations = [root("shot-gemini-text", { shot_id: "sh012" }), ...names.map((name, index) => child(`g${index}`, name))];
  const planned = await sessionGenerations("Trace t1", async () => observations, async (itemId) => (fetched.push(itemId), { colour: "red", action: "stops" }), "shot-scenes");
  assert.deepEqual(planned.map((entry) => entry.outcome === GenerationOutcome.Skip && [entry.name, entry.reason]), names.map((name) => [name, "no rule for this generation name"]));
  assert.deepEqual(fetched, []);
});
