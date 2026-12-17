import { readFileSync } from "node:fs";

/** Parse a `KEY=VALUE` file. Blank lines and `#` comments are skipped. */
export function readEnvFile(path: string): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const raw of readFileSync(path, "utf8").split("\n")) {
    const line = raw.trim();
    const eq = line.indexOf("=");
    if (!line || line.startsWith("#") || eq < 1) continue;
    vars[line.slice(0, eq).trim()] = unquote(line.slice(eq + 1).trim());
  }
  return vars;
}

const unquote = (value: string) => value.replace(/^["']|["']$/g, "");
