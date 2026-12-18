<!-- devloop-doc story=DEV-58 task=DEV-65 -->
# DEV-65 · Score step in the run: gemini-text and compare-models score each text generation right after it is made

Story: [DEV-58](README.md) · Jira: DEV-65

| Item | Value |
|---|---|
| Result | done, both reviews passed on `9d6930b` |
| Fix rounds | 1 |
| Commits | [`bf294d2...9d6930b`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/bf294d2de500fac1bfc2d51b60344a8aa47b529f...9d6930bf9c569d79e112f8edb243d4292233aac5) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
- `runStep` starts each generation with one explicit start time, and its outcome carries the observation ID, trace ID and that start time. It still makes one model call and does no scoring.
- `scoreStep` and `scoreOutcome` write the same score ID, timestamp and config link as `score-run`. A failed model call is scored false (no output). A failed score or write is printed with the retry command and makes the exit non-zero at the end. Nothing is thrown.
- compare-models and gemini-text look up the score config and the scene constraints before the first model call, and score right after each text generation. gemini-text gained `--mock`, which shares the mock text with compare-models and needs the dataset suffix.
- Review leftovers: singular nouns in score-run, README wording.
- Fix round: the compare-models item task (now `scoredItemTask`) sets `dataset_item_id` and `experiment_run_name` on its item span before anything can fail. The runner sets them only after a task succeeds, so a failed model call had left a span that the export check and the session retry could not use. gemini-text also scores a failed call before it rethrows the error. The Gemini client loads before the trace. A missing constraints entry is a failed score step. README setup steps come before gemini-text.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`2361bce`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/2361bce41a3e54b6c264d2ac10134336200bc560) | PASS | FAIL |
| 2 | [`9d6930b`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/9d6930bf9c569d79e112f8edb243d4292233aac5) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-65 — PASS

Both scripts score each text right after its one model call, a failed score step cannot reach the model call, the export check, the summary or the flush, and a GET check of the newest mock sessions shows the in-run scores equal what score-run writes; nits only.

Commits: bf294d2..2361bce  ·  Checks: tools/langfuse-test lint PASS, typecheck PASS, test PASS (96/96); GET only: no --run, no --mock run, no write, no model call

#### Verified by GET on the newest mock sessions (IDs replaced here)
- compare-models mock session: 12 generations, 12 scores, every one fully matching: score ID = `<observation ID>-keeps_constraints`, score timestamp = the observation's startTime to the millisecond, score environment = the observation's (`sdk-experiment`), linked to a config ID. Observation durations are 0 to 3 ms (mock), never negative.
- gemini-text mock session: 1 generation, 1 score, the same four equalities (environment `development`).
- This confirms for both environments that the span attribute / `LANGFUSE_TRACING_ENVIRONMENT` fallback in GenerationRef gives the value score-run reads back, so a later score-run rewrites the same score.

#### Paid paths, read line by line
- runStep: still one `call()`; the outcome gains `generation` (observationId, traceId, startTime, environment) on success and on error; `generation()` is `stepValue(await runStep(...))`, same value and same `step`-tagged error as before; gemini-video and smoke are untouched (the diff does not touch them).
- Explicit start time: `new Date()` before `startObservation`, passed as `startTime`; `started` for the latency is that Date's millisecond value, so `ms` is end minus the same start. Observations are created in the same order; the measured mock durations are consistent.
- compare-models: `prepareScoring` (config lookup, then every item's constraints checked) runs after the dry-run return and before `checkTracingIsOn` and before `loadModel()`, so with `--run` or `--mock` a missing config or bad constraints throws before any model call (by reading; nothing was run). The plain dry run returns before it and writes nothing, as before. `scoreItem` runs once after `runStep`, before the row is pushed; scoreStep catches every error, so nothing is thrown into the task, the item's output is kept, and no second model call exists in the code. Failures are counted and `setExitCode` runs after the summary and the export check; shutdown stays in runScript's `finally`.
- gemini-text: the config and the item's constraints are fetched before `trace()` and before getPrompt or the model, so a missing one stops first. One `runStep`, then `stepValue` (a failed call still throws as before, with no score), then scoreStep; a failed step prints the error and the retry command (with the suffix prefix when set) and sets exit code 1 inside the trace, which then ends normally.
- Mock flag: `parseTextArgs` accepts no argument (paid) or exactly `--mock`; anything else, including `--mock --mock`, is refused with the usage before any call; the mock needs LF_DATASET_SUFFIX (tested) and uses the shared `mockText` (compare-models imports the same one), the tag `gemini-text-mock` and a `gemini-text-mock-...` session. A suffix alone does not switch to the mock.
- Skipped generations (rule = skip) write nothing (tested); a false score is a `Scored` result, not a failure; scoreStep tests cover pass, fail, skip and a rejected write.

#### Budget
365 added, 83 removed (448) against about 330. About 110 lines are tests, about 115 the new shared modules the task asked for (scoreStep, GenerationRef, mockText, parseTextArgs, datasetSuffix, sceneDatasetName, fetchItemConstraints), 40 are README. Justified.

#### Findings
- [nit] tools/langfuse-test/src/gemini-text.ts:30 — the dynamic import of geminiText happens inside the timed `call()` of runStep, so the first paid call's recorded latency includes loading the Gemini client; compare-models loads the model before its runs. Do `const { geminiText } = await import(...)` before `trace(...)` (after the config and constraints lookups) and pass `geminiText` as `callModel`.
- [nit] tools/langfuse-test/src/compare-models.ts:175 — `scoreItem` falls back to `itemConstraints(itemId, expectedOutput)`, which can throw outside scoreStep's try; it cannot happen while every item was checked in prepareScoring, but wrapping the body of scoreItem in try/catch (counting a failure) would keep "never throws" true by construction.
- [nit] tools/langfuse-test/src/gemini-text.ts:36 — a failed model call in gemini-text writes no score, while in compare-models a failed call scores false (no output text); a later `score-run --trace` would score the gemini-text one false. Fine, but say it in the README's "Scoring in the run" list.

### Round 1 · Review 2: DEV-65 — FAIL

One blocker. A failed model call can prevent the printed session retry from recovering a different item's successful text after a score write fails.

#### Findings

- [blocker] tools/langfuse-test/src/compare-models.ts:215 — The retry targets the entire session. When a different item throws at line 206, the SDK misses its normal post-task metadata update. That item has neither metadata.dataset_item_id nor root input.shot_id. sessionGenerations.ts:44 aborts the entire retry before any score is written. Preserve dataset_item_id and experiment_run_name on the active experiment item span before the task can throw, keep the model error, and add a mixed-failure regression test. Printing a trace retry for the successful draft also isolates that draft, but leaves the failed item's session lookup and export check broken.
- [nit] tools/langfuse-test/README.md:34 — The numbered steps now run gemini-text before a new project has its required scene and config. Point to the dataset and config setup before step 3, including the write flag needed for a missing config.

#### Reproduction and control

- Ran the actual compare-models entry with the installed Langfuse experiment runner, real tracing and an in-memory exporter. Blocked sockets and fetch. Replaced the API and model transport with local fixtures. Made the first score request throw after a successful draft, then returned an empty response on the second model request. The runner kept 11 outputs and counted just one model failure. It finished all 12 attempts. The export check flagged one missing item span.
- Captured all 24 exported spans. The failed parent had the separate experiment item attribute but lacked the observation metadata fields dataset_item_id and experiment_run_name and the root shot input. The installed client's dist/index.mjs calls task(item) at line 671 and only after it resolves sets the metadata at lines 673–692. Langfuse 4.98.0 [processes observation metadata](https://github.com/langfuse/langfuse/blob/v4.98.0/packages/shared/src/server/otel/OtelIngestionProcessor.ts#L510-L526) separately from [experiment fields](https://github.com/langfuse/langfuse/blob/v4.98.0/packages/shared/src/server/otel/OtelIngestionProcessor.ts#L4084-L4096). Its [read projection](https://github.com/langfuse/langfuse/blob/v4.98.0/packages/shared/src/server/repositories/events-selects.ts#L659-L673) keeps them separate.
- Replayed the printed retry arguments through the actual score-run module with those spans mapped to offline observations. The session retry exited 1 with “no experiment item span and no shot_id” and zero captured writes. Retrying just the first trace exited 0 with the exact original score body.
- In a control, the test harness called updateActiveObservation with the item ID and experiment run name on the active item span before invoking the task. The runner still counted the one failed call. Export passed. The session retry exited 0 and all 12 captured bodies matched, including the false score for the empty response. No product code changed. This is an offline reproduction, with no live failure injection.

#### Other checks

- Reviewed bf294d2de500fac1bfc2d51b60344a8aa47b529f..2361bce41a3e54b6c264d2ac10134336200bc560 and the first review. Clean tree and git diff --check passed. Root npm test passed 2/2 with a Watchman recrawl warning. Root typecheck and iOS and Android exports passed. Tool lint, typecheck and 96/96 tests passed.
- Both paid branches ran offline against fakes. For thrown score errors and rejected response bodies, gemini-text kept its draft and normal trace status, printed the retry, finished shutdown and exited 1. Compare-models made 12 distinct fake requests and attempted 12 scores. All 12 outputs reached the runner, the summary showed zero failed calls for every model, then flush and export finished before the score failure count and exit 1. A failure only on the first score also let all remaining items finish. No retry of the model and no score read-back in either entry.
- A missing config, missing scene or invalid constraints stopped both scripts with exit 1, zero model requests and zero score attempts. False verdicts alone exited 0. Offline mock branches needed a suffix, made zero model requests and used mock tags and sessions. Config lookup ran once per scoring run.
- Replayed retry arguments offline with no suffix, -test and -qa-23. The trace command carries the shell assignment when needed. Session retry gets the suffixed ID from each experiment item, so it works without the prefix when item metadata is present. Both retries reproduced the full original score bodies on successful model outputs.
- Live regression checks were local GET only. The session dry run matched all 12 previous items, observations, verdicts and comments, with 8 passes and 4 failures. Plain compare-models stopped after the 4 by 3 estimate with exit 0 and no score lookup. No live writes, real model calls or live mock runs. gemini-video and smoke are unchanged and still use the unscored generation wrapper.

#### First review questions

- The fallback at compare-models.ts:213 is unreachable from current input. The checked dataset matches the file, prepareScoring indexes every item, and the installed SDK passes that same array through runExperiment to task(item). A server change after the fetch cannot change those objects. Removing the redundant validation or handling a missing map entry inside the score step would be defensive. It is independent of the blocker.
- A false score for missing output agrees with generationVerdict and score-run whenever the scene resolves. In gemini-text, stepValue throws before scoring an empty response. An offline trace retry did give it false with the no-output comment. I recommend scoring the failed outcome before rethrowing the original error in gemini-text for parity. This difference alone loses no generated text and is separate from the retry blocker. Skipping failed calls in both scripts would disagree with the existing retry rule.
- The explicit Date gives the captured score the same millisecond start as the generation. Local ms now includes observation setup and reference creation. The first gemini-text request also includes the dynamic client import. Generation timing ends before scoring, though the parent duration includes scoring. Usage and cost logic is unchanged. Captured 120 input and 30 output tokens, including thinking, and the same priced total on success and empty response. verifyExport matches run, item, parent, trace and model without using time. Reversed observations passed for complete item metadata.

### Round 2 · Review 1: DEV-65 — PASS (round 2)

The review-2 blocker is fixed and the new test fails without the fix; successful item spans end with the same metadata as before; the moved item task keeps every behaviour; nits only.

Commits: bf294d2..9d6930b (2361bce, 9d6930b)  ·  Checks: tools/langfuse-test lint PASS, typecheck PASS, test PASS (98/98); GET only: no --run, no --mock run, no write, no model call

#### Blocker (review 2): fixed
- scoredItemTask.ts calls `markItemSpan({ dataset_item_id, experiment_run_name })` as its first statement, on the active item span (the default is `updateActiveObservation({ metadata })`), before the attempted-scene push, the model call or any score write, so a failed model call or a failed score write no longer leaves the span without its dataset item.
- The new test runs both failures in one run (item A: a rejected score write; item B: a rejected model call), checks both spans were marked with the item ID and run name, then feeds the marked spans into sessionGenerations and generationVerdict: both generations are paired with their items and the failed call scores `fail` with the no-output comment. Mutation check in a scratch copy (the early mark line deleted, nothing else): that test fails (`actual: [undefined, undefined]` for the marks). It passes on the head.
- Early values equal the runner's later ones: the SDK sets `experiment_run_name` (the run name passed to runExperiment) and `dataset_item_id` (the dataset item ID) after the task resolves, with the same keys; the later `span.update` rewrites them.

#### Successful spans unchanged (GET)
- Newest compare-mock session versus the older mock session from my earlier rounds: the item spans carry the same metadata key set (dataset_id, dataset_item_id, experiment_name, experiment_run_name, mode, model, prompt_version, run_id, shot_id and the scope/resource keys), four distinct run names each, same name shape.
- Newest session: 12 generations, 12 scores, all 12 fully matching (ID `<obs>-keeps_constraints`, timestamp = startTime, environment equal, config linked). `score-run --session` dry run on it: `12 to score, 0 skipped`, exit 0.

#### Moved item task
Same order and same effects as before: attempted scene pushed, one `runStep`, the score step (never throws), then the row, then the value or `failedCalls` plus the original error rethrown. A missing constraints entry is now a printed failed score step (counted in scoreFailures), not a call that can throw. `runOneItem` only builds the item run and calls it; `compileFor` still throws inside propagateAttributes as it did.

#### gemini-text
`scoreOutcome` (scoreStep on a runStep outcome) scores first, also a failed call (false, no output); then `stepValue(outcome)` throws the model's own error with the step name, so the trace, the exit code and runScript's message are the model error; a failing score step on top only sets exit code 1 and prints its own line. The paid client is now loaded before `trace()` (my earlier nit), so latency excludes loading. Test: a failed call writes one `fail` score with the no-output comment.

#### README
Steps list now has `sync-datasets` (2b, writes) and `sync-score-configs -- --run` (2c) before gemini-text; the "failed model call is scored false in both scripts and in score-run" line is true to the code; no real IDs.

#### Whole task diff
479 added, 97 removed against about 330. Beyond round 1 (448): the moved task file with its 42-line mixed-failure test, a 10-line scoreOutcome, README lines. Judged justified: the blocker needed a testable item-task module, and the shared modules were asked for.

#### Findings
- [nit] tools/langfuse-test/README.md:34 — the step `npm run sync-datasets` writes the real `shot-scenes` dataset; a gemini-text `--mock` run needs `LF_DATASET_SUFFIX=-test npm run sync-datasets` instead, which the mock bullet does not say; add the suffixed command to the mock bullet.
- [nit] tools/langfuse-test/src/compare-models.ts:195 — `compileFor(prompt, item)` still runs before the item span is marked; if it throws, the item span has no dataset_item_id (the item never reached runStep, so no score or row exists, as before). Calling it after the mark would remove the one remaining unmarked path.

### Round 2 · Review 2: DEV-65 — PASS (round 2)

The previous blocker is fixed. The session retry reproduced all 12 score requests after a score failure and a separate model failure. No new blockers.

#### Mixed failure and retry

- Ran the actual compare-models and score-run entry modules offline. Used the installed experiment runner, Langfuse span processor and an in-memory exporter. Replaced the API and model transport with fakes and blocked sockets and fetch. The retry observations used exported span metadata without adding missing keys.
- Made the first score write throw after a successful draft, then returned no text for the second model request. The runner made 12 distinct fake requests, once per model and scene. It kept 11 outputs, counted one model failure and reported the separate score failure once. The script exited 1 after summary and export. All 24 spans were exported. The failed item's parent retained both dataset_item_id and experiment_run_name. Export passed on the first read with observations in reverse order.
- Parsed the printed session retry and replayed it against the exported observations. The retry exited 0, verified 12 linked scores and reproduced the entire set of 12 request bodies exactly, including the failed generation's false score and no-output comment.
- Compared two successful runs with the early mark enabled and with only the early mark disabled in the harness. All nine observation metadata keys and their values agreed on all 12 item spans after normalizing the generated session and run names. Checked those names against the session and SDK experiment name before normalization.

#### Other failure cases

- In gemini-text the fake model threw a distinct Error object. Exactly one false score was attempted. The original Error object reached the script's error handler and the root trace recorded draft-gemini as failed. Exit was 1. Repeated with a thrown score write and a rejection response. Both errors remained visible, with a suffixed trace retry. Each offline retry exited 0 and matched the entire original request, including ID and timestamp. Empty text produced the same no-output verdict.
- A missing constraints entry injected into scoredItemTask kept the output, recorded one score failure, made no write and left the failed-call list empty. Both scripts also stopped before calling the fake model on missing config, missing scene or invalid constraints. Ordinary false scores exited 0. Thrown and rejected writes alone retained all outputs. Offline mock paths required a suffix and made zero model requests.
- The compileFor concern at tools/langfuse-test/src/compare-models.ts:195 is non-blocking. The same prompt and scenes are compiled in planRun before any model call. A forced failure there produced zero spans and calls. Forcing a throw only on the second item's later compilation left an unmarked span and no generation for that pair. Export correctly failed after polling with one missing item span. Moving the mark earlier would still leave a missing generation. The printed session retry ignored that span and reproduced all 11 existing score bodies, exiting 0. An entirely generation-free session still errors as designed.

#### Regression checks

- Reviewed bf294d2de500fac1bfc2d51b60344a8aa47b529f..9d6930bf9c569d79e112f8edb243d4292233aac5 and the first review. Clean tree and git diff --check passed. The setup instructions now precede gemini-text and the client import precedes tracing.
- Root tests passed 2/2 with a Watchman recrawl warning. Root typecheck and both mobile builds passed. Tool lint, typecheck and tests passed 98/98.
- The only live check was the GET-only comparison session dry run. It exited 0. All 12 item, observation, verdict and full comment rows matched the prior table, with 8 passes and 4 failures. No live writes, live mock runs or real model calls.

#### Findings

No new findings. The first review's optional mock setup clarification remains useful.
