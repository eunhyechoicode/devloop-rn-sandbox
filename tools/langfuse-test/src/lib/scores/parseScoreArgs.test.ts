import assert from "node:assert/strict";
import { test } from "node:test";
import { parseScoreArgs, ScoreFlag, scoreRetryCommand, ScoreTarget } from "./parseScoreArgs.js";

test("exactly one of --session and --trace with an ID, and --run at most once", () => {
  assert.deepEqual(parseScoreArgs(["--session", "s1"]), { target: ScoreTarget.Session, id: "s1", write: false });
  assert.deepEqual(parseScoreArgs(["--run", "--session", "s1"]), { target: ScoreTarget.Session, id: "s1", write: true });
  assert.deepEqual(parseScoreArgs(["--trace", " t1 ", "--run"]), { target: ScoreTarget.Trace, id: "t1", write: true });
});

test("the retry command writes the scores of one session or one trace", () => {
  assert.equal(scoreRetryCommand(ScoreFlag.Session, "s1"), "npm run score-run -- --session s1 --run");
  assert.equal(scoreRetryCommand(ScoreFlag.Trace, "t1"), "npm run score-run -- --trace t1 --run");
});

test("both, neither, repeated, a missing ID or an unknown argument are refused with the usage line", () => {
  const refused: [string[], RegExp][] = [
    [[], /^One of --session <id> and --trace <id> is required/],
    [["--run"], /^One of --session <id> and --trace <id> is required/],
    [["--session", "s1", "--trace", "t1"], /^Pass only one of --session and --trace, once/],
    [["--trace", "t1", "--trace", "t2"], /^Pass only one of --session and --trace, once/],
    [["--session"], /^--session needs an ID/],
    [["--trace", "--run"], /^--trace needs an ID/],
    [["--session", " "], /^--session needs an ID/],
    [["--trace", "t1", "--run", "--run"], /^Unknown or repeated argument --run/],
    [["--trace", "t1", "--mock"], /^Unknown or repeated argument --mock/],
    [["--trace", "t1", "constructor"], /^Unknown or repeated argument constructor/],
  ];
  for (const [argv, message] of refused) {
    assert.throws(() => parseScoreArgs(argv), (error: Error) => message.test(error.message) && error.message.endsWith("Usage: score-run (--session <id> | --trace <id>) [--run]"), argv.join(" "));
  }
});
