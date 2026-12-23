/** The command-line flags of score-run. */
export enum ScoreFlag {
  Session = "--session",
  Trace = "--trace",
  Run = "--run",
}

/** The command a failed score step prints, to write the scores of its session or trace again. */
export function scoreRetryCommand(flag: ScoreFlag.Session | ScoreFlag.Trace, id: string): string {
  return `npm run score-run -- ${flag} ${id} ${ScoreFlag.Run}`;
}

/** What score-run reads: one compare-models session or one trace. */
export enum ScoreTarget {
  Session = "session",
  Trace = "trace",
}

export type ScoreArgs = { target: ScoreTarget; id: string; write: boolean };

const USAGE = `score-run (${ScoreFlag.Session} <id> | ${ScoreFlag.Trace} <id>) [${ScoreFlag.Run}]`;
const TARGET_OF: Record<string, ScoreTarget> = { [ScoreFlag.Session]: ScoreTarget.Session, [ScoreFlag.Trace]: ScoreTarget.Trace };

/** Exactly one of `--session <id>` and `--trace <id>`, plus `--run` once. Anything else is refused. */
export function parseScoreArgs(argv: string[]): ScoreArgs {
  let source: { target: ScoreTarget; id: string } | undefined;
  let write = false;
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    const target = Object.hasOwn(TARGET_OF, arg) ? TARGET_OF[arg] : undefined;
    if (arg === ScoreFlag.Run && !write) write = true;
    else if (target && source) throw new Error(`Pass only one of ${ScoreFlag.Session} and ${ScoreFlag.Trace}, once. Usage: ${USAGE}`);
    else if (target) source = { target, id: argv[++index]?.trim() ?? "" };
    else throw new Error(`Unknown or repeated argument ${arg}. Usage: ${USAGE}`);
    if (source && (!source.id || source.id.startsWith("--"))) throw new Error(`${arg} needs an ID. Usage: ${USAGE}`);
  }
  if (!source) throw new Error(`One of ${ScoreFlag.Session} <id> and ${ScoreFlag.Trace} <id> is required. Usage: ${USAGE}`);
  return { ...source, write };
}
