<!-- devloop-doc story=DEV-8 task=DEV-13 -->
# DEV-13 · T4 README: how to run the comparison and where to look in each view

Story: [DEV-8](README.md) · Jira: DEV-13

| Item | Value |
|---|---|
| Result | done, both reviews passed on `dbdc3b9` |
| Fix rounds | 0 |
| Commits | [`72c8116...dbdc3b9`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/72c811662957a5c6f576cf00efbccd36bb3a5d5d...dbdc3b976f8a457426ca0675a8e51104404f1902) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
`tools/langfuse-test/README.md`: syncing the dataset, the three compare-models modes, what the script prints and when it exits non-zero, prices, and where to look in Langfuse.
Open review nits: split the two paid `--run` examples out of the command block; show `LF_DATASET_SUFFIX=-test` inline; say that the dataset check compares active items only.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`dbdc3b9`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/dbdc3b976f8a457426ca0675a8e51104404f1902) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-13 — PASS

The README matches the scripts; two nits on how easily a reader can pay or write to the real dataset.

Checks (exit 0): root test, typecheck, build; harness test (28/28), typecheck, smoke; dry run, --mock run. No paid call.

#### Findings
- [nit] tools/langfuse-test/README.md:68 — The command block ends with two --run lines and the second has no "paid" comment; pasting the whole block pays twice. — Move them to their own block and label both.
- [nit] tools/langfuse-test/README.md:74 — No suffixed example, and the text does not say compare-models reads the same LF_DATASET_SUFFIX. — Show `LF_DATASET_SUFFIX=-test` before both sync-datasets and compare-models -- --mock.

#### Verified
- Statements match the code; dry run, mock (with and without suffix) and unknown flag behave as described.
- Not verified: how the Datasets view in the UI shows the runs (needs a person).

### Round 1 · Review 2: DEV-13 — PASS

Neither example blocks approval. Payment requires an explicit flag and the real dataset default is documented.
Checks exited 0 on dbdc3b97. Root test (2/2), build, typecheck, diff check. Harness ci, test (28/28), typecheck, smoke, isolated sync twice, both dry plans and mock.
- [nit] README.md:66-67 — Pasting both paid alternatives can trigger 12 + 6 calls even after mock fails. Separate and label each paid example.
- [nit] README.md:63-65 — Show the same inline LF_DATASET_SUFFIX=-test on sync and mock to avoid real writes.
- [nit] README.md:73 — A description-only mismatch passed. Specify that the check compares active items.

Verified four runs, 12 traces in sdk-experiment, one prompt version and the updated diagnostic. API readback only. No paid calls.
