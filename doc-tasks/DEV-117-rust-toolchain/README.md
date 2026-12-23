<!-- devloop-doc story=DEV-117 pr=37 tasks=1 -->
# DEV-117 · Pin Rust for rustup too: add rust-toolchain.toml

| Item | Value |
|---|---|
| Jira | DEV-117 |
| Pull request | [#37](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/37) |
| Branch | `story/DEV-117-rust-toolchain` |
| Base commit | [`78060ed`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/78060ed3f7c7c482fdaa6907e28b2b342778daa2) |
| Started | 2026-12-23 03:48:50 UTC |
| Work items | 1 |
| Team | conductor: Claude Fable 5.2 · developer: Claude Opus 5.6 medium · developer_hard: Claude Opus 5.6 xhigh · reviewer: GPT-6.3-Astra medium · reviewer_hard: GPT-6.3-Astra high · filter: Claude Sonnet 5.6 low · filter_hard: Claude Opus 5.6 medium |

## Why

.tool-versions pins Rust 1.100.1, but only mise reads it. A machine that has only rustup uses its default version, so an update there would silently leave the pinned version.

## Acceptance criteria

- rust-toolchain.toml in the repository root: channel 1.100.1, components rustfmt and clippy
- .tool-versions keeps its rust line
- CI job test: one step fails with a clear message when the two files name different Rust versions; the Rust set-up step still works and Rust is installed once, not twice; no new job, no third-party action, no change of required checks
- README says which program reads which file and that both change together
- No change to the Rust or Python version, the Rust code or its dependencies; clippy and rustfmt are not run as a new CI check
- In the repository folder on the dev server, rustup show active-toolchain names 1.100.1 and says that rust-toolchain.toml chose it
- CI test passes, and its log shows Rust 1.100.1 and all Rust tests (25 when the Story was written, 29 since DEV-118)

## Work items

| Key | Type | Summary | Done by | Last commit | Fix rounds | Review | Filter |
|---|---|---|---|---|---|---|---|
| [DEV-122](DEV-122.md) | Task | Add rust-toolchain.toml, a CI step that compares it with .tool-versions, and the README lines | AI, normal lane | [`a0c8ad5`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/a0c8ad53b6a8df4483e2c0209f1e6b2c740eb29d) | 0 | FAIL | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-122](DEV-122.md) | Review on `a0c8ad5` | blocker | .github/workflows/ci.yml:59 — I ran the actual comparison in Bash against temporary copies. Plain matches, mismatches and trailing comments behaved correctly. Indenting the channel line caused a false mismatch. With mise at 1.100.1, `channel = '1.100.2' # previously "1.100.1"` passed because awk... | not kept by the filter; its report says why |

## Pull request

The build and test, the acceptance review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
