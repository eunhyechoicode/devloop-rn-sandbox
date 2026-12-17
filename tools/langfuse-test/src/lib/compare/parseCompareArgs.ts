export type CompareMode = "dry" | "mock" | "run";

/** `[--mock | --run] [--models a,b]`. No flag is a dry run; unknown flags and model IDs are refused. */
export function parseCompareArgs(argv: string[], known: string[]): { mode: CompareMode; models: string[] } {
  let mode: CompareMode = "dry";
  let models = known;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--mock" || arg === "--run") {
      if (mode !== "dry") throw new Error("Pass only one of --mock and --run");
      mode = arg === "--mock" ? "mock" : "run";
    } else if (arg === "--models") {
      models = (argv[++i] ?? "").split(",").map((model) => model.trim()).filter(Boolean);
      const unknown = models.filter((model) => !known.includes(model));
      if (unknown.length || !models.length) throw new Error(`Unknown or no models: ${unknown.join(", ") || "(none)"}; known: ${known.join(", ")}`);
    } else {
      throw new Error(`Unknown argument ${arg}. Usage: compare-models [--mock | --run] [--models a,b]`);
    }
  }
  return { mode, models: [...new Set(models)] };
}
