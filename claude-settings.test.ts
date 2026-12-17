// The project's Claude Code settings must enable exactly the pstack and egm plugins,
// each from a marketplace pinned to a fixed commit, and nothing else.
// require, not a default import: a default import could pick a nested "default" value
// (with "__esModule": true) and miss forbidden keys at the top level.
const settings = require('./.claude/settings.json');

test('.claude/settings.json holds only the two pinned marketplaces and two plugins', () => {
  expect(settings).toStrictEqual({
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
