<!-- devloop-doc story=DEV-63 task=DEV-75 -->
# DEV-75 · tools/agentplay/view.sh with its fake-uvx tests and shellcheck in CI

Story: [DEV-63](README.md) · Jira: DEV-75

| Item | Value |
|---|---|
| Type | Task |
| Result | done, the reviews passed on `33bb5df` |
| Fix rounds | 1 |
| Commits | [`561bfec...33bb5df`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/561bfec5f32cbba07abc9a8f24ec107fcb4c1c10...33bb5df801744d15c7454a7f5bc75756988d924c) |
| Lane | hard |
| Developer | Claude Opus 5.5 xhigh |
| Review | GPT-6.3-Astra high |
| Filter | Claude Opus 5.5 medium |

## What changed

<!-- what-changed:start -->
Added `tools/agentplay/view.sh`: a person runs it on demand to start agentplay 0.2.6 through
`uvx` (`AGENTPLAY_NO_NETWORK=1`, `view --no-open --agents claude-code,codex`), serving on
127.0.0.1:7317 only. It takes only `--since <value>` (default `7d`), prints the laptop SSH tunnel
first, and refuses to start while something listens on the port. `agentplay-view.test.ts` runs it
with a fake `uvx`; CI's shellcheck step now also covers `tools/agentplay/*.sh`. The real agentplay
was never installed or run.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review | Filter |
|---|---|---|---|
| 1 | [`0de5613`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/0de5613eeb0e24336d3c9cb443fa120565c39a46) | FAIL | FAIL |
| 2 | [`33bb5df`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/33bb5df801744d15c7454a7f5bc75756988d924c) | PASS | PASS |

## Review reports

### Round 1 · Review: DEV-75 — FAIL

The argument parser forwards extra or missing values to the fake uvx instead of reporting usage.

Commits: 561bfec..0de5613 · Checks: npm test -- --ci passed (3 suites, 10 tests), npm run typecheck passed, EXPO_NO_DOTENV=1 npm run build passed for iOS and Android, bash -n and git diff --check passed.

#### Findings
- [blocker] tools/agentplay/view.sh:19–24 — With only a fake uvx on PATH and port 7317 free, arguments `--since 1d --since 2d` invoked it with `2d` and exited 0. The second pair is extra under the single optional pair in the usage. Also, `--since ''` and `--since --port` invoked it with an empty string and an unsupported option respectively. Accept zero arguments or exactly one --since pair with a nonempty value, rejecting a following long option as missing the value. Otherwise call usage before the probe. Add these inputs to agentplay-view.test.ts:75 and assert nonzero exit, usage and no fake call. No date parsing is needed.

#### Verification
The script is executable. Tests use a PATH containing only the fake. The default, explicit date, pinned arguments, offline variable, tunnel text and occupied loopback listener behaved as specified. In a temporary copy, changing the pin failed both success tests and disabling the probe failed the listener test. The change adds the shellcheck glob and no startup hooks. No AGENTS.md at this commit.

Only Bash 3.2 was available. ShellCheck and newer Bash were unavailable locally and pull request CI has yet to run. No real uvx or agentplay was used.

### Round 1 · Filter: DEV-75 — FAIL

Kept 1 blocker, dropped 0.

Commits: 561bfec..0de5613  ·  Review: FAIL

#### Findings
- [blocker] tools/agentplay/view.sh:19-24 — the parser does not hold the acceptance point "any other argument, or --since without a value, prints the usage and exits non-zero without calling uvx". Reproduced with only a fake uvx on PATH (env -i PATH=<fake dir>, port 7317 free): `--since 1d --since 2d` calls uvx with `--since 2d`; `--since ''` calls it with an empty value; `--since --port` calls it with `--since --port`. The usage allows at most one `--since SINCE` pair, and the test already rejects `--since 1d extra`, so a second pair is "any other argument"; an empty value or a following `--option` is "--since without a value". Fix: accept no arguments, or exactly `--since <value>` where the value is non-empty and does not start with `-`; anything else goes to usage before the port probe. Add `['--since','1d','--since','2d']`, `['--since','']` and `['--since','--port']` to the usage test.each in agentplay-view.test.ts:75 (exit 2, usage on stderr, no uvx call). No date parsing needed.

#### Dropped
(none)

### Round 2 · Review: DEV-75 — PASS

The round 1 argument blocker is fixed. All three regression tests fail with the old parser and pass on this head.

Commits: 561bfec..33bb5df · Checks: npm test -- --ci passed (3 suites, 13 tests), npm run typecheck passed, EXPO_NO_DOTENV=1 npm run build passed for iOS and Android. Bash syntax and git diff --check passed.

#### Findings
None outstanding.

#### Verification
Reviewed both commits. Repeated --since, an empty value, --port in the value position, a lone dash and -1d all print usage and exit 2 without calling the fake. Values containing spaces or a wildcard reach the fake intact as one argument. Removing the offline variable in a temporary copy failed both success tests.

The tests run the executable directly with a fake-only PATH. They cover the pinned arguments, 7d default, tunnel output in order and refusal while a loopback listener holds 7317. The only workflow change extends the ShellCheck command. No startup integration or local session data was added. The tree stayed clean.

Local Bash was 3.2. ShellCheck was unavailable locally and PR CI remains to be verified. No real uvx or agentplay was used.

### Round 2 · Filter: DEV-75 — PASS

Kept 0, dropped 0. The round 1 argument blocker is fixed and tested.

Commits: 561bfec..33bb5df  ·  Review: PASS

#### Findings
None. The parser in tools/agentplay/view.sh:19-27 accepts no arguments or exactly `--since <value>`, and rejects an empty value or one starting with `-` before the port probe. The review shows the regression inputs failing on the old parser and passing on this head. npm test, typecheck and build passed in the review. ShellCheck was unavailable locally, both to the reviewer and to me. The CI step at .github/workflows/ci.yml:17 runs it, and the script reads clean: every expansion is quoted and it uses no external commands besides uvx.

#### Dropped
(none)
