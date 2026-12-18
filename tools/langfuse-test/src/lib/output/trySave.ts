/**
 * A save after the video is already on disk: a failure is printed and returned as false, never
 * thrown, so the file check and the waiting line still run and the exit code reports it at the end.
 */
export function trySave(what: string, save: () => void): boolean {
  try {
    save();
    return true;
  } catch (error) {
    console.error(`${what} not saved: ${error instanceof Error ? error.message : String(error)}`);
    return false;
  }
}
