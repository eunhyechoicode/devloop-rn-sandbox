<!-- devloop-doc story=DEV-111 pr=35 tasks=1 -->
# DEV-111 · Refactoring survey 4/4: split videoJudge.ts by role

| Item | Value |
|---|---|
| Jira | DEV-111 |
| Pull request | [#35](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/35) |
| Branch | `story/DEV-111-split-video-judge` |
| Base commit | [`4e49502`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/4e49502d4fa1f1f28fc0ff0d936c039cedde49e2) |
| Started | 2026-12-23 03:04:49 UTC |
| Work items | 1 |
| Team | conductor: Claude Fable 5.2 · developer: Claude Opus 5.6 medium · developer_hard: Claude Opus 5.6 xhigh · reviewer: GPT-6.3-Astra medium · reviewer_hard: GPT-6.3-Astra high · filter: Claude Sonnet 5.6 low · filter_hard: Claude Opus 5.6 medium |

## Why

Tools/langfuse-test/src/lib/judge/videoJudge.ts (133 lines) holds the questions, the request, reading the answer and writing the score. Code moves only; the behaviour stays the same.

## Acceptance criteria

- lib/judge/ holds judgeQuestions.ts (the questions, their instructions, the quality levels), judgeRequest.ts (building the request), parseJudgment.ts (reading and checking the answer, with the types of a judgment), decideJudgment.ts (one call of the decision model, with the Decide type) and judgeVideo.ts (the whole step, with judgeComment and the short helpers only it uses)
- videoJudge.ts is gone; gemini-video.ts, lib/gemini/mockVideo.ts and lib/gemini/geminiDecide.ts import from the new files; no file only passes exports on
- The tests of videoJudge.test.ts are next to the file they test, one test file per module; no test is added, removed or changed in what it checks
- Each constant is in the file that uses it; a helper of at most 5 lines with one user stays with its user
- No change to behaviour, the questions' texts, the model, thresholds or score comments; no paid model call (--run)
- Lint, typecheck and unit tests pass with the same number of tests; CI test passes
- A comparison shows that the moved code is the same apart from imports and exports

## Work items

| Key | Type | Summary | Done by | Last commit | Fix rounds | Review | Filter |
|---|---|---|---|---|---|---|---|
| [DEV-116](DEV-116.md) | Task | Move videoJudge.ts into five files by role, and its tests next to them | AI, normal lane | [`1463851`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/1463851383e19fc3f93a7315806898ae39361c17) | 0 | PASS | PASS |

## Found in review

The reviews found nothing to report.

## Pull request

The build and test, the acceptance review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
