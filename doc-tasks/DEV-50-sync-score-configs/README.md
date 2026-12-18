<!-- devloop-doc story=DEV-50 pr=15 tasks=2 -->
# DEV-50 · Create Langfuse score configs from code (sync-score-configs) instead of the UI

| Item | Value |
|---|---|
| Jira | DEV-50 |
| Pull request | [#15](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/15) |
| Branch | `story/DEV-50-sync-score-configs` |
| Base commit | [`46a4b8c`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/46a4b8c86259c9a074b912166f8073863fd73ffe) |
| Started | 2026-12-18 04:43:41 UTC |
| Sub-tasks | 2 |
| Team | Claude Fable 5.2 (conductor, final review) · Claude Opus 5.5 (developer) · Claude Sonnet 5.5 (review 1) · GPT-6.3-Astra (review 2, build and test) |

## Why

Score configs such as human_quality were created by hand in the Langfuse UI. A definition file and a command make the setup repeatable and reviewable.

## Acceptance criteria

- A definition file lists keeps_constraints (BOOLEAN) and human_quality (NUMERIC, minimum 1, maximum 5, short English description)
- npm run sync-score-configs is a dry run by default; with --run it creates only the configs that are missing
- An existing config with the same name and the same settings is skipped
- An existing config with the same name but different settings ends with an error and changes nothing
- Tests use an injected fetcher and no network; lint, typecheck and tests pass
- The README's UI steps for human_quality are replaced by the command
- No model calls and nothing written to Langfuse during the loop

## Sub-tasks

| Sub-task | Summary | Done by | Last commit | Fix rounds | Review 1 | Review 2 |
|---|---|---|---|---|---|---|
| [DEV-51](DEV-51.md) | Score config definitions and the sync plan: create when missing, skip when equal, error on a mismatch | AI | [`d901c38`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/d901c387ae60786a3ca758a404cbca206346415a) | 0 | PASS | PASS |
| [DEV-52](DEV-52.md) | npm run sync-score-configs (dry run by default, --run creates) and the README | AI | [`04f6cfc`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/04f6cfc3acac8dcb973781f3e800f0463286c435) | 0 | PASS | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-51](DEV-51.md) | Review 1 on `d901c38` | nit | tools/langfuse-test/src/lib/scoreConfigs/syncScoreConfigs.ts:19 — a create failure part-way (the second create rejected after the first succeeded) reaches the caller as the client's raw error, with no word on which config was already created; a re-run is safe, but wrap the loop and say "created:... | noted; did not block |
| [DEV-51](DEV-51.md) | Review 1 on `d901c38` | nit | tools/langfuse-test/src/lib/scoreConfigs/readScoreConfigFile.ts:23 — the client documents that a name has at most 80 characters and only letters, numbers, underscores, spaces, periods, parentheses and hyphens; the reader does not check it, so a bad name fails at the create call, after earlier con... | noted; did not block |
| [DEV-51](DEV-51.md) | Review 1 on `d901c38` | nit | tools/langfuse-test/src/lib/scoreConfigs/planScoreConfigs.ts:33 and readScoreConfigFile.ts:21 — presentNotes and parseConfig sit in the same file as their caller; the repo's one-function-per-file rule would put them in their own files (small move, no logic change). | noted; did not block |
| [DEV-51](DEV-51.md) | Review 1 on `d901c38` | nit | tools/langfuse-test/src/lib/scoreConfigs/fakeScoreConfigsApi.ts:1 — a test helper in the production source tree; fine for now, or name it `*.testHelper.ts`/move next to the tests if the repo has a convention. | noted; did not block |
| [DEV-51](DEV-51.md) | Review 2 on `d901c38` | nit | tools/langfuse-test/src/lib/scoreConfigs/fetchScoreConfigs.ts:14 — The server counts raw rows in totalItems but can omit invalid stored configs from data. A fake with totalItems 1 and no returned rows produced two create actions. An omitted matching name could therefore be duplicated. The live li... | noted; did not block |
| [DEV-52](DEV-52.md) | Review 1 on `04f6cfc` | nit | tools/langfuse-test/src/sync-score-configs.ts:28 — in a plan with a mismatch the dry run still prints `keeps_constraints: would create`, yet a --run would create nothing; print `would create (not while a mismatch remains)` when any entry is a mismatch, or move the mismatch line first. | noted; did not block |
| [DEV-52](DEV-52.md) | Review 1 on `04f6cfc` | nit | tools/langfuse-test/README.md:161 — "The configs show in the project settings, under score configs" names a menu label that was not checked in the UI; word it as a place to look ("in the project settings, find the score configs"). | noted; did not block |
| [DEV-52](DEV-52.md) | Review 1 on `04f6cfc` | nit | tools/langfuse-test/src/lib/scoreConfigs/readScoreConfigFile.ts:29 — `!name.trim()` is now covered by the regex only when the name is blank spaces (a name of spaces passes the regex); keep it, but the error text says "1 to 80 letters ..." for a blank name too, which is acceptable. | noted; did not block |
| [DEV-52](DEV-52.md) | Review 2 on `04f6cfc` | nit | tools/langfuse-test/src/sync-score-configs.ts:27 — On a mixed dry run stdout says “would create” while the final explanation that nothing was written goes to stderr. The mismatch line, nonzero exit and README make this nonblocking. I would clarify it now if editing the output. Use “would create a... | noted; did not block |
| [DEV-52](DEV-52.md) | Review 2 on `04f6cfc` | nit | tools/langfuse-test/src/lib/scoreConfigs/readScoreConfigFile.ts:11 — The name regex accepts ASCII letters and digits. The [server rule](https://github.com/langfuse/langfuse/blob/v4.98.0/packages/shared/src/domain/score-configs.ts#L10-L19) accepts Unicode letters and numbers. Both shipped names pa... | noted; did not block |

## Pull request

The Codex build and test, the final review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
