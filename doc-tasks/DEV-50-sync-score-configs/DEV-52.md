<!-- devloop-doc story=DEV-50 task=DEV-52 -->
# DEV-52 · npm run sync-score-configs (dry run by default, --run creates) and the README

Story: [DEV-50](README.md) · Jira: DEV-52

| Item | Value |
|---|---|
| Result | done, both reviews passed on `04f6cfc` |
| Fix rounds | 0 |
| Commits | [`d901c38...04f6cfc`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/d901c387ae60786a3ca758a404cbca206346415a...04f6cfc3acac8dcb973781f3e800f0463286c435) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
`src/sync-score-configs.ts` (`npm run sync-score-configs`) prints one line per config: would create or created, already present with notes, or mismatch with what differs. It is a dry run by default, and `--run` creates the missing configs. A mismatch exits non-zero and creates nothing in both modes. `parseSyncConfigArgs.ts` accepts only `--run`, once, before any network call. `createMissingConfigs.ts` names the configs created before a failed create and the one that failed. The reader also checks names against the API's documented rule.
In the README, the command replaces the UI steps for creating `human_quality`. The create path was not run against a server in this Story: it is covered by unit tests with a fake API. A dry run against a local Langfuse planned one create and one already present.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`04f6cfc`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/04f6cfc3acac8dcb973781f3e800f0463286c435) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-52 — PASS

The command, its argument parsing, the part-way create error, the name rule and the README meet the acceptance; the outputs and exit codes I ran match the README; nits only.

Commits: d901c38..04f6cfc  ·  Checks: tools/langfuse-test lint PASS, typecheck PASS, test PASS (72/72); GET only against the local server, --run never used, nothing written to Langfuse

#### Run by hand (local server, dry run)
- Clean dry run: `keeps_constraints: would create`, `human_quality: already present; the description differs (not compared)`, `dry run: nothing written. Add --run to create the missing configs.`; exit 0. Matches the README (`would create`, `already present`, the description note).
- Refused: `--mock`, `--run --run` and `run` each print `Error: Unknown or repeated argument <arg>. Usage: sync-score-configs [--run]` and exit 1, before any network call (the parser runs first); same style as score-run.
- Mismatch (temporary edit `max_value: 10`, restored with `git checkout`, working tree clean after): `human_quality: mismatch: maximum is 5 in Langfuse (config <id>), 10 in the file`, then `mismatch: fix the config in Langfuse or the file; nothing was written`; exit 1, as the README says. With --run the same mismatch throws in syncScoreConfigs before any create (unit-tested in DEV-51); I did not run that path against the server.
- Part-way failure: createMissingConfigs rethrows `created: <names or (none)>; failed: <name>: <message>`; the new test (second of three creates fails) checks the exact message and that the third is never tried.
- Name rule: the client types say at most 80 characters and "only letters, numbers, underscores, spaces, periods, parentheses, and hyphens"; the reader's `/^[A-Za-z0-9_ .()-]{1,80}$/` is that rule read as ASCII letters; tests refuse `a/b` and 81 characters.
- Definition file and comparison rules unchanged. README: UI creation steps replaced by the command, three outcomes, the mismatch note, the definition file listed, hand-scoring and "where to look" kept. Budget 117 added, 9 removed (126 reported): fine.

#### Findings
- [nit] tools/langfuse-test/src/sync-score-configs.ts:28 — in a plan with a mismatch the dry run still prints `keeps_constraints: would create`, yet a --run would create nothing; print `would create (not while a mismatch remains)` when any entry is a mismatch, or move the mismatch line first.
- [nit] tools/langfuse-test/README.md:161 — "The configs show in the project settings, under score configs" names a menu label that was not checked in the UI; word it as a place to look ("in the project settings, find the score configs").
- [nit] tools/langfuse-test/src/lib/scoreConfigs/readScoreConfigFile.ts:29 — `!name.trim()` is now covered by the regex only when the name is blank spaces (a name of spaces passes the regex); keep it, but the error text says "1 to 80 letters ..." for a blank name too, which is acceptable.

### Round 1 · Review 2: DEV-52 — PASS

A mismatch blocks every create, including a missing definition listed first. I verified both the control flow and the entry script offline. The README points to the right place.

#### Checks

- Reviewed d901c387ae60786a3ca758a404cbca206346415a..04f6cfc3acac8dcb973781f3e800f0463286c435 and review 1. The score definitions and comparison rules are unchanged. Clean tree and git diff --check passed.
- Root npm test passed 2/2 with a Watchman recrawl warning. npm run build exported iOS and Android. npm run typecheck passed.
- In tools/langfuse-test, npm run lint and npm run typecheck passed. npm test passed 72/72, including the partial failure test that checks the first success, the second failure and no third attempt.
- GET of local health returned Langfuse 4.98.0. All command probes ran offline with in-memory fakes. No write flag was used against any server. No Langfuse writes or model calls.

#### Why the mismatch blocks writes

The entry script at src/sync-score-configs.ts:13–16 passes the parsed write flag directly to syncScoreConfigs. At src/lib/scoreConfigs/syncScoreConfigs.ts:13–17 the library awaits every page, plans all definitions, then checks all mismatches in write mode. Any mismatch throws before createMissingConfigs, the only caller of scoreConfigs.create. The rejection reaches runScript, which sets exit code 1. Dry mode returns the plan before the write logic. The entry script prints the plan, reports the mismatch and sets exit code 1 itself.

The committed tests exercise the parser and library separately. In particular, syncScoreConfigs.test.ts:19–23 passes true directly and asserts zero creates. They do not exercise the entry script. I ran the actual entry module with synthetic arguments, real YAML and runScript, replacing the client and telemetry modules in memory and blocking network access. The fake returned the matching name only on page two.

| Offline case | Exit | Fake reads | Fake creates |
| --- | --- | --- | --- |
| Missing first definition, second mismatched, write mode | 1 | 2 | 0 |
| Same mismatch, dry mode | 1 | 2 | 0 |
| Clean dry run | 0 | 2 | 0 |
| Clean write mode as a positive control | 0 | 2 | 1, keeps_constraints only |
| Unknown flag or repeated write flag | 1 each | 0 | 0 |

#### UI and public text

The [project settings menu](https://github.com/langfuse/langfuse/blob/v4.98.0/web/src/features/projects/ProjectSettingsPage.tsx#L285-L291) says “Scores Configs” with slug “scores”. The [page heading](https://github.com/langfuse/langfuse/blob/v4.98.0/web/src/features/score-configs/components/ScoreConfigSettings.tsx#L4-L23) says “Score Configs” above the table. Visibility requires [scoreConfigs:read](https://github.com/langfuse/langfuse/blob/v4.98.0/web/src/features/projects/ProjectSettingsPage.tsx#L79-L82). README line 162 gives a correct descriptive location.

The runtime config ID helps distinguish same-name configs. Keep it local and replace it with a placeholder in published output. I found no real config ID in tracked READMEs, tests or task records. The tests use synthetic c1 and c2. No task records changed.

#### Findings

- [nit] tools/langfuse-test/src/sync-score-configs.ts:27 — On a mixed dry run stdout says “would create” while the final explanation that nothing was written goes to stderr. The mismatch line, nonzero exit and README make this nonblocking. I would clarify it now if editing the output. Use “would create after mismatches are resolved” when the plan contains a mismatch.
- [nit] tools/langfuse-test/src/lib/scoreConfigs/readScoreConfigFile.ts:11 — The name regex accepts ASCII letters and digits. The [server rule](https://github.com/langfuse/langfuse/blob/v4.98.0/packages/shared/src/domain/score-configs.ts#L10-L19) accepts Unicode letters and numbers. Both shipped names pass. Describe the ASCII subset explicitly or use the server character classes with a separate 80-code-unit limit and a boundary test.
