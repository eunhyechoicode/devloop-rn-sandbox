import { shutdown } from "../langfuse/otel.js";

/** Run a script's main function, report a failure through the exit code, always flush traces. */
export function runScript(main: () => Promise<void>): void {
  main()
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    })
    .finally(shutdown);
}
