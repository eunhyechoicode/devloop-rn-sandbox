<!-- devloop-doc story=DEV-19 task=DEV-34 -->
# DEV-34 · T2 compare-models.ts reads as a list of named steps

Story: [DEV-19](README.md) · Jira: DEV-34

| Item | Value |
|---|---|
| Result | done, both reviews passed on `3f480af` |
| Fix rounds | 0 |
| Commits | [`aaba3bb...3f480af`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/aaba3bbe85bbeb4bbe9d7bdaba9efc5d6167d13a...3f480af41ca3b7968ea3da3950d76480f95e2a1e) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
`tools/langfuse-test/src/compare-models.ts`: the main function is a short list of named steps: read the arguments, load and check the dataset, plan the run, print the estimate, stop for a dry run, check tracing, run each model, print the summary, check the export, set the exit code.
Data moves as parameters and return values; the shapes shared by several steps are named `RunPlan`, `RunRecords` and `ItemSink`. The dry run, the `--mock` run, the failure path and the error paths gave the same output before and after, once IDs, timings, SDK timestamps and stack frames were masked.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`3f480af`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/3f480af41ca3b7968ea3da3950d76480f95e2a1e) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-34 — PASS

compare-models.ts now reads as named steps, with the same order and the same output as the base.

Commits: aaba3bb..3f480af  ·  Checks: tools/langfuse-test lint, typecheck, npm test (32/32) pass; root npm test (2/2), npm run build pass

- Line by line: a pure move. The only rewrites are `compileFor` replacing the two identical compile expressions and `settings.loadModel` read twice instead of through a local; neither changes behavior. Order is unchanged from the suffix check to the exit code.
- max-lines-per-function (25, skipping blanks and comments): nothing reported. Why-comments stayed with their code.
- Design: no class, registry, module-level mutable state or new file. RunPlan, RunRecords and ItemSink are clear: their doc comments say the steps fill them. Dataset and ExperimentItem are worth their aliases.
- Base vs head on the local Langfuse: dry (with and without -test), --mock -test, the forced-failure run, --mock without suffix, bad suffix, unknown argument and a suffix with no dataset (dry and --mock) gave identical stdout, stderr (timestamps and stack frames aside) and exit codes; the two mock runs recorded identical observations (24 each). No --run, no Gemini script.
- Not exercised: the tracing-off stop (read only).
- isRecord.ts comment now says arrays pass. No test file changed.

#### Findings
- [nit] tools/langfuse-test/src/compare-models.ts:68 — `type ModelEntry = ReturnType<typeof readPriceTable>[number]` re-derives a type that readPriceTable.ts already exports — delete the alias and import `{ readPriceTable, type ModelEntry }`.

### Round 1 · Review 2: DEV-34 — PASS

The named steps preserve observable behavior for the current modes. One nonblocking change to the loader expression is worth reverting for a pure move.

Reviewed aaba3bbe85bbeb4bbe9d7bdaba9efc5d6167d13a through 3f480af41ca3b7968ea3da3950d76480f95e2a1e.

#### Checks
- Only compare-models.ts and the isRecord.ts comment changed. The comment explicitly covers arrays. Tests and project configuration are untouched. The tree is clean and git diff --check passed.
- Tool lint with both rules, typecheck and 32/32 tests passed. Root typecheck, 2/2 tests and Expo iOS and Android builds passed.
- Oxlint max-lines-per-function with max 25 and both skips enabled passed using an external configuration. A control run measured the main callback at 16 lines and the longest function, loadCheckedDataset, at 17.
- Compared both scripts across 28 dry and mock scenarios with in-memory service and tracing substitutes. Event order, stdout and stderr messages, rows, metadata, failure lists, planned pairs, shutdown and exit status matched. No live model calls or paid mode execution.

#### Behavior
- Both versions read the session clock after the checked dataset and prompt arrive, then draw two random bytes before compilation. With a simulated clock spanning midnight, each model timestamp came after loading or the preceding experiment and before that model's experiment. The summary still precedes flush, export diagnostics precede failed-model diagnostics, and exit status is set last.
- Dry runs stopped after the estimate. With tracing off, the loader and all calls were skipped. The mode table is byte-identical. Static inspection confirmed that only the paid loader imports geminiText and the loader is invoked after checkTracingIsOn.
- The original item arrow and runOneItem both return propagateAttributes directly. The installed SDK awaits task(item) inside an async callback and catches a rejected runItem in the worker. A synchronous throw and a rejected promise from propagation produced identical missing-result diagnostics, 11 rows, continued runs and exit 1.
- A billed failure kept all 12 rows and rethrew the original error. Each of four models received a distinct failedCalls array. Only the failing model collected the ID. RunRecords shares rows, run names and planned pairs across models. No new mutable module state or framework.
- compileFor preserves the original prompt.compile expression and receiver at both sites. The dry-stop helper prints the original text and returns undefined. The explanatory comments remain with the relevant steps. Review 1 already noted the redundant ModelEntry alias.

#### Findings
- [nit] tools/langfuse-test/src/compare-models.ts:92-94 — The guard and invocation now read settings.loadModel twice and call it as a method. A regular-function probe confirmed the receiver changes from undefined to settings. The current loaders are arrow functions on plain objects, so this has no observable effect today. For a pure move, restore const loadModel = settings.loadModel before the guard, test that local and call await loadModel() after checkTracingIsOn().
