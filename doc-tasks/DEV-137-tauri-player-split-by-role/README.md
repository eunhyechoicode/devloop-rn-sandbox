<!-- devloop-doc story=DEV-137 pr=43 tasks=2 -->
# DEV-137 · Tauri player: split make-sample.mjs and protocol/tests.rs by role, and correct the text for a manifest over 1 MiB

| Item | Value |
|---|---|
| Jira | DEV-137 |
| Pull request | [#43](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/43) |
| Branch | `story/DEV-137-tauri-player-split-by-role` |
| Base commit | [`cfa977e`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/cfa977e9f1301c036436e9661e7813a99f95a245) |
| Started | 2026-12-23 08:52:03 UTC |
| Work items | 2 |
| Team | conductor: Claude Fable 5.2 · developer: Claude Opus 5.6 medium · developer_hard: Claude Opus 5.6 xhigh · reviewer: GPT-6.3-Astra medium · reviewer_hard: GPT-6.3-Astra high · filter: Claude Sonnet 5.6 low · filter_hard: Claude Opus 5.6 medium |

## Why

The owner chose to have all nine findings of the refactoring check on main done, in three Stories. This is the first: two files of the Tauri player hold two roles each, and one error text gives advice that cannot work.

## Acceptance criteria

- scripts/make-sample.mjs: what writes the .youstory format goes to scripts/youstory.mjs; make-sample.mjs keeps the sample story and the clips; a name that no other file uses is not exported
- protocol/tests.rs: the tests of the log, with their helpers, go to protocol/tests/log.rs; the full test name that assert_log starts follows; a wrong name would run no test and must not pass unseen
- Comments that name the old places follow: src-tauri/src/format/mod.rs and src/loadStory.ts
- In a commit of its own: a manifest over 1 MiB keeps status 400 and gets a text that no longer asks for a Range; the text for pieces stays; the test checks both texts
- No other answer, the page's behaviour, the format or the sample's content changes; no new dependency
- A comparison with the base shows that the moved code is the same apart from imports, exports and the test name
- The number of Rust, page and sample tests is not smaller than on the base, and the tests of the log really run in their second process
- The sample that is written has the same bytes for the same clips
- All present checks pass; cargo check gives no warning; CI test passes

## Work items

| Key | Type | Summary | Done by | Last commit | Fix rounds | Review | Filter |
|---|---|---|---|---|---|---|---|
| [DEV-140](DEV-140.md) | Task | Tauri player: move the .youstory writer to scripts/youstory.mjs and the log tests to protocol/tests/log.rs | AI, normal lane | [`38b5c5d`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/38b5c5d8edc09d652679fa366e84cd46ff4232f0) | 0 | PASS | PASS |
| [DEV-141](DEV-141.md) | Task | Tauri player: a manifest over 1 MiB gets a text of its own that asks for no Range | AI, normal lane | [`0c88cb8`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/0c88cb89cb9659c716b3760ef264c6da27929d6d) | 0 | PASS | PASS |

## Found in review

The reviews found nothing to report.

## Pull request

The build and test, the acceptance review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
