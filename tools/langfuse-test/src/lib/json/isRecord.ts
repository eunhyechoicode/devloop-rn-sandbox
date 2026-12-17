/** True for an object read from YAML or JSON, so its fields can be read as unknown values. */
export const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
