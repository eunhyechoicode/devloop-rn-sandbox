// Push datasets/*.yaml to Langfuse: create what is missing, update changed items, archive items
// no longer in the file. LF_DATASET_SUFFIX (e.g. "-test") writes to a test dataset instead.
import { datasetItemBody } from "./lib/datasets/datasetItemBody.js";
import { findDataset } from "./lib/datasets/findDataset.js";
import { readDatasetFiles } from "./lib/datasets/readDatasetFiles.js";
import { serverDatasetName } from "./lib/datasets/serverDatasetName.js";
import { stableJson } from "./lib/json/stableJson.js";
import { langfuse } from "./lib/langfuse/langfuse.js";
import { runScript } from "./lib/observe/runScript.js";

const fields = (i: { input?: unknown; expectedOutput?: unknown; metadata?: unknown; status?: string }) =>
  stableJson([i.input, i.expectedOutput, i.metadata, i.status ?? "ACTIVE"]);

runScript(async () => {
  for (const file of readDatasetFiles()) {
    const name = serverDatasetName(file.name);
    const found = await findDataset(name);
    const changes: string[] = [];
    if (!found || found.dataset.description !== file.description) {
      await langfuse.api.datasets.create({ name, description: file.description });
      changes.push(found ? "description updated" : "dataset created");
    }
    const remote = new Map((found?.items ?? []).map((i) => [i.id, i]));
    for (const item of file.items) {
      const body = datasetItemBody(name, item);
      const old = remote.get(body.id);
      remote.delete(body.id);
      if (old && fields(old) === fields(body)) continue;
      await langfuse.api.datasetItems.create({ datasetName: name, ...body, status: "ACTIVE" });
      // The item list leaves archived items out, so a restored item also shows as "added".
      changes.push(`${old ? "updated" : "added"} ${item.id}`);
    }
    for (const old of remote.values()) {
      if (old.status === "ARCHIVED") continue;
      await langfuse.api.datasetItems.create({ datasetName: name, id: old.id, input: old.input, expectedOutput: old.expectedOutput, metadata: old.metadata, status: "ARCHIVED" });
      changes.push(`archived ${old.id}`);
    }
    console.log(`${name}: ${changes.length ? changes.join(", ") : "no change"} (${file.items.length} items in file)`);
  }
});
