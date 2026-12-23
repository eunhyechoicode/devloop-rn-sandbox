<!-- devloop-doc story=DEV-126 pr=40 tasks=3 -->
# DEV-126 · Tauri player: open the story by a request, with every address under /v1/stories, and readable log lines

| Item | Value |
|---|---|
| Jira | DEV-126 |
| Pull request | [#40](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/40) |
| Branch | `story/DEV-126-stories-addresses` |
| Base commit | [`5bb786f`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/5bb786f5c34c632e6ff950972399634ce9b7ce6d) |
| Started | 2026-12-23 04:49:30 UTC |
| Work items | 3 |
| Team | conductor: Claude Fable 5.2 · developer: Claude Opus 5.6 medium · developer_hard: Claude Opus 5.6 xhigh · reviewer: GPT-6.3-Astra medium · reviewer_hard: GPT-6.3-Astra high · filter: Claude Sonnet 5.6 low · filter_hard: Claude Opus 5.6 medium |

## Why

After reading the first request log the owner wants whole words in the addresses instead of /m and /b, the name of the piece in the log, opening the file as an explicit request, and every address under /v1. Only this test player differs from the product plan in that.

## Acceptance criteria

- GET /v1/stories lists the files that can be opened as JSON {"stories": [...]}: one entry, the file name that YOUSTORY_FILE names or else the sample, never its folder; the file is not read for it; a value without a file name gives an empty list
- GET /v1/stories/{file} opens the file and answers JSON with its name and the escaped address of its manifest; asked again it gives the same answer without opening a second time; a file that cannot be opened answers 500 with the reason as text, and the next request tries again
- GET /v1/stories/{file}/manifest.json and /v1/stories/{file}/blob/{sha256} answer as /m/current and /b/{sha256} did, with the same headers, limits and Range rules; before the file was opened they answer 409 with a text that says to open it first
- A file name not in the list gets 404 in all three; the name is only compared with the list and never used as a path; a name with spaces or special characters works; a broken escape gets the common 404; the hash is taken from the address as it was sent
- /m/current and /b/{sha256} are gone and get the common 404; /v1/app stays; no route is left outside /v1; nothing opens the story at the app's start; an unknown address gets 404 with and without a file that can be opened
- The v1 code stays in the v1/ folder, one file per topic, and writes no /v1 in its routes; the OpenAPI document holds every address with answer types and statuses (manifest JSON, piece binary)
- Page (src/loadStory.ts): asks for the list, takes its first entry, opens it, follows the manifest address in the answer, then loads the pieces; a failure at each step, an empty list included, gives a message that can be shown, with the reason from the answer; what the user sees otherwise stays the same
- Request log, debug builds only: the piece's name at the end of the line of a piece that was found, with every status; its hash cut to the first 8 characters (by characters); any other address in full as asked; the handler puts one small value into the answer's extensions and the log middleware prints it, knowing no addresses; a control character in a name does not break the line; nothing of this goes to the page
- README: the new addresses in the order in which the page asks for them, and one sentence on how to read a log line
- The receiving thread gives the answer, no started task, no port; two open requests close together get the same answer; requests for pieces do not wait for each other longer than now
- No folder is listed, no file opened by a path from the page, no way to choose a file in the window; format/ and the statuses, headers and bodies for the manifest and pieces of an open file are unchanged; no log in release builds, no file content or disk place in the log; no new dependency; repeated lines are not joined
- Present tests change only in addresses, the opening request that comes first, the failed-open cases (500 from the open request, 404 or 409 elsewhere), the OpenAPI path list and the log lines; every other check stays (ranges, sizes, 404, 405, 416, the common header, the calling thread)
- No file outside doc-tasks/ names /m/current or /b/ any more, except a test that they get 404
- New tests cover the list, opening (first, again, missing file, broken file, unknown name, name with a space, a name such as ..%2Fother.youstory), 409 before opening, and the log lines for each kind of address; tests of the page cover the order of the requests and a failure at each step
- cargo check gives no warning; CI test passes

## Work items

| Key | Type | Summary | Done by | Last commit | Fix rounds | Review | Filter |
|---|---|---|---|---|---|---|---|
| [DEV-128](DEV-128.md) | Task | Open the story by a request: the /v1/stories addresses in Rust, the page's loading steps, their tests and the README | AI, hard lane | [`d6cb74b`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/d6cb74ba9bfd6d52872f1d0450363dc9f48a56c7) | 1 | PASS | PASS |
| [DEV-129](DEV-129.md) | Task | Readable log lines: the piece's name and a short hash, handed from the handler to the log middleware | AI, normal lane | [`4c9ece5`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/4c9ece5a599e6d0c61a0d25b29f39cc5fbc9bb9e) | 0 | PASS | PASS |
| [DEV-130](DEV-130.md) | Task | After the merge: play the sample once on a Mac and read the new log lines (both choices, Restart) | person, after merge | — | — | — | — |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-128](DEV-128.md) | Filter on `de0ff23` | blocker | tools/tauri-player/src-tauri/src/protocol/v1/stories.rs:167-168 — The task asks that the OpenAPI document shows a piece as binary. For 200 and 206 of `/v1/stories/{file}/blob/{sha256}`, `body = [u8]` gives the right media type but this schema: `{"type":"array","items":{"type":"integer","format":"... | fixed; the reviews passed on `d6cb74b` |
| [DEV-129](DEV-129.md) | Review on `4c9ece5` | nit | tools/tauri-player/src-tauri/src/protocol/v1/stories.rs:190–191 — Release requests still format the address and clone the name with logging disabled. Guard construction and insertion with cfg!(debug_assertions) to avoid that work. | noted; did not block |

## Pull request

The build and test, the acceptance review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
