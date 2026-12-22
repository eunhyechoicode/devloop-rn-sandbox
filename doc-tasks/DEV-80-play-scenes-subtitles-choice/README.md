<!-- devloop-doc story=DEV-80 pr=27 tasks=4 -->
# DEV-80 · Tauri player test 4/4: play the scenes with subtitles and a choice

| Item | Value |
|---|---|
| Jira | DEV-80 |
| Pull request | [#27](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/27) |
| Branch | `story/DEV-80-play-scenes-subtitles-choice` |
| Base commit | [`6e8dfab`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/6e8dfab6c8059884c71815a77c82d57d95167161) |
| Started | 2026-12-22 15:08:48 UTC |
| Work items | 4 |
| Team | conductor: Claude Fable 5.2 · developer: Claude Opus 5.6 medium · developer_hard: Claude Opus 5.6 xhigh · reviewer: GPT-6.3-Astra medium · reviewer_hard: GPT-6.3-Astra high · filter: Claude Sonnet 5.6 low · filter_hard: Claude Opus 5.6 medium |

## Why

Part 4 of 4. The page loads the manifest, story and English text from the app-internal address of part 3 and plays the scenes with subtitles and a choice. Needs part 3. A person checks on a Mac screen after the merge that the window opens, the first clip plays with sound, and each choice leads to a different clip.

## Acceptance criteria

- Unit tests cover: first choice, second choice, no choice (default), last scene.
- CI test passes.
- The pull request lists the manual check (npm run tauri dev opens the window and the first clip plays with sound; each choice leads to a different clip) as not done by the agents.

## Work items

| Key | Type | Summary | Done by | Last commit | Fix rounds | Review | Filter |
|---|---|---|---|---|---|---|---|
| [DEV-93](DEV-93.md) | Task | The rule that picks the next scene, as a pure function with unit tests in CI | AI, normal lane | [`eb338e4`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/eb338e494cb89f720ef92d36d45998b82635ece7) | 0 | PASS | PASS |
| [DEV-94](DEV-94.md) | Task | App.tsx loads the manifest, story and English text from the app-internal address and shows the title or a readable error | AI, normal lane | [`e056632`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/e056632fe86323a8dcbae3fd7ecdfb94b4cd93ca) | 1 | PASS | PASS |
| [DEV-95](DEV-95.md) | Task | Player.tsx plays the scenes with subtitles and a choice; README | AI, hard lane | [`c894381`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/c894381e8d08348b1ae1830bfbd84ecc78f01819) | 0 | PASS | PASS |
| [DEV-96](DEV-96.md) | Task | Manual check on a Mac screen: the window opens, the first clip plays with sound, each choice leads to a different clip | person, after merge | — | — | — | — |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-94](DEV-94.md) | Filter on `9e65210` | blocker | tools/tauri-player/src/loadStory.ts:101-108 — A scene without `id` loads as a success: the page shows "First scene: " with nothing after it, and the timeline is stored under the key "undefined". The loader reads this field, so its absence has to fail readably. Require `id` for each scene, name th... | fixed; the reviews passed on `e056632` |
| [DEV-94](DEV-94.md) | Filter on `9e65210` | blocker | tools/tauri-player/src/loadStory.ts:80-83,103 — A scene without `timeline`, or a visual without `video`, gives "Cannot load undefined: manifest.json does not list it in blobs", which does not say which file is broken. Require each reference before looking it up, name the file that lacks it (the e... | fixed; the reviews passed on `e056632` |
| [DEV-95](DEV-95.md) | Review on `c894381` | nit | tools/tauri-player/src-tauri/Cargo.toml:4 — The package description still says the page does not play the file. When Rust metadata is next in scope, describe playback with subtitles and choices. DEV-95 explicitly excludes Rust changes. | noted; did not block |

## Pull request

The build and test, the acceptance review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
