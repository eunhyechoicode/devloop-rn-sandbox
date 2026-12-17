// Push datasets/*.yaml to Langfuse: create what is missing, update changed items, archive items
// no longer in the file. LF_DATASET_SUFFIX (e.g. "-test", shell only) writes to test datasets.
import { datasetItemBody } from "./lib/datasets/datasetItemBody.js";
import { DATASET_SUFFIX_ENV } from "./lib/datasets/datasetSuffixEnv.js";
import { findDataset } from "./lib/datasets/findDataset.js";
import { readDatasetFiles } from "./lib/datasets/readDatasetFiles.js";
import { serverDatasetName } from "./lib/datasets/serverDatasetName.js";
import { stableJson } from "./lib/json/stableJson.js";
import { langfuse } from "./lib/langfuse/langfuse.js";
import { runScript } from "./lib/observe/runScript.js";

enum DatasetItemStatus {
  Active = "ACTIVE",
  Archived = "ARCHIVED",
}

const fields = (item: { input?: unknown; expectedOutput?: unknown; metadata?: unknown; status?: string }) =>
  stableJson([item.input, item.expectedOutput, item.metadata, item.status ?? DatasetItemStatus.Active]);

runScript(async () => {
  // Every name and item id is checked before the first network call.
  const files = readDatasetFiles();
  const sources = files.map((file) => file.name);
  const plans = files.map((file) => {
    const name = serverDatasetName(file.name, process.env[DATASET_SUFFIX_ENV], sources);
    return { file, name, bodies: file.items.map((item) => datasetItemBody(name, item)) };
  });

  for (const { file, name, bodies } of plans) {
    const found = await findDataset(langfuse.api, name);
    const changes: string[] = [];
    if (!found || found.dataset.description !== file.description) {
      await langfuse.api.datasets.create({ name, description: file.description });
      changes.push(found ? "description updated" : "dataset created");
    }
    const remote = new Map((found?.items ?? []).map((item) => [item.id, item]));
    for (const body of bodies) {
      const old = remote.get(body.id);
      remote.delete(body.id);
      if (old && fields(old) === fields(body)) continue;
      await langfuse.api.datasetItems.create({ datasetName: name, ...body, status: DatasetItemStatus.Active });
      // The item list leaves archived items out, so a restored item also shows as "added".
      changes.push(`${old ? "updated" : "added"} ${body.metadata.shot_id}`);
    }
    for (const old of remote.values()) {
      if (old.status === DatasetItemStatus.Archived) continue;
      await langfuse.api.datasetItems.create({ datasetName: name, id: old.id, input: old.input, expectedOutput: old.expectedOutput, metadata: old.metadata, status: DatasetItemStatus.Archived });
      changes.push(`archived ${old.id}`);
    }
    console.log(`${name}: ${changes.length ? changes.join(", ") : "no change"} (${file.items.length} items in file)`);
  }
});
