// The project's Claude Code settings must enable exactly the pstack and egm plugins,
// each from a marketplace pinned to a fixed commit, and deny the Langfuse MCP write tools.
// require, not a default import: a default import could pick a nested "default" value
// (with "__esModule": true) and miss forbidden keys at the top level.
const settings = require('./.claude/settings.json');

const LANGFUSE_TOOL = /^mcp__langfuse__[A-Za-z*]+$/;
// Read-only tools of the Langfuse MCP server that no deny rule may catch.
const LANGFUSE_READ_TOOLS = ['getObservation', 'listScores', 'queryMetrics', 'testExternalMediaStorage'];
// One write tool of the same server per deny rule; each must be caught.
const LANGFUSE_WRITE_TOOLS = [
  'addDashboardPlacement', 'attachEvaluatorToEvaluationRule', 'batchCreateScores',
  'configureExternalMediaStorage', 'convertDashboardPlacement', 'createScore', 'deleteDatasetRun',
  'detachEvaluatorFromEvaluationRule', 'runBatchEvaluation', 'saveDashboardWidget',
  'setDefaultEvaluationModel', 'submitFeedback', 'testEvaluator', 'updateScoreConfig',
  'upsertDatasetItem',
];

// A deny rule's tool name is a glob that must match the whole name.
const matchesRule = (rule: string, tool: string) =>
  new RegExp(`^${rule.split('*').join('.*')}$`).test(`mcp__langfuse__${tool}`);

test('.claude/settings.json holds only the two pinned marketplaces, two plugins and permissions', () => {
  const { permissions, ...rest } = settings;
  expect(Object.keys(permissions)).toStrictEqual(['deny']);
  expect(rest).toStrictEqual({
    extraKnownMarketplaces: {
      'cursor-plugins': {
        source: {
          source: 'github',
          repo: 'cursor/plugins',
          ref: 'aa9d1dfec8a1e0a24e6cd71fb4f85d8ce66e75cb',
        },
      },
      egm: {
        source: {
          source: 'github',
          repo: 'google/elephant-goldfish-model',
          ref: '95a088f4348798a1e0053d026d27d9b4b81ec613',
        },
      },
    },
    enabledPlugins: {
      'pstack@cursor-plugins': true,
      'egm@egm': true,
    },
  });
});

test('the deny rules name only Langfuse MCP tools, once each, catch its write tools and spare its read tools', () => {
  const deny: string[] = settings.permissions.deny;
  expect(deny.length).toBeGreaterThan(0);
  expect(deny.filter((rule) => !LANGFUSE_TOOL.test(rule))).toStrictEqual([]);
  expect(new Set(deny).size).toBe(deny.length);
  const caught = LANGFUSE_READ_TOOLS.filter((tool) => deny.some((rule) => matchesRule(rule, tool)));
  expect(caught).toStrictEqual([]);
  const missed = LANGFUSE_WRITE_TOOLS.filter((tool) => !deny.some((rule) => matchesRule(rule, tool)));
  expect(missed).toStrictEqual([]);
});
