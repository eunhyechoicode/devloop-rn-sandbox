<!-- devloop-doc story=DEV-8 task=DEV-12 -->
# DEV-12 · T3 compare-models run: one Experiment run per model, one session and tags on all traces

Story: [DEV-8](README.md) · Jira: DEV-12

| Item | Value |
|---|---|
| Result | done, both reviews passed on `72c8116` |
| Fix rounds | 2 |
| Commits | [`7e9b29f...72c8116`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/7e9b29f514ee050e2808ff55035f11f7d9974089...72c811662957a5c6f576cf00efbccd36bb3a5d5d) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
`npm run compare-models` (`src/compare-models.ts`, `src/lib/compare/`) has three modes: dry run (default), `--mock` (needs the suffix, tag `compare-models-mock`) and `--run`. Each model gets one SDK experiment run in one session.
There are no retries: the Gemini client is set to 1 attempt and the runner runs one item at a time. Failed calls, skipped items, and a missing item span or generation in Langfuse (export check) each exit 1. Responses without text keep their usage.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`fb81f2c`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/fb81f2c74b7dfcb1305a19979ef94bb766c68f31) | PASS | FAIL |
| 2 | [`2f0056f`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/2f0056f04adc73db1cc2cfcc2380a1b8dc9c0a19) | PASS | FAIL |
| 3 | [`72c8116`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/72c811662957a5c6f576cf00efbccd36bb3a5d5d) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-12 — PASS

compare-models does what the task asks; tags and stored experiment runs are confirmed on the local server; four nits.

Commits: 7e9b29f..fb81f2c  ·  Exit codes: root npm test, typecheck, build 0; harness npm test (26/26), typecheck, smoke 0; --mock run and dry run 0
No paid call: --run was never passed. Only my test dataset shot-scenes-review1 was used.

#### Confirmed
- Tags: both are on all 24 exported spans, and the server's v2 metrics filtered by each tag plus the session returns 12 generations and 12 item spans (an absent tag returns 0). Session ID and trace name are on every span.
- Experiment runs: the runner writes only OTLP spans with experiment attributes (no dataset-run calls). The server's /api/public/experiments lists the 4 runs, 3 items each, with the test dataset's ID. Only a person can confirm how the UI's Datasets view displays them.
- Paid path (read and probe): one model call per model and scene, runner sequential; a fake 503 endpoint received exactly 1 request, so no retry. After a call returns, the runner and URL lookup do not throw. Failures are counted and set exit 1.
- Modes: dry run only reads (dataset, prompt); --mock needs the suffix; two mode flags, unknown flags or unknown models are refused; a missing dataset says to run sync-datasets.
- Estimate: 1500 output tokens is reasonable for this prompt (two earlier gemini-3.8-flash generations on the local server used 882 and 1054, thinking included). It is not a bound, and nothing is known for the Pro and Gemini 4 models.

#### Findings
- [nit] tools/langfuse-test/src/compare-models.ts:66 — The printed basis does not say that the 1500 tokens include thinking or that no cap exists. — Print "thinking included; an assumption, not a limit".
- [nit] tools/langfuse-test/src/compare-models.ts:74 — Mock traces use real model names, fake token counts and priced costs under the same compare-models tag, so tag-filtered cost views mix them with real ones (only run metadata says mock). — Add "mock" to the run ID.
- [nit] tools/langfuse-test/src/compare-models.ts:108 — Items the SDK runner skips before the task starts are only logged; the exit code stays 0. — Count a model as failed when its rows are fewer than the dataset items.
- [nit] tools/langfuse-test/src/lib/gemini/geminiText.ts:9 — A paid response without text throws before usage is returned, so that call shows ERROR with no tokens or cost. — Keep usage on the error path.

Mock experiment runs from this review remain on the local Langfuse.

### Round 1 · Review 2: DEV-12 — FAIL

Skipped items and lost spans can pass silently. Responses without text lose billable usage.

Head: fb81f2c74b7dfcb1305a19979ef94bb766c68f31

#### Findings
Paths relative to tools/langfuse-test/src/.

- [blocker] compare-models.ts:80-107 — Injected SDK skips before and after the task exited 0. Skipping a whole model left nine calls and no failure. Compare returned itemResults IDs with every planned scene, report missing items separately from calls, name failed models and exit 1.
- [blocker] lib/gemini/geminiText.ts:8-16 — Empty and thinking-only fixtures produced ERROR without usage or cost. Missing candidate counts also dropped known thinking tokens. Extract usage first and carry available counts and costs into both the error span and summary.
- [blocker] lib/langfuse/otel.ts:8-13 — A failed timed export lost 4 of 24 spans. Shutdown exported the remaining 20 and exited 0. Disabled tracing also passed with zero spans. Check tracing before calls and track batch failures through shutdown or verify session completeness. Fail without repeating calls.
- [nit] compare-models.ts:58 — Mock generations mix with real costs under the shared tag. Mark mock sessions and generations explicitly.
- [nit] compare-models.ts:63 — Clarify that 1500 includes thinking and is uncapped.
- [nit] compare-models.ts:76 — Same-second launches can merge experiments. Include milliseconds in the UTC stamp.

#### Checks
Exit 0 for root test (2/2), build, typecheck, diff check and harness ci, test (26/26), typecheck, smoke, dry and isolated mock. Read back four experiments of three items, 12 traces, one prompt version and expected costs. Mock calls followed the estimate, sequential without pacing. Injected task failure named the model, continued, flushed and exited 1. No paid calls.

### Round 2 · Review 1: DEV-12 — PASS

The three blockers and my earlier nits are addressed; no new finding.

Checks (exit 0): root test, typecheck, build; harness test (28/28), typecheck, smoke; --mock run. No paid call.

#### Findings
None.

#### Verified
- Mock run: all 24 spans carry compare-models-mock and the run ID; the server's metrics filter agrees, and finds none under compare-models. By reading, --run tags compare-models and the run ID.
- Export loss (spans dropped by a local proxy): "0 in Langfuse", exit 1. OTEL_SDK_DISABLED=true stops before any call.
- Skipped items and usage on an empty response: read, plus the unit tests. gemini-text and gemini-video share geminiText; their success path is unchanged except that thinking-only usage is now counted.

### Round 2 · Review 2: DEV-12 — FAIL

A missing experiment item still passes when all generations arrive.
Checks exited 0 on 2f0056f0. Root test (2/2), build, typecheck, diff check. Harness ci, test (28/28), typecheck, smoke, dry and isolated mock (4 x 3 confirmed).

- [blocker] src/compare-models.ts:129 — Dropping one experiment-item-run span gave three generations but only two dataset items, exit 0. Verify each generation has its experiment parent in the same trace. Fail on missing pairs without repeating calls.
- [nit] src/lib/compare/runEachModel.ts:14 — A post-task skip says "never ran" despite a completed call. Say "missing result".
- [nit] src/compare-models.ts:110 — A throwing end hook erased known usage from the summary. Fall back to row.usage when the error lacks usage.

Injected skips, task and model failures, disabled tracing and four lost spans each exited 1. Empty and thinking-only replies retained usage and cost. Mock only.

### Round 3 · Review 1: DEV-12 — PASS

A dropped item span or generation is now reported and exits 1; no new finding.

Checks (exit 0): root test, typecheck, build; harness test (28/28), typecheck, smoke; --mock run. No paid call.

#### Findings
None.

#### Verified
- Full mock run passes the export check against the local server (12 pairs).
- A local proxy dropping one item span, then one generation: each names the model and item, exit 1.

### Round 3 · Review 2: DEV-12 — PASS

Both span drops now name the missing pair and exit 1 without repeating calls.
Checks exited 0 on 72c81166. Root test (2/2), build, typecheck, diff check. Harness ci, test (28/28), typecheck, smoke, dry and isolated mock.
- [nit] src/lib/compare/verifyExport.ts:24 — A failed task can leave the parent without run metadata. Say "no matching item span" since all six spans arrived in the hook test.

Read back four experiments and 12 unique pairs on one prompt version. Skips and a throwing end hook exited 1. Usage and cost survived. Mock only.
