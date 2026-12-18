<!-- devloop-doc story=DEV-37 task=DEV-37-T1 -->
# DEV-37-T1 · Lint IIFEs, settings before tracing, fixed test price, safe planned list

Story: [DEV-37](README.md) · Jira: DEV-37-T1

| Item | Value |
|---|---|
| Result | done, both reviews passed on `1765f1b` |
| Fix rounds | 0 |
| Commits | [`34f7bb9...1765f1b`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/34f7bb9e4a986a2a4df52fc98f4e2d14f9f12e68...1765f1b6aa70bb3cb224671ebbaf96b1d0d049f4) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
`tools/langfuse-test/.oxlintrc.json`: `max-lines-per-function` has `"IIFEs": true`, so immediately invoked functions are counted too. A throwaway 27-line one failed lint with the option and passed without it.
`compare-models.ts` imports `otel.js` first, as `smoke.ts` does. The settings file now decides the SDK log level in compare-models: a shell `LANGFUSE_DEBUG` or `LANGFUSE_LOG_LEVEL` no longer sets it, and a level set in the settings file now takes effect, so SDK diagnostics can appear as well as disappear. The other scripts already read the settings file first. Evidence was a before/after of free dry runs, not an automated test.
`runStep` takes an optional `price` that defaults to the model's price from the table, read at the same point as before; both production callers (`generation()` and `compare-models.ts`) leave it out. Only the two runStep cost tests pass a fixed test price. The no-price test and the `generation()` test still read the committed price table: they need it to parse, not its prices.
The planned pairs are pushed one by one instead of with `push(...list)`, which throws `RangeError` on a very large list.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`1765f1b`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/1765f1b6aa70bb3cb224671ebbaf96b1d0d049f4) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-37-T1 — PASS

All four follow-ups do what the task says, and --mock prints the same as at the base.

Commits: 34f7bb9..1765f1b  ·  Checks: tools/langfuse-test lint, typecheck, npm test (36/36) pass; root npm test (2/2), npm run build pass

- IIFEs: a 26-line immediately invoked function passes lint at the base and fails at head (oxlint 1.98.0).
- compare-models load order: with shell LANGFUSE_DEBUG=true and LANGFUSE_LOG_LEVEL=DEBUG, --mock logs 26 "[Langfuse SDK]" lines at the base, 0 at head. --mock and dry-run output match apart from run ids and timings; the missing-settings-file error is the same.
- "No other script": computed module order for all six scripts; env.ts is evaluated before every @langfuse and @google module. smoke and sync-datasets also run with the debug variables and log nothing from the SDK. gemini-text, gemini-video: read and order computation only; sync-prompts not run.
- runStep price: default parameter, read at call entry before the observation. With an empty price table, runStep returns a promise that rejects and the call is not made. generation() and compare-models pass three arguments, so they read the table as before. The cost tests pass their own price; assertions changed only as that needs.
- records.planned: same model, runName and item id, same order, one push each.
- No paid call, no --run. Diff has nothing against the public repo rules; no other refactoring.

#### Findings
None.

### Round 1 · Review 2: DEV-37-T1 — PASS

All four changes meet the task goal. Application output matched the base. The intended SDK logging correction also lets settings-file log levels take effect.

Reviewed 34f7bb9e4a986a2a4df52fc98f4e2d14f9f12e68 through 1765f1b6aa70bb3cb224671ebbaf96b1d0d049f4.

#### Checks
- Only the lint config, compare script, generation module and its test changed. The existing assertions remain intact apart from the fixture cost amounts. Clean tree and git diff --check passed.
- Tool lint, typecheck and 36/36 tests passed. Root typecheck, 2/2 tests and iOS and Android builds passed. No paid calls. Both paid scripts were inspected statically only.
- Oxlint 1.98.0 reported all three rules over 60 files and no diagnostics. The effective configuration has IIFEs enabled. Both a 26-line ordinary IIFE and a 26-line arrow IIFE now fail. The 25-line boundary, blank and comment exclusions, and test override still work.
- All six entry points load env.ts before their first Langfuse or Google SDK dependency. For compare-models, the first runtime import now reaches env.ts via otel.ts. In fresh Node processes using the installed SDK, isolated settings and the ordered imports without client construction or network activity, shell DEBUG and ERROR settings influenced the base and left the head at INFO. A file-level DEBUG setting with no shell override selected DEBUG at head and INFO at base. SDK diagnostics can therefore change in either direction. The 28 simulated dry and mock comparisons matched for application lines, order and exit status.
- Both current production callers supply three arguments. The async default expression still reads the model and price at entry before starting the observation, clock or callback. A broken first price read returned a rejected promise from both runStep and generation, with no observation, log or call. The 18 instrumented generation cases matched the base. The two fixed-price tests also passed with reads of compare-models.yaml blocked. The separate no-price and wrapper cases exercise the default lookup and still need a readable table.
- Two models with 2,000 items produced identical planned arrays. The old spread threw RangeError for 200,000 items. The head produced all 400,000 ordered pairs across two models, with every model, run name and item ID verified.

#### Findings
None.
