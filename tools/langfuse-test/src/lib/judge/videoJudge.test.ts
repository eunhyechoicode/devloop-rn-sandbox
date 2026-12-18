import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test, type TestContext } from "node:test";
import type { Decisions } from "@google/genai";
import { mockDecide } from "../gemini/mockVideo.js";
import { decideJudgment, judgeRequest, judgeVideo, parseJudgment, type Decide } from "./videoJudge.js";

const FIXTURE = new URL("../../../fixtures/mock-video.mp4", import.meta.url).pathname;
const render = { observationId: "r1", traceId: "t1", startTime: "2026-12-18T01:15:01.575Z", environment: "development" };
const good = () => mockDecide({} as never);
const withQuality = async (probabilities: Record<string, number>) => {
  const response = await good();
  return { ...response, answers: { ...response.answers, overall_quality: { type: "score", score: 0, confidence: 0.5, legend: {}, probabilities } } } as Decisions.CreateDecisionResponse;
};

function fakeRun(context: TestContext, decide: Decide, hasVideoStream = true) {
  const sent: Record<string, unknown>[] = [];
  const calls: unknown[] = [];
  for (const method of ["log", "error"] as const) context.mock.method(console, method, () => undefined);
  const api = { scores: { create: async (body: Record<string, unknown>[]) => (sent.push(...body), { message: "Accepted" }) } } as never;
  const run = { decide: async (request: Decisions.CreateDecisionRequest) => (calls.push(request), decide(request)), api, configId: "c9", scene: "A red umbrella stops.", videoPath: FIXTURE, render, hasVideoStream };
  return { run, sent, calls };
}

test("the request: the judge model, the scene text, the video inline at high resolution, five questions", () => {
  const request = judgeRequest("A red umbrella stops.", { base64: "AAAA", mime: "video/mp4" });
  assert.equal(request.model, "gemini-decision-2");
  assert.deepEqual(request.input, [{ type: "text", text: "Scene: A red umbrella stops." }, { type: "video", data: "AAAA", mime_type: "video/mp4", resolution: "high" }]);
  assert.deepEqual(Object.entries(request.questions).map(([key, question]) => `${key}:${question.type}`), [
    "colours_match:noul", "action_matches:noul", "one_camera_move:noul", "no_glitches:noul", "overall_quality:score",
  ]);
  assert.equal((request.questions.overall_quality as Decisions.ScoreQuestion).criteria.length, 5);
});

test("parsing: the most probable level index + 1 is the score, at both ends; yes from P(true) >= 0.5", async () => {
  const judgment = parseJudgment(await good());
  assert.deepEqual([judgment.level, judgment.score, judgment.answers.action_matches], [3, 4, { yes: false, confidence: 0.8 }]);
  assert.equal(parseJudgment(await withQuality({ "0": 0.7, "1": 0, "2": 0, "3": 0, "4": 0.3 })).score, 1);
  assert.equal(parseJudgment(await withQuality({ "0": 0.1, "1": 0, "2": 0, "3": 0, "4": 0.9 })).score, 5);
});

test("a blocked, incomplete or out-of-range answer is a failed judge", async () => {
  assert.throws(() => parseJudgment({ prompt_feedback: { block_reason: "safety" } }), /judge blocked: safety/);
  const { no_glitches: _dropped, ...incomplete } = (await good()).answers ?? {};
  assert.throws(() => parseJudgment({ answers: incomplete }), /no_glitches missing or out of range/);
  const invalid: Record<string, number>[] = [
    { "0": 0, "1": 0, "2": 0, "3": 0, "4": 1.1 }, // a probability above 1
    { "0": -0.1, "1": 0, "2": 0, "3": 0.9, "4": 0 }, // a negative one
    { "0": 0, "1": 0, "2": 0, "3": 0.5, "4": 0.4, "5": 0.1 }, // a sixth level
    { "": 1 }, // not a level
    { "0": 0, "1": 0, "2": 0, "3": 0, "4": 0 }, // no winner above 0
  ];
  for (const probabilities of invalid) {
    const answer = await withQuality(probabilities);
    assert.throws(() => parseJudgment(answer), /overall_quality missing or out of range/, JSON.stringify(probabilities));
  }
});

test("the score body: video_judge on render-video with its ID, start time, NUMERIC, config and comment", async (context) => {
  const fake = fakeRun(context, mockDecide);
  assert.equal(await judgeVideo(fake.run), true);
  const [, videoPart] = (fake.calls[0] as Decisions.CreateDecisionRequest).input as { data?: string }[];
  assert.equal(videoPart.data, readFileSync(FIXTURE).toString("base64")); // the saved file's bytes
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
