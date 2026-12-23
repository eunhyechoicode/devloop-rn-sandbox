import { randomBytes } from "node:crypto";
import { langfuse } from "../langfuse/langfuse.js";
import { compileFor, LABEL, PROMPT } from "./comparePrompt.js";
import type { CompareMode } from "./parseCompareArgs.js";
import type { Dataset, ModeSettings, RunPlan } from "./RunPlan.js";
import { runStamp } from "./runStamp.js";

const RUN_ID_RANDOM_BYTES = 2;

/** One prompt version for every call. Mock runs are marked in the run ID and the tag. */
export async function planRun(mode: CompareMode, models: string[], settings: ModeSettings, datasetName: string, dataset: Dataset): Promise<RunPlan> {
  const prompt = await langfuse.prompt.get(PROMPT, { label: LABEL, type: "text", cacheTtlSeconds: 0 });
  const runId = `${settings.runIdPrefix}${runStamp(new Date())}-${randomBytes(RUN_ID_RANDOM_BYTES).toString("hex")}`;
  const tags = [settings.tag, runId];
  const prompts = dataset.items.map((item) => compileFor(prompt, item));
  return { mode, models, datasetName, dataset, prompt, runId, tags, prompts };
}
