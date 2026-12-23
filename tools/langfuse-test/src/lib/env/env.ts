// Settings come from one dedicated file and win over the shell.
// a login shell may export LANGFUSE_* for another (older) Langfuse server, and a shell
// GEMINI_API_KEY must not pay for these calls: both prefixes are dropped, so LANGFUSE_* and
// GEMINI_* (key, models, video settings) come only from the settings file.
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { parseEnv } from "node:util";
import { DATASET_SUFFIX_ENV } from "../datasets/datasetSuffixEnv.js";
import { GEMINI_API_KEY_ENV } from "../gemini/geminiApiKeyEnv.js";

const ENV_FILE =
  process.env.LF_TEST_ENV_FILE ?? join(homedir(), ".config/langfuse-test/langfuse-local.env");
if (!existsSync(ENV_FILE)) throw new Error(`Settings file not found: ${ENV_FILE}`);

for (const key of Object.keys(process.env)) {
  if (key.startsWith("LANGFUSE_") || key.startsWith("GEMINI_")) delete process.env[key];
}
const fileVars = parseEnv(readFileSync(ENV_FILE, "utf8"));
// The test-dataset switch is per run and comes only from the shell, so the file can never undo it.
if (DATASET_SUFFIX_ENV in fileVars) throw new Error(`${DATASET_SUFFIX_ENV} must be set in the shell, not in ${ENV_FILE}`);
Object.assign(process.env, fileVars);
process.env.LANGFUSE_TRACING_ENVIRONMENT ||= "development";

export const config = {
  envFile: ENV_FILE,
  baseUrl: required("LANGFUSE_BASE_URL"),
  publicKey: required("LANGFUSE_PUBLIC_KEY"),
  secretKey: required("LANGFUSE_SECRET_KEY"),
  geminiApiKey: process.env[GEMINI_API_KEY_ENV] || undefined,
};

function required(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`${key} is missing in ${ENV_FILE}`);
  return value;
}
