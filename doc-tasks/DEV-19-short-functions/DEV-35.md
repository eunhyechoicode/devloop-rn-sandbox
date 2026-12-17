<!-- devloop-doc story=DEV-19 task=DEV-35 -->
# DEV-35 · T3 Split the remaining long functions (sync-datasets, gemini-video, runStep); a runStep unit test if it is cheap

Story: [DEV-19](README.md) · Jira: DEV-35

| Item | Value |
|---|---|
| Result | done, both reviews passed on `c833275` |
| Fix rounds | 1 |
| Commits | [`3f480af...c833275`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/3f480af41ca3b7968ea3da3950d76480f95e2a1e...c8332754381bfbc0149d85574c1648db41fc8609) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
`sync-datasets.ts` runs each dataset as steps: description, add or update items, archive removed items, the printed line. `gemini-video.ts` moves the render-video step into `renderVideo`, unchanged apart from two spaces less indentation. `runStep` records the success or the error in its own helper and prints its line after the end.
`generation.ts` no longer starts tracing on import, so `runStep` has a unit test. Every current script loads the tracing setup before its first operation: `smoke.ts` and `compare-models.ts` import `otel.ts` directly, and the Gemini and sync scripts reach it through their `runScript` import; `runScript` is what shuts tracing down. Importing `generation.ts` alone no longer starts tracing: without a configured tracer provider, `generation()` and `runStep()` record no spans.
The new tests check the outcome, the cost, the error identity, the `step` mark and the output stream. They cannot see whether the observation was updated or how often it was ended, because without a tracer provider the spans are no-ops.
Review 2 found two differences, both fixed: `push(...list)`, which throws `RangeError` on a very large change list (now `concat`), and `attrs.metadata` read before the call (now after it). `gemini-text` and `gemini-video` were not run (paid); the `gemini-video.ts` change is one pure move, checked by reading.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`00291a3`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/00291a3d1d91720c5a2438e55290636941362cc7) | PASS | FAIL |
| 2 | [`c833275`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/c8332754381bfbc0149d85574c1648db41fc8609) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-35 — PASS

No non-test function is over 25 lines, behavior matches the base, and runStep has a small test.

Commits: 3f480af..00291a3  ·  Checks: tools/langfuse-test lint, typecheck, npm test (36/36) pass; root npm test (2/2), npm run build pass

- max-lines-per-function (25, skipping blanks and comments) over src reports only the two 27-line test functions.
- Base vs head on the local Langfuse: smoke, --mock -test and scripted steps (success and four kinds of failure) give identical stdout, stderr and observations. sync-datasets on shot-scenes-test: no change, then description + changed item + removed item, then restore, then no change — identical output; the dataset ends as it started. "dataset created" not exercised (read).
- gemini-video.ts, read line by line: the render-video call moved into renderVideo with the same arguments and body. Not run.
- runStep: one success or one error update (a throwing success update still reaches recordError), end once, line after end, same outcome objects. The only shift is that `attrs.metadata` is now read before the call instead of after; no caller changes it.
- compare-models.ts nits done. No earlier test edited.

The load order and the test (your four points):
1. Computed the module evaluation order for every script at base and head. env.ts still loads before every module that reads the environment and before the Langfuse and Gemini clients; smoke and compare-models are unchanged; in gemini-text and gemini-video only the OpenTelemetry start moves later, still during imports via runScript. The new comment matches runScript.ts and trace.ts, which both import otel.
2. env.ts and its position are unchanged, so the early failures are the same. Gemini scripts were checked by reading only.
3. The test passes with LF_TEST_ENV_FILE pointing at a missing file, exits at once, prints nothing of its own, mocks only console through node:test, and checks outcome, printed line and thrown `step`.
4. Cheap in the owner's sense (one import line in smoke, one comment, one small test). The guard lost is narrow: a script without runScript or trace would record nothing, but without runScript's shutdown it would likely have lost its spans anyway. I would take the trade. It would matter for a future paid script that skips both; compare-models has its own recording check.

#### Findings
None.

### Round 1 · Review 2: DEV-35 — FAIL

Two reproducible behavior changes remain. Large sync batches can abort after writes, and runStep reads metadata before the call. Import order and all existing checks passed.

Reviewed 3f480af41ca3b7968ea3da3950d76480f95e2a1e through 00291a3d1d91720c5a2438e55290636941362cc7.

#### Findings
- [blocker] tools/langfuse-test/src/sync-datasets.ts:32-33 — Both changes.push(...batch) calls turn the full batch into positional arguments. With 150,000 removed items returned in pages of 100, the head performed all 150,000 simulated archives then threw RangeError "Maximum call stack size exceeded" before logging or fetching the second dataset. The base printed both summaries and finished. A large add/update batch has the same limit and can prevent archiving. Use changes.concat(await addOrUpdateItems(plan, remote), await archiveRemovedItems(plan.name, remote)) assigned to a new local for printing, or append each change in a loop. Preserve sequential awaits.
- [blocker] tools/langfuse-test/src/lib/observe/generation.ts:35 — Argument evaluation reads attrs.metadata before await call(). The base reads it after success and skips that read on failure. With initial metadata {value: "initial"} and a callback assigning attrs.metadata = {value: "replaced"} before returning, the base success update recorded "replaced" and the head recorded "initial". No current script replaces it, but this changes the exported helper's recording behavior. Restore const stepResult = await call() on its own line, then call recordSuccess(step, attrs.metadata, stepResult).

#### Checks
- Tool lint and typecheck passed. All 36 tests passed with the settings path pointing at a missing file. The 32 prior tests were untouched. Root typecheck, 2/2 Jest tests and both mobile builds passed. Clean tree and git diff --check passed.
- Local Oxlint max-lines-per-function with max 25, skipBlankLines and skipComments enabled examined 58 files. Only readPriceTable.test.ts and compare.test.ts reported one 27-line function apiece. Both DEV-34 nits were fixed. No new production file.
- Simulated sync matched the base for creation, no change, description update, file-order changes, ordered archives, write failure and invalid later datasets. A protected second name or overlong second item ID prevented all API calls. The large-batch test used a local API substitute.
- Compared the render-video generation expression as source after removing leading indentation. Arguments, callback, file save and media handling match. Only the call was extracted. Both paid scripts were examined statically. No model calls or live services were used.

#### Import order
- Both Gemini entry points start with geminiModels importing env.ts. At both revisions settings load before model constants, the Google SDK, Gemini client creation or any Langfuse module. Client construction precedes tracing setup in both versions. The first model request and the first trace happen after setup.
- Base for both scripts, after the Gemini imports, goes through generation to local otel, which loads the Node SDK, Langfuse core via the OTel package, and starts tracing before the tracing package and generation finish loading. At head generation first loads Langfuse tracing and core. Then runScript imports local otel and starts the SDK before trace, the Langfuse client and the script body. Langfuse core still reads log settings after env.ts. The tracing package looks up the provider when starting spans. The video media limit and script settings are still read after env.ts.
- Smoke now imports local otel explicitly first and retains its previous evaluation order. Compare retains the acknowledged early tracing import and log-level exception. No new script uses generation without initialization.
- Isolated virtual settings reproduced the same missing-file, missing-required-value and forbidden suffix errors and the same stripping of shell LANGFUSE_* and GEMINI_* overrides. No real settings were accessed.

#### Test coverage
- In-memory mutations of the new test target confirmed that all four tests still pass with both observation updates removed or with end called twice. Swapping the success and failure streams fails the tests. The tests cover outcomes, costs, error identity, wrapper tagging and console routing. The no-op spans cannot verify recording or end count. The tests exit normally without an exporter.
- Independent instrumented runs matched 18 ordinary cases across revisions, including update payload, billing, timing, exact log line, stream and ordering. An injected success-update failure produced one attempted success update and one error update, then one end before logging. A failing error update still ended once and propagated without logging.

### Round 2 · Review 1: DEV-35 (fix round) — PASS

Both review 2 blockers are fixed and nothing else moved.

Commits: 3f480af..c833275 (fix: 00291a3..c833275)  ·  Checks: tools/langfuse-test lint, typecheck, npm test (36/36) pass; root npm test (2/2), npm run build pass

- sync-datasets.ts push(...list): fixed. `concat` of sequentially awaited arrays; order stays description, file items, archives. No size limit from argument spreading.
- generation.ts metadata read order: fixed. `await call()` is on its own line, so attrs.metadata is read after success and not on failure. One success or one error update, end once, line after end.
- Whole diff 3f480af..c833275 searched again for both kinds of slip: no other spread of an unbounded list into arguments, and no expression now evaluated before an await it used to follow.
- Rerun on the local Langfuse: scripted steps record the same observations as the base; the sync-datasets change-and-restore cycle on shot-scenes-test prints the same as the base and ends as it started.
- No function over 25 lines except the two 27-line test functions; no test edited.
- Not rerun: the large-batch simulation (the fix is clear from the code). No paid script, no --run.

Both blockers were in the diff I passed in round 1; review 1 missed them.

#### Findings
None.

### Round 2 · Review 2: DEV-35 — PASS

Both earlier blockers are resolved. The full task diff preserves behavior in the cases checked, and every production function meets the 25-line limit.

Reviewed 3f480af41ca3b7968ea3da3950d76480f95e2a1e through c8332754381bfbc0149d85574c1648db41fc8609, including the fixes since 00291a3d1d91720c5a2438e55290636941362cc7.

#### Reproductions
- The simulated 150,000-archive sync now completes, prints the full first summary and processes the second dataset. Both complete summaries matched the base. A second run with 150,000 additions followed by 150,000 archives also matched. Each concat takes a single array and the awaits are sequential.
- The callback replaced attrs.metadata during the call. Both revisions recorded the replacement. The success helper now receives metadata after the awaited result, and a rejected call proceeds straight to the error helper.

#### Whole-task checks
- Compared sync creation, changed descriptions, additions, updates, unchanged and archived items, write failure and invalid later files with a local API substitute. All matched. An invalid later ID or protected name stopped the run before any API call. Changes are printed in description, file and archive order.
- Instrumented 18 generation cases and injected update failures. Outcome fields, metadata, usage, billing, error identity, timing and stream matched. Each ordinary step updated once and ended once before logging. A throwing success update led to one error update. A throwing error update propagated after one end and without a log line.
- Inspected both paid scripts statically. The render-video expression, arguments and callback are identical after indentation normalization. No paid script or live model call was run.
- In both Gemini entry points, geminiModels loads env.ts before the Google SDK and Langfuse modules in both revisions. The base starts OpenTelemetry via generation. The head loads Langfuse tracing after settings, then starts OpenTelemetry via runScript before the first trace or model request. The tracing package resolves the provider when starting spans. Smoke imports OpenTelemetry first. Compare retains the acknowledged early SDK log-level read.
- Virtual settings checks reproduced the same missing-file, missing required values and forbidden suffix errors, and the same removal of shell Langfuse and Gemini overrides.
- Both DEV-34 nits are addressed. The exported ModelEntry is imported and loadModel is read once, guarded, then invoked after the tracing check. All 28 simulated dry and mock comparisons matched.
- Local Oxlint max-lines-per-function with max 25 and both skips enabled examined 58 files. Only the two expected 27-line test functions were reported. Tool lint with both existing rules, typecheck and 36/36 tests passed with a nonexistent settings path. All 32 previous tests are unedited. Root typecheck, 2/2 tests, iOS and Android exports and git diff --check passed. Clean working tree.

#### Test limits
The four new tests exited without an exporter. In-memory mutations confirmed they catch swapped console streams but cannot detect missing observation updates or a second end call. The independent observation checks above cover these cases for this review.

#### Findings
None.
