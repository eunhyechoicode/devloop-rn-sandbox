/**
 * True when an API error means "it does not exist": the status code is 404.
 * With `orMessage`, an error whose text says 404 or "not found" counts too.
 */
export function isNotFound(error: unknown, { orMessage = false } = {}): boolean {
  if ((error as { statusCode?: number }).statusCode === 404) return true;
  return orMessage && /404|not ?found/i.test(String(error));
}
