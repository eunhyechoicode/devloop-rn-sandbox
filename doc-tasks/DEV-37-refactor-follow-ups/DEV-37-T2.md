<!-- devloop-doc story=DEV-37 task=DEV-37-T2 -->
# DEV-37-T2 · A failed summary row when runStep itself fails mid-run

Story: [DEV-37](README.md) · Jira: DEV-37-T2

| Item | Value |
|---|---|
| Result | done, both reviews passed on `61a90ba` |
| Fix rounds | 1 |
| Commits | [`1765f1b...61a90ba`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/1765f1b6aa70bb3cb224671ebbaf96b1d0d049f4...61a90ba6b42f1b8c5cda2d1e160c34b3c50a7d99) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
`tools/langfuse-test/src/lib/compare/missingCallRows.ts` (new) returns a failed row for each scene that reached `runStep` and has no row of that model. `compare-models.ts` records the scene just before it calls `runStep` and adds the rows after the model's experiment run, so they come after that model's other rows. An item the runner skipped, or one that failed before `runStep`, gets no row, as before. If the whole experiment run of a model rejects, no failed rows are added for that model; the rows its items already reported stay.
The row's time, tokens and cost show `n/a` (a row's `ms` is now optional), and its error reads "no outcome: the step failed before it could report"; the row counts as a failed call in the model's TOTAL line, and the TOTAL cost shows "(partial)" when another row of that model has a cost, otherwise `n/a`. The item is still reported as "missing a result" and the script still exits 1; it is not counted in `failedCalls`.
The unit tests cover the helper and the pinned summary lines. The wiring in compare-models (which scenes it passes) is not covered by an automated test; it was checked by `--mock` runs with throwaway faults: a rejected `runStep` gave the failed row, and a throw before `runStep` gave the same output as the base, apart from run ids, times and stamps.
One fix round: review 2 failed `76b875a` because every planned scene was passed instead of the attempted ones.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`76b875a`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/76b875a3dbfc526e853d28d9aa996693a1ca03a6) | PASS | FAIL |
| 2 | [`61a90ba`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/61a90ba6b42f1b8c5cda2d1e160c34b3c50a7d99) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-37-T2 — PASS

An item whose step rejects now gets one failed row; normal runs and ordinary failures print as before.

Commits: 1765f1b..76b875a  ·  Checks: tools/langfuse-test lint, typecheck, npm test (38/38) pass; root npm test (2/2), npm run build pass

- Base vs head --mock -test on the local Langfuse, with failures injected into a scratch copy of generation.ts (not committed):
  - no injection and one ordinary failed call per model: same stdout, stderr (apart from log timestamps) and exit code.
  - one rejected step per model: the only difference is one n/a row per model and its TOTAL line ("3 calls, 1 failed", cost "(partial)"); "missing a result" and exit 1 stay.
  - every step rejected: 12 n/a rows, TOTAL "3 calls, 3 failed | in 0 | out 0 | n/a".
- Key model + scene: scene is the shot id; readDatasetFiles rejects duplicate or missing ids, and loadCheckedDataset requires the server's items (with metadata) to match the file, so it is unique and present per item. parseCompareArgs removes a repeated model; the model filter keeps earlier models' rows from hiding one.
- Failed row has no ms, usage or cost. No try/catch, wrapper or framework added. Existing tests unchanged apart from the import line; the two new tests cover the listed cases and pin the printed lines.
- Note, no change asked: the added rows come after that model's other rows, not at the scene's position; and if runExperiment as a whole rejects, no rows are added, which is outside this task.
- No paid call, no --run.

#### Findings
None.

### Round 1 · Review 2: DEV-37-T2 — FAIL

Rejected steps get the requested rows. The same logic also counts skipped items as failed calls even when runStep was never invoked.

Reviewed 1765f1b6aa70bb3cb224671ebbaf96b1d0d049f4 through 76b875a3dbfc526e853d28d9aa996693a1ca03a6.

#### Findings
- [blocker] tools/langfuse-test/src/compare-models.ts:185 — Passing dataset.items.map(sceneOf) makes every planned item without a row look like a rejected runStep. The SDK catches errors around the whole runItem, including setup before task(item). I reproduced this with a skipped item and with propagateAttributes throwing before the callback. In a three-item model only two steps ran. Base reported 2 calls, 0 failed and $0.240000. Head reported 3 calls, 1 failed and $0.240000 (partial), plus a false step-failure row. Both correctly reported the missing result and exited 1. With a skipped model that returned empty results, head reported three failed calls for zero attempts. Track scenes per model in ItemSink immediately before invoking runStep and pass those attempted scenes to missingCallRows. Keep the full planned list for missing-result and export checks. Add a regression case distinguishing a skipped item from a rejected step. No catch or wrapper is needed.

#### Checks
- 21 simulated scenarios compared both revisions using their respective summary implementations, deterministic time and random bytes, and local service substitutes. Normal runs, ordinary billed failures, reversed item order, repeated model arguments and a throw after row insertion matched exactly. A row already pushed was never duplicated. All diagnostics and exit statuses matched.
- Single, mixed, last-model and all-step rejections produced exactly one additional row per rejected step after that model's other rows. The rows have only model, scene and error. Time, usage and cost display as n/a. Partial totals retain the reported amounts. All missing gives zero summed known tokens and n/a cost. A rejected whole experiment bypasses the post-run logic, outside this task.
- The key is sound for validated inputs. The reader requires unique IDs. The server check compares complete item data including shot_id and rejected missing or duplicate shot IDs before calls. The CLI deduplicates models. A row from another model never hides the missing one.
- The two new tests cover the planned cases and pin mixed summary strings. All seven prior test statements in the edited file are byte-identical. Existing skipped-item accounting tests exercise runEachModel separately and cannot detect this integration issue.
- Tool lint passed with three rules across 61 files, typecheck passed and 38/38 tests passed. Root typecheck, 2/2 tests and iOS and Android builds passed. Git diff --check passed. No paid or live model calls. No new catch, wrapper or framework.

### Round 2 · Review 1: DEV-37-T2 (after fix) — PASS

The review 2 blocker is fixed: only an item that reached runStep can get a failed row.

Commits: 1765f1b..61a90ba (fix: 76b875a..61a90ba)  ·  Checks: tools/langfuse-test lint, typecheck, npm test (39/39) pass; root npm test (2/2), npm run build pass

- Fixed: attemptedScenes is pushed right before runStep, with nothing in between that can throw; setup before it (compileFor, sceneOf, attrs, the runner's own setup) records nothing. Planned lists unchanged.
- Base vs head --mock -test on the local Langfuse, failures injected into scratch copies (not committed), stdout and stderr compared apart from run ids and timings, exit codes equal:
  - none, ordinary failed call, one skipped item, all items skipped: identical.
  - rejected step, all steps rejected, skip plus reject: the only difference is one n/a row per rejected step and the TOTAL lines that count it; the skipped item gets no row.
- A pushed row is never duplicated (missingCallRows drops reported scenes; the runner does not retry). Existing tests unchanged.
- No paid call, no --run.
- Review 1 passed 76b875a and missed this blocker: I did not test an item that fails before runStep.

#### Findings
- [nit] tools/langfuse-test/src/lib/compare/compare.test.ts:157 — the new test hands missingCallRows the attempted list itself, so it would also pass at 76b875a; it cannot catch compare-models passing the planned scenes again — narrow the test name to what it checks, or cover the wiring later if the per-item function moves out of the entry script.

### Round 2 · Review 2: DEV-37-T2 — PASS

The earlier blocker is resolved. Only attempts that reach runStep and lack a row receive a failed row. The test coverage nit is nonblocking.

Reviewed 1765f1b6aa70bb3cb224671ebbaf96b1d0d049f4 through 61a90ba6b42f1b8c5cda2d1e160c34b3c50a7d99, including the fix since 76b875a3dbfc526e853d28d9aa996693a1ca03a6.

#### Checks
- The per-model sink records the scene immediately before runStep, after propagation, compilation and scene extraction. Both planned lists remain intact. Existing rows of the same model and scene suppress duplicates. No new catch, wrapper, framework or unrelated changes.
- Replayed 21 simulated scenarios against the base using local service and tracing substitutes. Normal, ordinary billed failure, pre-step failure, skipped item, skipped model, reversed order, repeated model and post-row throw cases matched. Single, mixed and all-step rejections added exactly the expected failed rows and revised totals. The missing-result diagnostics and exit code 1 were preserved.
- Ran the actual comparison callbacks across 216 combinations of success, skip, rejected step, ordinary failure, setup failure and throw after a row, with a second model sharing the scenes. All 125 combinations without step rejection matched the base completely. The 91 others added exactly one row per rejection. Existing rows, plans, diagnostics and exit status matched. In a success/reject/skip run, the earlier head wrongly added sh021 and sh034. This head added only sh021.
- A missing-outcome row has no time, usage or cost. Existing reported charges still count. Mixed totals show partial cost and all-rejected totals show n/a. Added rows follow that model's reported rows. A whole experiment rejection remains outside the post-experiment path.
- All seven original compare test statements and both tests added before the fix are byte-identical. Tool lint passed with three rules over 61 files, typecheck passed and 39/39 tests passed. Root typecheck, 2/2 tests and both mobile builds passed. Clean tree and git diff --check passed. No model calls or live services.

#### Findings
- [nit] tools/langfuse-test/src/lib/compare/compare.test.ts:157 — The test supplies attemptedScenes directly and never imports the entry script. I ran it with both helpers from 76b875a3 and it passed. It documents the helper contract but cannot catch a caller passing all planned scenes. This is nonblocking because the requested helper cases are covered and independent integration checks distinguished the two heads. A future integration test should drive one success, one rejection and one skip through the actual item and model functions and expect two rows and one failed call in the total.
