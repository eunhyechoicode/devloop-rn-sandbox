<!-- devloop-doc story=DEV-77 pr=23 tasks=2 -->
# DEV-77 · Tauri player test 1/4: generate a small sample.youstory file

| Item | Value |
|---|---|
| Jira | DEV-77 |
| Pull request | [#23](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/23) |
| Branch | `story/DEV-77-sample-youstory` |
| Base commit | [`076fc72`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/076fc72978caa903ef43df294c856438daadf01d) |
| Started | 2026-12-22 11:26:33 UTC |
| Work items | 2 |
| Team | conductor: Claude Fable 5.2 · developer: Claude Opus 5.5 medium · developer_hard: Claude Opus 5.5 xhigh · reviewer: GPT-6.3-Astra medium · reviewer_hard: GPT-6.3-Astra high · filter: Claude Sonnet 5.5 low · filter_hard: Claude Opus 5.5 medium |

## Why

Part 1 of 4 of a small feasibility test: a macOS app (Tauri 2, React + Vite) that opens one .youstory file and plays it. This part makes the test file.

## Acceptance criteria

- One command writes sample.youstory.
- Tests of the packing code (small fake pieces, no ffmpeg) show that the header is 4,096 bytes, that every index entry points at the right bytes, and that every manifest SHA-256 matches. They run in the CI test job.
- On the dev server, the three clips cut out of the real file by their index offsets pass ffprobe as H.264 + AAC.
- git status is clean after a run.

## Work items

| Key | Type | Summary | Done by | Last commit | Fix rounds | Review | Filter |
|---|---|---|---|---|---|---|---|
| [DEV-81](DEV-81.md) | Task | Packing code for a .youstory file, with tests in the CI test job | AI, normal lane | [`35fa602`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/35fa6022b02f70457441a8f9c385bf704adb07f1) | 1 | PASS | PASS |
| [DEV-82](DEV-82.md) | Task | make-sample: three ffmpeg clips and the sample story, written to sample.youstory by one command | AI, normal lane | [`76b0e50`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/76b0e50e9b98d45194fc89a3c41186566f19c74d) | 0 | PASS | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-81](DEV-81.md) | Filter on `63a8312` | blocker | tools/tauri-player/scripts/make-sample.test.mjs:36-38,58 — readHeaderLines scans back over spaces only, so with tab padding textEnd stays 4096, the padding slice is empty, every() is true and trimEnd() hides the tabs; acceptance point 1 (padded with spaces) is not noticed by any test | fixed; the reviews passed on `35fa602` |

## Pull request

The build and test, the acceptance review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
