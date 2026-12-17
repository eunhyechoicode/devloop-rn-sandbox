import { langfuse } from "../langfuse/langfuse.js";

/** A dataset and all its items in Langfuse, or undefined when it does not exist. */
export async function findDataset(name: string) {
  try {
    const dataset = await langfuse.api.datasets.get(name);
    const items = [];
    for (let page = 1; ; page++) {
      const res = await langfuse.api.datasetItems.list({ datasetName: name, page, limit: 100 });
      items.push(...res.data);
      if (page >= res.meta.totalPages) break;
    }
    return { dataset, items };
  } catch (error) {
    if ((error as { statusCode?: number }).statusCode === 404) return undefined;
    throw error;
  }
}
