<!-- devloop-doc story=DEV-79 pr=25 tasks=2 -->
# DEV-79 · Tauri player test 3/4: read the .youstory file and serve video ranges

| Item | Value |
|---|---|
| Jira | DEV-79 |
| Pull request | [#25](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/25) |
| Branch | `story/DEV-79-read-youstory-serve-ranges` |
| Base commit | [`93db59f`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/93db59fabbd9d7b0f5a813a7cb203fc56b0c9a21) |
| Started | 2026-12-22 13:00:16 UTC |
| Work items | 2 |
| Team | conductor: Claude Fable 5.2 · developer: Claude Opus 5.6 medium · developer_hard: Claude Opus 5.6 xhigh · reviewer: GPT-6.3-Astra medium · reviewer_hard: GPT-6.3-Astra high · filter: Claude Sonnet 5.6 low · filter_hard: Claude Opus 5.6 medium |

## Why

Part 3 of 4. The core of the test: play pieces straight from the file, without unpacking it. Needs parts 1 and 2. Scope change decided by the owner on 2026-12-22: opening the sample at app start and registering the URI scheme (task DEV-89) moved to DEV-90, to keep this pull request under the limit. This Story ends with the two modules and their tests. Not checked by this Story: that the app uses the two modules (DEV-90), and that the macOS web view plays the video (DEV-80).

## Acceptance criteria

- cargo test on the dev server covers the normal case and every error above (a wrong first line, an unknown major version, a broken index line, an entry that points outside the file), using a tiny file built in the test.
- A test shows that a range from the middle of a piece returns exactly those bytes and the right headers.

## Work items

| Key | Type | Summary | Done by | Last commit | Fix rounds | Review | Filter |
|---|---|---|---|---|---|---|---|
| [DEV-87](DEV-87.md) | Task | format.rs: open a .youstory file and build the table from piece hash to offset and size | AI, hard lane | [`7723709`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/7723709d952bcccc1cafa984e18ed58175bb41d7) | 1 | PASS | PASS |
| [DEV-88](DEV-88.md) | Task | protocol.rs: answer /m/current and /b/<sha256> with HTTP Range from the open file | AI, hard lane | [`0d45d67`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/0d45d6757b2b2c1afbc2b7634ad6f06743c72396) | 0 | FAIL | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-87](DEV-87.md) | Filter on `ec1e0b7` | blocker | tools/tauri-player/src-tauri/src/format.rs:267-273 (`parse_json`) — A manifest that is not valid JSON is accepted, although acceptance point 3 names this case as an error. Reproduced: with the first byte of "Sample story" in the manifest set to 0xff, `open_youstory` returns Ok, and parsing the re... | fixed; the reviews passed on `7723709` |
| [DEV-88](DEV-88.md) | Review on `0d45d67` | blocker | tools/tauri-player/src-tauri/src/protocol.rs:44 — For a known video, build one GET with `.header(header::RANGE, "bytes=0-1").header(header::RANGE, "bytes=4-5")`. The request holds both fields. The handler uses get(), so it returns 206 and the first two bytes. The equivalent comma-separated reques... | not kept by the filter; its report says why |

## Pull request

The build and test, the acceptance review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
