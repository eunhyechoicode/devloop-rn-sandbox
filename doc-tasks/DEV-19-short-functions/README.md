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
| pull request | Codex build and test on `a7fce12` | nit | PR body and DEV-35.md:18 — “Every script still starts tracing through runScript” conflates setup with shutdown. All six scripts use runScript for shutdown. Smoke and compare-models import otel.ts directly before runScript. The Gemini and sync scripts first reach otel.ts via the runScript import.... | noted; did not block |
| pull request | Codex build and test on `a7fce12` | nit | PR body and DEV-35.md:18 — The consequence for new callers is conditional. A script can explicitly import otel.ts or otherwise initialize a provider without runScript or trace. Say “Importing generation.ts alone no longer starts tracing. Without a configured tracer provider, generation and runSte... | noted; did not block |
| pull request | Codex build and test on `a7fce12` | nit | DEV-33.md:18 — “Each raw value is narrowed once with the type guard” is broader than the implementation. isRecord guards the document, item and constraints objects. Array.isArray and scalar checks validate the list and fields. Name the guarded objects. | noted; did not block |
| pull request | Codex build and test on `a7fce12` | nit | DEV-34.md:18 — Qualify “same output” with the comparison's exclusions for IDs, timings, SDK timestamps and stack frames, as the embedded review and PR already do. | noted; did not block |
| pull request | Codex build and test on `a7fce12` | nit | DEV-36.md:18 — The README describes the three rules in plain language and names the test exemptions. It does not list the rule identifiers or explain the IIFE gap. Use “summarizes the rules and test exemptions” for precision. | noted; did not block |
| pull request | Final review on `a7fce12` | must | Pull request body and `doc-tasks/DEV-19-short-functions/DEV-35.md:18`: "every script still starts tracing through `runScript`" is not what happens. Every current script loads the tracing setup before its first operation: `smoke.ts` and `compare-models.ts` import it directly, the Gemini and sync s... | sent back for a fix |
| pull request | Final review on `a7fce12` | must | Same two places: the consequence is conditional. Say that importing `generation.ts` alone no longer starts tracing, and that without a configured tracer provider `generation()` and `runStep()` record no spans. | sent back for a fix |
| pull request | Final review on `a7fce12` | should | `DEV-33.md:18`: "each raw value is narrowed once with the type guard" is broader than the code. `isRecord` guards the document, the item and the constraints objects; the list and the fields are checked with `Array.isArray` and scalar checks. | sent back for a fix |
| pull request | Final review on `a7fce12` | should | `DEV-34.md:18`: "the same output" needs its exclusions: IDs, timings, SDK timestamps and stack frames. | sent back for a fix |
| pull request | Final review on `a7fce12` | should | `DEV-36.md:18`: the README line summarizes the rules and the test exemptions; it does not name the rule IDs or the immediately-invoked-function gap. | sent back for a fix |

## Pull request

| Step | Commit | Result |
|---|---|---|
| Codex build and test | [`a7fce12`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/a7fce12e4b7d18581b73b2e56d44e193cbfbccc2) | PASS |
| Final review | [`a7fce12`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/a7fce12e4b7d18581b73b2e56d44e193cbfbccc2) | FAIL |

Anything after these results, and the merge, is on the pull request and in Jira.
