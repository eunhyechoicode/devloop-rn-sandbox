import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { isRecord } from "../json/isRecord.js";
import { ConfigDataType, type ScoreConfigDefinition } from "./ScoreConfigDefinition.js";

const CONFIG_FILE = join(dirname(fileURLToPath(import.meta.url)), "../../../score-configs/score-configs.yaml");
const DATA_TYPES: string[] = Object.values(ConfigDataType);
/** The API's rule for a config name: at most 80 letters, digits, underscores, spaces, periods, parentheses or hyphens. */
const CONFIG_NAME = /^[A-Za-z0-9_ .()-]{1,80}$/;

/** Read and check the score config definitions before any network call. Errors name the config. */
export function readScoreConfigFile(path = CONFIG_FILE): ScoreConfigDefinition[] {
  const doc: unknown = parse(readFileSync(path, "utf8"));
  const configs = isRecord(doc) ? doc.configs : undefined;
  if (!Array.isArray(configs) || configs.length === 0) throw new Error(`${path}: configs must be a non-empty list`);
  const seen = new Set<string>();
  return configs.map((raw: unknown, index: number) => {
    const definition = parseConfig(isRecord(raw) ? raw : {}, `configs[${index}]`);
    if (seen.has(definition.name)) throw new Error(`score config ${definition.name}: the name is used twice`);
    seen.add(definition.name);
    return definition;
  });
}

function parseConfig(fields: Record<string, unknown>, where: string): ScoreConfigDefinition {
  const { name, data_type: dataType, min_value: minValue, max_value: maxValue, description } = fields;
  if (typeof name !== "string" || !name.trim() || !CONFIG_NAME.test(name)) {
    throw new Error(`${where}: name must be 1 to 80 letters, digits, underscores, spaces, periods, parentheses or hyphens`);
  }
  const fail = (message: string): never => {
    throw new Error(`score config ${name}: ${message}`);
  };
  if (typeof dataType !== "string" || !DATA_TYPES.includes(dataType)) fail(`data_type must be one of ${DATA_TYPES.join(", ")}`);
  if (description !== undefined && typeof description !== "string") fail("description must be text");
  const range = [minValue, maxValue].filter((value) => value !== undefined);
  if (dataType !== ConfigDataType.Numeric && range.length) fail("min_value and max_value are only for NUMERIC");
  if (range.some((value) => typeof value !== "number" || !Number.isFinite(value))) fail("min_value and max_value must be numbers");
  if (typeof minValue === "number" && typeof maxValue === "number" && minValue >= maxValue) fail("min_value must be below max_value");
  return {
    name,
    dataType: dataType as ConfigDataType,
    ...(typeof minValue === "number" && { minValue }),
    ...(typeof maxValue === "number" && { maxValue }),
    ...(typeof description === "string" && { description }),
  };
}
