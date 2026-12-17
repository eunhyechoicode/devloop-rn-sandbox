<!-- devloop-doc story=DEV-1 task=DEV-2 -->
# DEV-2 · Review infra/langfuse: local Langfuse install scripts and README

Story: [DEV-1](README.md) · Jira: DEV-2

| Item | Value |
|---|---|
| Result | done, both reviews passed on `478e131` |
| Fix rounds | 2 |
| Commits | [`30018c4...478e131`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/30018c46edace52a5505d57854e9702b0ebdd013...478e131bed621e036ef55b20c6cc604ab473c703) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
`infra/langfuse/up.sh`, `down.sh`, `status.sh` and `README.md` install, start, stop and inspect a local Langfuse v4.98.0 with Docker Compose. Every published port is bound to 127.0.0.1, and `up.sh` checks this once on the rendered config (at least one port, each on 127.0.0.1) before it starts. The clone and `.env` live in `~/langfuse` outside git. Secrets are generated into variables, written to `.env.tmp` and renamed, so an interrupted first run is finished by the next one. A different `--version` on a later run stops with an error.
Sudo hardening for the `dev-user -> docker-user` rule: the scripts use `#!/bin/bash` and restart through `/usr/bin/env -i /bin/bash` with a fixed `PATH`. They take `HOME` from the account record and read no `LF_*` variables; `--dir` and `--version` are command-line options only, which the no-argument sudo rule cannot pass. The README documents the `Defaults!` lines (`env_reset`, `always_set_home`, `secure_path`) and requires every folder on the path to the copies and to `docker` (including its symlink target) to be root-owned and not writable by `dev-user`.
`status.sh` hides passwords in URLs. Before install, `down.sh` and `status.sh` say "not installed; run up.sh" (`down.sh` exits 0).
The root `.gitignore` has one `# Langfuse (local)` block (`.env` anywhere, `infra/langfuse/lf-local/`, `lf-local.partial/`, `.env.tmp`, `tools/langfuse-test/outputs/`); the nested `.gitignore` files were removed.
The scripts were checked with `bash -n` only; they, docker and sudo were not run in the loop. `docker-user` must reinstall the copies in `/usr/local/libexec/langfuse` and the sudoers file for the fix to take effect.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`eb18e5e`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/eb18e5e30dc13110b76cbe49424734185db0b824) | FAIL | — |
| 2 | [`9b4f58d`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/9b4f58d137c3118a936a440e88970e572c581444) | PASS | — |
| 3 | [`478e131`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/478e131bed621e036ef55b20c6cc604ab473c703) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-2 — FAIL

The install/stop/status flow is coherent and holds no committed secrets, but the documented dev-user sudo rule lets dev-user run arbitrary commands as docker-user.

Commits: 30018c4..eb18e5e  ·  Checks: npm test pass (1/1), npm run build pass; bash -n pass on all three scripts
Scripts were read, not run. No AGENTS.md exists at this head; npm test / npm run build were taken from the request.
The copies in /usr/local/libexec/langfuse/ are identical (cmp) to this head, so the blockers apply to what is installed now.
The sudo behaviour below comes from sudo's documented defaults; /etc/sudoers is not readable from dev-user and no sudo was run.

#### Findings
- [blocker] infra/langfuse/up.sh:19 (also down.sh:9, status.sh:9, README.md:54) — HOME, and therefore LF_DIR=$HOME/langfuse, is taken from the caller. The rule does not force -H, and the stock macOS sudoers keeps HOME (env_keep "HOME MAIL"). dev-user can run the allowed command without -H (or with HOME set to its own directory), so docker-user runs docker compose on dev-user's lf-local/docker-compose.yml, which can mount any docker-user file into a container. — In the scripts set HOME from the account record of $(/usr/bin/id -un), not from the environment, and ignore inherited LF_DIR/LF_VERSION/LF_CLEAN_ENV in the sudo copies; also add `Defaults!<these commands> env_reset, always_set_home` to the sudoers file and document it.
- [blocker] infra/langfuse/up.sh:1 (also up.sh:17-20, down.sh:1,8-10, status.sh:1,8-10) — `#!/usr/bin/env bash`, `exec env`, `bash "$0"` and `$(id -un)` are all looked up in the PATH that exists before the script sets its own. macOS sudoers sets no secure_path, so sudo passes dev-user's PATH through; a fake `bash` earlier in it runs as docker-user. — Use `#!/bin/bash`, call `/usr/bin/env`, `/usr/bin/id`, `/bin/bash` by absolute path, and add `Defaults!<these commands> secure_path="/usr/bin:/bin:/usr/sbin:/sbin"` to the documented sudoers file. After the fix docker-user must reinstall the copies (and until then should remove the sudo rule).
- [nit] infra/langfuse/up.sh:41-68 — Not re-runnable after an interrupted first run: if it stops after git clone and before .env is complete, every later run exits "has no .env" (or reuses a partial .env). A failing `$(openssl ...)` inside the heredoc also does not trigger set -e and writes an empty secret. — Generate each secret into a variable first, write .env.tmp and mv it to .env, and create .env when the clone exists without one (and no data volumes exist).
- [nit] infra/langfuse/status.sh:22 — The log filter drops only keyword lines; a connection URL such as postgresql://postgres:<pw>@... or redis://:<pw>@... passes through to dev-user. — Also redact credentials in URLs: `sed -E 's#(://[^:/@ ]*:)[^@ ]*@#\1***@#g'`.
- [nit] infra/langfuse/status.sh:18 (also down.sh:15) — Before install, both stop with a raw `cd` error. — Check for "$LF_DIR/lf-local" and print "Langfuse is not installed; run up.sh" (exit 0 for down.sh).
- [nit] infra/langfuse/up.sh:65-68 — A different LF_VERSION on a later run is silently ignored (the old clone and .env are reused). — Compare with LANGFUSE_IMAGE_TAG in .env and warn or fail; say so in README.md.

Checked against upstream v4.98.0 docker-compose.yml: the three sed patterns match the only three ports published on all interfaces, the .env names are the ones compose reads, and there are no bind mounts affected by umask 077.

### Round 2 · Review 1: DEV-2 — PASS

Both sudo-rule blockers and all four earlier nits are fixed; one new cosmetic nit.

Commits: 30018c4..9b4f58d (infra/langfuse only; fix = eb18e5e..9b4f58d)  ·  Checks: npm test pass (1/1), npm run build pass; bash -n pass on all three scripts
Scripts were read, not run; no sudo, no docker, nothing in /usr/local/libexec or /etc/sudoers touched.

#### Earlier findings
- Blocker 1 (HOME/LF_DIR from the caller): fixed. Scripts re-exec under env -i, take HOME from dscl/getent, ignore LF_*; --dir needs an argument, which the `""` sudo rule forbids, as is the --lf-clean-env marker. The rule also gets env_reset and always_set_home.
- Blocker 2 (programs found in the caller's PATH): fixed. #!/bin/bash, absolute /usr/bin/env, /bin/bash, /usr/bin/id, dscl; own PATH; per-command secure_path.
- Nit 1 (interrupted first run, empty secrets): fixed. lf-local.partial + mv, .env.tmp + mv, each openssl result checked, stops if volumes exist without .env.
- Nit 2 (URL passwords in logs): fixed (sed checked on postgresql:// and redis://: samples).
- Nit 3 (raw cd error before install): fixed. down.sh exits 0, status.sh exits 1, as README says.
- Nit 4 (version silently ignored): fixed. A different --version stops with an error.

#### Other checks
- The README sudoers block parses (`visudo -c -f` on a scratch copy, unprivileged). Cmnd_Alias is defined before use and the Defaults! lines name exactly the three allowed commands.
- `git describe --tags --exact-match` works on a shallow tag clone, and upstream v4.98.0 has only that tag on its commit.
- sudo behaviour on dev-user itself is not tested. The installed copies and sudoers file were not inspected: docker-user has to reinstall both for the fix to take effect.

#### Findings
- [nit] infra/langfuse/.gitignore:1 — The comment still names LF_DIR (now --dir), and lf-local.partial/ and .env.tmp are not ignored. — Say "--dir" and add `lf-local.partial/`.

### Round 3 · Review 1: DEV-2 — PASS

The ignore rules now live in the root .gitignore and no .env written by the scripts can be added to git; no findings.

Commits: 30018c4..478e131 (delta reviewed: 9b4f58d..478e131)  ·  Checks: npm test pass (1/1), npm run build pass
The rest of infra/langfuse is unchanged since my PASS on 9b4f58d1 and was not re-reviewed. Scripts were not run; no docker or sudo.

#### Checked on this head
- git check-ignore: all eight requested paths are ignored by root rules; env.ts and readEnvFile.ts are not ignored.
- No tracked .env file; no nested .gitignore outside node_modules; tools/langfuse-test/node_modules/ still ignored. No local info/exclude or core.excludesFile rules helped these results.
- .env at any depth is ignored.
- --dir elsewhere in the repository (scratch repo): lf-local/ and lf-local.partial/ are nested git clones, so `git add -A` records only a gitlink and explicit or -f adds of files inside are refused. Upstream v4.98.0 also ignores `.env*` inside the clone. compose.local.yml holds no literal secrets.
- The README sentences about ignored files are true.

#### Findings
None. (Note: `infra/langfuse/.env.tmp` matches nothing the scripts write, since .env.tmp is created in lf-local/; it is harmless and was requested.)
The nit from the 9b4f58d1 review is resolved.

#### Findings on the earlier PASS
Unchanged: docker-user still has to reinstall the script copies and sudoers file for the sudo fix to take effect.

### Round 3 · Review 2: DEV-2 — PASS

Root tests, both exports and static checks passed. No blocker found in the scoped diff.

Reviewed 30018c46edace52a5505d57854e9702b0ebdd013..478e131bed621e036ef55b20c6cc604ab473c703 for infra/langfuse, root .gitignore and the two nested ignore file deletions. Read all three Review 1 reports.

#### Checks
- npm test passed 1 of 1. npm run build exported iOS and Android. git diff --check passed and the working tree was clean.
- bash -n passed for all three scripts. ShellCheck was unavailable. Unprivileged visudo -c -f parsed a temporary copy of the README block.
- git check-ignore -v --no-index confirmed root rules cover .env at multiple depths, the local and partial clones, .env.tmp and harness outputs. Both tracked TypeScript files under src/lib/env remain visible. git ls-files found no tracked .env or nested .gitignore.
- Scanned scoped commit history with the kit leak check and additional credential patterns. The only candidate was a URL syntax example in a comment. No embedded credentials found.

#### Static review
- The documented rule restricts the three commands to no arguments. The scripts use absolute interpreter and bootstrap paths, clear the environment before option parsing, derive HOME from the executing account and set PATH explicitly. I found no caller-controlled command selection under the documented trust assumptions.
- A sequential retry discards the incomplete clone or temporary settings file, keeps completed credentials and regenerates the Compose file. Existing volumes without credentials stop initialization. The stop and status paths handle a missing install.
- No scripts, Docker, sudo or model commands were run. The installed copies and live privilege policy were outside scope. Runtime behavior and deployment permissions remain unverified.

#### Findings
- [nit] infra/langfuse/up.sh:170-172 — Both count pipelines suppress rendering errors. Two empty renders produce equal zero counts and allow startup without verifying any bindings. The host pattern also uses unescaped dots and lacks an end anchor. — Capture a single successful render, require at least one published port and verify the exact loopback address for each binding before startup.
- [nit] infra/langfuse/README.md:115-117 — The ownership guidance omits the directories containing the authorized scripts and the targets of executable symlinks. File ownership alone does not prevent replacement through a writable parent. — Require trusted ownership and no dev-user write access along the full installation and executable paths, including symlink targets.
- [nit] infra/langfuse/up.sh:182-189 — The announced ten-minute wait can take about twenty minutes when every request consumes its five-second timeout and then sleeps for five seconds. — Use an elapsed-time deadline and cap each request and sleep by the remaining time.
