// 1. One trace with one mock generation. No model cost.
// First: the settings file is read and shell LANGFUSE_* values are dropped before the Langfuse SDK loads.
import "./lib/langfuse/otel.js";
import { runStep, stepValue } from "./lib/observe/generation.js";
import { GenerationName } from "./lib/observe/GenerationName.js";
import { runScript } from "./lib/observe/runScript.js";
import { trace } from "./lib/observe/trace.js";
import { SHOT_ID } from "./sampleShot.js";

runScript(() =>
  trace("shot-smoke", { tags: ["demo"], input: { shot_id: SHOT_ID } }, async () => {
    const reply = "A shop sign is reflected in the puddle.";
    stepValue(await runStep(GenerationName.MockScript, { model: "demo-local", input: "An alley just after the rain" }, async () => ({
      value: reply,
      output: reply,
    })));
  }),
);
