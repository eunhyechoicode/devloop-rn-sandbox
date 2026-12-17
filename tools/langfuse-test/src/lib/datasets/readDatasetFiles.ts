import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { isRecord } from "../json/isRecord.js";

/** What a later evaluator checks a generated shot against. */
export type SceneConstraints = { colour: string; action: string; camera_moves: number };
export type DatasetItemFile = { id: string; scene: string; constraints: SceneConstraints };
export type DatasetFile = { name: string; description: string; items: DatasetItemFile[] };

const DATASET_DIR = join(dirname(fileURLToPath(import.meta.url)), "../../../datasets");
const NAME = /^[a-z0-9][a-z0-9-]*$/;

/** Read and check every datasets/*.yaml. Git is the source of truth for these datasets. */
export function readDatasetFiles(dir = DATASET_DIR): DatasetFile[] {
  const fileOf = new Map<string, string>();
  return readdirSync(dir)
    .filter((file) => /\.ya?ml$/.test(file))
    .sort()
    .map((file) => parseDatasetFile(parse(readFileSync(join(dir, file), "utf8")), file, fileOf));
}

/** One dataset file. `fileOf` maps each dataset name read so far to its file. */
function parseDatasetFile(doc: unknown, file: string, fileOf: Map<string, string>): DatasetFile {
  const fields: Record<string, unknown> = isRecord(doc) ? doc : {};
  const name = parseName(fields.name, file);
  const other = fileOf.get(name);
  if (other) fail(file, `dataset name ${name} is also used by ${other}`);
  fileOf.set(name, file);
  const items = parseItems(fields.items, file);
  return { name, description: nonEmptyText(fields.description, file, "description"), items };
}

function parseName(value: unknown, file: string): string {
  return typeof value === "string" && NAME.test(value) ? value : fail(file, "name must be lowercase letters, digits and dashes");
}

function parseItems(value: unknown, file: string): DatasetItemFile[] {
  if (!Array.isArray(value) || value.length === 0) return fail(file, "items must be a non-empty list");
  const seen = new Set<string>();
  return value.map((raw: unknown, index: number) => parseItem(raw, `items[${index}]`, file, seen));
}

/** One item. camera_moves is checked before scene and the texts, which keeps the reported order. */
function parseItem(raw: unknown, where: string, file: string, seen: Set<string>): DatasetItemFile {
  const fields: Record<string, unknown> = isRecord(raw) ? raw : {};
  const id = typeof fields.id === "string" && NAME.test(fields.id) ? fields.id : fail(file, `${where}.id must be lowercase letters, digits and dashes`);
  if (seen.has(id)) fail(file, `duplicate item id ${id}`);
  seen.add(id);
  if (fields.constraints == null) fail(file, `${where}.constraints is missing`);
  const constraints: Record<string, unknown> = isRecord(fields.constraints) ? fields.constraints : {};
  const cameraMoves = parseCameraMoves(constraints.camera_moves, file, where);
  return {
    id,
    scene: nonEmptyText(fields.scene, file, `${where}.scene`),
    constraints: {
      colour: nonEmptyText(constraints.colour, file, `${where}.constraints.colour`),
      action: nonEmptyText(constraints.action, file, `${where}.constraints.action`),
      camera_moves: cameraMoves,
    },
  };
}

function parseCameraMoves(value: unknown, file: string, where: string): number {
  if (typeof value === "number" && Number.isInteger(value) && value >= 1) return value;
  return fail(file, `${where}.constraints.camera_moves must be a whole number >= 1`);
}

function nonEmptyText(value: unknown, file: string, where: string): string {
  return typeof value === "string" && value.trim() === value && value !== "" ? value : fail(file, `${where} must be a non-empty string without outer spaces`);
}

function fail(file: string, message: string): never {
  throw new Error(`${file}: ${message}`);
}
