// infra/langfuse/check-ports.sh must accept a Compose config only when every published port is
// one port number on 127.0.0.1, stop on everything else, and never print another part of it.
// The configs are made up, in the shape `docker compose config --format json` prints. No Docker.
// Node's types come with jest (@types/jest -> expect -> @types/node); tsconfig loads only jest's.
/// <reference types="node" />
import { spawnSync } from 'child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

const CHECK_SCRIPT = join(__dirname, 'check-ports.sh');
// The PATH that up.sh sets before it runs the check.
const UP_SCRIPT_PATH = '/usr/bin:/bin:/usr/sbin:/sbin:/usr/local/bin';
const SECRET = 'made-up-secret-3f9c';

const NOT_LOCAL = 'ERROR: these published ports are not bound to 127.0.0.1 (published host_ip):\n';
const NO_PORTS =
  'ERROR: docker compose config shows no published ports; expected web on 127.0.0.1:3000\n';
const UNREADABLE = 'ERROR: the port check cannot read the output of docker compose config\n';

const port = (published: unknown, host_ip?: unknown) => ({
  mode: 'ingress', host_ip, target: 3000, published, protocol: 'tcp',
});
const LOCAL_WEB = port('3000', '127.0.0.1');

// A config whose web and worker services publish these ports; the secret stands before and after.
const configWith = (webPorts?: unknown, workerPorts?: unknown) => ({
  name: 'lf-local',
  services: {
    'langfuse-web': { environment: { SALT: SECRET }, image: 'web', ports: webPorts },
    'langfuse-worker': { environment: { SALT: SECRET }, image: 'worker', ports: workerPorts },
  },
});

// Every run also checks that the secret is in neither output stream.
const runCheck = (input: string, path = UP_SCRIPT_PATH) => {
  // NODE_ENV only because Expo's types require it in every environment.
  const env = { PATH: path, NODE_ENV: 'test' as const };
  const run = spawnSync('/bin/bash', [CHECK_SCRIPT], { input, env, encoding: 'utf8', timeout: 10_000 });
  expect(run.error).toBeUndefined();
  expect(run.stdout + run.stderr).not.toContain(SECRET);
  return { status: run.status, stdout: run.stdout, stderr: run.stderr };
};

// Runs the check with a PATH that holds nothing but the given stand-in for jq, if any.
const runCheckWithJq = (jqScript?: string) => {
  const binFolder = mkdtempSync(join(tmpdir(), 'check-ports-'));
  try {
    if (jqScript) writeFileSync(join(binFolder, 'jq'), `#!/bin/sh\n${jqScript}\n`, { mode: 0o755 });
    return { binFolder, result: runCheck(JSON.stringify(configWith([LOCAL_WEB])), binFolder) };
  } finally {
    rmSync(binFolder, { recursive: true, force: true });
  }
};

const failure = (stderr: string) => ({ status: 1, stdout: '', stderr });

test('all ports on 127.0.0.1 pass, over all services, with a number or digits as the port', () => {
  const config = configWith([LOCAL_WEB, port(3031, '127.0.0.1')], [port('3030', '127.0.0.1')]);
  expect(runCheck(JSON.stringify(config))).toStrictEqual({
    status: 0,
    stdout: 'All 3 published ports are bound to 127.0.0.1\n',
    stderr: '',
  });
});

test.each<[string, unknown[], string]>([
  ['a port on all interfaces (no host_ip)', [port('9090')], '9090 *'],
  ['an empty host_ip', [port('9090', '')], '9090 *'],
  ['0.0.0.0', [port('9090', '0.0.0.0')], '9090 0.0.0.0'],
  ['another address', [port('9090', '192.0.2.7')], '9090 192.0.2.7'],
  ['an address that only begins like the local one', [port('9090', '127.0.0.10')], '9090 127.0.0.10'],
  ['IPv6, all interfaces', [port('9090', '::')], '9090 ::'],
  ['IPv6, the local address', [port('9090', '::1')], '9090 ::1'],
  ['only the bad ones of a mixed list', [port('9090'), LOCAL_WEB, port('5432', '::1')], '9090 *\n5432 ::1'],
  ['a port range', [port('8000-8003', '127.0.0.1')], '8000-8003 127.0.0.1'],
  ['a missing port number', [port(undefined, '127.0.0.1')], '? 127.0.0.1'],
  ['a short-form entry', ['127.0.0.1:3000:3000'], '? ?'],
  ['text that is no port and no address', [port(SECRET, SECRET)], '? ?'],
  ['a good line hidden in a value', [port('1 127.0.0.1\n2', '127.0.0.1\n')], '? ?'],
])('not local: %s', (_name, ports, lines) => {
  const config = configWith([LOCAL_WEB], ports);
  expect(runCheck(JSON.stringify(config))).toStrictEqual(failure(`${NOT_LOCAL}${lines}\n`));
});

test.each<[string, unknown]>([
  ['services without ports', configWith()],
  ['empty lists of ports', configWith([], [])],
  ['no services', { services: {} }],
])('no published port: %s', (_name, config) => {
  expect(runCheck(JSON.stringify(config))).toStrictEqual(failure(NO_PORTS));
});

const GOOD_CONFIG = JSON.stringify(configWith([LOCAL_WEB]));

test.each([
  ['empty output', ''],
  ['broken JSON', GOOD_CONFIG.slice(0, -1)],
  ['text after the config', `${GOOD_CONFIG} ${SECRET}`],
  ['two configs', `${GOOD_CONFIG}\n${GOOD_CONFIG}`],
  ['null', 'null'],
  ['no services key', JSON.stringify({ name: SECRET })],
  ['services as a list', JSON.stringify({ services: [{ ports: [LOCAL_WEB] }] })],
  ['a service that is text', JSON.stringify({ services: { web: SECRET } })],
  ['ports that are text', JSON.stringify(configWith([LOCAL_WEB], SECRET))],
  ['ports that are null', JSON.stringify(configWith([LOCAL_WEB], null))],
  ['ports as an object', JSON.stringify(configWith([LOCAL_WEB], { web: LOCAL_WEB }))],
])('unreadable: %s', (_name, input) => {
  expect(runCheck(input)).toStrictEqual(failure(UNREADABLE));
});

test('without jq it stops and names jq', () => {
  const { binFolder, result } = runCheckWithJq();
  expect(result).toStrictEqual(
    failure(`ERROR: the port check needs jq, and there is none in ${binFolder}\n`),
  );
});

test.each([
  ['prints nothing', 'exit 0'],
  ['prints a good answer and then fails', 'echo 1; exit 5'],
  ['prints true and then fails', 'echo true; exit 5'],
  ['fails with a part of the config in its error', `echo '${SECRET}' >&2; exit 5`],
])('a jq that %s stops the check', (_name, jqScript) => {
  expect(runCheckWithJq(jqScript).result).toStrictEqual(failure(UNREADABLE));
});

test.each(['null', 'true'])('a jq that answers %s is not taken for a good result', (answer) => {
  expect(runCheckWithJq(`echo ${answer}`).result).toStrictEqual(failure(`${NOT_LOCAL}${answer}\n`));
});
