<!-- devloop-doc story=DEV-77 task=DEV-81 -->
# DEV-81 · Packing code for a .youstory file, with tests in the CI test job

Story: [DEV-77](README.md) · Jira: DEV-81

| Item | Value |
|---|---|
| Type | Task |
| Result | done, the reviews passed on `35fa602` |
| Fix rounds | 1 |
| Commits | [`076fc72...35fa602`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/076fc72978caa903ef43df294c856438daadf01d...35fa6022b02f70457441a8f9c385bf704adb07f1) |
| Lane | normal |
| Developer | Claude Opus 5.5 medium |
| Review | GPT-6.3-Astra medium |
| Filter | Claude Sonnet 5.5 low |

## What changed

<!-- what-changed:start -->
Added `tools/tauri-player/scripts/make-sample.mjs` (plain Node, `node:crypto` and `Buffer` only):
`packYoustory(titleKo, pieces)` builds `manifest.json` (fixed fields plus a SHA-256 and size per
other piece), orders the pieces by kind and then name, and writes a 4,096-byte space-padded header
(`YOUSTORY/1 play`, then `index <offset> <length>` in 12 digits), the JSON index and the pieces back
to back. The index is re-encoded until its length settles, since offsets depend on it. Unknown piece
names throw. `make-sample.test.mjs` (node:test, now a CI step) reads fake pieces back from the bytes;
a review fix made the header test find the index line's newline and require space-only padding.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review | Filter |
|---|---|---|---|
| 1 | [`63a8312`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/63a83126ccfe782971ab6a94797e890973d10741) | FAIL | FAIL |
| 2 | [`35fa602`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/35fa6022b02f70457441a8f9c385bf704adb07f1) | PASS | PASS |

## Review reports

### Round 1 · Review: DEV-81 — FAIL

The packer emits the requested layout, but the header test accepts padding made entirely of tabs.

Commits: 076fc72..63a8312 · Checks: Node 26 packing tests passed (5), npm test -- --ci passed (13), npm run typecheck passed, EXPO_NO_DOTENV=1 npm run build passed on both platforms. git diff --check passed. CI runs the packing suite in the test job.

#### Findings
- [blocker] tools/tauri-player/scripts/make-sample.test.mjs:36–38,58 — Changing HEADER_PADDING to a tab in an in-memory copy still passes all five tests. The backward scan selects only spaces by construction. With tabs it selects an empty slice, every() succeeds, and trimEnd() hides the tabs. Locate the newline terminating the index line independently, then assert that the remaining bytes through byte 4095 are a nonempty run of 0x20. Verify that the tab mutation fails.

In-memory mutations that stopped offset settling early or hashed empty bytes both failed the intended tests. No product files changed during review.

Both commit messages, the branch and patches passed the disclosure checks. No output or dependency files were added. This task returns bytes in memory. dist/ is ignored. The root rules do not cover standalone target/, .app, sample.youstory or clips outside dist/. Check actual output paths when generation is introduced.

### Round 1 · Filter: DEV-81 — FAIL

kept 1, dropped 0

Commits: 076fc72..63a8312  ·  Review: FAIL

#### Findings
- [blocker] tools/tauri-player/scripts/make-sample.test.mjs:36-38,58 — readHeaderLines scans back over spaces only, so with tab padding textEnd stays 4096, the padding slice is empty, every() is true and trimEnd() hides the tabs; acceptance point 1 (padded with spaces) is not noticed by any test — find the newline that ends the index line independently, assert the bytes after it up to 4095 are a nonempty run of 0x20, and check a tab in HEADER_PADDING now fails

Owner limits: no [private document address removed] host or private link in diff or commit messages; no build output or dev-server names committed.

### Round 2 · Review: DEV-81 — PASS

The packer produces the requested header, index, ordered bytes and manifest. CI runs the five packing tests in the test job.

Commits: 076fc72..35fa602 · Checks: Node packing suite passed (5), npm test -- --ci passed (13), npm run typecheck passed, EXPO_NO_DOTENV=1 npm run build passed for iOS and Android, git diff --check passed.

#### Findings
Round 1 blocker fixed. The test now locates the index line terminator independently and requires nonempty space-only padding. Replacing spaces with tabs in memory failed the header test. Premature index settling and incorrect blob hashes also failed their respective tests. No remaining findings.

Reviewed the full diff, branch name and all three commit messages for disclosures. None found. This task returns bytes in memory and adds no generated output, package or lock file. dist/ is ignored. Check actual output paths when generation is added.

### Round 2 · Filter: DEV-81 — PASS

kept 0, dropped 0 (round 1 blocker fixed)

Commits: 076fc72..35fa602  ·  Review: PASS

#### Findings
None.
