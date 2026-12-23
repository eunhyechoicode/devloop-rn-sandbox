<!-- devloop-doc story=DEV-139 pr=44 tasks=3 -->
# DEV-139 · langfuse-test: remove unused values, use what Node and JavaScript already have, and keep repeated code once

| Item | Value |
|---|---|
| Jira | DEV-139 |
| Pull request | [#44](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/44) |
| Branch | `story/DEV-139-langfuse-test-keep-code-once` |
| Base commit | [`1cbfb6f`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/1cbfb6fe766e5b930785bcd4f5a22906debf0f49) |
| Started | 2026-12-23 09:12:09 UTC |
| Work items | 3 |
| Team | conductor: Claude Fable 5.2 · developer: Claude Opus 5.6 medium · developer_hard: Claude Opus 5.6 xhigh · reviewer: GPT-6.3-Astra medium · reviewer_hard: GPT-6.3-Astra high · filter: Claude Sonnet 5.6 low · filter_hard: Claude Opus 5.6 medium |

## Why

The owner chose to have all nine findings of the refactoring check on main done, in three Stories. This is the second: small clean-ups in tools/langfuse-test that remove values nobody uses and code that exists more than once.

## Acceptance criteria

- Values without a user: the field rule of a result with ConstraintRule, and the field score of a generation rule, are removed; the tests check the same through what stays
- Fixed values written out more than once, such as the option --trace in messages and the type video/mp4, come from one constant or the present enum; tests may keep the written value
- import.meta.dirname in place of dirname(fileURLToPath(import.meta.url)); RegExp.escape in hasWholeWord.ts in place of our own escaping, changing only lib in the TypeScript settings, or left out
- The text of an error comes from one small function; the places that print only Error for a value that is not an error, and those that cut the text, keep their output
- A type that is defined twice is defined once, and a type stands with the code that owns it; no new file that only collects types
- Findings 6 and 8 are checked first; what does not hold is left out, with a reason
- Nothing changes in what is sent to Langfuse, a score, a score's ID, a prompt, or a line that a person reads
- findDataset, readEnvFile and the polling loops of verifyScores and verifyExport are not touched; no paid model call, nothing written to a Langfuse project; no new dependency
- Lint, typecheck and all tests pass; no test is removed without another that checks the same
- A comparison of the mock runs and of the messages before and after shows no difference; CI test passes

## Work items

| Key | Type | Summary | Done by | Last commit | Fix rounds | Review | Filter |
|---|---|---|---|---|---|---|---|
| [DEV-142](DEV-142.md) | Task | langfuse-test: remove the result's rule and the rule's score name, which only tests and a log line read | AI, normal lane | [`7033878`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/703387847e4b8db656ccf65a89bdd79c86d0f430) | 0 | PASS | PASS |
| [DEV-143](DEV-143.md) | Task | langfuse-test: one constant for each repeated fixed value, and one function for the text of an error | AI, hard lane | [`9be2fa0`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/9be2fa092ff6ece2803b03fcf2e003b7c797d896) | 1 | PASS | PASS |
| [DEV-144](DEV-144.md) | Task | langfuse-test: import.meta.dirname and RegExp.escape in place of our own code, and each shared type defined once | AI, normal lane | [`300852f`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/300852fb45535cdbf2f0b2e194b3078e2d4604e0) | 0 | PASS | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-143](DEV-143.md) | Filter on `5165480` | blocker | tools/langfuse-test/src/lib/prompts/shotDirectionPrompt.ts:2 — No test notices a wrong prompt name. The task asks that the prompt stays the same, and this new constant now decides it for both `gemini-text` and `compare-models`. | fixed; the reviews passed on `9be2fa0` |
| [DEV-143](DEV-143.md) | Filter on `5165480` | nit | tools/langfuse-test/src/lib/compare/runEachModel.ts:20 — A thrown Symbol is now printed, where the old line threw a TypeError. | fixed; the reviews passed on `9be2fa0` |
| [DEV-143](DEV-143.md) | Review on `9be2fa0` | nit | tools/langfuse-test/src/lib/compare/runEachModel.ts:20 — As in round one, a synthetic callback throwing a Symbol is now logged and the next model runs. The base threw TypeError during interpolation. No documented path produced a Symbol. If that case must match too, retain the old interpolation here. | noted; did not block |

## Pull request

The build and test, the acceptance review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
