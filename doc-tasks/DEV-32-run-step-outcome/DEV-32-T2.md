<!-- devloop-doc story=DEV-32 task=DEV-32-T2 -->
# DEV-32-T2 · T2 compare-models builds its summary row from the outcome with callRow

Story: [DEV-32](README.md) · Jira: DEV-32-T2

| Item | Value |
|---|---|
| Result | done, both reviews passed on `78e7a3f` |
| Fix rounds | 0 |
| Commits | [`fbba11f...78e7a3f`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/fbba11f50e28c8254e6be4d0a04adf6863587f37...78e7a3fa62322c452a4910cd8e96fa0a3900a4d4) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
`tools/langfuse-test/src/compare-models.ts` calls `runStep` and pushes `callRow(model, scene, outcome)`. Its own timing, error-usage read, error cut, cost computation, `table` price lookup and try/catch/finally are gone. A failed call still adds the item to `failedCalls` and throws the same error, without `step`: nothing on this path reads it, and the runner logs only the message.
`summaryTable.ts` has `callRow` and `ROW_ERROR_MAX_CHARS` (80), with a unit test in `compare.test.ts`. `modelPrice` was checked to give the same price as the removed lookup (priced, unpriced and unknown model). Rows are now pushed after the call; order is unchanged because only one call runs at a time.
Known differences: a thrown `null` or `undefined` now gives an "Error" row; the old row looked successful. `false`, `0`, `""` and `NaN` already gave an "Error" row. If `runStep` itself rejects (for example, the error update on the observation fails), there is no row and no `failedCalls` entry. runEachModel then reports the item as missing a result, and the script exits 1. A success update that throws, followed by an error update that succeeds, still gives an error row. A failure at the observation end could leave billed usage out of the totals. The row time is `runStep`'s measure.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`78e7a3f`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/78e7a3fa62322c452a4910cd8e96fa0a3900a4d4) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-32-T2 — PASS

compare-models now builds each row from runStep's outcome; output, records and exit codes match the base.

Commits: fbba11f..78e7a3f  ·  Checks: tools/langfuse-test lint, typecheck, npm test (32/32) pass; root npm test (2/2), npm run build pass

Base vs head on the local Langfuse, `--mock` with LF_DATASET_SUFFIX=-test, no model call:
- Normal run (exit 0), a run where the mock throws an Error with usage for one scene (exit 1), and a mixed run (plain Error, Error with usage, thrown string; exit 1): stdout identical apart from ids and timings; stderr identical apart from SDK log timestamps; 24 observation records identical in each.

Claims checked:
- `step`: only trace.ts reads it and compare-models does not use trace(). The runner logs `reason.message` (or String(reason)) and skips the item.
- Price: modelPrice builds its map from the same default table as `table`; priced, unpriced and unlisted models give the same value as `table.find(...)?.price`.
- Order: maxConcurrency 1 gives one worker, and runEachModel awaits each model, so no two calls run at once.
- The only changed existing test lines are imports; the StepOutcome import is type-only. No new mechanism or file.

Row fields, old vs new: the same for success, Error with usage, Error without usage and a thrown string. They differ only here, none needing a change:
- thrown null or undefined: the old catch block itself raised a TypeError and left `error` unset (the row looked successful); the new row says "Error".
- a failure after the model call returned (the tracing SDK throwing while recording): the old row kept usage and text; the new one has only what the error carries. Not reachable in normal use.
- `ms` now excludes the price lookup and ending the observation; not visible at one decimal in these runs.

#### Findings
None.

### Round 1 · Review 2: DEV-32-T2 — PASS

The experiment now uses the step outcome once. Ordinary rows, charges, observation updates and failure handling match the base. One documentation nit covers failures that produce no outcome.

Reviewed fbba11f50e28c8254e6be4d0a04adf6863587f37 through 78e7a3fa62322c452a4910cd8e96fa0a3900a4d4.

#### Checks
- Clean detached head, git diff --check passed. Four files changed. Existing test changes are imports only, plus one new test. The price-table comment was corrected.
- Tool lint with both rules, typecheck and 32/32 tests passed. An import guard confirmed the eight compare tests run without loading generation, settings or the exporter.
- Root typecheck, Jest 2/2 and Expo iOS and Android exports passed. Jest reported a Watchman recrawl warning.
- Compared both revisions' experiment task bodies, generation and summary code in memory with a fixed clock, stubbed calls and tracing. No live service, model call or paid command was used in this review.

#### Behavior
- 288 matching cases across the four listed models, an unpriced fixture and an absent model. Checked full, partial, zero, empty and absent usage, success, long and empty Error messages, plain objects, strings, false and zero. Rows, summaries, observation updates, logs and task results matched. Empty Error messages still yield a blank preview and zero summary failures even though the task fails.
- Failed outcomes keep billed usage and cost, record the item ID once and rethrow the same value without adding step. The SDK logs the reason and skips that item. One worker awaits each item and runEachModel awaits each model. Failure or missing results still set exit code 1.
- The price map and the old lookup agree for an unchanged table. Duplicate IDs are rejected. If the file changes between the initial read and the first step, the summary now uses the later price recorded by the observation. The old row used the earlier estimate price.
- Confirmed the known timing change, including exclusion of logging. Null and undefined now give an Error row and propagate unchanged. The old usage read masked them with a TypeError. If the success update throws and the error update succeeds, the row now uses only the error's usage and drops the success text.
- Additional edge cases reproduced with injected errors. For a frozen Error the old step assignment threw a TypeError and lost billed usage. The new path preserves the original message, identity and billing. A changing usage getter now runs once and the row matches the observation. The old row used the second read. Both differences follow the requested removal of mutation and recomputation.

#### Findings
- [nit] tools/langfuse-test/src/compare-models.ts:133 — A rejection from runStep itself bypasses both the row and failedCalls. Reproduced with a failed second price read, observation start, error update and end. The SDK skips the item, so runEachModel reports a missing result and still fails the model. The old code printed an error row and counted a failed call. An end failure can omit billed usage from totals. Document this distinction in the task record alongside the accepted tracing limitation. Ordinary model failures return an outcome and are unaffected.
