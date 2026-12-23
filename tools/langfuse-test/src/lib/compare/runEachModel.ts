import { errorMessage } from "../error/errorMessage.js";

/** What one model's run did: the planned item IDs, the ones the runner returned, the failed calls. */
export type ModelRun = { planned: string[]; returned: string[]; failedCalls: string[] };

/**
 * Run `runOne` for every model in turn. A model fails when it throws, has a failed call, or has
 * items the runner skipped (planned but with no result and no failed call); the next model still runs.
 */
export async function runEachModel(models: string[], runOne: (model: string) => Promise<ModelRun>) {
  const failed: string[] = [];
  for (const model of models) {
    try {
      const modelRun = await runOne(model);
      const missing = modelRun.planned.filter((id) => !modelRun.returned.includes(id) && !modelRun.failedCalls.includes(id));
      if (missing.length) console.error(`${model}: ${missing.length} items missing a result: ${missing.join(", ")}`);
      if (modelRun.failedCalls.length) console.error(`${model}: ${modelRun.failedCalls.length} calls failed: ${modelRun.failedCalls.join(", ")}`);
      if (missing.length || modelRun.failedCalls.length) failed.push(model);
    } catch (error) {
      console.error(`${model}: ${errorMessage(error)}`);
      failed.push(model);
    }
  }
  return failed;
}
