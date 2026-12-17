<!-- devloop-doc story=DEV-18 task=DEV-30 -->
# DEV-30 · T3 Langfuse strings and environment variable names defined once

Story: [DEV-18](README.md) · Jira: DEV-30

| Item | Value |
|---|---|
| Result | done, both reviews passed on `5c6d727` |
| Fix rounds | 0 |
| Commits | [`013ba56...5c6d727`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/013ba56135344b4f01126550654ae89699637867...5c6d72735313107ccc95b364f233cc61d07d4c80) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
Langfuse values: the `PromptLabel` enum in `src/lib/prompts/PromptLabel.ts` (findLatestPrompt, isSamePrompt, getPrompt, compare-models), the local `DatasetItemStatus` enum in `sync-datasets.ts`, and the local `ITEM_SPAN_NAME` and `GENERATION_TYPE` in `verifyExport.ts`.
Env names used by several files: `DATASET_SUFFIX_ENV` in `src/lib/datasets/datasetSuffixEnv.ts` (sync-datasets, compare-models, env.ts, serverDatasetName) and `GEMINI_API_KEY_ENV` in `src/lib/gemini/geminiApiKeyEnv.ts` (env.ts, gemini.ts). `MAX_BYTES_ENV` is local in `mediaField.ts`. Names read once in one file stay as they are.
`smoke.ts` uses `SHOT_ID`; its shortened scene text is unchanged. src/lib/observe/ was not touched. Error texts are byte-identical, checked with real output, including sync-prompts after a read-only check.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`5c6d727`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/5c6d72735313107ccc95b364f233cc61d07d4c80) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-30 — PASS

The Langfuse values and shared env names are each defined once and used by name, with identical behavior in the free runs.

Commits: 013ba56..5c6d727  ·  Checks: tools/langfuse-test lint, typecheck, npm test (31/31) pass; root npm test (2/2), npm run build pass

- Placement is right: PromptLabel.ts (4 users), datasetSuffixEnv.ts (env, serverDatasetName, sync-datasets, compare-models) and geminiApiKeyEnv.ts (env, gemini) are shared pure constants; single-file values stay in their file. LF_MEDIA_MAX_BYTES has a file constant; env names read once are unchanged.
- The new files have no imports or side effects; serverDatasetName.ts imports fine with a missing settings file, so it does not load env.ts.
- No literal of these values remains in code outside its definition (comments only). src/lib/observe/ and test files unchanged.
- Base vs head, identical output apart from run IDs, timings and paths: env-file suffix refusal, missing GEMINI_API_KEY, bad LF_MEDIA_MAX_BYTES, bad suffix, sync-datasets -test, dry run, --mock with and without the suffix. No --run, no Gemini call. The sync and mock runs used the local shot-scenes-test dataset.

#### Findings
- [nit] tools/langfuse-test/src/sampleShot.ts:1 — the comment says the shot is what gemini-text and gemini-video run on, but smoke.ts now uses SHOT_ID too — say "the sample shot of the smoke and Gemini scripts".

### Round 1 · Review 2: DEV-30 — PASS

Each targeted string has one production definition. API payloads and messages matched the base.

Reviewed 013ba56135344b4f01126550654ae89699637867 through 5c6d72735313107ccc95b364f233cc61d07d4c80.

#### Checks
- The TypeScript scan found the two observation values, both dataset statuses, both prompt labels, the three repeated environment names and the sample shot ID only at their definitions. Single-file values stay local. The smoke script still uses the shortened scene. No changes to tests or src/lib/observe/.
- Imported serverDatasetName and the three new modules with a nonexistent settings path and guarded module resolution. None loaded settings or initialized a client.
- Compared 41 results, messages, API payloads and log entries with the base using in-memory settings and simulated services. Covered dataset suffix errors and collisions, key handling, media size boundaries, prompt label defaults and overrides, and dataset creation, restoration, skipping and archiving. All matched.
- Nine isolated dry, mock and error scenarios also matched, including printed lines and staging prompt requests. No live service or paid model calls.
- Tool lint, typecheck and tests (31/31) passed. Root typecheck, tests (2/2) and iOS and Android builds passed. git diff --check passed. Working tree clean.

#### Findings
No additional findings.
