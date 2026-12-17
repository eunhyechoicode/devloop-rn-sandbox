<!-- devloop-doc story=DEV-15 task=DEV-21 -->
# DEV-21 · T2 CI runs npm ci, typecheck and test in tools/langfuse-test

Story: [DEV-15](README.md) · Jira: DEV-21

| Item | Value |
|---|---|
| Result | done, both reviews passed on `63bb270` |
| Fix rounds | 0 |
| Commits | [`338121a...63bb270`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/338121a219e06c4b0de473406da93a50ef02bf51...63bb2708123100150b0745f1b64c0a7c7045d06d) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
`.github/workflows/ci.yml`: the existing `test` job now also runs `npm ci`, `npm run typecheck` and `npm test` in `tools/langfuse-test`, so the required check name stays `test`. The npm cache uses `cache-dependency-path: "**/package-lock.json"` to cover both lockfiles.
Two test nits from DEV-20 review are fixed: a corrected comment in `readPriceTable.test.ts`, and a new `items[1].constraints is missing` case in `readDatasetFiles.test.ts`.
On the pull request, a deliberately broken expected string (4d9d825) failed the tool's `npm test` step. Its revert (c354bc2) restored the tree of 63bb270.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`63bb270`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/63bb2708123100150b0745f1b64c0a7c7045d06d) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-21 — PASS

The existing `test` job now runs npm ci, typecheck and test in tools/langfuse-test, and both DEV-20 nits are fixed.

Commits: 338121a..63bb270  ·  Checks (clean clone, no .env): root npm ci, typecheck, test -- --ci (2/2), build pass; tools/langfuse-test npm ci, typecheck, test (28/28) pass

Workflow diff: 7 added lines; existing steps, job name, triggers, permissions and actions unchanged; no secrets. The "**/package-lock.json" cache path matches both lockfiles (no node_modules exists when setup-node runs). The tools lockfile has the linux-x64 binaries for esbuild and TypeScript.

Not verified: the workflow has not run on GitHub for this head (the branch has no pull request, and ci.yml runs on pull_request and pushes to main only).

#### Findings
None.

### Round 1 · Review 2: DEV-21 — PASS

The test job now checks tools/langfuse-test. Both DEV-20 nits are resolved.

Reviewed 338121a219e06c4b0de473406da93a50ef02bf51 through 63bb2708123100150b0745f1b64c0a7c7045d06d.

The parsed workflow matches the base after removing the one cache setting and the three appended steps. The required job name, root commands, triggers, permissions and action versions are unchanged. No secrets were added. The cache glob matches exactly the two tracked package-lock.json files at checkout. Each added step uses tools/langfuse-test as its working directory.

The price validation comment now describes its fixture. A valid first item and a distinct second item trigger the exact assertion "d.yaml: items[1].constraints is missing". Only the workflow and two test files changed.

#### Checks
- Clean local export on Node 26.15.0, npm 11.21.3. No paid calls. GitHub-hosted execution and cache restoration were not verified.
- Root npm ci, npm run typecheck, npm test -- --ci (2/2) and npm run build (iOS and Android) passed. npm reported 22 moderate advisories in the unchanged root dependencies.
- tools/langfuse-test npm ci, npm run typecheck and npm test (28/28) passed.
- git diff --check passed. Working tree clean.

#### Findings
None.
