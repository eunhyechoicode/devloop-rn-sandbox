import type { LangfuseClient } from "@langfuse/client";
import { isNotFound } from "../http/isNotFound.js";

const ITEM_PAGE_SIZE = 100;

type Api = Pick<LangfuseClient["api"], "datasets" | "datasetItems">;

/**
 * A dataset and all its items in Langfuse, or undefined when the dataset does not exist.
 * Only a 404 on the dataset itself means "missing"; any failure while listing items stops the run.
 */
export async function findDataset(api: Api, name: string) {
  let dataset;
  try {
    dataset = await api.datasets.get(name);
  } catch (error) {
    if (isNotFound(error)) return undefined;
    throw error;
  }
  const items = [];
  for (let page = 1; ; page++) {
    const res = await api.datasetItems.list({ datasetName: name, page, limit: ITEM_PAGE_SIZE });
    items.push(...res.data);
    if (page >= res.meta.totalPages) break;
  }
  return { dataset, items };
}
