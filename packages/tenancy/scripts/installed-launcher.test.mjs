/** Bootstrap + actual entry environment guard only; no lane, proof or fake receipt.
 * The unit flow's freshly emitted private entry is imported, never executed. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes, createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { test } from 'node:test';

import { closedChildPath, ensurePrivateTemporaryRoot, pinnedNode } from '../tests/support/host-profile.ts';

// Host profile (single source): Darwin values unchanged; Linux derived from passwd home.
const TMP = ensurePrivateTemporaryRoot();
const NODE = pinnedNode();
const BIN = path.dirname(NODE);
const SAFE_PATH = closedChildPath();
// Darwin injects __CF_USER_TEXT_ENCODING into every process; Linux must not carry it.
const DARWIN = process.platform === 'darwin';
const ENTRY_KEYS = ['HOME', 'LANG', 'LC_ALL', 'PATH', 'TMPDIR', 'TZ', ...(DARWIN ? ['__CF_USER_TEXT_ENCODING'] : [])].sort();
const NPM_ROOT = path.resolve(BIN, '../lib/node_modules/npm');
const NPM = path.join(NPM_ROOT, 'bin/npm-cli.js');
const active = new Set();
let stopping = false;
function alive(pid) {
  try { process.kill(-pid, 0); return true; }
  catch (error) { if (error.code === 'ESRCH') return false; throw error; }
}
function signal(pid, name) {
  try { process.kill(-pid, name); }
  catch (error) { if (error.code !== 'ESRCH') throw error; }
}
function stop() {
  stopping = true;
  for (const pid of active) signal(pid, 'SIGTERM');
}

// Each command has its own owned POSIX group, bounded output and deadline.
// IPC informs the TS bridge about those exact IDs for emergency outer cleanup.
async function command(executable, argv, cwd, env) {
  assert.equal(stopping, false, 'launcher test interrupted');
  const child = spawn(executable, argv, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  const pid = child.pid;
  if (pid !== undefined) {
    active.add(pid); process.send?.({ launcherGroup: pid, phase: 'owned' });
  }
  let stdout = '', stderr = '', bytes = 0, fault;
  const capture = stream => chunk => {
    bytes += chunk.length;
    if (bytes > 256 * 1024) { fault ??= new Error('LAUNCHER_OUTPUT_LIMIT'); if (pid !== undefined) signal(pid, 'SIGTERM'); }
    else if (stream === 'stdout') stdout += chunk.toString('utf8');
    else stderr += chunk.toString('utf8');
  };
  child.stdout.on('data', capture('stdout')); child.stderr.on('data', capture('stderr'));
  const closed = new Promise(resolve => {
    child.once('error', error => { fault ??= error; });
    child.once('close', (code, exitSignal) => resolve({ code, signal: exitSignal }));
  });
  let result;
  try {
    result = await Promise.race([closed, delay(8_000, 'deadline', { ref: false })]);
    if (result === 'deadline') fault ??= new Error('LAUNCHER_COMMAND_TIMEOUT');
    if (pid !== undefined && (result === 'deadline' || alive(pid))) {
      fault ??= new Error('LAUNCHER_GROUP_NOT_QUIESCENT');
      signal(pid, 'SIGTERM');
      const until = Date.now() + 300;
      while (alive(pid) && Date.now() < until) await delay(20);
      if (alive(pid)) signal(pid, 'SIGKILL');
    }
    if (result === 'deadline') result = await Promise.race([closed, delay(2_000, 'unclosed', { ref: false })]);
    assert.notEqual(result, 'unclosed', 'launcher streams/child not closed');
    if (pid !== undefined) {
      const until = Date.now() + 2_000;
      while (alive(pid) && Date.now() < until) await delay(20);
      assert.equal(alive(pid), false, `owned group retained: ${pid}`);
      active.delete(pid); process.send?.({ launcherGroup: pid, phase: 'drained' });
    }
  } catch (error) {
    // A group with uncertain quiescence remains registered and vetoes deletion.
    if (pid !== undefined) signal(pid, 'SIGKILL');
    throw error;
  }
  if (fault !== undefined) throw fault;
  assert.equal(stopping, false, 'launcher test interrupted');
  return { ...result, stdout, stderr };
}

const probeSource = String.raw`
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const fixture = JSON.parse(fs.readFileSync(new URL('./probe-data.json', import.meta.url), 'utf8'));
const entered = { event: 'entered', version: process.version, execPath: fs.realpathSync(process.execPath),
  inheritedPath: process.env.PATH, lifecycle: process.env.npm_lifecycle_event ?? null };
console.log(JSON.stringify(entered));
const { prepareInstalledEnvironment } = await import(fixture.helper);
let rejected = false;
try { prepareInstalledEnvironment(); }
catch (error) {
  console.log(JSON.stringify({ event: 'rejected', message: error.message }));
  process.exitCode = 42; rejected = true;
}
if (!rejected) {
  assert.equal(process.env.PATH, fixture.safePath);
  assert.deepEqual(Object.keys(process.env).sort(), ['HOME', 'LANG', 'LC_ALL', 'PATH', 'TMPDIR', 'TZ'].sort());
  // The trap is introduced only after npm's shell has selected the actual Node.
  // A subsequent PATH-resolved child must never execute this local .bin/node.
  const trap = path.join(fixture.root, 'node_modules/.bin/node');
  fs.writeFileSync(trap, '#!/bin/sh\nexit 93\n', { flag: 'wx', mode: 0o700 });
  try {
    // As in superviseRuntime, env is deliberately omitted: test actual default
    // inheritance, not a separately hand-sanitized env passed only by the test.
    const child = spawnSync('node', [path.join(fixture.root, 'entry-env-probe.mjs')],
      { encoding: 'utf8', timeout: 3_000, killSignal: 'SIGKILL', maxBuffer: 4096 });
    // Preserve CLOSED stdout before asserting status. Never echo arbitrary child
    // output, env values, import error text or unapproved variable names.
    const closed = [];
    let protocolValid = true;
    try {
      for (const line of child.stdout.trim().split('\n')) {
        const event = JSON.parse(line);
        if (event.event === 'entered') closed.push({ event: 'entered' });
        else if (event.event === 'rejected' && event.message === 'R014_REPORT_REJECTED') closed.push({ event: 'rejected', message: 'R014_REPORT_REJECTED' });
        else if (event.event === 'entry-environment-only' && Array.isArray(event.keys)) closed.push({ event: 'entry-environment-only',
          markerMatched: event.marker === fixture.marker, keys: event.keys.filter(key => fixture.entryKeys.includes(key)),
          extraKeyCount: event.keys.filter(key => !fixture.entryKeys.includes(key)).length });
        else protocolValid = false;
      }
    } catch { protocolValid = false; }
    const stderrCode = child.stderr === '' ? 'EMPTY' : /ERR_MODULE_NOT_FOUND|ERR_UNKNOWN_FILE_EXTENSION|SyntaxError/.test(child.stderr) ? 'IMPORT_FAILED' : 'RUNTIME_STDERR';
    const failure = child.error ? 'SPAWN_OR_TIMEOUT' : child.signal ? 'RUNTIME_SIGNAL'
      : child.status === 42 && closed.some(event => event.event === 'rejected') ? 'GUARD_REJECTED'
      : stderrCode === 'IMPORT_FAILED' ? 'IMPORT_FAILED' : child.status !== 0 ? 'RUNTIME_FAILED' : 'NONE';
    const diagnostic = JSON.stringify({ failure, status: child.status, signaled: child.signal !== null,
      stderrCode, stdoutProtocol: protocolValid ? 'CLOSED' : 'INVALID', stdout: closed });
    assert.ok(child.error === undefined, diagnostic); assert.equal(child.signal, null, diagnostic); assert.equal(child.status, 0, diagnostic);
    const childEvents = child.stdout.trim().split('\n').map(line => JSON.parse(line));
    assert.equal(childEvents.length, 2); assert.equal(childEvents[0].event, 'entered');
    const selected = childEvents[1];
    assert.equal(selected.event, 'entry-environment-only'); assert.equal(selected.marker, fixture.marker);
    assert.equal(selected.version, process.version); assert.equal(selected.execPath, fixture.node);
    console.log(JSON.stringify({ event: 'bootstrap-only', marker: fixture.marker, mode: process.argv[2],
      safePath: process.env.PATH, child: selected }));
  } finally { fs.unlinkSync(trap); }
}
`;

// This calls the EXACT exported guard used unconditionally by main(), not a
// fake installed entry. Import errors occur outside the expected guard catch.
const entryProbeSource = String.raw`
import fs from 'node:fs';
const fixture = JSON.parse(fs.readFileSync(new URL('./probe-data.json', import.meta.url), 'utf8'));
console.log(JSON.stringify({ event: 'entered', version: process.version, execPath: fs.realpathSync(process.execPath) }));
const { assertInstalledEntryEnvironment } = await import(fixture.entry);
// Test-probe arguments only, AFTER native startup/import; never an entry/main
// option. This prevents OS startup normalization from blessing an adverse value.
if (process.argv[2] === '--cf-value') process.env.__CF_USER_TEXT_ENCODING = process.argv[3];
else if (process.argv[2] === '--cf-missing') delete process.env.__CF_USER_TEXT_ENCODING;
else if (process.argv[2] !== undefined) throw new Error('ENTRY_PROBE_ARGUMENT_REJECTED');
let rejected = false;
try { assertInstalledEntryEnvironment(); }
catch (error) {
  const closed = error instanceof Error && error.message === 'R014_REPORT_REJECTED';
  console.log(JSON.stringify({ event: closed ? 'rejected' : 'runtime-failed',
    message: closed ? 'R014_REPORT_REJECTED' : 'ENTRY_GUARD_RUNTIME_FAILED' }));
  process.exitCode = closed ? 42 : 43; rejected = true;
}
if (!rejected) console.log(JSON.stringify({ event: 'entry-environment-only', marker: fixture.marker,
  version: process.version, execPath: fs.realpathSync(process.execPath), keys: Object.keys(process.env).sort() }));
`;

function events(result) {
  return result.stdout.split('\n').filter(line => line.startsWith('{')).map(line => JSON.parse(line));
}
function accepted(result, marker, mode) {
  assert.equal(result.signal, null); assert.equal(result.code, 0, result.stdout + result.stderr);
  const observed = events(result);
  assert.equal(observed.length, 2); assert.equal(observed[0].event, 'entered');
  assert.equal(observed[1].event, 'bootstrap-only'); assert.equal(observed[1].marker, marker);
  assert.equal(observed[1].mode, mode); assert.equal(observed[1].safePath, SAFE_PATH);
  assert.equal(observed[1].child.execPath, fs.realpathSync(NODE));
  assert.equal(observed[1].child.event, 'entry-environment-only');
  assert.deepEqual(observed[1].child.keys, ENTRY_KEYS);
  return observed[0];
}
function rejected(result, message = 'INSTALLED_WRAPPER_REJECTED') {
  assert.equal(result.signal, null); assert.equal(result.code, 42, result.stdout + result.stderr);
  const observed = events(result);
  assert.equal(observed.length, 2); assert.equal(observed[0].event, 'entered');
  assert.deepEqual(observed[1], { event: 'rejected', message });
  return observed[0];
}

test('installed launcher bootstrap: real npm lifecycle, direct invocation and closed guards', async () => {
  assert.ok(['darwin', 'linux'].includes(process.platform), 'private launcher harness only admits the Darwin/Linux host profiles');
  assert.ok(Number(process.versions.node.split('.')[0]) >= 26, 'Required Node >=26'); assert.equal(fs.realpathSync(process.execPath), fs.realpathSync(NODE));
  // Pin actual npm code from Q9, not a fake executable or npm env metadata.
  const npmHashes = {
    'package.json': '61a7554a8e9eef42eca2ad2bee87ba3f34b3200368e2a681bdf186fb214cd780',
    'node_modules/@npmcli/run-script/lib/set-path.js': 'bc023d0c2d0840074c9e81ac0bda0fed0ef75e64623fa670437a7706d05d3542',
    'node_modules/@npmcli/run-script/lib/make-spawn-args.js': 'd1647624f0ce227e5cff1c4570f3e754e0eaaf08041db354102ec2bdbbd721df',
  };
  assert.equal(JSON.parse(fs.readFileSync(path.join(NPM_ROOT, 'package.json'), 'utf8')).version, '11.20.0');
  for (const [relative, expected] of Object.entries(npmHashes)) {
    assert.equal(createHash('sha256').update(fs.readFileSync(path.join(NPM_ROOT, relative))).digest('hex'), expected, relative);
  }
  const consumerSource = fs.readFileSync(new URL('./run-consumer.mjs', import.meta.url), 'utf8');
  const exampleSource = fs.readFileSync(new URL('./run-example.mjs', import.meta.url), 'utf8');
  assert.match(exampleSource, /import \{ runInstalledLane \} from '\.\/run-consumer\.mjs'/u);
  assert.match(exampleSource, /await runInstalledLane\('example', process\.argv\.slice\(2\)\)/u);
  const entry = consumerSource.slice(consumerSource.indexOf('export async function runInstalledLane('));
  assert.ok(entry.indexOf('prepareInstalledEnvironment();') >= 0);
  assert.ok(entry.indexOf('prepareInstalledEnvironment();') < entry.indexOf('publicArguments(mode, argv)'));
  assert.ok(entry.indexOf('publicArguments(mode, argv)') < entry.indexOf('await leaseAsync('));
  const entrySource = fs.readFileSync(new URL('../tests/installed-consumer.integration.ts', import.meta.url), 'utf8');
  const mainSource = entrySource.slice(entrySource.indexOf('async function main('));
  assert.ok(mainSource.indexOf('assertInstalledEntryEnvironment();') >= 0);
  assert.ok(mainSource.indexOf('assertInstalledEntryEnvironment();') < mainSource.indexOf('parseEntry(argv)'));

  const root = fs.mkdtempSync(path.join(TMP, 'tenancy-017-launcher-'));
  fs.chmodSync(root, 0o700);
  const identity = fs.lstatSync(root, { bigint: true }), marker = randomBytes(24).toString('hex');
  const owner = path.join(root, '.owner');
  let primary, primaryPresent = false, cleanup;
  process.on('SIGTERM', stop); process.on('SIGINT', stop);
  try {
    fs.writeFileSync(owner, marker, { flag: 'wx', mode: 0o600 });
    for (const folder of ['home', 'cache', 'node_modules/.bin']) fs.mkdirSync(path.join(root, folder), { recursive: true, mode: 0o700 });
    for (const name of ['user.npmrc', 'global.npmrc']) fs.writeFileSync(path.join(root, name), '', { flag: 'wx', mode: 0o600 });
    fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ private: true, scripts: {
      'test:consumer': 'node probe.mjs consumer', 'test:example': 'node probe.mjs example',
    } }), { flag: 'wx', mode: 0o600 });
    fs.writeFileSync(path.join(root, 'probe.mjs'), probeSource, { flag: 'wx', mode: 0o600 });
    fs.writeFileSync(path.join(root, 'entry-env-probe.mjs'), entryProbeSource, { flag: 'wx', mode: 0o600 });
    fs.writeFileSync(path.join(root, 'probe-data.json'), JSON.stringify({ root, marker, safePath: SAFE_PATH,
      node: fs.realpathSync(NODE), entryKeys: ENTRY_KEYS, helper: new URL('./run-consumer.mjs', import.meta.url).href,
      entry: new URL('../.test-dist/tests/installed-consumer.integration.js', import.meta.url).href }), { flag: 'wx', mode: 0o600 });
    const env = { PATH: SAFE_PATH, HOME: path.join(root, 'home'), TMPDIR: root, LANG: 'en_US.UTF-8', TZ: 'UTC',
      npm_config_userconfig: path.join(root, 'user.npmrc'), npm_config_globalconfig: path.join(root, 'global.npmrc'),
      npm_config_cache: path.join(root, 'cache'), npm_config_update_notifier: 'false', npm_config_audit: 'false', npm_config_fund: 'false' };
    const invoke = (extra = {}, executable = NODE) => command(executable, [path.join(root, 'probe.mjs'), 'direct'], root, { ...env, ...extra });
    const entryEnv = { PATH: SAFE_PATH, HOME: env.HOME, TMPDIR: root, LANG: 'C', LC_ALL: 'C', TZ: 'UTC' };
    const invokeEntry = (extra = {}, args = []) => command(NODE, [path.join(root, 'entry-env-probe.mjs'), ...args], root, { ...entryEnv, ...extra });

    // All positive baselines precede the negatives. The npm PATH is observed in
    // the live lifecycle Node process, not manufactured as the sole regression.
    accepted(await invoke(), marker, 'direct');
    for (const mode of ['consumer', 'example']) {
      const entered = accepted(await command(NODE, [NPM, 'run', `test:${mode}`], root, env), marker, mode);
      assert.equal(entered.lifecycle, `test:${mode}`);
      assert.equal(entered.inheritedPath.split(path.delimiter)[0], path.join(root, 'node_modules/.bin'));
      assert.notEqual(entered.inheritedPath, SAFE_PATH);
    }
    accepted(await invoke({ CALLER_ONLY: 'discard-me', npm_config_color: 'always', npm_config_registry: 'https://registry.npmjs.org/' }), marker, 'direct');
    const entryBaseline = await invokeEntry();
    assert.equal(entryBaseline.signal, null); assert.equal(entryBaseline.code, 0, entryBaseline.stdout + entryBaseline.stderr);
    assert.equal(events(entryBaseline)[1]?.event, 'entry-environment-only');
    assert.deepEqual(events(entryBaseline)[1].keys, ENTRY_KEYS);
    const uid = process.getuid();
    const nativeEncoding = `0x${uid.toString(16).toUpperCase()}:0x0:0x47`;
    const { isInstalledDarwinTextEncoding, isInstalledHostTextProfile } = await import(new URL('../.test-dist/tests/installed-consumer.integration.js', import.meta.url));
    assert.equal(isInstalledDarwinTextEncoding('darwin', uid, nativeEncoding), true);
    for (const platform of ['linux', 'win32', 'freebsd', 'aix']) {
      assert.equal(isInstalledDarwinTextEncoding(platform, uid, nativeEncoding), false);
    }
    assert.equal(isInstalledHostTextProfile('darwin', uid, nativeEncoding), true);
    assert.equal(isInstalledHostTextProfile('darwin', uid, undefined), false);
    assert.equal(isInstalledHostTextProfile('linux', uid, undefined), true);
    for (const value of [nativeEncoding, '', 'C']) assert.equal(isInstalledHostTextProfile('linux', uid, value), false);
    for (const platform of ['win32', 'freebsd', 'aix']) {
      assert.equal(isInstalledHostTextProfile(platform, uid, undefined), false);
      assert.equal(isInstalledHostTextProfile(platform, uid, nativeEncoding), false);
    }
    for (const value of [`0x${(uid + 1).toString(16).toUpperCase()}:0x0:0x47`, `0x0${uid.toString(16).toUpperCase()}:0x0:0x47`,
      nativeEncoding.replace(/^0x/, '0X'), nativeEncoding.replace(':0x0:', ':0x1:'), nativeEncoding.replace(':0x47', ':0x0'),
      nativeEncoding.slice(0, nativeEncoding.lastIndexOf(':')), nativeEncoding + ':0x0', nativeEncoding + '\n', nativeEncoding + '\x7f', '', ' ' + nativeEncoding]) {
      assert.notEqual(value, nativeEncoding);
      rejected(await invokeEntry({}, ['--cf-value', value]), 'R014_REPORT_REJECTED');
    }
    if (DARWIN) rejected(await invokeEntry({}, ['--cf-missing']), 'R014_REPORT_REJECTED');
    else {
      // Linux baseline is the absence itself; any present value (even Darwin's exact one) is rejected.
      rejected(await invokeEntry({}, ['--cf-value', nativeEncoding]), 'R014_REPORT_REJECTED');
      const missing = await invokeEntry({}, ['--cf-missing']);
      assert.equal(missing.code, 0, missing.stdout + missing.stderr);
      assert.deepEqual(events(missing)[1]?.keys, ENTRY_KEYS);
    }
    rejected(await invokeEntry({ __CF_USER_TEXT_ENCODING_EXTRA: nativeEncoding }), 'R014_REPORT_REJECTED');
    // Caller config/metadata must not be laundered through a valid wrapper
    // baseline. Reintroducing it at the actual entry guard is rejected.
    for (const key of ['npm_config_userconfig', 'NPM_CONFIG_GLOBALCONFIG', 'npm_config_cache', 'npm_config_registry',
      'CALLER_ONLY', 'CLIENT_SECRET', 'CREDENTIALS', 'AUTHORIZATION', 'AUTH', 'NODE_OPTIONS', 'NODE_PATH', 'PGHOST', 'DATABASE_URL']) {
      const value = key === 'NODE_OPTIONS' ? '--no-warnings' : key === 'NODE_PATH' ? root
        : key === 'npm_config_userconfig' ? env.npm_config_userconfig : key === 'NPM_CONFIG_GLOBALCONFIG' ? env.npm_config_globalconfig : 'synthetic';
      rejected(await invokeEntry({ [key]: value }), 'R014_REPORT_REJECTED');
    }
    rejected(await invoke({ CLIENT_SECRET: 'synthetic-not-a-secret' }));
    rejected(await invoke({ AUTH: 'synthetic-not-a-secret' }));
    rejected(await invoke({ npm_config_registry: 'https://registry.invalid/' }));
    for (const key of ['HOME', 'TMPDIR']) {
      rejected(await invoke({ [key]: `${root}/home/../home` }));
      rejected(await invokeEntry({ [key]: `${root}/home/../home` }), 'R014_REPORT_REJECTED');
    }
    for (const key of ['npm_config_userconfig', 'npm_config_globalconfig', 'npm_config_cache']) {
      const alias = key === 'npm_config_cache' ? `${root}/home/../cache` : `${root}/home/../user.npmrc`;
      rejected(await invoke({ [key]: alias }));
    }
    const link = path.join(root, 'config-link');
    fs.symlinkSync(env.npm_config_userconfig, link);
    const linkIdentity = fs.lstatSync(link, { bigint: true });
    let linkPrimary, linkPrimaryPresent = false, linkCleanup;
    try { rejected(await invoke({ npm_config_userconfig: link })); }
    catch (error) { linkPrimaryPresent = true; linkPrimary = error; }
    try {
      const current = fs.lstatSync(link, { bigint: true });
      assert.equal(current.dev, linkIdentity.dev); assert.equal(current.ino, linkIdentity.ino); assert.equal(current.isSymbolicLink(), true);
      fs.unlinkSync(link); assert.equal(fs.existsSync(link), false);
    } catch (error) { linkCleanup = error; }
    if (linkPrimaryPresent && linkCleanup !== undefined) throw new AggregateError([linkPrimary, linkCleanup], 'CONFIG_LINK_AND_CLEANUP_FAILED');
    if (linkCleanup !== undefined) throw linkCleanup;
    if (linkPrimaryPresent) throw linkPrimary;
    for (const key of ['PGHOST', 'pg_probe', 'DATABASE_URL', 'NODE_OPTIONS', 'NODE_PATH', 'RLS014_PROBE',
      'NPM_TOKEN', 'NODE_AUTH_TOKEN', 'API_TOKEN', 'DB_PASSWORD', 'CREDENTIALS', 'AUTHORIZATION', 'npm_config__auth']) {
      const value = key === 'NODE_OPTIONS' ? '--no-warnings' : key === 'NODE_PATH' ? root : 'synthetic-not-a-secret';
      rejected(await invoke({ [key]: value }));
    }
    rejected(await command(NODE, [NPM, 'run', 'test:consumer'], root, { ...env, API_TOKEN: 'synthetic-not-a-secret' }));
    for (const key of ['npm_config_userconfig', 'npm_config_globalconfig']) {
      rejected(await invoke({ [key]: '/dev/null' }));
      const nonempty = path.join(root, 'nonempty.npmrc');
      if (!fs.existsSync(nonempty)) fs.writeFileSync(nonempty, 'audit=false\n', { flag: 'wx', mode: 0o600 });
      rejected(await invoke({ [key]: nonempty }));
    }
    rejected(await invoke({ npm_config_cache: '/dev/null' }));
    for (const PATH of [undefined, '', '/usr/bin:/bin', `relative:${SAFE_PATH}`, `${BIN}::/bin`, `${BIN}/../bin:/usr/bin`, `${BIN}:/bin\n`, `${BIN}:/bin\x7f`]) {
      rejected(await invoke({ PATH }));
    }
    // Same version, different real executable. If this owned copy cannot launch
    // on the host, the test FAILS; it cannot turn absence of Node entry into PASS.
    const adverseNode = path.join(root, 'untrusted-node');
    fs.copyFileSync(NODE, adverseNode, fs.constants.COPYFILE_EXCL); fs.chmodSync(adverseNode, 0o700);
    const adverse = rejected(await invoke({}, adverseNode));
    assert.equal(adverse.version, process.version); assert.equal(adverse.execPath, adverseNode);
    accepted(await invoke(), marker, 'direct');
  } catch (error) { primaryPresent = true; primary = error; }

  try {
    assert.equal(active.size, 0, `uncertain groups; retain fixture ${root}: ${[...active]}`);
    const current = fs.lstatSync(root, { bigint: true });
    assert.equal(current.dev, identity.dev); assert.equal(current.ino, identity.ino);
    assert.equal(current.isSymbolicLink(), false); assert.equal(fs.realpathSync(root), root);
    assert.equal(fs.readFileSync(owner, 'utf8'), marker);
    const checkTree = directory => {
      for (const item of fs.readdirSync(directory, { withFileTypes: true })) {
        const name = path.join(directory, item.name), stat = fs.lstatSync(name);
        assert.equal(stat.isSymbolicLink(), false, `retain unexpected link ${name}`);
        assert.ok(stat.isDirectory() || stat.isFile(), `retain unexpected resource ${name}`);
        if (stat.isDirectory()) checkTree(name);
      }
    };
    checkTree(root); fs.rmSync(root, { recursive: true }); assert.equal(fs.existsSync(root), false);
  } catch (error) { cleanup = new Error(`LAUNCHER_FIXTURE_RETAINED: ${root}`, { cause: error }); }
  process.off('SIGTERM', stop); process.off('SIGINT', stop);
  if (primaryPresent && cleanup !== undefined) throw new AggregateError([primary, cleanup], 'LAUNCHER_TEST_AND_CLEANUP_FAILED');
  if (cleanup !== undefined) throw cleanup;
  if (primaryPresent) throw primary;
});

// Running this file directly lets node:test use its stdlib auto harness in the
// same process (no additional test-runner subprocess hidden from the bridge).
if (process.send) process.once('beforeExit', () => process.disconnect());
