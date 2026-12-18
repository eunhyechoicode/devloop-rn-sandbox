<!-- devloop-doc story=DEV-58 pr=18 tasks=3 -->
# DEV-58 · score-run A: score single traces (--trace) and the scene text from gemini-text

| Item | Value |
|---|---|
| Jira | DEV-58 |
| Pull request | [#18](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/18) |
| Branch | `story/DEV-58-score-run-trace` |
| Base commit | [`24d5d0c`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/24d5d0cd3a8c1f44e91314bcb6b43dabbb111a7b) |
| Started | 2026-12-18 06:44:20 UTC |
| Sub-tasks | 3 |
| Team | Claude Fable 5.2 (conductor, final review) · Claude Opus 5.5 (developer) · Claude Sonnet 5.5 (review 1) · GPT-6.3-Astra (review 2, build and test) |

## Why

Scoring has to happen right after each generation, in the same run, as a step of the workflow (generate, score, next step), not as a later pass over old traces. Today only a separate command scores, and only compare-models sessions.

## Acceptance criteria

- gemini-text and compare-models score each text generation right after it is made: a separate step next to runStep writes keeps_constraints on that generation
- runStep still does one model call; it only returns the IDs and start time the score step needs
- The score config is looked up once before the first paid call, and a missing config stops the run before any spending
- The in-run score uses the same fixed score ID and timestamp as score-run, so scoring again overwrites and never adds a second score; this is proven with mock runs
- A failed score step keeps the output, never calls the model again, prints the score-run --trace retry command and gives a non-zero exit at the end
- score-run --trace <id> scores one trace as the retry; --session keeps working; generations without a rule, such as mock-script and render-video, are skipped with a clear line
- The smoke script is not scored
- Tests use injected fetchers and no network; the README describes the change; lint, typecheck and tests pass
- No paid or model API calls; only mock runs write to the local Langfuse

## Sub-tasks

| Sub-task | Summary | Done by | Last commit | Fix rounds | Review 1 | Review 2 |
|---|---|---|---|---|---|---|
| [DEV-60](DEV-60.md) | Read one trace's generations, find the scene item from the root span, and pick the rule by generation name | AI | [`5605639`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/5605639fde08e2e8e5aaeeb42079ed5dc695fa01) | 1 | PASS | PASS |
| [DEV-61](DEV-61.md) | score-run accepts --trace or --session, prints skipped generations, and the README describes it | AI | [`bf294d2`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/bf294d2de500fac1bfc2d51b60344a8aa47b529f) | 0 | PASS | PASS |
| [DEV-65](DEV-65.md) | Score step in the run: gemini-text and compare-models score each text generation right after it is made | AI | [`9d6930b`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/9d6930bf9c569d79e112f8edb243d4292233aac5) | 1 | PASS | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-60](DEV-60.md) | Review 1 on `fcbd813` | nit | tools/langfuse-test/src/lib/scores/sceneItemId.ts:15 — the root is "the first observation of the trace without a parent"; if a trace ever has two parentless observations, which one is picked depends on the order the API returns; prefer the parentless observation whose input is a record with a str... | noted; did not block |
| [DEV-60](DEV-60.md) | Review 1 on `fcbd813` | nit | tools/langfuse-test/src/score-run.ts:36 — skipped generations are dropped in silence, so a session whose generations are all skipped prints `0 generations` and then a successful `score check: 0 generations, 0 ... all linked`, exit 0; printing the skips and refusing an empty score list belongs to... | noted; did not block |
| [DEV-60](DEV-60.md) | Review 1 on `fcbd813` | nit | tools/langfuse-test/src/lib/scores/sessionGenerations.ts:36 — only the `skip` half of the rule is read; the `score` field (the score name) is never used, which is fine for one rule, but name that in the comment so the next rule author knows the table is not yet the dispatcher. | noted; did not block |
| [DEV-60](DEV-60.md) | Review 2 on `fcbd813` | blocker | tools/langfuse-test/src/lib/scores/generationRule.ts:16 — RULES[name] returns inherited Object properties for names such as `constructor`, `toString`, `hasOwnProperty` and `__proto__`. None has a skip field, so sessionGenerations.ts:42 treats them as scorable. I reproduced all four offline. With... | fixed; both reviews passed on `5605639` |
| [DEV-60](DEV-60.md) | Review 1 on `5605639` | nit | tools/langfuse-test/src/lib/scores/sceneItemId.ts:17 — two parentless observations with different non-empty shot_id values give a silent, order-dependent pick; real traces from the scripts have one root, so it is rare, but returning undefined (the error path) when the shot IDs differ would make a... | noted; did not block |
| [DEV-60](DEV-60.md) | Review 2 on `5605639` | nit | tools/langfuse-test/src/lib/scores/sceneItemId.ts:17 — If support expands to traces from other producers, reject conflicting distinct root shot IDs with a clear ambiguity error and test both orders. This does not block the current scripts. | noted; did not block |
| [DEV-61](DEV-61.md) | Review 1 on `bf294d2` | nit | tools/langfuse-test/README.md:165 — "Unknown arguments, a missing session ID and a session without generations stop it" is not updated for --trace; say "Unknown or repeated arguments, a missing ID (session or trace) and a session or trace without generations stop it". | noted; did not block |
| [DEV-61](DEV-61.md) | Review 1 on `bf294d2` | nit | tools/langfuse-test/README.md:132 — the comment "dry run: session, generation count, each verdict; writes nothing" predates the new header (`N to score, M skipped`); say "the target, how many are scored and skipped, each verdict". | noted; did not block |
| [DEV-61](DEV-61.md) | Review 1 on `bf294d2` | nit | tools/langfuse-test/README.md:140 — the README says `render-video` "is not scored by a rule" while the run prints "a video, scored by hand"; use the same words in both. | noted; did not block |
| [DEV-61](DEV-61.md) | Review 2 on `bf294d2` | nit | tools/langfuse-test/src/score-run.ts:55 — The common single-generation retry prints "1 generations, 1 keeps_constraints scores". Use singular nouns when the count is one. | noted; did not block |
| [DEV-61](DEV-61.md) | Review 2 on `bf294d2` | nit | tools/langfuse-test/README.md:142 — The scene lookup description implies that --trace always uses the root shot ID. Describe the actual precedence for both targets. Use the experiment item when available, then fall back to the root shot ID and dataset suffix. | noted; did not block |
| [DEV-65](DEV-65.md) | Review 1 on `2361bce` | nit | tools/langfuse-test/src/gemini-text.ts:30 — the dynamic import of geminiText happens inside the timed `call()` of runStep, so the first paid call's recorded latency includes loading the Gemini client; compare-models loads the model before its runs. Do `const { geminiText } = await import(...)` be... | noted; did not block |
| [DEV-65](DEV-65.md) | Review 1 on `2361bce` | nit | tools/langfuse-test/src/compare-models.ts:175 — `scoreItem` falls back to `itemConstraints(itemId, expectedOutput)`, which can throw outside scoreStep's try; it cannot happen while every item was checked in prepareScoring, but wrapping the body of scoreItem in try/catch (counting a failure) would... | noted; did not block |
| [DEV-65](DEV-65.md) | Review 1 on `2361bce` | nit | tools/langfuse-test/src/gemini-text.ts:36 — a failed model call in gemini-text writes no score, while in compare-models a failed call scores false (no output text); a later `score-run --trace` would score the gemini-text one false. Fine, but say it in the README's "Scoring in the run" list. | noted; did not block |
| [DEV-65](DEV-65.md) | Review 2 on `2361bce` | blocker | tools/langfuse-test/src/compare-models.ts:215 — The retry targets the entire session. When a different item throws at line 206, the SDK misses its normal post-task metadata update. That item has neither metadata.dataset_item_id nor root input.shot_id. sessionGenerations.ts:44 aborts the entire re... | fixed; both reviews passed on `9d6930b` |
| [DEV-65](DEV-65.md) | Review 2 on `2361bce` | nit | tools/langfuse-test/README.md:34 — The numbered steps now run gemini-text before a new project has its required scene and config. Point to the dataset and config setup before step 3, including the write flag needed for a missing config. | fixed; both reviews passed on `9d6930b` |
| [DEV-65](DEV-65.md) | Review 1 on `9d6930b` | nit | tools/langfuse-test/README.md:34 — the step `npm run sync-datasets` writes the real `shot-scenes` dataset; a gemini-text `--mock` run needs `LF_DATASET_SUFFIX=-test npm run sync-datasets` instead, which the mock bullet does not say; add the suffixed command to the mock bullet. | noted; did not block |
| [DEV-65](DEV-65.md) | Review 1 on `9d6930b` | nit | tools/langfuse-test/src/compare-models.ts:195 — `compileFor(prompt, item)` still runs before the item span is marked; if it throws, the item span has no dataset_item_id (the item never reached runStep, so no score or row exists, as before). Calling it after the mark would remove the one remaining... | noted; did not block |

## Pull request

The Codex build and test, the final review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
