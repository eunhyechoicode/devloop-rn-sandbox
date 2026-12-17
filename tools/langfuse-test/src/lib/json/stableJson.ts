/** JSON with object keys sorted at every depth, so key order never counts as a difference. */
export function stableJson(value: unknown): string {
  return JSON.stringify(value, (_key, nestedValue) =>
    nestedValue && typeof nestedValue === "object" && !Array.isArray(nestedValue) ? Object.fromEntries(Object.entries(nestedValue).sort()) : nestedValue,
  );
}
