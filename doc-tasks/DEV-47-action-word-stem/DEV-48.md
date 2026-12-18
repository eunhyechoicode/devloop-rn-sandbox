<!-- devloop-doc story=DEV-47 task=DEV-48 -->
# DEV-48 · Action rule matches inflected forms of the action word and names the form it matched

Story: [DEV-47](README.md) · Jira: DEV-48

| Item | Value |
|---|---|
| Result | done, both reviews passed on `c006674` |
| Fix rounds | 1 |
| Commits | [`19e929f...c006674`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/19e929f6619afda446ee2bc85d6743c9227bafaa...c006674cba52f972e8d4aa6264ddbd4179bc9a34) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
The action rule in `tools/langfuse-test/src/lib/scores` now matches regular forms of the action's first word, not only its exact form. `verbStem.ts` cuts one ending (ing, ed, s), then a final e, then a doubled final consonant, and turns a final i into y. So stops/stopping/stopped, passes/passing and carries/carrying each share a stem; the review fix moved the e cut before the doubled-consonant cut and added the i-to-y step. A stem keeps at least three letters, and irregular verbs are out of scope.
`findWordForm.ts` returns a `WordMatch` that carries the form as written in the text. `keepsConstraints.ts` builds the reason from it (`action word "stops" found as "stopping"`), so an exact match now also reads `found as "..."`. On a read-only dry run of 12 real outputs, this moved one verdict: 7 passing became 8 ("pulls" found as "pulled").
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`14649c1`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/14649c14f3b6a38bd2ae94126c85ab91334047a8) | FAIL | — |
| 2 | [`c006674`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/c006674cba52f972e8d4aa6264ddbd4179bc9a34) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-48 — FAIL

The action rule works for stops, pulls and flips and for every acceptance example, but the stem gives the -es form of a verb ending in ss a different stem than its other forms, so a correct text is scored as missing the action.

Commits: 19e929f..14649c1  ·  Checks: tools/langfuse-test lint PASS, typecheck PASS, test PASS (60/60); no network use, no Langfuse access, no --run

#### What I checked and found right
- stops/stop/stopping/stopped, pulls and flips forms match; the reason reads `action word "stops" found as "stopping"` (form as written in the text); the missing wording, the separator and one reason per rule are unchanged; colour and sentence rules and the README are untouched.
- Whole words: "stopwatch", "pulley", "backstops", "stoop", "pulse", "walker" do not match; a missing word fails; an empty word fails.
- The text is scanned once (findWordForm returns `{found, form}`); no new dependency. keepsConstraints.test.ts "stopping" would fail on the old code.
- Budget: 101 added, 5 removed, about the 106 reported; new tests sit next to their modules.

#### Probe of verbStem (stem equal = match)
- ss/zz verbs, -es form vs every other form: passes/pass/passing/passed → `pass` vs `pas`; misses/miss; crosses/cross/crossing; the same for kisses, presses, tosses, buzzes — all MISS. Cause: the doubled-consonant cut runs before the final-e cut, and "passes" only becomes "pass" after the e cut, so it keeps its double s while "pass", "passing" and "passed" lose one.
- -ies verbs: carries → `carri` but carry/carrying → `carry` (hurries, tries, flies the same); carried matches carries only.
- Silent-e cut can match unrelated nouns and adjectives: spins/spine, pans/pane, caps/cape, taps/tape, hops/hope, cuts/cute, stops/stopes. Likelihood in a shot description of the same scene is low; the owner said the stem is crude, so this is accepted.
- Fine: pushes/push/pushing, watches/watch, moves/move/moving/moved, runs/running, sits/sitting, hugs/hugged, closes/closing (all MATCH); irregular forms (ran, rode, bent, goes/going) miss, as stated out of scope.
- Wrong match worth knowing: noun use ("a bus stop", "stop-motion") counts as found — by design.

#### Findings
- [blocker] tools/langfuse-test/src/lib/scores/verbStem.ts:21 — verbs ending in a doubled consonant before -es (passes, crosses, kisses, presses, tosses, misses) get a stem that differs from their other forms, so "passes" is not matched by "passing", "passed" or "pass"; "crosses" and "kisses" are plausible shot actions. Cut the final e first (line 22), then the doubled consonant (line 21), and add to verbStem.test.ts a group `["passes","pass","passing","passed"]` and `["crosses","cross","crossing","crossed"]` (it fails now).
- [nit] tools/langfuse-test/src/lib/scores/verbStem.ts:19 — -ies verbs: carries/carrying (hurries, tries) do not share a stem; when the ending is `s` and the word ends in `ies`, turn it into `y` first, and test carries/carry/carrying/carried. Not in the acceptance, but "carries" is a plausible action; fine to defer with a comment next to the irregular-verbs one.
- [nit] tools/langfuse-test/src/lib/scores/verbStem.ts:5 — the comment about irregular verbs lives in the doc of verbStem; the task asked for it stated once, which it is — keep it, and add the -ies and sibilant (watches) limits there too.

### Round 2 · Review 1: DEV-48 — PASS

The round-1 blocker is fixed and the earlier matches still hold; the whole task diff meets the acceptance; nits only.

Commits: 19e929f..c006674 (14649c1, c006674)  ·  Checks: tools/langfuse-test lint PASS, typecheck PASS, test PASS (60/60); no network use, no Langfuse access, no --run

#### Round-1 blocker
Fixed. verbStem.ts now cuts the ending, then the final e, then a doubled final consonant, then turns a final i into y. passes/pass/passing/passed share `pas`, crosses/cross/crossing/crossed share `cros` (before: `pass` vs `pas`). The new test groups for passes, crosses and carries fail on the previous head.

#### Probe on the new order (every group's forms share one stem unless listed under Misses)
- Earlier list, unchanged stems: stops, pulls, flips, closes, pushes, watches, moves, runs, sits, hugs (and waves, dances, rides, pans, jogs, plays, stays, buys, fixes).
- Newly fixed: passes, crosses, kisses, misses, tosses, buzzes; carries, hurries, tries, cries, spies, dries, flies, empties.
- Whole words still hold: stopwatch, stoop, pulley, pulse, flop, pasta are not matches.
- Misses (all out of scope or irregular): agrees/agreeing vs agreed (`agre` vs `agr`, also before this round); ties/tie vs tied and lies/lie vs lying (irregular -ie); the other irregular forms stay out of scope as stated.
- Wrong matches from the new i→y step: skis/ski/skiing/skied → `sky`, so action "skis" matches the word "sky" and "skies" (a visible sky is common in shot text); taxis → `taxy`. Developer stated the ski/sky side effect. Not a blocker: "skis" is an unlikely first action word.
- Wrong matches from the silent-e cut, unchanged from round 1 and accepted as crude: spins/spine, pans/pane, stops/stopes.

#### Task diff (base..head)
Scope as before: 8 files, 109 added, 5 removed (round 1 reported 106); the colour rule, the sentence rule and the README are untouched; new tests sit next to their modules; lint rules hold (named constants ENDING_I and ENDING_Y, no one-letter names, functions under 25 lines).

#### Findings
- [nit] tools/langfuse-test/src/lib/scores/verbStem.ts:25 — a stem ending in i becomes y for every word: `skis`/`sky` and `taxis`/`taxy` collide; add a line in the doc comment naming the "ski" case, or only convert when the removed ending was `ies`/`ied` (keeps skis as `ski`).
- [nit] tools/langfuse-test/src/lib/scores/verbStem.ts:6 — `agrees` and `agreed` still get different stems (`agre` vs `agr`) because the e is cut after "ed" only when the word is long enough; list -ee verbs next to the irregular-verb limit in the comment.

### Round 2 · Review 2: DEV-48 — PASS

All seven earlier passes held. The only new pass correctly recognized “pulled” as a form of “pulls”.

Reviewed 19e929f6619afda446ee2bc85d6743c9227bafaa..c006674cba52f972e8d4aa6264ddbd4179bc9a34. All eight changed files are in the score module. No blockers.

#### Dry runs
Matched the 12 results to the earlier main run by observation ID. I read the model and output of each generation by GET and checked every reported form in context. Colour and sentence reasons stayed identical for all 12.

| Model | sh012 | sh021 | sh034 |
|---|---|---|---|
| gemini-4-hydrogen | pass, stops | pass, flips | pass, pulls |
| gemini-pro-latest | pass, stops | pass, flips | pass, pulls |
| gemini-3.5-flash-lite | fail, pauses | fail, yellow missing | fail to pass, pulled |
| gemini-3.8-flash | fail, halts | pass, flips | fail, slides |

- The only change was gemini-3.5-flash-lite on sh034. The comment said `action word "pulls" found as "pulled"`. The book is pulled from the top shelf, a valid passive verb. All eight passes describe the intended action. No noun or unrelated word produced a pass. The four failures reflect three synonyms and a golden apron without the required yellow word.
- All 12 generations in the existing mock session still failed, with both colour and action missing. Both dry runs exited 0. The real session's 12 traces still had zero scores. No model calls or Langfuse writes.

#### Checks
- Root npm test passed 2/2, npm run build exported iOS and Android, and npm run typecheck passed. Tool lint, typecheck and all 60 tests passed. git diff --check passed and the tree stayed clean.
- Ran the new keepsConstraints regression test against the base implementation in isolation. It failed on “stopping” with the old missing-word reason and passed on the reviewed head.
- Independently checked the four forms each of stops, pulls, flips, passes and crosses. The match preserved case and excluded surrounding punctuation. Adjoining letters, digits and underscores prevented matches. The matcher returns the first matched token and the comment uses it directly. The separator, missing wording, other rules, README and dependencies stayed unchanged.

#### Findings
- [nit] tools/langfuse-test/src/lib/scores/verbStem.ts:23 — A base verb ending in a single s may lose that s. “focus” becomes “focu” while “focuses”, “focusing” and “focused” become “focus”. Document this limit alongside the known ski/sky collision and differing stems for agrees/agreed, or add a focused test before expanding the supported actions. None affects the three current actions.
