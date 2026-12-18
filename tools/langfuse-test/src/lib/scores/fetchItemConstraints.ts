import type { LangfuseClient } from "@langfuse/client";
import { itemConstraints } from "./itemConstraints.js";
import type { ItemConstraints } from "./sessionGenerations.js";

/** The constraints a dataset item stores in its expected output, checked. */
export async function fetchItemConstraints(api: Pick<LangfuseClient["api"], "datasetItems">, itemId: string): Promise<ItemConstraints> {
  return itemConstraints(itemId, (await api.datasetItems.get(itemId)).expectedOutput);
}
