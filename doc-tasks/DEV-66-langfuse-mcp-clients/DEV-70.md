<!-- devloop-doc story=DEV-66 task=DEV-70 -->
# DEV-70 · Project .mcp.json for Langfuse and deny rules for its write tools

Story: [DEV-66](README.md) · Jira: DEV-70

| Item | Value |
|---|---|
| Result | done, both reviews passed on `b7b9aaa` |
| Fix rounds | 0 |
| Commits | [`c877260...b7b9aaa`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/c877260529bea61b2756203fba69785abac2baef...b7b9aaa01439596c958917e538c56937e98d7931) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
- A project `.mcp.json` adds the `langfuse` MCP server: streamable HTTP at `http://localhost:3000/api/public/mcp`, with `Authorization: Bearer ${LANGFUSE_MCP_SECRET_KEY}`. The file holds no key.
- The variable is written without a default. When it is missing, `claude mcp list` names it in a warning, and the session still starts.
- `.claude/settings.json` denies every write tool of that server with 15 rules: 14 prefix globs and the exact name `testEvaluator`.
- These are deny rules because an allow rule alone does not restrict a session in bypass mode.
- The tool names come from the public Langfuse source at the installed version. It has 53 write tools; the live server reports 51. They were not checked against the live server.
- The settings test still checks everything outside `permissions` strictly. It also checks the deny list: Langfuse tools only, no duplicates, no allow rule, and sample read tools stay allowed.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`b7b9aaa`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/b7b9aaa01439596c958917e538c56937e98d7931) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-70 — PASS

`.mcp.json` and the 15 deny rules are correct: against the public tool list at the server version, every write tool is matched and no read-only tool is.

Commits: c877260..b7b9aaa  ·  Checks: root `npm test` 2 suites / 3 tests pass, `npm run typecheck` pass, `tools/langfuse-test` lint pass; JSON valid

#### Findings
- [nit] .claude/settings.json:36 — `mcp__langfuse__testEvaluator` is an exact name with no `_` or `*`. The live server lists 109 tools, 5 fewer than the source, and the permission docs warn at startup about a deny rule that matches no tool. If the live server does not list `testEvaluator`, Claude Code may print that warning. Cannot be checked until a key exists; if it appears, change the rule to `mcp__langfuse__testEval*`.
- [nit] .claude/settings.json:22 — a deny list of prefixes does not cover a future write tool named with another verb (for example `remove`, `rename`, `apply`). The test's four-tool samples would not notice either. When the Langfuse version is raised, run the same check against its tool list.
- [nit] claude-settings.test.ts:10 — the test checks 4 read and 4 write names. It is fine for this change; a longer list from the source would guard the version bump.

#### What I checked
- Tool names: read from the public Langfuse source at tag v4.98.0 (the default release of `infra/langfuse/up.sh`): 114 tools, 61 read-only (readOnlyHint), 53 write. All 53 are matched by some rule; none of the 61 read-only tools is. Every one of the 15 rules matches at least one tool. The 14 prefix globs plus `testEvaluator` equal the developer's count.
- Glob form: the Claude Code permission docs ("Tool name wildcards") say deny rules accept globs in the tool-name position, matched against the full tool name; `mcp__<server>__<tool>` is the MCP form; rules with parentheses are skipped (none here).
- `.mcp.json`: one server `langfuse`, type http, `http://localhost:3000/api/public/mcp`, header `Bearer ${LANGFUSE_MCP_SECRET_KEY}`; no key in the file; `LANGFUSE_SECRET_KEY` not used. The MCP docs say a `${VAR}` that is unset still loads the config with the text unexpanded (warning in `claude mcp list` only), so a session without the variable starts. The name is not one of the credential names Claude Code reads as empty.
- `claude-settings.test.ts`: everything outside `permissions` is still compared with `toStrictEqual`; `permissions` must have only `deny`; the deny list is checked for Langfuse-only names, duplicates, caught write names, spared read names.
- Not checked: the live server's tool list (no key exists yet), a real session without the variable (no start of Claude Code). Nothing was run against Langfuse; no key created or used; `git status` clean.
- Rules: commit message starts with DEV-70; no key, internal name, tracker link, local path or non-English text in the three files; size 56 added, 3 removed.

### Round 1 · Review 2: DEV-70 — PASS

Claude Code 2.1.347 filtered all 53 write tools and retained exactly the 61 read tools in the source catalog, including in bypass mode. With the variable unset, the non-interactive client initialized and continued without the unavailable server.

Head b7b9aaa01439596c958917e538c56937e98d7931 against c877260529bea61b2756203fba69785abac2baef.

#### Checks

- Fetched the branch and checked out the requested head. Only the three expected files changed. Whitespace check passed. Root npm test passed 3/3 across two suites with a Watchman recrawl warning. Typecheck and both mobile exports passed. Tool lint, typecheck and all 110 tests passed.
- Parsed the entire root MCP configuration and compared it strictly with the expected single langfuse HTTP server, localhost port 3000, public MCP route and literal Bearer placeholder for LANGFUSE_MCP_SECRET_KEY. No embedded key or script credential reference. The settings test still compares the complete object outside permissions strictly, and permits only deny inside permissions. No private identifiers, tracker links, machine paths or non-English text in the diff.
- Independently enumerated the [Langfuse v4.98.0 MCP source](https://github.com/langfuse/langfuse/tree/v4.98.0/web/src/features/mcp/server) including both names generated by the prompt read factory, the widget name constant and the [external storage tools](https://github.com/langfuse/langfuse/blob/v4.98.0/web/src/ee/features/external-media-storage/server/mcp/tools.ts). Counted a tool as writable unless readOnlyHint was explicitly true. Of 114 distinct names, all 53 writes matched and all 61 reads were spared. Every rule matched a write. testEvaluator is denied. testExternalMediaStorage has a read hint and its service signs a URL for an existing object.

#### Actual client behavior

Ran the installed 2.1.347 client in a disposable workspace with a separate empty home, no credentials, network blocked and project settings copied from this head. Sent only stream control requests, with no user prompts. A local stdio fixture offered the source catalog. Its log showed discovery and initialization only, zero tool calls. Compared the names in the raw MCP status with the names available in the client's context.

| Client setup | Advertised | Available in context | Wrong names |
|---|---:|---:|---:|
| Control without project settings | 114 | 114 | 0 |
| Project deny rules, default mode | 114 | 61 | 0 |
| Project deny rules, bypassPermissions | 114 | 61 | 0 |
| Bypass plus explicit allow for all tools on this server | 114 | 61 | 0 |

The name sets matched exactly. Raw server status still lists denied tools. The context excludes them. This verifies the prefix globs in the installed client's tool filtering without invoking any write. The [wildcard rules](https://code.claude.com/docs/en/permissions#tool-name-wildcards) and [permission modes](https://code.claude.com/docs/en/permission-modes) confirm that denies apply in bypass mode. The exact rule contains underscores in its full MCP name, so the documented unmatched-name warning exemption applies there too.

#### Startup and scope

- With the committed MCP file and no variable, mcp list reported pending approval and the missing variable warning. In both default and bypass modes the non-interactive initialize request succeeded, the unavailable server showed failed under network isolation, and the client exited 0. An unrelated fake server connected and exposed all its tools in the same session. An explicit same-name stdio configuration also connected and retained the project deny rules.
- [Project scope and precedence](https://code.claude.com/docs/en/mcp#scope-hierarchy-and-precedence) matter for existing setups. Interactive users may see an approval prompt. Headless runs load project servers without prompting. Local scope outranks project, which outranks user scope. An existing user definition of the same name can therefore be shadowed. Definitions under a different alias are outside these name-based rules. The deny list is client-side and scoped to langfuse.
- [Missing variables](https://code.claude.com/docs/en/mcp#environment-variable-expansion-in-mcp-json) leave the placeholder unexpanded. [Transient HTTP failures](https://code.claude.com/docs/en/mcp#automatic-reconnection) can delay tool availability through connection retries. The test verifies session startup under network isolation. It does not establish live timing, authentication, actual read access, or the precise reported 109-tool subset. No key was created, used or printed. No real service, model or user configuration was used for the client probes.

#### Findings

- [nit] claude-settings.test.ts:10-12 — Four write samples exercise only four of the fifteen deny rules. Removing any of the other eleven would pass this test. Add one write example per remaining prefix, or compare against a pinned tool-name fixture at version upgrades. The current rules themselves cover the full source catalog.
