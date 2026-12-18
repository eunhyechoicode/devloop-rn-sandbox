<!-- devloop-doc story=DEV-47 pr=14 tasks=2 -->
# DEV-47 · keeps_constraints: match the action word by its stem, not the exact form

| Item | Value |
|---|---|
| Jira | DEV-47 |
| Pull request | [#14](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/14) |
| Branch | `story/DEV-47-action-word-stem` |
| Base commit | [`19e929f`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/19e929f6619afda446ee2bc85d6743c9227bafaa) |
| Started | 2026-12-18 03:45:32 UTC |
| Sub-tasks | 2 |
| Team | Claude Fable 5.2 (conductor, final review) · Claude Opus 5.5 (developer) · Claude Sonnet 5.5 (review 1) · GPT-6.3-Astra (review 2, build and test) |

## Why

A dry run on a real comparison session gave 7 pass and 5 fail, and four of the five failures were a missing action word. The rule matched the exact form, so an output with another form of the same verb failed. The scores would show the rule's strictness, not the difference between models.

## Acceptance criteria

- The action rule accepts inflected forms of the action's first word: stops, stop, stopping and stopped all match "stops"
- The score comment says which form matched
- The colour rule's matching is decided, and the decision and its reason are in the tool README
- Tests cover the inflected forms and a truly missing word; lint, typecheck and tests pass
- No model calls and nothing written to Langfuse

## Sub-tasks

| Sub-task | Summary | Done by | Last commit | Fix rounds | Review 1 | Review 2 |
|---|---|---|---|---|---|---|
| [DEV-48](DEV-48.md) | Action rule matches inflected forms of the action word and names the form it matched | AI | [`c006674`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/c006674cba52f972e8d4aa6264ddbd4179bc9a34) | 1 | PASS | PASS |
| [DEV-49](DEV-49.md) | Decide the colour rule's matching, pin it with a test and record both rules in the tool README | AI | [`ca11a32`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/ca11a328f6426d290adeda794c49aede0cb427e9) | 0 | PASS | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-48](DEV-48.md) | Review 1 on `14649c1` | blocker | tools/langfuse-test/src/lib/scores/verbStem.ts:21 — verbs ending in a doubled consonant before -es (passes, crosses, kisses, presses, tosses, misses) get a stem that differs from their other forms, so "passes" is not matched by "passing", "passed" or "pass"; "crosses" and "kisses" are plausible s... | fixed; both reviews passed on `c006674` |
| [DEV-48](DEV-48.md) | Review 1 on `14649c1` | nit | tools/langfuse-test/src/lib/scores/verbStem.ts:19 — -ies verbs: carries/carrying (hurries, tries) do not share a stem; when the ending is `s` and the word ends in `ies`, turn it into `y` first, and test carries/carry/carrying/carried. Not in the acceptance, but "carries" is a plausible action; fi... | fixed; both reviews passed on `c006674` |
| [DEV-48](DEV-48.md) | Review 1 on `14649c1` | nit | tools/langfuse-test/src/lib/scores/verbStem.ts:5 — the comment about irregular verbs lives in the doc of verbStem; the task asked for it stated once, which it is | fixed; both reviews passed on `c006674` |
| [DEV-48](DEV-48.md) | Review 1 on `c006674` | nit | tools/langfuse-test/src/lib/scores/verbStem.ts:25 — a stem ending in i becomes y for every word: `skis`/`sky` and `taxis`/`taxy` collide; add a line in the doc comment naming the "ski" case, or only convert when the removed ending was `ies`/`ied` (keeps skis as `ski`). | noted; did not block |
| [DEV-48](DEV-48.md) | Review 1 on `c006674` | nit | tools/langfuse-test/src/lib/scores/verbStem.ts:6 — `agrees` and `agreed` still get different stems (`agre` vs `agr`) because the e is cut after "ed" only when the word is long enough; list -ee verbs next to the irregular-verb limit in the comment. | noted; did not block |
| [DEV-48](DEV-48.md) | Review 2 on `c006674` | nit | tools/langfuse-test/src/lib/scores/verbStem.ts:23 — A base verb ending in a single s may lose that s. “focus” becomes “focu” while “focuses”, “focusing” and “focused” become “focus”. Document this limit alongside the known ski/sky collision and differing stems for agrees/agreed, or add a focused... | noted; did not block |
| [DEV-49](DEV-49.md) | Review 1 on `ca11a32` | nit | tools/langfuse-test/README.md:141 — "In real outputs a missed colour was a different word" and "a looser match would not have changed a verdict" rest on one miss in 12 mock-free outputs; say how many outputs were looked at ("in the 12 outputs checked, the one missed colour was a different word")... | noted; did not block |
| [DEV-49](DEV-49.md) | Review 1 on `ca11a32` | nit | tools/langfuse-test/README.md:143 — the sentence "Known limits: sentences are counted at" still breaks after "at"; join it on one line. | noted; did not block |
| [DEV-49](DEV-49.md) | Review 2 on `ca11a32` | nit | tools/langfuse-test/README.md:128 — The previous wording applies to successful action matches. A previously missing action can still read `missing`, or become a match when rescored. Say “Older comments for matched actions say `found` without naming the form until the generation is scored again.” | noted; did not block |
| [DEV-49](DEV-49.md) | Review 2 on `ca11a32` | nit | tools/langfuse-test/README.md:141 — Specify that allowing word forms alone would have left the 12 verdicts unchanged. The broader claim about any looser match could include accepting “golden” for “yellow”, which would change the one colour failure to a pass. | noted; did not block |

## Pull request

The Codex build and test, the final review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
