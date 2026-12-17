// 3. Fixed prompt (staging) → Gemini text model, traced with the prompt version.
import { randomUUID } from "node:crypto";
import { TEXT_MODEL } from "./lib/gemini/geminiModels.js";
import { geminiText } from "./lib/gemini/geminiText.js";
import { generation } from "./lib/observe/generation.js";
import { runScript } from "./lib/observe/runScript.js";
import { trace } from "./lib/observe/trace.js";
import { getPrompt } from "./lib/prompts/getPrompt.js";
import { SCENE, SHOT_ID } from "./sampleShot.js";

const input = { scene: SCENE, shot_id: SHOT_ID, run_id: randomUUID() };

runScript(() =>
  trace("shot-gemini-text", { tags: ["gemini-text"], input }, async () => {
    const prompt = await getPrompt("shot-direction", { scene: SCENE });

    const draft = await generation(
      "draft-gemini",
      { model: TEXT_MODEL, input: prompt.text, prompt: prompt.template, metadata: { label: prompt.label } },
      () => geminiText(TEXT_MODEL, prompt.text),
    );
    console.log(`prompt v${prompt.template.version} → ${draft}`);
  }),
);
