<!-- devloop-doc story=DEV-131 pr=41 tasks=3 -->
# DEV-131 · Tauri player: a short request log by default, the full one on request, and v1/stories.rs split by role

| Item | Value |
|---|---|
| Jira | DEV-131 |
| Pull request | [#41](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/41) |
| Branch | `story/DEV-131-short-log` |
| Base commit | [`ca3bb20`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/ca3bb20b43f131c980dd3cf2eeaddb0019d6c7e0) |
| Started | 2026-12-23 05:37:07 UTC |
| Work items | 3 |
| Team | conductor: Claude Fable 5.2 · developer: Claude Opus 5.6 medium · developer_hard: Claude Opus 5.6 xhigh · reviewer: GPT-6.3-Astra medium · reviewer_hard: GPT-6.3-Astra high · filter: Claude Sonnet 5.6 low · filter_hard: Claude Opus 5.6 medium |

## Why

MacOS's media player reads a clip in hundreds of small parts, so one clip writes about 430 log lines that look the same and bury the other requests. In the same Story v1/stories.rs is split by role. Added while the Story ran: writing the log must never hold up a request, and this is to come from a common logging library and its settings, not from code of our own.

## Acceptance criteria

- protocol/v1/stories.rs becomes a folder v1/stories/ with one file per role: the list and the opening; the manifest; the pieces (with send_piece and the value for the log); the file that an address names (ListedFile, with the escaping); mod.rs only joins them and has the routes. Code moves only: behaviour and the OpenAPI document stay the same; a constant or short helper with one user stays with its user; one-letter names become words
- The log goes through tracing: dependencies tracing, tracing-subscriber (with env-filter) and tracing-appender, without features that are not used; the log middleware makes one event for each request and nothing else: no counting, no state, no writing
- Level TRACE: a 206 whose part does not start at byte 0. Level DEBUG: every other answer, so also every failure and the first part of a clip. A 206 also says which bytes were sent, from the answer's Content-Range ('... 206 media/video/s001.mp4 bytes 0-7')
- The set-up is in a small file of its own that run() in lib.rs calls: written to stderr through tracing_appender::non_blocking with its defaults (it drops lines when its queue is full and never waits; lossy(false) is not set); the WorkerGuard is kept as long as the app runs
- The level is chosen by RUST_LOG; without it, DEBUG for this app's own events; RUST_LOG=trace shows every part; lines of other crates must not bury ours, and the README says which value shows only ours if trace alone brings in others; no time and no module path in a line
- README: the two levels, RUST_LOG, one sentence on why a clip is asked for in so many parts, and one on the log being written by a thread of the library
- The receiving thread still makes the answer; release builds set up no subscriber, write nothing and start no log thread; the middleware still knows no addresses; a piece's name stays escaped, so that a line break in it cannot start a new line
- No queue, writer thread, counter or Mutex of our own for the log; no address, status, header or body that the page gets changes, nor the page or format/; no present test changes what it checks, except the expected lines of the log test
- No file in v1/stories/ has two of the roles, and a comparison with the base shows the moved code is the same apart from imports, visibility and the renamed variables
- Tests check, at DEBUG: a first part is written, later parts are not, and a 416 and a 404 are; at TRACE: every part is written with its bytes, in order
- A test shows that requests are answered while the output accepts no line; it uses the same set-up as the app with another output, and does not depend on how fast the machine is
- All other present checks pass unchanged; cargo check gives no warning; CI test passes

## Work items

| Key | Type | Summary | Done by | Last commit | Fix rounds | Review | Filter |
|---|---|---|---|---|---|---|---|
| [DEV-132](DEV-132.md) | Task | Split protocol/v1/stories.rs into a folder v1/stories/ with one file per role, code moves only | AI, normal lane | [`ac6e660`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/ac6e6609b8a345d3535a89b8cc9c68a40fff1413) | 0 | PASS | PASS |
| [DEV-133](DEV-133.md) | Task | The short request log with counted parts, the full log with YOUSTORY_LOG=all, their tests and the README | AI, hard lane | [`4c64202`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/4c6420281842356fd7577e5925b3f68889112504) | 0 | PASS | PASS |
| [DEV-134](DEV-134.md) | Task | After the merge: start the player once on a Mac and look at the short log while the sample plays | person, after merge | — | — | — | — |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-132](DEV-132.md) | Review on `ac6e660` | nit | tools/tauri-player/src/loadStory.ts:2 — Update the stale stories.rs reference to stories/ when page edits are in scope. | noted; did not block |
| [DEV-133](DEV-133.md) | Review on `4460da3` | nit | `tools/tauri-player/src-tauri/src/protocol/middleware/request_log.rs:60-71` — Full mode clones the piece ID, address and name into a new run on every 206, although the count always stays zero. Pass `(is_part && !log.is_full).then_some(piece)` at line 110 and remove the redundant mode check at lin... | noted; did not block |
| [DEV-133](DEV-133.md) | Review on `4c64202` | nit | `tools/tauri-player/src-tauri/src/protocol/tests.rs:703-705` — If a future change writes synchronously on the requesting thread, the test will wait at the gate that only this thread can open. Record the calling thread ID when constructing `GatedOutput` and assert that the writer has a different I... | noted; did not block |

## Pull request

The build and test, the acceptance review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
