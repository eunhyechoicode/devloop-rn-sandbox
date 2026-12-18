/** The command-line flags of score-run. */
export enum ScoreFlag {
  Session = "--session",
  Run = "--run",
}

const USAGE = `score-run ${ScoreFlag.Session} <id> [${ScoreFlag.Run}]`;

/** `--session <id> [--run]`. Without --run nothing is written; unknown arguments are refused. */
export function parseScoreArgs(argv: string[]): { sessionId: string; write: boolean } {
  let sessionId: string | undefined;
  let write = false;
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === ScoreFlag.Run && !write) write = true;
    else if (arg === ScoreFlag.Session && sessionId === undefined) sessionId = argv[++index]?.trim() ?? "";
    else throw new Error(`Unknown or repeated argument ${arg}. Usage: ${USAGE}`);
  }
  if (!sessionId || sessionId.startsWith("--")) throw new Error(`A session ID is required. Usage: ${USAGE}`);
  return { sessionId, write };
}
