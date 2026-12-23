<!-- devloop-doc story=DEV-109 pr=33 tasks=2 -->
# DEV-109 · Refactoring survey 2/4: split Player.tsx into components and hooks

| Item | Value |
|---|---|
| Jira | DEV-109 |
| Pull request | [#33](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/33) |
| Branch | `story/DEV-109-split-player-tsx` |
| Base commit | [`b2902a1`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/b2902a1c18cb2f16a706e802c466c9a5dae2d135) |
| Started | 2026-12-23 01:58:43 UTC |
| Work items | 2 |
| Team | conductor: Claude Fable 5.2 · developer: Claude Opus 5.6 medium · developer_hard: Claude Opus 5.6 xhigh · reviewer: GPT-6.3-Astra medium · reviewer_hard: GPT-6.3-Astra high · filter: Claude Sonnet 5.6 low · filter_hard: Claude Opus 5.6 medium |

## Why

Tools/tauri-player/src/Player.tsx (202 lines) holds three hooks and three components, and writes status values such as 'playing' as text. Code moves only; the behaviour stays the same.

## Acceptance criteria

- Target structure in tools/tauri-player/src/player/: Player.tsx (Player, clipAddressOf, TheEnd), SceneView.tsx (SceneView with the texts and helpers only it uses), usePlayback.ts (the hook, the Playback type, the status values as a constant object, not an enum), useClipTime.ts (the hook), useScenes.ts (the hook and the Visit type)
- Each constant is in the file that uses it; a helper of at most 5 lines with one user stays with its user; the comments that explain why stay with the code they explain
- No change to behaviour, texts on the page, the order of effects or their dependency lists; loadStory.ts, nextSceneId.ts, shownAt.ts and their tests change by an import at most; no new dependency or test library
- Typecheck, unit tests and the page build pass; CI test passes
- A comparison shows that the moved code is the same apart from imports, exports and the status constants

## Work items

| Key | Type | Summary | Done by | Last commit | Fix rounds | Review | Filter |
|---|---|---|---|---|---|---|---|
| [DEV-113](DEV-113.md) | Task | Move Player.tsx into src/player/: Player, SceneView and the three hooks, each in its own file | AI, hard lane | [`3e73685`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/3e73685cef3733d1066f128ed15b6c0ea2d6e537) | 0 | PASS | PASS |
| [DEV-114](DEV-114.md) | Task | After the merge: play the sample once in the player (both choices, Pause and Play, Restart) | person, after merge | — | — | — | — |

## Found in review

The reviews found nothing to report.

## Pull request

The build and test, the acceptance review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
