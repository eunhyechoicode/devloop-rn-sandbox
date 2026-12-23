import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { NO_OUTPUT_COMMENT } from "./generationVerdict.js";
import { scoreTraceOutcome } from "./sceneScoring.js";
import { scoreOutcome, scoreStep, ScoreStepResult } from "./scoreStep.js";

const generation = { observationId: "o1", traceId: "t1", startTime: "2026-12-18T01:15:01.575Z", environment: "development" };
const finished = (name: string, output: string) => ({ name, generation, output, itemId: "shot-scenes-test.sh012", constraints: { colour: "red", action: "stops" } });
const RETRY = "npm run score-run -- --trace t1 --run";

function fakeScores(context: TestContext, create: (body: unknown[]) => Promise<unknown> = async () => ({ message: "Accepted" })) {
  const sent: unknown[] = [];
  const lines = { log: [] as string[], error: [] as string[] };
  context.mock.method(console, "log", (line: string) => lines.log.push(line));
  context.mock.method(console, "error", (line: string) => lines.error.push(line));
  const api = { scores: { create: async (body: unknown[]) => (sent.push(...body), create(body)) } } as never;
  return { api, sent, lines };
}

test("a passing and a failing text each write one linked score with the score-run ID and the generation's start time", async (context) => {
  const fake = fakeScores(context);
  assert.equal(await scoreStep(fake.api, finished("draft-gemini", "A red umbrella. She stops."), "c1", RETRY), ScoreStepResult.Scored);
  assert.equal(await scoreStep(fake.api, finished("draft-gemini", "A blue coat waits."), "c1", RETRY), ScoreStepResult.Scored);
  const common = { id: "o1-keeps_constraints", traceId: "t1", observationId: "o1", name: "keeps_constraints", dataType: "BOOLEAN", configId: "c1", timestamp: generation.startTime, environment: "development" };
  assert.deepEqual(sent(fake).map(({ comment: _comment, ...rest }) => rest), [{ ...common, value: 1 }, { ...common, value: 0 }]);
  assert.match(fake.lines.log[0], /^score keeps_constraints \| o1 \| pass \| colour "red" found/);
  assert.match(fake.lines.log[1], /^score keeps_constraints \| o1 \| fail \| colour "red" missing/);
});

test("a generation whose rule is a skip writes nothing", async (context) => {
  const fake = fakeScores(context);
  assert.equal(await scoreStep(fake.api, finished("render-video", "video.mp4"), "c1", RETRY), ScoreStepResult.Skipped);
  assert.deepEqual(fake.sent, []);
});

test("a write that throws is a failed step: reported with the retry command, never thrown", async (context) => {
  const fake = fakeScores(context, async () => Promise.reject(new Error("network down")));
  assert.equal(await scoreStep(fake.api, finished("draft-gemini", "A red umbrella. She stops."), "c1", RETRY), ScoreStepResult.Failed);
  assert.deepEqual(fake.lines.error, [`score step failed for o1: network down. Retry: ${RETRY}`]);
});

test("a script's failed score step prints the score-run --trace command, with the run's dataset suffix when it has one", async (context) => {
  const fake = fakeScores(context, async () => Promise.reject(new Error("network down")));
  const outcome = { name: "draft-gemini", generation, ms: 0, ok: true as const, value: "A red umbrella. She stops." };
  const scene = { itemId: "shot-scenes-test.sh012", constraints: { colour: "red", action: "stops" } };
  for (const suffix of ["-test", undefined]) assert.equal(await scoreTraceOutcome(fake.api, outcome, { scene, configId: "c1", suffix }), ScoreStepResult.Failed);
  assert.deepEqual(fake.lines.error, [
    "score step failed for o1: network down. Retry: LF_DATASET_SUFFIX=-test npm run score-run -- --trace t1 --run",
    "score step failed for o1: network down. Retry: npm run score-run -- --trace t1 --run",
  ]);
});

const sent = (fake: { sent: unknown[] }) => fake.sent as Record<string, unknown>[];

test("a failed model call is scored false with the no-output comment, as score-run scores it", async (context) => {
  const fake = fakeScores(context);
  const outcome = { name: "draft-gemini", generation, ms: 0, ok: false as const, error: new Error("No text in response") };
  const scene = { itemId: "shot-scenes-test.sh012", constraints: { colour: "red", action: "stops" } };
  assert.equal(await scoreOutcome(fake.api, outcome, scene, "c1", RETRY), ScoreStepResult.Scored);
  assert.deepEqual(sent(fake).map(({ id, value, comment }) => ({ id, value, comment })), [{ id: "o1-keeps_constraints", value: 0, comment: NO_OUTPUT_COMMENT }]);
});
