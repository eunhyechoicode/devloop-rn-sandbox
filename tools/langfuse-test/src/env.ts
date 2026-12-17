// Load test settings from one dedicated file and make them win over the shell.
//
// swe3's login shell already exports LANGFUSE_* for another (older) Langfuse server.
// This file must be imported before anything that reads those variables.
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const ENV_FILE =
  process.env.LF_TEST_ENV_FILE ?? join(homedir(), ".config/youstory/langfuse-local.env");

if (!existsSync(ENV_FILE)) {
  throw new Error(`Settings file not found: ${ENV_FILE}`);
}

const fileVars: Record<string, string> = {};
for (const raw of readFileSync(ENV_FILE, "utf8").split("\n")) {
  const line = raw.trim();
  if (!line || line.startsWith("#")) continue;
  const eq = line.indexOf("=");
  if (eq < 1) continue;
  fileVars[line.slice(0, eq).trim()] = line.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
}

// Drop every LANGFUSE_* from the shell, then apply the file.
for (const key of Object.keys(process.env)) {
  if (key.startsWith("LANGFUSE_")) delete process.env[key];
}
Object.assign(process.env, fileVars);

for (const key of ["LANGFUSE_BASE_URL", "LANGFUSE_PUBLIC_KEY", "LANGFUSE_SECRET_KEY"]) {
  if (!process.env[key]) throw new Error(`${key} is missing in ${ENV_FILE}`);
}

export const config = {
  envFile: ENV_FILE,
  baseUrl: process.env.LANGFUSE_BASE_URL!,
  publicKey: process.env.LANGFUSE_PUBLIC_KEY!,
  secretKey: process.env.LANGFUSE_SECRET_KEY!,
  geminiApiKey: process.env.GEMINI_API_KEY || undefined,
  environment: process.env.LANGFUSE_TRACING_ENVIRONMENT || "development",
};
process.env.LANGFUSE_TRACING_ENVIRONMENT = config.environment;
