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
```

- `prompts/` is the source of truth for fixed prompts. Edit the YAML and re-run
  `sync-prompts`; do not edit these prompts in the Langfuse UI.
- `GEMINI_TEXT_MODEL` picks the text model (default `gemini-3.8-flash`),
  `LF_PROMPT_LABEL` the prompt label (default `staging`).
