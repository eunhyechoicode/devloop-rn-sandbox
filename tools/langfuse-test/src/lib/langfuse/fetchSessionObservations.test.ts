import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchSessionObservations } from "./fetchSessionObservations.js";

test("every page of a session comes back as one list, following the cursor past an empty page", async () => {
  const pages = [
    { data: [{ id: "a" }], meta: { cursor: "c1" } },
    { data: [], meta: { cursor: "c2" } },
    { data: [{ id: "b" }], meta: {} },
  ];
  const requests: unknown[] = [];
  const api = { observations: { getMany: async (request: unknown) => (requests.push(request), pages.shift()) } } as never;
  const found = await fetchSessionObservations(api, "sess", "core");
  assert.deepEqual(found.map((observation) => observation.id), ["a", "b"]);
  assert.deepEqual(requests.map((request) => (request as { cursor?: string }).cursor), [undefined, "c1", "c2"]);
  assert.deepEqual(requests[0], { sessionId: "sess", fields: "core", limit: 1000, cursor: undefined });
});
