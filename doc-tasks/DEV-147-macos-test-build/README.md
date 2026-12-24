<!-- devloop-doc story=DEV-147 pr=46 tasks=3 -->
# DEV-147 · Tauri player: build the macOS test app in CI, with an ad-hoc signature, and keep it as a download of the run

| Item | Value |
|---|---|
| Jira | DEV-147 |
| Pull request | [#46](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/46) |
| Branch | `story/DEV-147-macos-test-build` |
| Base commit | [`06e9c9d`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/06e9c9db039f1a7eb71b51186af16ac431c044a8) |
| Started | 2026-12-24 04:58:04 UTC |
| Work items | 3 |
| Team | conductor: Claude Fable 5.2 · developer: Claude Opus 5.6 medium · developer_hard: Claude Opus 5.6 xhigh · reviewer: GPT-6.3-Astra medium · reviewer_hard: GPT-6.3-Astra high · filter: Claude Sonnet 5.6 low · filter_hard: Claude Opus 5.6 medium |

## Why

The owner asked on 2026-12-24 for the macOS test build of the Tauri player to be made by CI, and later that day for a DMG next to the zip. It is for testing only: there is no Apple Developer account, so the app gets an ad-hoc signature and is neither notarized nor stapled.

## Acceptance criteria

- A macOS build in GitHub Actions, apart from the job test, which stays as it is: on a GitHub-hosted Apple Silicon runner, with permissions contents: read and no secrets
- It runs for pull requests and pushes to main that touch tools/tauri-player/, the Rust version files or the workflow itself, and by hand (workflow_dispatch)
- It uses the Node version of the present CI and the Rust version of rust-toolchain.toml, installs with npm ci, and builds the app and the DMG in one build with the ad-hoc identity (--bundles app,dmg)
- It fails when codesign --verify --deep --strict fails, when the signature is not ad-hoc, or when the app is not arm64; checked for the app itself and for the app inside the mounted DMG
- Zip: it packs the app with ditto -c -k --keepParent
- DMG: the one that Tauri makes; it holds the app and a link to Applications; a plain window is fine
- It uploads the zip and the DMG as two separate artifacts of the run; the names say version, architecture and short commit; kept for 14 days
- README, section Tauri player: where to download the zip or the DMG, both Apple Silicon only; how to install from the DMG; not notarized, blocked at first from the zip and the DMG alike, and how Open Anyway allows it; no file picker yet, with the open -n --env YOUSTORY_FILE command and the path of the app after an installation from the DMG
- Not done: notarizing, stapling, a certificate, an Apple account or a secret; a GitHub Release or an Intel build; a change of the app's code or behaviour; making the new job a required check
- The new job passes on the pull request itself, and its run has the zip and the DMG
- Downloaded from that run and opened on a Mac, the zip and the DMG each give an arm64, ad-hoc signed app that still passes codesign --verify --deep --strict, and the DMG shows the link to Applications; if nobody starts the app from them, the report says so
- All present checks pass; CI test passes unchanged

## Work items

| Key | Type | Summary | Done by | Last commit | Fix rounds | Review | Filter |
|---|---|---|---|---|---|---|---|
| [DEV-149](DEV-149.md) | Task | Tauri player: a GitHub Actions workflow that builds the macOS app with an ad-hoc signature, checks it and uploads the zip | AI, hard lane | [`398786d`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/398786de1048c9138436b227d9bda9d94baa3d46) | 0 | PASS | PASS |
| [DEV-150](DEV-150.md) | Task | README, Tauri player: where to download the macOS test build and how to open it | AI, normal lane | [`a6075e0`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/a6075e076f299fdf45be67d2ae4c551e1dd66381) | 0 | PASS | PASS |
| [DEV-151](DEV-151.md) | Bug | README, Tauri player: the sentence that unzip breaks the app's signature is not true for the zip of the CI run | AI, normal lane | [`362e9f5`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/362e9f55910d696e7b4acd63e12f20c9130e09a7) | 0 | PASS | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-150](DEV-150.md) | Review on `a6075e0` | nit | README.md:308–310 — The workflow named CI runs no Tauri build, as stated. Say “The Linux workflow ‘CI’” to make clear that this sentence applies only to that workflow. The next sentence correctly identifies the separate macOS build. | noted; did not block |
| pull request | Build and test on `ab2467d` | nit | README.md:227 — The claim that `unzip` breaks the app's signature did not hold for this run's zip. I extracted it in two fresh folders with the system UnZip 6.00 on macOS 27.2.1, once with quiet output and once with plain `unzip`. After each extraction, `codesign --verify --deep --strict` exited... | noted; did not block |

## Pull request

| Step | Commit | Result |
|---|---|---|
| Build and test | [`ab2467d`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/ab2467d0b5ea0104cf893d17c1da1c9408fb25a5) | PASS |
| Acceptance review | [`ab2467d`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/ab2467d0b5ea0104cf893d17c1da1c9408fb25a5) | FAIL |

Anything after these results, and the merge, is on the pull request and in Jira.
