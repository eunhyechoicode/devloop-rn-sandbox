<!-- devloop-doc story=DEV-18 task=DEV-28 -->
# DEV-28 · T1 HttpStatus enum in its own file; isNotFound uses HttpStatus.NotFound

Story: [DEV-18](README.md) · Jira: DEV-28

| Item | Value |
|---|---|
| Result | done, both reviews passed on `c165c7a` |
| Fix rounds | 0 |
| Commits | [`8eee483...c165c7a`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/8eee48318ba9bd54ef62be61edf988b7b930f761...c165c7aad3f3c6b69f071609b148d751d94c627c) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
New `tools/langfuse-test/src/lib/http/HttpStatus.ts` holds `enum HttpStatus { NotFound = 404 }`, only the codes in use. `isNotFound.ts` compares `statusCode === HttpStatus.NotFound`.
The fallback pattern `/404|not ?found/i` matches error text, not a status code, so it stays as it is, with a one-line comment saying so. The enum works with tsx and `tsc --noEmit` with the current tsconfig.
`tools/langfuse-test/README.md` lists `npm run lint` in its command list.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`c165c7a`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/c165c7aad3f3c6b69f071609b148d751d94c627c) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-28 — PASS

The 404 comparison now uses `HttpStatus.NotFound` from its own file, with no behavior change.

Commits: 8eee483..c165c7a  ·  Checks: tools/langfuse-test lint, typecheck, npm test (31/31) pass; root typecheck, npm test (2/2), npm run build pass

- HttpStatus.ts holds only NotFound = 404. No other raw HTTP status number in non-test source logic (the remaining numbers are a mock token count, a page size and string length limits).
- The regex is unchanged and has its one-line comment.
- The enum runs under tsx (isNotFound gives true for 404, false for 500) and passes `tsc --noEmit`.
- No test file changed. README lists `npm run lint` in the command block.

#### Findings
None.

### Round 1 · Review 2: DEV-28 — PASS

HttpStatus.NotFound is the only enum member. All 3,022 behavior comparisons matched the base.

Reviewed 8eee48318ba9bd54ef62be61edf988b7b930f761 through c165c7aad3f3c6b69f071609b148d751d94c627c.

#### Checks
- Scanned production numeric literals in the HTTP status range. Only the enum declaration represents an HTTP code. The comparison uses HttpStatus.NotFound. The text fallback regex is unchanged and documented.
- Compared both modes with the base for numeric and string status codes 100 through 599, matching error text, missing values, conversion failures and short-circuit behavior. All results and exception types and messages matched.
- Ran isNotFound.test.ts directly with tsx and through the project test command. The TypeScript entry point resolves the enum import correctly. An initial standalone tsx eval probe needed the .ts entry path because no compiled .js file exists.
- tools/langfuse-test passed npm run lint, npm run typecheck and npm test (31/31). Root passed npm run typecheck, npm test -- --ci (2/2) and npm run build (iOS and Android).
- Only the two HTTP files and the README command list changed. No test changes or new one-letter names. git diff --check passed. Working tree clean. No paid model calls.

#### Findings
None.
