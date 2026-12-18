# Langfuse + Gemini tracing tests

Smallest possible checks that traces from TypeScript reach the local Langfuse
(`infra/langfuse`), one step at a time: a mock trace first, then prompts, text, video and model comparisons.

## Settings

The Langfuse and Gemini settings come **only** from `~/.config/langfuse-test/langfuse-local.env`
(override the path with `LF_TEST_ENV_FILE`). Shell `LANGFUSE_*` and `GEMINI_*` variables are
dropped before that file is read: this machine's shell may point `LANGFUSE_*` at another Langfuse server,
and a stray shell `GEMINI_API_KEY` must not pay for these calls.

```
LANGFUSE_BASE_URL=http://127.0.0.1:3000
LANGFUSE_PUBLIC_KEY=pk-lf-...
LANGFUSE_SECRET_KEY=sk-lf-...
# needed from step 3 on
GEMINI_API_KEY=...
```

Comments must be on their own line: a `# ...` after a value becomes part of the value.

Optional, also only in the settings file: `GEMINI_TEXT_MODEL`, `GEMINI_VIDEO_MODEL`,
`GEMINI_VIDEO_RESOLUTION`, `GEMINI_VIDEO_DURATION` (defaults below). The `LF_*` options
(`LF_PROMPT_LABEL`, `LF_MEDIA_MAX_BYTES`) may be set in the settings file or the shell; the
settings file wins.

## Steps

```bash
cd tools/langfuse-test && npm ci
npm run smoke          # 1. mock trace, no model cost
npm run sync-prompts   # 2. push prompts/*.yaml to Langfuse, only when changed
npm run sync-datasets                 # 2b. once: the scene dataset gemini-text scores against (writes)
npm run sync-score-configs -- --run   # 2c. once: the score configs (keeps_constraints, video_judge, ...)
npm run gemini-text    # 3. staging prompt → Gemini text model, traced with prompt version, then scored
npm run gemini-video   # 4. Gemini writes a video prompt (scored) → Gemini Omni 360p video (paid)
npm run score-run -- --session <id>   # rule-check scores for a compare-models session (or --trace <id>); dry run without --run
npm run sync-score-configs   # score configs from score-configs/score-configs.yaml; dry run without --run
npm test               # unit tests of the harness (node:test, no network)
npm run lint           # oxlint: no one-letter names, no unnamed numbers, functions of at most 25 lines;
                       # *.test.ts may use plain numbers and longer functions (one-letter names still fail)
```

Tests: one test file per module, next to it (`foo.ts` → `foo.test.ts`); when a module changes,
add or update its tests there. Some older test files still cover several modules of one folder.

- `score-configs/score-configs.yaml` defines the score configs (`keeps_constraints`, `human_quality`, `video_judge`).
- `prompts/` is the source of truth for fixed prompts. Edit the YAML and re-run
  `sync-prompts`; do not edit these prompts in the Langfuse UI.
- `GEMINI_TEXT_MODEL` (settings file) picks the text model (default `gemini-3.8-flash`),
  `LF_PROMPT_LABEL` the prompt label (default `staging`).

## Step 4: video

`gemini-video` runs two generations in one trace (`shot-gemini-video`):

1. `write-video-prompt`: the fixed prompt `video-prompt-writer` (staging) asks the text model
   for one English video prompt. That output is a dynamic prompt, kept in the trace and in the
   local `metadata.json`.
   It is scored `keeps_constraints` in the run, before the render (see "Scoring in the run").
2. `render-video`: `GEMINI_VIDEO_MODEL` (default `gemini-omni-1.2-flash`) renders it at
   `GEMINI_VIDEO_RESOLUTION` (default `360p`) and `GEMINI_VIDEO_DURATION` (default `5s`; the
   API default is 10s). All three are read from the settings file only.

The video is saved to `outputs/<run_id>/video.mp4` with `metadata.json` (path, bytes, sha256,
prompt version, models, trace id). `outputs/` is git-ignored. Videos up to `LF_MEDIA_MAX_BYTES`
(a whole number of bytes, default 10 MiB = `10485760`; any other value such as `10MiB` stops the
script before any paid call) are also uploaded to Langfuse media so they play in the trace view; the media
links point at MinIO on `localhost:9090`, so tunnel that port too when viewing from a laptop.

gemini-video needs `ffprobe` (it ships with ffmpeg, e.g. `brew install ffmpeg`): without it the
script stops before any model call. After the save, ffprobe measures the file: a video stream, its
width and height, and its duration (the video stream's, else the container's). `360p` means the shorter side is 360 pixels (640x360
landscape, 360x640 portrait), and the duration may differ by 0.5 s. One `file check:` line shows
measured and requested values, and the span `check-video-file` holds the same in the trace. A
failed check (a mismatch, no video stream, ffprobe failing or timing out, a requested value it
cannot read) keeps the video and `metadata.json` (a failed `metadata.json` write is printed and
also makes the exit non-zero, and the check still runs), renders nothing again, and makes the run exit
non-zero at the end. In mock mode the requested values are the fixed video's (360p, 5s), not
the settings.

After the check, `gemini-decision-2` (Decisions API) judges the saved video: one paid call per
video, never retried (the SDK's own retries are turned off), at USD 0.10 per 1M input tokens and
no output tokens (in `models/compare-models.yaml`; recorded as the generation `judge-video`).
It gets the scene and the video inline at high resolution and answers four yes/no questions
(colours, action, exactly one camera move, no glitches) and one 5-level quality question. The
most probable level gives `video_judge` (NUMERIC 1 to 5) on `render-video`; its comment holds the
four answers and the confidences and says it is a model judgment. `human_quality` stays the
separate hand score. Create the `video_judge` config first (`sync-score-configs -- --run`): without
it the script stops before any model call. A file without a video stream is not judged. A failed
judge (call error, blocked or unreadable answer, a video over the 20 MB inline limit, a failed
score write) is printed, keeps the video, judges nothing again and makes the exit non-zero at the
end. `--mock` makes no judge call: a fixed answer (`fixtures/mock-decision.json`) goes through the
same parsing and score. `score-run` never judges and skips `render-video` and `judge-video`.

The run ends with one line: the `render-video` generation waits for a hand score `human_quality`
(its observation ID and the trace ID).

## Comparing text models

```bash
npm run sync-datasets                 # datasets/shot-scenes.yaml -> dataset shot-scenes
LF_DATASET_SUFFIX=-test npm run sync-datasets              # -> shot-scenes-test
npm run compare-models                # dry run: plan and estimated cost, no model call, no writes
LF_DATASET_SUFFIX=-test npm run compare-models -- --mock   # fake model, needs the suffix
```

Paid alternatives (run one, not both); each call is made once, with no retry:

```bash
npm run compare-models -- --run       # PAID: all 4 models x 3 scenes = 12 calls
npm run compare-models -- --run --models gemini-3.8-flash,gemini-4-hydrogen   # PAID: 2 x 3 = 6 calls
```

- `sync-datasets` creates, updates or archives items so the dataset matches the YAML file; a
  second run prints `no change`. `LF_DATASET_SUFFIX` (shell only, e.g. `-test`) writes to
  `shot-scenes-test` instead; unset means the real `shot-scenes`. compare-models reads the same variable.
- `compare-models` stops with "run npm run sync-datasets" when the dataset is missing or its active
  items (ID, input, expected output, metadata) differ from the YAML file; archived items and the
  dataset description are not compared. It fetches the `shot-direction` prompt (staging) once and makes one Experiment
  run per model. Before any call it prints the run ID, dataset, prompt version, models, call count
  and the estimated cost with its basis. After the calls it prints a summary table (latency,
  tokens, cost, start of the output) with per-model totals, the run names and the session ID.
  An export check then confirms that every model and scene reached Langfuse.
- It exits non-zero when a model failed, an item has no result, or spans are missing. A failed
  call is never repeated.
- `--mock` runs are tagged `compare-models-mock` and their run ID contains `mock`; real runs
  are tagged `compare-models`. Every trace also carries the run ID as tag and session ID.
- Models and prices are in `models/compare-models.yaml`, with the date each price was checked.
  Update them when the prices change. A model without a price shows `no price` and cost `n/a`, and is left out of
  the estimated total.

In Langfuse:
- **Datasets > shot-scenes:** the runs are named `<prompt>-v<version>-<model>-<UTC stamp>`;
  select them to compare.
- **Sessions:** open the run ID.
- **Traces:** filter by the tag `compare-models`. The experiment traces are in the environment
  `sdk-experiment`.

## Scoring generated text

gemini-text and compare-models score each text in the same run, right after it is generated (see
"Scoring in the run" below). `score-run` is the retry: it puts one `keeps_constraints` score on the
generated shot text of one compare-models session (`--session <id>`, printed by compare-models as
`session <id> | ...`) or of one trace (`--trace <id>`, printed by each script as `trace_id <id>`).
It makes no model call.

First create the score configs, from `score-configs/score-configs.yaml`:

```bash
npm run sync-score-configs          # dry run: one line per config, nothing written
npm run sync-score-configs -- --run # creates the missing configs
```

- `would create` / `created`: no config of that name exists in Langfuse, archived or not.
- `already present`: data type, minimum and maximum agree (the description is not compared).
- `mismatch`: a config of that name has other settings. The command exits non-zero and creates
  nothing, not even the missing configs; fix it by hand. Configs are never updated or deleted.
- The configs show in the project settings, under score configs.

Then score; each score carries the ID of the `keeps_constraints` config. In both modes score-run first
looks the config up and stops with a hint to run `sync-score-configs -- --run` when it is missing.

```bash
npm run score-run -- --session <id>         # dry run: the target, how many are scored and skipped, each verdict; writes nothing
npm run score-run -- --session <id> --run   # writes the scores, then reads them back
npm run score-run -- --trace <id>           # the same for one trace, e.g. from gemini-text
```

- Scored: `draft-gemini` (compare-models and gemini-text; at most two sentences) and
  `write-video-prompt` (gemini-video; 60 words or fewer, as the writer prompt asks, and the comment
  gives the word count). Every other generation is skipped with one line and its reason, and a skip
  never fails the run: `mock-script` (smoke) is fixed mock text, `render-video` is a video (judged in the
  gemini-video run, then scored by hand), `judge-video` is the judge's own call, and any other name has no rule. When every generation is skipped (a smoke trace),
  score-run says `nothing to score`, writes nothing and exits 0.
- The scene of a generation is its experiment item when it has one (compare-models); otherwise the
  `shot_id` in its trace's root span input, as an item of `shot-scenes` (`shot-scenes-test` with
  `LF_DATASET_SUFFIX=-test`).

### Scoring in the run

- gemini-text scores its `draft-gemini` generation, gemini-video its `write-video-prompt`, and
  compare-models each item's generation, right after the model call and before the next step; one
  `score keeps_constraints | ...` line each. smoke and the rendered video are not scored.
- gemini-video renders the video also when the prompt scores `false`; a failed prompt call is
  scored `false` and then stops the run, so nothing is rendered.
- Before the first model call (gemini-text, gemini-video, and compare-models with `--mock` or `--run`) the script
  looks up the `keeps_constraints` config and the scene constraints from the dataset; when either
  is missing it stops before any model call. The plain dry run of compare-models writes nothing.
- A failed model call has no output, so it is scored `false`, in both scripts and in score-run.
- A `false` score is a result, not a failure. When scoring or writing fails, the text is kept, the
  model is not called again, the run goes on, and the script prints the error and the retry
  command (`score-run -- --trace <id> --run`, prefixed with `LF_DATASET_SUFFIX` when the run had
  one, or `--session <id> --run` for compare-models), then exits non-zero at the end.
- The run writes the same score ID and timestamp as score-run, so a later `score-run ... --run`
  rewrites that score instead of adding one.
- `LF_DATASET_SUFFIX=-test npm run gemini-text -- --mock` and `... gemini-video -- --mock` call no
  model: fixed mock text (and for gemini-video a small fixed 5-second 360p video, saved like a
  render), the `-test` dataset (create it first with `LF_DATASET_SUFFIX=-test npm run sync-datasets`;
  the plain command writes the real dataset), the tag `<script>-mock` and its own
  `<script>-mock-...` session.

Free check on a mock session:

```bash
LF_DATASET_SUFFIX=-test npm run sync-datasets
LF_DATASET_SUFFIX=-test npm run compare-models -- --mock   # note the session ID it prints
npm run sync-score-configs -- --run         # once, if the keeps_constraints config is missing
npm run score-run -- --session <id> --run   # score check: 12 generations, 12 keeps_constraints scores, all linked to the config
npm run score-run -- --session <id> --run   # again: still 12, the scores were overwritten
```

- Each score is a BOOLEAN on the generation (trace ID + observation ID). Its comment is one short
  reason per rule, e.g. `colour "red" missing; action word "stops" found as "stopping"; 2 sentence(s), within the limit of 2`.
  A comment written before the action rule matched verb forms reads `found` without `as "..."`
  until that generation is scored again.
- A re-run overwrites: the score ID is `<observation ID>-keeps_constraints` and its timestamp is the
  generation's start time, so Langfuse updates the score in place instead of adding one. A re-run is
  also how scores written before the config existed get linked to it.
- After `--run` the script reads the scores back until every scored generation has exactly one score with
  that ID, linked to the config, and exits non-zero otherwise (the server can drop an invalid
  rewrite without an error, so the count alone is not enough). Unknown or repeated arguments, a
  missing ID (session or trace) and a session or trace without generations stop it.
- The rule is deliberately approximate. It checks the dataset item's constraints: the colour word
  appears as a whole word (case-insensitive); a regular form of the **first word** of the action
  appears as a whole word (stop, stopping or stopped for "stops"), and the comment names the form
  found; the length is at most two sentences for `draft-gemini` and 60 words for
  `write-video-prompt`. `camera_moves` is not checked. A generation
  without output text fails. A mock run scores `false` on every generation: the mock text has
  neither the colour nor the action word.
- The colour stays an exact whole word: "yellowish" and "golden" do not count as "yellow". In
  real outputs a missed colour was a different word, not a form of the same one, so a looser
  match would not have changed a verdict and would only let more unrelated words through.
- Known limits: sentences are counted at
  `.`, `!` and `?`, so quotes, markdown, numbered lists and abbreviations can be miscounted. A
  different verb with the same meaning (pauses for stops) fails, irregular verbs (ran for runs)
  do not match, and the verb stem is crude: skis and sky share a stem, while agrees and agreed,
  or focus and focuses, do not.

Scoring by hand (`human_quality`, in the Langfuse UI):
1. Create the config with `sync-score-configs` (above).
2. Open the trace, select the generation inside it, and use the annotate action on that
   generation to give `human_quality` a value.
   Score the generation, not the trace: the rule-check scores are on generations too.

Where to look for the scores (places to check; not all are confirmed to show generation scores):
- the generation itself, and its trace, in the trace view;
- the score columns of the **Traces** and **Sessions** lists;
- the **Datasets** compare view of the runs. Whether it shows generation-level scores is still open.

## Reading Langfuse from Claude Code and Codex (MCP)

The local Langfuse has a built-in MCP server. Coding agents on the server host can read traces,
scores and datasets through it. The steps below keep both clients read-only.

**Key.** In the Langfuse UI, create a separate API key for MCP. Never reuse the scripts' own
`LANGFUSE_SECRET_KEY`. Put only its secret key in a separate file. `read -rs` keeps the key out of the terminal and the
shell history:

```bash
mkdir -p ~/.config/langfuse-test
printf 'MCP secret key: '; read -rs key; printf '\n'
(umask 077; printf 'LANGFUSE_MCP_SECRET_KEY=%s\n' "$key" > ~/.config/langfuse-test/langfuse-mcp.env)
unset key; chmod 600 ~/.config/langfuse-test/langfuse-mcp.env
```

**Endpoint.**
- URL: `http://localhost:3000/api/public/mcp`, over streamable HTTP.
- Header: `Authorization: Bearer <secret key>`.
- Use `localhost`: the server refuses `http://127.0.0.1:3000` with 403 "Invalid Host header".

Both clients below start with only that one variable read from the file:

```bash
LANGFUSE_MCP_SECRET_KEY="$(sed -n 's/^LANGFUSE_MCP_SECRET_KEY=//p' ~/.config/langfuse-test/langfuse-mcp.env)" claude
```

**Claude Code.**
- The repository's `.mcp.json` already defines the server `langfuse`. Run the command above from
  the repository.
- The first interactive start asks you to approve this project server.
- Without the variable, the session still starts, and `claude mcp list` prints
  `Missing environment variables: LANGFUSE_MCP_SECRET_KEY`.
- Check with `claude mcp list`, started the same way. A good line reads
  `langfuse: http://localhost:3000/api/public/mcp (HTTP) - ✔ Connected`.
- No user configuration is needed. A user-scope server named `langfuse` is shadowed by the
  project entry.
- The deny rules cover the name `langfuse` only. A server added under another name is not
  covered.

**Codex.** Add this to your own `~/.codex/config.toml`; it is not part of the repository:

```toml
[mcp_servers.langfuse]
url = "http://localhost:3000/api/public/mcp"
bearer_token_env_var = "LANGFUSE_MCP_SECRET_KEY"
enabled_tools = [
  "listObservations", "getObservation", "listScores", "getScore", "listScoreConfigs",
  "getScoreConfig", "listPrompts", "getPrompt", "listDatasets", "listDatasetItems",
  "getMedia", "getMetricsSchema", "queryMetrics",
]
```

- Start it like Claude Code above, with `codex` in place of `claude`.
- Check with `codex mcp list`, started the same way. `langfuse` should be listed as enabled,
  with `LANGFUSE_MCP_SECRET_KEY` as its bearer token variable.

**Example request** (either client): "List the generations of trace `<trace id>` from the last
7 days, with their scores."

**Read-only, and what an upgrade changes.**
- Codex gets an allow list (`enabled_tools`). After a Langfuse upgrade, a new tool stays off
  until you add it to the list.
- Claude Code gets deny rules in `.claude/settings.json`, because an allow rule alone does not
  restrict a session in bypass mode. Each rule blocks the tools whose names start with one word,
  such as `create*` or `delete*`.
- After an upgrade, a new write tool whose name starts with a denied word is blocked. One that
  starts with a new word is **not** blocked until a rule is added.
- Re-check the rules against the server's tool list on every Langfuse upgrade.
- These client-side lists do not reduce what the key can do on the server.
