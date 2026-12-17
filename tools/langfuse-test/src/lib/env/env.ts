// Settings come from one dedicated file and win over the shell.
// swe3's login shell exports LANGFUSE_* for another (older) Langfuse server; those are dropped.
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { readEnvFile } from "./readEnvFile.js";

const ENV_FILE =
  process.env.LF_TEST_ENV_FILE ?? join(homedir(), ".config/youstory/langfuse-local.env");
if (!existsSync(ENV_FILE)) throw new Error(`Settings file not found: ${ENV_FILE}`);

for (const key of Object.keys(process.env)) {
  if (key.startsWith("LANGFUSE_")) delete process.env[key];
}
Object.assign(process.env, readEnvFile(ENV_FILE));
process.env.LANGFUSE_TRACING_ENVIRONMENT ||= "development";

export const config = {
  envFile: ENV_FILE,
  baseUrl: required("LANGFUSE_BASE_URL"),
  publicKey: required("LANGFUSE_PUBLIC_KEY"),
  secretKey: required("LANGFUSE_SECRET_KEY"),
  geminiApiKey: process.env.GEMINI_API_KEY || undefined,
};

function required(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`${key} is missing in ${ENV_FILE}`);
  return value;
}
