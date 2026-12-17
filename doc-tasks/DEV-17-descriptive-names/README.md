<!-- devloop-doc story=DEV-17 pr=7 tasks=3 -->
# DEV-17 · R3: Add oxlint and replace single-letter names with descriptive names

| Item | Value |
|---|---|
| Jira | DEV-17 |
| Pull request | [#7](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/7) |
| Branch | `story/DEV-17-descriptive-names` |
| Base commit | [`22e5c18`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/22e5c18d5b298e2b4822d7d9dc10378042a9edbd) |
| Started | 2026-12-17 16:51:22 UTC |
| Sub-tasks | 3 |
| Team | Claude Fable 5.2 (conductor, final review) · Claude Opus 5.5 (developer) · Claude Sonnet 5.5 (review 1) · GPT-6.3-Astra (review 2, build and test) |

## Why

No single-letter names: write what the value is. Exceptions are an index counter in a counting loop and generic type parameters such as T.

## Acceptance criteria

- oxlint runs in CI with id-length on and passes.
- R1 tests pass unchanged.

## Sub-tasks

| Sub-task | Summary | Done by | Last commit | Fix rounds | Review 1 | Review 2 |
|---|---|---|---|---|---|---|
| [DEV-25](DEV-25.md) | T1 Descriptive names in production code and shell scripts | AI | [`e19c819`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/e19c8195fa36b79e5162f5fa905c5092b05497d0) | 1 | PASS | PASS |
| [DEV-26](DEV-26.md) | T2 Descriptive names in test files | AI | [`605476a`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/605476a725267e470d7e65781da302287e672560) | 0 | PASS | PASS |
| [DEV-27](DEV-27.md) | T3 Add oxlint with id-length and run it in CI | AI | [`964e72c`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/964e72cd62d5dc888532eea7439fe2d9fffc95e4) | 0 | PASS | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-25](DEV-25.md) | Review 1 on `e83f282` | blocker | infra/langfuse/up.sh:95 — `local s` in `secret()` is still a one-letter name, against the goal "no one-letter names in production code" (it is neither of the two exceptions). The acceptance line names only `local h` for the scripts, so the conductor or owner may waive it | fixed; both reviews passed on `e19c819` |
| [DEV-27](DEV-27.md) | Review 1 on `964e72c` | nit | tools/langfuse-test/README.md:36 — the command list shows `npm test` but not the new script | noted; did not block |

## Pull request

The Codex build and test, the final review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
