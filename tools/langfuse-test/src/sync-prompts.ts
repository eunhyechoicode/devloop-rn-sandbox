// Push prompts/*.yaml to Langfuse. Git is the source of truth.
// A new version is created only when the text, config or labels differ from Langfuse's latest.
import { config } from "./env.js";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { LangfuseClient } from "@langfuse/client";

type PromptFile = {
  name: string;
  type: "text";
  labels?: string[];
  config?: Record<string, unknown>;
  commit_message?: string;
  prompt: string;
};

const PROMPT_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "prompts");
const langfuse = new LangfuseClient({
  baseUrl: config.baseUrl,
  publicKey: config.publicKey,
  secretKey: config.secretKey,
});

const stable = (v: unknown) => JSON.stringify(v ?? {}, Object.keys(v ?? {}).sort());
const sameLabels = (a: string[], b: string[]) =>
  [...a].filter((l) => l !== "latest").sort().join() === [...b].filter((l) => l !== "latest").sort().join();

async function latest(name: string) {
  try {
    return await langfuse.prompt.get(name, { label: "latest", cacheTtlSeconds: 0, type: "text" });
  } catch (err) {
    if (String(err).includes("404") || /not ?found/i.test(String(err))) return undefined;
    throw err;
  }
}

async function main() {
  const files = readdirSync(PROMPT_DIR).filter((f) => /\.ya?ml$/.test(f));
  for (const file of files) {
    const p = parse(readFileSync(join(PROMPT_DIR, file), "utf8")) as PromptFile;
    if (p.type !== "text") throw new Error(`${file}: only type "text" is supported for now`);
    const labels = p.labels ?? [];
    const current = await latest(p.name);
    if (
      current &&
      current.prompt === p.prompt &&
      stable(current.config) === stable(p.config) &&
      sameLabels(current.labels, labels)
    ) {
      console.log(`${p.name}: unchanged (v${current.version})`);
      continue;
    }
    const created = await langfuse.prompt.create({
      name: p.name,
      type: "text",
      prompt: p.prompt,
      config: p.config ?? {},
      labels,
      commitMessage: p.commit_message,
    });
    console.log(`${p.name}: created v${created.version} labels=${labels.join(",") || "-"}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
