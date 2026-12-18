<!-- devloop-doc story=DEV-42 task=DEV-44 -->
# DEV-44 · T2 Root app leftovers: remove the web target and dead config, one Node version

Story: [DEV-42](README.md) · Jira: DEV-44

| Item | Value |
|---|---|
| Result | done, both reviews passed on `8536dfc` |
| Fix rounds | 0 |
| Commits | [`a9862ed...8536dfc`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/a9862edfabdd6f45b3e67aa07ea42901a4ef8f01...8536dfcf2cd9ec943f362b1a337da8812e5c54ea) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
The root app loses what could not work or was not used. That is the `web` script (`package.json`), the `web` block (`app.json`), `assets/favicon.png` and the unreferenced `assets/splash-icon.png`. It also loses three `tsconfig.json` excludes for files that do not exist.
Both `package.json` files state `engines.node` `>=26`, the version CI tests; CI was already on 26 and is unchanged. Both lock files were synced with `npm install --package-lock-only`.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`8536dfc`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/8536dfcf2cd9ec943f362b1a337da8812e5c54ea) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-44 — PASS

The web target, the two unused images and the three stale tsconfig excludes are gone; Node >=26 is the same in both packages and matches CI; no findings against the task.

Commits: a9862ed..8536dfc  ·  Checks: on a clean `git archive` copy of the head: `npm ci` PASS in both packages (so both lock files are in sync); root typecheck PASS, test PASS (2/2), build PASS (iOS and Android export); tool lint PASS, typecheck PASS, test PASS (52/52)

#### Checked
- Diff: 8 files, 8 added, 9 removed plus the two deleted PNGs. Only package.json (both), their lock files, app.json, tsconfig.json and the two images changed; App.tsx, tool source, infra scripts, doc-tasks, CI and READMEs are untouched.
- Removed: `web` script, the `web` block in app.json (still valid JSON; the remaining asset paths all exist), assets/favicon.png, assets/splash-icon.png, and the babel/metro/jest excludes (node_modules, android, ios and tools stay).
- Node: `engines.node` is ">=26" in both package.json files; the tool lock moved from ">=22" to ">=26" and the root lock gained the same engines entry; no other lock change. CI uses `node-version: 26`, consistent.
- Search of all tracked files (outside and inside doc-tasks) for favicon, splash, `web`, react-native-web, react-dom, `expo start --web`: no hits.
- No model calls, no Langfuse access.

#### Findings
- [nit] package.json:27 — ">=26" is a lower bound only while CI tests exactly 26; fine for now, but a later Node 27 is untested until CI lists it.

### Round 1 · Review 2: DEV-44 — PASS

Expo kept the same mobile configuration and JavaScript bundles. TypeScript checked the same 643 files.

Reviewed a9862edfabdd6f45b3e67aa07ea42901a4ef8f01..8536dfcf2cd9ec943f362b1a337da8812e5c54ea. Eight files changed, with two image deletions. No blockers.

#### Checks
- Node 26.15.0, npm 11.21.3. Fresh offline npm ci passed in both packages. Both manifests and lockfiles specify >=26 and CI selects 26. The range specifies the minimum supported version. Only Node 26 was tested.
- Root npm test passed 2/2, npm run typecheck passed and npm run build exported both iOS and Android. Tool lint and typecheck passed and npm test passed 52/52. git diff --check passed and the checkout stayed clean.
- Compared expo config --type public and --type introspect at base and head. After accounting for checkout paths, the sole change was removal of web.favicon. Both resolved to iOS and Android. All four remaining icon paths exist. The native splash storyboard and theme remained unchanged. Neither version configured a splash image. The installed Expo favicon helper returns null when the setting is absent.
- Both standard exports succeeded without missing-image warnings or a new fallback. Both produced the same bundle names, module counts and metadata. Raw Hermes files embed changing temporary paths. A second comparison using --no-bytecode --dump-assetmap showed byte-identical JavaScript, asset maps and metadata across both commits.
- Compared tsc --noEmit --listFilesOnly at both commits after normalizing checkout paths. The input lists matched exactly. The only project files were App.tsx, App.test.tsx, claude-settings.test.ts and index.ts.
- No stale documentation or asset references found. No app source, tool source, infra scripts, task records or lint changes. No model calls or Langfuse access.

#### Findings
No new findings. Verification covered Expo export and configuration introspection. It did not include launching a native app on a device.
