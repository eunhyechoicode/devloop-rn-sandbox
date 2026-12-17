# Langfuse + Gemini tracing tests

Smallest possible checks that traces from TypeScript reach the local Langfuse
(`infra/langfuse`), following the "Langfuse-Multimodal" guide step by step.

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
npm run smoke          # 1. mock trace, no model cost (guide section 3)
npm run sync-prompts   # 2. push prompts/*.yaml to Langfuse, only when changed (section 5)
npm run gemini-text    # 3. staging prompt → Gemini text model, traced with prompt version
npm run gemini-video   # 4. Gemini writes a video prompt → Gemini Omni 360p video (paid)
npm test               # unit tests of the harness (node:test, no network)
npm run lint           # oxlint: no one-letter names, no unnamed numbers, functions of at most 25 lines;
                       # *.test.ts may use plain numbers and longer functions (one-letter names still fail)
```

- `prompts/` is the source of truth for fixed prompts. Edit the YAML and re-run
  `sync-prompts`; do not edit these prompts in the Langfuse UI.
- `GEMINI_TEXT_MODEL` (settings file) picks the text model (default `gemini-3.8-flash`),
  `LF_PROMPT_LABEL` the prompt label (default `staging`).

## Step 4: video

`gemini-video` runs two generations in one trace (`shot-gemini-video`):

1. `write-video-prompt`: the fixed prompt `video-prompt-writer` (staging) asks the text model
   for one English video prompt. That output is a dynamic prompt and is kept only as trace data.
2. `render-video`: `GEMINI_VIDEO_MODEL` (default `gemini-omni-1.2-flash`) renders it at
   `GEMINI_VIDEO_RESOLUTION` (default `360p`) and `GEMINI_VIDEO_DURATION` (default `5s`; the
   API default is 10s). All three are read from the settings file only.

The video is saved to `outputs/<run_id>/video.mp4` with `metadata.json` (path, bytes, sha256,
prompt version, models, trace id). `outputs/` is git-ignored. Videos up to `LF_MEDIA_MAX_BYTES`
(a whole number of bytes, default 10 MiB = `10485760`; any other value such as `10MiB` stops the
script before any paid call) are also uploaded to Langfuse media so they play in the trace view; the media
links point at MinIO on `localhost:9090`, so tunnel that port too when viewing from a laptop.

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
