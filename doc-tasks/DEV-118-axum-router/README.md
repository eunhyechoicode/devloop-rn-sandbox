<!-- devloop-doc story=DEV-118 pr=36 tasks=2 -->
# DEV-118 · Tauri player: answer the app-internal address with an axum router, without a port

| Item | Value |
|---|---|
| Jira | DEV-118 |
| Pull request | [#36](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/36) |
| Branch | `story/DEV-118-axum-router` |
| Base commit | [`1c99b41`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/1c99b4145bc878e48e997e20bcc81c648dec21bb) |
| Started | 2026-12-23 03:21:08 UTC |
| Work items | 2 |
| Team | conductor: Claude Fable 5.2 · developer: Claude Opus 5.6 medium · developer_hard: Claude Opus 5.6 xhigh · reviewer: GPT-6.3-Astra medium · reviewer_hard: GPT-6.3-Astra high · filter: Claude Sonnet 5.6 low · filter_hard: Claude Opus 5.6 medium |

## Why

The plan for the real product is that the desktop app answers its page with an axum router inside the app, the same framework as the API server, and opens no port. This Story tries that in the test player. What the page gets stays the same.

## Acceptance criteria

- axum 0.8 with default-features = false, and only what is needed to call a router directly (tower with util, http-body-util); they do not bring in axum's server part
- protocol/mod.rs holds a Router with the routes /m/current and /b/{sha256}, the opened story as its state, and fallbacks for an unknown address and for another method; it replaces the choice by if in answer
- protocol/handlers.rs: the two functions are axum handlers that take what they need through extractors (State, Path, headers)
- The scheme handler in lib.rs hands the request to the router and gives its answer back; the router is built once at the start, not for each request
- A file that could not be opened still answers every request with status 500 and the reason
- What the page gets is the same: statuses, headers and bodies, also 404 with text for an unknown address, 405 with text for every method but GET (HEAD too), Access-Control-Allow-Origin on every answer, at most 1 MiB per answer
- The thread that receives the request also gives the answer: the router is waited for there (block_on), no task is started; a test shows that the answer is made on the calling thread
- No network port, no axum::serve, no hyper server, no tokio runtime with several threads
- No test is removed or changed in what it checks; how a test calls the router may change; the page, format/ and the addresses are unchanged
- README: one short paragraph on how a request goes from the page through the router
- All present checks pass; cargo check gives no warning; CI test passes
- The pull request says how many crates Cargo.lock gains and that axum's server part is not among them

## Work items

| Key | Type | Summary | Done by | Last commit | Fix rounds | Review | Filter |
|---|---|---|---|---|---|---|---|
| [DEV-119](DEV-119.md) | Task | Answer the app-internal address through an axum router called on the receiving thread | AI, hard lane | [`46c32bd`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/46c32bd78c1ced097c811be9db28fe2080412d39) | 0 | PASS | PASS |
| [DEV-120](DEV-120.md) | Task | After the merge: play the sample once on a Mac (both choices, Pause and Play, Restart, Restart several times quickly) | person, after merge | — | — | — | — |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-119](DEV-119.md) | Review on `46c32bd` | nit | `tools/tauri-player/src-tauri/src/protocol/mod.rs:30–31` — I reproduced a 200 on the base and a 404 on the head when a manifest uses an empty string, `a/b` or `a/` as a hash and the page requests that exact suffix. The loader passes these strings through. None can be a SHA-256 from the writer. If... | noted; did not block |
| [DEV-119](DEV-119.md) | Review on `46c32bd` | nit | `tools/tauri-player/src-tauri/src/story_file.rs:38` — Both versions can exceed 1 MiB on an open error. An out-of-bounds index entry with a name of 1 MiB yields a 500 that quotes the entire name. The responses matched exactly. The limit holds for manifest and piece data. Keep the existing error he... | noted; did not block |

## Pull request

The build and test, the acceptance review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
