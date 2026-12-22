<!-- devloop-doc story=DEV-105 pr=31 tasks=2 -->
# DEV-105 · Run the Tauri player's cargo test in CI and correct comments that name old files

| Item | Value |
|---|---|
| Jira | DEV-105 |
| Pull request | [#31](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/31) |
| Branch | `story/DEV-105-cargo-test-in-ci` |
| Base commit | [`80e48e8`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/80e48e8eea8cc21b532220c76028ac27250c21fc) |
| Started | 2026-12-22 16:41:32 UTC |
| Work items | 2 |
| Team | conductor: Claude Fable 5.2 · developer: Claude Opus 5.6 medium · developer_hard: Claude Opus 5.6 xhigh · reviewer: GPT-6.3-Astra medium · reviewer_hard: GPT-6.3-Astra high · filter: Claude Sonnet 5.6 low · filter_hard: Claude Opus 5.6 medium |

## Why

Asked for by the owner on 2026-12-23. CI checks only the player's page. Its Rust code is compiled and tested only on the dev server, so a pull request that breaks it can still have a green test.

## Acceptance criteria

- The log of CI test on the pull request shows the 25 Rust tests passing with the version from .tool-versions.
- Report how long test takes with an empty cache, compared with before.

## Work items

| Key | Type | Summary | Done by | Last commit | Fix rounds | Review | Filter |
|---|---|---|---|---|---|---|---|
| [DEV-106](DEV-106.md) | Task | CI job test runs cargo check and cargo test for the Tauri player; README says so | AI, normal lane | [`0a31236`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/0a31236a40323c599fbb009b76d9359586963204) | 0 | PASS | PASS |
| [DEV-107](DEV-107.md) | Task | Correct the comments and the description that name old files or are out of date | AI, normal lane | [`b021816`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/b0218163aa41600b65a34df234f07c231a01e458) | 0 | PASS | PASS |

## Found in review

The reviews found nothing to report.

## Pull request

The build and test, the acceptance review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
