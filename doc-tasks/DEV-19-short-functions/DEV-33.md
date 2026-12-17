<!-- devloop-doc story=DEV-19 task=DEV-33 -->
# DEV-33 · T1 Split readPriceTable and readDatasetFiles into short helpers; remove the non-null assertions

Story: [DEV-19](README.md) · Jira: DEV-33

| Item | Value |
|---|---|
| Result | done, both reviews passed on `aaba3bb` |
| Fix rounds | 0 |
| Commits | [`921e8ce...aaba3bb`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/921e8ceede69b690a556228d690c5552200ee548...aaba3bbe85bbeb4bbe9d7bdaba9efc5d6167d13a) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
`tools/langfuse-test/src/lib/cost/readPriceTable.ts`: `readPriceTable` is split into `parseModelEntry`, `parsePrice`, `nonNegativeNumber` and `isCalendarDay`. Each takes what it needs as parameters.
`tools/langfuse-test/src/lib/datasets/readDatasetFiles.ts`: split into `parseDatasetFile`, `parseName`, `parseItems`, `parseItem`, `parseCameraMoves`, `nonEmptyText` and `fail`. No `dataset!` assertion and no `as` cast is left in either file. The type guard in the new shared `src/lib/json/isRecord.ts` checks the document, each item and the constraints objects; the lists are checked with `Array.isArray` and the fields with scalar checks.
Error texts, the order of the checks, and the exported names, types and defaults are unchanged. 45 broken and valid inputs gave the same result with both versions.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`aaba3bb`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/aaba3bbe85bbeb4bbe9d7bdaba9efc5d6167d13a) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-33 — PASS

Both readers are now short named helpers without non-null assertions, and behavior matches the base.

Commits: 921e8ce..aaba3bb  ·  Checks: tools/langfuse-test lint, typecheck, npm test (32/32) pass; root npm test (2/2), npm run build pass

- Differential fuzz, old vs new readers, 40,000 generated files (null, string, number, array, false, true, {}, NaN and infinity at document, entry, price, constraints and field level; one and two dataset files): 0 differences in result or error message, 31 distinct error messages reached.
- Check order matches the pinned one, description last; messages unchanged.
- max-lines-per-function (25, skipping blanks and comments) reports nothing in the three files.
- No `!` assertion left; name, items and constraints are narrowed by real checks. Helpers close over no local state. Exports, types, PRICE_TABLE and default paths unchanged; no test file changed.
- isRecord.ts earns its place: both readers use it for the same narrowing.

#### Findings
- [nit] tools/langfuse-test/src/lib/json/isRecord.ts:1 — the guard is also true for arrays, which the comment ("an object") does not say and the name "record" suggests otherwise; the readers rely on it to behave like the old optional access — add "Arrays pass too." to the comment.

### Round 1 · Review 2: DEV-33 — PASS

Both readers preserve their public API, results, validation order and exact errors. The longest function measures 18 lines. No new findings.

Reviewed 921e8ceede69b690a556228d690c5552200ee548 through aaba3bbe85bbeb4bbe9d7bdaba9efc5d6167d13a.

#### Checks
- Only the two readers and the shared isRecord.ts changed. No tests or configuration changed. Clean checkout and git diff --check passed.
- Tool lint with both current rules, typecheck and all 32 tests passed. Root typecheck, both Jest tests and Expo exports for iOS and Android passed.
- Applied max-lines-per-function to all three files with a temporary external Oxlint configuration, max 25, skipBlankLines and skipComments enabled. No violations. A control run with max 1 measured parseItem at 18 lines and parsePrice at 12, the longest in each reader.
- Compared TypeScript declarations, default path definitions, PRICE_TABLE and actual default reads with the base. All matched. AST checks found no non-null or type assertions and no one-letter identifiers. The named helpers receive their inputs and per-read state as parameters.
- Ran 508 price and 620 dataset comparisons with real YAML files in a temporary directory. All 184 successful results and 944 failures matched the base, including exact error messages, exception classes and parser codes. No model or live service calls.

#### Edge cases
- Covered anchors, shared and recursive aliases, unresolved aliases, alias limits, empty and multi-document streams, null and duplicate keys, arrays, scalars, explicit tags, YAML 1.1, nonfinite numbers, calendar boundaries, numeric and date-like IDs, constructor and __proto__ keys.
- Competing errors confirmed ID and duplicate checks precede role and price, followed by checked, input and output. Dataset checks preserve name and duplicate priority, then the item list, ID and duplicate, missing constraints, camera moves, scene, colour, action and finally description. Null constraints stay distinct from other non-record values.
- The sets and map have the same lifetimes and insertion points as before. An invalid earlier entry stops traversal before later duplicates. Subsequent calls using the same IDs succeed. Separate files may reuse item IDs and sorted file order still determines the duplicate dataset diagnostic.
- Arrays pass isRecord, preserving existing field access. Review 1 already noted the optional comment clarification.

#### Findings
None additional.
