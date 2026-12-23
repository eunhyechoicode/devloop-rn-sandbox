<!-- devloop-doc story=DEV-125 pr=39 tasks=1 -->
# DEV-125 · Tauri player: make the GET check independent of the API version, so that a /v2 needs no change in the middleware

| Item | Value |
|---|---|
| Jira | DEV-125 |
| Pull request | [#39](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/39) |
| Branch | `story/DEV-125-get-check-no-version` |
| Base commit | [`39f6846`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/39f6846eb911a3d4d68a4d7821a8f9acceb277f6) |
| Started | 2026-12-23 04:34:22 UTC |
| Work items | 1 |
| Team | conductor: Claude Fable 5.2 · developer: Claude Opus 5.6 medium · developer_hard: Claude Opus 5.6 xhigh · reviewer: GPT-6.3-Astra medium · reviewer_hard: GPT-6.3-Astra high · filter: Claude Sonnet 5.6 low · filter_hard: Claude Opus 5.6 medium |

## Why

A later /v2 is meant to be a new folder and one more nest. Today middleware/only_get.rs also has to be changed, because it looks for /v1 in the address; the page sends only GET, so the difference it serves helps nobody.

## Acceptance criteria

- protocol/middleware/only_get.rs: every method but GET gets the present 405 (only GET is answered) at every address, whether the file could be opened or not; the middleware no longer needs the story file, the address or the V1 constant
- protocol/mod.rs: the stack no longer hands the file to only_get; the order stays: request log, common header, GET check, router
- Whatever is then used in one file only becomes private to that file
- README: a new version is a folder like v1/, nested next to it in mod.rs, and nothing else; the sentence about a file that cannot be opened is exact: GET /v1/app still answers, every other GET gets 500 with the reason, another method gets 405
- Two tests that expected 500 for HEAD, POST and OPTIONS without an opened file now expect the common 405 with its text and headers, under names that say so: a_missing_file_answers_every_other_method_the_same (story_file.rs) and without_a_file_every_method_gets_the_reason_outside_v1 (protocol/tests.rs), whose GET part keeps the 500 with the reason at the same addresses; no other check changes
- No answer to a GET request changes, nor the 405 when the file is open; no /v2, no change to the addresses, the page, format/ or the dependencies
- No file in middleware/ names an API version
- A test shows that an address under a version that does not exist, such as /v2/app, gets the same 405 for another method, with and without an open file
- All other present checks pass unchanged; cargo check gives no warning; CI test passes

## Work items

| Key | Type | Summary | Done by | Last commit | Fix rounds | Review | Filter |
|---|---|---|---|---|---|---|---|
| [DEV-127](DEV-127.md) | Task | Give every method but GET the common 405 at every address, without the file or the API version | AI, normal lane | [`5402b90`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/5402b90dccabd269d56bd82bb0540b6f34fbda8b) | 0 | PASS | PASS |

## Found in review

The reviews found nothing to report.

## Pull request

The build and test, the acceptance review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
