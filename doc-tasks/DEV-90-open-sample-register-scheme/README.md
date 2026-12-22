<!-- devloop-doc story=DEV-90 pr=26 tasks=2 -->
# DEV-90 · Tauri player test 3b/4: open the sample file at start and register the app-internal address

| Item | Value |
|---|---|
| Jira | DEV-90 |
| Pull request | [#26](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/26) |
| Branch | `story/DEV-90-open-sample-register-scheme` |
| Base commit | [`de2d701`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/de2d7015837b66c074cac4de3fa56e8024b8ad84) |
| Started | 2026-12-22 14:53:06 UTC |
| Work items | 2 |
| Team | conductor: Claude Fable 5.2 · developer: Claude Opus 5.6 medium · developer_hard: Claude Opus 5.6 xhigh · reviewer: GPT-6.3-Astra medium · reviewer_hard: GPT-6.3-Astra high · filter: Claude Sonnet 5.6 low · filter_hard: Claude Opus 5.6 medium |

## Why

Split out of DEV-79 (its task DEV-89) by the owner on 2026-12-22. The app opens the sample file at start and answers the app-internal address from it, with format.rs and protocol.rs. Needs DEV-79 merged; DEV-80 needs this Story. Not checked by this Story: that the window opens and the macOS web view plays the video (DEV-80's manual check).

## Acceptance criteria

- cargo test on the dev server covers: path from the variable, default path, and a file that cannot be opened.
- CI test passes.

## Work items

| Key | Type | Summary | Done by | Last commit | Fix rounds | Review | Filter |
|---|---|---|---|---|---|---|---|
| [DEV-91](DEV-91.md) | Task | Choose the .youstory file (variable or default) and answer with a clear error when it cannot be opened | AI, normal lane | [`1fd810c`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/1fd810c86273d1ecb2ebac73e89b638db4ecbab5) | 0 | PASS | PASS |
| [DEV-92](DEV-92.md) | Task | The app opens the file at start and registers the app-internal address; README | AI, hard lane | [`a8795c0`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/a8795c01451150f01e899c8a3900d9e324ce3259) | 0 | PASS | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-92](DEV-92.md) | Review on `a8795c0` | nit | tools/tauri-player/package.json:6 — The description still calls the app empty even though its Rust side now opens and serves a story. Align it with Cargo.toml when next editing package metadata. This wording does not affect startup or the requested README and Cargo descriptions. | noted; did not block |

## Pull request

The build and test, the acceptance review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
