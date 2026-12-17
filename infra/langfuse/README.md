# Local Langfuse (Docker Compose)

Self-hosted Langfuse for local tracing tests, set up as in section 2 of the
"Langfuse-Multimodal" Confluence doc.

## What the scripts do

- `up.sh`: on the first run, clones Langfuse `v4.98.0` into `~/langfuse/lf-local`,
  writes a `.env` with freshly generated secrets, and starts the stack. Later runs
  reuse the same clone and `.env` and just start it.
- `down.sh`: stops the stack and keeps the data. `down.sh --volumes` also deletes the data.

The clone and `.env` live outside this repository (`LF_DIR`, default `~/langfuse`),
so secrets are never committed.

Changes compared with the doc:

- Every published port is bound to `127.0.0.1` (web `3000`, MinIO `9090`, AI Gateway `3031`;
  the others are already local in the upstream file). `up.sh` fails if any port is not.
- Compose runs in a clean environment (`env -i`), because the shell's `LANGFUSE_*`
  variables would otherwise override `.env`.

## Requirements

Docker with Compose v2, git, openssl, curl. The account that runs the scripts must be
able to use the Docker daemon (on swe3: the `manta` account, which runs Docker Desktop).

## Usage

```bash
bash infra/langfuse/up.sh
```

Then open the web UI through an SSH tunnel from your own machine and create the first
user there:

```bash
ssh -L 3000:127.0.0.1:3000 swe3
```

Open http://localhost:3000. Project API keys are created in the UI; they are not part of
this setup.
