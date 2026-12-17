<!-- devloop-doc story=DEV-19 pr=10 tasks=4 -->
# DEV-19 · R5: Split long functions into short helpers

| Item | Value |
|---|---|
| Jira | DEV-19 |
| Pull request | [#10](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/10) |
| Branch | `story/DEV-19-short-functions` |
| Base commit | [`921e8ce`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/921e8ceede69b690a556228d690c5552200ee548) |
| Started | 2026-12-17 18:07:42 UTC |
| Sub-tasks | 4 |
| Team | Claude Fable 5.2 (conductor, final review) · Claude Opus 5.5 (developer) · Claude Sonnet 5.5 (review 1) · GPT-6.3-Astra (review 2, build and test) |

## Why

Long functions are hard to read and to change: split them into short named helpers before the code grows.

## Acceptance criteria

- max-lines-per-function is on in CI and passes
- R1 tests pass unchanged

## Sub-tasks

| Sub-task | Summary | Done by | Last commit | Fix rounds | Review 1 | Review 2 |
|---|---|---|---|---|---|---|
| [DEV-33](DEV-33.md) | T1 Split readPriceTable and readDatasetFiles into short helpers; remove the non-null assertions | AI | [`aaba3bb`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/aaba3bbe85bbeb4bbe9d7bdaba9efc5d6167d13a) | 0 | PASS | PASS |
| [DEV-34](DEV-34.md) | T2 compare-models.ts reads as a list of named steps | AI | [`3f480af`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/3f480af41ca3b7968ea3da3950d76480f95e2a1e) | 0 | PASS | PASS |
| [DEV-35](DEV-35.md) | T3 Split the remaining long functions (sync-datasets, gemini-video, runStep); a runStep unit test if it is cheap | AI | [`c833275`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/c8332754381bfbc0149d85574c1648db41fc8609) | 1 | PASS | PASS |
| [DEV-36](DEV-36.md) | T4 max-lines-per-function (25) on in CI; test files next to their modules | AI | [`3bbcf90`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/3bbcf903b41f4e390abec498c60a57e5adea4588) | 0 | PASS | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-33](DEV-33.md) | Review 1 on `aaba3bb` | nit | tools/langfuse-test/src/lib/json/isRecord.ts:1 — the guard is also true for arrays, which the comment ("an object") does not say and the name "record" suggests otherwise; the readers rely on it to behave like the old optional access | noted; did not block |
| [DEV-34](DEV-34.md) | Review 1 on `3f480af` | nit | tools/langfuse-test/src/compare-models.ts:68 — `type ModelEntry = ReturnType<typeof readPriceTable>[number]` re-derives a type that readPriceTable.ts already exports | noted; did not block |
| [DEV-34](DEV-34.md) | Review 2 on `3f480af` | nit | tools/langfuse-test/src/compare-models.ts:92-94 — The guard and invocation now read settings.loadModel twice and call it as a method. A regular-function probe confirmed the receiver changes from undefined to settings. The current loaders are arrow functions on plain objects, so this has no observ... | noted; did not block |
| [DEV-35](DEV-35.md) | Review 2 on `00291a3` | blocker | tools/langfuse-test/src/sync-datasets.ts:32-33 — Both changes.push(...batch) calls turn the full batch into positional arguments. With 150,000 removed items returned in pages of 100, the head performed all 150,000 simulated archives then threw RangeError "Maximum call stack size exceeded" before... | fixed; both reviews passed on `c833275` |
| [DEV-35](DEV-35.md) | Review 2 on `00291a3` | blocker | tools/langfuse-test/src/lib/observe/generation.ts:35 — Argument evaluation reads attrs.metadata before await call(). The base reads it after success and skips that read on failure. With initial metadata {value: "initial"} and a callback assigning attrs.metadata = {value: "replaced"} before return... | fixed; both reviews passed on `c833275` |
| [DEV-36](DEV-36.md) | Review 2 on `3bbcf90` | nit | tools/langfuse-test/README.md:37-38 — “functions of at most 25 lines” omits counting exceptions. Both a 26-line immediately invoked function expression and its arrow equivalent passed under the requested options. No such function exists in src. Document “max-lines-per-function limits production f... | noted; did not block |

## Pull request

The Codex build and test, the final review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
