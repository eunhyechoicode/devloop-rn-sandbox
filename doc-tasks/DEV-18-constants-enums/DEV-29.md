<!-- devloop-doc story=DEV-18 task=DEV-29 -->
# DEV-29 · T2 CompareMode enum, one per-mode settings table, CLI flags defined once

Story: [DEV-18](README.md) · Jira: DEV-29

| Item | Value |
|---|---|
| Result | done, both reviews passed on `013ba56` |
| Fix rounds | 0 |
| Commits | [`c165c7a...013ba56`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/c165c7aad3f3c6b69f071609b148d751d94c627c...013ba56135344b4f01126550654ae89699637867) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
`parseCompareArgs.ts`: the `CompareMode` enum ("dry", "mock", "run") and the `CompareFlag` enum ("--mock", "--run", "--models"). The parser, `USAGE` and the error texts are built from them, and the texts are byte-identical.
`compare-models.ts`: a plain `MODE_SETTINGS` record local to the file (requiresSuffix, runIdPrefix, tag, loadModel). It replaces every `mode === ...` check. A dry run is the entry without `loadModel`. Only the run entry imports geminiText lazily, so dry and mock never load the Gemini client.
New `src/sampleShot.ts` holds `SCENE` and `SHOT_ID` ("sh012", that scene's id in datasets/shot-scenes.yaml), shared by gemini-text and gemini-video. Dry, mock and error-path output were identical before and after against the local Langfuse.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`013ba56`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/013ba56135344b4f01126550654ae89699637867) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-29 — PASS

The mode and flag enums, the per-mode table and the shared sample shot are in place, and output matches the base.

Commits: c165c7a..013ba56  ·  Checks: tools/langfuse-test lint, typecheck, npm test (31/31) pass; root npm test (2/2), npm run build pass

- Table entries equal the old conditions: suffix required for mock only; run ID prefix `compare-mock-` and tag `compare-models-mock` for mock, `compare-` / `compare-models` for dry and run; mock model for mock, lazy Gemini import for run; dry has no loader and returns after the estimate, as before. The missing loadModel is documented on the field and reads clearly.
- No comparison against a mode value is left in compare-models.ts. Gemini is imported only inside the run loader.
- Flags are defined once; usage and error texts are unchanged. SCENE and SHOT_ID values are unchanged. No test file changed.
- Local Langfuse, base vs head: dry (with and without LF_DATASET_SUFFIX=-test), `--mock` with the suffix, `--mock` without it, `--bogus` and `--mock --run` give identical output apart from run IDs, timings and stack-trace paths/line numbers. No `--run`, no Gemini script, no paid call. The two mock comparisons wrote traces to the local shot-scenes-test dataset.

#### Findings
None.

### Round 1 · Review 2: DEV-29 — PASS

The mode table preserves the original branches. All nine isolated script comparisons matched the base.

Reviewed c165c7aad3f3c6b69f071609b148d751d94c627c through 013ba56135344b4f01126550654ae89699637867.

#### Checks
- A TypeScript scan found the six mode and flag literals only in their enum definitions. No mode comparison remains in compare-models.ts. The local record preserves all three suffix policies, prefixes, tags and caller choices.
- Compared parser results and full error messages on 2,801 argument lists against the base. All matched.
- Compared nine isolated scenarios with fixed time and randomness, simulated Langfuse and tracing, and blocked Gemini imports. Dry runs, mock runs, model subsets, absent and empty suffixes, disabled tracing and an invalid flag produced identical output and event sequences. Dry stopped before the tracing probe. Neither dry nor mock attempted to load Gemini.
- Inspected the paid path statically. Only the run loader imports Gemini, after the tracing check. Both sample script inputs match the shared SCENE and SHOT_ID values exactly. No live service, Gemini script or paid model was invoked.
- No test changes. tools/langfuse-test passed lint, typecheck and all 31 tests. Root passed typecheck, both tests and iOS and Android builds. git diff --check passed. Working tree clean.

#### Findings
None.
