export enum CompareMode {
  Dry = "dry",
  Mock = "mock",
  Run = "run",
}

/** The command-line flags of compare-models. */
export enum CompareFlag {
  Mock = "--mock",
  Run = "--run",
  Models = "--models",
}

const USAGE = `compare-models [${CompareFlag.Mock} | ${CompareFlag.Run}] [${CompareFlag.Models} a,b]`;

/** `[--mock | --run] [--models a,b]`. No flag is a dry run; unknown flags and model IDs are refused. */
export function parseCompareArgs(argv: string[], known: string[]): { mode: CompareMode; models: string[] } {
  let mode = CompareMode.Dry;
  let models = known;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === CompareFlag.Mock || arg === CompareFlag.Run) {
      if (mode !== CompareMode.Dry) throw new Error(`Pass only one of ${CompareFlag.Mock} and ${CompareFlag.Run}`);
      mode = arg === CompareFlag.Mock ? CompareMode.Mock : CompareMode.Run;
    } else if (arg === CompareFlag.Models) {
      models = (argv[++i] ?? "").split(",").map((model) => model.trim()).filter(Boolean);
      const unknown = models.filter((model) => !known.includes(model));
      if (unknown.length || !models.length) throw new Error(`Unknown or no models: ${unknown.join(", ") || "(none)"}; known: ${known.join(", ")}`);
    } else {
      throw new Error(`Unknown argument ${arg}. Usage: ${USAGE}`);
    }
  }
  return { mode, models: [...new Set(models)] };
}
