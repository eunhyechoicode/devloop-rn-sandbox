// 3. Fixed prompt (staging) → Gemini text model, traced with the prompt version, then scored in the
// same run (keeps_constraints). --mock calls no model: fixed text, the -test dataset, a mock session.
import { randomUUID } from "node:crypto";
import { FIRST_USER_ARGUMENT } from "./lib/args/firstUserArgument.js";
import { MockFlag, parseMockArgs, RunMode, runTraceOptions } from "./lib/args/parseMockArgs.js";
import { TEXT_MODEL } from "./lib/gemini/geminiModels.js";
import type { ModelCaller } from "./lib/gemini/geminiText.js";
import { mockText } from "./lib/gemini/mockText.js";
import { langfuse } from "./lib/langfuse/langfuse.js";
import { runStep, stepValue } from "./lib/observe/generation.js";
import { GenerationName } from "./lib/observe/GenerationName.js";
import { runScript } from "./lib/observe/runScript.js";
import { trace } from "./lib/observe/trace.js";
import { getPrompt } from "./lib/prompts/getPrompt.js";
import { SHOT_DIRECTION_PROMPT } from "./lib/prompts/shotDirectionPrompt.js";
import { sceneScoring, scoreTraceOutcome } from "./lib/scores/sceneScoring.js";
import { ScoreStepResult } from "./lib/scores/scoreStep.js";
import { SCENE, SHOT_ID } from "./sampleShot.js";

const SCRIPT = "gemini-text";

runScript(async () => {
  const mode = parseMockArgs(SCRIPT, process.argv.slice(FIRST_USER_ARGUMENT));
  const isMock = mode === RunMode.Mock;
  // Before any model call: the score config and the scene's constraints, from the dataset score-run reads.
  const scoring = await sceneScoring(langfuse.api, SHOT_ID, isMock ? MockFlag.Mock : undefined);
  // Loaded before the trace, so the first call's recorded latency does not include loading the client.
  const callModel: ModelCaller = isMock ? mockText : (await import("./lib/gemini/geminiText.js")).geminiText;
  const input = { scene: SCENE, shot_id: SHOT_ID, run_id: randomUUID() };
  await trace("shot-gemini-text", runTraceOptions(SCRIPT, mode, input), async () => {
    const prompt = await getPrompt(SHOT_DIRECTION_PROMPT, { scene: SCENE });
    const attrs = { model: TEXT_MODEL, input: prompt.text, prompt: prompt.template, metadata: { label: prompt.label } };
    const outcome = await runStep(GenerationName.DraftGemini, attrs, () => callModel(TEXT_MODEL, prompt.text));
    // Scored first, also a failed call (false, no output); a failed score step keeps the draft and ends with exit 1.
    if ((await scoreTraceOutcome(langfuse.api, outcome, scoring)) === ScoreStepResult.Failed) process.exitCode = 1;
    const draft = stepValue(outcome); // a failed model call throws its own error here, after its score
    console.log(`prompt v${prompt.template.version} → ${draft}`);
  });
});
