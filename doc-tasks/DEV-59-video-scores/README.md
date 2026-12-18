<!-- devloop-doc story=DEV-59 pr=19 tasks=3 -->
# DEV-59 · Score the video workflow in the same run: prompt rule, file check and a paid model judge

| Item | Value |
|---|---|
| Jira | DEV-59 |
| Pull request | [#19](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/19) |
| Branch | `story/DEV-59-video-scores` |
| Base commit | [`faf65c4`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/faf65c4c3a2be058cfe6347dda5245b836227aba) |
| Started | 2026-12-18 07:36:45 UTC |
| Sub-tasks | 3 |
| Team | Claude Fable 5.2 (conductor, final review) · Claude Opus 5.5 (developer) · Claude Sonnet 5.5 (review 1) · GPT-6.3-Astra (review 2, build and test) |

## Why

Every output should be scored right after it is generated, in the same run. gemini-video writes a prompt and renders a video today with no score on either.

## Acceptance criteria

- gemini-video runs in this order in one run: write the video prompt, score it, render the video, save it, check the file, judge the video, print the waiting-for-hand-score line
- The video prompt gets keeps_constraints with the 60-word rule; a false score is only recorded and the video is still made
- The saved file is measured with ffprobe (duration, resolution, a video stream) and compared with what was requested; ffprobe is checked before the first paid call
- One judge call (gemini-decision-2, Decisions API) with the video and the scene text writes one NUMERIC 1 to 5 score video_judge on the render-video generation, with the other four answers and the confidence in the comment; human_quality stays separate
- The judge call is in the trace with token usage and cost; the paid call is never retried
- Score configs and scene constraints are looked up before the first paid call; video_judge is in the score config file
- A failed check or judge keeps the video, never renders again and gives a non-zero exit at the end
- Tests use injected clients; no paid or model API calls; a mock run shows every step in order

## Sub-tasks

| Sub-task | Summary | Done by | Last commit | Fix rounds | Review 1 | Review 2 |
|---|---|---|---|---|---|---|
| [DEV-67](DEV-67.md) | gemini-video scores its video prompt in the run (60-word rule) and gains a mock mode | AI | [`566ddda`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/566ddda5b5c372a6d714e801e267a72943623b4d) | 0 | PASS | PASS |
| [DEV-68](DEV-68.md) | gemini-video checks the saved file with ffprobe and prints the waiting-for-hand-score line | AI | [`38578be`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/38578beb94529009afe5eee173de164857281c8d) | 1 | PASS | PASS |
| [DEV-69](DEV-69.md) | gemini-video judges the video with the model judge and writes the video_judge score | AI | [`9a9fd86`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/9a9fd869226939acec9edb4a8468eb62d437b130) | 1 | PASS | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-67](DEV-67.md) | Review 1 on `566ddda` | nit | tools/langfuse-test/src/lib/scores/lengthLimit.ts:19 — a number with a decimal point or a clock time counts as two words (`3.5` = 2, `10:30` = 2, `a.m.` = 2) and `street--night` as two, while a plain split on spaces counts one; a prompt of exactly 60 such tokens can read as 61 and fail. Let the w... | noted; did not block |
| [DEV-67](DEV-67.md) | Review 1 on `566ddda` | nit | tools/langfuse-test/src/lib/gemini/mockVideo.ts:16 — the mock returns `output: null` and `metadata: { mock: true }` that renderVideo overrides or ignores for output; harmless, but the mock prompt text (`Mock shot for a N-character prompt.`) always scores false (no colour, no action), so a mock ru... | noted; did not block |
| [DEV-67](DEV-67.md) | Review 2 on `566ddda` | nit | tools/langfuse-test/src/gemini-video.ts:68–69 — With settings of 720p and 8s the mock metadata reports those values for the fixed 360p, 5s file. Use the fixture dimensions and duration for mock metadata or distinguish requested settings from observed properties before adding the file check. Paid... | noted; did not block |
| [DEV-67](DEV-67.md) | Review 2 on `566ddda` | nit | tools/langfuse-test/README.md:199 and src/score-run.ts:1 — The later rule summary still describes a universal two-sentence limit and the script header says only draft-gemini is scored. State the two limits by generation name. The earlier README table description at lines 142–146 already gives the... | noted; did not block |
| [DEV-67](DEV-67.md) | Review 2 on `566ddda` | nit | tools/langfuse-test/README.md:59 — The claim that the video prompt is kept only as trace data predates this change. The local metadata.json also contains video_prompt. Mention both locations. | noted; did not block |
| [DEV-68](DEV-68.md) | Review 1 on `585ce77` | nit | tools/langfuse-test/src/gemini-video.ts:62 — `saveMetadata` runs between the save and the check; if that file write throws (disk full), the check and the waiting line are never printed although a video was saved (the exit code still becomes 1 through runScript). Put the check and the waiting line... | noted; did not block |
| [DEV-68](DEV-68.md) | Review 1 on `585ce77` | nit | tools/langfuse-test/src/lib/video/ffprobe.ts:25 — the path goes to ffprobe as the last argument without a guard; today it is always absolute, so it is safe, but a future relative path starting with `-` is read as an option (checked: `Missing argument for option`). Use `resolve(path)` before the c... | noted; did not block |
| [DEV-68](DEV-68.md) | Review 1 on `585ce77` | nit | tools/langfuse-test/src/lib/video/ffprobe.ts:13 — only `format.duration` is read; a file with the duration only on the stream fails as `no duration`. Add `stream=duration` to `-show_entries` and fall back to the video stream's value. | noted; did not block |
| [DEV-68](DEV-68.md) | Review 2 on `585ce77` | blocker | tools/langfuse-test/src/gemini-video.ts:65 — saveMetadata can throw after video.mp4 is already saved and the render generation has ended. The check and waiting line at lines 76–79 are then skipped. Catch and report the metadata failure locally, run the check and print the waiting line once, inclu... | fixed; both reviews passed on `38578be` |
| [DEV-68](DEV-68.md) | Review 2 on `585ce77` | nit | tools/langfuse-test/src/lib/video/ffprobe.ts:12 — Container duration works for the current samples but longer audio can hide missing video. Prefer a finite video stream duration when available, fall back to the container, and test unequal lengths. If container length is the intended contract, say... | fixed; both reviews passed on `38578be` |
| [DEV-68](DEV-68.md) | Review 2 on `585ce77` | nit | tools/langfuse-test/src/lib/video/checkVideoFile.ts:42 — probeError assumes the rejection is a non-null object with string fields. Injected null, undefined and a Buffer stderr escaped the catch as TypeErrors. The current execFile path uses Error objects and text. Guard the shape and give a safe f... | fixed; both reviews passed on `38578be` |
| [DEV-68](DEV-68.md) | Review 1 on `38578be` | nit | tools/langfuse-test/src/lib/video/ffprobe.ts:44 — `seconds` parses the value twice; `const parsed = Number.parseFloat(value ?? ""); return Number.isFinite(parsed) ? parsed : undefined;` is shorter. | noted; did not block |
| [DEV-68](DEV-68.md) | Review 1 on `38578be` | nit | tools/langfuse-test/src/lib/video/ffprobe.ts:25 — still open from round 1: a relative path starting with `-` would be read as an option; the path is absolute today. `resolve(path)` before the call removes it. | noted; did not block |
| [DEV-69](DEV-69.md) | Review 1 on `0fc576b` | nit | tools/langfuse-test/src/lib/judge/videoJudge.ts:92 — when the answer is blocked or out of range, the parse throws inside the step and the response's `usage` is dropped, so a billed call is recorded with no usage or cost (runStep keeps `error.usage`). Attach it: `throw Object.assign(error, { usage... | noted; did not block |
| [DEV-69](DEV-69.md) | Review 1 on `0fc576b` | nit | tools/langfuse-test/src/lib/judge/videoJudge.ts:91 — the MIME type is the literal `"video/mp4"`; the saved file's `mime` (`file.mime`) is known to the caller; pass it in with `videoPath`. | noted; did not block |
| [DEV-69](DEV-69.md) | Review 1 on `0fc576b` | nit | tools/langfuse-test/src/lib/judge/videoJudge.test.ts — no test for the inline size limit (no call, `judge failed`, false) and none for a `noul` of exactly 0.5 (yes); both are one-line cases with the injected `decide`; the limit needs a path over 20 MB or a lowered constant. | noted; did not block |
| [DEV-69](DEV-69.md) | Review 1 on `0fc576b` | nit | tools/langfuse-test/src/lib/gemini/geminiDecide.ts:8 — no `timeout_ms`: a hung judge call blocks the run before the waiting line and the exit code. The other Gemini calls have none either; `{ retries: ..., timeout_ms }` with a named constant would bound it. | noted; did not block |
| [DEV-69](DEV-69.md) | Review 2 on `0fc576b` | blocker | tools/langfuse-test/src/lib/judge/videoJudge.ts:68-73 — The parser sorts unchecked probabilities and converts only the winning key to a number. Through the actual SDK and entry point, probabilities [0, 0, 0, 0, 1.1] keyed by levels 0 through 4 wrote 5, all zeros wrote 1, and an empty key with pro... | fixed; both reviews passed on `9a9fd86` |
| [DEV-69](DEV-69.md) | Review 2 on `0fc576b` | blocker | tools/langfuse-test/src/lib/judge/videoJudge.ts:97-98 — A response with 2,500 reported input tokens and a missing answer left the judge generation at ERROR with neither usage nor cost. The same happened for an invalid level and a block reason with usage. This loses the required usage and cost rec... | fixed; both reviews passed on `9a9fd86` |
| [DEV-69](DEV-69.md) | Review 2 on `0fc576b` | nit | tools/langfuse-test/src/lib/gemini/geminiDecide.ts:8 — No SDK deadline bounds this call. A stalled transport holds up the waiting line and shutdown until the transport fails. Add a named timeout_ms alongside retries. This is a reliability improvement. The acceptance criteria give no particular de... | fixed; both reviews passed on `9a9fd86` |
| [DEV-69](DEV-69.md) | Review 1 on `9a9fd86` | nit | tools/langfuse-test/src/lib/judge/videoJudge.ts:92 — two equal top levels (for example 0.5 at level 1 and 0.5 at level 3) give the lower level (score 2) through `indexOf`, a pick the model did not make. Fail the judge on a tie: `values.filter((value) => value === best).length === 1`. | noted; did not block |
| [DEV-69](DEV-69.md) | Review 1 on `9a9fd86` | nit | tools/langfuse-test/src/lib/judge/videoJudge.ts:92 — the probabilities are not checked to add up to about 1: five values of 0.9 give score 1, and five of 0.04 give score 1. Compare the sum with 1 under a named tolerance, as it is the same kind of invalid answer. | noted; did not block |
| [DEV-69](DEV-69.md) | Review 2 on `9a9fd86` | nit | tools/langfuse-test/src/lib/judge/videoJudge.ts:75-79 — If adding further validation, use a named rounding tolerance for the probability total and test a grossly invalid sum. Keep the lower-index tie break and document it in the existing comment. | noted; did not block |
| [DEV-69](DEV-69.md) | Review 2 on `9a9fd86` | nit | tools/langfuse-test/src/lib/judge/videoJudge.ts:76 — Omitting the entire probability map correctly fails and preserves usage, but prints a JavaScript property access error. An early nullish check returning undefined would reuse the existing overall_quality error. | noted; did not block |

## Pull request

The Codex build and test, the final review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
