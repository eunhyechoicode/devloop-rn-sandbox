/** A value Langfuse returns as a raw string: parsed when the string is JSON, otherwise kept as it is. */
export function parseRawJson(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}
