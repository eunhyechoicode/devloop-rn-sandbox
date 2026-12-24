# Task records

One folder per Jira Story, added by the Story's own pull request. Each folder has the Story
page (`README.md`) and one page per Task or Bug: what changed, every review round with its full
report, and what the reviews found.

| Story | Summary | Work items | Pull request |
|---|---|---|---|
| [DEV-1](DEV-1-add-local-langfuse-and-a-gemini-tracing-harness/README.md) | Add local Langfuse and a Gemini tracing test harness (PR #1 review) | 2 | [#1](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/1) |
| [DEV-4](DEV-4-claude-plugins/README.md) | Enable pstack and egm plugins in the project's .claude/settings.json | 2 | [#3](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/3) |
| [DEV-9](DEV-9-score-comparison-runs/README.md) | Score the model comparison runs in Langfuse and compare how scores show in each view | 4 | [#12](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/12) |
| [DEV-15](DEV-15-pin-behavior-ci/README.md) | R1: Pin current behavior with tests and run the langfuse-test checks in CI | 2 | [#5](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/5) |
| [DEV-16](DEV-16-delete-duplicates/README.md) | R2: Delete unused code and merge duplicates in langfuse-test | 3 | [#6](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/6) |
| [DEV-17](DEV-17-descriptive-names/README.md) | R3: Add oxlint and replace single-letter names with descriptive names | 3 | [#7](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/7) |
| [DEV-18](DEV-18-constants-enums/README.md) | R4: Replace hardcoded values with constants and enums | 4 | [#8](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/8) |
| [DEV-19](DEV-19-short-functions/README.md) | R5: Split long functions into short helpers | 4 | [#10](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/10) |
| [DEV-32](DEV-32-run-step-outcome/README.md) | R4.5: runStep returns what happened, so callers stop recomputing it; remove middleware | 2 | [#9](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/9) |
| [DEV-37](DEV-37-refactor-follow-ups/README.md) | R6: Close the small follow-ups left after the langfuse-test refactor | 2 | [#11](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/11) |
| [DEV-42](DEV-42-tidy-repo/README.md) | Tidy the repo before further work: public text, root app leftovers, score-run follow-ups, shellcheck | 4 | [#13](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/13) |
| [DEV-47](DEV-47-action-word-stem/README.md) | keeps_constraints: match the action word by its stem, not the exact form | 2 | [#14](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/14) |
| [DEV-50](DEV-50-sync-score-configs/README.md) | Create Langfuse score configs from code (sync-score-configs) instead of the UI | 2 | [#15](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/15) |
| [DEV-53](DEV-53-score-config-id/README.md) | score-run attaches the keeps_constraints score config ID | 2 | [#16](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/16) |
| [DEV-56](DEV-56-pin-python-version/README.md) | Pin the project's Python version to 3.14.3 in .tool-versions | 1 | [#17](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/17) |
| [DEV-58](DEV-58-score-run-trace/README.md) | score-run A: score single traces (--trace) and the scene text from gemini-text | 3 | [#18](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/18) |
| [DEV-59](DEV-59-video-scores/README.md) | Score the video workflow in the same run: prompt rule, file check and a paid model judge | 3 | [#19](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/19) |
| [DEV-63](DEV-63-agentplay-view-script/README.md) | agentplay: start the session viewer on demand with a pinned version, localhost only, and document the tunnel | 2 | [#22](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/22) |
| [DEV-64](DEV-64-understand-anything-laptop-only/README.md) | Understand-Anything: ignore .ua/ and document the laptop-only, on-demand setup | 2 | [#21](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/21) |
| [DEV-66](DEV-66-langfuse-mcp-clients/README.md) | Connect the Langfuse MCP server to Claude Code and Codex, read only | 2 | [#20](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/20) |
| [DEV-77](DEV-77-sample-youstory/README.md) | Tauri player test 1/4: generate a small sample.youstory file | 4 | [#23](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/23) |
| [DEV-78](DEV-78-empty-tauri-app/README.md) | Tauri player test 2/4: empty Tauri 2 app with React + Vite | 2 | [#24](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/24) |
| [DEV-79](DEV-79-read-youstory-serve-ranges/README.md) | Tauri player test 3/4: read the .youstory file and serve video ranges | 2 | [#25](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/25) |
| [DEV-80](DEV-80-play-scenes-subtitles-choice/README.md) | Tauri player test 4/4: play the scenes with subtitles and a choice | 4 | [#27](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/27) |
| [DEV-90](DEV-90-open-sample-register-scheme/README.md) | Tauri player test 3b/4: open the sample file at start and register the app-internal address | 2 | [#26](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/26) |
| [DEV-97](DEV-97-pin-rust-version/README.md) | Pin the project's Rust version to 1.100.1 in .tool-versions | 1 | [#28](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/28) |
| [DEV-99](DEV-99-split-format-rs/README.md) | Tauri player refactoring 1/2: split format.rs into one file per role | 1 | [#29](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/29) |
| [DEV-100](DEV-100-split-protocol-rs/README.md) | Tauri player refactoring 2/2: split protocol.rs into routing, handlers, range, response and tests | 1 | [#30](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/30) |
| [DEV-105](DEV-105-cargo-test-in-ci/README.md) | Run the Tauri player's cargo test in CI and correct comments that name old files | 2 | [#31](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/31) |
| [DEV-108](DEV-108-generation-name-enum/README.md) | Refactoring survey 1/4: one enum for the generation names in langfuse-test | 1 | [#32](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/32) |
| [DEV-109](DEV-109-split-player-tsx/README.md) | Refactoring survey 2/4: split Player.tsx into components and hooks | 2 | [#33](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/33) |
| [DEV-110](DEV-110-split-compare-models/README.md) | Refactoring survey 3/4: split compare-models.ts by step | 1 | [#34](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/34) |
| [DEV-111](DEV-111-split-video-judge/README.md) | Refactoring survey 4/4: split videoJudge.ts by role | 1 | [#35](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/35) |
| [DEV-117](DEV-117-rust-toolchain/README.md) | Pin Rust for rustup too: add rust-toolchain.toml | 1 | [#37](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/37) |
| [DEV-118](DEV-118-axum-router/README.md) | Tauri player: answer the app-internal address with an axum router, without a port | 2 | [#36](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/36) |
| [DEV-121](DEV-121-middleware-v1/README.md) | Tauri player: middleware for every answer, and a /v1 router with one small API and its OpenAPI document | 2 | [#38](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/38) |
| [DEV-125](DEV-125-get-check-no-version/README.md) | Tauri player: make the GET check independent of the API version, so that a /v2 needs no change in the middleware | 1 | [#39](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/39) |
| [DEV-126](DEV-126-stories-addresses/README.md) | Tauri player: open the story by a request, with every address under /v1/stories, and readable log lines | 3 | [#40](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/40) |
| [DEV-131](DEV-131-short-log/README.md) | Tauri player: a short request log by default, the full one on request, and v1/stories.rs split by role | 3 | [#41](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/41) |
| [DEV-135](DEV-135-remove-functions-that-a-library-or-a-cal/README.md) | Remove functions that a library or a caller already covers | 1 | [#42](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/42) |
| [DEV-137](DEV-137-tauri-player-split-by-role/README.md) | Tauri player: split make-sample.mjs and protocol/tests.rs by role, and correct the text for a manifest over 1 MiB | 2 | [#43](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/43) |
| [DEV-138](DEV-138-langfuse-scripts-port-check/README.md) | Langfuse scripts: check the published ports with compose JSON and jq, and keep the shared start code once | 2 | [#45](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/45) |
| [DEV-139](DEV-139-langfuse-test-keep-code-once/README.md) | langfuse-test: remove unused values, use what Node and JavaScript already have, and keep repeated code once | 3 | [#44](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/44) |
| [DEV-147](DEV-147-macos-test-build/README.md) | Tauri player: build the macOS test app in CI, with an ad-hoc signature, and keep it as a download of the run | 3 | [#46](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/46) |
