<!-- devloop-doc story=DEV-58 task=DEV-61 -->
# DEV-61 · score-run accepts --trace or --session, prints skipped generations, and the README describes it

Story: [DEV-58](README.md) · Jira: DEV-61

| Item | Value |
|---|---|
| Result | done, both reviews passed on `bf294d2` |
| Fix rounds | 0 |
| Commits | [`5605639...bf294d2`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/5605639fde08e2e8e5aaeeb42079ed5dc695fa01...bf294d2de500fac1bfc2d51b60344a8aa47b529f) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
- `score-run` takes exactly one of `--session <id>` and `--trace <id>`, plus `--run` once. Every other form is refused with a usage line before any network call.
- A pure plan (`scoreRunPlan`) gives the header (what was read, how many are scored and skipped, and "will link" in a dry run), one line per skipped generation, and the read-back set for scored generations only.
- When every generation is skipped, it prints `nothing to score` and exits 0, with no success line.
- README section renamed "Scoring generated text", covering `--trace` and where its ID comes from.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`bf294d2`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/bf294d2de500fac1bfc2d51b60344a8aa47b529f) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-61 — PASS

score-run --trace works as specified in both modes, skips never fail a run, an all-skipped run says so and exits 0, and the moved argument test lost nothing; nits only (README wording).

Commits: 5605639..bf294d2  ·  Checks: tools/langfuse-test lint PASS, typecheck PASS, test PASS (88/88); dry runs and GETs only: no --run, no mock run, no write, no model call

#### Dry runs I ran (local server, trace and session IDs replaced here)
- Real text trace (gemini-text), suffix env unset: `trace <id> | 1 to score, 0 skipped | dry run: scores will link to config keeps_constraints`, then `shot-scenes.sh012 | <obs> | pass | colour "red" found; action word "stops" found as "stops"; 2 sentence(s), within the limit of 2`, then `dry run: nothing written. Add --run to write the scores.`; exit 0. With `LF_DATASET_SUFFIX=-test` the same trace resolves to `shot-scenes-test.sh012` (as the README says).
- Video trace: `0 to score, 2 skipped`, then `skipped | render-video | <obs> | a video, scored by hand` and `skipped | write-video-prompt | <obs> | no rule for this generation name`, then `nothing to score: every generation was skipped, nothing written`; exit 0, no success line.
- Smoke trace: `0 to score, 1 skipped`, `skipped | mock-script | <obs> | fixed mock text from the smoke script`, `nothing to score ...`; exit 0.
- Existing mock session (`--session`): `12 to score, 0 skipped | dry run: ...`, same rows as before (the three scene items), exit 0.
- Refused, each with `Usage: score-run (--session <id> | --trace <id>) [--run]`, exit 1, before any network call (the parser runs first): no argument; `--run` alone; `--session s --trace t`; `--trace t --trace u`; `--session` (no ID); `--trace --run`; `--session s --bogus`; `--trace t --run --run`.
- Note: an empty `LF_DATASET_SUFFIX=` is refused by serverDatasetName, as designed (unset or "-test" style only); it is not a score-run change.

#### Checked
- Moved test: the old test asserted (a) --session ID required: no argument, `--run` alone, `--session` alone, `--session --run`, `--session " "`; (b) unknown or repeated: `--mock`, `--run --run`, a second `--session`; (c) `--run` before or after. All of these now have a case (the second `--session` is covered by the repeated `--trace` and the both-flags case through the same branch; `--session --run` through `--trace --run`, same code); the new test adds IDs trimmed, `--trace`, both flags, and an inherited name (`constructor`). The result shape is the named `ScoreArgs` with the `ScoreTarget` enum.
- Flow: config lookup first (both modes), then the read; skips print one `skipped | name | observation | reason` line each in both modes; the read-back (`plan.expected`) holds only the scored generations; all-skipped returns before any write or check; the score ID, timestamp, config ID and read-back are the DEV-55 path. checkScores is its own function, the run callback stays under 25 lines (lint passes), shared logic is in lib/scores/scoreRunPlan.ts with no API inside.
- README: renamed section "Scoring generated text"; the old name "Scoring a comparison run" appears only in the historical DEV-40 task record (prose, not a link), so no live reference dangles; `trace_id <id>` is what trace() prints; skip and no-score text matches the output above; in-run scoring is not described; no real trace or session ID in the diff.
- Budget: 140 added, 42 removed (182) against about 150. Of that, 27 lines are the rewritten parse test plus 29 the plan test; the moved test accounts for the 12 removed lines. Justified.

#### Findings
- [nit] tools/langfuse-test/README.md:165 — "Unknown arguments, a missing session ID and a session without generations stop it" is not updated for --trace; say "Unknown or repeated arguments, a missing ID (session or trace) and a session or trace without generations stop it".
- [nit] tools/langfuse-test/README.md:132 — the comment "dry run: session, generation count, each verdict; writes nothing" predates the new header (`N to score, M skipped`); say "the target, how many are scored and skipped, each verdict".
- [nit] tools/langfuse-test/README.md:140 — the README says `render-video` "is not scored by a rule" while the run prints "a video, scored by hand"; use the same words in both.

### Round 1 · Review 2: DEV-61 — PASS

The trace retry sends the expected score and verifies its config link in the offline entry test. The real session dry run reproduced all 12 previous results. No blockers.

#### Checks

- Reviewed the diff from 5605639fde08e2e8e5aaeeb42079ed5dc695fa01 to bf294d2de500fac1bfc2d51b60344a8aa47b529f and the first review. The working tree was clean and git diff --check passed.
- Root npm test passed 2/2 with a Watchman recrawl warning. Typecheck and both mobile exports passed. Tool lint, typecheck and all 88 tests passed.
- The real comparison session dry run exited 0 with 12 to score and 0 skipped. All item and observation pairs, verdicts and full comments matched the prior table, with 8 passes and 4 failures. Live access was GET only. No model calls, mock runs or Langfuse writes.
- Ran the actual score-run entry module in isolated processes with the client and telemetry replaced, network connections blocked and polling delays shortened. The write flag was exercised only with in-memory fixtures.

#### Offline results

- One draft generation produced exactly one captured BOOLEAN score. Asserted the entire request, including the observation-based ID, trace and observation IDs, original start time with milliseconds, environment, value, comment and config ID. A linked result passed on the first read and exited 0. A link appearing on read three also passed. A persistently unlinked result failed after 20 reads with the observation named and exit 1.
- All-skipped traces printed both skip reasons and the nothing-to-score line in both modes, exited 0 and made no item, write or read-back calls. A mixed trace printed both skips and scored only the draft. Read-back succeeded with only the draft score.
- Missing config stopped session and trace in both modes with exit 1 and the setup hint. Only the config lookup ran. Supplying both targets gave usage and exit 1 before any API call.
- On a trace where the experiment item ID differed from the root shot ID, the entry module fetched the experiment item.

#### Reuse for in-run scoring

A single PlannedGeneration in an array is enough for scoreRunPlan. It builds the one expected score without fetching a trace or matching text. The header and skip lines are CLI presentation. A live step can call generationRule once, then generationVerdict once and pass that result to writeScore. Supply the live trace and observation IDs, original start time, environment, item, constraints and output. Verification can use a single expected entry. No whole-trace plan or second match is required.

#### Findings

- [nit] tools/langfuse-test/src/score-run.ts:55 — The common single-generation retry prints "1 generations, 1 keeps_constraints scores". Use singular nouns when the count is one.
- [nit] tools/langfuse-test/README.md:142 — The scene lookup description implies that --trace always uses the root shot ID. Describe the actual precedence for both targets. Use the experiment item when available, then fall back to the root shot ID and dataset suffix.
