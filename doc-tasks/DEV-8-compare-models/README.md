<!-- devloop-doc story=DEV-8 pr=4 tasks=5 -->
# DEV-8 · Compare Gemini text models on the same scenes and prompt version in Langfuse

| Item | Value |
|---|---|
| Jira | DEV-8 |
| Pull request | [#4](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/4) |
| Branch | `story/DEV-8-compare-models` |
| Base commit | [`9d13a85`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/9d13a8590c458338e70e49a7dacbe68d82c33b2f) |
| Started | 2026-12-17 13:20:54 UTC |
| Sub-tasks | 5 |
| Team | Claude Fable 5.2 (conductor, final review) · Claude Opus 5.5 (developer) · Claude Sonnet 5.5 (review 1) · GPT-6.3-Astra (review 2, build and test) |

## Why

Send the same scenes and the same prompt version to several Gemini text models and compare output, latency, tokens and cost in Langfuse, so the default model for shot-direction is chosen from data. One run feeds two views of the same results: Dataset experiment runs, and traces grouped by one session ID and tags.

## Acceptance criteria

- npm run sync-datasets then npm run compare-models runs 4 models x 3 scenes once.
- The Datasets view shows 4 runs on shot-scenes, and the Sessions view shows the same 12 traces under one session.
- Every generation links the prompt name and version.
- Typecheck, unit tests and smoke pass. No paid call during review.
- Code style follows the existing harness: one function per file under src/lib/<area>/; helpers of 5 lines or fewer used once stay in their file; no provider interface yet.
- No internal names, issue-tracker URLs or non-English text in the diff, commits, PR or reviews (public repo).
- Change stays within the 1500-line merge gate limit.

## Sub-tasks

| Sub-task | Summary | Done by | Last commit | Fix rounds | Review 1 | Review 2 |
|---|---|---|---|---|---|---|
| [DEV-10](DEV-10.md) | T1 Model list, price table and cost on every generation | AI | [`5e807b8`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/5e807b89b0be81ca2dd0e3992670bc1a3cb5a8d5) | 1 | PASS | PASS |
| [DEV-11](DEV-11.md) | T2 Scene dataset file and sync-datasets | AI | [`7e9b29f`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/7e9b29f514ee050e2808ff55035f11f7d9974089) | 2 | PASS | PASS |
| [DEV-12](DEV-12.md) | T3 compare-models run: one Experiment run per model, one session and tags on all traces | AI | [`72c8116`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/72c811662957a5c6f576cf00efbccd36bb3a5d5d) | 2 | PASS | PASS |
| [DEV-13](DEV-13.md) | T4 README: how to run the comparison and where to look in each view | AI | [`dbdc3b9`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/dbdc3b976f8a457426ca0675a8e51104404f1902) | 0 | PASS | PASS |
| [DEV-14](DEV-14.md) | Screenshots and screen recordings of both views, attached to the pull request | person | — | — | — | — |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-10](DEV-10.md) | Review 1 on `632828f` | blocker | tools/langfuse-test/src/lib/cost/costFromUsage.test.ts:1 (also readPriceTable.test.ts:1) — The root Jest run picks up both files and fails with "Cannot find module './costFromUsage.js'" / './modelPrice.js'. The acceptance requires the root test to pass, and CI runs it. | fixed; both reviews passed on `5e807b8` |
| [DEV-10](DEV-10.md) | Review 1 on `632828f` | nit | tools/langfuse-test/src/lib/observe/generation.ts:20 — The price table is first read after the model call has succeeded. A broken YAML edit would then turn a paid, successful call into a failed step. | fixed; both reviews passed on `5e807b8` |
| [DEV-10](DEV-10.md) | Review 1 on `632828f` | nit | tools/langfuse-test/models/compare-models.yaml:30 — The note says argon "has no listed price"; the official models page also marks gemini-4-argon deprecated and routed to gemini-4-carbon. | fixed; both reviews passed on `5e807b8` |
| [DEV-10](DEV-10.md) | Review 1 on `5e807b8` | nit | package.json:33 — "/tools/" matches any path containing that folder name, so a later root folder such as src/tools/, or a checkout under a folder named tools, would be skipped too. | noted; did not block |
| [DEV-10](DEV-10.md) | Review 2 on `5e807b8` | nit | tools/langfuse-test/src/lib/cost/costFromUsage.ts:16-18 — The helper omits total for partial counts, but [Langfuse](https://langfuse.com/docs/observability/features/token-and-cost-tracking) sums the supplied parts. Readback for an output-only mock showed its output cost as the entire total. Mark... | noted; did not block |
| [DEV-10](DEV-10.md) | Review 2 on `5e807b8` | nit | tools/langfuse-test/src/lib/cost/readPriceTable.ts:19-22 — A whitespace-only ID, a padded duplicate ID and a blank or non-string role all passed validation. Reject empty or padded IDs before checking duplicates and require a nonblank role. Add fixtures for these cases. | noted; did not block |
| [DEV-10](DEV-10.md) | Review 2 on `5e807b8` | nit | tools/langfuse-test/src/lib/cost/readPriceTable.ts:30 — The date check accepted February 31. Round-trip the parsed UTC date to the original date string and reject invalid calendar dates. | noted; did not block |
| [DEV-11](DEV-11.md) | Review 1 on `7cc1848` | nit | tools/langfuse-test/src/lib/datasets/readDatasetFiles.ts:19 — Two files with the same dataset name are accepted; each sync would then archive the other file's items, on every run. | noted; did not block |
| [DEV-11](DEV-11.md) | Review 1 on `7cc1848` | nit | tools/langfuse-test/README.md:21 — sync-datasets and LF_DATASET_SUFFIX are not listed in the steps; without the suffix the script writes to the real dataset. | noted; did not block |
| [DEV-11](DEV-11.md) | Review 2 on `7cc1848` | blocker | tools/langfuse-test/src/lib/datasets/serverDatasetName.ts:12-16 and src/lib/env/env.ts:17 — Two offline probes resolved to the real dataset despite a test suffix. A blank settings-file value overwrote a nonempty shell suffix for the committed file. Separately, a valid YAML name of `shot` plus `-s... | fixed; both reviews passed on `7e9b29f` |
| [DEV-11](DEV-11.md) | Review 2 on `7cc1848` | blocker | tools/langfuse-test/src/lib/datasets/readDatasetFiles.ts:16-29 and src/sync-datasets.ts:15-36 — Two accepted files with the same dataset name and disjoint items make each file archive the other's items. A second mocked sync returned success while writing twice and archiving twice, leaving only th... | fixed; both reviews passed on `7e9b29f` |
| [DEV-11](DEV-11.md) | Review 2 on `7cc1848` | blocker | tools/langfuse-test/src/lib/datasets/findDataset.ts:5-16 — A 404 on page two of the item list is misclassified as a missing dataset. In a mock, sync then upserted the existing dataset, rewrote all three items, skipped the required archive and exited 0. | fixed; both reviews passed on `7e9b29f` |
| [DEV-11](DEV-11.md) | Review 2 on `7cc1848` | nit | tools/langfuse-test/src/lib/datasets/datasetItemBody.ts:8 — The SDK limits the combined item ID to 255 characters. The current validation accepts longer values, so earlier items may already be written when a later ID fails. | fixed; both reviews passed on `7e9b29f` |
| [DEV-11](DEV-11.md) | Review 1 on `9216b1b` | nit | tools/langfuse-test/README.md:21 — sync-datasets and LF_DATASET_SUFFIX (shell only; unset writes the real dataset) are still not listed. | noted; did not block |
| [DEV-11](DEV-11.md) | Review 2 on `9216b1b` | blocker | tools/langfuse-test/src/lib/datasets/serverDatasetName.ts:15 — With only a one-item YAML source named `shot`, suffix `-scenes` resolves to `shot-scenes` because that name is absent from sourceNames. An offline three-item mock targeted the real name, archived two items and exited 0. Reject this fi... | fixed; both reviews passed on `7e9b29f` |
| [DEV-11](DEV-11.md) | Review 1 on `7e9b29f` | nit | tools/langfuse-test/README.md:21 — sync-datasets and LF_DATASET_SUFFIX are still not listed (carried over). | noted; did not block |
| [DEV-11](DEV-11.md) | Review 2 on `7e9b29f` | nit | tools/langfuse-test/README.md:21 — Document sync-datasets and LF_DATASET_SUFFIX in the planned documentation task. | noted; did not block |
| [DEV-12](DEV-12.md) | Review 1 on `fb81f2c` | nit | tools/langfuse-test/src/compare-models.ts:66 — The printed basis does not say that the 1500 tokens include thinking or that no cap exists. | noted; did not block |
| [DEV-12](DEV-12.md) | Review 1 on `fb81f2c` | nit | tools/langfuse-test/src/compare-models.ts:74 — Mock traces use real model names, fake token counts and priced costs under the same compare-models tag, so tag-filtered cost views mix them with real ones (only run metadata says mock). | noted; did not block |
| [DEV-12](DEV-12.md) | Review 1 on `fb81f2c` | nit | tools/langfuse-test/src/compare-models.ts:108 — Items the SDK runner skips before the task starts are only logged; the exit code stays 0. | noted; did not block |
| [DEV-12](DEV-12.md) | Review 1 on `fb81f2c` | nit | tools/langfuse-test/src/lib/gemini/geminiText.ts:9 — A paid response without text throws before usage is returned, so that call shows ERROR with no tokens or cost. | noted; did not block |
| [DEV-12](DEV-12.md) | Review 2 on `fb81f2c` | blocker | compare-models.ts:80-107 — Injected SDK skips before and after the task exited 0. Skipping a whole model left nine calls and no failure. Compare returned itemResults IDs with every planned scene, report missing items separately from calls, name failed models and exit 1. | fixed; both reviews passed on `72c8116` |
| [DEV-12](DEV-12.md) | Review 2 on `fb81f2c` | blocker | lib/gemini/geminiText.ts:8-16 — Empty and thinking-only fixtures produced ERROR without usage or cost. Missing candidate counts also dropped known thinking tokens. Extract usage first and carry available counts and costs into both the error span and summary. | fixed; both reviews passed on `72c8116` |
| [DEV-12](DEV-12.md) | Review 2 on `fb81f2c` | blocker | lib/langfuse/otel.ts:8-13 — A failed timed export lost 4 of 24 spans. Shutdown exported the remaining 20 and exited 0. Disabled tracing also passed with zero spans. Check tracing before calls and track batch failures through shutdown or verify session completeness. Fail without repeating calls. | fixed; both reviews passed on `72c8116` |
| [DEV-12](DEV-12.md) | Review 2 on `fb81f2c` | nit | compare-models.ts:58 — Mock generations mix with real costs under the shared tag. Mark mock sessions and generations explicitly. | fixed; both reviews passed on `72c8116` |
| [DEV-12](DEV-12.md) | Review 2 on `fb81f2c` | nit | compare-models.ts:63 — Clarify that 1500 includes thinking and is uncapped. | fixed; both reviews passed on `72c8116` |
| [DEV-12](DEV-12.md) | Review 2 on `fb81f2c` | nit | compare-models.ts:76 — Same-second launches can merge experiments. Include milliseconds in the UTC stamp. | fixed; both reviews passed on `72c8116` |
| [DEV-12](DEV-12.md) | Review 2 on `2f0056f` | blocker | src/compare-models.ts:129 — Dropping one experiment-item-run span gave three generations but only two dataset items, exit 0. Verify each generation has its experiment parent in the same trace. Fail on missing pairs without repeating calls. | fixed; both reviews passed on `72c8116` |
| [DEV-12](DEV-12.md) | Review 2 on `2f0056f` | nit | src/lib/compare/runEachModel.ts:14 — A post-task skip says "never ran" despite a completed call. Say "missing result". | fixed; both reviews passed on `72c8116` |
| [DEV-12](DEV-12.md) | Review 2 on `2f0056f` | nit | src/compare-models.ts:110 — A throwing end hook erased known usage from the summary. Fall back to row.usage when the error lacks usage. | fixed; both reviews passed on `72c8116` |
| [DEV-12](DEV-12.md) | Review 2 on `72c8116` | nit | src/lib/compare/verifyExport.ts:24 — A failed task can leave the parent without run metadata. Say "no matching item span" since all six spans arrived in the hook test. | noted; did not block |
| [DEV-13](DEV-13.md) | Review 1 on `dbdc3b9` | nit | tools/langfuse-test/README.md:68 — The command block ends with two --run lines and the second has no "paid" comment; pasting the whole block pays twice. | noted; did not block |
| [DEV-13](DEV-13.md) | Review 1 on `dbdc3b9` | nit | tools/langfuse-test/README.md:74 — No suffixed example, and the text does not say compare-models reads the same LF_DATASET_SUFFIX. | noted; did not block |
| [DEV-13](DEV-13.md) | Review 2 on `dbdc3b9` | nit | README.md:66-67 — Pasting both paid alternatives can trigger 12 + 6 calls even after mock fails. Separate and label each paid example. | noted; did not block |
| [DEV-13](DEV-13.md) | Review 2 on `dbdc3b9` | nit | README.md:63-65 — Show the same inline LF_DATASET_SUFFIX=-test on sync and mock to avoid real writes. | noted; did not block |
| [DEV-13](DEV-13.md) | Review 2 on `dbdc3b9` | nit | README.md:73 — A description-only mismatch passed. Specify that the check compares active items. | noted; did not block |

## Pull request

The Codex build and test, the final review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
