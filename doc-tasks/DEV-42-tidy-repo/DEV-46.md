<!-- devloop-doc story=DEV-42 task=DEV-46 -->
# DEV-46 · T4 shellcheck in CI for the infra scripts

Story: [DEV-42](README.md) · Jira: DEV-46

| Item | Value |
|---|---|
| Result | done, both reviews passed on `57f34e9` |
| Fix rounds | 0 |
| Commits | [`b3de1a9...57f34e9`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/b3de1a9bda1aec01e9d880e1d06eeaf9d48ed69a...57f34e93db48ceac3bf1d3f055f84b7e0b96ee75) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
`.github/workflows/ci.yml` runs the runner image's shellcheck on `infra/langfuse/*.sh` right after checkout, and a finding fails the job. Locally, shellcheck 0.12.0 found two issues in `up.sh`, with no behaviour change. SC2016 (the `sed` that matches `${LANGFUSE_AI_GATEWAY_PORT}` literally) is disabled for that command, with the reason on the line above. SC2034 (the unused health-wait loop counter) is fixed by naming the counter `_`.
The `up.sh` header no longer names an outside document. The scripts stay self-contained on purpose. `doc-tasks/dev-9-score-comparison-runs` was renamed to the upper-case form with `git mv`.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`57f34e9`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/57f34e93db48ceac3bf1d3f055f84b7e0b96ee75) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-46 — PASS

CI now runs shellcheck on the infra scripts and fails the job on a finding, the last internal-document reference is gone, and the rename is clean; shellcheck itself could not be run here.

Commits: b3de1a9..57f34e9  ·  Checks: bash -n PASS on up.sh, down.sh, status.sh; shellcheck NOT RUN (not installed on this machine; I did not install software); the tool and root checks were not re-run (no source change in the diff)

#### Checked
- Diff: 7 added, 3 removed, 5 renames (all R100); only ci.yml, up.sh, doc-tasks/README.md and the renamed folder changed. No tool source, root app, other records or other scripts touched.
- CI: the step `shellcheck --version && shellcheck infra/langfuse/*.sh` is a plain `run:` step (no `|| true`, no `continue-on-error`), so a finding fails the job; it uses the runner image's shellcheck, no third-party action, and the glob covers all three scripts.
- up.sh: the `# shellcheck disable=SC2016` sits directly above the one `sed ... > compose.local.yml` command and has the reason above it; it covers only that command (the `grep -q` lines after it are not covered). The loop `for _ in $(seq 1 120)` still runs 120 times; nothing in the three scripts reads `attempt` (grep: no hit) or `$_`.
- up.sh:4 now reads "Uses the upstream Docker Compose setup, with two local changes so the stack stays private". Search of every tracked file (doc-tasks included) for multimodal, confluence, "section N": no hit.
- Rename: the blob hash of each of the five pages is identical before and after; every link in doc-tasks/README.md resolves; no remaining reference to `dev-9-score-comparison-runs` except the branch name inside the record, which is content and stays.

#### Findings
- [nit] .github/workflows/ci.yml:17 — the developer's shellcheck 0.12.0 is clean, but the runner's shellcheck may be an older version with different checks; the first CI run is the real test, so look at it and, if it reports something new, fix or disable that line with a reason.
- [nit] .github/workflows/ci.yml:16 — the shellcheck step runs before setup-node and `npm ci`; fine and fast, but a failure there hides the Node results of the same run. Acceptable; no change needed.

### Round 1 · Review 2: DEV-46 — PASS

ShellCheck 0.11.0 and 0.12.0 passed all three scripts. The isolated behavior checks passed.

Reviewed b3de1a9bda1aec01e9d880e1d06eeaf9d48ed69a..57f34e93db48ceac3bf1d3f055f84b7e0b96ee75. Seven additions, three deletions and five content-identical renames.

#### Checks
- GitHub's [runner list](https://github.com/actions/runner-images/blob/main/README.md) identifies ubuntu-latest as Ubuntu 26.04. Its [software inventory](https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2604-Readme.md) lists ShellCheck 0.11.0-2. I tested the corresponding upstream version 0.11.0 and 0.12.0 locally on macOS ARM64. The hosted job itself remains unobserved.
- Verified both upstream release archives against the published SHA-256 digests. Ran the exact CI command `shellcheck --version && shellcheck infra/langfuse/*.sh` with each binary in a scratch directory. Both exited 0 with zero findings. Both reported SC2016 and SC2034 on the base script and exited 1. The new CI step propagates a failing exit code. Removed the scratch binaries. No system packages changed.
- bash -n passed separately for down.sh, status.sh and up.sh. No infrastructure script was executed. No model calls.
- The sed expressions are unchanged. Removing only the local suppression in a stream reproduced SC2016 on both versions. In isolation the expressions added loopback bindings while preserving the literal Compose gateway port placeholder both with the shell variable unset and with it set to 7777. The directive is justified and scoped to the sed command.
- Under Bash 3.2 with strict mode, isolated loops using attempt and _ both succeeded on simulated tries 1, 57 and 120 and timed out after 120 unsuccessful tries. Bash updates _ internally, but the loop never reads its value.
- The guide citation is gone. The five renamed pages have identical blobs and all ten local index links match tracked paths with exact case. No unrelated changes.
- Root npm test passed 2/2. npm run build exported iOS and Android. npm run typecheck and git diff --check passed. The working tree stayed clean.

#### Findings
No blockers or new nits.
