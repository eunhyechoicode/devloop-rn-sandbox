/** UTC date and time to the millisecond, e.g. 20261217T134805123Z, so two launches never merge runs. */
export function runStamp(date: Date): string {
  return date.toISOString().replace(/[-:.]/g, "");
}
