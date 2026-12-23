import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

export type PromptFile = {
  name: string;
  type: "text";
  labels?: string[];
  config?: Record<string, unknown>;
  commit_message?: string;
  prompt: string;
};

const PROMPT_DIR = join(import.meta.dirname, "../../../prompts");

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
