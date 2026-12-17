/** UTC date and time for run names and IDs, e.g. 20261217T134800Z, so two runs a day never merge. */
export function runStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
}
