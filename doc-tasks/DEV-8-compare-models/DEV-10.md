<!-- devloop-doc story=DEV-8 task=DEV-10 -->
# DEV-10 · T1 Model list, price table and cost on every generation

Story: [DEV-8](README.md) · Jira: DEV-10

| Item | Value |
|---|---|
| Result | done, both reviews passed on `5e807b8` |
| Fix rounds | 1 |
| Commits | [`9d13a85...5e807b8`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/9d13a8590c458338e70e49a7dacbe68d82c33b2f...5e807b89b0be81ca2dd0e3992670bc1a3cb5a8d5) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
`models/compare-models.yaml` lists 4 Gemini text models with dated Standard-tier prices (`gemini-pro-latest` has none). `src/lib/cost/` validates the table and turns usage into `costDetails`.
`generation()` reads the price before the call, so a broken table fails before any paid request; with no price there is no cost, never 0.
The harness tests run with `npm test` (node:test); root Jest ignores `tools/`.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`632828f`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/632828f48a79b481ee79379bf21fee7cfa3819ad) | FAIL | — |
| 2 | [`5e807b8`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/5e807b89b0be81ca2dd0e3992670bc1a3cb5a8d5) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-10 — FAIL

Prices and cost math are correct, but the new node:test files break the root npm test.

Commits: 9d13a85..632828f  ·  Checks: root npm test FAIL (2 of 4 suites), root typecheck pass, root build pass; tools/langfuse-test: npm ci, npm test pass (10/10), typecheck pass, smoke exit 0
No paid model call, sync-prompts or dataset change. One free model-list request was made to check model IDs.

#### Findings
- [blocker] tools/langfuse-test/src/lib/cost/costFromUsage.test.ts:1 (also readPriceTable.test.ts:1) — The root Jest run picks up both files and fails with "Cannot find module './costFromUsage.js'" / './modelPrice.js'. The acceptance requires the root test to pass, and CI runs it. — Add to the "jest" block of the root package.json: "testPathIgnorePatterns": ["/node_modules/", "/tools/"] (checked: the root run then passes, 2/2).
- [nit] tools/langfuse-test/src/lib/observe/generation.ts:20 — The price table is first read after the model call has succeeded. A broken YAML edit would then turn a paid, successful call into a failed step. — Look the price up before `await call()`.
- [nit] tools/langfuse-test/models/compare-models.yaml:30 — The note says argon "has no listed price"; the official models page also marks gemini-4-argon deprecated and routed to gemini-4-carbon. — Say it is deprecated.

#### Verified
- Prices match the official pricing page (Standard paid tier, USD per 1M tokens): 3.8-flash 0.75 / 3.75 through 2026-12-31, then 1.50 / 7.50; 3.5-flash-lite 0.30 / 2.50; 4-hydrogen 1.50 / 7.50. The local Langfuse built-in model list carries the same current figures. A run after 2026-12-31 needs the 3.8-flash entry updated.
- gemini-pro-latest without a price is right: the pricing page lists no entry for the alias, and the docs say it is re-pointed with releases without naming its current target in anything I found that is current. Langfuse has no built-in definition for it either, so no cost is inferred.
- All four model IDs are visible to the key and support content generation.
- Mock generations sent to a local capture server: a priced model sends cost_details {input, output, total} with correct values; an unpriced model and empty usage send no cost_details; a partial count sends only its part.
- Thinking tokens are already counted in output. Smoke and video models are not in the table, so their generations are unchanged.

### Round 2 · Review 1: DEV-10 — PASS

The root test passes again, both nits are fixed and recorded values are unchanged; one small new nit.

Commits: 9d13a85..5e807b8  ·  Exit codes: root npm test 0, typecheck 0, build 0; tools/langfuse-test: npm ci 0, npm test 0 (10/10), typecheck 0, smoke 0

#### Earlier findings
- Blocker (root Jest picking up the harness tests): fixed. Jest lists App.test.tsx and claude-settings.test.ts, the only tracked root tests; the two excluded files run under the harness's own npm test.
- Nit (price read after the call): fixed. Mock generations to a local capture server record the same usage_details and cost_details as before: full for a priced model, none for an unpriced model or empty usage, output only for a partial count.
- Nit (argon note): fixed, and it matches the official models page (deprecated; routed to gemini-4-carbon from 2026-12-15).

#### Findings
- [nit] package.json:33 — "/tools/" matches any path containing that folder name, so a later root folder such as src/tools/, or a checkout under a folder named tools, would be skipped too. — Use "<rootDir>/tools/".

### Round 2 · Review 2: DEV-10 — PASS

All required checks passed. Mock readback confirmed priced generations and a null cost for the unpriced alias.

Reviewed 9d13a8590c458338e70e49a7dacbe68d82c33b2f..5e807b89b0be81ca2dd0e3992670bc1a3cb5a8d5. No blockers.

#### Checks
- Root npm test passed 2 of 2, npm run build exported iOS and Android, and npm run typecheck passed.
- In tools/langfuse-test, npm ci, npm run typecheck, npm test (10 of 10) and npm run smoke passed. Smoke readback showed one mock generation. No dependencies or lockfiles changed. git diff --check passed and the working tree was clean.
- The three priced entries match the current [standard text rates](https://ai.google.dev/gemini-api/docs/pricing). The alias has no separate listing. The baseline rate changes on January 1, 2027. Its YAML note records the change, but the rates and test expectation need a manual update then.
- Synthetic YAML checks rejected malformed or empty tables, duplicate IDs and keys, negative, quoted and infinite rates. An explicit zero price with positive token counts returned zero. Across 168 input and output combinations, the largest absolute error against integer arithmetic was below 1e-15 USD.
- With telemetry disabled, malformed YAML stopped generation before the mock callback. A subsequent batch of 12 concurrent mocks used one successful table read. The process caches the parsed prices. No new table access or parsing occurs after a successful call.
- The installed v6 SDK accepts numeric cost maps. Using six mock callbacks, the self-hosted observations API confirmed input USD 0.00000525, output USD 0.00004875 and total USD 0.000054 for seven input and thirteen output tokens at the baseline rate. The unpriced alias and empty usage returned no cost entries and null totals. Zero counts retained zero costs. A supplied cost overrode the formula.
- Verification used API readback. The browser UI was not inspected. No model requests, prompt synchronization, dataset operations or infrastructure commands ran.

#### Findings
- [nit] tools/langfuse-test/src/lib/cost/costFromUsage.ts:16-18 — The helper omits total for partial counts, but [Langfuse](https://langfuse.com/docs/observability/features/token-and-cost-tracking) sums the supplied parts. Readback for an output-only mock showed its output cost as the entire total. Mark partial costs in generation metadata and exclude them from full-cost comparisons. Omitting costDetails can also allow server-side inference when a matching model definition exists.
- [nit] tools/langfuse-test/src/lib/cost/readPriceTable.ts:19-22 — A whitespace-only ID, a padded duplicate ID and a blank or non-string role all passed validation. Reject empty or padded IDs before checking duplicates and require a nonblank role. Add fixtures for these cases.
- [nit] tools/langfuse-test/src/lib/cost/readPriceTable.ts:30 — The date check accepted February 31. Round-trip the parsed UTC date to the original date string and reject invalid calendar dates.
