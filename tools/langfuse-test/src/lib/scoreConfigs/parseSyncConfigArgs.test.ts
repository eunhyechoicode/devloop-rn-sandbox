import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSyncConfigArgs } from "./parseSyncConfigArgs.js";

test("no argument is a dry run, --run writes, anything else or a second --run is refused", () => {
  assert.deepEqual(parseSyncConfigArgs([]), { write: false });
  assert.deepEqual(parseSyncConfigArgs(["--run"]), { write: true });
  for (const argv of [["--run", "--run"], ["--mock"], ["run"]]) {
    assert.throws(() => parseSyncConfigArgs(argv), { message: `Unknown or repeated argument ${argv.at(-1)}. Usage: sync-score-configs [--run]` }, argv.join(" "));
  }
});
