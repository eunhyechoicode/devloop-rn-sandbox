<!-- devloop-doc story=DEV-121 pr=38 tasks=2 -->
# DEV-121 · Tauri player: middleware for every answer, and a /v1 router with one small API and its OpenAPI document

| Item | Value |
|---|---|
| Jira | DEV-121 |
| Pull request | [#38](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/38) |
| Branch | `story/DEV-121-middleware-v1` |
| Base commit | [`f0a6a99`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/f0a6a99b30015144325331747a84709500fb8e26) |
| Started | 2026-12-23 04:02:32 UTC |
| Work items | 2 |
| Team | conductor: Claude Fable 5.2 · developer: Claude Opus 5.6 medium · developer_hard: Claude Opus 5.6 xhigh · reviewer: GPT-6.3-Astra medium · reviewer_hard: GPT-6.3-Astra high · filter: Claude Sonnet 5.6 low · filter_hard: Claude Opus 5.6 medium |

## Why

The owner wants the player's router to be ready for a later /v2, and middleware from the start. File addresses have no version; API addresses begin with /v1.

## Acceptance criteria

- Routers: one function builds the file routes, one builds the v1 routes, and the app router joins them with merge and nest("/v1", ...); the v1 code has a folder of its own and does not write /v1 in its routes
- GET /v1/app answers JSON with the app's name and version, taken from the Cargo package and not typed again
- OpenAPI: utoipa 6 and utoipa-axum 0.3; the v1 router is an OpenApiRouter; a test makes the document from the code and checks that it holds /v1/app with its answer type; no generated file is committed
- Middleware, one file each in a middleware/ folder, as a stack around the whole router from outside (ServiceBuilder), not Router::layer: a request log (method, path, status, one line to stderr, debug builds only); Access-Control-Allow-Origin on every answer, replacing the line in protocol/response.rs, never set twice; the GET-only check, replacing the check in front of the router, with the same 405
- A file that could not be opened: the router is still built; /m/current, /b/{sha256} and unknown addresses answer 500 with the reason as today, through the same stack, and /v1/app works
- README: a short paragraph on where a new API, a new version and a new middleware go
- The receiving thread gives the answer, no started task, no port, no axum::serve, no hyper server, no multi-threaded runtime; a middleware starts none either
- Methods other than GET get 405 under /v1 too, HEAD included; an unknown address under /v1 gets the common 404
- /m/current and /b/{sha256}, the page and format/ are unchanged; no empty /v2, login, rate limit or unused middleware; no present test is removed or changed in what it checks
- All present checks pass with the same statuses, headers and bodies; cargo check gives no warning; CI test passes
- New tests cover /v1/app (also with a file that could not be opened), an unknown address under /v1, /v2/app giving 404, the header on every kind of answer (404, 405, 416 and 500 too), and the OpenAPI document
- The pull request says how many crates Cargo.lock gains

## Work items

| Key | Type | Summary | Done by | Last commit | Fix rounds | Review | Filter |
|---|---|---|---|---|---|---|---|
| [DEV-123](DEV-123.md) | Task | Wrap the player's router in a middleware stack and add the /v1 router with GET /v1/app and its OpenAPI document | AI, hard lane | [`ebbbff8`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/ebbbff8dd0011e89b84003b3abeafd5b4cd41dcb) | 0 | PASS | PASS |
| [DEV-124](DEV-124.md) | Task | After the merge: play the sample once on a Mac and see the request log (both choices, Pause and Play, Restart, Restart several times quickly) | person, after merge | — | — | — | — |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-123](DEV-123.md) | Review on `ebbbff8` | nit | `README.md:240–241` — The failed-open description says every other address gets 500. With a missing file, HEAD or POST to `/v1/unknown` gets 405. Qualify the sentence as applying to GET and add that other methods under `/v1` always get 405. | noted; did not block |
| [DEV-123](DEV-123.md) | Review on `ebbbff8` | nit | `tools/tauri-player/src-tauri/src/protocol/tests.rs:378–386` — The stderr test does not check the child exit status. A failed child with empty stderr could pass the release assertion. Assert `output.status.success()` before comparing stderr. I independently confirmed that the current child ran on... | noted; did not block |

## Pull request

The build and test, the acceptance review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
