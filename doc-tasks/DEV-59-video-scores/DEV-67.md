<!-- devloop-doc story=DEV-59 task=DEV-67 -->
# DEV-67 · gemini-video scores its video prompt in the run (60-word rule) and gains a mock mode

Story: [DEV-59](README.md) · Jira: DEV-67

| Item | Value |
|---|---|
| Result | done, both reviews passed on `566ddda` |
| Fix rounds | 0 |
| Commits | [`faf65c4...566ddda`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/faf65c4c3a2be058cfe6347dda5245b836227aba...566ddda5b5c372a6d714e801e267a72943623b4d) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
- Length rule as data: the rule table entry gives the score and a length limit. `draft-gemini` keeps two sentences (unchanged verdicts and comments), and `write-video-prompt` gets 60 words or fewer; the comment gives the measured word count.
- gemini-video looks up the score config and scene constraints before any model call, and scores the video prompt right after it is written, before the render. A `false` score still renders, and a failed prompt call is scored `false` and stops the run.
- `--mock` for gemini-video and gemini-text through one shared parser. It uses fixed prompt text and a committed 640x360 5-second video file, needs the dataset suffix, and gets its own mock session and tag.
- `score-run --trace` rescores the video prompt with the same rule, score ID and timestamp.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`566ddda`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/566ddda5b5c372a6d714e801e267a72943623b4d) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-67 — PASS

The video prompt is scored in the run with the 60-word rule, draft-gemini results are unchanged, the paid gemini-video path keeps one call per step and renders once, and the committed fixture is a clean small MP4; nits only.

Commits: faf65c4..566ddda (1)  ·  Checks: tools/langfuse-test lint PASS, typecheck PASS, test PASS (100/100); GET and dry runs only: no --run, no --mock run, no write, no model call

#### Paid path of gemini-video, line by line
- Same generations: `write-video-prompt` is now `runStep` (same name, model, input, prompt, `label` metadata as the old `generation()` call); `render-video` still uses `generation()` with the same attrs and metadata. One `models.text` call and one `models.video` call; the video call sits only inside `renderVideo`, which is called once.
- Order: runStep, then `scoreTraceOutcome` (scoreStep never throws), then `stepValue(outcome)`, print, render, print saved, `saveMetadata`, return. A false score changes nothing. A failed score step only sets `process.exitCode = 1` and prints its error and retry line; nothing is repeated, since no model call is in the score step. The code is set before the render, and runScript only overwrites it with 1 on a throw, so the run ends non-zero after the render and save.
- A failed prompt call: scored false first (no output), then `stepValue` throws the model's own error with the step name before anything is rendered; a failing score step on top cannot hide it.
- Same saved metadata keys and values (trace_id, scene, video_prompt, writer_prompt, text_model, video_model, resolution, duration, file) and the same trace output `{ path, bytes, sha256 }`. The Gemini clients are loaded by dynamic import before `trace()` (no effect on latency, no new call).
- Before the first paid call: `sceneScoring` looks up the suffix, the config and the scene constraints; a missing one throws before `paidModels()` and before `trace()`. The mock needs the suffix via `datasetSuffix(MockFlag.Mock)`.

#### Score and rule
- Rule table: `write-video-prompt` → `{ score, length: VIDEO_PROMPT_LIMIT }` (60 words), `draft-gemini` → two sentences; `keepsConstraints(output, constraints, limit = SHOT_TEXT_LIMIT)`. The comment reads `N word(s), within|over the limit of 60`.
- Boundary: 60 words pass and 61 fail (tested, and probed by me). Probed on text: hyphenated `rain-soaked` = 1, apostrophes (straight and curly) stay inside a word, line breaks and `...` or `—` count nothing, accents and non-Latin letters count.
- score-run --trace, dry runs on the three existing video traces: pass (50 words), fail (52 words, action word missing), pass (44 words), `render-video` skipped on each, as the developer reports. The mock trace (GET): one `keeps_constraints` score, ID `<observation>-keeps_constraints`, timestamp = the generation's startTime, config linked, observation is write-video-prompt; its dry run gives the same fail verdict (the fixed mock text has no colour or action word).
- draft-gemini: dry run on the newest mock compare session reads 12 to score, 0 skipped, and every comment still says `2 sentence(s), within the limit of 2`.

#### Mock, parser, fixture
- `parseMockArgs(script, argv)`: no argument paid, exactly `--mock` mock, anything else refused with `Usage: <script> [--mock]` before any call (tested for both scripts' shape); gemini-text now uses it with the same behaviour (its old test cases moved and kept). `runTraceOptions` gives the `<script>-mock` tag and its own session; the paid run keeps its old tags and default session.
- `mockVideo` reads `fixtures/mock-video.mp4` (only imported by mockVideo; the paid path never reads it). It is a real MP4 (`ftyp isom`, avc1 H.264, 1796 bytes); its only embedded text is the `Lavf` and x264 encoder strings, with no path, name or date. No ffmpeg needed.
- README covers the in-run prompt score, the 60-word rule, that false still renders, the retry, both mock commands and the suffixed sync-datasets command.

#### Budget
273 added, 145 removed (418) against about 250. The shared parser and `sceneScoring` (about 60 lines moved out of gemini-text) were needed for "shared, not copied"; the gemini-video restructure is the feature. What could have been cut: the one-line `lengthLimit` additions in six older test files could have used a default in a test helper; `LENGTH_RULE` could be dropped by naming the rule from the limit. Small. Judged justified.

#### Findings
- [nit] tools/langfuse-test/src/lib/scores/lengthLimit.ts:19 — a number with a decimal point or a clock time counts as two words (`3.5` = 2, `10:30` = 2, `a.m.` = 2) and `street--night` as two, while a plain split on spaces counts one; a prompt of exactly 60 such tokens can read as 61 and fail. Let the word pattern also join digits with `.` or `:` ("[\p{L}\p{N}]+(?:['’.:-][\p{L}\p{N}]+)*"), or document that the count is by letters and digits.
- [nit] tools/langfuse-test/src/lib/gemini/mockVideo.ts:16 — the mock returns `output: null` and `metadata: { mock: true }` that renderVideo overrides or ignores for output; harmless, but the mock prompt text (`Mock shot for a N-character prompt.`) always scores false (no colour, no action), so a mock run never shows a pass; a mock text that holds the colour and action of sh012 would make both verdicts testable.

### Round 1 · Review 2: DEV-67 — PASS

The video prompt is scored before rendering. Score failures preserve the prompt, render and saved files. Offline trace retries matched the full score body. No blockers.

#### Checks

- Reviewed faf65c4c3a2be058cfe6347dda5245b836227aba..566ddda5b5c372a6d714e801e267a72943623b4d and the first review. Clean checkout and git diff --check passed. Root tests passed 2/2 with a Watchman recrawl warning. Typecheck and Android and iOS exports passed. Tool lint, typecheck and tests passed 100/100.
- Ran the actual entry modules in isolated processes using scratch copies of both revisions. Blocked sockets and fetch, injected fake Gemini and Langfuse transports and used the installed tracing SDK with an in-memory exporter. Used the real file writers. No model calls, live mock runs or Langfuse writes.
- The only live operation was the real comparison session dry run with a local GET-only guard. Exit 0. The 12 item, observation, verdict and full comment rows matched the previous table exactly, with 8 passes and 4 failures.

#### Video and retry

- Paid branch with fakes made one text request and one video request. The prompt observation ended before the score attempt, which preceded the video request. A short three-sentence prompt passed, a 61-word prompt failed, and both rendered and saved. A false verdict alone exited 0.
- For thrown and rejected score writes, the original text reached the renderer and metadata file unchanged. The script printed the retry, saved video.mp4 and metadata.json, completed the trace and shutdown, and exited 1. No repeated calls. With a thrown model error or empty response, one false score was attempted, no render or save occurred, and exit was 1. Even with a simultaneous score failure the original model error object was reported.
- Missing config, missing or malformed scene, invalid or repeated arguments and a mock without a suffix all stopped before either model request. The suffixed mock made zero model requests, used its own session and tag and saved the fixture byte for byte.
- Replayed the printed retry arguments with and without the suffix using the captured spans as offline observations. The actual score-run entry verified one linked score and reproduced every original score field including ID, start timestamp, value, comment, config and environment. Every present render-video generation was skipped. Also verified the no-output retry.
- Ten gemini-text cases including preflight, failed writes, failed model, mock and argument handling passed offline. Seven trace replays matched the original bodies. Draft comments retained the sentence rule.

#### Main comparison and fixture

- Compared successful paid branches at the base and head with defaults and with alternate models, 720p and 8s. All 11 top-level metadata fields, nested writer and file fields, root input and output, session, tags and both model request bodies matched after normalizing generated run and trace IDs, creation time and scratch paths. Checked IDs against spans, paths against actual files, and byte count and SHA-256 against saved contents before normalization.
- ffprobe reported a single H.264 stream, 640 by 360, 1 fps, five seconds, no audio. Decoding every frame produced 3,456,000 RGB bytes, all zero. Container tags and strings showed standard format and encoder information, no private data. Instrumented file reads saw one fixture read in the video mock and none on paid branches or in gemini-text. The module is statically imported, but file access occurs inside mockVideo only at runtime. The unit test also reads the fixture.

#### Findings

- [nit] tools/langfuse-test/src/gemini-video.ts:68–69 — With settings of 720p and 8s the mock metadata reports those values for the fixed 360p, 5s file. Use the fixture dimensions and duration for mock metadata or distinguish requested settings from observed properties before adding the file check. Paid metadata is unchanged.
- [nit] tools/langfuse-test/README.md:199 and src/score-run.ts:1 — The later rule summary still describes a universal two-sentence limit and the script header says only draft-gemini is scored. State the two limits by generation name. The earlier README table description at lines 142–146 already gives the correct behavior.
- [nit] tools/langfuse-test/README.md:59 — The claim that the video prompt is kept only as trace data predates this change. The local metadata.json also contains video_prompt. Mention both locations.
