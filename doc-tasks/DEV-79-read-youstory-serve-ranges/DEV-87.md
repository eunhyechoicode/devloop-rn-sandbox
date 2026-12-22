<!-- devloop-doc story=DEV-79 task=DEV-87 -->
# DEV-87 · format.rs: open a .youstory file and build the table from piece hash to offset and size

Story: [DEV-79](README.md) · Jira: DEV-87

| Item | Value |
|---|---|
| Type | Task |
| Result | done, the reviews passed on `7723709` |
| Fix rounds | 1 |
| Commits | [`93db59f...7723709`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/93db59fabbd9d7b0f5a813a7cb203fc56b0c9a21...7723709d952bcccc1cafa984e18ed58175bb41d7) |
| Lane | hard |
| Developer | Claude Opus 5.6 xhigh |
| Review | GPT-6.3-Astra high |
| Filter | Claude Opus 5.6 medium |

## What changed

<!-- what-changed:start -->
Added `tools/tauri-player/src-tauri/src/format.rs` and declared it in `lib.rs`. `open_youstory(path)`
reads only the header, the JSON index and `manifest.json`, and returns the open file, the manifest bytes
and a table from each piece's SHA-256 to its name, offset and size, so a piece can later be read in
place. A wrong first line, an unknown major version, a broken index line and an entry outside the file
have their own errors; anything else malformed is `Malformed`. A filter fix made `parse_json` check UTF-8
first, because serde_json does not check it in fields the struct skips. Limits: hashes are not verified,
and overlapping entries, an incomplete manifest or one hash on two pieces are not reported. The outdated
"Not used yet" comment in `Cargo.toml` is gone. Nothing calls the module until DEV-90.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review | Filter |
|---|---|---|---|
| 1 | [`ec1e0b7`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/ec1e0b75802cc685780a9e4576b6b1b9f5fe508d) | FAIL | FAIL |
| 2 | [`7723709`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/7723709d952bcccc1cafa984e18ed58175bb41d7) | PASS | PASS |

## Review reports

### Round 1 · Review: DEV-87 — FAIL

The reader handles the reference file correctly, but malformed metadata can return success and map a hash to the wrong bytes.

Commits: 93db59f..ec1e0b7 · Checks: 11 Rust tests, cargo check, player npm ci, Vite build and typecheck, 10 sample tests, 13 root Jest tests, root typecheck, iOS and Android builds and git diff --check passed.

#### Findings
- [blocker] tools/tauri-player/src-tauri/src/format.rs:170,276 — Replace the first byte of “Sample story” in the manifest with 0xff, preserving every length. Open succeeds and returns invalid JSON bytes because serde_json skips the ignored title without checking UTF-8. An invalid byte on a middle header line also passes the lossy conversion. Validate UTF-8 before accepting the header and both JSON sections, using strict decoding with serde_json::from_str for JSON. Keep the distinct wrong-first-line error. Test an invalid byte inside the title.
- [blocker] tools/tauri-player/src-tauri/src/format.rs:237–263 — Change only the last video offset to 4096 in a small file from the reference writer. Open returns offset 4096 and size 8 for that video, pointing into the JSON index. Two overlapping pieces also pass. Check that indexed pieces run back to back from the end of the index, in addition to checking file bounds. Preserve EntryOutsideFile for out-of-file and overflowing ranges. Test an in-bounds overlap.
- [blocker] tools/tauri-player/src-tauri/src/format.rs:123–126,284–298 — Delete story.json from blobs, padding the manifest with JSON whitespace to preserve its size. The file still opens with seven mappings for eight pieces. Removing the required entry field also passes. Require the listed manifest fields and check that the blob names cover exactly the non-manifest index names. Add regression tests for these omissions. No story content needs to be read.
- [blocker] tools/tauri-player/src-tauri/src/format.rs:285–298 — Copy the story.json hash onto the 8-byte video in the manifest, leaving both lengths correct. Repeated opens of identical bytes returned either 274 or 8 bytes for that hash as HashMap iteration changed. Reject conflicting declared sizes for the same hash when inserting the mapping. Allow equal-size duplicates without hashing or reading payloads. Add a regression for conflicting sizes.

#### Verification
Reproduced in a temporary copy. A reference file from make-sample.mjs with three small stand-in clips returned the exact manifest and all eight correct ranges. The malformed examples above failed to produce the required error under acceptance point 3. In separate copies, shifting returned offsets and reversing the major-version check each failed the intended tests.

Only the requested module, its declaration and a stale dependency comment changed. Both commits and the branch passed the disclosure checks. No generated output was tracked and both lock files remained unchanged. The working tree stayed clean and the app stayed closed.

### Round 1 · Filter: DEV-87 — FAIL

Kept 1 (narrowed to the JSON sections), dropped 3 and the header half of the first finding.

Commits: 93db59f..ec1e0b7  ·  Review: FAIL

#### Findings
- [blocker] tools/tauri-player/src-tauri/src/format.rs:267-273 (`parse_json`) — A manifest that is not valid JSON is accepted, although acceptance point 3 names this case as an error. Reproduced: with the first byte of "Sample story" in the manifest set to 0xff, `open_youstory` returns Ok, and parsing the returned manifest bytes as a JSON value then fails. `serde_json::from_slice` does not check UTF-8 inside fields that the struct ignores, such as `title`. Fix: in `parse_json`, decode with `std::str::from_utf8` first, map its error to `Malformed`, then use `serde_json::from_str`. This one place covers both the index and the manifest. Add one test with an invalid byte inside the title that expects `Malformed`. Nothing else is needed.

#### Dropped
- [dropped] tools/tauri-player/src-tauri/src/format.rs:170 — invalid UTF-8 on a middle header line — asks for more than the task needs: the reader uses only the first and last lines, a bad byte in either already fails that line's check, and the reference writer has no middle lines. No result is affected.
- [dropped] tools/tauri-player/src-tauri/src/format.rs:237-263 — an in-bounds offset that overlaps the index or another piece — reproduced, but it asks for layout validation the task did not request. The task asks for the offsets the index gives and for an error when an entry points outside the file; both work. The reference writer cannot produce an overlap, and whether in-bounds bytes are the right ones is what hash verification answers, which the Story leaves out.
- [dropped] tools/tauri-player/src-tauri/src/format.rs:123-126,284-298 — a piece missing from `blobs`, or a missing `entry` field — reproduced, but it asks for manifest schema and completeness checks. Point 1 asks for every piece in `blobs`, and that is what is returned. This module does not use the other manifest fields; it hands over the bytes for their user to read.
- [dropped] tools/tauri-player/src-tauri/src/format.rs:285-298 — one hash on two pieces of different sizes — reproduced, including the result that varies between opens, but it needs a manifest with a false SHA-256: two pieces of different sizes do not share a real one. Detecting false hashes is hash verification, which the Story leaves out. The reference writer computes each hash from the bytes.

#### Verification
All four findings were reproduced in a temporary copy of the module; its 11 existing tests pass there. The other project checks are taken from the review report, which shows them passing on this commit.

### Round 2 · Review: DEV-87 — PASS

The retained UTF-8 blocker is fixed. The reader returned the exact manifest and all eight expected ranges from the reference writer.

Commits: 93db59f..7723709 · Checks: player npm ci, Vite build and typecheck, cargo check, 12 Rust tests, 10 sample tests, 13 root Jest tests, root typecheck, iOS and Android builds and git diff --check passed.

#### Findings
No outstanding blockers. The reader now checks the entire index and manifest for valid UTF-8 before JSON deserialization, including skipped fields such as the title. The new regression test failed against the previous parser and passed on this head.

The remaining round 1 observations are outside the clarified scope. These concern in-bounds overlaps, manifest completeness, conflicting sizes under a shared hash and unused middle header lines.

#### Verification
Reviewed all three commits. In a temporary copy, generated a sample with make-sample.mjs and ffmpeg and compared the returned manifest bytes and every hash lookup with the file index. Independently confirmed distinct errors for a wrong first line, unsupported major version, broken index line and a truncated final piece. Invalid UTF-8 in the title and index returned errors. Shifting returned offsets by one byte in a separate copy failed the normal-case test.

The production reader opens the file read-only and limits reads to the header, index and manifest. The branch, patches and commit messages passed the owner checks. Both lock files are tracked and unchanged. No generated output was tracked. The working tree stayed clean and the app stayed closed.

### Round 2 · Filter: DEV-87 — PASS

Kept 0, dropped 0: the review reports no blocker, and the blocker kept in round 1 is fixed.

Commits: 93db59f..7723709  ·  Review: PASS

#### Findings
None.

#### Dropped
None in this round. The findings dropped in round 1 stay dropped for the reasons given there.

#### Verification
Read the change since ec1e0b7. `parse_json` in tools/tauri-player/src-tauri/src/format.rs now decodes the bytes as UTF-8 before parsing, for both the index and the manifest, and maps either failure to `Malformed`. A new test puts an invalid byte inside the title and expects that error. The change adds nothing beyond this. The checks were not run again: the review report shows them passing on this commit, and shows the new test failing against the previous parser.
