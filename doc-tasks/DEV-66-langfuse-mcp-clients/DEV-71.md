<!-- devloop-doc story=DEV-66 task=DEV-71 -->
# DEV-71 · README: connect Claude Code and Codex to the Langfuse MCP server, read only

Story: [DEV-66](README.md) · Jira: DEV-71

| Item | Value |
|---|---|
| Result | done, both reviews passed on `6fe1482` |
| Fix rounds | 0 |
| Commits | [`b7b9aaa...6fe1482`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/b7b9aaa01439596c958917e538c56937e98d7931...6fe1482abe4ebdfaae0ddef5e50257727038bf96) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
- The langfuse-test README gains a section on reading Langfuse over MCP from Claude Code and Codex. It covers:
  - the separate key and its mode-600 file, written without echoing the key;
  - the endpoint;
  - starting each client with only that variable;
  - the `claude mcp list` and `codex mcp list` checks;
  - a Codex `enabled_tools` list of 13 read tools;
  - an example request;
  - what each client does with new tools after a Langfuse upgrade.
- The settings test now samples one write tool for each deny rule, so removing any rule fails it.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`6fe1482`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/6fe1482abe4ebdfaae0ddef5e50257727038bf96) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-71 — PASS

The README section is accurate where I could run it, and the test now has one write sample per deny rule; two claims are not shown by my runs (listed as nits).

Commits: b7b9aaa..6fe1482  ·  Checks: root `npm test` 3 tests pass, `npm run typecheck` pass

#### Findings
- [nit] tools/langfuse-test/README.md (Claude Code list: "A good line reads … ✔ Connected") — I could not see this line: with a placeholder value the server answers 401 and `claude mcp list` prints `✘ Failed to connect … (HTTP 401)`. Write "should read" and add that a 401 line means the key is wrong.
- [nit] tools/langfuse-test/README.md (Claude Code list) — before the first interactive approval, `claude mcp list` prints `⏸ Pending approval (run claude to approve)`, not Connected. Say that the check comes after the approval.
- [nit] tools/langfuse-test/README.md (Codex list) — `codex mcp list` only reads the config; it does not connect. Say that, so a listed line is not read as a working connection. That unlisted tools are hidden by `enabled_tools` rests on Codex's own documentation; I did not run it against the server.

#### What I checked (scratch HOME and CODEX_HOME, placeholder value only)
- Key commands: run in bash and zsh; nothing printed except the prompt; file mode 600; the sed line extracts the value; no key in history. The parent folder is mode 755 (fine, the file is 600).
- Start line: `VAR="$(sed …)" claude` passes only that one variable.
- Claude Code: without the variable `claude mcp list` prints `Missing environment variables: LANGFUSE_MCP_SECRET_KEY` and the session lists the server; project scope ranks above user scope in the MCP docs (same name shadowed); the deny rules cover the name `langfuse` only.
- Codex: the snippet parses; `codex mcp list` and `codex mcp get langfuse` show enabled, streamable_http, the URL, the bearer variable and the 13 enabled tools, as the README says.
- Tool names: all 13 in the snippet are read-only tools in the public Langfuse source at v4.98.0 (covering observations, scores, score configs, prompts, datasets, media, metrics).
- Read-only text: states the allow list, the deny rules, that a new write tool with a new first word is not blocked until a rule is added, and that the client lists do not reduce what the key can do. The bypass-mode reason is consistent with the permission docs.
- Test: 15 deny rules and 15 write samples; each rule catches exactly one sample, so dropping any rule fails the test. Root tests pass.
- Rules: commit starts with DEV-71; no key, site address, tracker link, local path or non-English text in the diff (the old `pk-lf-...` placeholders are earlier lines). Size 79 added, 2 removed.
- Limits: no key created or used; one placeholder request got a 401 from the local server; no writes, no model call. The scratch files and a `settings.local.json` that `claude` created in my working copy were removed; `git status` is clean.

### Round 1 · Review 2: DEV-71 — PASS

Codex 0.177.4 exposed exactly the documented 13 read tools to a fresh thread. The launch commands work in Bash and zsh. No blocker.

Head 6fe1482abe4ebdfaae0ddef5e50257727038bf96 against b7b9aaa01439596c958917e538c56937e98d7931.

#### Checks

- Fetched and checked out the requested commit. Only the tool README and the settings test changed. Clean working tree, whitespace check passed. Root npm test passed 3/3 with a Watchman recrawl warning. Typecheck and both mobile exports passed. Tool lint, typecheck and all 110 tests passed.
- Parsed the README TOML unchanged in an isolated CODEX_HOME. With the variable absent and networking blocked, codex mcp list printed the configured URL, bearer variable name, enabled and Bearer token. codex mcp get langfuse showed streamable_http and all 13 names. Against a separately instrumented loopback stand-in, list made zero requests. It proves configuration only.
- Ran codex app-server 0.177.4 against an offline stdio server advertising the 114 distinct [Langfuse v4.98.0 tools](https://github.com/langfuse/langfuse/tree/v4.98.0/web/src/features/mcp/server). Substituted the transport, kept enabled_tools verbatim, and queried mcpServerStatus/list both independently and with an ephemeral thread ID. The control without the filter exposed all 114. Both filtered inventories contained exactly the 13 documented names. All have explicit read-only hints. This excluded 53 write tools and 48 unlisted read tools. The fixture received discovery only. No model turn or tools/call was needed. This verifies thread tool availability, not a live model request payload.
- Claude Code 2.1.347 against a credential-free HTTP stand-in on an isolated loopback port printed Pending approval before approval, then the exact documented HTTP checkmark and Connected format after approval. The server observed initialization and tools/list only after approval. This verifies the output format. No live Langfuse connection or authentication was tested. The previous missing-variable probe showed the documented warning.
- Ran the key-entry block on a pseudo-terminal with an inert text marker in a temporary home, in both Bash and zsh. No marker was echoed. Both produced a new mode-600 file with one assignment. Replacing claude with codex in the launch command passed the exact marker to a stub, loaded no other entries, executed no file contents and left the parent unchanged. Existing exports were inherited. No credential was created, used or printed. No real user configuration was touched.
- All 15 test names are write tools. Each deny rule uniquely covers one sample. Removing any one rule left that sample uncovered. The seven-day example is within the observation query window. The diff contains only public product names, loopback examples, portable user-relative paths and English text.

#### Findings

- [nit] tools/langfuse-test/README.md:306-307 — The listed fields are accurate. Add “This checks configuration only. Use the example request to verify access.” Claude’s Connected example is accurate for an approved, healthy server. Mention approval before the check at line 285.
- [nit] tools/langfuse-test/README.md:273-276 — Only one value is read from the file, as stated. The command inherits existing exports, including a script credential if already exported. For stronger separation, mention starting from a shell with the scripts' variables unset.
- [nit] tools/langfuse-test/README.md:315-319 — Fourteen rules match prefixes and testEvaluator is exact. A future testEvaluator variant would be uncovered. Say “New tools are blocked only if they match a deny rule. Fourteen rules use prefixes and testEvaluator matches exactly.”
