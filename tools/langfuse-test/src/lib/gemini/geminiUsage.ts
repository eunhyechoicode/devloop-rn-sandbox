/** Token counts in Langfuse's `usageDetails` shape. Missing counts are left out. */
export function geminiUsage(input?: number, output?: number): Record<string, number> {
  const usage: Record<string, number> = {};
  if (input != null) usage.input = input;
  if (output != null) usage.output = output;
  return usage;
}
