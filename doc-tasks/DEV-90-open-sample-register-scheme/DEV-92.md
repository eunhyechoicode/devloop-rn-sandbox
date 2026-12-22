<!-- devloop-doc story=DEV-90 task=DEV-92 -->
# DEV-92 · The app opens the file at start and registers the app-internal address; README

Story: [DEV-90](README.md) · Jira: DEV-92

| Item | Value |
|---|---|
| Type | Task |
| Result | done, the reviews passed on `a8795c0` |
| Fix rounds | 0 |
| Commits | [`1fd810c...a8795c0`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/1fd810c86273d1ecb2ebac73e89b638db4ecbab5...a8795c01451150f01e899c8a3900d9e324ce3259) |
| Lane | hard |
| Developer | Claude Opus 5.6 xhigh |
| Review | GPT-6.3-Astra high |
| Filter | Claude Opus 5.6 medium |

## What changed

<!-- what-changed:start -->
`run()` in `tools/tauri-player/src-tauri/src/lib.rs` opens the file once at start and registers the
custom URI scheme `youstory`. The registration is Tauri's synchronous one, so the handler that receives a
request also answers it (wry issue 1822). The README's player section and the `Cargo.toml` description
were updated. Limits: a changed file needs an app restart; the content security policy stays unset, and a
later one must allow `youstory:` in `connect-src` and `media-src`. `run()` has no test: a lost registration
shows only as "never used" warnings from `cargo check`. That the window opens, reaches the scheme and
plays the video is left to the manual check of DEV-80.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review | Filter |
|---|---|---|---|
| 1 | [`a8795c0`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/a8795c01451150f01e899c8a3900d9e324ce3259) | PASS | PASS |

## Review reports

### Round 1 · Review: DEV-92 — PASS

The app opens the chosen file once before registration. The synchronous handler retains the resulting file or error and answers requests directly.

Commits: 1fd810c..a8795c0 · Checks: player npm ci, typecheck and Vite build passed. Cargo check passed without warnings and all 25 Rust tests passed. All 10 sample tests, 13 Jest tests, root typecheck, iOS and Android builds and git diff --check passed.

#### Findings
- [nit] tools/tauri-player/package.json:6 — The description still calls the app empty even though its Rust side now opens and serves a story. Align it with Cargo.toml when next editing package metadata. This wording does not affect startup or the requested README and Cargo descriptions.

#### Verification
The single open_chosen call precedes the builder. The move closure captures its result and calls answer through register_uri_scheme_protocol for youstory. The locked Tauri implementation responds inline. No new port, plugin, page command, permission, UI change or warning suppression was added. The content security policy remains unset as agreed. The README covers startup, sample generation, file selection and restart, both addresses, 500 responses, future policy requirements and the limits of headless checks.

In a temporary copy, generated a sample and exercised StoryFile directly. Unset, empty, relative and absolute selections returned a complete manifest and the exact requested video bytes with 206. Missing and broken files returned 500 with a text reason on both routes. Changing the default path or error status in the copy failed the corresponding tests. Registration was checked by inspection and compilation. The app stayed closed and playback remains unverified.

The branch, changes and commit messages passed the owner checks. No PR was open at review time. Both lock files remain tracked and unchanged. No build output was tracked and the tree stayed clean.

### Round 1 · Filter: DEV-92 — PASS

Kept 0, dropped 0: the review reports no blocker, and its one nit stays a nit.

Commits: 1fd810c..a8795c0  ·  Review: PASS

#### Findings
- [nit] tools/tauri-player/package.json:6 — the description still calls the app empty. It is wording only: point 7 names the README section and the description in Cargo.toml, and both are updated. Align it when the file is next edited.

#### Dropped
None.

#### Verification
Read the change against the acceptance points and the owner's notes, and found no breach. The checks were not run again: the review report shows them passing on this commit, with no warnings from cargo check. That the window opens and plays a video remains unchecked, as planned.
