<!-- devloop-doc story=DEV-18 pr=8 tasks=4 -->
# DEV-18 · R4: Replace hardcoded values with constants and enums

| Item | Value |
|---|---|
| Jira | DEV-18 |
| Pull request | [#8](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/8) |
| Branch | `story/DEV-18-constants-enums` |
| Base commit | [`8eee483`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/8eee48318ba9bd54ef62be61edf988b7b930f761) |
| Started | 2026-12-17 17:09:41 UTC |
| Sub-tasks | 4 |
| Team | Claude Fable 5.2 (conductor, final review) · Claude Opus 5.5 (developer) · Claude Sonnet 5.5 (review 1) · GPT-6.3-Astra (review 2, build and test) |

## Why

No hard-coded values: use named constants and enums, so each value is defined in one place.

## Acceptance criteria

- No raw HTTP status numbers or mode strings outside their definitions.
- no-magic-numbers is on in CI and passes.
- R1 tests pass unchanged.

## Sub-tasks

| Sub-task | Summary | Done by | Last commit | Fix rounds | Review 1 | Review 2 |
|---|---|---|---|---|---|---|
| [DEV-28](DEV-28.md) | T1 HttpStatus enum in its own file; isNotFound uses HttpStatus.NotFound | AI | [`c165c7a`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/c165c7aad3f3c6b69f071609b148d751d94c627c) | 0 | PASS | PASS |
| [DEV-29](DEV-29.md) | T2 CompareMode enum, one per-mode settings table, CLI flags defined once | AI | [`013ba56`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/013ba56135344b4f01126550654ae89699637867) | 0 | PASS | PASS |
| [DEV-30](DEV-30.md) | T3 Langfuse strings and environment variable names defined once | AI | [`5c6d727`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/5c6d72735313107ccc95b364f233cc61d07d4c80) | 0 | PASS | PASS |
| [DEV-31](DEV-31.md) | T4 Named numeric constants; no-magic-numbers on in CI | AI | [`9a67c0b`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/9a67c0b22ec474282c40102495dbe426cf490a59) | 0 | PASS | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-30](DEV-30.md) | Review 1 on `5c6d727` | nit | tools/langfuse-test/src/sampleShot.ts:1 — the comment says the shot is what gemini-text and gemini-video run on, but smoke.ts now uses SHOT_ID too | noted; did not block |
| [DEV-31](DEV-31.md) | Review 1 on `9a67c0b` | nit | tools/langfuse-test/src/lib/compare/estimateCost.ts:4 — the doc comment of inputTokens now sits above CHARACTERS_PER_TOKEN, so inputTokens has none | noted; did not block |
| [DEV-31](DEV-31.md) | Review 2 on `9a67c0b` | nit | tools/langfuse-test/src/lib/output/mediaField.ts:12 — The result is correct, but multiplying by BYTES_PER_KIBIBYTE twice labels the MiB-to-KiB factor with the wrong unit. Use a local BYTES_PER_MEBIBYTE = 1_048_576 and multiply DEFAULT_MAX_MEBIBYTES by it once. | noted; did not block |

## Pull request

The Codex build and test, the final review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
