// tools/agentplay/view.sh must start the pinned agentplay viewer through uvx on localhost only,
// print the laptop tunnel first, and refuse to start while port 7317 is in use.
// A fake uvx stands in for the real one, which these tests never run: the script gets a PATH
// that holds only the fake. These tests need port 7317 free on the machine that runs them.
// Node's types come with jest (@types/jest -> expect -> @types/node); tsconfig loads only jest's.
/// <reference types="node" />
import { spawnSync } from 'child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { createServer } from 'net';
import { tmpdir } from 'os';
import { join } from 'path';

const VIEW_SCRIPT = join(__dirname, 'tools', 'agentplay', 'view.sh');
const VIEWER_PORT = 7317;
const TUNNEL_OUTPUT = [
  'On your laptop, open a tunnel:',
  '  ssh -N -L 7317:127.0.0.1:7317 <user>@<host>',
  'then browse to:',
  '  http://127.0.0.1:7317',
  '',
].join('\n');

// Runs the script file itself with a PATH holding only a fake uvx, which records
// AGENTPLAY_NO_NETWORK and its arguments, one per line. uvxCall is null when uvx was not called.
const runViewScript = (args: string[]) => {
  const fakeBin = mkdtempSync(join(tmpdir(), 'agentplay-view-'));
  try {
    const callRecord = join(fakeBin, 'uvx-call');
    const fakeUvx = join(fakeBin, 'uvx');
    writeFileSync(
      fakeUvx,
      `#!/bin/sh\nprintf '%s\\n' "AGENTPLAY_NO_NETWORK=\${AGENTPLAY_NO_NETWORK-unset}" "$@" > '${callRecord}'\n`,
    );
    chmodSync(fakeUvx, 0o755);
    // NODE_ENV only because Expo's types require it in every environment.
    const env = { PATH: fakeBin, NODE_ENV: 'test' as const };
    const run = spawnSync(VIEW_SCRIPT, args, { env, encoding: 'utf8', timeout: 10_000 });
    const uvxCall = existsSync(callRecord) ? readFileSync(callRecord, 'utf8') : null;
    return { run, uvxCall };
  } finally {
    rmSync(fakeBin, { recursive: true, force: true });
  }
};

const expectedUvxCall = (since: string) =>
  [
    'AGENTPLAY_NO_NETWORK=1',
    'agentplay@0.2.6',
    'view',
    '--no-open',
    '--since',
    since,
    '--agents',
    'claude-code,codex',
    '',
  ].join('\n');

test('--since 1d starts the pinned agentplay with that value, offline, after printing the tunnel', () => {
  const { run, uvxCall } = runViewScript(['--since', '1d']);
  expect(run.error).toBeUndefined();
  expect(run.stderr).toBe('');
  expect(run.stdout).toBe(TUNNEL_OUTPUT);
  expect(uvxCall).toBe(expectedUvxCall('1d'));
  expect(run.status).toBe(0);
});

test('without arguments it starts the pinned agentplay with --since 7d', () => {
  const { run, uvxCall } = runViewScript([]);
  expect(run.error).toBeUndefined();
  expect(run.stdout).toBe(TUNNEL_OUTPUT);
  expect(uvxCall).toBe(expectedUvxCall('7d'));
  expect(run.status).toBe(0);
});

test.each([
  [['--since']],
  [['--since', '']],
  [['--since', '--port']],
  [['--since', '1d', '--since', '2d']],
  [['--since', '1d', 'extra']],
  [['--port', '8000']],
  [['1d']],
])(
  '%j prints the usage and exits non-zero without calling uvx',
  (args) => {
    const { run, uvxCall } = runViewScript(args);
    expect(run.error).toBeUndefined();
    expect(run.stderr).toMatch(/^Usage: .*view\.sh \[--since SINCE\]\n$/);
    expect(run.stdout).toBe('');
    expect(uvxCall).toBeNull();
    expect(run.status).toBe(2);
  },
);

test('while port 7317 is in use it stops with the port message and does not call uvx', async () => {
  const listener = createServer();
  await new Promise<void>((resolve, reject) => {
    listener.once('error', reject);
    listener.listen(VIEWER_PORT, '127.0.0.1', resolve);
  });
  try {
    const { run, uvxCall } = runViewScript(['--since', '1d']);
    expect(run.error).toBeUndefined();
    expect(run.stderr).toBe(
      'ERROR: something already listens on 127.0.0.1:7317 (a viewer still running?); stop it first.\n',
    );
    expect(run.stdout).toBe('');
    expect(uvxCall).toBeNull();
    expect(run.status).toBe(1);
  } finally {
    await new Promise((resolve) => listener.close(resolve));
  }
});
