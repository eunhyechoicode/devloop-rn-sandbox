import type { LangfuseClient } from "@langfuse/client";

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
    if ((error as { statusCode?: number }).statusCode === 404) return undefined;
    throw error;
  }
  const items = [];
  for (let page = 1; ; page++) {
    const res = await api.datasetItems.list({ datasetName: name, page, limit: 100 });
    items.push(...res.data);
    if (page >= res.meta.totalPages) break;
  }
  return { dataset, items };
}
