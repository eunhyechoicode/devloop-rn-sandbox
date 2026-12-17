<!-- devloop-doc story=DEV-15 pr=5 tasks=2 -->
# DEV-15 · R1: Pin current behavior with tests and run the langfuse-test checks in CI

| Item | Value |
|---|---|
| Jira | DEV-15 |
| Pull request | [#5](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/5) |
| Branch | `story/DEV-15-pin-behavior-ci` |
| Base commit | [`fc9030f`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/fc9030fd040b51a97b0f93fa7f612e7d6130827c) |
| Started | 2026-12-17 16:23:23 UTC |
| Sub-tasks | 2 |
| Team | Claude Fable 5.2 (conductor, final review) · Claude Opus 5.5 (developer) · Claude Sonnet 5.5 (review 1) · GPT-6.3-Astra (review 2, build and test) |

## Why

Lock behavior before moving structure. CI does not run the tests or typecheck of tools/langfuse-test today.

## Acceptance criteria

- CI runs npm ci, typecheck and test for tools/langfuse-test.
- A deliberately broken test is shown failing once on the PR, then fixed.
- No production code changes.

## Sub-tasks

| Sub-task | Summary | Done by | Last commit | Fix rounds | Review 1 | Review 2 |
|---|---|---|---|---|---|---|
| [DEV-20](DEV-20.md) | T1 Characterization tests for readPriceTable, readDatasetFiles, summaryTable and parseCompareArgs | AI | [`338121a`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/338121a219e06c4b0de473406da93a50ef02bf51) | 0 | PASS | PASS |
| [DEV-21](DEV-21.md) | T2 CI runs npm ci, typecheck and test in tools/langfuse-test | AI | [`63bb270`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/63bb2708123100150b0745f1b64c0a7c7045d06d) | 0 | PASS | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-20](DEV-20.md) | Review 1 on `338121a` | nit | tools/langfuse-test/src/lib/cost/readPriceTable.test.ts:56 — the comment says "a price with nothing valid", but that case has a valid output_usd_per_1m (2) | noted; did not block |
| [DEV-20](DEV-20.md) | Review 2 on `338121a` | nit | tools/langfuse-test/src/lib/datasets/readDatasetFiles.test.ts:56 — Every indexed failure uses items[0], so a regression that always reports the first item would pass. Add a valid first item followed by a distinct second item without constraints and expect the full message "d.yaml: items[1].constr... | noted; did not block |

## Pull request

The Codex build and test, the final review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
