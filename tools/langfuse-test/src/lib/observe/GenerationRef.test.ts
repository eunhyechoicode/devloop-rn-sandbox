import assert from "node:assert/strict";
import { test } from "node:test";
import { generationRef } from "./GenerationRef.js";

const startTime = new Date("2026-12-18T01:15:01.575Z");

test("IDs, the start time as a millisecond ISO string, and the span's environment or the configured one", () => {
  const observation = (attributes?: Record<string, unknown>) => ({ id: "o1", traceId: "t1", otelSpan: { attributes } }) as never;
  assert.deepEqual(generationRef(observation({ "langfuse.environment": "sdk-experiment" }), startTime), {
    observationId: "o1", traceId: "t1", startTime: "2026-12-18T01:15:01.575Z", environment: "sdk-experiment",
  });
  const saved = process.env.LANGFUSE_TRACING_ENVIRONMENT;
  process.env.LANGFUSE_TRACING_ENVIRONMENT = "development";
  assert.equal(generationRef(observation(), startTime).environment, "development");
  delete process.env.LANGFUSE_TRACING_ENVIRONMENT;
  assert.equal(generationRef(observation({}), startTime).environment, undefined);
  if (saved !== undefined) process.env.LANGFUSE_TRACING_ENVIRONMENT = saved;
});
