/**
 * After flushing, wait until Langfuse holds `expected` generations for the session (ingestion is
 * asynchronous). Returns the last count; fewer than expected means spans were lost in export.
 */
export async function verifyExport(count: () => Promise<number>, expected: number, tries = 20, waitMs = 1500) {
  let found = 0;
  for (let i = 0; i < tries; i++) {
    found = await count();
    if (found >= expected) break;
    await new Promise((res) => setTimeout(res, waitMs));
  }
  return { ok: found === expected, found };
}
