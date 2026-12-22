<!-- devloop-doc story=DEV-77 task=DEV-82 -->
# DEV-82 · make-sample: three ffmpeg clips and the sample story, written to sample.youstory by one command

Story: [DEV-77](README.md) · Jira: DEV-82

| Item | Value |
|---|---|
| Type | Task |
| Result | done, the reviews passed on `76b0e50` |
| Fix rounds | 0 |
| Commits | [`35fa602...76b0e50`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/35fa6022b02f70457441a8f9c385bf704adb07f1...76b0e50e9b98d45194fc89a3c41186566f19c74d) |
| Lane | normal |
| Developer | Claude Opus 5.5 medium |
| Review | GPT-6.3-Astra medium |
| Filter | Claude Sonnet 5.5 low |

## What changed

<!-- what-changed:start -->
`make-sample.mjs` gained `buildSamplePieces(clips)` (story.json: s001 offers s002 or s003, default
s002, both endings; one timeline per scene with one line and, in s001, a choice at 3.0 s with a 2.0 s
limit; the flat Korean text track; three `media/video/<scene>.mp4`), one ffmpeg call per clip
(lavfi colour and tone, H.264 + AAC, 30 fps, 1 s keyframes, faststart) and a command-line part under
`import.meta.main`, so importing still runs nothing. It writes to `tools/tauri-player/sample/`, which
`.gitignore` now ignores. A missing or failing ffmpeg prints one line and exits 1. The README gained
a section on running it. Tests use fake clip bytes; CI has no ffmpeg.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review | Filter |
|---|---|---|---|
| 1 | [`76b0e50`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/76b0e50e9b98d45194fc89a3c41186566f19c74d) | PASS | PASS |

## Review reports

### Round 1 · Review: DEV-82 — PASS

The README command generated the expected file. All three clips extracted by index offsets into a temporary directory outside the repository matched the originals. ffprobe confirmed H.264 and AAC, five seconds per stream, 150 frames at 30 fps and keyframes at seconds 0 through 4. Each moov preceded mdat. Decoded clips showed three different solid colours with tones near 440, 554 and 659 Hz.

Commits: 35fa602..76b0e50 · Checks: 9 Node tests passed with ffmpeg absent from PATH using the CI test command. All 13 root tests, typecheck, both Expo builds and git diff --check passed.

#### Findings
None. The generated story, timelines, choice, endings, Korean text and manifest hashes matched the requirements. In-memory changes to the default destination and choice limit failed the relevant tests. Git ignored all four generated files and status stayed clean. No disclosure, generated output, dependency changes or unrelated additions appeared in the diff or commit message.

### Round 1 · Filter: DEV-82 — PASS

kept 0, dropped 0 (review has no findings)

Commits: 35fa602..76b0e50  ·  Review: PASS

#### Findings
None.
