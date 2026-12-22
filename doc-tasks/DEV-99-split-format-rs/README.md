<!-- devloop-doc story=DEV-99 pr=29 tasks=1 -->
# DEV-99 · Tauri player refactoring 1/2: split format.rs into one file per role

| Item | Value |
|---|---|
| Jira | DEV-99 |
| Pull request | [#29](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/29) |
| Branch | `story/DEV-99-split-format-rs` |
| Base commit | [`d249d0b`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/d249d0b0784f0bec5fba7801a1b6cfa878dc0ed4) |
| Started | 2026-12-22 16:04:26 UTC |
| Work items | 1 |
| Team | conductor: Claude Fable 5.2 · developer: Claude Opus 5.6 medium · developer_hard: Claude Opus 5.6 xhigh · reviewer: GPT-6.3-Astra medium · reviewer_hard: GPT-6.3-Astra high · filter: Claude Sonnet 5.6 low · filter_hard: Claude Opus 5.6 medium |

## Why

Asked for by the owner on 2026-12-23. tools/tauri-player/src-tauri/src/format.rs has 625 lines: types, errors, header, index, manifest and about 300 lines of tests in one file. Split it by role. Code moves only; the behaviour stays the same. The layout follows axum's: a folder per role with mod.rs as its entry, long tests in a file of their own, shared test code in test_helpers.

## Acceptance criteria

- cargo check gives no warning and cargo test passes on the dev server, with the same number of tests as before.
- CI test passes.
- The pull request stays under the changed-line limit. If it would not, stop and ask for a split before writing more.

## Work items

| Key | Type | Summary | Done by | Last commit | Fix rounds | Review | Filter |
|---|---|---|---|---|---|---|---|
| [DEV-103](DEV-103.md) | Task | Split format.rs into one file per role, with shared test helpers and is_digits in their own files | AI, normal lane | [`3d45e6b`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/3d45e6b39e008fc5a8b76492c48acf25ecd1cfa3) | 0 | PASS | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-103](DEV-103.md) | Review on `3d45e6b` | nit | tools/tauri-player/src-tauri/src/format/mod.rs:2 — The unchanged sample script path is now one level short. Preserve the comment for this move and correct it to ../../../scripts/make-sample.mjs in a follow-up. | noted; did not block |

## Pull request

The build and test, the acceptance review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
