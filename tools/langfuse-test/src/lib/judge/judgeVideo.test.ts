import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test, type TestContext } from "node:test";
import type { Decisions } from "@google/genai";
import { mockDecide } from "../gemini/mockVideo.js";
import { decideJudgment, type Decide } from "./decideJudgment.js";
import { judgeVideo } from "./judgeVideo.js";

const FIXTURE = new URL("../../../fixtures/mock-video.mp4", import.meta.url).pathname;
const render = { observationId: "r1", traceId: "t1", startTime: "2026-12-18T01:15:01.575Z", environment: "development" };

function fakeRun(context: TestContext, decide: Decide, hasVideoStream = true) {
  const sent: Record<string, unknown>[] = [];
  const calls: unknown[] = [];
  const errors: string[] = [];
  context.mock.method(console, "log", () => undefined);
  context.mock.method(console, "error", (line: string) => errors.push(line));
  const api = { scores: { create: async (body: Record<string, unknown>[]) => (sent.push(...body), { message: "Accepted" }) } } as never;
  const run = { decide: async (request: Decisions.CreateDecisionRequest) => (calls.push(request), decide(request)), api, configId: "c9", scene: "A red umbrella stops.", videoPath: FIXTURE, render, hasVideoStream };
  return { run, sent, calls, errors };
}

test("the score body: video_judge on render-video with its ID, start time, NUMERIC, config and comment", async (context) => {
  const fake = fakeRun(context, mockDecide);
  assert.equal(await judgeVideo(fake.run), true);
  const [, videoPart] = (fake.calls[0] as Decisions.CreateDecisionRequest).input as { data?: string; mime_type?: string }[];
  assert.equal(videoPart.data, readFileSync(FIXTURE).toString("base64")); // the saved file's bytes
  assert.equal(videoPart.mime_type, "video/mp4");
  const { comment, ...body } = fake.sent[0];
  assert.deepEqual(body, { id: "r1-video_judge", traceId: "t1", observationId: "r1", name: "video_judge", value: 4, dataType: "NUMERIC", configId: "c9", timestamp: render.startTime, environment: "development" });
  assert.equal(comment, "model judgment by gemini-decision-2: colours_match yes (0.90); action_matches no (0.80); one_camera_move yes (0.80); no_glitches yes (0.95); overall_quality good (0.60)");
});

test("a failed call, or a billed unusable answer (usage kept), is a failed judge that does not throw; no video stream skips the call", async (context) => {
  const failing = fakeRun(context, async () => Promise.reject(new Error("503 unavailable")));
  assert.equal(await judgeVideo(failing.run), false);
  assert.deepEqual([failing.calls.length, failing.sent.length], [1, 0]);
  const billedUnusable = async () => ({ answers: {}, usage: { total_input_tokens: 1234 } });
  await assert.rejects(decideJudgment(billedUnusable, "scene", "AAAA"), { message: "judge answer colours_match missing or out of range", usage: { input: 1234, output: 0 } });
  const unusable = fakeRun(context, billedUnusable);
  assert.equal(await judgeVideo(unusable.run), false);
  assert.deepEqual(unusable.sent, []);
  const noStream = fakeRun(context, mockDecide, false);
  assert.equal(await judgeVideo(noStream.run), true);
  assert.deepEqual([noStream.calls.length, noStream.sent.length], [0, 0]);
});

test("a failed judge prints what was thrown, by the call or by the score write", async (context) => {
  for (const [thrown, line] of [[new Error("503 unavailable"), "judge failed: 503 unavailable"], ["boom", "judge failed: boom"]]) {
    const failing = fakeRun(context, async () => Promise.reject(thrown));
    assert.equal(await judgeVideo(failing.run), false);
    assert.equal(failing.errors.at(-1), line); // after the failed step's own line
  }
  const unwritten = fakeRun(context, mockDecide);
  const api = { scores: { create: async () => Promise.reject(new Error("network down")) } } as never;
  assert.equal(await judgeVideo({ ...unwritten.run, api }), false);
  assert.deepEqual(unwritten.errors, ["judge failed: score not written: network down"]);
});
