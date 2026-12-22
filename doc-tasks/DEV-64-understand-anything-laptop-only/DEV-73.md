<!-- devloop-doc story=DEV-64 task=DEV-73 -->
# DEV-73 · README section "Understand-Anything (laptop only)"

Story: [DEV-64](README.md) · Jira: DEV-73

| Item | Value |
|---|---|
| Type | Task |
| Result | done, the reviews passed on `fa88765` |
| Fix rounds | 0 |
| Commits | [`c5dbbff...fa88765`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/c5dbbff602857b2c521c4531ad67f7be45516c0c...fa88765cfea673b02310ce1378dd6445a05f7fb4) |
| Lane | normal |
| Developer | Claude Opus 5.5 medium |
| Review | GPT-6.3-Astra medium |
| Filter | Claude Sonnet 5.5 low |

## What changed

<!-- what-changed:start -->
Added the section `## Understand-Anything (laptop only)` at the end of `README.md`, after
`## Claude Code plugins` (left unchanged). It says the plugin is not enabled in
`.claude/settings.json` and must not be installed where the agents run, because its hooks attach to
every session of the account. It lists prerequisites, the install and usage commands,
`UA_NO_UPDATE_CHECK=1`, the ban on `--auto-update` and `/understand-publish`, and the cost caution.
Commands are copied from the task; they were not checked against the plugin's own docs.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review | Filter |
|---|---|---|---|
| 1 | [`fa88765`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/fa88765cfea673b02310ce1378dd6445a05f7fb4) | PASS | PASS |

## Review reports

### Round 1 · Review: DEV-73 — PASS

Only README.md changed. The new section covers laptop-only use, agent session hooks, prerequisites, official installation, all requested commands, update and publishing restrictions, shared-account timing and human review. Claude settings and automation are unchanged.

Commits: c5dbbff..fa88765 · Checks: npm test passed (3 tests), claude-settings.test.ts passed separately, npm run typecheck passed, EXPO_NO_DOTENV=1 npm run build passed on iOS and Android. git check-ignore confirmed the graph path. Reviewed the wording manually against the Story without installing the plugin on the agent machine.

#### Findings
- [nit] README.md:79 — The bash fence labels the two Claude Code slash commands as shell commands. Use a text fence and introduce the block with “In Claude Code on your laptop, run the following commands.”

### Round 1 · Filter: DEV-73 — PASS

kept 0, dropped 0 (review has one nit, left as a nit)

Commits: c5dbbff..fa88765  ·  Review: PASS

#### Findings
- [nit] README.md:79 — bash fence labels Claude Code slash commands as shell; use a text fence
