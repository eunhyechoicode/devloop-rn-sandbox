<!-- devloop-doc story=DEV-56 task=DEV-57 -->
# DEV-57 · Add .tool-versions with python 3.14.3 and one README line that states the version

Story: [DEV-56](README.md) · Jira: DEV-57

| Item | Value |
|---|---|
| Result | done, both reviews passed on `d8586c4` |
| Fix rounds | 0 |
| Commits | [`4bdb96e...d8586c4`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/4bdb96e157f7a52b63c1bd295a0044077bb83486...d8586c451a92387d607529501b666a462c1f9d16) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
A new `.tool-versions` at the repository root holds exactly one line, `python 3.14.3`, so a tool that needs Python 3.14 does not pick up another default. The root `README.md` gains one line under "What is here" saying the version is pinned there. Nothing in the repository or CI reads the file today, and no other file changed.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`d8586c4`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/d8586c451a92387d607529501b666a462c1f9d16) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-57 — PASS

.tool-versions holds exactly `python 3.14.3` and the README gains one line; nothing else changed; nit only.

Commits: 4bdb96e..d8586c4  ·  Checks: root npm test PASS (2/2), typecheck PASS, build PASS; tools/langfuse-test lint PASS, typecheck PASS, test PASS (78/78); no Python or version manager touched, no Langfuse access

#### Checked
- .tool-versions bytes (xxd): `70 79 74 68 6f 6e 20 33 2e 31 34 2e 33 0a` = "python 3.14.3" plus one newline; no carriage return (count 0), no trailing space, no other line. It is a new file, so there were no other entries to keep.
- Diff: two files only (.tool-versions +1, README.md +1); no .python-version, mise file, CI, package, lock or .gitignore change.
- Commit message: starts with the task key; no internal names, tracker links or non-English text in the file, the README line or the message.

#### Findings
- [nit] README.md:11 — the "What is here" list ends its items with `;` and the last with `.`; the new bullet follows the old last item that still ends in `.`, so the list now has two full stops in a row: change the `doc-tasks/` line to end in `;` (a one-character change in the same README line count).

### Round 1 · Review 2: DEV-57 — PASS

The pin is valid and the README is accurate. The mobile exports have identical application content. No existing build, test, script or CI step selects Python from this file.

#### Checks

- Reviewed 4bdb96e157f7a52b63c1bd295a0044077bb83486..d8586c451a92387d607529501b666a462c1f9d16 and review 1. The diff adds one line in each of two files. Byte comparison with the expected line passed. The file contains 14 bytes ending in a single LF. Clean tree, public text and git diff --check passed.
- On Node 26.15.0, root npm test passed 2/2 with a Watchman recrawl warning. npm run typecheck and npm run build passed. Tool npm run lint, npm run typecheck and npm test passed 78/78.
- Built the base and head in the same checkout with the same dependencies, including two consecutive head builds. All exported 598 iOS modules and 596 Android modules. Output filenames and metadata matched. Raw Hermes files vary even across repeat builds of the same commit. I verified each trailing SHA-1 checksum and compared the files in memory. Only the randomized Expo temporary path, its length fields, total file length and checksum differed. Every remaining byte matched on both platforms.
- No Python or version manager was installed, upgraded or switched. No infrastructure scripts were executed. No Langfuse requests or model calls.

#### Consumers and CI

- The root README is the only tracked reference to .tool-versions. No Expo or Metro configuration selects it, and the installed JavaScript and TypeScript packages contain no reference to the filename. The Claude settings test explicitly loads .claude/settings.json. The three Bash infrastructure scripts use a clean environment and Docker Compose. None invokes Python or a version manager.
- The workflow checks out the repo, runs ShellCheck, selects Node 26 explicitly, caches against npm lockfiles and runs npm checks. The [setup-node v7 documentation](https://github.com/actions/setup-node/blob/v7/README.md#usage) describes the optional node-version-file input and precedence of node-version. This workflow does not request a version file or set up Python.
- GitHub listed no hosted run for this SHA at review time. The workflow triggers on pull requests and pushes to main. A story-branch push alone does not trigger it. Hosted execution remains unverified.

#### Format and release

- The [asdf format](https://asdf-vm.com/manage/configuration.html#tool-versions) and [mise version files](https://mise.jdx.dev/dev-tools/versions.html#tool-versions) support the tool name followed by a space and a concrete version. The [official CPython release page](https://www.python.org/downloads/release/python-3143/) dates 3.14.3 to February 3, 2026.
- README.md:11 correctly describes the project pin. A configured version manager can use it to select Python in this directory. The line makes no claim that CI installs or enforces Python.

#### Findings

No blockers or additional nits. Keep the existing bullet punctuation unchanged as required by the one-line README scope.
