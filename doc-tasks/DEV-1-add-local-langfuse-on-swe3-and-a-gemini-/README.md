<!-- devloop-doc story=DEV-1 pr=1 tasks=2 -->
# DEV-1 · Add local Langfuse on swe3 and a Gemini tracing test harness (PR #1 review)

| Item | Value |
|---|---|
| Jira | [DEV-1](https://themantastory.atlassian.net/browse/DEV-1) |
| Pull request | [#1](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/1) |
| Branch | `infra/langfuse-local-install` |
| Base commit | [`30018c4`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/30018c46edace52a5505d57854e9702b0ebdd013) |
| Started | 2026-12-17 10:20:15 UTC |
| Sub-tasks | 2 |
| Team | Claude Fable 5.2 (conductor, final review) · Claude Opus 5.5 (developer) · Claude Sonnet 5.5 (review 1) · GPT-6.3-Astra (review 2, build and test) |

## Why

PR #1 was written outside the devloop loop; the user asked for the usual review path on it. The code is already written; merge is not approved yet.

## Acceptance criteria

- infra/langfuse/ holds up.sh, down.sh, status.sh and a README that install, stop and report a local Langfuse; safe to run twice; no secrets.
- tools/langfuse-test/ is a TypeScript Langfuse + Gemini harness: npm run typecheck passes and npm run smoke sends one mock trace at no model cost.
- The root tsconfig.json excludes tools, and the root npm test and npm run build still pass.
- No secrets or keys are committed; nothing outside infra/langfuse/, tools/langfuse-test/ and the root tsconfig.json changes.

## Sub-tasks

| Sub-task | Summary | Done by | Last commit | Fix rounds | Review 1 | Review 2 |
|---|---|---|---|---|---|---|
| [DEV-2](DEV-2.md) | Review infra/langfuse: local Langfuse install scripts and README | AI | [`478e131`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/478e131bed621e036ef55b20c6cc604ab473c703) | 2 | PASS | PASS |
| [DEV-3](DEV-3.md) | Review tools/langfuse-test: Langfuse + Gemini TypeScript test harness and root tsconfig exclude | AI | [`fc49380`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/fc49380cad304bb85d57912469bf71e9ffb000fc) | 0 | PASS | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-2](DEV-2.md) | Review 1 on `eb18e5e` | blocker | infra/langfuse/up.sh:19 (also down.sh:9, status.sh:9, README.md:54) — HOME, and therefore LF_DIR=$HOME/langfuse, is taken from the caller. The rule does not force -H, and the stock macOS sudoers keeps HOME (env_keep "HOME MAIL"). swe3 can run the allowed command without -H (or with HOME set to it... | fixed; both reviews passed on `478e131` |
| [DEV-2](DEV-2.md) | Review 1 on `eb18e5e` | blocker | infra/langfuse/up.sh:1 (also up.sh:17-20, down.sh:1,8-10, status.sh:1,8-10) — `#!/usr/bin/env bash`, `exec env`, `bash "$0"` and `$(id -un)` are all looked up in the PATH that exists before the script sets its own. macOS sudoers sets no secure_path, so sudo passes swe3's PATH through; a fake `bas... | fixed; both reviews passed on `478e131` |
| [DEV-2](DEV-2.md) | Review 1 on `eb18e5e` | nit | infra/langfuse/up.sh:41-68 — Not re-runnable after an interrupted first run: if it stops after git clone and before .env is complete, every later run exits "has no .env" (or reuses a partial .env). A failing `$(openssl ...)` inside the heredoc also does not trigger set -e and writes an empty secret. | fixed; both reviews passed on `478e131` |
| [DEV-2](DEV-2.md) | Review 1 on `eb18e5e` | nit | infra/langfuse/status.sh:22 — The log filter drops only keyword lines; a connection URL such as postgresql://postgres:<pw>@... or redis://:<pw>@... passes through to swe3. | fixed; both reviews passed on `478e131` |
| [DEV-2](DEV-2.md) | Review 1 on `eb18e5e` | nit | infra/langfuse/status.sh:18 (also down.sh:15) — Before install, both stop with a raw `cd` error. | fixed; both reviews passed on `478e131` |
| [DEV-2](DEV-2.md) | Review 1 on `eb18e5e` | nit | infra/langfuse/up.sh:65-68 — A different LF_VERSION on a later run is silently ignored (the old clone and .env are reused). | fixed; both reviews passed on `478e131` |
| [DEV-2](DEV-2.md) | Review 1 on `9b4f58d` | nit | infra/langfuse/.gitignore:1 — The comment still names LF_DIR (now --dir), and lf-local.partial/ and .env.tmp are not ignored. | noted; did not block |
| [DEV-2](DEV-2.md) | Review 2 on `478e131` | nit | infra/langfuse/up.sh:170-172 — Both count pipelines suppress rendering errors. Two empty renders produce equal zero counts and allow startup without verifying any bindings. The host pattern also uses unescaped dots and lacks an end anchor. | noted; did not block |
| [DEV-2](DEV-2.md) | Review 2 on `478e131` | nit | infra/langfuse/README.md:115-117 — The ownership guidance omits the directories containing the authorized scripts and the targets of executable symlinks. File ownership alone does not prevent replacement through a writable parent. | noted; did not block |
| [DEV-2](DEV-2.md) | Review 2 on `478e131` | nit | infra/langfuse/up.sh:182-189 — The announced ten-minute wait can take about twenty minutes when every request consumes its five-second timeout and then sleeps for five seconds. | noted; did not block |
| [DEV-3](DEV-3.md) | Review 1 on `fc49380` | nit | tools/langfuse-test/src/lib/env/env.ts:12-15 — Only LANGFUSE_* is dropped from the shell. If the settings file has no GEMINI_API_KEY, a shell GEMINI_API_KEY is used for paid calls, although README.md:8 says scripts read only that file. | noted; did not block |
| [DEV-3](DEV-3.md) | Review 1 on `fc49380` | nit | tools/langfuse-test/src/lib/prompts/isSamePrompt.ts:10 — Labels must match exactly, so after a version is given another label (e.g. "production") in Langfuse, the next sync-prompts creates a new version of an unchanged file, and it lacks that label. | noted; did not block |
| [DEV-3](DEV-3.md) | Review 1 on `fc49380` | nit | tools/langfuse-test/src/lib/prompts/findLatestPrompt.ts:14 — The /404\|not ?found/i fallback also matches "ENOTFOUND", so a DNS error reads as "prompt does not exist". | noted; did not block |
| [DEV-3](DEV-3.md) | Review 1 on `fc49380` | nit | tools/langfuse-test/src/lib/observe/runScript.ts:10 — A failed flush rejects shutdown() unhandled and prints a Node crash dump (exit code is still 1). | noted; did not block |
| [DEV-3](DEV-3.md) | Review 2 on `fc49380` | nit | tools/langfuse-test/README.md:16 — Copying the settings example verbatim and replacing the placeholder leaves the inline comment in the Gemini key. Confirmed with readEnvFile on the example. | noted; did not block |
| [DEV-3](DEV-3.md) | Review 2 on `fc49380` | nit | tools/langfuse-test/src/lib/output/mediaField.ts:5 — A value such as 10MiB parses as NaN, so the size check on line 9 always permits upload. | noted; did not block |
| [DEV-3](DEV-3.md) | Review 2 on `fc49380` | nit | tsconfig.json:9 — The new exclude array replaces Expo's defaults. TypeScript now includes eligible files under android and ios and the Babel, Metro and Jest config files when present. | noted; did not block |
| pull request | Final review on `478e131` | nit | tsconfig.json:9 — the new `exclude` replaces the list from `expo/tsconfig.base` (`babel.config.js`, `metro.config.js`, `jest.config.js`, `android`, `ios`). None of those exist today, so typecheck passes, but the first one added will be type-checked. | noted; did not block |
| pull request | Final review on `478e131` | nit | tools/langfuse-test/README.md:16 — `GEMINI_API_KEY=...            # needed from step 3 on`: `readEnvFile` does not strip a trailing comment, so a copied line gives a key that ends in the comment. | noted; did not block |
| pull request | Final review on `478e131` | nit | tools/langfuse-test/src/lib/env/env.ts:12 — only `LANGFUSE_*` is dropped from the shell, so a shell `GEMINI_API_KEY` is used for paid calls when the settings file has none, although the README says the scripts read only that file. | noted; did not block |
| pull request | Final review on `478e131` | nit | tools/langfuse-test/src/lib/output/mediaField.ts:5 — `LF_MEDIA_MAX_BYTES=10MiB` parses to NaN and `bytes > NaN` is false, so every video is uploaded. | noted; did not block |
| pull request | Final review on `478e131` | nit | infra/langfuse/README.md:115 — ownership is required for the script copies and `/usr/local/bin` only; a parent folder writable by `swe3` (or a `docker` symlink target) would allow a swap. | noted; did not block |
| pull request | Final review on `478e131` | nit | infra/langfuse/up.sh:170 — the port check compares two `grep -c` counts; it relies on the earlier `config --quiet` and the two `grep -q` lines to rule out 0 = 0. | noted; did not block |

## Pull request

| Step | Commit | Result |
|---|---|---|
| Codex build and test | [`478e131`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/478e131bed621e036ef55b20c6cc604ab473c703) | PASS |
| Final review | [`478e131`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/478e131bed621e036ef55b20c6cc604ab473c703) | PASS |

Anything after these results, and the merge, is on the pull request and in Jira.
