import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

export type PromptFile = {
  name: string;
  type: "text";
  labels?: string[];
  config?: Record<string, unknown>;
  commit_message?: string;
  prompt: string;
};

const PROMPT_DIR = join(dirname(fileURLToPath(import.meta.url)), "../../../prompts");

/** Read every prompts/*.yaml. Git is the source of truth for fixed prompts. */
export function readPromptFiles(): PromptFile[] {
  return readdirSync(PROMPT_DIR)
    .filter((file) => /\.ya?ml$/.test(file))
    .map((file) => {
      const promptFile = parse(readFileSync(join(PROMPT_DIR, file), "utf8")) as PromptFile;
      if (promptFile.type !== "text") throw new Error(`${file}: only type "text" is supported for now`);
      return promptFile;
    });
}
