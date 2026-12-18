<!-- devloop-doc story=DEV-53 task=DEV-55 -->
# DEV-55 · score-run uses the lookup in both modes, checks the config ID on read-back, and the README says to sync configs first

Story: [DEV-53](README.md) · Jira: DEV-55

| Item | Value |
|---|---|
| Result | done, both reviews passed on `45368ae` |
| Fix rounds | 0 |
| Commits | [`7f72e53...45368ae`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/7f72e5369ea4d77818b42d9e91ee4b80a0e9b9f3...45368ae91a41e8a11554a497e7f213bae580adf9) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
`src/score-run.ts` looks the `keeps_constraints` config up once, before any scoring, in the dry run and with `--run`. A failed lookup stops it with nothing written, and the header names the config by name. The read-back now proves the link: `verifyScores` (pure, polling) compares `FoundScore` (score ID, observation, config ID) with `ExpectedScore` per generation. `scoreProblem.ts` reports a missing score, more than one, a wrong score ID, no config ID, or another config.
The check is needed because the server validates a score against its config asynchronously and can drop an invalid rewrite without an error. `fetchFoundScores.ts` reads `scores.getMany` with fields `subject,details` and the top-level `configId`. In the README, `sync-score-configs` comes before `score-run`, with the link explained. No score was written in this Story: unit tests, an offline run by a reviewer and read-only dry runs only. The first live link happens on the first `--run` after the merge.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`45368ae`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/45368ae91a41e8a11554a497e7f213bae580adf9) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-55 — PASS

score-run looks the config up first in both modes, every write is behind that lookup, and the read-back now proves the ID and the link; nits only.

Commits: 7f72e53..45368ae  ·  Checks: tools/langfuse-test lint PASS, typecheck PASS, test PASS (78/78); GET only, no --run, no create or update, nothing written

#### Checked
- Lookup: score-run.ts calls findScoreConfigId once, after argument parsing and before sessionGenerations, in dry run and with --run; a failure ends with the lookup's own error through runScript (non-zero exit) before any write. The empty-string placeholder is gone. The only writeScore call is inside the loop after the lookup, and score-run.ts is the only caller. Dry-run output on the mock session: `session <id> | 12 generations | dry run | scores linked to config keeps_constraints` (names the config, not an ID); it printed the verdicts and exited 0 with nothing written. A refused argument still stops first with the usage line.
- Read-back: fetchFoundScores asks `scores.getMany` with `fields: "subject,details"`, no config filter; the client's types say `configId` is returned at the top level of the score when "details" is included (BaseScoreV3), and `subject` when "subject" is included. scoreProblem reports per observation: no score, more than one, wrong score ID, not linked (null or absent), linked to another config. verifyScores stays pure (fetcher injected, named shapes ExpectedScore/FoundScore), polls and stops at the first clean pass (tested: 3 calls). The success line reads `score check: 12 generations, 12 keeps_constraints scores, all linked to the config`.
- Old count-only path fully replaced: `fetchScored` and its old test are gone; nothing else reports success on an unlinked score. Real data: the read-back functions run (GET only) against the existing mock session found its 12 old scores and flagged all 12 as `not linked to the config (no config ID)`, so an unlinked score can no longer pass.
- Added lookup cases: an active BOOLEAN next to an active NUMERIC of the same name, and a name differing only in case, both tested.
- README: the moved block is a move: the lines are identical, only its lead-in sentence changed ("First create the score configs, from ..."). The new text says sync-score-configs first, the hint in both modes, each score carries the config ID, the read-back checks the link, and a re-run overwrites in place and links older scores. No config ID, tracker link or non-English text anywhere in the diff.
- Budget: 150 added, 59 removed against about 110. Justified: about 24 lines are the README block moved (counted as removed and added), 56 lines are three new test files and one moved test, and the code is one module per concern (fetchFoundScores, scoreProblem, the types file) as the repo's one-function-per-file rule asks.

#### Findings
- [nit] tools/langfuse-test/README.md:150 — "a re-run is also how scores written before the config existed get linked" and "the server can drop an invalid rewrite without an error" are claims that need a write to prove; they were not checked here (read-only). Someone should confirm with a mock-session --run after merge, and cut the second claim if it turns out untrue.
- [nit] tools/langfuse-test/src/lib/scores/scoreProblem.ts:5 — it filters the whole found list once per expected generation (n times m); with the 1000 generations a page can hold that is about a million comparisons, fine, but grouping found scores by observation ID once in verifyScores would keep it to one pass.
- [nit] tools/langfuse-test/README.md:114 — the README block for sync-score-configs now sits inside the score-run section; fine for the order of use, but it repeats the "would create / created" list that also describes the command's output; consider keeping that list in one place.

### Round 1 · Review 2: DEV-55 — PASS

The entry script stops on a missing config in both modes and rejects stale unlinked scores. The existing 12 scores all have null config IDs. The dry run matched all 12 stored verdicts and comments.

#### Checks

- Reviewed 7f72e5369ea4d77818b42d9e91ee4b80a0e9b9f3..45368ae91a41e8a11554a497e7f213bae580adf9 and review 1. Clean tree and git diff --check passed.
- Root npm test passed 2/2 with a Watchman recrawl warning. npm run build exported iOS and Android. npm run typecheck passed.
- Tool npm run lint and npm run typecheck passed. npm test passed 78/78. The two additional lookup cases cover a mixed-type duplicate and a case mismatch.
- All live requests were GET only. No write flag was passed to a session. No Langfuse writes or model calls.

#### Offline entry checks

Ran the actual src/score-run.ts in isolated Node processes with network calls blocked, in-memory client and telemetry substitutes, and two synthetic generations. Dry cases used the real parser. For write cases I injected the parsed write-mode result and captured payloads in memory. The real lookup, score calculation, payload construction, read-back, verification, error handling and exit codes ran. The timer delay was shortened while retaining the full retry count.

| Case | Exit | Config lookups | Payloads captured | Read-back polls |
| --- | --- | --- | --- | --- |
| Missing config, dry | 1 | 1 | 0 | 0 |
| Missing config, write branch | 1 | 1 | 0 | 0 |
| Always unlinked | 1 | 1 | 2 | 20 |
| Linked immediately | 0 | 1 | 2 | 1 |
| Linked on third poll | 0 | 1 | 2 | 3 |
| Valid dry run | 0 | 1 | 0 | 0 |

Both missing cases ended before any observation read and printed the sync command. The unlinked case named both affected observations. Both successful linked cases printed the expected success line. The fake asserted the config ID on each payload and checked that the request used subject,details with no config filter. The synthetic config ID never appeared in output.

#### Read-only baseline

A separate GET of observations and scores found 12 generations on 12 traces and exactly one BOOLEAN keeps_constraints score per generation. All 12 score IDs matched the deterministic IDs. All 12 top-level configId values were explicitly null. The real dry run exited 0 after one config GET, one observations GET and three dataset item GETs. I compared the item, observation ID, verdict and full comment of every row against the stored scores from the previous run. All matched, with 8 passes and 4 failures. The verdict and comment logic is unchanged from the prior scoring version. No live rewrite was attempted.

#### README accuracy

Both claims are supported by Langfuse 4.98.0 source.

- A successful re-run links an older score written by this tool. The [worker](https://github.com/langfuse/langfuse/blob/v4.98.0/worker/src/services/IngestionService/index.ts#L633-L696) preserves arrival order for matching timestamps and writes config_id. The [merge](https://github.com/langfuse/langfuse/blob/v4.98.0/worker/src/services/IngestionService/index.ts#L1143-L1164) permits that field to change. “In place” describes one logical score. ClickHouse can retain physical versions until merging, with the [default v3 read](https://github.com/langfuse/langfuse/blob/v4.98.0/packages/shared/src/server/repositories/scores.ts#L3497-L3505) returning the latest.
- “Can drop” is accurate from the caller's perspective. The [batch endpoint](https://github.com/langfuse/langfuse/blob/v4.98.0/web/src/pages/api/public/scores/index.ts#L61-L77) can return 202 before the [worker logs and drops an invalid event](https://github.com/langfuse/langfuse/blob/v4.98.0/worker/src/services/IngestionService/index.ts#L713-L735). The old score can still satisfy a count. This read-back checks the intended link, without claiming to prove a fresh rewrite if the prior link already matched.

#### Findings

- [nit] tools/langfuse-test/src/score-run.ts:29 — The dry-run header says “scores linked to config” even when all 12 stored scores are unlinked. Use “target config keeps_constraints” in the header and reserve the linked claim for the verified success line.
- [nit] tools/langfuse-test/src/lib/scores/verifyScores.ts:18 — A failed last poll still sleeps 1.5 seconds before reporting problems. Sleep only when another attempt remains.
