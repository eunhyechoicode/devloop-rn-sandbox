import { randomUUID } from "node:crypto";

/** The one flag of gemini-text and gemini-video. */
export enum MockFlag {
  Mock = "--mock",
}

export enum RunMode {
  /** The paid Gemini calls. */
  Paid = "paid",
  /** No model call: fixed output, on the -test dataset, in its own mock session. */
  Mock = "mock",
}

/** No argument is the paid run; `--mock` is the mock. Anything else is refused before any call. */
export function parseMockArgs(script: string, argv: string[]): RunMode {
  if (!argv.length) return RunMode.Paid;
  if (argv.length === 1 && argv[0] === MockFlag.Mock) return RunMode.Mock;
  throw new Error(`Unknown or repeated argument ${argv.join(" ")}. Usage: ${script} [${MockFlag.Mock}]`);
}

/** The trace options of a run: a mock run gets the `<script>-mock` tag and its own `<script>-mock-<id>` session. */
export function runTraceOptions(script: string, mode: RunMode, input: unknown) {
  if (mode === RunMode.Paid) return { input, tags: [script] };
  return { input, tags: [script, `${script}-mock`], sessionId: `${script}-mock-${randomUUID()}` };
}
