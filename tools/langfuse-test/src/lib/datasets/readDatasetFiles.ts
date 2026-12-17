import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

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
    .map((file) => {
      const dataset = parse(readFileSync(join(dir, file), "utf8")) as Record<string, unknown> | null;
      const fail = (msg: string): never => {
        throw new Error(`${file}: ${msg}`);
      };
      const text = (value: unknown, where: string) =>
        typeof value === "string" && value.trim() === value && value !== "" ? value : fail(`${where} must be a non-empty string without outer spaces`);
      if (!dataset || typeof dataset.name !== "string" || !NAME.test(dataset.name)) fail("name must be lowercase letters, digits and dashes");
      const other = fileOf.get(dataset!.name as string);
      if (other) fail(`dataset name ${dataset!.name} is also used by ${other}`);
      fileOf.set(dataset!.name as string, file);
      if (!Array.isArray(dataset!.items) || dataset!.items.length === 0) fail("items must be a non-empty list");
      const seen = new Set<string>();
      const items = (dataset!.items as Record<string, unknown>[]).map((raw, index) => {
        const where = `items[${index}]`;
        const id = typeof raw?.id === "string" && NAME.test(raw.id) ? raw.id : fail(`${where}.id must be lowercase letters, digits and dashes`);
        if (seen.has(id)) fail(`duplicate item id ${id}`);
        seen.add(id);
        const constraints = (raw.constraints ?? fail(`${where}.constraints is missing`)) as Record<string, unknown>;
        if (!Number.isInteger(constraints.camera_moves) || (constraints.camera_moves as number) < 1) fail(`${where}.constraints.camera_moves must be a whole number >= 1`);
        return {
          id,
          scene: text(raw.scene, `${where}.scene`),
          constraints: {
            colour: text(constraints.colour, `${where}.constraints.colour`),
            action: text(constraints.action, `${where}.constraints.action`),
            camera_moves: constraints.camera_moves as number,
          },
        };
      });
      return { name: dataset!.name as string, description: text(dataset!.description, "description"), items };
    });
}
