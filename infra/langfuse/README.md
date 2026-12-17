# Local Langfuse (Docker Compose)

Self-hosted Langfuse for local tracing tests, set up as in section 2 of the
"Langfuse-Multimodal" Confluence doc.

## What the scripts do

- `up.sh`: on the first run, clones Langfuse `v4.98.0` into `~/langfuse/lf-local`,
  writes a `.env` with freshly generated secrets, and starts the stack. Later runs
  reuse the same clone and `.env` and just start it.
- `down.sh`: stops the stack and keeps the data. `down.sh --volumes` also deletes the data.
- `status.sh`: shows containers, the health endpoint and recent web/worker logs (read-only).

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

## swe3: running the scripts from the `swe3` account

On swe3, Docker Desktop runs under `manta`, so only `manta` can talk to Docker. To let `swe3`
start, stop and inspect Langfuse without any other `manta` rights, `manta` installs root-owned
copies of the scripts and a narrow sudo rule:

```text
# /etc/sudoers.d/langfuse  (no arguments allowed, so "down.sh --volumes" stays manta-only)
swe3 ALL=(manta) NOPASSWD: /usr/local/libexec/langfuse/up.sh "", /usr/local/libexec/langfuse/down.sh "", /usr/local/libexec/langfuse/status.sh ""
```

Then, from `swe3`:

```bash
sudo -H -u manta /usr/local/libexec/langfuse/up.sh
sudo -H -u manta /usr/local/libexec/langfuse/status.sh
sudo -H -u manta /usr/local/libexec/langfuse/down.sh
```

The copies must stay root-owned and not writable by `swe3`; otherwise `swe3` could change them
and run anything as `manta`. After changing the scripts here, `manta` copies them again.
