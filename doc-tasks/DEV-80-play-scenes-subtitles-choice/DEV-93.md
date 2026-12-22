<!-- devloop-doc story=DEV-80 task=DEV-93 -->
# DEV-93 · The rule that picks the next scene, as a pure function with unit tests in CI

Story: [DEV-80](README.md) · Jira: DEV-93

| Item | Value |
|---|---|
| Type | Task |
| Result | done, the reviews passed on `eb338e4` |
| Fix rounds | 0 |
| Commits | [`6e8dfab...eb338e4`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/6e8dfab6c8059884c71815a77c82d57d95167161...eb338e494cb89f720ef92d36d45998b82635ece7) |
| Lane | normal |
| Developer | Claude Opus 5.6 medium |
| Review | GPT-6.3-Astra medium |
| Filter | Claude Sonnet 5.6 low |

## What changed

<!-- what-changed:start -->
Added `tools/tauri-player/src/nextSceneId.ts`: `nextSceneId(scene, pickedChoiceId?)` returns the scene of
the picked choice, otherwise the default, otherwise `undefined`, which means the story has ended. A pick
that the scene does not have counts as no pick. The file also holds the scene types of `story.json`. The
folder got a `test` script (`node --test`, no test framework) and the CI `test` job runs it; Node needs the
`.ts` ending in imports, so `tsconfig.json` allows it. `@types/node` is a new dev dependency: without it the
typecheck of a test file passes only next to the root install. The README names the new check.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review | Filter |
|---|---|---|---|
| 1 | [`eb338e4`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/eb338e494cb89f720ef92d36d45998b82635ece7) | PASS | PASS |

## Review reports

### Round 1 · Review: DEV-93 — PASS

The function selects the picked destination, falls back to the default for an absent or unknown choice, and returns undefined when neither applies. The sample generator's scene data gave the expected results.

Commits: 6e8dfab..eb338e4 · Checks: player npm ci, typecheck, 6 unit tests and Vite build passed. All 10 sample tests, root typecheck, 13 Jest tests and both Expo builds passed.

#### Findings
None. In temporary copies, reversing choice precedence and removing the fallback each failed the intended tests. The Node type declarations support the test imports. Disabling allowImportingTsExtensions reproduced TS5097 on the direct TypeScript import.

The CI test job runs npm test in the player directory. I verified the command locally. Hosted CI awaits the pull request. The page and root checks are unchanged. The updated lock file is tracked, build outputs are ignored and the working tree stayed clean. No private document link or server details appeared in the changes or commit message.

### Round 1 · Filter: DEV-93 — PASS

The review has no blockers and no nits; kept 0, dropped 0.

Commits: 6e8dfab..eb338e4  ·  Review: PASS

#### Findings
None. The review shows the project checks passing on this commit; the hosted CI run awaits the pull request, and CI uses Node 26, which the folder's engines field asks for. The diff and commit message show no breach of the owner notes: English only, no private document link, no server details and no build output. The lock file change is committed and App.tsx is unchanged.

#### Dropped
None.
