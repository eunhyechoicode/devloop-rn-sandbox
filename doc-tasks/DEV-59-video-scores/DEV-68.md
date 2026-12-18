<!-- devloop-doc story=DEV-59 task=DEV-68 -->
# DEV-68 · gemini-video checks the saved file with ffprobe and prints the waiting-for-hand-score line

Story: [DEV-59](README.md) · Jira: DEV-68

| Item | Value |
|---|---|
| Result | done, both reviews passed on `38578be` |
| Fix rounds | 1 |
| Commits | [`566ddda...38578be`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/566ddda5b5c372a6d714e801e267a72943623b4d...38578beb94529009afe5eee173de164857281c8d) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
- ffprobe is a requirement of gemini-video, checked before any model call.
- After the save, ffprobe (no shell, JSON output, a timeout) measures the video stream, width, height and duration, and these are compared with the request (`360p` = shorter side 360; duration within 0.5 s). The result is one printed line and a `check-video-file` span. A failed check is a result, not a throw, and makes the exit non-zero at the end. In mock mode the requested values are the fixture's.
- `render-video` goes through `runStep`, and the run ends with one line that the video waits for the `human_quality` hand score.
- Fix round: a failed metadata write no longer skips the check and the waiting line (it is printed and counted). The duration is read from the video stream before the container.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`585ce77`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/585ce776eda9db2bc872999f3010966c28f83db5) | PASS | FAIL |
| 2 | [`38578be`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/38578beb94529009afe5eee173de164857281c8d) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-68 — PASS

The saved video is checked with ffprobe by a function that cannot throw, the check is its own span after render-video, the waiting line and the exit code come at the end, and the paid path keeps one text call and one render; nits only.

Commits: 566ddda..585ce77 (1)  ·  Checks: tools/langfuse-test lint PASS, typecheck PASS, test PASS (104/104); GET, dry runs and the check function on local files only: no --run, no --mock run, no write, no model call

#### Paid path, line by line
- Before any model call: `requireFfprobe()` runs right after the argument parse and before `sceneScoring` and `paidModels()`, in paid and mock mode; the error names ffprobe and "install ffmpeg ... put it on the PATH" (tested with an injected runner).
- One text call (`runStep write-video-prompt`) and one video call (inside `renderVideo`, called once). `render-video` is now `runStep` with the same name, input, metadata and the same callback (saveVideo and the same output), so the recorded values and the failure are the same as with `generation()` (which is `stepValue(await runStep(...))`); `stepValue(rendered)` throws the render's own error with its step name, no file then, nothing to check.
- After the save: `saveMetadata` with the same keys and values (resolution and duration now come from `run.requested`, which equals the settings on the paid path), then `checkVideoFile` (never throws), `recordFileCheck`, the check line, the waiting line, then `process.exitCode = 1` if the score step or the check failed. The return value (`path, bytes, sha256`) is unchanged. Nothing re-renders.
- Order in the output: video prompt, prompt score line, saved, file check, waiting. The waiting line holds `human_quality`, the render-video observation ID and the trace ID, once per run.

#### The check, probed with the real ffprobe on local files (no network)
- The fixture: pass, 640x360, 5s. Portrait 360x640 pass; 480x360 pass (shorter side 360); 362x640 fail `362x640 is not 360p`; audio only: `no video stream`; a text file, an empty file and a missing file: a failed check with ffprobe's last stderr line, not a throw. Requested `720P`, `5 s`: `not understood` for each; `5.0s` accepted.
- Tolerance: `> 0.5` fails, so exactly 0.5 passes (tested at 5.5 and 4.5; 0.5 is exact in floating point).
- Timeout: `execFile(..., { timeout: 10_000 })` named constant; I confirmed in a scratch run that execFile kills the child with SIGTERM and sets `killed` (reported as `timed out`). Huge output (default 1 MB buffer), spawn errors and bad JSON all go to the catch. `compareVideo` and `fileCheckLine` are pure and inside the try or after it; `checkVideoFile`'s catch cannot throw for any Error.
- No shell: `execFile` with an argument array. The path is always absolute here (`outputs/<run_id>/video.mp4` joined from the module's own location), so it cannot read as an option; I confirmed that a relative path named `-v.mp4` would be read as an option, see the nit.

#### Trace and mock (GET on the newest gemini-video-mock trace)
Observations in time order: root span, write-video-prompt, render-video, `check-video-file` (a SPAN, level DEFAULT), input `{resolution, duration}`, output the full check. Only the `keeps_constraints` score exists in the trace: no new score name. Mock prints one line that the settings are not used and checks against 360p, 5s (`MOCK_VIDEO_REQUEST`).

#### README and leftovers
README: ffprobe requirement and install hint, what is measured and the 360p = shorter side rule, 0.5 s tolerance, the line, the span, failed-check behaviour, mock values, the waiting line; the two length limits by generation name; the prompt in the trace and in `metadata.json`. The score-run header no longer says only draft-gemini. All true to the code. No judge or placeholder is in the diff. No local paths or IDs.

#### Budget
233 changed (209 added, 24 removed) against about 220. Justified; no cut needed.

#### Findings
- [nit] tools/langfuse-test/src/gemini-video.ts:62 — `saveMetadata` runs between the save and the check; if that file write throws (disk full), the check and the waiting line are never printed although a video was saved (the exit code still becomes 1 through runScript). Put the check and the waiting line in a `finally` after the save, or call `saveMetadata` after the waiting line.
- [nit] tools/langfuse-test/src/lib/video/ffprobe.ts:25 — the path goes to ffprobe as the last argument without a guard; today it is always absolute, so it is safe, but a future relative path starting with `-` is read as an option (checked: `Missing argument for option`). Use `resolve(path)` before the call, or `file:` + path.
- [nit] tools/langfuse-test/src/lib/video/ffprobe.ts:13 — only `format.duration` is read; a file with the duration only on the stream fails as `no duration`. Add `stream=duration` to `-show_entries` and fall back to the video stream's value.

### Round 1 · Review 2: DEV-68 — FAIL

One blocker against acceptance 6. A saved video can lose both its file check and its waiting line if the separate metadata write fails.

#### Findings

- [blocker] tools/langfuse-test/src/gemini-video.ts:65 — saveMetadata can throw after video.mp4 is already saved and the render generation has ended. The check and waiting line at lines 76–79 are then skipped. Catch and report the metadata failure locally, run the check and print the waiting line once, include the metadata failure in the final exit decision, and keep the saved file details in the root output. Add a test with a failing metadata writer after a successful save. Do not render again.
- [nit] tools/langfuse-test/src/lib/video/ffprobe.ts:12 — Container duration works for the current samples but longer audio can hide missing video. Prefer a finite video stream duration when available, fall back to the container, and test unequal lengths. If container length is the intended contract, say that explicitly in the README.
- [nit] tools/langfuse-test/src/lib/video/checkVideoFile.ts:42 — probeError assumes the rejection is a non-null object with string fields. Injected null, undefined and a Buffer stderr escaped the catch as TypeErrors. The current execFile path uses Error objects and text. Guard the shape and give a safe fallback for other rejected values.

#### Reproduction

- Ran the actual gemini-video entry with network blocked, fake text and video transports, fake Langfuse API, installed tracing SDK, in-memory export, local ffprobe and real output writers in a scratch tree. The fake render returned the known-good MP4.
- Injected ENOSPC only on the metadata write. Separately, placed a directory at the metadata filename just before the real write, causing EISDIR. Both cases made one fake text request and one fake render. The saved MP4 remained byte-identical and the render observation retained its output. The root output collapsed to failed status without the file fields. There were zero check spans, zero check lines and zero waiting lines. Both exited 1. Space or quota exhaustion between the two writes is enough to reach this path. The file remains recoverable, but the required hand-scoring information is lost.

#### Other entry checks

- Success exited 0. Output order was trace ID, write-video-prompt completion, prompt score, literal prompt, render completion, saved path, check, waiting line. The waiting line identified human_quality, the actual render observation and its trace exactly once. The check was a child span of the same root after the render, with requested input and measured output.
- A four-second file, audio-only MP4, corrupt data and a timed-out process each gave a failed check, retained both files and printed the waiting line once. One text request and one render each. Exit 1 was set after the waiting line. The timeout used a local executable that passed the version check and slept beyond the real ten-second deadline.
- Tested a thrown score request and a rejected response, each combined with a duration mismatch. Both failures were reported with the score retry, one render, two files, one waiting line and exit 1. A failed render with no saved file correctly produced no waiting line.
- With ffprobe absent from PATH, paid and mock branches both stopped with the install hint before API calls, model requests or tracing. With 720p and 8s overrides, the offline mock used 360p and 5s in the metadata and check, printed the override notice once and passed without a model request.
- Offline score-run trace replays of successful and failed checks ignored check-video-file, skipped render-video and reproduced the single prompt score request in full. The real comparison session dry run under a local GET-only guard matched all 12 previous rows, including full comments, with 8 passes and 4 failures. No real model calls or Langfuse writes.

#### Comparison with the previous head

- Compared the actual saved metadata and exported spans with 566ddda5b5c372a6d714e801e267a72943623b4d. All 11 saved metadata fields, root input and output, render input, media and file output, model, prompt source, resolution, duration, status, usage and cost agreed after normalizing run and trace IDs, scratch paths, creation time and elapsed seconds. Verified those variable fields against the run or their expected types. Default video cost was absent on both. A priced fixture model produced identical input, output and total costs on both.
- The output path is absolute from the module location, generated run ID and fixed filename. A leading option is unreachable through this script. The child runs with an argument array and no shell.
- Local read-only ffprobe measurements of two existing non-fixture videos showed 5.000000 seconds of video and 5.034667 seconds of audio and container duration in both. The difference fits the 0.5-second tolerance. A local control with 4 seconds of video and 5 seconds of audio passed as 5 seconds. This is a limitation of measuring the whole file rather than a regression on the available model outputs.

#### Project checks

Reviewed 566ddda5..585ce776 and review 1. Clean tree and git diff --check passed. Root tests passed 2/2 with a Watchman recrawl warning. Root typecheck and Android and iOS exports passed. Tool lint, typecheck and tests passed 104/104.

### Round 2 · Review 1: DEV-68 — PASS (round 2)

The review-2 blocker is fixed in the entry script: after a failed metadata write the check, its span, the check line, one waiting line and the root output all still happen and the run exits non-zero; the stream-duration rule holds on real files; round-1 results still hold; one small nit.

Commits: 566ddda..38578be (585ce77, 38578be)  ·  Checks: tools/langfuse-test lint PASS, typecheck PASS, test PASS (105/105); local ffprobe on scratch files only, no Langfuse write, no --run, no --mock run, no model call

#### Blocker (review 2): fixed, read in videoRun
Order after `saved ...`: `trySave("metadata.json", () => saveMetadata(runId, {...}))` returns false and prints `metadata.json not saved: <message>` on a throw; then `checkVideoFile` (never throws), `recordFileCheck`, the check line, the one waiting line, `if (scoreFailed || !metadataSaved || !check.passed) process.exitCode = 1`, then `return { path, bytes, sha256 }`, so the root output keeps its file fields. There is no other statement between the save and the return that can throw. The entry script is not importable, so this is by reading; trySave has a unit test with an injected ENOSPC error.
- trySave catches only what runs inside its closure (the `saveMetadata` call, including `outputDir`'s mkdir). The prompt, score, render, and check are outside it, so no paid-step error is hidden. A non-Error throw is turned to text.
- Successful run: same metadata keys and values and the same return; only the exit condition gained `!metadataSaved`.

#### Stream duration, real ffprobe on local files
- The fixture and a plain H.264 mp4: pass, 5s.
- 4 s video with 5 s audio: ffprobe shows video 4.0, audio 5.0, format 5.0; the check measures 4s and fails `4s is not 5s (±0.5s)`, which the old container-only read would have passed.
- mkv whose video stream says `N/A`: falls back to the container's 5 s, pass.
- A text file: a failed result, not a throw. Unit tests cover the 4 s/5 s audio case and the `N/A` fallback. README clause matches.

#### Round 1 still holds
The diff against 585ce77 touches only gemini-video.ts (the metadata line and the exit condition), trySave (new), ffprobe.ts (duration) and the README; ffprobe requirement before any model call, one text call and one render, render-video's recorded values, the 360p/tolerance rules, the span and the waiting line are unchanged. Budget: 41 added, 10 removed in the fix; task total about 270 against 220, the extra is the fix.

#### Findings
- [nit] tools/langfuse-test/src/lib/video/ffprobe.ts:44 — `seconds` parses the value twice; `const parsed = Number.parseFloat(value ?? ""); return Number.isFinite(parsed) ? parsed : undefined;` is shorter.
- [nit] tools/langfuse-test/src/lib/video/ffprobe.ts:25 — still open from round 1: a relative path starting with `-` would be read as an option; the path is absolute today. `resolve(path)` before the call removes it.

### Round 2 · Review 2: DEV-68 — PASS (round 2)

The blocker is fixed. A failed metadata write preserves the saved video, file check, waiting line and root file fields. The duration check now detects a short video even when the audio lasts longer.

#### Independent reproduction

- Ran the real gemini-video entry from a scratch copy of the requested commit with fake model and Langfuse transports, sockets and fetch blocked, installed tracing SDK, in-memory exporter, local ffprobe and real output writers. No live Langfuse access or model calls.
- Injected ENOSPC at the metadata write. In a separate run created a directory at the metadata filename, causing a real EISDIR. In each case one fake prompt request and one render produced a byte-identical MP4. The script reported the metadata error once. The check passed, its child span held the measured and requested values, and one final waiting line named human_quality and the correct render observation and trace IDs. The root output path, byte count and SHA-256 matched the saved file. The exit code was still clear when the waiting line printed. The script flushed, shut down and exited 1.
- Combined ENOSPC with a duration mismatch. Both failures were visible, the check span was a warning, the file path survived, the waiting line printed once and the process exited 1. Offline trace retries verified one identical prompt score, skipped the render and ignored the check span.
- The successful path exited 0. Compared this head with 585ce776 and 566ddda5 after normalizing generated identifiers, creation time, scratch paths and elapsed time. All 11 metadata file fields including nested values, root input and output, render input and output, metadata, usage and cost agreed. Default video cost remained absent. An additional priced-model fixture produced identical cost fields.
- Rechecked audio-only and corrupt files, failed prompt score writes plus duration mismatch, mock overrides, a failed render and missing ffprobe in both modes. All behaved as expected.

#### Duration

- A 640x360 file with four seconds of video and five of audio and container duration now measured four seconds and failed the five-second request. A file with unavailable stream duration used its five-second container and passed.
- Read-only checks of both existing model MP4s passed. Each measured 640x360 and 5.000000 seconds of video, with 5.034667 seconds of audio and container duration.

#### Project checks

Reviewed 566ddda5..38578beb, the fix since 585ce776 and the second first-review report. Clean tree and git diff --check passed. Root tests passed 2/2 with a Watchman recrawl warning. Root typecheck and both mobile exports passed. Tool lint, typecheck and tests passed 105/105.

#### Findings

No new findings. The earlier defensive nit on unusual injected rejection values remains outside the normal execFile path. The output path is absolute. Parsing a valid duration twice has no effect on the result.
