<!-- devloop-doc story=DEV-110 pr=34 tasks=1 -->
# DEV-110 · Refactoring survey 3/4: split compare-models.ts by step

| Item | Value |
|---|---|
| Jira | DEV-110 |
| Pull request | [#34](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/34) |
| Branch | `story/DEV-110-split-compare-models` |
| Base commit | [`f9e9f5c`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/f9e9f5c49c274cb217c8b40055390251951a99aa) |
| Started | 2026-12-23 02:47:49 UTC |
| Work items | 1 |
| Team | conductor: Claude Fable 5.2 · developer: Claude Opus 5.6 medium · developer_hard: Claude Opus 5.6 xhigh · reviewer: GPT-6.3-Astra medium · reviewer_hard: GPT-6.3-Astra high · filter: Claude Sonnet 5.6 low · filter_hard: Claude Opus 5.6 medium |

## Why

Tools/langfuse-test/src/compare-models.ts (228 lines, no test of its own) checks the dataset, plans the run, prints the estimate, runs the models and checks the export. Code moves only; the behaviour stays the same.

## Acceptance criteria

- compare-models.ts keeps the outline of the run, the mode settings, prepareScoring and the short helpers only it uses; new files in lib/compare/: RunPlan.ts (shared types), comparePrompt.ts (PROMPT, LABEL, compileFor), loadCheckedDataset.ts, planRun.ts, printEstimate.ts, runOneModel.ts (with runOneItem and sceneOf), checkExport.ts
- Each other constant is in the file that uses it; a helper of at most 5 lines with one user stays with its user
- compare-models.ts still imports lib/langfuse/otel.js first, so the settings file is read and the shell's LANGFUSE_* values are dropped before the Langfuse SDK loads; the Gemini client is still loaded only for --run
- No change to behaviour, printed texts, run IDs, tags or trace names; no paid model call (never --run)
- Lint, typecheck and unit tests pass; CI test passes
- If the local Langfuse runs on the dev server: a dry run prints the same as before apart from the run ID, and a --mock run with a dataset suffix ends without an error; if it does not run, the report says so
- A comparison shows that the moved code is the same apart from imports and exports

## Work items

| Key | Type | Summary | Done by | Last commit | Fix rounds | Review | Filter |
|---|---|---|---|---|---|---|---|
| [DEV-115](DEV-115.md) | Task | Move the steps of compare-models.ts into lib/compare/, one file per step | AI, hard lane | [`c1bf7b2`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/c1bf7b23bde80360c4487ab5f0ddf309f749d5ee) | 0 | FAIL | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-115](DEV-115.md) | Review on `c1bf7b2` | blocker | tools/langfuse-test/src/compare-models.ts:29 and tools/langfuse-test/src/lib/compare/RunPlan.ts:9–16 — Compare the base entry file at lines 46–53 and 64. The base declares the settings shape inline in Record and derives ModeSettings with `(typeof MODE_SETTINGS)[CompareMode]`. The head declares th... | not kept by the filter; its report says why |

## Pull request

The build and test, the acceptance review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
