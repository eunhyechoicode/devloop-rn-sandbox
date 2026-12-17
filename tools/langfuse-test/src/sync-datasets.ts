// Push datasets/*.yaml to Langfuse: create what is missing, update changed items, archive items
// no longer in the file. LF_DATASET_SUFFIX (e.g. "-test", shell only) writes to test datasets.
import { datasetItemBody } from "./lib/datasets/datasetItemBody.js";
import { DATASET_SUFFIX_ENV } from "./lib/datasets/datasetSuffixEnv.js";
import { findDataset } from "./lib/datasets/findDataset.js";
import { readDatasetFiles, type DatasetFile } from "./lib/datasets/readDatasetFiles.js";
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

/** One dataset file, with the server name and the item bodies it should have in Langfuse. */
type SyncPlan = { file: DatasetFile; name: string; bodies: ItemBody[] };
type ItemBody = ReturnType<typeof datasetItemBody>;
type Found = Awaited<ReturnType<typeof findDataset>>;
type RemoteItem = NonNullable<Found>["items"][number];

runScript(async () => {
  for (const plan of planSync()) {
    const found = await findDataset(langfuse.api, plan.name);
    let changes = await syncDescription(plan, found);
    // Items no longer in the file stay in `remote` after the add-or-update pass.
    const remote = new Map((found?.items ?? []).map((item) => [item.id, item]));
    // concat, not push(...list): a spread of a very large list throws RangeError.
    changes = changes.concat(await addOrUpdateItems(plan, remote));
    changes = changes.concat(await archiveRemovedItems(plan.name, remote));
    console.log(`${plan.name}: ${changes.length ? changes.join(", ") : "no change"} (${plan.file.items.length} items in file)`);
  }
});

/** Every name and item id is checked before the first network call. */
function planSync(): SyncPlan[] {
  const files = readDatasetFiles();
  const sources = files.map((file) => file.name);
  return files.map((file) => {
    const name = serverDatasetName(file.name, process.env[DATASET_SUFFIX_ENV], sources);
    return { file, name, bodies: file.items.map((item) => datasetItemBody(name, item)) };
  });
}

async function syncDescription({ file, name }: SyncPlan, found: Found): Promise<string[]> {
  if (found && found.dataset.description === file.description) return [];
  await langfuse.api.datasets.create({ name, description: file.description });
  return [found ? "description updated" : "dataset created"];
}

/** Takes each file item out of `remote`, and writes it only when it is new or changed. */
async function addOrUpdateItems({ name, bodies }: SyncPlan, remote: Map<string, RemoteItem>): Promise<string[]> {
  const changes: string[] = [];
  for (const body of bodies) {
    const old = remote.get(body.id);
    remote.delete(body.id);
    if (old && fields(old) === fields(body)) continue;
    await langfuse.api.datasetItems.create({ datasetName: name, ...body, status: DatasetItemStatus.Active });
    // The item list leaves archived items out, so a restored item also shows as "added".
    changes.push(`${old ? "updated" : "added"} ${body.metadata.shot_id}`);
  }
  return changes;
}

async function archiveRemovedItems(name: string, remote: Map<string, RemoteItem>): Promise<string[]> {
  const changes: string[] = [];
  for (const old of remote.values()) {
    if (old.status === DatasetItemStatus.Archived) continue;
    await langfuse.api.datasetItems.create({ datasetName: name, id: old.id, input: old.input, expectedOutput: old.expectedOutput, metadata: old.metadata, status: DatasetItemStatus.Archived });
    changes.push(`archived ${old.id}`);
  }
  return changes;
}
