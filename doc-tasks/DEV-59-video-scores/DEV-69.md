<!-- devloop-doc story=DEV-59 task=DEV-69 -->
# DEV-69 · gemini-video judges the video with the model judge and writes the video_judge score

Story: [DEV-59](README.md) · Jira: DEV-69

| Item | Value |
|---|---|
| Result | done, both reviews passed on `9a9fd86` |
| Fix rounds | 1 |
| Commits | [`38578be...9a9fd86`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/38578beb94529009afe5eee173de164857281c8d...9a9fd869226939acec9edb4a8468eb62d437b130) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
- `gemini-decision-2` (Decisions API) judges the saved video after the file check, in one call: the scene text, the video inline at high resolution, four yes/no questions and one 5-level quality question. The most probable level + 1 is `video_judge` (1 to 5, NUMERIC) on `render-video`, and the comment holds the answers and confidences.
- The call is recorded as the generation `judge-video` with usage and cost (price in the model table, marked as not compared). The SDK's retries are off. A failed judge is printed, never thrown, and makes the exit non-zero at the end. A file without a video stream is not judged. The mock uses a fixed answer through the same path.
- The `video_judge` config is looked up before any model call. `score-run` skips `judge-video` and never judges.
- Fix round: the level is taken only from valid probabilities (exactly levels 0 to 4, each in [0, 1], a winner above 0), so invalid answers no longer produce a score. A billed but unusable answer keeps its usage and cost. The judge call has a named request timeout.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`0fc576b`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/0fc576b34e6599f940b2457aa6096014d56f0d27) | PASS | FAIL |
| 2 | [`9a9fd86`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/9a9fd869226939acec9edb4a8468eb62d437b130) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-69 — PASS

The judge request and response match the installed SDK, retries are really off for this call, there is one judge call per gemini-video run and none anywhere else, the paid path keeps one text call and one render, and a failed judge can neither repeat nor lose the waiting line; nits only.

Commits: 38578be..0fc576b (1)  ·  Checks: tools/langfuse-test lint PASS, typecheck PASS, test PASS (110/110); read the installed @google/genai 3.11.1 types and code, dry runs only: no --run, no --mock run, no write, no model call, no call to the Decisions API

#### SDK, by reading the installed package
- Request: `gemini.decisions.create(params, options)` is `GeminiNextGenDecisions.create(params: CreateDecisionRequest & { api_version? }, options?)` (dist/genai.d.ts:7612), so the second argument is the options, correct. `CreateDecisionRequest_2 = { input: DecisionInputContent | array | string; model; questions: { [k]: Question } }`. A text part and a `VideoContent { type: "video", data, mime_type, resolution }` are valid input; `resolution` is `"low" | "medium" | "high" | "ultra_high"`, so `"high"` is valid. `NoulQuestion { type: "noul", instructions: string | ..., criteria? }` and `ScoreQuestion { type: "score", instructions, criteria: string[] }` match the shapes sent (five criteria). The model value is the owner's.
- Response: `answers?: { [k]: Answer }`, `prompt_feedback?.block_reason`, `usage?.total_input_tokens`; `NoulAnswer { noul, confidence }` and `ScoreAnswer { confidence, legend, probabilities, score }`: these are the fields parsed. The parse uses `probabilities` (most probable key, index + 1) and ignores the weighted `score`, as the owner decided.
- Retries: the wrapper turns the options into `toGoogleGenAIRequestOptions`, which keeps `retries` as given; `$do$u` (index.mjs ~16805) reads `retry_config: options?.retries || client._options.retry_config || { strategy: "attempt-count-backoff", maxRetries: 4 ... }`, so the default is 4 retries and `{ strategy: "none" }` (an object, truthy) wins; `retry()` (index.mjs:14350) has a `default:` branch that makes a single `fetchFn(0)` for any strategy other than backoff and attempt-count-backoff. So the call is made once. The client's `retryOptions: { attempts: 1 }` indeed does not reach it, as the comment says.

#### Paid path of gemini-video, line by line
- Before any model call: ffprobe, scene constraints, then `findScoreConfigId(VideoJudge, Numeric)` (a missing config throws with the existing SYNC_HINT), then `paidModels()`. The dry run of sync-score-configs shows `video_judge: would create` and nothing written; the config is not created here.
- One text call, one render (once), then `judgeVideo` once: read file, size check, `runStep("judge-video")` with one `decide` call, parse inside the step, then `sendScore`. Every failure in it is caught: file read, size, call error, blocked/unreadable answer (parse throws inside runStep), comment and score write (try/catch). It returns false; it prints `judge failed: ...`; nothing repeats the call or the render. The waiting line follows `judgeVideo` and is printed once; `exitCode = 1` when any of score, metadata, check or judge failed. The judge is skipped with one line only when the check found no video stream (`measured?.hasVideo !== false`; a failed probe still judges).
- Order in the output: prompt, prompt score, render, saved, file check (`recordFileCheck` now prints the line), judge line, waiting line.

#### Score and request details
- video_judge body: ID `r1-video_judge` (scoreId), traceId, observationId = render-video, NUMERIC, config, value 1 to 5, timestamp = render-video's start time, environment; tested. `keeps_constraints` goes through the same `sendScore`; its body is unchanged (its existing test passes: id, BOOLEAN, 1/0, configId, comment, timestamp, environment).
- Comment: `model judgment by gemini-decision-2: <four answers yes/no (confidence)>; overall_quality <label> (confidence)`. Yes is `noul >= 0.5` (inclusive, per the stated rule).
- Size: base64 length against `INLINE_REQUEST_MAX_BYTES` (20 MB, named) is checked before `decide`; over it is a failed judge with no call.
- Cost: `judge-video` runs through runStep, which takes the price from the table (0.10 in, 0 out) and records usage `input = total_input_tokens, output = 0` and costDetails.

#### Where the judge is, and is not
`judgeVideo`, `geminiDecide` and `mockDecide` are used only in gemini-video.ts. score-run, compare-models, gemini-text and smoke import none of them; `judge-video` and `render-video` are skip rules for score-run. The mock path uses `mockDecide` (a fixed JSON through the same parse and score); it makes no SDK call and no `geminiDecide` import (the SDK file is imported dynamically only on the paid path).

#### compared: false
`compare-models` filters the table once (`compared`) and uses it for the model list and argument check, the error message and the dry-run estimate. Plain dry run: 4 models, 12 calls, estimate for those four only. `--models gemini-decision-2` is refused with `known:` listing the four. The judge's price is still found by `modelPrice` for runStep, as intended.

#### Budget
336 changed (301 added, 35 removed) against 300; the branch is at about 780 plus 170, 950 lines in all. About 100 lines of that is tests, 30 README, the rest the judge module and fixture. Could be cut without losing a tested behaviour: README prose duplicated between the judge paragraph and the check paragraph (about 8 lines); the `legend` and `score` fields in the mock fixture (not used by the parse); the one-line `YES_FROM`-style constants could stay. Small; judged justified.

#### Findings
- [nit] tools/langfuse-test/src/lib/judge/videoJudge.ts:92 — when the answer is blocked or out of range, the parse throws inside the step and the response's `usage` is dropped, so a billed call is recorded with no usage or cost (runStep keeps `error.usage`). Attach it: `throw Object.assign(error, { usage: geminiUsage(response.usage?.total_input_tokens, 0) })` around the parse.
- [nit] tools/langfuse-test/src/lib/judge/videoJudge.ts:91 — the MIME type is the literal `"video/mp4"`; the saved file's `mime` (`file.mime`) is known to the caller; pass it in with `videoPath`.
- [nit] tools/langfuse-test/src/lib/judge/videoJudge.test.ts — no test for the inline size limit (no call, `judge failed`, false) and none for a `noul` of exactly 0.5 (yes); both are one-line cases with the injected `decide`; the limit needs a path over 20 MB or a lowered constant.
- [nit] tools/langfuse-test/src/lib/gemini/geminiDecide.ts:8 — no `timeout_ms`: a hung judge call blocks the run before the waiting line and the exit code. The other Gemini calls have none either; `{ retries: ..., timeout_ms }` with a named constant would bound it.

### Round 1 · Review 2: DEV-69 — FAIL

Invalid probabilities produced successful video scores, and parsing errors discarded token counts supplied by the judge. Both fixes fit in the judge module and its tests.

Head 0fc576b34e6599f940b2457aa6096014d56f0d27 against 38578beb94529009afe5eee173de164857281c8d.

#### Findings

- [blocker] tools/langfuse-test/src/lib/judge/videoJudge.ts:68-73 — The parser sorts unchecked probabilities and converts only the winning key to a number. Through the actual SDK and entry point, probabilities [0, 0, 0, 0, 1.1] keyed by levels 0 through 4 wrote 5, all zeros wrote 1, and an empty key with probability 1 wrote 1. All exited 0. A negative probability or a sixth level below the winner also passed. This violates acceptance 4. Validate the entries before selecting the winner. Require canonical keys from 0 through 4, each probability passing inUnit, and a positive winner. Reject invalid data through the existing error path. Add regression cases for an invalid probability and no usable winner. Avoid exact floating-point sum checks.
- [blocker] tools/langfuse-test/src/lib/judge/videoJudge.ts:97-98 — A response with 2,500 reported input tokens and a missing answer left the judge generation at ERROR with neither usage nor cost. The same happened for an invalid level and a block reason with usage. This loses the required usage and cost record even when the SDK gives us the counts. Compute usage immediately after receiving the response. Attach it to the parse error and rethrow into runStep, as geminiTextResult does. The existing recordError already handles usage and cost. Test that an invalid answer retains supplied usage without sending a score. Do not infer billing for an HTTP error without usage.
- [nit] tools/langfuse-test/src/lib/gemini/geminiDecide.ts:8 — No SDK deadline bounds this call. A stalled transport holds up the waiting line and shutdown until the transport fails. Add a named timeout_ms alongside retries. This is a reliability improvement. The acceptance criteria give no particular deadline.

#### Checks

- Clean detached head. Diff and whitespace checked. Root npm test passed 2/2 with a Watchman recrawl warning, typecheck passed, build exported iOS and Android. Tool lint and typecheck passed, npm test passed 110/110.
- Ran the actual gemini-video entry offline from an archive of the head with the installed @google/genai 3.11.1, a fake fetch transport, blocked sockets, fake Langfuse API, in-memory trace exporter, real ffprobe and scratch files. No real model requests or Langfuse writes.
- Success exited 0. One text request, prompt score, one render, saved video and metadata, file check, one judge request, judge score and one waiting line in order. The judge input bytes matched the saved file. The score used the render trace and observation, its observation ID followed by -video_judge, its start timestamp, the looked-up config ID, NUMERIC, development environment and value 4 for winning level 3. The comment identified a model judgment by gemini-decision-2 and reported colours yes (0.90), action no (0.80), one camera move yes (0.80), no glitches yes (0.95), overall quality good (0.60). At 2,500 input and zero output tokens the judge generation recorded USD 0.00025 total. Exactly 0.5 on a yes/no question gave yes.
- HTTP 429, 503, 400 safety, thrown transport error, block reason, missing no_glitches, winning level 5, oversize file, and rejected score each exited 1, kept video and metadata, rendered once and printed the waiting line once before setting the exit code. One judge request each except zero for the 20,002,396-byte base64 payload. A four-second video requested at five seconds plus a blocked judgment reported both failures and exited 1. Audio only skipped the judge with one line. An unreadable file still reached the judge. Missing judge config stopped both modes before any model request. Offline mock made zero requests and scored 4.
- Offline score-run trace replay reproduced the prompt score body exactly and skipped render-video and judge-video. The real comparison dry run matched the prior 12 rows including comments, 8 pass and 4 fail. Plain compare-models dry run showed the same four text models over three scenes and USD 0.0623 excluding the unpriced model. No judge listed. Only local GET requests were allowed in these two dry runs.

#### Contract and SDK

The captured POST /v1beta/decisions followed the [Decisions API guide](https://ai.google.dev/gemini-api/docs/decisions-api). The model was gemini-decision-2. The input array held a text part with the scene, then a video part with inline base64 data, mime_type video/mp4 and resolution high. The questions map had four noul entries with instructions for colours, action, exactly one camera move and visible glitches. The overall_quality score entry had instructions and five ordered criteria from poor through excellent. The application used the most probable zero-based index plus one. The API's score field is a weighted mean. The documented safety error is HTTP 400 with no usage in the example. A real safety block cannot be assumed billable from that example.

In dist/node/index.mjs, buildGoogleGenAIClient at 18522 forwards the optional client timeout. Decisions at 15066 falls back to -1. The request only sets an abort timer for a positive deadline at 12916. No such timer was installed during my simulated stall. A test watchdog ended it. The 30-second backoff budget is separate from a request timeout. Judge retries were disabled in the options and each injected 429 and 503 reached the transport exactly once.

Separate existing behavior for the owner, outside this task. With persistent 503 the render sent five Interactions requests. The adapter at 18522 does not pass retryOptions.attempts through to interactionsCreate at 16073-16087. Its default permits four retries on retryable failures. The text path in both scripts uses models.generateContent, whose attempts setting at 25242 counts the initial attempt. A persistent text 503 sent exactly one request. The risk is the video render. A separate change can pass the same per-request no-retry option to interactions.create. No product files changed.

### Round 2 · Review 1: DEV-69 — PASS (round 2)

Both review-2 blockers are fixed and the new cases fail on the old code; the billed-but-unusable answer keeps its usage and cost and sends no score; the timeout is the one the SDK reads and ends as a failed judge; two small nits about ties and unnormalised probabilities.

Commits: 38578be..9a9fd86 (0fc576b, 9a9fd86)  ·  Checks: tools/langfuse-test lint PASS, typecheck PASS, test PASS (110/110); read the installed @google/genai 3.11.1 and ran the parser and runStep in scratch probes only: no API call, no --run, no --mock run, no write, no model call

#### Blocker 1: invalid probabilities (fixed)
`topLevel` returns a level only when the object has exactly five keys, keys "0" to "4" each exist and every value is a number in [0, 1], and the best value is above 0. I ran the old parser (from 0fc576b) and the new one on the same answers:
- 1.1 on level 4: old score 5, new failed; a negative value: old 4, new failed; a sixth level: old 4, new failed; an empty key: old 1, new failed; all zeros: old 1, new failed; NaN: old 1, new failed; a missing level key: old 1, new failed.
So each regression case produced a real score on the old code and fails the judge now. Valid answers still score: a probability of exactly 1 gives 5; levels with exact 0 values score normally; the fixture gives 4.

#### Blocker 2: usage of a billed, unusable answer (fixed)
`decideJudgment` reads the usage right after the response and, on a parse error, rethrows the same error with `usage` attached. In `recordError` (generation.ts) the usage is read from the error and priced: in my probe a response with `answers: {}` and 1,000,000 input tokens gave outcome usage `{ input: 1000000, output: 0 }` and costDetails `{ input: 0.1, output: 0, total: 0.1 }` (the table price). `judgeVideo` then returns false before `sendScore`, so no score is written (tested: `sent` is empty). An HTTP error with no response has no usage and no cost (probed: both undefined), as it should.

#### Timeout (read in the SDK)
`geminiDecide` passes `{ retries: { strategy: "none" }, timeout_ms: 120000 }` (a named constant). The wrapper keeps `timeout_ms` in the options; `$do$u` reads `options.timeout_ms || client._options.timeout_ms || -1` into the request context; `_do` aborts with `AbortSignal.timeout(timeout_ms)` and maps it to `RequestTimeoutError`. `retry()` runs once for strategy "none", so a timeout is not retried and the request is not sent twice. The error is thrown inside the runStep callback, so it is a failed step, then `failed(...)` prints it and `judgeVideo` returns false; the waiting line prints after it and `exitCode = 1` is set (gemini-video.ts, unchanged). I did not trigger a real timeout.

#### Everything else
The fix touches only videoJudge.ts, its test and geminiDecide.ts. The paid path of gemini-video, the request, the score body, the comment, the size check and the README are as in round 1. Total for the task diff: 336 + 31 net = about 370 changed lines; the fix is 49 added, 18 removed.

#### Findings
- [nit] tools/langfuse-test/src/lib/judge/videoJudge.ts:92 — two equal top levels (for example 0.5 at level 1 and 0.5 at level 3) give the lower level (score 2) through `indexOf`, a pick the model did not make. Fail the judge on a tie: `values.filter((value) => value === best).length === 1`.
- [nit] tools/langfuse-test/src/lib/judge/videoJudge.ts:92 — the probabilities are not checked to add up to about 1: five values of 0.9 give score 1, and five of 0.04 give score 1. Compare the sum with 1 under a named tolerance, as it is the same kind of invalid answer.

### Round 2 · Review 2: DEV-69 — PASS (round 2)

Both blockers are fixed. The timeout aborted a stalled request through the installed SDK. No further code change is required for this task.

Head 9a9fd869226939acec9edb4a8468eb62d437b130 against 38578beb94529009afe5eee173de164857281c8d. Branch change size 981 lines before records.

#### Checks

- Fetched and checked out the exact head. Clean working tree and git diff --check. Root tests passed 2/2 with a Watchman recrawl warning, typecheck passed, build exported iOS and Android. Tool lint and typecheck passed, tests passed 110/110.
- Ran the real gemini-video entry and @google/genai 3.11.1 from scratch with fake fetch responses, blocked sockets, a fake Langfuse API, in-memory span export, local ffprobe and temporary output files. Every case that reached the render made one render request, kept both files and printed one waiting line before deciding the exit code. No live model requests or Langfuse writes.
- Above-one and negative probabilities, all zeros, a sixth level below the winner, invalid winning level, null, empty, missing and noncanonical keys, missing probability map, blocked answer and missing yes/no answer all exited 1. Each sent only the prompt score, logged a failed judge and recorded an ERROR judge-video generation. A duration failure together with a blocked answer also exited 1.
- With 2,500 reported input tokens, each unusable response retained 2,500 input and zero output tokens, USD 0.00025 input and total cost in the exported judge generation. HTTP 400 safety, 429, 503, a thrown transport failure and a timeout each made one judge request, recorded no usage or cost and sent no judge score.
- The SDK requested AbortSignal.timeout(120000) after the text and render requests. Only the harness shortened this timer to 55 ms. The stalled fetch received TimeoutError after 56 ms and the SDK reported a timeout. No retry, one waiting line, exit 1. Oversize and audio-only files sent zero judge requests. A rejected judge score exited 1 without rejudging.
- Compared success directly against 0fc576b3. Identical three request bodies, including the saved MP4 bytes and high resolution. Both score bodies matched after independently checking IDs and times against each run's generations. Level 3 still produced NUMERIC 4 on render-video with the looked-up config, the render observation ID plus -video_judge, its start timestamp, and the identical full model judgment comment. Offline score-run replay matched the prompt score and skipped render-video and judge-video. Offline mock scored 4 without model requests. Missing judge config stopped both modes before the text call.
- GET-only dry runs passed. The prior 12 comparison rows including comments matched exactly, 8 pass and 4 fail. The comparison estimate still lists four text models and 12 calls, USD 0.0623 excluding the unpriced model. The judge is absent.

#### Probability edge cases

The [Decisions API guide](https://ai.google.dev/gemini-api/docs/decisions-api#confidence) discusses evenly split score distributions and recommends using a maximum for a discrete level. It gives no unique-winner guarantee. A tie is possible. Equal probabilities at levels 1 and 3 produced score 2, selecting a genuine maximum deterministically. Rejecting ties would discard valid judgments. No blocker.

The guide specifies a total of 1 across score levels. Five values of 0.9 cannot be a conforming answer. I reproduced score 1 for that synthetic response and for five values of 0.04. The task requires the correct levels and in-range probabilities. Additional protection against a malformed total is optional. The guide's own rounded score example totals 1.01, so an exact sum check would be too strict.

#### Findings

- [nit] tools/langfuse-test/src/lib/judge/videoJudge.ts:75-79 — If adding further validation, use a named rounding tolerance for the probability total and test a grossly invalid sum. Keep the lower-index tie break and document it in the existing comment.
- [nit] tools/langfuse-test/src/lib/judge/videoJudge.ts:76 — Omitting the entire probability map correctly fails and preserves usage, but prints a JavaScript property access error. An early nullish check returning undefined would reuse the existing overall_quality error.
