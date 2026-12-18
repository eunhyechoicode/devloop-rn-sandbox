<!-- devloop-doc story=DEV-47 task=DEV-49 -->
# DEV-49 · Decide the colour rule's matching, pin it with a test and record both rules in the tool README

Story: [DEV-47](README.md) · Jira: DEV-49

| Item | Value |
|---|---|
| Result | done, both reviews passed on `ca11a32` |
| Fix rounds | 0 |
| Commits | [`c006674...ca11a32`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/c006674cba52f972e8d4aa6264ddbd4179bc9a34...ca11a328f6426d290adeda794c49aede0cb427e9) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
The colour rule stays an exact whole word, with no code change. The one colour miss in the 12 real outputs was a different word ("golden" for "yellow"), so allowing forms of the colour word would not have changed a verdict. `keepsConstraints.test.ts` pins this: YELLOW passes, while yellowish and golden fail.
`tools/langfuse-test/README.md` describes the action rule and the new comment wording, and notes that older comments differ until the generation is scored again. It also gives the colour decision and the limits: a synonym verb fails, irregular verbs do not match, and the stem's edge cases (skis and sky share a stem; agrees/agreed and focus/focuses do not). The `verbStem.ts` doc comment names the same edge cases.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`ca11a32`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/ca11a328f6426d290adeda794c49aede0cb427e9) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-49 — PASS

The colour decision is pinned by a test, and every README claim I ran against the code is true; nits only.

Commits: c006674..ca11a32  ·  Checks: tools/langfuse-test lint PASS, typecheck PASS, test PASS (61/61); no network use, no Langfuse access, no --run

#### Checked by running the code
- Example comment: for "A blue umbrella stopping at the edge. Rain falls." with colour red and action "stops in front of a puddle", generationVerdict gives exactly `colour "red" missing; action word "stops" found as "stopping"; 2 sentence(s), within the limit of 2`, the README wording.
- "stop, stopping or stopped for 'stops'": all three found, form as written.
- Limits: "pauses" does not match "stops", "ran" does not match "runs"; skis and sky share a stem; agrees and agreed, and focus and focuses, do not.
- Mock sentence: "Mock shot for a N-character prompt. The camera pushes in slowly." fails the action rule for stops, flips and pulls, so "a mock run scores false on every generation" still holds.
- Colour: keepsConstraints.ts and hasWholeWord.ts are untouched; the new test checks "A YELLOW apron." passes and "yellowish" and "golden" fail with the reason `colour "yellow" missing`; it would pass on the old code too, which is right for a test that pins an unchanged decision.
- The note on old comments is true: a comment written before DEV-48 reads `action word "stops" found` without `as "..."`.
- Diff: README 12 added/5 removed, one test of 8 lines, a 2-line comment in verbStem.ts; no code behaviour change; no dependency; no Korean text, tracker links or session IDs.

#### Findings
- [nit] tools/langfuse-test/README.md:141 — "In real outputs a missed colour was a different word" and "a looser match would not have changed a verdict" rest on one miss in 12 mock-free outputs; say how many outputs were looked at ("in the 12 outputs checked, the one missed colour was a different word") so the claim is not read as general.
- [nit] tools/langfuse-test/README.md:143 — the sentence "Known limits: sentences are counted at" still breaks after "at"; join it on one line.

### Round 1 · Review 2: DEV-49 — PASS

The real dry run matched DEV-48 byte for byte. All 12 comments and verdicts were unchanged, with eight passes.

Reviewed c006674cba52f972e8d4aa6264ddbd4179bc9a34..ca11a328f6426d290adeda794c49aede0cb427e9. No blockers.

#### Checks
- The real-session dry run exited 0. Compared the full output and separately matched all 12 rows by observation ID. The only colour miss still passed the action and sentence checks. No model calls or Langfuse writes.
- Reviewed the full tool README against the previously inspected outputs. It contains no real session or observation IDs, multiword quotations from generated text, internal names, tracker links or non-English prose. The example is a reproducible score comment.
- The only production change is a comment in verbStem.ts. TypeScript emitted identical JavaScript with comments removed. The colour, action and sentence implementations and dependencies are unchanged.
- Reproduced the README example and all five matching limits. With the other rules passing, YELLOW passed and yellowish and golden both failed with the expected colour reason.
- Root npm test passed 2/2, npm run build exported iOS and Android, and npm run typecheck passed. Tool lint, typecheck and all 61 tests passed. git diff --check passed and the tree stayed clean.

#### Findings
- [nit] tools/langfuse-test/README.md:128 — The previous wording applies to successful action matches. A previously missing action can still read `missing`, or become a match when rescored. Say “Older comments for matched actions say `found` without naming the form until the generation is scored again.”
- [nit] tools/langfuse-test/README.md:141 — Specify that allowing word forms alone would have left the 12 verdicts unchanged. The broader claim about any looser match could include accepting “golden” for “yellow”, which would change the one colour failure to a pass.
