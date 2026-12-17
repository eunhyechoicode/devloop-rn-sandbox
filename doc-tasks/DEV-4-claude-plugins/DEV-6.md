<!-- devloop-doc story=DEV-4 task=DEV-6 -->
# DEV-6 · Add .claude/settings.json with the two pinned marketplaces and the two enabled plugins

Story: [DEV-4](README.md) · Jira: DEV-6

| Item | Value |
|---|---|
| Result | done, both reviews passed on `f490b27` |
| Fix rounds | 1 |
| Commits | [`f1caef9...f490b27`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/f1caef9b93de8f790024428525f990a71c38fa2b...f490b278fbb473d824ab5e6cff0d1b341f4d6c9c) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
Added `.claude/settings.json` with only two keys: `extraKnownMarketplaces` (`cursor-plugins` from `cursor/plugins` and `egm` from `google/elephant-goldfish-model`, each pinned by `ref` to a full commit SHA) and `enabledPlugins` (`pstack@cursor-plugins`, `egm@egm`). It has no hooks, permissions or other plugins.
Added `claude-settings.test.ts` (root Jest), which compares the parsed file with the expected object using `toStrictEqual`, so any extra, missing or changed key or ref fails.
After review 2 the test loads the file with `require` instead of a default import. A default import could pick a nested `"default"` value and miss forbidden top-level keys.
Limit: a duplicate JSON key collapses when the file is parsed and is not detected; reading the raw text would need `node:fs`, which the root typecheck does not allow with the current types.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`3e1052c`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/3e1052c968d81de97857c79aab7b900d8dd9aa85) | PASS | FAIL |
| 2 | [`f490b27`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/f490b278fbb473d824ab5e6cff0d1b341f4d6c9c) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-6 — PASS

The settings file holds exactly the two pinned marketplaces and two plugins, the test rejects any other content, and checks pass.

Commits: f1caef9..3e1052c  ·  Checks: npm test pass (2/2), npm run build pass, npm run typecheck pass

#### Verified
- .claude/settings.json matches the task exactly. The commit adds only it and claude-settings.test.ts; nothing is git-ignored by mistake and no local settings file is committed.
- Mutation run on a scratch copy: the test failed for added hooks, permissions, plugin, marketplace or autoUpdate, a changed ref, a disabled or removed plugin and a deleted file; it passed on the original.
- Both pinned commits exist in the public repositories and are on the default branch. Each manifest's name equals the settings key (cursor-plugins, egm) and lists the enabled plugin.
- At this commit pstack is at harness/pstack/claude-code (the manifest's source), not plugins/pstack as the request expected; it has its plugin.json, skills and agents. egm's source is the repository root. Neither plugin directory declares hooks.
- A full commit SHA as a marketplace `ref` is documented as supported (plugins/marketplace-reference), from Claude Code v2.1.324. This was checked in the documentation and changelog only; nothing was installed.

#### Findings
None.

#### For DEV-7 (README), not blocking this task
- Say that Claude Code v2.1.324 or later is needed: older versions cannot load a marketplace pinned by SHA.
- A plugin enabled only in project settings does not load until each user trusts the folder and installs it (plugins/loading, "Enabled in project settings but not installed"), so the README should give the install step.

### Round 1 · Review 2: DEV-6 — FAIL

The settings are correct, but the test accepts extra top-level hooks and permissions in a valid JSON object.

Reviewed f1caef9b93de8f790024428525f990a71c38fa2b..3e1052c968d81de97857c79aab7b900d8dd9aa85.

#### Findings
- [blocker] claude-settings.test.ts:3 — The default JSON import can select a nested value instead of the whole settings object. In a temporary copy, I placed the expected object under `default` and added `__esModule: true`, `hooks: {}` and `permissions: {}` at the top level. Both Jest and TypeScript passed even though the required top-level settings were absent and forbidden keys were present. — Use `const settings = require('./.claude/settings.json');` and retain the strict comparison. With that change in the temporary copy, the original passed, the wrapped object failed at the matcher, and both fixtures typechecked.

#### Checks
- The committed JSON has unique keys and matches the requested repositories, full commit hashes, marketplace names and enablement flags exactly. The settings file is tracked and visible to Git. No local settings file is tracked.
- npm test passed 2 of 2. npm run build exported iOS and Android. npm run typecheck and git diff --check passed. Neither exported bundle contained the plugin identifiers. The repository defines no separate lint command.
- Temporary Jest fixtures rejected ordinary extra keys, hooks, permissions, marketplaces, plugins, missing entries, changed sources or refs, and incorrect flags. Key reordering passed. A duplicate key with the expected value last is collapsed during JSON parsing. The strict comparison checks parsed values, so duplicate-key detection would require a separate check.
- The working tree remained clean. README work belongs to the next task.

#### Pinned plugin review
- Read-only GitHub API checks confirmed both exact commits and their marketplace mappings. GitHub marked both signatures verified. The complete recursive trees, manifests and skill and agent metadata showed no hooks or MCP servers in either selected plugin.
- [pstack 0.15.51](https://github.com/cursor/plugins/tree/aa9d1dfec8a1e0a24e6cd71fb4f85d8ce66e75cb/harness/pstack/claude-code) includes executable helpers. The manually invoked make-bot-ui skill describes a privileged installation from a remote script at skills/make-bot-ui/SKILL.md:91. The repository pin does not cover that external download.
- [egm 0.2.0](https://github.com/google/elephant-goldfish-model/tree/95a088f4348798a1e0053d026d27d9b4b81ec613) uses the repository root. The bootstrap agent requests shell and file editing tools. These are capabilities to review when invoking the skills.
- No plugin was installed, no marketplace registered and no upstream code executed.

### Round 2 · Review 1: DEV-6 — PASS

The test now compares the whole parsed file, so the wrapped-default case fails; settings file unchanged and checks pass.

Commits: f1caef9..f490b27  ·  Checks: npm test pass (2/2), npm run build pass, npm run typecheck pass

#### Earlier finding
- Review 2 blocker (claude-settings.test.ts, default import picking a nested "default"): fixed with require and toStrictEqual. My review of 3e1052c9 missed this case.

#### Verified on this head
- .claude/settings.json is identical to 3e1052c9.
- Scratch copy: the test passes on the original and fails on the wrapped-default fixture, __esModule, a nested default, __proto__ keys at two levels, added hooks, permissions or plugin, a changed ref, a removed plugin and an array wrapper.
- Duplicate keys are not detected (left out on purpose, optional).

#### Findings
None. The two README notes for DEV-7 from the previous report still apply.

### Round 2 · Review 2: DEV-6 — PASS

The test now rejects the wrapped settings object that passed before. All project checks passed.

Reviewed f1caef9b93de8f790024428525f990a71c38fa2b..f490b278fbb473d824ab5e6cff0d1b341f4d6c9c.

#### Checks
- npm test passed 2 of 2. npm run build exported iOS and Android. npm run typecheck and git diff --check passed. The working tree remained clean.
- The only change since the previous review is in claude-settings.test.ts. The direct require at line 5 gives toStrictEqual the full parsed JSON object.
- In temporary Jest fixtures, the original passed and all 11 altered objects failed at the matcher. These included the original wrapped default with extra hooks and permissions, a wrapper alone, an array, extra keys, changed repository or ref, and extra, missing or mistyped plugin flags.
- The tracked settings have unique keys and exactly the requested two pinned sources and enabled plugins. Git does not ignore the file. No local settings file is tracked.
- The settings file is byte-for-byte identical to the previously reviewed version, so the upstream pin review still applies. No plugins or marketplaces were installed.

#### Findings
No remaining blockers or new findings. The test compares parsed JSON. Detecting duplicate keys in raw JSON remains outside its scope.
