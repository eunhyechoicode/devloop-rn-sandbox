<!-- devloop-doc story=DEV-77 pr=23 tasks=4 -->
# DEV-77 · Tauri player test 1/4: generate a small sample.youstory file

| Item | Value |
|---|---|
| Jira | DEV-77 |
| Pull request | [#23](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/23) |
| Branch | `story/DEV-77-sample-youstory` |
| Base commit | [`076fc72`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/076fc72978caa903ef43df294c856438daadf01d) |
| Started | 2026-12-22 11:26:33 UTC |
| Work items | 4 |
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
| [DEV-83](DEV-83.md) | Bug | .gitignore does not cover target/ and .app build output under tools/tauri-player/ | AI, normal lane | [`dbef152`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/dbef152271b46f4c1264c8495435428696244f46) | 0 | PASS | PASS |
| [DEV-84](DEV-84.md) | Bug | Sample story text and track are Korean; the Story now asks for English and the en track | AI, normal lane | [`b8a8a38`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/b8a8a38a9665ef50aeb459f2ab4f881abe56265f) | 1 | PASS | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-81](DEV-81.md) | Filter on `63a8312` | blocker | tools/tauri-player/scripts/make-sample.test.mjs:36-38,58 — readHeaderLines scans back over spaces only, so with tab padding textEnd stays 4096, the padding slice is empty, every() is true and trimEnd() hides the tabs; acceptance point 1 (padded with spaces) is not noticed by any test | fixed; the reviews passed on `35fa602` |
| [DEV-84](DEV-84.md) | Filter on `dfa47be` | blocker | tools/tauri-player/scripts/make-sample.test.mjs:169-183 — the title, subtitles and choice texts of acceptance point 1 are not asserted: the tests pass their own TITLE and only check that text values are nonempty strings, so a changed SAMPLE_TITLE_EN, line or choice text still passes | fixed; the reviews passed on `b8a8a38` |
| pull request | Build and test on `a23ca5d` | blocker | .gitignore:58 — The owner requires target directories and .app bundles to be ignored. Run `git check-ignore -v -n tools/tauri-player/src-tauri/target/debug/player tools/tauri-player/Sample.app/Contents/player`. Neither path matches a rule. Add `tools/tauri-player/**/target/` and `tools/tauri-play... | sent back for a fix |

## Pull request

| Step | Commit | Result |
|---|---|---|
| Build and test | [`a23ca5d`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/a23ca5dcf79874ef8178894674704944660d465d) | FAIL |

Anything after these results, and the merge, is on the pull request and in Jira.
