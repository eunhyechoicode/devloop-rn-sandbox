<!-- devloop-doc story=DEV-135 pr=42 tasks=1 -->
# DEV-135 · Remove functions that a library or a caller already covers

| Item | Value |
|---|---|
| Jira | DEV-135 |
| Pull request | [#42](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/42) |
| Branch | `remove-unneeded-functions` |
| Base commit | [`ba3d3df`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/ba3d3df66dc992d2a5c9c4ca3078dda58102d3b1) |
| Started | 2026-12-23 07:19:41 UTC |
| Work items | 1 |
| Team | conductor: Claude Fable 5.2 · developer: Claude Opus 5.6 medium · developer_hard: Claude Opus 5.6 xhigh · reviewer: GPT-6.3-Astra medium · reviewer_hard: GPT-6.3-Astra high · filter: Claude Sonnet 5.6 low · filter_hard: Claude Opus 5.6 medium |

## Why

The owner asked that this change, first made outside the devloop as pull request 42, is the devloop's work and goes through the normal checks and the automatic merge. It removes hand-written code whose work a library or a caller already does.

## Acceptance criteria

- Tauri player: FormatError gets its texts and its conversion from io::Error from thiserror, in place of code written by hand
- Tauri player: tower-http sets the origin header, in place of middleware/allow_origin.rs
- Tauri player: the sent bytes go to the log middleware as an extension (SentBytes), in place of reading them back from Content-Range
- langfuse-test: generation() is removed; smoke.ts and the test use runStep and stepValue; readEnvFile stays
- Accepted as they are: source() of the Io error now returns the inner error (same text, nothing reads source()); SentBytes is also stored in release builds, where no log reads it
- No other changes; no required check is skipped or set by hand
- Every answer to the page is the same as on main, with the origin header exactly once, and the log lines and all FormatError texts are the same
- smoke.ts behaves the same with the mock
- All present tests pass, with no weaker check; cargo check gives no warning
- All required checks pass and the gate merges the pull request

## Work items

| Key | Type | Summary | Done by | Last commit | Fix rounds | Review | Filter |
|---|---|---|---|---|---|---|---|
| [DEV-136](DEV-136.md) | Task | Take in the change of pull request 42: thiserror, tower-http and SentBytes in the Tauri player, and smoke.ts without generation() | AI, hard lane | [`1db081a`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/1db081a2d673c951b43a6e0984f48f83dc1db894) | 0 | PASS | PASS |

## Found in review

The reviews found nothing to report.

## Pull request

The build and test, the acceptance review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
