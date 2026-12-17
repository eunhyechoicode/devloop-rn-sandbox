# Langfuse + Gemini tracing tests

Smallest possible checks that traces from TypeScript reach the local Langfuse
(`infra/langfuse`), following the "Langfuse-Multimodal" guide step by step.

## Settings

All scripts read **only** `~/.config/youstory/langfuse-local.env` (override with
`LF_TEST_ENV_FILE`). Shell `LANGFUSE_*` variables are ignored on purpose, because swe3's
shell points them at another Langfuse server.

```
LANGFUSE_BASE_URL=http://127.0.0.1:3000
LANGFUSE_PUBLIC_KEY=pk-lf-...
LANGFUSE_SECRET_KEY=sk-lf-...
GEMINI_API_KEY=...            # needed from step 3 on
```

## Steps

```bash
cd tools/langfuse-test && npm ci
npm run smoke          # 1. mock trace, no model cost (guide section 3)
npm run sync-prompts   # 2. push prompts/*.yaml to Langfuse, only when changed (section 5)
npm run gemini-text    # 3. staging prompt → Gemini text model, traced with prompt version
npm run gemini-video   # 4. Gemini writes a video prompt → Gemini Omni 360p video (paid)
```

- `prompts/` is the source of truth for fixed prompts. Edit the YAML and re-run
  `sync-prompts`; do not edit these prompts in the Langfuse UI.
- `GEMINI_TEXT_MODEL` picks the text model (default `gemini-3.8-flash`),
  `LF_PROMPT_LABEL` the prompt label (default `staging`).

## Step 4: video

`gemini-video` runs two generations in one trace (`shot-gemini-video`):

1. `write-video-prompt`: the fixed prompt `video-prompt-writer` (staging) asks the text model
   for one English video prompt. That output is a dynamic prompt and is kept only as trace data.
2. `render-video`: `gemini-omni-1.2-flash` renders it at `GEMINI_VIDEO_RESOLUTION` (default `360p`) and `GEMINI_VIDEO_DURATION` (default `5s`; the API default is 10s).

The video is saved to `outputs/<run_id>/video.mp4` with `metadata.json` (path, bytes, sha256,
prompt version, models, trace id). `outputs/` is git-ignored. Videos up to `LF_MEDIA_MAX_BYTES`
(default 10 MiB) are also uploaded to Langfuse media so they play in the trace view; the media
links point at MinIO on `localhost:9090`, so tunnel that port too when viewing from a laptop.
