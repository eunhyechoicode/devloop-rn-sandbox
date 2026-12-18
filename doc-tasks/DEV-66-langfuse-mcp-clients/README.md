<!-- devloop-doc story=DEV-66 pr=20 tasks=2 -->
# DEV-66 · Connect the Langfuse MCP server to Claude Code and Codex, read only

| Item | Value |
|---|---|
| Jira | DEV-66 |
| Pull request | [#20](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/20) |
| Branch | `story/DEV-66-langfuse-mcp-clients` |
| Base commit | [`c877260`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/c877260529bea61b2756203fba69785abac2baef) |
| Started | 2026-12-18 10:38:07 UTC |
| Sub-tasks | 2 |
| Team | Claude Fable 5.2 (conductor, final review) · Claude Opus 5.5 (developer) · Claude Sonnet 5.5 (review 1) · GPT-6.3-Astra (review 2, build and test) |

## Why

Agents and people should read scored traces through the built-in Langfuse MCP server without being able to change data from the client.

## Acceptance criteria

- A project .mcp.json has a langfuse entry whose key comes from LANGFUSE_MCP_SECRET_KEY; the file holds no key and a session without the variable still starts.
- The project Claude Code settings deny every Langfuse MCP write tool; the settings test passes.
- The README gives the key file, the start commands, the Codex read-only snippet, the list checks, one read-only example and the limits of a client-side list.

## Sub-tasks

| Sub-task | Summary | Done by | Last commit | Fix rounds | Review 1 | Review 2 |
|---|---|---|---|---|---|---|
| [DEV-70](DEV-70.md) | Project .mcp.json for Langfuse and deny rules for its write tools | AI | [`b7b9aaa`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/b7b9aaa01439596c958917e538c56937e98d7931) | 0 | PASS | PASS |
| [DEV-71](DEV-71.md) | README: connect Claude Code and Codex to the Langfuse MCP server, read only | AI | [`6fe1482`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/6fe1482abe4ebdfaae0ddef5e50257727038bf96) | 0 | PASS | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-70](DEV-70.md) | Review 1 on `b7b9aaa` | nit | .claude/settings.json:36 — `mcp__langfuse__testEvaluator` is an exact name with no `_` or `*`. The live server lists 109 tools, 5 fewer than the source, and the permission docs warn at startup about a deny rule that matches no tool. If the live server does not list `testEvaluator`, Claude Code ma... | noted; did not block |
| [DEV-70](DEV-70.md) | Review 1 on `b7b9aaa` | nit | .claude/settings.json:22 — a deny list of prefixes does not cover a future write tool named with another verb (for example `remove`, `rename`, `apply`). The test's four-tool samples would not notice either. When the Langfuse version is raised, run the same check against its tool list. | noted; did not block |
| [DEV-70](DEV-70.md) | Review 1 on `b7b9aaa` | nit | claude-settings.test.ts:10 — the test checks 4 read and 4 write names. It is fine for this change; a longer list from the source would guard the version bump. | noted; did not block |
| [DEV-70](DEV-70.md) | Review 2 on `b7b9aaa` | nit | claude-settings.test.ts:10-12 — Four write samples exercise only four of the fifteen deny rules. Removing any of the other eleven would pass this test. Add one write example per remaining prefix, or compare against a pinned tool-name fixture at version upgrades. The current rules themselves cover... | noted; did not block |
| [DEV-71](DEV-71.md) | Review 1 on `6fe1482` | nit | tools/langfuse-test/README.md (Claude Code list: "A good line reads … ✔ Connected") — I could not see this line: with a placeholder value the server answers 401 and `claude mcp list` prints `✘ Failed to connect … (HTTP 401)`. Write "should read" and add that a 401 line means the key is wrong. | noted; did not block |
| [DEV-71](DEV-71.md) | Review 1 on `6fe1482` | nit | tools/langfuse-test/README.md (Claude Code list) — before the first interactive approval, `claude mcp list` prints `⏸ Pending approval (run claude to approve)`, not Connected. Say that the check comes after the approval. | noted; did not block |
| [DEV-71](DEV-71.md) | Review 1 on `6fe1482` | nit | tools/langfuse-test/README.md (Codex list) — `codex mcp list` only reads the config; it does not connect. Say that, so a listed line is not read as a working connection. That unlisted tools are hidden by `enabled_tools` rests on Codex's own documentation; I did not run it against the server. | noted; did not block |
| [DEV-71](DEV-71.md) | Review 2 on `6fe1482` | nit | tools/langfuse-test/README.md:306-307 — The listed fields are accurate. Add “This checks configuration only. Use the example request to verify access.” Claude’s Connected example is accurate for an approved, healthy server. Mention approval before the check at line 285. | noted; did not block |
| [DEV-71](DEV-71.md) | Review 2 on `6fe1482` | nit | tools/langfuse-test/README.md:273-276 — Only one value is read from the file, as stated. The command inherits existing exports, including a script credential if already exported. For stronger separation, mention starting from a shell with the scripts' variables unset. | noted; did not block |
| [DEV-71](DEV-71.md) | Review 2 on `6fe1482` | nit | tools/langfuse-test/README.md:315-319 — Fourteen rules match prefixes and testEvaluator is exact. A future testEvaluator variant would be uncovered. Say “New tools are blocked only if they match a deny rule. Fourteen rules use prefixes and testEvaluator matches exactly.” | noted; did not block |

## Pull request

The Codex build and test, the final review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
