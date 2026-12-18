<!-- devloop-doc story=DEV-9 task=DEV-38 -->
# DEV-38 · T1 Rule check keepsConstraints: colour word, first word of the action, at most two sentences

Story: [DEV-9](README.md) · Jira: DEV-38

| Item | Value |
|---|---|
| Result | done, both reviews passed on `bb9e43b` |
| Fix rounds | 0 |
| Commits | [`0959c36...bb9e43b`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/0959c3640051994dfd63edeb03a4213693f20ab5...bb9e43be3bfe18afb91c9f1261ca5d9d7de98713) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
A pure rule check, `keepsConstraints(output, constraints)`, in `tools/langfuse-test/src/lib/scores/keepsConstraints.ts`. It passes only when three rules pass: the colour word appears as a whole word (case-insensitive), the first word of the action appears as a whole word, and the text has at most `MAX_SENTENCES` (2) sentences. Each rule returns a short reason, which later becomes the score comment. `camera_moves` is not checked.
`hasWholeWord.ts` and `countSentences.ts` are helpers in their own files. A sentence ends at `.`, `!` or `?`, so the count is approximate around abbreviations. `ScoreName.ts` defines `keeps_constraints` and `human_quality` once. The tests are in `scores.test.ts`.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`bb9e43b`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/bb9e43be3bfe18afb91c9f1261ca5d9d7de98713) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-38 — PASS

The rule check meets the task goal and stays in scope; two edge-case nits.

Commits: 0959c36..bb9e43b  ·  Checks: npm test PASS (2/2), npm run build PASS; tools/langfuse-test: test PASS (46/46), lint PASS, typecheck PASS

#### Findings
- [nit] tools/langfuse-test/src/lib/scores/countSentences.ts:1 — a mark followed by a closing quote, bracket or markdown marker does not end a sentence, so `He reads "Stop." Then runs. Then hides.` counts 2 (not 3) and passes the limit; `**Wide.** Pan. Tilt.` also counts 2 — allow closers before the gap, e.g. `/[.!?]+["'”’)\]*_]*(?:\s+|$)/`, and add one test.
- [nit] tools/langfuse-test/src/lib/scores/keepsConstraints.ts:29 — the first action word keeps attached punctuation: action `stops, then turns` searches for `stops,` and fails on "She stops." No current dataset item is affected — strip leading/trailing non-letters from the word (`replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")`).

### Round 1 · Review 2: DEV-38 — PASS

All checks passed. Formatting can skew the approximate sentence count. No blockers.

Reviewed 0959c3640051994dfd63edeb03a4213693f20ab5..bb9e43be3bfe18afb91c9f1261ca5d9d7de98713. All 133 added lines are in the five score files. No model calls or Langfuse writes.

#### Checks
- Root npm test -- --runInBand passed 2/2, npm run build exported iOS and Android, npm run typecheck passed.
- tools/langfuse-test npm run lint and npm run typecheck passed, npm test passed 46/46 including 7 score tests.
- git diff --check passed. The working tree stayed clean.

#### Findings
- [nit] tools/langfuse-test/src/lib/scores/countSentences.ts:1 — A two-item numbered response such as `1. Track the red umbrella.\n2. The figure stops.` counts as four sentences and fails. The prompt asks for prose in two sentences, so this is a formatting edge case. If supporting lists, strip line-leading list numbers before splitting and test the example.
- [nit] tools/langfuse-test/src/lib/scores/scores.test.ts:49 — `nonstop` does not contain `stops`, so it cannot catch a substring match for the action. Assert that `Red umbrella by the backstops.` fails the action rule.

#### Review 1 assessment
Across all three committed scenes, wrapping the entire two-sentence response in quotes or bold preserved the count and verdict. Closing quotes or bold immediately after the first period produced a count of one, still a pass. Adding a third sentence in that case produced a false pass. Allowing closing markers before whitespace would improve the displayed reason. This is optional for the approximate demo. Punctuation in a generated phrase like “she stops.” is fine. The action parsing issue requires punctuation in the dataset's first token, and the three tokens are stops, flips and pulls. Neither issue blocks this task.
