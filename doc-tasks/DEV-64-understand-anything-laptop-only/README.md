<!-- devloop-doc story=DEV-64 pr=21 tasks=2 -->
# DEV-64 · Understand-Anything: ignore .ua/ and document the laptop-only, on-demand setup

| Item | Value |
|---|---|
| Jira | DEV-64 |
| Pull request | [#21](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/21) |
| Branch | `story/DEV-64-understand-anything-laptop-only` |
| Base commit | [`daba437`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/daba437c44ca96f5e2b5b42cfc0e8a583a564113) |
| Started | 2026-12-22 07:18:28 UTC |
| Work items | 2 |
| Team | conductor: Claude Fable 5.2 · developer: Claude Opus 5.5 medium · developer_hard: Claude Opus 5.5 xhigh · reviewer: GPT-6.3-Astra medium · reviewer_hard: GPT-6.3-Astra high · filter: Claude Sonnet 5.5 low · filter_hard: Claude Opus 5.5 medium |

## Why

Understand-Anything adds hooks to every Claude Code session of the account it is installed in, so it is never installed on the machine where the agents run. A person installs it on their own laptop and runs it on demand. This Story only prepares the repo for that.

## Acceptance criteria

- .gitignore ignores .ua/: git check-ignore .ua/knowledge-graph.json matches
- README has a section 'Understand-Anything (laptop only)' that says: do not install it on the machine where the agents run and why (its hooks would attach to every agent session); it needs Claude Code, Node 22+, pnpm 10+ and a clone of this repo on the laptop; install from the official repo only (/plugin marketplace add KnowifyLab/Understand-Anything, then /plugin install understand-anything); use: git pull, then /understand --language ko, /understand-dashboard, /understand-diff for a Story's PR, /understand-explain, /understand-chat, /understand-onboard, /understand-domain; set UA_NO_UPDATE_CHECK=1, never use --auto-update or /understand-publish (uploads the graph); the first analysis is expensive, run it when the loop is idle if the laptop uses the agents' Claude account, and a person checks the LLM-written layers and descriptions
- .claude/settings.json is unchanged; the plugin is not enabled there
- No wrapper script, CI job or loop step is added for it, and .ua/ is not committed
- CI test passes

## Work items

| Key | Type | Summary | Done by | Last commit | Fix rounds | Review | Filter |
|---|---|---|---|---|---|---|---|
| [DEV-72](DEV-72.md) | Task | Ignore .ua/ in .gitignore | AI, normal lane | [`c5dbbff`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/c5dbbff602857b2c521c4531ad67f7be45516c0c) | 0 | PASS | PASS |
| [DEV-73](DEV-73.md) | Task | README section "Understand-Anything (laptop only)" | AI, normal lane | [`fa88765`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/fa88765cfea673b02310ce1378dd6445a05f7fb4) | 0 | PASS | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-73](DEV-73.md) | Review on `fa88765` | nit | README.md:79 — The bash fence labels the two Claude Code slash commands as shell commands. Use a text fence and introduce the block with “In Claude Code on your laptop, run the following commands.” | noted; did not block |

## Pull request

The build and test, the acceptance review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
