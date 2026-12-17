import assert from "node:assert/strict";
import { test } from "node:test";
import { findDataset } from "./findDataset.js";

const notFound = () => Promise.reject(Object.assign(new Error("Not Found"), { statusCode: 404 }));
const page = (id: string, totalPages: number) => ({ data: [{ id }], meta: { totalPages } });

/** A fake API: `get` answers the dataset lookup, `pages` the item list pages in order. */
function api(get: () => Promise<unknown>, pages: (() => Promise<unknown>)[]) {
  let pageIndex = 0;
  return { datasets: { get }, datasetItems: { list: () => pages[pageIndex++]() } } as never;
}

test("a 404 on the dataset means it does not exist", async () => {
  assert.equal(await findDataset(api(notFound, []), "d"), undefined);
});

test("all item pages are read", async () => {
  const found = await findDataset(
    api(async () => ({ name: "d" }), [async () => page("a", 2), async () => page("b", 2)]),
    "d",
  );
  assert.deepEqual(found?.items.map((item) => item.id), ["a", "b"]);
});

test("a 404 or other failure on a later item page stops the run instead of reading as missing", async () => {
  for (const fail of [notFound, () => Promise.reject(new Error("boom"))]) {
    await assert.rejects(findDataset(api(async () => ({ name: "d" }), [async () => page("a", 2), fail]), "d"));
  }
});
