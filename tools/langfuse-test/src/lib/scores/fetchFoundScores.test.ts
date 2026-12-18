import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchFoundScores } from "./fetchFoundScores.js";

test("reads every page of keeps_constraints scores with details, keeping observation scores and their config ID", async () => {
  const pages = [
    { data: [{ id: "s1", configId: "c1", subject: { kind: "observation", id: "o1" } }, { id: "s0", subject: { kind: "trace", id: "t1" } }], meta: { cursor: "next" } },
    { data: [{ id: "s2", configId: null, subject: { kind: "observation", id: "o2" } }], meta: {} },
  ];
  const requests: unknown[] = [];
  const api = { scores: { getMany: async (request: unknown) => (requests.push(request), pages.shift()) } } as never;
  assert.deepEqual(await fetchFoundScores(api, ["t1", "t2", "t1"]), [
    { id: "s1", observationId: "o1", configId: "c1" },
    { id: "s2", observationId: "o2", configId: null },
  ]);
  assert.deepEqual(requests[0], { traceId: "t1,t2", name: "keeps_constraints", fields: "subject,details", limit: 100, cursor: undefined });
});
