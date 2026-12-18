<!-- devloop-doc story=DEV-53 task=DEV-54 -->
# DEV-54 · Look up the keeps_constraints config by name and send its ID with each score

Story: [DEV-53](README.md) · Jira: DEV-54

| Item | Value |
|---|---|
| Result | done, both reviews passed on `7f72e53` |
| Fix rounds | 0 |
| Commits | [`cf37ffe...7f72e53`](https://github.com/eunhyechoicode/devloop-rn-sandbox/compare/cf37ffe174ee095442fac3c8393d97b7d756e2b6...7f72e5369ea4d77818b42d9e91ee4b80a0e9b9f3) |
| Review 1 | Claude Sonnet 5.5 |
| Review 2 | GPT-6.3-Astra |

## What changed

<!-- what-changed:start -->
`tools/langfuse-test/src/lib/scoreConfigs/findScoreConfigId.ts` (score config API passed in, every page read via `fetchScoreConfigs`) returns a `ScoreConfigRef` for the one active, not archived, config of a name with the expected data type. A missing config is an error with the hint `npm run sync-score-configs -- --run`. Only archived configs, several active ones, or another data type are also errors that say what to do; nothing is picked silently.
`writeScore.ts` sends `configId` with each score (a string on the create request in the installed client types). Score ID, timestamp, value, data type and comment are unchanged, so a second write still updates in place. `score-run.ts` got only the change needed to compile; the full wiring is DEV-55.
<!-- what-changed:end -->

## Review history

| Round | Commit | Review 1 | Review 2 |
|---|---|---|---|
| 1 | [`7f72e53`](https://github.com/eunhyechoicode/devloop-rn-sandbox/commit/7f72e5369ea4d77818b42d9e91ee4b80a0e9b9f3) | PASS | PASS |

## Review reports

### Round 1 · Review 1: DEV-54 — PASS

The config lookup and the configId in the score body meet the acceptance, and a GET-only lookup against the local server behaved as the tests say; nits only.

Commits: cf37ffe..7f72e53  ·  Checks: tools/langfuse-test lint PASS, typecheck PASS, test PASS (74/74); GET only, no score or config written, no --run

#### Checked
- Field name: the installed client's score request (`ScoreBody`, node_modules/@langfuse/core) has `configId?: string`; writeScore sends `configId` and nothing else changed (id, traceId, observationId, name, value, dataType, comment, timestamp, environment); the updated test checks the exact body, and two writes still carry the same id and timestamp.
- Lookup rules (findScoreConfigId.ts): exact, case-sensitive name match; the one active config with the expected data type gives its ID; none → "not found in Langfuse; run npm run sync-score-configs -- --run" (names the config); only archived → error; several active → error; other type → error. Mixed cases by reading and running: one active BOOLEAN plus archived ones → that ID (tested, also across pages); one active BOOLEAN plus an active config of another type → "2 active configs have this name" (the count error, correct but not tested); one active NUMERIC plus an archived BOOLEAN → the data type error.
- GET-only run on the local server: keeps_constraints (BOOLEAN) → found, ID returned (printed only its length); human_quality NUMERIC → found; human_quality asked as BOOLEAN → "data type is NUMERIC in Langfuse, expected BOOLEAN"; `Human_Quality` → "not found ... run npm run sync-score-configs -- --run".
- score-run.ts: with --run the lookup runs before the loop, so a failed lookup writes no score; in dry run nothing is looked up (as the task said). The change is the smallest that compiles (3 added lines plus the call).
- No new dependency; no server-side ID, tracker link or non-English text in the diff. Budget 55 added, 7 removed (about 69 reported, under 90).

#### Findings
- [nit] tools/langfuse-test/src/lib/scoreConfigs/findScoreConfigId.test.ts:15 — add two cases: one active BOOLEAN plus an active NUMERIC of the same name (expects the "2 active configs" error), and a name differing only in case (expects "not found"); both behave correctly today, they only pin it.
- [nit] tools/langfuse-test/src/score-run.ts:28 — in a dry run the config is not looked up, so a dry run can say "nothing written" and look fine while --run would stop on a missing config; if the next task wants a warning, a dry-run lookup is a GET only. Not needed for this task.
- [nit] tools/langfuse-test/src/score-run.ts:28 — `write ? (await ...).id : ""` uses an empty string as "no config"; fine as the value is never sent in a dry run, but `undefined` would say so more plainly.

### Round 1 · Review 2: DEV-54 — PASS

The lookup rejects ambiguous or invalid configs before the first score write. The payload is valid. A successful rewrite links the existing logical score. The next task needs to verify the link because an old score can already satisfy the count.

#### Checks

- Reviewed cf37ffe174ee095442fac3c8393d97b7d756e2b6..7f72e5369ea4d77818b42d9e91ee4b80a0e9b9f3 and review 1. Clean tree and git diff --check passed. The only new score field is configId. The fixed ID and timestamp, trace and observation IDs, value, data type, comment and optional environment are unchanged.
- Root npm test passed 2/2 with a Watchman recrawl warning. npm run build exported Android and iOS. npm run typecheck passed.
- In tools/langfuse-test, npm run lint and npm run typecheck passed. npm test passed 74/74. Four extra offline lookup checks passed, including mixed types on separate pages, archived matches and case sensitivity.
- Checked the installed SDK routes and Langfuse v4.98.0 source by GET. No Langfuse calls, live rewrites or model calls. Server behavior below is based on source.

#### Langfuse 4.98.0

1. **BOOLEAN payload.** The [ingestion schema](https://github.com/langfuse/langfuse/blob/v4.98.0/packages/shared/src/server/ingestion/types.ts#L664-L673) accepts numeric 0 or 1 with dataType BOOLEAN and a string configId. The [config value check](https://github.com/langfuse/langfuse/blob/v4.98.0/packages/shared/src/features/scores/interfaces/ingestion/validation.ts#L82-L90) agrees. The worker [uses the config name](https://github.com/langfuse/langfuse/blob/v4.98.0/packages/shared/src/server/ingestion/validateAndInflateScore.ts#L36-L67) and [derives stringValue](https://github.com/langfuse/langfuse/blob/v4.98.0/packages/shared/src/server/ingestion/validateAndInflateScore.ts#L99-L121) as False or True. The client can omit stringValue.

2. **Rewriting an existing score.** The [queue](https://github.com/langfuse/langfuse/blob/v4.98.0/worker/src/queues/ingestionQueue.ts#L196-L202) orders files by upload time. The [worker](https://github.com/langfuse/langfuse/blob/v4.98.0/worker/src/services/IngestionService/index.ts#L633-L696) preserves arrival order for timestamp ties and maps configId to config_id. It [merges the existing row first](https://github.com/langfuse/langfuse/blob/v4.98.0/worker/src/services/IngestionService/index.ts#L1143-L1164). The [immutable fields](https://github.com/langfuse/langfuse/blob/v4.98.0/worker/src/services/IngestionService/index.ts#L140-L147) exclude config_id, so the new value wins. The merge assigns a [fresh event_ts](https://github.com/langfuse/langfuse/blob/v4.98.0/worker/src/services/IngestionService/index.ts#L1242-L1248). ClickHouse [stores versions](https://github.com/langfuse/langfuse/blob/v4.98.0/packages/shared/clickhouse/migrations/canonical/0003_scores.up.sql#L22-L34) under project, date, name and score ID. The supplied name matches the config, and the date and ID stay fixed. Older physical rows can coexist until background merging. By default the [v3 query](https://github.com/langfuse/langfuse/blob/v4.98.0/packages/shared/src/server/repositories/scores.ts#L3478-L3505) returns one row per project and ID with the latest event_ts for equal timestamps. A pending or rejected rewrite can leave the old row visible. Projects explicitly [configured to skip deduplication](https://github.com/langfuse/langfuse/blob/v4.98.0/packages/shared/src/env.ts#L881-L893) may expose multiple versions before merging. This option defaults to empty.

3. **Rejections.** The [batch endpoint](https://github.com/langfuse/langfuse/blob/v4.98.0/web/src/pages/api/public/scores/index.ts#L61-L77) returns 207 with per-event errors or 202 Accepted after [validation and queueing](https://github.com/langfuse/langfuse/blob/v4.98.0/packages/shared/src/server/ingestion/processEventBatch.ts#L107-L166). writeScore handles reported rejections. The worker resolves the config in the project and [checks type, archive status and value](https://github.com/langfuse/langfuse/blob/v4.98.0/packages/shared/src/server/ingestion/validateAndInflateScore.ts#L206-L251) asynchronously. Expected invalid or missing configs are [logged and dropped](https://github.com/langfuse/langfuse/blob/v4.98.0/worker/src/services/IngestionService/index.ts#L713-L735). The caller gets no later rejection. The [worker can retain the old score](https://github.com/langfuse/langfuse/blob/v4.98.0/worker/src/services/IngestionService/index.ts#L765-L792). I exercised verifyScores offline. A missing score failed, while both a single old unlinked score and a linked score passed. This is the scheduled read-back work.

4. **Read-back.** The installed client sends scores.getMany to GET /api/public/v3/scores. Request fields: "subject,details" with the existing comma-separated traceId, name, limit and cursor. The [response mapper](https://github.com/langfuse/langfuse/blob/v4.98.0/packages/shared/src/server/repositories/scores.ts#L3589-L3605) includes top-level score.configId in details. The [schema](https://github.com/langfuse/langfuse/blob/v4.98.0/packages/shared/src/features/scores/interfaces/api/v3/schemas.ts#L36-L62) allows null or absent configId and returns BOOLEAN value as a boolean. Keep all same-name rows, require exactly one per observation, then check the deterministic score ID and the expected configId. Poll through missing, null or wrong IDs. Avoid filtering the request by configId because the [filter runs before deduplication](https://github.com/langfuse/langfuse/blob/v4.98.0/packages/shared/src/server/repositories/scores.ts#L3497-L3504) and can hide conflicting rows or expose an older matching version. A matching link verifies the desired state. It cannot alone prove a fresh write when the prior score was already linked.

#### Findings

- [nit] tools/langfuse-test/src/lib/scoreConfigs/findScoreConfigId.ts:14 — The lookup and ScoreConfigRef accept any string for the name. The entry script correctly passes ScoreName.KeepsConstraints. Typing both names as ScoreName, as scoreId does, would catch typos at compile time.
