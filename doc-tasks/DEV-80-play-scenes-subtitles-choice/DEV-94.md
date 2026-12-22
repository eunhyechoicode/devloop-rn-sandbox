<!-- devloop-doc story=DEV-80 task=DEV-94 -->
# DEV-94 · App.tsx loads the manifest, story and English text from the app-internal address and shows the title or a readable error

Story: [DEV-80](README.md) · Jira: DEV-94

| Item | Value |
|---|---|
| Type | Task |
| Result | done, the reviews passed on `e056632` |
| Fix rounds | 1 |
| Commits | [`eb338e4...e056632`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/eb338e494cb89f720ef92d36d45998b82635ece7...e056632fe86323a8dcbae3fd7ecdfb94b4cd93ca) |
| Lane | normal |
| Developer | Claude Opus 5.6 medium |
| Review | GPT-6.3-Astra medium |
| Filter | Claude Sonnet 5.6 low |

## What changed

<!-- what-changed:start -->
Added `tools/tauri-player/src/loadStory.ts`: it loads the manifest, then through `blobs` the story, the
English texts and every timeline, and returns one value for the player, with the address of each video.
It takes the fetch function as an argument, so the tests use a fake one. `App.tsx` shows a loading text, the
story, or one message that names the piece and what happened; a superseded load is aborted and ignored. A
review fix made an absent scene `id` or `timeline`, or an absent `video`, name the file that lacks it.
Limits: only absent fields that the loader reads are reported, not wrong values; `App.tsx` has no test.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review | Filter |
|---|---|---|---|
| 1 | [`9e65210`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/9e65210a30a937367e7e5e54f027fa1a36d4c417) | FAIL | FAIL |
| 2 | [`e056632`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/e056632fe86323a8dcbae3fd7ecdfb94b4cd93ca) | PASS | PASS |

## Review reports

### Round 1 · Review: DEV-94 — FAIL

The generated sample loaded through fake fetch. The loader can still report success with missing display data or lose the piece name when a required reference is absent.

Commits: eb338e4..9e65210 · Checks: player npm ci, typecheck, 12 unit tests and Vite build passed. Root typecheck, 13 Jest tests and both Expo builds passed. The GUI remained closed.

#### Findings
- [blocker] tools/tauri-player/src/loadStory.ts:94–107 — With fake fetch, deleting the first scene id returned a loaded story with an undefined id. A null title.en also succeeded, leaving the heading blank, and an object title reaches React as an invalid child. Returning JSON null for story.json gave a raw property error without a piece name, and null for the text track succeeded. Check the objects and arrays used here before accessing them and require usable string values for title.en, entry and each scene id. Report the piece and missing field. Cover these cases with fake fetch.
- [blocker] tools/tauri-player/src/loadStory.ts:80–83,103 — Removing a scene's timeline or a visual's video produced “Cannot load undefined” in both cases. The page cannot tell which file is broken. Check each reference before looking it up in blobs, naming the entry file and timeline field or the specific timeline and video field. Guard the visual list before mapping it and add fake-fetch cases for the missing names.

These checks concern the data the loader reads directly. No full schema validation is needed. Temporary mutations confirmed the existing status and missing-blob tests catch regressions. Both StrictMode callbacks ignore superseded results. No private document link or server details appeared in the diff or commit message. Lock files are tracked, outputs ignored and the working tree clean.

### Round 1 · Filter: DEV-94 — FAIL

Kept 2 blockers (each narrowed to absent fields), dropped the wrong-type and null cases.

Commits: eb338e4..9e65210  ·  Review: FAIL

#### Findings
- [blocker] tools/tauri-player/src/loadStory.ts:101-108 — A scene without `id` loads as a success: the page shows "First scene: " with nothing after it, and the timeline is stored under the key "undefined". The loader reads this field, so its absence has to fail readably. Require `id` for each scene, name the entry file and the field, and add a fake-fetch case.
- [blocker] tools/tauri-player/src/loadStory.ts:80-83,103 — A scene without `timeline`, or a visual without `video`, gives "Cannot load undefined: manifest.json does not list it in blobs", which does not say which file is broken. Require each reference before looking it up, name the file that lacks it (the entry file for `timeline`, the timeline file for `video`) and the field, and add fake-fetch cases.

#### Dropped
- [dropped] tools/tauri-player/src/loadStory.ts:94-107 — null or object `title.en`, a story.json or text track that is JSON `null` — the field or file is present with a wrong value; make-sample never writes these, and full validation of the files is outside this task.
- [dropped] tools/tauri-player/src/loadStory.ts:80-83 — guard the visual list beyond its absence — a missing list already fails with the file and field named (test "a field that is needed but absent is named"); a list of a wrong type is validation the task leaves out.

### Round 2 · Review: DEV-94 — PASS

The loader returned the expected title, scenes, timelines, text and video addresses from the sample generator through fake fetch. The page handles loading, success and failure, and ignores both outcomes from superseded loads.

Commits: eb338e4..e056632 · Checks: player npm ci, typecheck, 12 tests including all six scene-selection tests, and Vite build passed. Root typecheck, 13 Jest tests and both Expo builds passed.

#### Findings
Both retained round 1 findings are fixed. Removing the first scene id or timeline now identifies story.json and the missing field. Removing the video name identifies its timeline and visual position. The revised test also failed against the previous loader in a temporary copy. No remaining findings within the stated scope.

No private document link or server details appeared in the diff or commit messages. Lock files remain tracked, outputs ignored and the working tree clean. The macOS web view remains untested as planned.

### Round 2 · Filter: DEV-94 — PASS

The round 2 review has no blockers and no nits; kept 0, dropped 0. Both blockers kept in round 1 are fixed.

Commits: eb338e4..e056632  ·  Review: PASS

#### Findings
None. The fix requires each scene's id and timeline and each visual's video, names the file and the field, and has fake-fetch cases. The review shows the project checks passing on this commit. No breach of the owner notes: English only, no private document link, no server details and no build output.

#### Dropped
None.
