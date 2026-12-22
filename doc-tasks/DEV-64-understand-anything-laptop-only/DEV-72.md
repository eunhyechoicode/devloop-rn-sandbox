<!-- devloop-doc story=DEV-64 task=DEV-72 -->
# DEV-72 · Ignore .ua/ in .gitignore

Story: [DEV-64](README.md) · Jira: DEV-72

| Item | Value |
|---|---|
| Type | Task |
| Result | done, the reviews passed on `c5dbbff` |
| Fix rounds | 0 |
| Commits | [`daba437...c5dbbff`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/daba437c44ca96f5e2b5b42cfc0e8a583a564113...c5dbbff602857b2c521c4531ad67f7be45516c0c) |
| Lane | normal |
| Developer | Claude Opus 5.5 medium |
| Review | GPT-6.3-Astra medium |
| Filter | Claude Sonnet 5.5 low |

## What changed

<!-- what-changed:start -->
Added a block at the end of the root `.gitignore`: `# Understand-Anything (local)`, a comment that
it is the plugin's graph folder written on a person's laptop, and the entry `.ua/`. The plugin
writes its knowledge graph there inside a clone; it must never be committed.
Only `.gitignore` changed. The proof is `git check-ignore .ua/knowledge-graph.json`, not a test.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review | Filter |
|---|---|---|---|
| 1 | [`c5dbbff`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/c5dbbff602857b2c521c4531ad67f7be45516c0c) | PASS | PASS |

## Review reports

### Round 1 · Review: DEV-72 — PASS

Only .gitignore changed. The new .ua/ rule at line 54 matches .ua/knowledge-graph.json with git check-ignore. The same check exited 1 with the base rules in a temporary repository.

Commits: daba437..c5dbbff · Checks: npm test passed (3 tests), npm run typecheck passed, EXPO_NO_DOTENV=1 npm run build passed for iOS and Android.

No .ua/ files are tracked. Claude settings are unchanged and no workflow, script or documentation was added. The checkout stayed clean. This commit has no AGENTS.md.

#### Findings
None.

### Round 1 · Filter: DEV-72 — PASS

kept 0, dropped 0 (review has no findings)

Commits: daba437..c5dbbff  ·  Review: PASS

#### Findings
None.
