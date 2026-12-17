<!-- devloop-doc story=DEV-18 task=DEV-31 -->
# DEV-31 · T4 Named numeric constants; no-magic-numbers on in CI

Story: [DEV-18](README.md) · Jira: DEV-31

| Item | Value |
|---|---|
| Result | done, both reviews passed on `9a67c0b` |
| Fix rounds | 0 |
| Commits | [`5c6d727...9a67c0b`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/5c6d72735313107ccc95b364f233cc61d07d4c80...9a67c0b22ec474282c40102495dbe426cf490a59) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
Every meaningful number in non-test source is a named constant with its unit, in the file that uses it (for example `TOKENS_PER_MILLION`, `ITEM_PAGE_SIZE`, `EXPORT_POLL_TRIES`/`EXPORT_POLL_WAIT_MS`, `COST_USD_DECIMALS`, `ROW_ERROR_MAX_CHARS`). `MILLISECONDS_PER_SECOND` is the one shared value (`src/lib/time/millisecondsPerSecond.ts`). `CHARACTERS_PER_TOKEN` is exported from `estimateCost.ts`.
Numbers equal by accident stay apart: the 1000s, the 4s and the 2s. In src/lib/observe/ only the numbers were named.
`.oxlintrc.json`: `no-magic-numbers` is an error with `ignore: [0, 1]`, `ignoreEnums` and `detectObjects` (stricter), and `**/*.test.ts` is exempt from this rule only. `sampleShot.ts`'s comment names smoke.ts too.
Two DEV-31 review nits (the doc comment in estimateCost.ts, the mebibyte constant in mediaField.ts) are left for the next Story.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`9a67c0b`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/9a67c0b22ec474282c40102495dbe426cf490a59) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-31 — PASS

Every meaningful number has a correctly named constant with the old value, and lint now enforces it.

Commits: 5c6d727..9a67c0b  ·  Checks: tools/langfuse-test lint, typecheck, npm test (31/31) pass; root npm test (2/2), npm run build pass

- Names and values match the old literals, including EXPORT_POLL_TRIES 20, EXPORT_POLL_WAIT_MS 1500, MAX_ITEM_ID_LENGTH 255 and the 10 MiB media default. Only MILLISECONDS_PER_SECOND is shared; equal-by-accident numbers are not merged.
- Lint options read well and are narrow; the override turns off only no-magic-numbers for tests. No inline disables. observe/ has the smallest change. sampleShot.ts names smoke.
- Proof, uncommitted: a bare number in source exits 1 (also in an object value, a default parameter and an array literal); in a *.test.ts it passes; a one-letter name in a test still fails.
- Base vs head identical: media limit at 10485760/10485761 bytes, the item id length error and boundary, sync-datasets -test, dry run and --mock. No --run, no Gemini call; sync and mock used the local shot-scenes-test dataset.

#### Findings
- [nit] tools/langfuse-test/src/lib/compare/estimateCost.ts:4 — the doc comment of inputTokens now sits above CHARACTERS_PER_TOKEN, so inputTokens has none — put the constant above the comment and keep the comment directly on inputTokens.

### Round 1 · Review 2: DEV-31 — PASS

Inlining the 22 new numeric constants restored every executable line of the existing files.

Reviewed 5c6d72735313107ccc95b364f233cc61d07d4c80 through 9a67c0b22ec474282c40102495dbe426cf490a59.

#### Checks
- Scanned production numeric literals. Only the configured 0, 1 and enum exceptions remain outside named constants. The shared time conversion is separate from the observation fetch limit. The observe changes cover only elapsed seconds and error truncation. No test changes or inline disables.
- All 12 isolated lint probes passed. Bare numbers in calls, object values, default arguments and arrays failed in source and passed in tests. One-letter names still failed in both. Numeric enum members and 0 and 1 passed.
- Verified 20 polls and 1,500 ms waits using a simulated timer. All 32 polling, item ID and media outcomes matched the base, including 255 versus 256 characters and 10,485,760 versus 10,485,761 bytes.
- Nine isolated dry, mock and error scenarios matched the base, including output, random byte count and fetch options. No live services, Gemini scripts or paid models were used.
- Tool lint, typecheck and tests (31/31) passed. Root typecheck, tests (2/2) and iOS and Android builds passed. git diff --check passed. Working tree clean.

#### Findings
- [nit] tools/langfuse-test/src/lib/output/mediaField.ts:12 — The result is correct, but multiplying by BYTES_PER_KIBIBYTE twice labels the MiB-to-KiB factor with the wrong unit. Use a local BYTES_PER_MEBIBYTE = 1_048_576 and multiply DEFAULT_MAX_MEBIBYTES by it once.
