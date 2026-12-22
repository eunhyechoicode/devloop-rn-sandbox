<!-- devloop-doc story=DEV-63 task=DEV-76 -->
# DEV-76 · README section for the agentplay session viewer

Story: [DEV-63](README.md) · Jira: DEV-76

| Item | Value |
|---|---|
| Type | Task |
| Result | done, the reviews passed on `3e07a97` |
| Fix rounds | 1 |
| Commits | [`33bb5df...3e07a97`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/33bb5df801744d15c7454a7f5bc75756988d924c...3e07a9703336cfd30bee874ba113e1c2119db405) |
| Lane | normal |
| Developer | Claude Opus 5.5 medium |
| Review | GPT-6.3-Astra medium |
| Filter | Claude Sonnet 5.5 low |

## What changed

<!-- what-changed:start -->
Added `## agentplay (on the agent machine, on demand)` at the end of `README.md` and a
`tools/agentplay/` bullet under "What is here". It covers starting `view.sh`, the tunnel, finding a
Story's sessions, sharing one session and the limits. A reviewer found that bare `agentplay` is
never on the PATH, so a sentence says to run the `list`, `stats` and `export` examples as
`AGENTPLAY_NO_NETWORK=1 uvx agentplay@0.2.6`. Those commands were not checked against agentplay.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review | Filter |
|---|---|---|---|
| 1 | [`123d6f3`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/123d6f33a68bb10fed3b99b343f75711ad1624f2) | FAIL | FAIL |
| 2 | [`3e07a97`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/3e07a9703336cfd30bee874ba113e1c2119db405) | PASS | PASS |

## Review reports

### Round 1 · Review: DEV-76 — FAIL

The README covers the viewer, tunnel, limits and privacy instructions. The documented setup leaves three example commands unavailable.

Commits: 33bb5df..123d6f3 · Checks: npm test passed (13 tests), npm run typecheck passed, EXPO_NO_DOTENV=1 npm run build passed for iOS and Android. Only README.md changed. git diff --check passed.

#### Findings
- [blocker] README.md:131–135 — A person with only the documented uv prerequisite who starts the viewer and then tries the list, stats or export examples gets “command not found”. The script invokes a pinned tool through uvx for its own process and never puts agentplay on the user's PATH. Keep the Story's examples and add a sentence before them explaining that for all three commands, replace the leading `agentplay` with `AGENTPLAY_NO_NETWORK=1 uvx agentplay@0.2.6` on the agent machine. No installation or script change is needed.

Reviewed the invocation statically against view.sh. Jest isolates its fake uvx on PATH. I did not run the script directly, invoke real uvx, download, install or run agentplay. The subcommand flags were compared with the Story only.

### Round 1 · Filter: DEV-76 — FAIL

kept 1, dropped 0

Commits: 33bb5df..123d6f3  ·  Review: FAIL

#### Findings
- [blocker] README.md:131 — the list/stats/export examples use bare `agentplay`, which is never on PATH (view.sh only runs it through uvx); a reader gets "command not found" — add a sentence before them: for all three commands, replace the leading `agentplay` with `AGENTPLAY_NO_NETWORK=1 uvx agentplay@0.2.6`; no install, no script change

### Round 2 · Review: DEV-76 — PASS

The full range changes only README.md. The section covers on-demand startup, the laptop tunnel, Story lookup, viewer limits and safe sharing. It discloses no server identifiers.

Commits: 33bb5df..3e07a97 · Checks: npm test passed (13 tests), npm run typecheck passed, EXPO_NO_DOTENV=1 npm run build passed for iOS and Android, git diff --check passed.

#### Findings
Round 1 blocker fixed. README.md lines 128–131 explain how to substitute the pinned AGENTPLAY_NO_NETWORK=1 uvx agentplay@0.2.6 invocation on the agent machine for list, stats and export. No remaining findings.

Compared the commands with the Story and unchanged script by inspection. Jest used its fake uvx. I did not invoke view.sh directly or run real uvx. I did not install, download or run agentplay. The CLI flags were not independently verified.

### Round 2 · Filter: DEV-76 — PASS

kept 0, dropped 0 (round 1 blocker fixed)

Commits: 33bb5df..3e07a97  ·  Review: PASS

#### Findings
None.
