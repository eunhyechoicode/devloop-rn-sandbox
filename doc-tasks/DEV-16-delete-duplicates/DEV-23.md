<!-- devloop-doc story=DEV-16 task=DEV-23 -->
# DEV-23 · T2 summaryTable computes the cost total once; remove dead paths

Story: [DEV-16](README.md) · Jira: DEV-23

| Item | Value |
|---|---|
| Result | done, both reviews passed on `724366d` |
| Fix rounds | 0 |
| Commits | [`0116e03...724366d`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/0116e03fcb21bcda7a214a26e9ad69370aec96ed...724366d130f375f635e7a1d84dd95b1e27094faa) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
`tools/langfuse-test/src/lib/compare/summaryTable.ts` has one private `costSum` (total, or input plus output when only part is priced), used by `costText` and the TOTAL row. Every output string is unchanged, as the DEV-15 tests show.
`consoleLogger.ts` and `generation.ts` are unchanged: neither has dead code, because the hook list in `middleware.ts` uses consoleLogger's hooks. The owner first kept `use()` too; DEV-24 later deleted it as unused and kept the hook list.
`isNotFound.test.ts` pins that null and undefined throw a TypeError in both modes.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`724366d`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/724366d130f375f635e7a1d84dd95b1e27094faa) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-23 — PASS

The cost sum is now written once (`costSum`), output is unchanged, and the null/undefined TypeError is pinned.

Commits: 0116e03..724366d  ·  Checks: tools/langfuse-test typecheck pass, npm test pass (31/31); root npm test pass (2/2), npm run build pass

Old vs new: cost undefined gives "n/a"; only input or only output gives that part with " (partial)"; total 0 gives "$0.000000"; an empty object gives "$0.000000 (partial)"; the TOTAL row uses the same expression as before. All identical. (Only a `total: null`, which the type forbids and costFromUsage never produces, would differ.)

No existing expected string changed. consoleLogger.ts, generation.ts and middleware.ts are unchanged. New and rewritten lines have no one-letter names.

#### Findings
- [nit] tools/langfuse-test/src/lib/observe/generation.ts:22 — on the "no dead paths" claim: no caller sets `StepResult.costDetails` today (StepResult.ts:9), so the left side of `r.costDetails ??` never applies. It is a documented optional override, not a defect — no change needed in this task; remove field and fallback later only if the owner does not want the extension point.

### Round 1 · Review 2: DEV-23 — PASS

The shared costSum helper preserved all 1,332 cost strings and 9,325 summary tables checked.

Reviewed 0116e03fcb21bcda7a214a26e9ad69370aec96ed through 724366d130f375f635e7a1d84dd95b1e27094faa.

Both costText and the TOTAL reducer call the same private helper in summaryTable.ts. A zero total takes precedence over nonzero parts. An empty cost object still prints $0.000000 (partial), and missing cost prints n/a. The comparison covered numeric cost records as produced by costFromUsage. A null total is outside that contract.

The new isNotFound test asserts TypeError for null and undefined with both option settings. The DEV-15 tests, consoleLogger.ts, generation.ts and middleware.ts are unchanged. Added lines use descriptive names.

#### Checks
- Compared base and head costText results, complete summary arrays and UTF-8 output bytes for missing, empty, input-only, output-only, exact, mixed and boundary cases. All matched.
- tools/langfuse-test passed npm run typecheck and npm test (31/31).
- Root passed npm run typecheck, npm test -- --ci (2/2) and npm run build (iOS and Android).
- git diff --check passed. Working tree clean. No paid calls.

#### Findings
None.
