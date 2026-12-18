<!-- devloop-doc story=DEV-9 task=DEV-40 -->
# DEV-40 · T3 README: how to run score-run, UI steps for the human_quality config, where scores appear

Story: [DEV-9](README.md) · Jira: DEV-40

| Item | Value |
|---|---|
| Result | done, both reviews passed on `c1960b2` |
| Fix rounds | 0 |
| Commits | [`5ebb4d0...c1960b2`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/5ebb4d06afd2ddefbbbf11a326d207d0144ce7ea...c1960b232217e30e562cdffd8170192ef10f2b33) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
`tools/langfuse-test/README.md` only. A new section, "Scoring a comparison run", explains the dry run and `--run`, what is written and that a re-run overwrites, and the free check on a mock session. It also covers what the rule checks and why a mock run scores false, the known limits, how to create the `human_quality` score config (numeric, 1-5) and score by hand in the UI, and where to look for scores. Whether the Datasets compare view shows generation-level scores is left as an open question for after the merge. The Steps list gains `score-run`.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`c1960b2`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/c1960b232217e30e562cdffd8170192ef10f2b33) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-40 — PASS

The new README section matches the code at the head; README only, 45 lines added; nits only.

Commits: 5ebb4d0..c1960b2  ·  Checks: no code change; not re-run (the checks passed on 5ebb4d0, and `git diff --stat` shows only README.md)

#### Checked against the code
- `npm run score-run -- --session <id> [--run]`: package.json script `score-run`; flags `--session` and `--run` in parseScoreArgs.ts; dry run prints the session, generation count and verdicts, and writes nothing.
- Session line `session <id> | ...`: compare-models.ts:215 prints it.
- Mock commands: `LF_DATASET_SUFFIX=-test` for sync-datasets and `compare-models -- --mock` match the "Comparing text models" section; score-run needs no suffix and the README omits it (correct). 4 models x 3 scenes = 12 generations.
- `score check: 12 generations, 12 keeps_constraints scores`: same text as score-run.ts, with the counts filled in.
- Comment format and example: generationVerdict.ts joins the reasons with `; `; the example matches keepsConstraints.ts wording.
- Score ID `<observation ID>-keeps_constraints`, timestamp = generation start, BOOLEAN on trace ID + observation ID: scoreId.ts and writeScore.ts.
- Exits non-zero when the read-back fails; unknown arguments, a missing session ID and no generations stop the script: score-run.ts, parseScoreArgs.ts, sessionGenerations.ts.
- Rule description, `camera_moves` not checked, a generation without output fails: keepsConstraints.ts and generationVerdict.ts. The mock text (`Mock shot for a N-character prompt. The camera pushes in slowly.`) holds no colour or action word, so a mock run scores `false`.
- Limits: one page of 1000 (fetchSessionObservations.ts); sentence counting at `.`, `!`, `?` (countSentences.ts).
- No Korean text, issue-tracker URLs, internal names or real session IDs.

#### Findings
- [nit] tools/langfuse-test/README.md:139 — "Open a generation (or its trace)" and "Score the generation, not the trace" pull in two directions; say "Open the trace, then the generation inside it, and annotate the generation".
- [nit] tools/langfuse-test/README.md:137 — "find the score configs" in the project settings names nothing to look for; add the words the page is likely to show, for example "Scores" or "Score configs", marked as to be checked.
- [nit] tools/langfuse-test/README.md:122 — the example comment shows one rule failing but the sentence "The comment is one short reason per rule" does not say that every rule always has a reason; add "always three".

### Round 1 · Review 2: DEV-40 — PASS

The documented mock commands worked. Both writes printed the exact count line and updated the same 12 scores.

Reviewed 5ebb4d06afd2ddefbbbf11a326d207d0144ce7ea..c1960b232217e30e562cdffd8170192ef10f2b33. Only tools/langfuse-test/README.md changed, with 45 lines added. No public-content issues or blockers.

#### Checks
- Root npm test -- --runInBand passed 2/2, npm run build exported iOS and Android, npm run typecheck passed. In tools/langfuse-test, lint and typecheck passed and npm test passed 52/52. git diff --check passed.
- Followed the new section from tools/langfuse-test. LF_DATASET_SUFFIX=-test npm run sync-datasets reported `shot-scenes-test: no change (3 items in file)`. LF_DATASET_SUFFIX=-test npm run compare-models -- --mock printed the documented `session <id> | ...` line. No model calls. Writes were limited to the new mock session.
- Replaced <id> with the printed mock ID. The dry run printed the ID, 12 generations, 12 fail verdicts and reasons. An independent read found zero scores.
- Both invocations of npm run score-run -- --session <id> --run exited successfully and printed exactly `score check: 12 generations, 12 keeps_constraints scores`. Independent reads after each found 12 BOOLEAN false scores, one per generation with matching trace ID, observation ID, score ID, generation timestamp and three reasons. All update times advanced on the second write.
- The sample comment is illustrative. The mock output gives `action word "stops" missing`. Using “A figure approaches. She stops.” with the red umbrella constraints reproduced the README example verbatim, including `action word "stops" found`.

#### Findings
- [nit] tools/langfuse-test/README.md:140 — “or its trace” could lead someone skimming to annotate the trace. The next sentence explicitly identifies the generation, so this is nonblocking. Use “Open the trace, select the generation inside it, and annotate that generation with a human_quality value from 1 to 5.”
- [nit] tools/langfuse-test/README.md:123 — For empty output the scorer gives one explanation. Say “For nonempty output the comment gives one reason per rule. Otherwise it explains that output was missing.” Adding “always three” would mislead readers.

#### UI assessment
The numeric config name and bounds are clear. Keep “score configs” descriptive and avoid guessing menu labels. The preceding comparison instructions name the regular dataset and tag. For the free check, a useful pointer would be to shot-scenes-test and the compare-models-mock tag. The README correctly presents the views as places to inspect. I did not create a manual config or annotate anything. Whether Datasets compare displays generation scores remains open for the post-merge UI check.
