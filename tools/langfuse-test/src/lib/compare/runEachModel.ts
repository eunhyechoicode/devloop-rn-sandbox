/**
 * Run `runOne` for every model in turn. A model that throws, or that reports a failed call, is
 * recorded and the next model still runs. Returns the failed models.
 */
export async function runEachModel(models: string[], runOne: (model: string) => Promise<{ failedCalls: number }>) {
  const failed: string[] = [];
  for (const model of models) {
    try {
      if ((await runOne(model)).failedCalls > 0) failed.push(model);
    } catch (error) {
      console.error(`${model}: ${error instanceof Error ? error.message : error}`);
      failed.push(model);
    }
  }
  return failed;
}
