import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

test("the settings file may not set LF_DATASET_SUFFIX, not even to blank", async () => {
  const file = join(mkdtempSync(join(tmpdir(), "env-")), "settings.env");
  writeFileSync(file, "LF_DATASET_SUFFIX=\n");
  process.env.LF_TEST_ENV_FILE = file;
  process.env.LF_DATASET_SUFFIX = "-test";
  await assert.rejects(import("../env/env.js"), /LF_DATASET_SUFFIX must be set in the shell/);
  assert.equal(process.env.LF_DATASET_SUFFIX, "-test");
});
