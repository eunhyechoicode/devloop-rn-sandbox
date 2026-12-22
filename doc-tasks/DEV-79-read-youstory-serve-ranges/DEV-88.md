<!-- devloop-doc story=DEV-79 task=DEV-88 -->
# DEV-88 · protocol.rs: answer /m/current and /b/<sha256> with HTTP Range from the open file

Story: [DEV-79](README.md) · Jira: DEV-88

| Item | Value |
|---|---|
| Type | Task |
| Result | done, the reviews passed on `0d45d67` |
| Fix rounds | 0 |
| Commits | [`7723709...0d45d67`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/7723709d952bcccc1cafa984e18ed58175bb41d7...0d45d6757b2b2c1afbc2b7634ad6f06743c72396) |
| Lane | hard |
| Developer | Claude Opus 5.6 xhigh |
| Review | GPT-6.3-Astra high |
| Filter | Claude Opus 5.6 medium |

## What changed

<!-- what-changed:start -->
Added `tools/tauri-player/src-tauri/src/protocol.rs` and declared it in `lib.rs`. `answer(request, story)`
serves `/m/current` (the manifest) and `/b/<sha256>` (one piece), read from the open file by position. One
Range gives 206, cut to 1 MiB; a bad range gives 416, an unknown address 404, a method other than GET 405,
and a piece over 1 MiB without a Range 400. A Range on `/m/current` is ignored, so the page never gets
partial JSON. The function returns the answer itself, because on macOS answering a cancelled request from
another thread can stop the app (wry issue 1822). It uses the Unix file API. The URI scheme is registered
in DEV-90; until then `cargo check` prints "never used" warnings.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review | Filter |
|---|---|---|---|
| 1 | [`0d45d67`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/0d45d6757b2b2c1afbc2b7634ad6f06743c72396) | FAIL | PASS |

## Review reports

### Round 1 · Review: DEV-88 — FAIL

A request with two Range fields returns the first range instead of the 416 required by point 4.

Commits: 7723709..0d45d67 · Checks: 20 Rust tests and cargo check passed after player npm ci, Vite build and typecheck. All 10 sample tests, 13 root Jest tests, root typecheck, iOS and Android builds and git diff --check passed.

#### Findings
- [blocker] tools/tauri-player/src-tauri/src/protocol.rs:44 — For a known video, build one GET with `.header(header::RANGE, "bytes=0-1").header(header::RANGE, "bytes=4-5")`. The request holds both fields. The handler uses get(), so it returns 206 and the first two bytes. The equivalent comma-separated request correctly gets 416. Inspect get_all() for a second field on a known blob and call bad_range(piece.range.size) before reading. Add a request-level test expecting 416, `Content-Range: bytes */16` for the small fixture and the usual CORS header. Reproduced directly at the Rust request boundary. No claim that the web view emits two fields.

#### Verification
Ignoring Range on /m/current meets point 5. A request with Range returned the complete small manifest as 200 and an oversized manifest as 400. Neither produced partial JSON.

The reader retains the same open file and stores each name during manifest parsing. With a fresh sample from the reference writer, full and partial video responses matched the original bytes, including suffix and open ranges. The file cursor stayed fixed. The handler responds synchronously. In temporary copies, removing the range start from the file offset or increasing the cap by one byte each failed the relevant tests.

The commit, branch and patch passed the owner checks. Both lock files remain tracked and unchanged. No build output was tracked. The working tree stayed clean and the app stayed closed.

### Round 1 · Filter: DEV-88 — PASS

Kept 0, dropped 1: the request with two Range fields cannot reach this handler from the app's web view.

Commits: 7723709..0d45d67  ·  Review: FAIL

#### Findings
None.

#### Dropped
- [dropped] tools/tauri-player/src-tauri/src/protocol.rs:44 — two separate Range fields in one request get 206 for the first range — reproduced, but only with a request built by hand in Rust; it cannot be reached using the code as documented. The handler's only documented caller is the app's web view. On macOS, wry 0.58.2 (the locked version, src/wkwebview/class/url_scheme_handler.rs:136-145) builds the request from `allHTTPHeaderFields`, a dictionary with one value per header name, so it adds each name once. A page that sets Range twice has the values joined with a comma into one field. That joined form was tried here, as `bytes=0-1, bytes=4-5` and without the space: both get 416 with `Content-Range: bytes */16`, as point 4 asks. The existing test `a_bad_range_is_416_with_the_size_of_the_piece` covers several ranges in one field. The review itself makes no claim that the web view sends two fields.

#### Verification
Reproduced the finding and tried the joined forms in a temporary copy, where the 20 existing Rust tests pass. Read the locked wry source for how the request is built. The other project checks were not run again: the review report shows them passing on this commit.
