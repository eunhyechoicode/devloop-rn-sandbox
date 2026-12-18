<!-- devloop-doc story=DEV-37 pr=11 tasks=2 -->
# DEV-37 · R6: Close the small follow-ups left after the langfuse-test refactor

| Item | Value |
|---|---|
| Jira | DEV-37 |
| Pull request | [#11](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/11) |
| Branch | `story/DEV-37-refactor-follow-ups` |
| Base commit | [`34f7bb9`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/34f7bb9e4a986a2a4df52fc98f4e2d14f9f12e68) |
| Started | 2026-12-18 00:21:07 UTC |
| Sub-tasks | 2 |
| Team | Claude Fable 5.2 (conductor, final review) · Claude Opus 5.5 (developer) · Claude Sonnet 5.5 (review 1) · GPT-6.3-Astra (review 2, build and test) |

## Why

Five small items were left open after the refactor Stories (R1-R5 and R4.5). Closing them before the scoring Story keeps the base clean.

## Acceptance criteria

- max-lines-per-function also checks immediately invoked functions (IIFEs: true)
- compare-models.ts loads the settings file before the tracing library is imported, so shell LANGFUSE_DEBUG / LANGFUSE_LOG_LEVEL no longer override it
- The runStep cost test uses a fixed test price, not the real gemini-3.8-flash price
- records.planned is filled in a form that cannot throw on a very long list
- If runStep itself fails mid-run, the item still gets a summary row marked failed, with no per-call try/catch put back
- Existing tests and lint pass; --mock output is unchanged except for the new failed row; no paid model call

## Sub-tasks

| Sub-task | Summary | Done by | Last commit | Fix rounds | Review 1 | Review 2 |
|---|---|---|---|---|---|---|
| [DEV-37-T1](DEV-37-T1.md) | Lint IIFEs, settings before tracing, fixed test price, safe planned list | AI | [`1765f1b`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/1765f1b6aa70bb3cb224671ebbaf96b1d0d049f4) | 0 | PASS | PASS |
| [DEV-37-T2](DEV-37-T2.md) | A failed summary row when runStep itself fails mid-run | AI | [`61a90ba`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/61a90ba6b42f1b8c5cda2d1e160c34b3c50a7d99) | 1 | PASS | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-37-T2](DEV-37-T2.md) | Review 2 on `76b875a` | blocker | tools/langfuse-test/src/compare-models.ts:185 — Passing dataset.items.map(sceneOf) makes every planned item without a row look like a rejected runStep. The SDK catches errors around the whole runItem, including setup before task(item). I reproduced this with a skipped item and with propagateAttri... | fixed; both reviews passed on `61a90ba` |
| [DEV-37-T2](DEV-37-T2.md) | Review 1 on `61a90ba` | nit | tools/langfuse-test/src/lib/compare/compare.test.ts:157 — the new test hands missingCallRows the attempted list itself, so it would also pass at 76b875a; it cannot catch compare-models passing the planned scenes again | noted; did not block |
| [DEV-37-T2](DEV-37-T2.md) | Review 2 on `61a90ba` | nit | tools/langfuse-test/src/lib/compare/compare.test.ts:157 — The test supplies attemptedScenes directly and never imports the entry script. I ran it with both helpers from 76b875a3 and it passed. It documents the helper contract but cannot catch a caller passing all planned scenes. This is nonblocki... | noted; did not block |

## Pull request

The Codex build and test, the final review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
