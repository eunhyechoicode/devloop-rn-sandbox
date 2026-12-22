<!-- devloop-doc story=DEV-63 pr=22 tasks=2 -->
# DEV-63 · agentplay: start the session viewer on demand with a pinned version, localhost only, and document the tunnel

| Item | Value |
|---|---|
| Jira | DEV-63 |
| Pull request | [#22](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/22) |
| Branch | `story/DEV-63-agentplay-view-script` |
| Base commit | [`561bfec`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/561bfec5f32cbba07abc9a8f24ec107fcb4c1c10) |
| Started | 2026-12-22 08:51:59 UTC |
| Work items | 2 |
| Team | conductor: Claude Fable 5.2 · developer: Claude Opus 5.5 medium · developer_hard: Claude Opus 5.5 xhigh · reviewer: GPT-6.3-Astra medium · reviewer_hard: GPT-6.3-Astra high · filter: Claude Sonnet 5.5 low · filter_hard: Claude Opus 5.5 medium |

## Why

Agentplay reads the agents' session logs read-only and draws what each session read, edited, retried and failed. A person starts it only to review a Story and stops it afterwards. This Story does not install, download or run agentplay; it only adds the script, its tests and the README section.

## Acceptance criteria

- A test with a fake uvx first on PATH shows that tools/agentplay/view.sh --since 1d calls it with exactly AGENTPLAY_NO_NETWORK=1 and the arguments agentplay@0.2.6 view --no-open --since 1d --agents claude-code,codex (version pinned, not @latest), and prints the tunnel command with placeholders only (ssh -N -L 7317:127.0.0.1:7317 <user>@<host>, then http://127.0.0.1:7317)
- A test shows that the script stops with a clear port message, without calling uvx, while port 7317 is in use; the server stays on 127.0.0.1 only
- README section says: the first start downloads the pinned agentplay version through uvx and nothing is downloaded until a person starts it; run it as the same user as the agents in a separate SSH window from the agent tmux sessions, Ctrl-C stops it; finding a Story's sessions (Story key in the session title; agentplay list --agents codex --since 1d --sort errors --limit 20; agentplay stats --since 7d); limits (not live, cost is a list-price estimate, sessions over 20k events are cut, ~/.agentplay keeps repo names, paths and the start of prompts); sharing one session (agentplay export with --path-mode dirs_only --no-titles, and remove remote before it leaves the machine)
- CI: tools/agentplay/*.sh is in the shellcheck step, and CI test passes including shellcheck
- agentplay is not installed, downloaded or run while building, reviewing or verifying, on any machine or in CI; it is not run as a service, not started from the Story loop or CI; nothing from ~/.agentplay and no machine names, users or paths of the dev server are committed
- The pull request and the Result Summary say what this Story did not check: that the real agentplay 0.2.6 starts and answers on port 7317

## Work items

| Key | Type | Summary | Done by | Last commit | Fix rounds | Review | Filter |
|---|---|---|---|---|---|---|---|
| [DEV-75](DEV-75.md) | Task | tools/agentplay/view.sh with its fake-uvx tests and shellcheck in CI | AI, hard lane | [`33bb5df`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/33bb5df801744d15c7454a7f5bc75756988d924c) | 1 | PASS | PASS |
| [DEV-76](DEV-76.md) | Task | README section for the agentplay session viewer | AI, normal lane | [`3e07a97`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/3e07a9703336cfd30bee874ba113e1c2119db405) | 1 | PASS | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-75](DEV-75.md) | Filter on `0de5613` | blocker | tools/agentplay/view.sh:19-24 — the parser does not hold the acceptance point "any other argument, or --since without a value, prints the usage and exits non-zero without calling uvx". Reproduced with only a fake uvx on PATH (env -i PATH=<fake dir>, port 7317 free): `--since 1d --since 2d` calls... | fixed; the reviews passed on `33bb5df` |
| [DEV-76](DEV-76.md) | Filter on `123d6f3` | blocker | README.md:131 — the list/stats/export examples use bare `agentplay`, which is never on PATH (view.sh only runs it through uvx); a reader gets "command not found" | fixed; the reviews passed on `3e07a97` |

## Pull request

The build and test, the acceptance review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
