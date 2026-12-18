import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchObservations } from "./fetchObservations.js";

test("every page of a session comes back as one list, following the cursor past an empty page", async () => {
  const pages = [
    { data: [{ id: "a" }], meta: { cursor: "c1" } },
    { data: [], meta: { cursor: "c2" } },
    { data: [{ id: "b" }], meta: {} },
  ];
  const requests: unknown[] = [];
  const api = { observations: { getMany: async (request: unknown) => (requests.push(request), pages.shift()) } } as never;
  const found = await fetchObservations(api, { sessionId: "sess" }, "core");
  assert.deepEqual(found.map((observation) => observation.id), ["a", "b"]);
  assert.deepEqual(requests.map((request) => (request as { cursor?: string }).cursor), [undefined, "c1", "c2"]);
  assert.deepEqual(requests[0], { sessionId: "sess", fields: "core", limit: 1000, cursor: undefined });
});

test("a trace is read the same way, to the last page; a JSON input is parsed, plain text kept", async () => {
  const pages = [
    { data: [{ id: "root", input: '{"scene":"An alley","shot_id":"sh012"}' }], meta: { cursor: "c1" } },
    { data: [{ id: "gen", input: "Describe a shot." }, { id: "none" }], meta: {} },
  ];
  const requests: unknown[] = [];
  const api = { observations: { getMany: async (request: unknown) => (requests.push(request), pages.shift()) } } as never;
  const found = await fetchObservations(api, { traceId: "t1" }, "core,io");
  assert.deepEqual(found.map((observation) => observation.input), [{ scene: "An alley", shot_id: "sh012" }, "Describe a shot.", undefined]);
  assert.deepEqual(requests.map((request) => (request as { traceId?: string }).traceId), ["t1", "t1"]);
});
