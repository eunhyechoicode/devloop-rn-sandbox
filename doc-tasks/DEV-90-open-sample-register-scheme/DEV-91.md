<!-- devloop-doc story=DEV-90 task=DEV-91 -->
# DEV-91 · Choose the .youstory file (variable or default) and answer with a clear error when it cannot be opened

Story: [DEV-90](README.md) · Jira: DEV-91

| Item | Value |
|---|---|
| Type | Task |
| Result | done, the reviews passed on `1fd810c` |
| Fix rounds | 0 |
| Commits | [`de2d701...1fd810c`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/de2d7015837b66c074cac4de3fa56e8024b8ad84...1fd810c86273d1ecb2ebac73e89b638db4ecbab5) |
| Lane | normal |
| Developer | Claude Opus 5.6 medium |
| Review | GPT-6.3-Astra medium |
| Filter | Claude Sonnet 5.6 low |

## What changed

<!-- what-changed:start -->
Added `tools/tauri-player/src-tauri/src/story_file.rs`. `StoryFile::open_chosen()` takes the path from
the variable `YOUSTORY_FILE`, or the generated sample when it is unset or empty, and opens it with
`open_youstory`. `answer(&request)` passes requests to `protocol::answer`; when the file could not be
opened, every request, whatever its method, gets a 500 with the file and the reason as text, so the page
can show it. The default path is built at compile time from the crate's folder, so it works only from
this checkout. For this, `failure` in `protocol.rs` became visible to the module, and the test helpers in
`format.rs` share their temporary file. The line that reads the real environment has no test.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review | Filter |
|---|---|---|---|
| 1 | [`1fd810c`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/1fd810c86273d1ecb2ebac73e89b638db4ecbab5) | PASS | PASS |

## Review reports

### Round 1 · Review: DEV-91 — PASS

The player selects YOUSTORY_FILE or the generated sample for missing and empty values. It opens the chosen path with open_youstory and delegates successful requests to protocol::answer. Open failures return 500 with the path, reason and shared error headers.

Commits: de2d701..1fd810c · Checks: player npm ci and Vite build passed before cargo check and cargo test. All 25 Rust tests passed. The root typecheck, 13 Jest tests and both Expo builds passed.

#### Findings
None. In a temporary copy, accepting an empty path failed the fallback test. Returning 404 failed both missing and malformed file tests. Registration remains deferred and the GUI stayed closed. The page, configuration and README are unchanged.

The diff and commit message contained no private document link or server details. Both lock files are tracked, generated output is ignored and the working tree stayed clean.

### Round 1 · Filter: DEV-91 — PASS

The review has no blockers and no nits; kept 0, dropped 0.

Commits: de2d701..1fd810c  ·  Review: PASS

#### Findings
None. The review shows the project checks passing on this commit. The diff and commit message show no breach of the owner notes: English only, no private document link, no server details and no build output. The registration, README, page and tauri.conf.json are unchanged.

#### Dropped
None.
