<!-- devloop-doc story=DEV-16 task=DEV-22 -->
# DEV-22 · T1 One isNotFound check in lib/http, used by findDataset, findLatestPrompt and compare-models

Story: [DEV-16](README.md) · Jira: DEV-22

| Item | Value |
|---|---|
| Result | done, both reviews passed on `0116e03` |
| Fix rounds | 0 |
| Commits | [`c3832f3...0116e03`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/c3832f39448bf72a01905ffd5e0803f287e9ae43...0116e03fcb21bcda7a214a26e9ad69370aec96ed) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
The three 404 checks in `findDataset.ts`, `compare-models.ts` and `findLatestPrompt.ts` are now one `isNotFound(error, { orMessage })` in `tools/langfuse-test/src/lib/http/isNotFound.ts`, with `isNotFound.test.ts` next to it.
By default it matches `statusCode === 404` only. With `orMessage: true` it also matches error text against `/404|not ?found/i`. Only `findLatestPrompt` uses that option, so each caller treats exactly the same errors as missing as before.
`@langfuse/client` 6.2.0 already throws a 404 `NotFoundError` for a missing prompt. The message fallback was kept because removing it would change behavior for other errors.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`0116e03`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/0116e03fcb21bcda7a214a26e9ad69370aec96ed) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-22 — PASS

The three 404 checks are now one `isNotFound`, and each caller behaves as before.

Commits: c3832f3..0116e03  ·  Checks: tools/langfuse-test typecheck pass, npm test pass (30/30); root npm test pass (2/2), npm run build pass

Old vs new:
- findDataset.ts and compare-models.ts: `error.statusCode === 404` became `isNotFound(error)`, where orMessage is false, so the status code only.
- findLatestPrompt.ts: `statusCode === 404 || /404|not ?found/i.test(String(error))` became `isNotFound(error, { orMessage: true })`, with the same order and regex.
- A null or undefined rejection throws the same TypeError from the property read as before; non-Error values and errors without statusCode give the same results.

No other 404 check is left in src. Existing tests and middleware.ts are unchanged.

#### Findings
None.

### Round 1 · Review 2: DEV-22 — PASS

All three catch handlers matched their previous behavior on 22 rejected values each.

Reviewed c3832f39448bf72a01905ffd5e0803f287e9ae43 through 0116e03fcb21bcda7a214a26e9ad69370aec96ed.

The shared helper contains the only production 404 check in src. Only findLatestPrompt enables the text fallback. The two dataset lookups still require numeric statusCode 404. Existing tests and middleware.ts are unchanged. No HTTP enum or new one-letter binding was introduced.

#### Checks
- Compared the base and head catch handlers in isolation. All 66 outcomes matched, including null and undefined TypeErrors, rethrow identity, plain objects, non-Error primitives, missing and string status codes, throwing getters and conversion to text. Numeric 404 still short-circuits conversion.
- tools/langfuse-test passed npm run typecheck and npm test (30/30).
- Root passed npm run typecheck, npm test -- --ci (2/2) and npm run build (iOS and Android).
- git diff --check passed. Working tree clean. No paid model calls.

#### Findings
- [nit] tools/langfuse-test/src/lib/http/isNotFound.test.ts:7 — The new suite leaves the unusual null and undefined behavior unpinned. Add assert.throws checks for TypeError with both inputs in both modes so optional chaining cannot silently change the rejection behavior later.
