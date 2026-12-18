// 3. Fixed prompt (staging) → Gemini text model, traced with the prompt version, then scored in the
// same run (keeps_constraints). --mock calls no model: fixed text, the -test dataset, a mock session.
import { randomUUID } from "node:crypto";
import { FIRST_USER_ARGUMENT } from "./lib/args/firstUserArgument.js";
import { datasetSuffix } from "./lib/datasets/datasetSuffix.js";
import { DATASET_SUFFIX_ENV } from "./lib/datasets/datasetSuffixEnv.js";
import { sceneDatasetName } from "./lib/datasets/sceneDatasetName.js";
import { serverItemId } from "./lib/datasets/serverItemId.js";
import { TEXT_MODEL } from "./lib/gemini/geminiModels.js";
import { mockText, type ModelCaller } from "./lib/gemini/mockText.js";
import { parseTextArgs, TextFlag, TextMode } from "./lib/gemini/parseTextArgs.js";
import { langfuse } from "./lib/langfuse/langfuse.js";
import { runStep, stepValue } from "./lib/observe/generation.js";
import { runScript } from "./lib/observe/runScript.js";
import { trace } from "./lib/observe/trace.js";
import { getPrompt } from "./lib/prompts/getPrompt.js";
import { findScoreConfigId } from "./lib/scoreConfigs/findScoreConfigId.js";
import { ConfigDataType } from "./lib/scoreConfigs/ScoreConfigDefinition.js";
import { fetchItemConstraints } from "./lib/scores/fetchItemConstraints.js";
import { ScoreName } from "./lib/scores/ScoreName.js";
import { scoreOutcome, ScoreStepResult } from "./lib/scores/scoreStep.js";
import { SCENE, SHOT_ID } from "./sampleShot.js";

const MOCK = { sessionId: `gemini-text-mock-${randomUUID()}`, tag: "gemini-text-mock" };

runScript(async () => {
  const mode = parseTextArgs(process.argv.slice(FIRST_USER_ARGUMENT));
  const isMock = mode === TextMode.Mock;
  // Before any model call: the score config and the scene's constraints, from the dataset score-run reads.
  const suffix = datasetSuffix(isMock ? TextFlag.Mock : undefined);
  const itemId = serverItemId(sceneDatasetName(suffix), SHOT_ID);
  const config = await findScoreConfigId(langfuse.api, ScoreName.KeepsConstraints, ConfigDataType.Boolean);
  const constraints = await fetchItemConstraints(langfuse.api, itemId);
  // Loaded before the trace, so the first call's recorded latency does not include loading the client.
  const callModel: ModelCaller = isMock ? mockText : (await import("./lib/gemini/geminiText.js")).geminiText;
  const input = { scene: SCENE, shot_id: SHOT_ID, run_id: randomUUID() };
  const options = isMock ? { input, tags: ["gemini-text", MOCK.tag], sessionId: MOCK.sessionId } : { input, tags: ["gemini-text"] };
  await trace("shot-gemini-text", options, async () => {
    const prompt = await getPrompt("shot-direction", { scene: SCENE });
    const attrs = { model: TEXT_MODEL, input: prompt.text, prompt: prompt.template, metadata: { label: prompt.label } };
    const outcome = await runStep("draft-gemini", attrs, () => callModel(TEXT_MODEL, prompt.text));
    const retry = `${suffix === undefined ? "" : `${DATASET_SUFFIX_ENV}=${suffix} `}npm run score-run -- --trace ${outcome.generation.traceId} --run`;
    // Scored first, also a failed call (false, no output); a failed score step keeps the draft and ends with exit 1.
    if ((await scoreOutcome(langfuse.api, outcome, { itemId, constraints }, config.id, retry)) === ScoreStepResult.Failed) process.exitCode = 1;
    const draft = stepValue(outcome); // a failed model call throws its own error here, after its score
    console.log(`prompt v${prompt.template.version} → ${draft}`);
  });
});
