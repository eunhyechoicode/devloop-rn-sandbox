# Local Langfuse (Docker Compose)

Self-hosted Langfuse for local tracing tests: the upstream Docker Compose setup, with the two
local changes listed below.

## What the scripts do

- `up.sh`: on the first run, clones Langfuse `v4.98.0` into `~/langfuse/lf-local`,
  writes a `.env` with freshly generated secrets, and starts the stack. Later runs
  reuse the same clone and `.env` and just start it. An interrupted first run is finished
  by the next run: the clone is made in `lf-local.partial` and moved into place when
  complete, and `.env` is written to `.env.tmp` and renamed only when every secret was
  generated (a failing `openssl` stops the script). If the clone has no `.env` but Langfuse
  data volumes exist, `up.sh` stops instead of writing new passwords for the old data.
- `check-ports.sh`: the port check of `up.sh`, which runs it from its own folder. It reads the
  JSON of `docker compose config` with `jq` and starts, stops and writes nothing.
- `down.sh`: stops the stack and keeps the data. `down.sh --volumes` also deletes the data.
- `status.sh`: shows containers, the health endpoint and recent web/worker logs (read-only).
  Log lines that mention secrets are dropped and passwords in URLs are shown as `***`.
- `account-env.sh`: sets `HOME`, `USER` and `LOGNAME` for the three scripts `up.sh`, `down.sh` and
  `status.sh`, which load it from their own folder. It is not run on its own.

Before the first `up.sh`, `down.sh` says Langfuse is not installed and exits 0;
`status.sh` says the same and exits 1.

The clone and `.env` live outside this repository (default `~/langfuse`), so secrets are
never committed. If you point `--dir` at `infra/langfuse` instead, the root `.gitignore`
ignores everything the scripts write there (`lf-local/`, `lf-local.partial/`, `.env`, `.env.tmp`).

## Options, version and environment

The scripts read nothing from the caller's environment: they start again with an empty
environment and a fixed `PATH` (`/usr/bin:/bin:/usr/sbin:/sbin:/usr/local/bin`), and take
`HOME` from the account record (`dscl`, or `getent` on Linux) of the account that runs them.
The old `LF_DIR`, `LF_VERSION` and `LF_CLEAN_ENV` variables are ignored.

When you run the scripts yourself (no sudo), choose the folder and release with options:

```bash
bash infra/langfuse/up.sh --dir /path/to/langfuse --version 4.98.0
bash infra/langfuse/status.sh --dir /path/to/langfuse
bash infra/langfuse/down.sh --dir /path/to/langfuse
```

`--version` only chooses the release of the first install. Later runs start the installed
release (`LANGFUSE_IMAGE_TAG` in `.env`); asking for a different one with `--version` stops
with an error instead of being ignored. `up.sh` does not upgrade: follow the Langfuse upgrade
notes, or delete the data (`down.sh --volumes`) and the clone and install again.

Changes compared with the upstream Docker Compose setup:

- Every published port is bound to `127.0.0.1` (web `3000`, MinIO `9090`, AI Gateway `3031`;
  the others are already local in the upstream file). `up.sh` stops before it starts anything
  if a port is not, if a port has no single port number, if there are no ports, or if the check
  cannot be made (for example without `jq`).
- Compose runs in a clean environment (`env -i`), because the shell's `LANGFUSE_*`
  variables would otherwise override `.env`.

## Requirements

Docker with Compose v2, git, openssl, curl and jq, found in the fixed `PATH` above (Docker Desktop
links `docker` into `/usr/local/bin`; recent macOS has `jq` in `/usr/bin`). The account that runs
the scripts must be able to use the Docker daemon (for example the account that runs Docker
Desktop on a shared Mac).

## Usage

```bash
bash infra/langfuse/up.sh
```

Then open the web UI through an SSH tunnel from your own machine and create the first
user there:

```bash
ssh -L 3000:127.0.0.1:3000 <dev-host>
```

Open http://localhost:3000. Project API keys are created in the UI; they are not part of
this setup.

## Shared Mac: running the scripts from another account

The account names below are placeholders: `docker-user` runs Docker Desktop, `dev-user` should
be able to start, stop and inspect Langfuse. Replace both with your own account names.

When Docker Desktop runs under `docker-user`, only `docker-user` can talk to Docker. To let `dev-user`
start, stop and inspect Langfuse without any other `docker-user` rights, `docker-user` installs root-owned
copies of the scripts and a narrow sudo rule. `account-env.sh` and `check-ports.sh` are copied into
the same folder with the same owner and rights, because the scripts load or run them from there;
they need no sudo rule of their own:

```text
# /etc/sudoers.d/langfuse  (no arguments allowed, so "down.sh --volumes" stays docker-user-only)
Cmnd_Alias LANGFUSE_SCRIPTS = /usr/local/libexec/langfuse/up.sh, /usr/local/libexec/langfuse/down.sh, /usr/local/libexec/langfuse/status.sh
Defaults!LANGFUSE_SCRIPTS env_reset
Defaults!LANGFUSE_SCRIPTS always_set_home
Defaults!LANGFUSE_SCRIPTS secure_path="/usr/bin:/bin:/usr/sbin:/sbin"
dev-user ALL=(docker-user) NOPASSWD: /usr/local/libexec/langfuse/up.sh "", /usr/local/libexec/langfuse/down.sh "", /usr/local/libexec/langfuse/status.sh ""
```

What the `Defaults!` lines do, for these three commands only:

- `env_reset`: sudo passes only a small fixed set of variables to `docker-user`, not `dev-user`'s
  environment (no `BASH_ENV`, exported functions, `LANGFUSE_*`, `DOCKER_HOST`, ...).
- `always_set_home`: `HOME` is `docker-user`'s home even without `-H`. The stock macOS sudoers keeps
  `HOME` (`env_keep += "HOME MAIL"`), which would otherwise pass `dev-user`'s home through.
- `secure_path`: the `PATH` sudo uses to start the command is a fixed system one, not `dev-user`'s,
  so no program from a folder `dev-user` controls runs before the script sets its own `PATH`.

The scripts do not rely on these lines alone: they use `#!/bin/bash`, call `/usr/bin/env`,
`/bin/bash` and `/usr/bin/id` by absolute path, start again with an empty environment, set
their own `PATH`, and take `HOME` from the account record. Check the file with
`sudo visudo -cf /etc/sudoers.d/langfuse` before relying on it.

Then, from `dev-user`:

```bash
sudo -u docker-user /usr/local/libexec/langfuse/up.sh
sudo -u docker-user /usr/local/libexec/langfuse/status.sh
sudo -u docker-user /usr/local/libexec/langfuse/down.sh
```

These always use `docker-user`'s `~/langfuse` and the default release; the folder and version
options are not available through sudo.

The copies must stay root-owned and not writable by `dev-user`; otherwise `dev-user` could change them
and run anything as `docker-user`. The same holds for every folder on the path to them
(`/`, `/usr`, `/usr/local`, `/usr/local/libexec`, `/usr/local/libexec/langfuse`): a folder
`dev-user` can write lets it rename the copy away and put its own file in its place. It also
holds for `docker` and everything else the scripts run from their `PATH`: `/usr/local/bin`,
the folders above it, and, because Docker Desktop installs `/usr/local/bin/docker` as a
symlink, the symlink's target and every folder on the way to it (check with
`ls -ld` on each folder and `readlink -f /usr/local/bin/docker`). After changing the scripts
here, `docker-user` copies all five files again.

A script looks for `account-env.sh` and `check-ports.sh` in the folder of the path it was called
by, and stops if the one it needs is not there. So call the scripts by their own path, not through
a symbolic link in another folder.
