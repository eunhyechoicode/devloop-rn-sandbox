<!-- devloop-doc story=DEV-17 task=DEV-27 -->
# DEV-27 · T3 Add oxlint with id-length and run it in CI

Story: [DEV-17](README.md) · Jira: DEV-27

| Item | Value |
|---|---|
| Result | done, both reviews passed on `964e72c` |
| Fix rounds | 0 |
| Commits | [`605476a...964e72c`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/605476a725267e470d7e65781da302287e672560...964e72cd62d5dc888532eea7439fe2d9fffc95e4) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
`tools/langfuse-test` has oxlint 1.98.0 as an exact devDependency (397 lock file lines), a `lint` script (`oxlint src`, tests included) and `.oxlintrc.json`. `.github/workflows/ci.yml` runs `npm run lint` after the tool's `npm ci` in the `test` job.
Only `id-length` (`min: 2`, error) is active. The `correctness` category is off on purpose. Before it was turned off, it reported `unicorn(no-useless-spread)` once, in `summaryTable.ts`.
`exceptions: ["i", "T"]` holds the owner's two exceptions. id-length does check type parameters, and listing `T` by name is the narrowest allowance. Limit: exceptions match by name, not by place, so review still has to check where `i` and `T` are used. The rule also reports one-letter property keys.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`964e72c`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/964e72cd62d5dc888532eea7439fe2d9fffc95e4) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-27 — PASS

oxlint 1.98.0 enforces `id-length` over all of src and CI runs it; all acceptance points reproduced.

Commits: 605476a..964e72c  ·  Checks (clean clone): tools/langfuse-test npm ci, lint (exit 0), typecheck, npm test (31/31) pass

- Exact version; the lockfile diff is additions only (oxlint and its platform packages), all from registry.npmjs.org with integrity; three hashes spot-checked against the registry match.
- `oxlint --print-config`: `id-length` is the only rule, deny, min 2, exceptions i and T; no inline disable comments.
- Proof, uncommitted: a one-letter name in a new source file or in compare.test.ts exits 1; `for (let i = 0; ...)` and `<T>` pass.
- Today's `i` is only a counting-loop counter (parseCompareArgs.ts, verifyExport.ts) and `T` only a type parameter (StepResult.ts, generation.ts).
- ci.yml adds one step after the tool's npm ci, nothing else. No source file changed.
- Not verified: the workflow run on GitHub for this head.

#### Findings
- [nit] tools/langfuse-test/README.md:36 — the command list shows `npm test` but not the new script — add `npm run lint           # naming rule (oxlint id-length), also run by CI`.

### Round 1 · Review 2: DEV-27 — PASS

CI enforces id-length on all 52 source files, including all seven test files.

Reviewed 605476a725267e470d7e65781da302287e672560 through 964e72cd62d5dc888532eea7439fe2d9fffc95e4.

#### Checks
- Verified the exact oxlint 1.98.0 devDependency and all 19 optional platform packages. All 20 resolved URLs and SHA-512 integrity values matched public npm metadata. None declares preinstall, install or postinstall scripts. Both GNU and musl Linux x64 packages are present. Removing the additions restored the prior lock data exactly.
- The parsed workflow matched the base after removing the one lint step immediately after the tool install in the test job. No source changes.
- Oxlint listed exactly the 52 tracked files in src. The resolved configuration contained only id-length at error severity, minimum 2, exceptions i and T. No inline disables found. The TypeScript checker confirmed all i references belong to the two counting loops and all T references to the two generic parameters.
- In an isolated copy of the lint setup, npm run lint exited 1 for a one-letter variable in both source and test files, a parameter and a destructured binding. A two-letter name, counting-loop i and generic T each exited 0.
- Clean clone on Node 26.15.0 and npm 11.21.3 passed both installs, both typechecks, tool lint, tool tests (31/31), root tests (2/2) and iOS and Android builds. Git diff whitespace check passed. No paid calls. Hosted CI was not part of this local run.

#### Findings
No additional findings.
