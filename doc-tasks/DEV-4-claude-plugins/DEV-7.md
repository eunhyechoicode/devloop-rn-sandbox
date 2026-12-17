<!-- devloop-doc story=DEV-4 task=DEV-7 -->
# DEV-7 · Document the one-time project-scope plugin install in the README

Story: [DEV-4](README.md) · Jira: DEV-7

| Item | Value |
|---|---|
| Result | done, both reviews passed on `f44aa82` |
| Fix rounds | 1 |
| Commits | [`f490b27...f44aa82`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/f490b278fbb473d824ab5e6cff0d1b341f4d6c9c...f44aa82c71e9cb2a775bbd148b0755ea578a5220) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
Added a "Claude Code plugins" section to the root `README.md`: what `.claude/settings.json` enables and pins, the Claude Code v2.1.324 minimum (needed for a marketplace pinned by commit SHA), and the one-time steps per clone.
The steps: trust the folder in an interactive session, which only registers the two marketplaces; then run `claude plugin install pstack@cursor-plugins --scope project` and `claude plugin install egm@egm --scope project`, followed by `/reload-plugins` or a new session. Review 1 had found that the first version wrongly promised an install offer after trust.
It also covers how to check (`claude plugin marketplace list`, `claude plugin list`, and `git diff .claude/settings.json` worded as a check), the exact scope (project only; downloaded copies may stay in Claude Code's own folder), how to move a pin (the `ref` plus `claude-settings.test.ts`), and a caution about `make-bot-ui` and the egm bootstrap agent.
Not verified in the loop: no plugin was installed, so live loading and whether the install rewrites `.claude/settings.json` are unconfirmed.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`b16b52e`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/b16b52e7f8138a662c209059f82ecfb55fee9227) | FAIL | — |
| 2 | [`f44aa82`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/f44aa82c71e9cb2a775bbd148b0755ea578a5220) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-7 — FAIL

Step 1 of the README describes an install offer after trusting the folder that the official docs do not describe and in effect rule out; the rest is accurate.

Commits: f490b27..b16b52e  ·  Checks: npm test pass (2/2), npm run build pass, npm run typecheck pass. Only README.md changed.
Sources: official Claude Code docs, CLI --help, and the two pinned repositories read from tarballs. Nothing was installed.

#### The three open points
1. Trust-then-offer flow: WRONG. After trust, an interactive session registers the marketplaces; enabledPlugins does not install anything, and each contributor runs the install command in each clone (plugins/org "Require plugins per repository", plugins/loading "Enabled in project settings but not installed", plugins/install).
2. v2.1.324 minimum for a marketplace pinned by commit SHA: RIGHT (plugins/marketplace-reference; changelog).
3. `--scope project`: RIGHT that it writes to the project's .claude/settings.json (plugins/cli-reference), and RIGHT that the marketplace must be on the machine first, which trusting the folder in an interactive session takes care of. That `git diff` stays empty is UNVERIFIABLE without installing (the entries already exist; whether the file is rewritten in another format is not documented).

#### Findings
- [blocker] README.md:20-22 — "Claude Code then offers to add the two marketplaces and install the plugins ...; accept", with the commands in step 2 introduced by "Or". A reader who follows step 1 gets the marketplaces but no plugins. — Make both steps required: (1) start `claude` in the repository folder and trust the folder, which registers the two marketplaces; (2) run the two `claude plugin install ... --scope project` commands, then `/reload-plugins` or start a new session. Remove the offer/accept sentence and the "Or".

#### Verified accurate
- Both plugin ids and repositories; the named skills and agents exist at the pins; no hooks or MCP servers in either plugin (no hooks/ or .mcp.json, none in the manifests or in skill and agent frontmatter).
- poteto-mode is manual-only; make-bot-ui is manual-only and contains a privileged install piped from a remote script; the egm bootstrap agent lists shell and write tools.
- No machine-wide or user-scope install is described as needed; the pin-moving instruction matches the test.

### Round 2 · Review 1: DEV-7 — PASS

The install offer is gone, both steps are required, and the new wording agrees with the official docs.

Commits: f490b27..f44aa82  ·  Checks: npm test pass (2/2), npm run build pass, npm run typecheck pass. Only README.md differs from the base.

#### Earlier blocker
- README.md:20-22 (install offer after trust): fixed. Trust now only registers the marketplaces; both install commands are required once per clone, followed by /reload-plugins or a new session (plugins/loading, plugins/org, plugins/install).

#### New wording
- Settings-file check: true to the docs (project scope writes to .claude/settings.json). It no longer promises an empty diff; whether an install reformats the file stays unverified without installing.
- Scope sentence: true. Project scope enables for this project only, and fetched files are kept under the plugins folder in the home directory (plugins/loading).

#### Findings
None.

### Round 2 · Review 2: DEV-7 — PASS

The revised instructions cover trust, both project installs and activation. All project checks passed.

Reviewed f490b278fbb473d824ab5e6cff0d1b341f4d6c9c..f44aa82c71e9cb2a775bbd148b0755ea578a5220. Only README.md changed.

#### Checks
- npm test passed both suites and both tests. npm run build exported iOS and Android. npm run typecheck and git diff --check passed. The working tree remained clean.
- Installed CLI help confirms interactive startup, the version flag, the plugin and marketplace syntax, project scope and both list commands. The [CLI reference](https://code.claude.com/docs/en/plugins/cli-reference#reload-plugins) confirms the in-session reload command.
- The earlier blocker is resolved. [Repository settings](https://code.claude.com/docs/en/plugins/org#require-plugins-per-repository) register the marketplaces after interactive trust. [Plugin loading](https://code.claude.com/docs/en/plugins/loading#enabled-in-project-settings-but-not-installed) documents the per-clone project installs followed by a reload or new session. No broader installation is required.
- The [marketplace reference](https://code.claude.com/docs/en/plugins/marketplace-reference) confirms the minimum version for full commit references. The unchanged pins and expected test values match. The named skills, agents, manual invocation flags and cautions agree with the pinned sources. The prior review found no hook or MCP declarations.
- [Project scope](https://code.claude.com/docs/en/plugins/install) targets the tracked settings file. Neither the install instructions nor the Git checks stage or commit changes. The README limits the discard step to formatting changes. The settings diff was empty before verification and remained empty.
- No plugins or marketplaces were installed. Actual loading and any settings rewrite remain untested. Verification used CLI help, documentation and read-only source inspection.

#### Findings
- [nit] README.md:41 — The [skills reference](https://code.claude.com/docs/en/skills) says the short command works only when no other command claims the name. Use `/pstack:poteto-mode` as the unambiguous spelling, optionally retaining the shorter alias.
- [nit] README.md:23 — Step 1 leaves the reader in an interactive session. Specify that the two install commands run in a shell in the same checkout, then return to the session for reload. This keeps the CLI commands distinct from the in-session command.
