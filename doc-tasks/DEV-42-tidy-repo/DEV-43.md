<!-- devloop-doc story=DEV-42 task=DEV-43 -->
# DEV-43 · T1 Public text and READMEs: no internal document references, repository map, test layout rule

Story: [DEV-42](README.md) · Jira: DEV-43

| Item | Value |
|---|---|
| Result | done, both reviews passed on `a9862ed` |
| Fix rounds | 0 |
| Commits | [`5f04054...a9862ed`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/5f04054cb1e96dba4d5c30aa4d8698756f5100b4...a9862edfabdd6f45b3e67aa07ea42901a4ef8f01) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
Public text no longer refers to an outside guide or its section numbers. Each place now states its reason in its own words: `infra/langfuse/README.md`, `tools/langfuse-test/README.md`, and comments only in `smoke.ts` and `getPrompt.ts`. The one comment left in `infra/langfuse/up.sh` was handled in DEV-46, because this task could not touch infra scripts.
The root `README.md` gains "What is here" (the Expo app, `tools/langfuse-test`, `infra/langfuse`, `doc-tasks`) and "Checks" (root: test, typecheck, build; tool: lint, typecheck, test). The tool README's hand-scoring step now opens the trace and annotates the generation inside it, and the README states the test layout rule: one test file per module, next to it.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`a9862ed`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/a9862edfabdd6f45b3e67aa07ea42901a4ef8f01) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-43 — PASS

The internal guide references are gone from the four named files, the root README maps the repository and its checks, and the wording is true to the code; nits only.

Commits: 5f04054..a9862ed  ·  Checks: root npm test PASS (2/2), root typecheck PASS; tools/langfuse-test: lint PASS, typecheck PASS, test PASS (52/52)

#### Checked
- Diff: 5 files, 28 added, 9 removed; only the two .ts changes are comments (getPrompt.ts doc comment, smoke.ts line comment); no behaviour change, nothing renamed, no test file moved, no infra script or doc-tasks record touched.
- Search of all tracked files outside doc-tasks/ (guide, section, confluence, multimodal, notion, jira, internal names, Korean text): the only remaining hit is infra/langfuse/up.sh:4, the known deferred one (DEV-46). "step 3" in tools/langfuse-test/README.md:17 and "Step 4: video" refer to the README's own numbered commands, not the guide.
- Root README: every command exists (root: test, typecheck, build in package.json; tool: lint, typecheck, test in tools/langfuse-test/package.json). The map matches the folders (root Expo app, tools/langfuse-test, infra/langfuse, doc-tasks). The kit link and the plugin section are unchanged.
- infra/langfuse/README.md: "the two local changes listed below" matches the list (ports on 127.0.0.1, `env -i`).
- Hand-scoring step 2 now says: open the trace, select the generation inside it, annotate that generation.
- Test layout rule is stated (one test file per module, next to it; add or update tests when a module changes) and notes that older files still cover several modules — true (compare.test.ts, scores.test.ts, scoreRun.test.ts, env.test.ts).

#### Findings
- [nit] tools/langfuse-test/README.md:42 — "Some older test files still cover several modules of one folder" is true but not tied to a fix; fine to keep, or name an example file.
- [nit] README.md:16 — the tool check line also runs `npm ci` in two places and chains five commands on one line; split into two lines per check for readability if the line is meant to be copied in parts.

### Round 1 · Review 2: DEV-43 — PASS

Both README command lines passed as written. The new explanations match the scripts and their current callers.

Reviewed 5f04054cb1e96dba4d5c30aa4d8698756f5100b4..a9862edfabdd6f45b3e67aa07ea42901a4ef8f01. Five files, 28 additions and nine deletions. No blockers.

#### Checks
- Ran the Bash block from a clean checkout in order using Node 26.15.0 and npm 11.21.3, with CI mode and Expo telemetry and dotenv loading disabled.
- `npm ci && npm test && npm run typecheck && npm run build` exited 0. Both root tests passed, the typecheck passed and Expo exported iOS and Android. The install reported 22 moderate audit findings in unchanged dependencies. No dependency changes were made.
- `cd tools/langfuse-test && npm ci && npm run lint && npm run typecheck && npm test` exited 0. Lint and typecheck passed and all 52 tests passed. Running npm ci in each directory is appropriate because the packages have separate lockfiles.
- git diff --check passed. The tree stayed clean. Both TypeScript files emitted identical JavaScript before and after removing comments. The kit introduction and plugin section matched byte for byte. No model calls or Langfuse writes.

#### Findings
- [nit] tools/langfuse-test/src/lib/prompts/getPrompt.ts:8 — The rationale fits the current callers. For precision, say “No substitute template is supplied, so a failed initial lookup stops the run and successful results refer to a versioned template.” The installed SDK can return an expired cached template while refreshing it on a later lookup. Each current caller fetches its fixed prompt once and links the template to the generation. No behavior change is needed.

#### Cross-checks
- up.sh clones upstream, creates a local Compose file with loopback bindings and rejects rendered ports outside 127.0.0.1 before startup. All three scripts restart with env -i, preventing inherited shell settings from overriding Compose settings.
- smoke.ts opens one trace and one generation whose callback returns a literal. The generation helper records the callback result without invoking a model.
- The hand-scoring instructions select the generation inside the trace. The test layout guidance and older combined tests agree. No tests, infrastructure scripts or task records changed. The sole remaining guide citation in up.sh is explicitly deferred to DEV-46.
