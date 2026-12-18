<!-- devloop-doc story=DEV-9 task=DEV-39 -->
# DEV-39 · T2 Score writer and score-run: one keeps_constraints score per generation of a session, re-runs overwrite

Story: [DEV-9](README.md) · Jira: DEV-39

| Item | Value |
|---|---|
| Result | done, both reviews passed on `5ebb4d0` |
| Fix rounds | 0 |
| Commits | [`bb9e43b...5ebb4d0`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/bb9e43be3bfe18afb91c9f1261ca5d9d7de98713...5ebb4d06afd2ddefbbbf11a326d207d0144ce7ea) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
New `npm run score-run -- --session <id> [--run]` (`src/score-run.ts`). It pairs each generation of a compare-models session with the dataset item of the experiment item span above it (`sessionGenerations.ts`). It writes one `keeps_constraints` BOOLEAN score per generation with an awaited API call (`writeScore.ts`). The per-rule reasons are the comment, and a generation without output text fails (`generationVerdict.ts`). Without `--run` nothing is written.
The score ID is `<observation ID>-keeps_constraints` (`scoreId.ts`) and the timestamp is the generation's start time, so a re-run updates in place. After writing, `verifyScores.ts` polls until each generation has exactly one score, and the script exits 1 otherwise.
The session observation fetch moved from compare-models to `lib/langfuse/fetchSessionObservations.ts`, with the same fields and limit. A session is read as one page of 1000 observations. `verifyExport.ts` exports the item span and generation names, and its `Obs` type gains optional start time, output and environment.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`5ebb4d0`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/5ebb4d06afd2ddefbbbf11a326d207d0144ce7ea) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-39 — PASS

score-run meets the acceptance points and stays in scope; compare-models behaves as before; nits only.

Commits: bb9e43b..5ebb4d0  ·  Checks: npm test PASS (root 2/2), npm run build PASS; tools/langfuse-test: test PASS (52/52), lint PASS, typecheck PASS

Also checked: the dry run on mock session compare-mock-20261218T011732906Z-09ab (read only, no --run) printed the session, 12 generations and a verdict plus reasons per generation, and wrote nothing. The generation output comes back as a plain string. The `traceId` filter of the scores API takes a comma-separated list (SDK types). compare-models only swaps its inline fetch for fetchSessionObservations with the same fields and limit. I did not run --run: the write path is covered by unit tests only.

#### Findings
- [nit] tools/langfuse-test/src/score-run.ts:48 — all trace IDs go into one comma-joined `traceId` query value (about 33 characters each); a session of a few hundred generations can exceed URL limits and make the read-back fail — query in chunks (for example 25 trace IDs) or filter by `sessionId`-less chunks.
- [nit] tools/langfuse-test/src/lib/langfuse/fetchSessionObservations.ts:9 — one page of 1000 silently drops the rest, so a larger session is scored partly with a passing count check; throw when the page is full (`data.length === OBSERVATION_FETCH_LIMIT`).
- [nit] tools/langfuse-test/src/score-run.ts:36 — `expectedOutput.constraints` is cast, not checked; a malformed item makes `keepsConstraints` throw on `.trim()` with no item ID — check that colour and action are strings and name the item in the error.
- [nit] tools/langfuse-test/src/score-run.ts:12 — FIRST_USER_ARGUMENT is defined again (known); export it from one place, or note why not.
- [nit] tools/langfuse-test/src/lib/scores/scoreRun.test.ts:49 — no test for the `environment` field in writeScore or for score-run's dry run writing nothing; add the environment case to the writeScore test.
- [nit] tools/langfuse-test/src/score-run.ts:36 — fetchConstraints and fetchScored are two more functions in one file (same style as compare-models.ts); move each to its own file under lib/scores/ if "one function per file" is meant strictly.

### Round 1 · Review 2: DEV-39 — PASS

A fresh mock session had zero scores after dry run and exactly 12 after each write. No blockers.

Reviewed bb9e43be3bfe18afb91c9f1261ca5d9d7de98713..5ebb4d06afd2ddefbbbf11a326d207d0144ce7ea. 284 additions and 7 deletions. The comparison script retained its observation fields, limit and behavior.

#### Checks
- Root npm test -- --runInBand passed 2/2, npm run build exported iOS and Android, npm run typecheck passed.
- tools/langfuse-test npm run lint and npm run typecheck passed, npm test passed 52/52. git diff --check passed.
- The supplied mock session already had scores. I used LF_DATASET_SUFFIX=-test npm run compare-models -- --mock with the existing synchronized test dataset for a clean baseline. No model calls. All writes were confined to compare-mock-20261218T012025225Z-b5af.
- npm run score-run -- --session compare-mock-20261218T012025225Z-b5af printed 12 verdicts. Independent read-back found zero scores. Adding --run twice in separate invocations produced two successful count checks.
- After each run I queried each of the 12 traces individually with subject and details. I matched each of the 12 BOOLEAN keeps_constraints scores by trace and observation to exactly one generation and checked its ID, timestamp, environment and all three comment reasons against the parent item. Each of the three items appeared four times. All values were false as expected for the mock text. One comment was `colour "red" missing; action word "stops" missing; 2 sentence(s), within the limit of 2`.
- All 12 score IDs and generation start timestamps stayed identical. Every updatedAt moved forward from 01:20:32 UTC to 01:20:49 UTC, confirming ingestion of the second write.

#### Findings
- [nit] tools/langfuse-test/src/lib/scores/sessionGenerations.ts:28 — A synthetic case with the same parent ID in two traces selected the wrong item. Match the parent trace ID as verifyExport does and test that case. Random span IDs make this unlikely in the current comparison sessions.

#### Review 1 assessment
- The unchecked constraints cast is the only one of the three concerns that can surface at 12 generations. A malformed item with no action produced a generic trim error in an offline probe. Earlier scores may already have been written. Validate both nonempty strings in fetchConstraints and include the item ID in the error. This is optional hardening because compare-models checks the dataset against validated files before running. It would matter if the server item changed afterward.
- The observation limit is a real completeness risk for larger sessions when another page exists. This session had 24 observations. Checking for a continuation cursor before scoring or following it is optional here.
- All 12 trace IDs fit the read-back query in both runs. Chunking is optional for larger comparisons. The one-function rule applies under lib/ and the entry point is outside it.
