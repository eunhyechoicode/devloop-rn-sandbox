import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeScoreConfigsApi } from "./fakeScoreConfigsApi.js";
import { fetchScoreConfigs } from "./fetchScoreConfigs.js";

test("every page is read, to the last one", async () => {
  const fake = fakeScoreConfigsApi([[{ name: "a" }], [{ name: "b" }], [{ name: "c" }]]);
  assert.deepEqual((await fetchScoreConfigs(fake.api)).map((config) => config.name), ["a", "b", "c"]);
  assert.deepEqual(fake.requestedPages, [1, 2, 3]);
  assert.deepEqual(await fetchScoreConfigs(fakeScoreConfigsApi([]).api), []);
});
