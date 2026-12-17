<!-- devloop-doc story=DEV-32 pr=9 tasks=2 -->
# DEV-32 · R4.5: runStep returns what happened, so callers stop recomputing it; remove middleware

| Item | Value |
|---|---|
| Jira | DEV-32 |
| Pull request | [#9](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/9) |
| Branch | `story/DEV-32-run-step-outcome` |
| Base commit | [`d129f81`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/d129f81756e2f74336da48cd2370a8400faabf6a) |
| Started | 2026-12-17 17:42:37 UTC |
| Sub-tasks | 2 |
| Team | Claude Fable 5.2 (conductor, final review) · Claude Opus 5.5 (developer) · Claude Sonnet 5.5 (review 1) · GPT-6.3-Astra (review 2, build and test) |

## Why

Generation() returns only the value and throws, so compare-models.ts recomputes time, usage, error text and cost; middleware.ts has one hook and one caller.

## Acceptance criteria

- No recomputation of time, usage, error text or cost in compare-models.ts
- middleware.ts and consoleLogger.ts are gone
- R1 tests and lint pass; no paid model call

## Sub-tasks

| Sub-task | Summary | Done by | Last commit | Fix rounds | Review 1 | Review 2 |
|---|---|---|---|---|---|---|
| [DEV-32-T1](DEV-32-T1.md) | T1 runStep returns a StepOutcome and prints the log line; generation wraps it; middleware removed | AI | [`fbba11f`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/fbba11f50e28c8254e6be4d0a04adf6863587f37) | 0 | PASS | PASS |
| [DEV-32-T2](DEV-32-T2.md) | T2 compare-models builds its summary row from the outcome with callRow | AI | [`78e7a3f`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/78e7a3fa62322c452a4910cd8e96fa0a3900a4d4) | 0 | PASS | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-32-T1](DEV-32-T1.md) | Review 1 on `fbba11f` | nit | tools/langfuse-test/src/lib/observe/generation.ts:47 — for a call that throws a falsy value (undefined, null, "", 0) the line is now `✗` on stderr; the old `notify` tested `event.error` and printed `✓` on stdout. The new behavior is the correct one and no current caller throws such a value | noted; did not block |
| [DEV-32-T1](DEV-32-T1.md) | Review 2 on `fbba11f` | nit | tools/langfuse-test/src/lib/observe/generation.ts:18 — “Only a broken price table throws” overstates the guarantee. Injected observation start, failure-update and end errors also propagated. Say “A broken price table throws before the observation starts or the call runs.” No runtime change needed. | noted; did not block |
| [DEV-32-T2](DEV-32-T2.md) | Review 2 on `78e7a3f` | nit | tools/langfuse-test/src/compare-models.ts:133 — A rejection from runStep itself bypasses both the row and failedCalls. Reproduced with a failed second price read, observation start, error update and end. The SDK skips the item, so runEachModel reports a missing result and still fails the model. T... | noted; did not block |

## Pull request

The Codex build and test, the final review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
