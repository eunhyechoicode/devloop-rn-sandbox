<!-- devloop-doc story=DEV-4 pr=3 tasks=2 -->
# DEV-4 · Enable pstack and egm plugins in the project's .claude/settings.json

| Item | Value |
|---|---|
| Jira | DEV-4 |
| Pull request | [#3](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/3) |
| Branch | `story/DEV-4-claude-plugins` |
| Base commit | [`f1caef9`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/f1caef9b93de8f790024428525f990a71c38fa2b) |
| Started | 2026-12-17 12:48:08 UTC |
| Sub-tasks | 2 |
| Team | Claude Fable 5.2 (conductor, final review) · Claude Opus 5.5 (developer) · Claude Sonnet 5.5 (review 1) · GPT-6.3-Astra (review 2, build and test) |

## Why

Any Claude Code session opened in this repo, including the devloop agents, gets the same pstack and egm plugins, pinned to the same commits as the team template. Nothing is installed machine-wide.

## Acceptance criteria

- .claude/settings.json holds exactly the two marketplaces (pinned) and the two enabled plugins.
- A fresh session in this repo lists the pstack and egm skills.
- No machine-wide or user-scope install is needed or made.
- No internal names, issue-tracker URLs or non-English text in the diff, commit or PR (public repo).

## Sub-tasks

| Sub-task | Summary | Done by | Last commit | Fix rounds | Review 1 | Review 2 |
|---|---|---|---|---|---|---|
| [DEV-6](DEV-6.md) | Add .claude/settings.json with the two pinned marketplaces and the two enabled plugins | AI | [`f490b27`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/f490b278fbb473d824ab5e6cff0d1b341f4d6c9c) | 1 | PASS | PASS |
| [DEV-7](DEV-7.md) | Document the one-time project-scope plugin install in the README | AI | [`f44aa82`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/f44aa82c71e9cb2a775bbd148b0755ea578a5220) | 1 | PASS | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-6](DEV-6.md) | Review 2 on `3e1052c` | blocker | claude-settings.test.ts:3 — The default JSON import can select a nested value instead of the whole settings object. In a temporary copy, I placed the expected object under `default` and added `__esModule: true`, `hooks: {}` and `permissions: {}` at the top level. Both Jest and TypeScript passed e... | fixed; both reviews passed on `f490b27` |
| [DEV-7](DEV-7.md) | Review 1 on `b16b52e` | blocker | README.md:20-22 — "Claude Code then offers to add the two marketplaces and install the plugins ...; accept", with the commands in step 2 introduced by "Or". A reader who follows step 1 gets the marketplaces but no plugins. | fixed; both reviews passed on `f44aa82` |
| [DEV-7](DEV-7.md) | Review 2 on `f44aa82` | nit | README.md:41 — The [skills reference](https://code.claude.com/docs/en/skills) says the short command works only when no other command claims the name. Use `/pstack:poteto-mode` as the unambiguous spelling, optionally retaining the shorter alias. | noted; did not block |
| [DEV-7](DEV-7.md) | Review 2 on `f44aa82` | nit | README.md:23 — Step 1 leaves the reader in an interactive session. Specify that the two install commands run in a shell in the same checkout, then return to the session for reload. This keeps the CLI commands distinct from the in-session command. | noted; did not block |

## Pull request

The Codex build and test, the final review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
