<!-- devloop-doc story=DEV-138 pr=45 tasks=2 -->
# DEV-138 · Langfuse scripts: check the published ports with compose JSON and jq, and keep the shared start code once

| Item | Value |
|---|---|
| Jira | DEV-138 |
| Pull request | [#45](https://github.com/eunhyechoicode/devloop-rn-sandbox/pull/45) |
| Branch | `story/DEV-138-langfuse-scripts-port-check` |
| Base commit | [`2905d6b`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/2905d6b31519d72e69f0745d7fd72ea0b4c291b9) |
| Started | 2026-12-23 09:48:36 UTC |
| Work items | 2 |
| Team | conductor: Claude Fable 5.2 · developer: Claude Opus 5.6 medium · developer_hard: Claude Opus 5.6 xhigh · reviewer: GPT-6.3-Astra medium · reviewer_hard: GPT-6.3-Astra high · filter: Claude Sonnet 5.6 low · filter_hard: Claude Opus 5.6 medium |

## Why

The owner chose to have all nine findings of the refactoring check on main done, in three Stories. This is the last: the port check that keeps the local Langfuse private reads YAML with hand-written awk code, and three scripts hold the same start code.

## Acceptance criteria

- up.sh: port_bindings uses docker compose config --format json and jq in place of its own awk code for the YAML
- The port check fails closed: no jq, a jq error, empty output, no published port, or a port without host_ip stops the start with an error, before up -d
- The rendered config holds secrets: it is never printed or written to a file, also not in an error
- The clean environment and the fixed PATH at the start stay; a shared file needs the same owner and rights as the scripts
- The start code that up.sh, down.sh and status.sh share is kept once, in a file that the three load from their own folder; or the copies stay, with the reason, if a loaded file weakens the protection of the installed copies
- README: the need for jq, and the added file in the steps for installing
- Nothing is started, stopped or installed on a server; the running Langfuse is not touched; the real .env is not read or printed
- Tests with made-up configs, without Docker, cover: all ports on 127.0.0.1, one port on all interfaces, one on another address, no ports, IPv6, broken JSON, and jq missing
- For the present compose file the result is the same as before
- All present checks pass; CI test passes

## Work items

| Key | Type | Summary | Done by | Last commit | Fix rounds | Review | Filter |
|---|---|---|---|---|---|---|---|
| [DEV-145](DEV-145.md) | Task | Langfuse scripts: check the published ports with compose JSON and jq, with tests that need no Docker | AI, hard lane | [`2f50881`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/2f50881963464293e266733686f8e24953d16ed7) | 1 | PASS | PASS |
| [DEV-146](DEV-146.md) | Task | Langfuse scripts: keep the shared start code of up.sh, down.sh and status.sh once, or keep the copies with the reason | AI, hard lane | [`6f921bd`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/6f921bd57567e0ee44baadba767afcf2bb807d96) | 0 | FAIL | PASS |

## Found in review

| Where | Review | Severity | Finding | Outcome |
|---|---|---|---|---|
| [DEV-145](DEV-145.md) | Filter on `54f9ba3` | blocker | infra/langfuse/up.sh:176 — When Compose cannot render the config, its own error text goes to the caller and can quote a value from `.env`, also a secret. | fixed; the reviews passed on `2f50881` |
| [DEV-146](DEV-146.md) | Review on `6f921bd` | blocker | infra/langfuse/up.sh:31, infra/langfuse/down.sh:24 and infra/langfuse/status.sh:24 — Each script sources account-env.sh beside the invocation path. In a scratch directory I kept a file symlink pointing to the same script throughout and placed a harmless marker helper beside the link. All three ba... | not kept by the filter; its report says why |

## Pull request

The build and test, the acceptance review and the merge happen on the pull request after this page is written; their results are on the pull request and in Jira.
