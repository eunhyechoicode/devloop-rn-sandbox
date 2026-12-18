<!-- devloop-doc story=DEV-9 pr=12 tasks=4 -->
# DEV-9 · Score the model comparison runs in Langfuse and compare how scores show in each view

| Item | Value |
|---|---|
| Jira | DEV-9 |
| Pull request | [#12](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/12) |
| Branch | `story/dev-9-score-comparison-runs` |
| Base commit | [`0959c36`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/0959c3640051994dfd63edeb03a4213693f20ab5) |
| Started | 2026-12-18 01:10:45 UTC |
| Sub-tasks | 4 |
| Team | Claude Fable 5.2 (conductor, final review) · Claude Opus 5.5 (developer) · Claude Sonnet 5.5 (review 1) · GPT-6.3-Astra (review 2, build and test) |

## Why

Attach a rule-check score to the generations of a model comparison session, so later evaluation work uses the Langfuse view that shows scores best. No model calls.

## Acceptance criteria

- A pure rule check returns pass or fail and a reason per rule: the colour word appears, the first word of the action appears, at most two sentences
- score-run takes a session ID only, is a dry run by default, and with --run writes one keeps_constraints BOOLEAN score per generation with the per-rule reasons as the comment
- A re-run overwrites: 12 scores on a -test mock session stay 12 after a second run
- The README says how to run it, the UI steps for the human_quality 1-5 config (no script) and where scores appear
- Scoring does not use runStep, generation, trace or parseCompareArgs, and compare-models is unchanged
- No model calls; lint, typecheck and unit tests pass; within the 1,500-line limit

## Sub-tasks

| Sub-task | Summary | Done by | Last commit | Fix rounds | Review 1 | Review 2 |
|---|---|---|---|---|---|---|
| [DEV-38](DEV-38.md) | T1 Rule check keepsConstraints: colour word, first word of the action, at most two sentences | AI | [`bb9e43b`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/bb9e43be3bfe18afb91c9f1261ca5d9d7de98713) | 0 | PASS | PASS |
| [DEV-39](DEV-39.md) | T2 Score writer and score-run: one keeps_constraints score per generation of a session, re-runs overwrite | AI | [`5ebb4d0`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/5ebb4d06afd2ddefbbbf11a326d207d0144ce7ea) | 0 | PASS | PASS |
| [DEV-40](DEV-40.md) | T3 README: how to run score-run, UI steps for the human_quality config, where scores appear | AI | [`c1960b2`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/c1960b232217e30e562cdffd8170192ef10f2b33) | 0 | PASS | PASS |
| [DEV-41](DEV-41.md) | After merge: score the real session, create human_quality, hand scores, screenshots on the pull request | person, after merge | — | — | — | — |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-38](DEV-38.md) | Review 1 on `bb9e43b` | nit | tools/langfuse-test/src/lib/scores/countSentences.ts:1 — a mark followed by a closing quote, bracket or markdown marker does not end a sentence, so `He reads "Stop." Then runs. Then hides.` counts 2 (not 3) and passes the limit; `**Wide.** Pan. Tilt.` also counts 2 | noted; did not block |
| [DEV-38](DEV-38.md) | Review 1 on `bb9e43b` | nit | tools/langfuse-test/src/lib/scores/keepsConstraints.ts:29 — the first action word keeps attached punctuation: action `stops, then turns` searches for `stops,` and fails on "She stops." No current dataset item is affected | noted; did not block |
| [DEV-38](DEV-38.md) | Review 2 on `bb9e43b` | nit | tools/langfuse-test/src/lib/scores/countSentences.ts:1 — A two-item numbered response such as `1. Track the red umbrella.\n2. The figure stops.` counts as four sentences and fails. The prompt asks for prose in two sentences, so this is a formatting edge case. If supporting lists, strip line-leadi... | noted; did not block |
| [DEV-38](DEV-38.md) | Review 2 on `bb9e43b` | nit | tools/langfuse-test/src/lib/scores/scores.test.ts:49 — `nonstop` does not contain `stops`, so it cannot catch a substring match for the action. Assert that `Red umbrella by the backstops.` fails the action rule. | noted; did not block |
| [DEV-39](DEV-39.md) | Review 1 on `5ebb4d0` | nit | tools/langfuse-test/src/score-run.ts:48 — all trace IDs go into one comma-joined `traceId` query value (about 33 characters each); a session of a few hundred generations can exceed URL limits and make the read-back fail | noted; did not block |
| [DEV-39](DEV-39.md) | Review 1 on `5ebb4d0` | nit | tools/langfuse-test/src/lib/langfuse/fetchSessionObservations.ts:9 — one page of 1000 silently drops the rest, so a larger session is scored partly with a passing count check; throw when the page is full (`data.length === OBSERVATION_FETCH_LIMIT`). | noted; did not block |
| [DEV-39](DEV-39.md) | Review 1 on `5ebb4d0` | nit | tools/langfuse-test/src/score-run.ts:36 — `expectedOutput.constraints` is cast, not checked; a malformed item makes `keepsConstraints` throw on `.trim()` with no item ID | noted; did not block |
| [DEV-39](DEV-39.md) | Review 1 on `5ebb4d0` | nit | tools/langfuse-test/src/score-run.ts:12 — FIRST_USER_ARGUMENT is defined again (known); export it from one place, or note why not. | noted; did not block |
| [DEV-39](DEV-39.md) | Review 1 on `5ebb4d0` | nit | tools/langfuse-test/src/lib/scores/scoreRun.test.ts:49 — no test for the `environment` field in writeScore or for score-run's dry run writing nothing; add the environment case to the writeScore test. | noted; did not block |
| [DEV-39](DEV-39.md) | Review 1 on `5ebb4d0` | nit | tools/langfuse-test/src/score-run.ts:36 — fetchConstraints and fetchScored are two more functions in one file (same style as compare-models.ts); move each to its own file under lib/scores/ if "one function per file" is meant strictly. | noted; did not block |
| [DEV-39](DEV-39.md) | Review 2 on `5ebb4d0` | nit | tools/langfuse-test/src/lib/scores/sessionGenerations.ts:28 — A synthetic case with the same parent ID in two traces selected the wrong item. Match the parent trace ID as verifyExport does and test that case. Random span IDs make this unlikely in the current comparison sessions. | noted; did not block |
| [DEV-40](DEV-40.md) | Review 1 on `c1960b2` | nit | tools/langfuse-test/README.md:139 — "Open a generation (or its trace)" and "Score the generation, not the trace" pull in two directions; say "Open the trace, then the generation inside it, and annotate the generation". | noted; did not block |
| [DEV-40](DEV-40.md) | Review 1 on `c1960b2` | nit | tools/langfuse-test/README.md:137 — "find the score configs" in the project settings names nothing to look for; add the words the page is likely to show, for example "Scores" or "Score configs", marked as to be checked. | noted; did not block |
| [DEV-40](DEV-40.md) | Review 1 on `c1960b2` | nit | tools/langfuse-test/README.md:122 — the example comment shows one rule failing but the sentence "The comment is one short reason per rule" does not say that every rule always has a reason; add "always three". | noted; did not block |
| [DEV-40](DEV-40.md) | Review 2 on `c1960b2` | nit | tools/langfuse-test/README.md:140 — “or its trace” could lead someone skimming to annotate the trace. The next sentence explicitly identifies the generation, so this is nonblocking. Use “Open the trace, select the generation inside it, and annotate that generation with a human_quality value from... | noted; did not block |
| [DEV-40](DEV-40.md) | Review 2 on `c1960b2` | nit | tools/langfuse-test/README.md:123 — For empty output the scorer gives one explanation. Say “For nonempty output the comment gives one reason per rule. Otherwise it explains that output was missing.” Adding “always three” would mislead readers. | noted; did not block |

## Pull request

The Codex build and test, the final review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
