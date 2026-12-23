<!-- devloop-doc story=DEV-108 pr=32 tasks=1 -->
# DEV-108 · Refactoring survey 1/4: one enum for the generation names in langfuse-test

| Item | Value |
|---|---|
| Jira | DEV-108 |
| Pull request | [#32](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/32) |
| Branch | `story/DEV-108-generation-name-enum` |
| Base commit | [`495fefe`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/495fefe0ff46ef33ab28c12588c83c091fb91f5a) |
| Started | 2026-12-23 01:47:13 UTC |
| Work items | 1 |
| Team | conductor: Claude Fable 5.2 · developer: Claude Opus 5.6 medium · developer_hard: Claude Opus 5.6 xhigh · reviewer: GPT-6.3-Astra medium · reviewer_hard: GPT-6.3-Astra high · filter: Claude Sonnet 5.6 low · filter_hard: Claude Opus 5.6 medium |

## Why

A wrong generation name in gemini-text.ts or gemini-video.ts fails no test: the generation is skipped without an error and gets no score. The names are written as text both in the rule table and where the generations are made.

## Acceptance criteria

- New file lib/observe/GenerationName.ts: an enum in the style of lib/scores/ScoreName.ts with draft-gemini, write-video-prompt, render-video, judge-video and mock-script
- The rule table and every place that makes a generation use it: gemini-text.ts, gemini-video.ts, smoke.ts, lib/compare/scoredItemTask.ts, lib/judge/videoJudge.ts (JUDGE_STEP goes away)
- No name's text changes; the tests keep their own texts; no paid model call
- No generation name is written as text outside the enum, comments and tests
- CI test passes

## Work items

| Key | Type | Summary | Done by | Last commit | Fix rounds | Review | Filter |
|---|---|---|---|---|---|---|---|
| [DEV-112](DEV-112.md) | Task | One GenerationName enum, used by the rule table and by every place that makes a generation | AI, normal lane | [`0d87bd8`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/0d87bd8e80af9b2639df12b35f2ebf908aa4a3a4) | 0 | PASS | PASS |

## Found in review

The reviews found nothing to report.

## Pull request

The build and test, the acceptance review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
