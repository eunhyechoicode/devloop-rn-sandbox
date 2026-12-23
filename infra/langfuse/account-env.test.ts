// up.sh, down.sh and status.sh must load account-env.sh from their own folder, never from the
// caller's, after the clean restart and the PATH line, and stop when it is missing.
// A stand-in for account-env.sh ends each script right there: no Docker, no account lookup.
// Node's types come with jest (@types/jest -> expect -> @types/node); tsconfig loads only jest's.
/// <reference types="node" />
import { spawnSync } from 'child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

const SHARED_FILE = 'account-env.sh';
const SCRIPTS = ['up.sh', 'down.sh', 'status.sh'];
const FIXED_PATH = '/usr/bin:/bin:/usr/sbin:/sbin:/usr/local/bin';
// Prints which file was loaded and what the script had set by then, and ends the script.
const standIn = (name: string) => `echo "${name}: HOME=\${HOME-unset} PATH=$PATH"\nexit 0\n`;

let root: string;
let scriptFolder: string;
let callerFolder: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'account-env-'));
  scriptFolder = join(root, 'scripts');
  callerFolder = join(root, 'caller');
  for (const folder of [scriptFolder, callerFolder]) mkdirSync(folder);
  for (const script of SCRIPTS) copyFileSync(join(__dirname, script), join(scriptFolder, script));
  writeFileSync(join(callerFolder, SHARED_FILE), standIn('the file in the folder of the caller'));
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

const runScript = (script: string, cwd: string) => {
  // NODE_ENV only because Expo's types require it in every environment.
  const env = { HOME: callerFolder, PATH: callerFolder, NODE_ENV: 'test' as const };
  const run = spawnSync('/bin/bash', [script], { cwd, env, encoding: 'utf8', timeout: 10_000 });
  expect(run.error).toBeUndefined();
  return run;
};

test.each(SCRIPTS)('%s loads the file next to itself, after the clean restart and the PATH', (script) => {
  writeFileSync(join(scriptFolder, SHARED_FILE), standIn('the file next to the script'));
  const calls = [
    runScript(join(scriptFolder, script), callerFolder),
    runScript(join('..', 'scripts', script), callerFolder),
    runScript(script, scriptFolder),
  ];
  for (const { status, stdout, stderr } of calls) {
    expect({ status, stdout, stderr }).toStrictEqual({
      status: 0,
      stdout: `the file next to the script: HOME=unset PATH=${FIXED_PATH}\n`,
      stderr: '',
    });
  }
});

test.each(SCRIPTS)('%s stops with an error when the file is missing', (script) => {
  const { status, stdout, stderr } = runScript(join(scriptFolder, script), callerFolder);
  expect(stderr).toMatch(/^[^\n]*account-env\.sh: No such file or directory\n$/);
  expect({ status, stdout }).toStrictEqual({ status: 1, stdout: '' });
});
