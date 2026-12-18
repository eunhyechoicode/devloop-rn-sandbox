<!-- devloop-doc story=DEV-58 task=DEV-60 -->
# DEV-60 · Read one trace's generations, find the scene item from the root span, and pick the rule by generation name

Story: [DEV-58](README.md) · Jira: DEV-60

| Item | Value |
|---|---|
| Result | done, both reviews passed on `5605639` |
| Fix rounds | 1 |
| Commits | [`24d5d0c...5605639`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/24d5d0cd3a8c1f44e91314bcb6b43dabbb111a7b...5605639fde08e2e8e5aaeeb42079ed5dc695fa01) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
- Read the observations of one session or one trace (`fetchObservations` with a session or trace filter, paged).
- A generation's scene item comes from its experiment item span, or else from the `shot_id` in its trace's root span input (the parentless observation with a string `shot_id`), with the dataset suffix.
- A rule per generation name: `draft-gemini` is scored, `mock-script` and `render-video` are skipped with a reason, any other name has no rule.
- Fix round: the rule table became a `Map`, so inherited names such as `constructor` get the no-rule skip instead of a wrong rule.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`fcbd813`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/fcbd813d8a30fe7baaa57511bbae77484c60a933) | PASS | FAIL |
| 2 | [`5605639`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/5605639fde08e2e8e5aaeeb42079ed5dc695fa01) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-60 — PASS

The trace read, the scene-item rule, the name-to-rule table and the planned-generation shape work as specified, a compare-models session reads exactly as before, and the adapted tests check the same behaviour; nits only.

Commits: 24d5d0c..fcbd813  ·  Checks: tools/langfuse-test lint PASS, typecheck PASS, test PASS (84/84); GET only: no --run, no write, no model call

#### Checked
- Rename: `fetchSessionObservations` (and its test) is gone; `git grep` finds no use of the old name in code, tests or the README; compare-models and score-run call `fetchObservations(api, { sessionId } | { traceId }, fields)`; paging unchanged (cursor to the end, an empty page may carry a cursor), one test per filter. `input` is parsed once in fetchObservations (JSON kept as value, plain text kept as text, absent stays absent).
- Scene item: experiment item span first (same trace, as in DEV-45), else the root span's `shot_id` as `<dataset name>.<shot_id>` through the new serverItemId, which datasetItemBody now also uses (same string as before). score-run resolves the dataset name exactly as compare-models does (serverDatasetName with SCENE_DATASET, the suffix env and the YAML names). Not JSON, a record without shot_id, an empty shot_id, or a root from another trace → no item → the error naming the generation, its name and what is missing (tested).
- Rule table: draft-gemini → keeps_constraints; mock-script and render-video have their own reasons; any other name (write-video-prompt, a wrongly cased name) → "no rule for this generation name". Skips are returned as `{ outcome: Skip, observationId, name, reason }`, scores as `{ outcome: Score, generation }`; no generations at all, a missing item and a missing start time stay errors.
- Real traces (GET only, local server): the latest shot-gemini-text trace (root span plus draft-gemini) → one `score` for item `shot-scenes.sh012`; the shot-gemini-video trace → `render-video` skipped with its reason and `write-video-prompt` with the no-rule reason; the shot-smoke trace → `mock-script` skipped. The root span in these traces is the one with no parent, with the shot_id in its input, so the rule holds on real nested traces.
- compare-models session: dry run on the existing mock session gives 12 rows, four per scene item (`shot-scenes-test.sh012/.sh021/.sh034`), all verdicts as before, exit 0; the same session without the suffix env also reads 12 generations. compare-models' export check only changed its function name and the DATASET constant now comes from SCENE_DATASET (same value).
- Adapted tests: the old test's two generation names became `draft-gemini` (needed, because a non-rule name is now skipped) and its assertions went through the new `{outcome, generation}` shape with the same expected values (observation IDs, trace IDs, item IDs, one fetch per item, the two error messages); nothing was removed or loosened. New tests cover the trace fetch, the root-span rule, the table, skips and each error.
- No registry, class, selector or judge framework; parseScoreArgs and the README untouched; no server ID, tracker link or non-English text in the diff.
- Budget: 218 added, 72 removed (290) against about 230. About 45 lines are the rename (a deleted 21-line module and 17-line test, their replacements), about 70 are new tests, and the rest is the code. Justified, not padded.

#### Findings
- [nit] tools/langfuse-test/src/lib/scores/sceneItemId.ts:15 — the root is "the first observation of the trace without a parent"; if a trace ever has two parentless observations, which one is picked depends on the order the API returns; prefer the parentless observation whose input is a record with a string `shot_id`, e.g. `sameTrace.find((o) => !o.parentObservationId && isRecord(o.input) && typeof o.input.shot_id === "string")`, and add one test with two parentless observations.
- [nit] tools/langfuse-test/src/score-run.ts:36 — skipped generations are dropped in silence, so a session whose generations are all skipped prints `0 generations` and then a successful `score check: 0 generations, 0 ... all linked`, exit 0; printing the skips and refusing an empty score list belongs to DEV-61, but note it there.
- [nit] tools/langfuse-test/src/lib/scores/sessionGenerations.ts:36 — only the `skip` half of the rule is read; the `score` field (the score name) is never used, which is fine for one rule, but name that in the comment so the next rule author knows the table is not yet the dispatcher.

### Round 1 · Review 2: DEV-60 — FAIL

The existing comparison and both dry runs pass, but the rule table can send an unknown generation name down the scoring path. This violates acceptance 4.

#### Findings

- [blocker] tools/langfuse-test/src/lib/scores/generationRule.ts:16 — RULES[name] returns inherited Object properties for names such as `constructor`, `toString`, `hasOwnProperty` and `__proto__`. None has a skip field, so sessionGenerations.ts:42 treats them as scorable. I reproduced all four offline. With a valid scene they each triggered one constraints fetch and returned a score plan. Without a scene each threw a missing-item error. Use `Object.hasOwn(RULES, name) ? RULES[name] : { skip: NO_RULE_REASON }` or a Map. Add a regression asserting an inherited name yields the no-rule skip before any item fetch, including without a scene.

#### Checks

- Reviewed 24d5d0cd3a8c1f44e91314bcb6b43dabbb111a7b..fcbd813d8a30fe7baaa57511bbae77484c60a933 and review 1. Clean tree and git diff --check passed. Existing paging, constraints caching, cross-trace pairing and rejection checks are retained.
- Root npm test passed 2/2 with a Watchman recrawl warning. Root typecheck and Android and iOS exports passed. Tool lint, typecheck and npm test passed 84/84. The extra offline cases above expose a gap in the passing suite.
- Ran both actual entry modules with a local GET-only guard. The real comparison session dry run exited 0. Every item, observation, verdict and full comment matched the previous table, with 8 passes and 4 failures. The no-argument compare-models dry run exited 0 after estimating four models over three scenes. No mock run, model call or Langfuse write.

#### Trace roots and export

- No current producer normally creates two parentless observations in one trace. The single-script trace wrapper uses one active root and starts generations inside it. The comparison probe uses startObservation, which starts a non-active span. It never ends, so the span processor never exports it, and it cannot parent the experiment runs. The installed experiment runner wraps each item task in startActiveObservation("experiment-item-run"). The generation inherits that context. The SDK sets item metadata after the task returns.
- The real session returned 24 observations over 12 traces. Every trace had exactly one parentless experiment item span with its generation directly beneath it. No probe appeared. Two roots would make the fallback order-dependent for other producers. This is not a blocker for the current producers.
- The comparison dry run ends before checkExport. I separately fetched the same core,basic,model,metadata projection used by checkExport. No input was returned. The raw and parsed rows agreed on every field used by verifyExport. I reconstructed the 12 distinct model/item pairs from the existing session and verifyExport reported zero missing pairs on either list.

#### Reuse for in-run scoring

The current single rule needs one generationRule(name) lookup and one generationVerdict({output, constraints}) call. The latter already returns the verdict and complete comment. With the live item and output there is no reason to fetch observations or rerun matching. The score branch of PlannedGeneration drops rule.score and the generation name. If a consumer needs the selected score name from that plan, carry scoreName: rule.score on the score branch instead of recovering it through another lookup. Separately, StepOutcome currently lacks the generation ID and start time needed for the deterministic write. Capture those from the live observation. Reading the experiment span before its task finishes would race the SDK's metadata update.

### Round 2 · Review 1: DEV-60 — PASS (round 2)

The inherited-name blocker is fixed and the new root-span rule leaves every earlier result unchanged; one new nit on two parentless observations with different shot IDs.

Commits: 24d5d0c..5605639 (fcbd813, 5605639)  ·  Checks: tools/langfuse-test lint PASS, typecheck PASS, test PASS (85/85); GET only: no --run, no mock run, no write, no model call

#### Round-2 blocker (review 2): fixed
generationRule.ts now holds the table in a `Map` and reads it with `.get`, so no inherited property can match. Run: `constructor`, `__proto__`, `toString`, `valueOf`, `hasOwnProperty` each give `{ skip: "no rule for this generation name" }`, and `draft-gemini` still gives `{ score: keeps_constraints }`. The new sessionGenerations test puts a generation under each of four such names and expects four skips and zero constraint fetches (it would fail on the plain object). I looked for other lookups keyed by outside text: `constraintsByItem` is already a Map, and the other reads use fixed property names (`shot_id`, `dataset_item_id`).

#### Root-span rule (my round-1 nit): done, results unchanged
- Real traces by GET (local server): shot-gemini-text → `score shot-scenes.sh012`; shot-gemini-video → `render-video` and `write-video-prompt` skipped with the same reasons; shot-smoke → `mock-script` skipped. Same as round 1.
- Existing mock session dry run: exit 0, 12 rows, four per `shot-scenes-test.sh012/.sh021/.sh034`, and the 12 lines are byte-identical to my round-1 output.
- No parentless observation has a shot_id → no item → the error naming the generation, as before. Only a child (not parentless) has one → also the error. Two parentless observations, one with a shot_id, in either order → the one with it (tested). 
- Two parentless observations that both have a shot_id with different values → the first in the order the API returns wins (`sh1` vs `sh2` swap with the order); see the nit.

#### Whole task diff
Unchanged from round 1 apart from this fix: the one filter-taking fetch with the old name gone, `input` parsed once, the experiment item span first, the table, the planned-generation shape and the three errors; no registry, class, selector or judge; parseScoreArgs and README untouched; no server ID, tracker link or non-English text. Budget 247 added, 83 removed against about 230: still justified (rename and tests).

#### Findings
- [nit] tools/langfuse-test/src/lib/scores/sceneItemId.ts:17 — two parentless observations with different non-empty shot_id values give a silent, order-dependent pick; real traces from the scripts have one root, so it is rare, but returning undefined (the error path) when the shot IDs differ would make an ambiguous trace stop instead of scoring against a guessed item: collect the distinct shot IDs and require exactly one, with one test.

### Round 2 · Review 2: DEV-60 — PASS (round 2)

The Map fixes the inherited-name blocker. The real session matched the prior 12 rows exactly. Conflicting root shot IDs remain a nonblocking edge case outside the traces produced by this repository.

#### Checks

- Reviewed 24d5d0cd3a8c1f44e91314bcb6b43dabbb111a7b..5605639fde08e2e8e5aaeeb42079ed5dc695fa01, the fix since fcbd813d and review 1 round 2. The fix changes only the rule table, root selection and their tests. Clean working tree and git diff --check passed.
- Root npm test passed 2/2 with a Watchman recrawl warning. Typecheck and Android and iOS exports passed. Tool lint, typecheck and npm test passed 85/85.
- Repeated the real comparison session dry run on this head under a local GET-only guard. Exit 0, 12 generations, 8 passes and 4 failures. Compared every item, observation, verdict and full comment with the previous table. No differences. One config GET, one observation list GET and three dataset item GETs. No mock run, model calls or Langfuse writes.

#### Independent reproduction

- Repeated the original constructor, toString, hasOwnProperty and __proto__ cases. Extended the checks to all 24 distinct property names on Object.prototype and Map.prototype. For each name I tested a valid scene, no scene, and no scene or start time. All 72 returned the no-rule skip with the correct name and observation ID. Zero constraints were requested. A draft-gemini control produced a score plan with one constraint lookup.
- Reversed the observation order for a valid shot alongside a root with a missing or empty ID, a different trace, or a child. The valid shot always won. The experiment item still takes precedence.
- Reversing two same-trace parentless observations with distinct valid shot IDs changed the selected item in a synthetic test. No current producer creates that shape. Text, video and smoke each use one active trace root with one shot ID. The comparison SDK starts a separate active experiment item span per item. Its generation uses that item's metadata first. The preflight probe has no shot ID, never becomes active and never ends. A shared session does not combine roots from different traces because the lookup filters by trace ID. The real comparison in round 1 had one root on each of its 12 traces.

#### Findings

- [nit] tools/langfuse-test/src/lib/scores/sceneItemId.ts:17 — If support expands to traces from other producers, reject conflicting distinct root shot IDs with a clear ambiguity error and test both orders. This does not block the current scripts.
