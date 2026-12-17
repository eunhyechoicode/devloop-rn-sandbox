<!-- devloop-doc story=DEV-19 task=DEV-36 -->
# DEV-36 · T4 max-lines-per-function (25) on in CI; test files next to their modules

Story: [DEV-19](README.md) · Jira: DEV-36

| Item | Value |
|---|---|
| Result | done, both reviews passed on `3bbcf90` |
| Fix rounds | 0 |
| Commits | [`c833275...3bbcf90`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/c8332754381bfbc0149d85574c1648db41fc8609...3bbcf903b41f4e390abec498c60a57e5adea4588) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
`tools/langfuse-test/.oxlintrc.json`: `max-lines-per-function` is an error at 25 lines; blank lines and comment-only lines are not counted, and a nested function counts inside its parent and on its own. `*.test.ts` is exempt from this rule and from `no-magic-numbers` only. Immediately invoked functions are not checked by default; none exist in `src`.
Two tests moved next to their modules with unchanged bodies: the Gemini response test to `lib/gemini/geminiTextResult.test.ts`, and the settings-file suffix test to `lib/env/env.test.ts`. 36 tests, the same names as before. The README lint line summarizes the rules and the test exemptions in plain words. CI already runs `npm run lint`.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`3bbcf90`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/3bbcf903b41f4e390abec498c60a57e5adea4588) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-36 — PASS

Lint now keeps source functions to 25 lines, and the two tests sit next to their modules, unchanged.

Commits: c833275..3bbcf90  ·  Checks: tools/langfuse-test lint, typecheck, npm test (36/36) pass; root npm test (2/2), npm run build pass

- `oxlint --print-config`: the new rule with the stated options; one override turns off only max-lines-per-function and no-magic-numbers for **/*.test.ts. CI runs `npm run lint` in the tool folder (`oxlint src`), which uses this .oxlintrc.json; ci.yml unchanged. No non-test source file changed.
- Proof, uncommitted: exactly 25 counted lines passes, 26 fails (function and arrow); 23 statements plus blank lines and comments passes; 26 lines in a *.test.ts passes; a one-letter name in env.test.ts fails.
- AST comparison: the same 36 test names at base and head, every test() statement byte for byte the same; only the two named tests moved. Imports dropped and added are exactly what they need.
- env.test.ts passes alone, as do the files it and the Gemini test left; with the env.ts suffix check removed it fails, so it still tests the same thing. It ran in a process that had not loaded env.ts before the move too.
- The other test files are in their module's folder. The README lint line is true.

#### Findings
None.

### Round 1 · Review 2: DEV-36 — PASS

All 146 current production functions are covered, all 36 test statements are unchanged and the two moves work independently. One documentation nit concerns the default exemption for immediately invoked functions.

Reviewed c8332754381bfbc0149d85574c1648db41fc8609 through 3bbcf903b41f4e390abec498c60a57e5adea4588.

#### Checks
- The diff contains the tool lint config, README and four test files only. Production TypeScript, package scripts, lockfile and CI are unchanged. No inline disable comments. Git diff --check passed and the checkout stayed clean.
- Tool npm run lint, npm run typecheck and npm test passed with 36 tests, zero skipped. Root typecheck, 2/2 Jest tests and iOS and Android exports passed. No model calls.
- Parsed all test statements at both commits. The 36 distinct titles and complete statement bytes match. Only the Gemini response and settings tests moved. Each new file and each donor file passed when run separately. The settings test still imports the same env module after setting its own temporary file and shell suffix. The Gemini test imports the pure response helper.
- CI uses Node 26 and npm test in tools/langfuse-test. Its quoted src/**/*.test.ts glob matched all ten tracked test files under Node 26.15.0. With CI and GITHUB_ACTIONS set, npm test printed both moved titles and passed 36/36. No hosted run exists for this task head. The workflow triggers on pull requests and main pushes.

#### Oxlint 1.98.0
- The effective config shows three error rules with the requested options and one override. A temporary directory with the same config, npm script and all 60 relative paths confirmed all three diagnostics on each of 50 production paths and id-length alone on all ten test paths.
- npm run lint accepted 25 counted lines and rejected 26. The same 26 lines passed in a test and a one-letter variable there failed. Blank lines and standalone line or block comments were skipped. Signature lines, closing braces and code with trailing comments counted.
- Declarations, function expressions, block and concise arrows, callbacks to runScript and trace, class and object methods, static methods and constructors were checked. Inner lines counted toward the outer function and an overlong inner function was also reported independently.
- A temporary zero-line threshold produced 146 production diagnostics, matching the TypeScript syntax census of 79 arrows and 67 declarations. No production file or current function escaped.

#### Findings
- [nit] tools/langfuse-test/README.md:37-38 — “functions of at most 25 lines” omits counting exceptions. Both a 26-line immediately invoked function expression and its arrow equivalent passed under the requested options. No such function exists in src. Document “max-lines-per-function limits production functions to 25 counted lines, excluding blank and comment-only lines and skipping immediately invoked function expressions.” The existing test exemptions are accurate. If universal coverage is intended later, IIFEs set to true rejected both examples in an isolated probe.
