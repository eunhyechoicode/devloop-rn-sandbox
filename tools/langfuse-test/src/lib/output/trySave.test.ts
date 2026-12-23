import assert from "node:assert/strict";
import { test } from "node:test";
import { METADATA_FILE } from "./saveMetadata.js";
import { trySave } from "./trySave.js";

test("a failed save is printed and returned as false, never thrown; a good one is true", (context) => {
  const errors: string[] = [];
  context.mock.method(console, "error", (line: string) => errors.push(line));
  const full = () => { throw Object.assign(new Error("ENOSPC: no space left on device, open 'metadata.json'"), { code: "ENOSPC" }); };
  assert.equal(trySave(METADATA_FILE, full), false);
  assert.deepEqual(errors, ["metadata.json not saved: ENOSPC: no space left on device, open 'metadata.json'"]);
  assert.equal(trySave("metadata.json", () => undefined), true);
});
