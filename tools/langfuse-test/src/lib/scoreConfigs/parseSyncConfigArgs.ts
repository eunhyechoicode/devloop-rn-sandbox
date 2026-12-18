/** The command-line flags of sync-score-configs. */
export enum SyncConfigFlag {
  Run = "--run",
}

const USAGE = `sync-score-configs [${SyncConfigFlag.Run}]`;

/** `[--run]`. Without --run nothing is written; any other or repeated argument is refused. */
export function parseSyncConfigArgs(argv: string[]): { write: boolean } {
  let write = false;
  for (const arg of argv) {
    if (arg === SyncConfigFlag.Run && !write) write = true;
    else throw new Error(`Unknown or repeated argument ${arg}. Usage: ${USAGE}`);
  }
  return { write };
}
