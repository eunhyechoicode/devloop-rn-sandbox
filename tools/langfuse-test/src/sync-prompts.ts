// 2. Push prompts/*.yaml to Langfuse. A new version is created only when a file changed.
import { langfuse } from "./lib/langfuse/langfuse.js";
import { runScript } from "./lib/observe/runScript.js";
import { findLatestPrompt } from "./lib/prompts/findLatestPrompt.js";
import { isSamePrompt } from "./lib/prompts/isSamePrompt.js";
import { readPromptFiles } from "./lib/prompts/readPromptFiles.js";

runScript(async () => {
  for (const file of readPromptFiles()) {
    const latest = await findLatestPrompt(file.name);
    if (latest && isSamePrompt(file, latest)) {
      console.log(`${file.name}: unchanged (v${latest.version})`);
      continue;
    }
    const labels = file.labels ?? [];
    const created = await langfuse.prompt.create({
      name: file.name,
      type: "text",
      prompt: file.prompt,
      config: file.config ?? {},
      labels,
      commitMessage: file.commit_message,
    });
    console.log(`${file.name}: created v${created.version} labels=${labels.join(",") || "-"}`);
  }
});
