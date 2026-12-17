<!-- devloop-doc story=DEV-8 task=DEV-11 -->
# DEV-11 · T2 Scene dataset file and sync-datasets

Story: [DEV-8](README.md) · Jira: DEV-11

| Item | Value |
|---|---|
| Result | done, both reviews passed on `7e9b29f` |
| Fix rounds | 2 |
| Commits | [`5e807b8...7e9b29f`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/5e807b89b0be81ca2dd0e3992670bc1a3cb5a8d5...7e9b29f514ee050e2808ff55035f11f7d9974089) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
`datasets/shot-scenes.yaml` (3 scenes) and `npm run sync-datasets` create, update or archive items until Langfuse matches the file; a second run prints "no change".
`LF_DATASET_SUFFIX` (shell only) writes to a test dataset. `serverDatasetName` refuses suffixes that could reach the real `shot-scenes` or `demo-shot-scenes` (review request); item lists are read across all pages.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`7cc1848`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/7cc184877e58e332724a2222a0711ddd604e4f60) | PASS | FAIL |
| 2 | [`9216b1b`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/9216b1b9677848e74288fe2689d328624550da3c) | PASS | FAIL |
| 3 | [`7e9b29f`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/7e9b29f514ee050e2808ff55035f11f7d9974089) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-11 — PASS

The dataset file and sync meet the task: validated, idempotent and safe for protected names; two nits.

Commits: 5e807b8..7cc1848  ·  Exit codes: root npm test 0, typecheck 0, build 0; tools/langfuse-test: npm ci 0, npm test 0 (14/14), typecheck 0, smoke 0
No paid model call and no sync-prompts. Only a dataset with my own test suffix was written or read.

#### Verified on the local Langfuse (dataset shot-scenes-review1)
- First run creates the dataset and three items; the second reports "no change".
- A changed scene updates only that item; a removed item is archived (status checked by id, content kept); restoring it brings it back ACTIVE; a changed description is updated. Every following run reports "no change".
- Server item content: input {scene}, expectedOutput {constraints}, metadata {shot_id}.

#### Verified otherwise
- The protected name is refused however it is composed from file name and suffix, and malformed suffixes are refused. With the suffix set, nothing targets the real dataset.
- stableJson was moved unchanged, so prompt comparison is the same (read; typecheck).
- Each scene's colour and action agree with its text; all have one camera move.
- Carry-overs are done: blank or padded IDs, blank role and impossible dates are rejected (tests); root Jest lists only the two root tests.

#### Findings
- [nit] tools/langfuse-test/src/lib/datasets/readDatasetFiles.ts:19 — Two files with the same dataset name are accepted; each sync would then archive the other file's items, on every run. — Reject a duplicate dataset name.
- [nit] tools/langfuse-test/README.md:21 — sync-datasets and LF_DATASET_SUFFIX are not listed in the steps; without the suffix the script writes to the real dataset. — Add both (fine in a later task of this Story).

A test dataset shot-scenes-review1 remains on the local Langfuse.

### Round 1 · Review 2: DEV-11 — FAIL

Test suffixes can resolve to the real dataset. Duplicate dataset names also break repeatable sync.

Reviewed 5e807b89b0be81ca2dd0e3992670bc1a3cb5a8d5..7cc184877e58e332724a2222a0711ddd604e4f60.

#### Findings
- [blocker] tools/langfuse-test/src/lib/datasets/serverDatasetName.ts:12-16 and src/lib/env/env.ts:17 — Two offline probes resolved to the real dataset despite a test suffix. A blank settings-file value overwrote a nonempty shell suffix for the committed file. Separately, a valid YAML name of `shot` plus `-scenes` produces `shot-scenes`. Either case can send the archive loop to the real dataset. — Preserve an explicit shell override or reject conflicts. Distinguish an absent suffix from an explicitly empty one. Before any calls, reject a suffixed target equal to the real name or any unsuffixed source name. Keep the existing final-name guard for the protected dataset and test these cases offline.
- [blocker] tools/langfuse-test/src/lib/datasets/readDatasetFiles.ts:16-29 and src/sync-datasets.ts:15-36 — Two accepted files with the same dataset name and disjoint items make each file archive the other's items. A second mocked sync returned success while writing twice and archiving twice, leaving only the last file's item active. This violates idempotence. — Validate dataset names across all files before any network access. Reject duplicates with both filenames and add a two-file regression test.
- [blocker] tools/langfuse-test/src/lib/datasets/findDataset.ts:5-16 — A 404 on page two of the item list is misclassified as a missing dataset. In a mock, sync then upserted the existing dataset, rewrote all three items, skipped the required archive and exited 0. — Limit the 404 handler to datasets.get. Propagate every item-list failure before writing and test a later-page 404.
- [nit] tools/langfuse-test/src/lib/datasets/datasetItemBody.ts:8 — The SDK limits the combined item ID to 255 characters. The current validation accepts longer values, so earlier items may already be written when a later ID fails. — Validate all composed IDs before sync.

#### Checks
- Root npm test (2 of 2), npm run build (iOS and Android), and npm run typecheck all exited 0. Harness npm ci, npm run typecheck, npm test (14 of 14), and npm run smoke all exited 0. No dependency changes. git diff --check passed and the working tree remained clean.
- Four live syncs against a new review-only dataset all exited 0. The first created three items, the second reported no change, the third restored a modified scene and archived an extra test item, and the fourth reported no change. Readback confirmed three active items and the archived test item. The isolated dataset remains available. No other dataset was accessed.
- Mocked second-item failure left earlier writes in place and skipped archival. Retry wrote only the remaining items, archived the obsolete item and converged. A simulated project-wide ID conflict returned nonzero and skipped archival. A later-page 500 stopped before writes. No cross-dataset conflict was attempted on the live service.
- The SDK v6 experiment runner passed all three synthetic items through to an offline task with input.scene, expectedOutput.constraints and metadata.shot_id intact. Live readback also matched all three local item bodies.
- Nested key order and equivalent numeric forms compared equal. Changed strings, number versus string and missing versus null object properties differed. Undefined and null array slots serialize alike, but the three required local item fields are populated objects. Prompt comparison uses the unchanged shared implementation.
- The earlier price validation and root Jest fixes passed. No paid calls, prompt sync or infrastructure commands ran.

### Round 2 · Review 1: DEV-11 — PASS

All four review 2 fixes hold, and my earlier duplicate-name nit is fixed; one nit remains.

Commits: 5e807b8..9216b1b  ·  Exit codes: root npm test, typecheck, build 0; harness npm ci, npm test (21/21), typecheck, smoke 0

#### Verified
- Offline runs against an unreachable server exit 1 before any network call for: the suffix key in the settings file (blank), an empty or malformed suffix, a suffix turning one source name into another, duplicate dataset names, an item ID over 255 characters.
- A 404 on a later item page now stops the run (unit test and read).
- An existing settings file without the new key still loads; the LANGFUSE_* and GEMINI_* handling is unchanged.
- Live, with my own suffixes only: repeat syncs report "no change"; a fresh dataset is created once, then unchanged.

#### Findings
- [nit] tools/langfuse-test/README.md:21 — sync-datasets and LF_DATASET_SUFFIX (shell only; unset writes the real dataset) are still not listed. — Add both, in this Story.

Test datasets shot-scenes-review1 and shot-scenes-review1-fix remain on the local Langfuse.

### Round 2 · Review 2: DEV-11 — FAIL

One suffix collision remains after a source rename. All routine checks passed.

Head: 9216b1b9677848e74288fe2689d328624550da3c

- [blocker] tools/langfuse-test/src/lib/datasets/serverDatasetName.ts:15 — With only a one-item YAML source named `shot`, suffix `-scenes` resolves to `shot-scenes` because that name is absent from sourceNames. An offline three-item mock targeted the real name, archived two items and exited 0. Reject this fixed target whenever a suffix is set, in addition to checking sourceNames. Test the single-source case before any API call.

Root tests (2/2), build, typecheck, harness install, tests (21/21), typecheck, smoke and diff check all exited 0. Two live syncs on the isolated review dataset exited 0 with no changes. No other dataset was accessed.

Offline checks confirmed settings-file suffix rejection, duplicate-name rejection, the 255-character boundary, protected names, later-page 404 and 500 failures without writes, and successful retry after a partial failure.

### Round 3 · Review 1: DEV-11 — PASS

The single-source case is fixed and no other way was found for a suffixed run to reach the real or protected dataset.

Commits: 5e807b8..7e9b29f  ·  Exit codes: root npm test, typecheck, build 0; harness npm ci, npm test (21/21), typecheck, smoke, sync with my suffix ("no change") 0

#### Verified
- Offline probes: a source named shot with -scenes is refused; compositions of the protected name and malformed suffixes (including newline and path characters) are refused; valid suffixes give non-real names.
- Read: sync-datasets is the only dataset writer, and the description write, upserts and archive loop all use that checked target. Names and item IDs contain no dot, so `<target>.<id>` cannot equal a real item ID.

#### Findings
- [nit] tools/langfuse-test/README.md:21 — sync-datasets and LF_DATASET_SUFFIX are still not listed (carried over). — Add both, in this Story.

### Round 3 · Review 2: DEV-11 — PASS

The renamed source now fails before any API call. No remaining path found from a suffixed sync to either reserved dataset.

Head: 7e9b29f514ee050e2808ff55035f11f7d9974089

- Exit 0 throughout. Root npm test (2/2), build, typecheck and git diff --check. Harness npm ci, test (21/21), typecheck, mock smoke and two isolated syncs (three matching items, both runs reported no change).
- Offline checks rejected all 27 split positions. Single-source and later-file collisions made zero API calls. Page-two 404/500 errors caused no writes. Retry after a partial write completed and the next run made no changes.
- Reads, description updates and archives use the checked target. Dot-free components keep item IDs distinct. Add future real names to REAL before removing their source files.

#### Findings
- [nit] tools/langfuse-test/README.md:21 — Document sync-datasets and LF_DATASET_SUFFIX in the planned documentation task.
