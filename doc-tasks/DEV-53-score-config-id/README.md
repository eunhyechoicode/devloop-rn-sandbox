<!-- devloop-doc story=DEV-53 pr=16 tasks=2 -->
# DEV-53 · score-run attaches the keeps_constraints score config ID

| Item | Value |
|---|---|
| Jira | DEV-53 |
| Pull request | [#16](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/16) |
| Branch | `story/DEV-53-score-config-id` |
| Base commit | [`cf37ffe`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/cf37ffe174ee095442fac3c8393d97b7d756e2b6) |
| Started | 2026-12-18 05:23:48 UTC |
| Sub-tasks | 2 |
| Team | Claude Fable 5.2 (conductor, final review) · Claude Opus 5.5 (developer) · Claude Sonnet 5.5 (review 1) · GPT-6.3-Astra (review 2, build and test) |

## Why

The keeps_constraints scores were written before a score config of that name existed, so they are not linked to it. Sending the config ID with each score links them, and a missing config should stop the run instead of writing unlinked scores.

## Acceptance criteria

- score-run looks up the keeps_constraints config by name and sends its config ID with each score
- If the config is missing, score-run ends with an error that tells the user to run sync-score-configs
- Tests use an injected fetcher and no network; lint, typecheck and tests pass
- The README says to run sync-score-configs before score-run
- No model calls and nothing written to Langfuse during the loop

## Sub-tasks

| Sub-task | Summary | Done by | Last commit | Fix rounds | Review 1 | Review 2 |
|---|---|---|---|---|---|---|
| [DEV-54](DEV-54.md) | Look up the keeps_constraints config by name and send its ID with each score | AI | [`7f72e53`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/7f72e5369ea4d77818b42d9e91ee4b80a0e9b9f3) | 0 | PASS | PASS |
| [DEV-55](DEV-55.md) | score-run uses the lookup in both modes, checks the config ID on read-back, and the README says to sync configs first | AI | [`45368ae`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/45368ae91a41e8a11554a497e7f213bae580adf9) | 0 | PASS | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-54](DEV-54.md) | Review 1 on `7f72e53` | nit | tools/langfuse-test/src/lib/scoreConfigs/findScoreConfigId.test.ts:15 — add two cases: one active BOOLEAN plus an active NUMERIC of the same name (expects the "2 active configs" error), and a name differing only in case (expects "not found"); both behave correctly today, they only pin it. | noted; did not block |
| [DEV-54](DEV-54.md) | Review 1 on `7f72e53` | nit | tools/langfuse-test/src/score-run.ts:28 — in a dry run the config is not looked up, so a dry run can say "nothing written" and look fine while --run would stop on a missing config; if the next task wants a warning, a dry-run lookup is a GET only. Not needed for this task. | noted; did not block |
| [DEV-54](DEV-54.md) | Review 1 on `7f72e53` | nit | tools/langfuse-test/src/score-run.ts:28 — `write ? (await ...).id : ""` uses an empty string as "no config"; fine as the value is never sent in a dry run, but `undefined` would say so more plainly. | noted; did not block |
| [DEV-54](DEV-54.md) | Review 2 on `7f72e53` | nit | tools/langfuse-test/src/lib/scoreConfigs/findScoreConfigId.ts:14 — The lookup and ScoreConfigRef accept any string for the name. The entry script correctly passes ScoreName.KeepsConstraints. Typing both names as ScoreName, as scoreId does, would catch typos at compile time. | noted; did not block |
| [DEV-55](DEV-55.md) | Review 1 on `45368ae` | nit | tools/langfuse-test/README.md:150 — "a re-run is also how scores written before the config existed get linked" and "the server can drop an invalid rewrite without an error" are claims that need a write to prove; they were not checked here (read-only). Someone should confirm with a mock-session --... | noted; did not block |
| [DEV-55](DEV-55.md) | Review 1 on `45368ae` | nit | tools/langfuse-test/src/lib/scores/scoreProblem.ts:5 — it filters the whole found list once per expected generation (n times m); with the 1000 generations a page can hold that is about a million comparisons, fine, but grouping found scores by observation ID once in verifyScores would keep it to o... | noted; did not block |
| [DEV-55](DEV-55.md) | Review 1 on `45368ae` | nit | tools/langfuse-test/README.md:114 — the README block for sync-score-configs now sits inside the score-run section; fine for the order of use, but it repeats the "would create / created" list that also describes the command's output; consider keeping that list in one place. | noted; did not block |
| [DEV-55](DEV-55.md) | Review 2 on `45368ae` | nit | tools/langfuse-test/src/score-run.ts:29 — The dry-run header says “scores linked to config” even when all 12 stored scores are unlinked. Use “target config keeps_constraints” in the header and reserve the linked claim for the verified success line. | noted; did not block |
| [DEV-55](DEV-55.md) | Review 2 on `45368ae` | nit | tools/langfuse-test/src/lib/scores/verifyScores.ts:18 — A failed last poll still sleeps 1.5 seconds before reporting problems. Sleep only when another attempt remains. | noted; did not block |

## Pull request

The Codex build and test, the final review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
