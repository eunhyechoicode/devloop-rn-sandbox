<!-- devloop-doc story=DEV-42 pr=13 tasks=4 -->
# DEV-42 · Tidy the repo before further work: public text, root app leftovers, score-run follow-ups, shellcheck

| Item | Value |
|---|---|
| Jira | DEV-42 |
| Pull request | [#13](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/13) |
| Branch | `story/DEV-42-tidy-repo` |
| Base commit | [`5f04054`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/5f04054cb1e96dba4d5c30aa4d8698756f5100b4) |
| Started | 2026-12-18 01:38:36 UTC |
| Sub-tasks | 4 |
| Team | Claude Fable 5.2 (conductor, final review) · Claude Opus 5.5 (developer) · Claude Sonnet 5.5 (review 1) · GPT-6.3-Astra (review 2, build and test) |

## Why

Clean up what a survey of main found before more work lands: public text that cites an internal document, dead root app config, nits left open in score-run, and unchecked shell scripts. No model calls.

## Acceptance criteria

- No reference to an internal document, site or account is left in the repository's public text; each place states its reason in its own words
- The root README has a repository map and the check commands; the tool README states the test layout rule and the corrected hand-scoring step
- The web target, the unused images and the three dead tsconfig excludes are gone; one Node version is stated for CI, the tool and the root
- score-run reads every page of a session, validates constraints, matches item spans by trace ID, and shares FIRST_USER_ARGUMENT with compare-models; tests cover the first three
- The shared Langfuse observation types live in lib/langfuse
- CI runs shellcheck on infra/langfuse and passes
- No model calls; lint, typecheck, tests and build pass; within the 1,500-line limit

## Sub-tasks

| Sub-task | Summary | Done by | Last commit | Fix rounds | Review 1 | Review 2 |
|---|---|---|---|---|---|---|
| [DEV-43](DEV-43.md) | T1 Public text and READMEs: no internal document references, repository map, test layout rule | AI | [`a9862ed`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/a9862edfabdd6f45b3e67aa07ea42901a4ef8f01) | 0 | PASS | PASS |
| [DEV-44](DEV-44.md) | T2 Root app leftovers: remove the web target and dead config, one Node version | AI | [`8536dfc`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/8536dfcf2cd9ec943f362b1a337da8812e5c54ea) | 0 | PASS | PASS |
| [DEV-45](DEV-45.md) | T3 score-run follow-ups and shared Langfuse types | AI | [`b3de1a9`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/b3de1a9bda1aec01e9d880e1d06eeaf9d48ed69a) | 0 | PASS | PASS |
| [DEV-46](DEV-46.md) | T4 shellcheck in CI for the infra scripts | AI | [`57f34e9`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/57f34e93db48ceac3bf1d3f055f84b7e0b96ee75) | 0 | PASS | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-43](DEV-43.md) | Review 1 on `a9862ed` | nit | tools/langfuse-test/README.md:42 — "Some older test files still cover several modules of one folder" is true but not tied to a fix; fine to keep, or name an example file. | noted; did not block |
| [DEV-43](DEV-43.md) | Review 1 on `a9862ed` | nit | README.md:16 — the tool check line also runs `npm ci` in two places and chains five commands on one line; split into two lines per check for readability if the line is meant to be copied in parts. | noted; did not block |
| [DEV-43](DEV-43.md) | Review 2 on `a9862ed` | nit | tools/langfuse-test/src/lib/prompts/getPrompt.ts:8 — The rationale fits the current callers. For precision, say “No substitute template is supplied, so a failed initial lookup stops the run and successful results refer to a versioned template.” The installed SDK can return an expired cached templ... | noted; did not block |
| [DEV-44](DEV-44.md) | Review 1 on `8536dfc` | nit | package.json:27 — ">=26" is a lower bound only while CI tests exactly 26; fine for now, but a later Node 27 is untested until CI lists it. | noted; did not block |
| [DEV-45](DEV-45.md) | Review 1 on `b3de1a9` | nit | tools/langfuse-test/src/lib/langfuse/fetchSessionObservations.ts:17 — the loop trusts the server: if the API ever returns the same cursor again, it never ends. Stop with an error when a cursor repeats (keep the last one and compare), and add one test. | noted; did not block |
| [DEV-45](DEV-45.md) | Review 1 on `b3de1a9` | nit | tools/langfuse-test/README.md:137 — the sentence now breaks after "counted at"; rejoin it on one line. | noted; did not block |
| [DEV-45](DEV-45.md) | Review 1 on `b3de1a9` | nit | tools/langfuse-test/src/score-run.ts:6 — the new imports are out of alphabetical order next to their neighbours (`args` after `observe`, `itemConstraints` before `generationVerdict`); sort them. | noted; did not block |
| [DEV-45](DEV-45.md) | Review 2 on `b3de1a9` | nit | tools/langfuse-test/src/lib/langfuse/fetchSessionObservations.ts:17 — A faulty endpoint returning a repeated cursor can keep both commands fetching indefinitely. Bounded stubs with immediate repetition and a cycle continued through six responses. This requires a server fault and did not occur in... | noted; did not block |
| [DEV-46](DEV-46.md) | Review 1 on `57f34e9` | nit | .github/workflows/ci.yml:17 — the developer's shellcheck 0.12.0 is clean, but the runner's shellcheck may be an older version with different checks; the first CI run is the real test, so look at it and, if it reports something new, fix or disable that line with a reason. | noted; did not block |
| [DEV-46](DEV-46.md) | Review 1 on `57f34e9` | nit | .github/workflows/ci.yml:16 — the shellcheck step runs before setup-node and `npm ci`; fine and fast, but a failure there hides the Node results of the same run. Acceptable; no change needed. | noted; did not block |

## Pull request

The Codex build and test, the final review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
