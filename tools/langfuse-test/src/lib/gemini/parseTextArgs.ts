/** The command-line flag of gemini-text. */
export enum TextFlag {
  Mock = "--mock",
}

export enum TextMode {
  /** The paid Gemini call. */
  Paid = "paid",
  /** No model call: fixed mock text, on the -test dataset, in its own mock session. */
  Mock = "mock",
}

const USAGE = `gemini-text [${TextFlag.Mock}]`;

/** No argument is the paid call; `--mock` is the mock. Anything else is refused before any call. */
export function parseTextArgs(argv: string[]): TextMode {
  if (!argv.length) return TextMode.Paid;
  if (argv.length === 1 && argv[0] === TextFlag.Mock) return TextMode.Mock;
  throw new Error(`Unknown or repeated argument ${argv.join(" ")}. Usage: ${USAGE}`);
}
