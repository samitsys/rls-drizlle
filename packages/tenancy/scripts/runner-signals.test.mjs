import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { captureOutcome, collectCleanupFailures, settleOutcome } from './runner-cleanup.mjs';
import { ensurePrivateTemporaryRoot } from '../tests/support/host-profile.ts';

// Infrastructure regression only. Never imports the runner/compiler or scans src.
// Explicit hashes supplied AFTER the coordinator freezes the remediation prevent
// accidentally reproducing the unsafe pre-fix PoC during parallel authorship.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const tempParent = ensurePrivateTemporaryRoot();
const auditFile = 'docs/qa/evidence/009-bootstrap-static-review.json';
const auditHash = '0e5afbff2e0ac5c3eb4252a69c6ed283b5f91f53ee1f53ae5637151584fc8f57';
const remediation = {
  'packages/tenancy/scripts/run-tests.mjs': process.env.RLS_009_RUNNER_SHA256,
  'packages/tenancy/scripts/compile-checked.mjs': process.env.RLS_009_COMPILER_SHA256,
};
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const json = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const sorted = items => items.map(item => JSON.stringify(item)).sort();

async function bounded(promise, milliseconds, description) {
  let timer;
  try {
    return await Promise.race([promise, new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`Deadline: ${description}`)), milliseconds);
    })]);
  } finally { clearTimeout(timer); }
}

function tree(directory) {
  const result = {};
  function visit(current) {
    const stat = fs.lstatSync(current);
    assert.equal(stat.isSymbolicLink(), false, `Unexpected symlink: ${current}`);
    if (stat.isDirectory()) {
      result[path.relative(directory, current) || '.'] = 'directory';
      for (const name of fs.readdirSync(current).sort()) visit(path.join(current, name));
    } else {
      assert.ok(stat.isFile(), `Not a plain file: ${current}`);
      result[path.relative(directory, current)] = sha(fs.readFileSync(current));
    }
  }
  visit(directory);
  return result;
}

function processRows() {
  const result = spawnSync('/bin/ps', ['-axo', 'pid=,ppid=,pgid=,stat=,command='], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim().split('\n').filter(Boolean).map(line => {
    const match = line.match(/^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\S+)\s+(.*)$/);
    assert.ok(match, `Unrecognized ps row: ${line}`);
    return { pid: +match[1], ppid: +match[2], pgid: +match[3], state: match[4], command: match[5] };
  });
}

class Supervisor {
  constructor(owned, token) {
    this.owned = owned;
    this.token = token;
    this.pids = new Set();
    this.groups = new Set();
    this.children = [];
  }

  start(script, args = []) {
    const pkg = path.join(this.owned, 'packages/tenancy');
    const argv = [path.join(pkg, 'scripts', script), ...args];
    const child = spawn(process.execPath, argv, {
      cwd: pkg, detached: true, stdio: ['ignore', 'pipe', 'pipe'],
      env: { PATH: `${path.dirname(process.execPath)}:/usr/bin:/bin`, TMPDIR: this.owned,
        LANG: 'en_US.UTF-8', TZ: 'UTC' },
    });
    const record = { argv: [process.execPath, ...argv], stdout: '', stderr: '', error: null };
    child.stdout.on('data', bytes => { record.stdout += bytes; });
    child.stderr.on('data', bytes => { record.stderr += bytes; });
    child.on('error', error => { record.error = error.message; });
    const closed = new Promise(resolve => child.once('close', (code, signal) => {
      Object.assign(record, { code, signal });
      resolve(record);
    }));
    assert.ok(Number.isInteger(child.pid), 'Failed to spawn owned CLI');
    this.pids.add(child.pid);
    this.groups.add(child.pid); // detached:true, only our own direct child.
    const handle = { child, closed, record };
    this.children.push(handle);
    return handle;
  }

  identify(messages, runner) {
    const rows = processRows();
    const find = pid => {
      const row = rows.find(item => item.pid === pid);
      assert.ok(row, `Handshake process already absent: ${pid}`);
      return row;
    };
    const suite = messages.get('suite');
    assert.ok(suite);
    const runtime = find(suite.ppid);
    assert.equal(runtime.ppid, runner.child.pid, 'Runtime must be child of the CLI under test');
    assert.ok(runtime.command.includes(this.owned), 'Runtime must execute our sandbox');
    assert.equal(runtime.pgid, runtime.pid, 'Expected owned detached runtime process group');
    this.pids.add(runtime.pid);
    this.groups.add(runtime.pgid);
    for (const [role, message] of messages) {
      assert.equal(message.token, this.token);
      const row = find(message.pid);
      assert.equal(row.ppid, message.ppid);
      assert.equal(row.pgid, runtime.pgid, `${role} escaped the owned runtime group`);
      if (role === 'worker') assert.equal(row.ppid, suite.pid);
      if (role === 'grandchild') assert.equal(row.ppid, messages.get('worker').pid);
      this.pids.add(row.pid);
    }
    return rows.filter(row => this.pids.has(row.pid));
  }

  discover() {
    // Failure-path discovery also catches a runtime reparented before handshake:
    // the exclusive physical sandbox path/token is its ownership marker. Never
    // infer ownership from a PID range, a generic 'node', or a foreign directory.
    const rows = processRows();
    for (const row of rows) {
      if (row.command.includes(this.owned + path.sep) || row.command.includes(this.token)) {
        this.pids.add(row.pid);
        if (row.pgid === row.pid) this.groups.add(row.pgid);
      }
    }
    let changed = true;
    while (changed) {
      changed = false;
      for (const row of rows) {
        if (!this.pids.has(row.pid) && this.pids.has(row.ppid)
          && (row.command.includes(this.owned) || row.command.includes(this.token))) {
          this.pids.add(row.pid);
          if (row.pgid === row.pid) this.groups.add(row.pgid);
          changed = true;
        }
      }
    }
    return rows;
  }

  residual() {
    return this.discover().filter(row => this.pids.has(row.pid) || this.groups.has(row.pgid));
  }

  async absent(description) {
    // Teardown observation only, never a sleep used to order signal injection.
    const deadline = performance.now() + 8_000;
    while (this.residual().length) {
      if (performance.now() >= deadline) throw new Error(`Deadline: ${description}`);
      await delay(25);
    }
    assert.deepEqual(this.residual(), []);
  }

  async cleanup() {
    const failures = await collectCleanupFailures([() => { this.discover(); }]);
    failures.push(...await collectCleanupFailures([
      ...[...this.groups].map(group => () => {
        assert.ok(group > 1 && group !== process.pid, 'Refuse unowned/own test process group');
        const members = processRows().filter(row => row.pgid === group);
        if (!members.length) return;
        // Never authorize a signal from stale PID/PGID numbers alone.
        assert.ok(members.every(row => row.command.includes(this.owned)
          || row.command.includes(this.token) || row.state.startsWith('Z')), 'Foreign member in remembered process group');
        if (members.every(row => row.state.startsWith('Z'))) return;
        try { process.kill(-group, 'SIGKILL'); }
        catch (error) { if (error.code !== 'ESRCH') throw error; }
      }),
      () => bounded(Promise.all(this.children.map(child => child.closed)), 8_000, 'reap owned direct children'),
      () => this.absent('zero owned PIDs/PGIDs after emergency cleanup'),
    ]));
    settleOutcome({ status: 'fulfilled', value: undefined }, failures);
  }
}

class Barrier {
  constructor(address, token) {
    this.address = address;
    this.token = token;
    this.messages = new Map();
    this.sockets = new Map();
    this.connections = new Set();
    this.failure = null;
    this.tearingDown = false;
    this.listeners = new Set();
    this.server = net.createServer(socket => {
      this.connections.add(socket);
      let buffer = '';
      socket.on('error', error => {
        if (!(this.tearingDown && error.code === 'ECONNRESET')) this.fail(error);
      });
      socket.on('close', () => this.connections.delete(socket));
      socket.on('data', bytes => {
        buffer += bytes;
        for (;;) {
          const newline = buffer.indexOf('\n');
          if (newline < 0) break;
          const line = buffer.slice(0, newline);
          buffer = buffer.slice(newline + 1);
          try {
            const message = JSON.parse(line);
            assert.equal(message.token, token);
            assert.ok(['suite', 'worker', 'grandchild'].includes(message.role));
            assert.ok(Number.isSafeInteger(message.pid) && message.pid > 1);
            assert.ok(Number.isSafeInteger(message.ppid) && message.ppid > 1);
            assert.equal(this.messages.has(message.role), false, 'Duplicate process handshake');
            this.messages.set(message.role, message);
            this.sockets.set(message.role, socket);
            this.notify();
          } catch (error) { this.fail(error); }
        }
      });
    });
    this.server.on('error', error => this.fail(error));
  }

  notify() { for (const listener of this.listeners) listener(); }
  fail(error) { this.failure ??= error; this.notify(); }

  async listen() {
    assert.ok(Buffer.byteLength(this.address) < 100, 'Unix socket path too long');
    await bounded(new Promise((resolve, reject) => {
      this.server.once('error', reject);
      this.server.listen(this.address, () => {
        this.server.removeListener('error', reject);
        resolve();
      });
    }), 5_000, 'listen owned barrier');
  }

  async ready(roles, runner) {
    let listener;
    try {
      await bounded(Promise.race([
        new Promise((resolve, reject) => {
          listener = () => {
            if (this.failure) reject(this.failure);
            else if (roles.every(role => this.messages.has(role))) resolve();
          };
          this.listeners.add(listener);
          listener();
        }),
        runner.closed.then(record => { throw new Error(`Runner exited before handshake: ${JSON.stringify(record)}`); }),
      ]), 15_000, `handshake ${roles.join(',')}`);
    } finally { this.listeners.delete(listener); }
  }

  release() { this.sockets.get('suite').write(`${JSON.stringify({ token: this.token, command: 'release' })}\n`); }

  async close() {
    const failures = await collectCleanupFailures([
      ...[...this.connections].map(socket => () => { socket.destroy(); }),
      async () => {
        if (this.server.listening) await bounded(new Promise((resolve, reject) => {
          this.server.close(error => error ? reject(error) : resolve());
        }), 5_000, 'close owned barrier');
      },
    ]);
    settleOutcome({ status: 'fulfilled', value: undefined }, failures);
  }
}

// Passed to Node as CommonJS source; descendants inherit the runtime's group.
// Each registers resistance BEFORE acknowledging readiness on the owned socket.
function resistantWorker(require) {
  const net = require('node:net');
  const { spawn } = require('node:child_process');
  const [role, address, token] = process.argv.slice(1);
  process.on('SIGTERM', () => {});
  process.on('SIGINT', () => {});
  const socket = net.createConnection(address);
  socket.on('error', error => { throw error; });
  socket.on('connect', () => socket.write(`${JSON.stringify({ role, token, pid: process.pid, ppid: process.ppid })}\n`));
  if (role === 'worker') {
    spawn(process.execPath, ['--input-type=commonjs', '-e', `(${resistantWorker.toString()})(require)`, 'grandchild', address, token], { stdio: 'ignore' });
  }
  setInterval(() => {}, 60_000);
}

function suiteSource(address, token, mode) {
  return `import assert from 'node:assert/strict';
import net from 'node:net';
import {spawn} from 'node:child_process';
import {test} from 'node:test';
const settings: {address:string;token:string;mode:string} = ${JSON.stringify({ address, token, mode })};
test('owned runner signal fixture', {timeout: settings.mode === 'timeout' ? 1500 : 60000}, async t => {
  const socket = net.createConnection(settings.address);
  t.after(() => { socket.destroy(); });
  const released = new Promise<void>((resolve, reject) => {
    let buffer = '';
    socket.on('error', reject);
    socket.on('data', bytes => {
      buffer += bytes.toString();
      for (;;) {
        const newline = buffer.indexOf('\\n');
        if (newline < 0) break;
        const line = buffer.slice(0, newline);
        buffer = buffer.slice(newline + 1);
        const command: {token:string;command:string} = JSON.parse(line);
        if (command.token === settings.token && command.command === 'release') resolve();
      }
    });
    socket.on('connect', () => {
      socket.write(JSON.stringify({role:'suite',token:settings.token,pid:process.pid,ppid:process.ppid})+'\\n');
      if (settings.mode === 'resistant') {
        spawn(process.execPath, ['--input-type=commonjs','-e',${JSON.stringify(`(${resistantWorker.toString()})(require)`)},'worker',settings.address,settings.token], {stdio:'ignore'});
      }
    });
  });
  await released;
  assert.notEqual(settings.mode, 'nonzero', 'deliberate owned runtime failure');
});
`;
}

function diagnosticTuples(record, owned) {
  assert.equal(record.error, null);
  assert.equal(record.signal, null);
  assert.equal(record.stderr, '');
  assert.ok(record.stdout.endsWith('\n'));
  const diagnostics = [];
  let previous;
  for (const line of record.stdout.replaceAll('\r\n', '\n').split('\n')) {
    const match = line.match(/^(.+)\((\d+),(\d+)\): error (TS\d+): (.*)$/);
    if (match) {
      const file = path.resolve(owned, 'packages/tenancy', match[1]);
      const drizzle = path.join(owned, 'node_modules/drizzle-orm') + path.sep;
      assert.ok(file.startsWith(drizzle), `Unexpected local diagnostic: ${line}`);
      previous = [file.slice(drizzle.length), +match[2], +match[3], match[4], match[5]];
      diagnostics.push(previous);
    } else if (previous && /^ {2,}\S/.test(line)) previous[4] += `\n${line}`;
    else {
      previous = undefined;
      assert.ok(line === '' || line.startsWith('TSFILE: ') || path.isAbsolute(line), `Unparsed compiler line: ${line}`);
    }
  }
  return sorted(diagnostics);
}

function copySnapshot(owned, audit) {
  // The historical audit remains the independent signal/diagnostic oracle. A
  // current receipt is ONLY a caller-hash-pinned finite fixture input manifest,
  // never installed G5 admission. This includes015–017 source files and mysql2.
  const receiptPin = process.env.RLS_009_SNAPSHOT_RECEIPT_SHA256;
  if (receiptPin !== undefined) {
    assert.match(receiptPin, /^[a-f0-9]{64}$/);
    const bytes = fs.readFileSync(path.join(root, 'packages/tenancy/.checked-test-receipt.json'));
    assert.equal(sha(bytes), receiptPin, 'Coordinator must freeze the fresh input receipt');
    const receipt = JSON.parse(bytes); assert.equal(receipt.format, 1); assert.equal(receipt.target, 'test');
    const originalTests = new Set(Object.keys(audit.physicalSnapshot.files).filter(name => name.startsWith('packages/tenancy/tests/')));
    const hashes = {};
    for (const [source, expected] of Object.entries(receipt.inputs)) {
      assert.ok(source.startsWith(root + path.sep) && fs.realpathSync(source) === source);
      const name = path.relative(root, source);
      if (name.startsWith('packages/tenancy/tests/') && !originalTests.has(name)) continue;
      const stat = fs.lstatSync(source); assert.ok(stat.isFile() && stat.nlink === 1 && !(stat.mode & 0o7000));
      const body = fs.readFileSync(source); assert.equal(sha(body), expected, 'Fresh fixture input changed: ' + name);
      const destination = path.join(owned, name); fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.writeFileSync(destination, body, { flag: 'wx', mode: stat.mode & 0o777 }); hashes[name] = expected;
    }
    assert.ok(Object.hasOwn(hashes, 'node_modules/mysql2/package.json'));
    for (const [name, expected] of Object.entries(remediation)) assert.equal(hashes[name], expected, 'Fresh fixture must match the explicit remediation freeze');
    return hashes;
  }
  const inputs = Object.entries(audit.physicalSnapshot.files)
    .filter(([file]) => file !== 'packages/tenancy/scripts/checked-tooling.test.mjs');
  const hashes = {};
  for (const [file, historicalHash] of inputs) {
    const expected = remediation[file] ?? historicalHash;
    const source = path.join(root, file);
    assert.ok(fs.lstatSync(source).isFile());
    const bytes = fs.readFileSync(source);
    assert.equal(sha(bytes), expected, `Frozen input changed: ${file}`);
    const target = path.join(owned, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, bytes);
    hashes[file] = expected;
  }
  const lock = json(path.join(owned, 'package-lock.json'));
  for (const dependency of audit.physicalSnapshot.dependencies) {
    const name = dependency.path;
    assert.ok(name.startsWith('node_modules/') && !name.split('/').includes('..'));
    assert.equal(lock.packages[name]?.link, undefined, 'Workspace alias forbidden');
    assert.equal(lock.packages[name]?.version, dependency.version);
    const source = path.join(root, name);
    const target = path.join(owned, name);
    const before = tree(source); // rejects symlinks, including workspace-source links.
    assert.equal(json(path.join(source, 'package.json')).version, dependency.version);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.cpSync(source, target, { recursive: true, dereference: false });
    assert.deepEqual(tree(target), before, `Dependency copy changed: ${name}`);
  }
  return hashes;
}

async function prepare(supervisor, audit, context) {
  const command = supervisor.start('compile-checked.mjs', ['test']);
  const record = await bounded(command.closed, 120_000, 'fresh focal preparation');
  context.diagnostic(`prepare wrapper=${record.code}; native checker/emitter verified separately`);
  assert.equal(record.error, null);
  assert.equal(record.signal, null);
  assert.equal(record.code, 0, record.stdout + record.stderr);
  const pkg = path.join(supervisor.owned, 'packages/tenancy');
  const result = json(path.join(pkg, '.checked-test-last.json'));
  const oracle = sorted(audit.archives.test[0].diagnostics.filter(diagnostic => diagnostic.code === 'TS2420').map(diagnostic => [
    diagnostic.file.split('/node_modules/drizzle-orm/')[1], diagnostic.line,
    diagnostic.column, diagnostic.code, diagnostic.message,
  ]));
  assert.equal(oracle.length, 4);
  for (const [phase, expectedExit] of [[result.full, 1], [result.checked, 1], [result.emitted, 2]]) {
    assert.equal(phase.record.exit, expectedExit, 'Native FAIL must not become zero');
    assert.deepEqual(diagnosticTuples(phase.record, supervisor.owned), oracle);
    const options = phase.effective.compilerOptions;
    assert.equal(options.strict, true);
    assert.equal(options.skipLibCheck, false);
    assert.equal(options.exactOptionalPropertyTypes, true);
    assert.equal(options.noEmitOnError, expectedExit !== 2);
    assert.notEqual(options.noCheck, true);
  }
  assert.equal(result.admission, 'WAIVER_APPLIED');
  assert.deepEqual(result.negatives.attempts.map(attempt => attempt.local.length), [16, 16]);
  assert.ok(fs.statSync(path.join(pkg, '.checked-test-receipt.json')).isFile());
  assert.equal(fs.existsSync(path.join(pkg, '.checked-lease')), false);
  context.diagnostic('fresh receipt; checker=1/target=1/emitter=2; exact4 (ADR0010); not TSC/G3 PASS');
}

function failed(record) {
  assert.equal(record.error, null, 'Do not confuse test harness spawn failure with runner failure');
  assert.equal(record.signal, null, 'Runner must handle the signal and finish teardown itself');
  assert.ok(Number.isInteger(record.code) && record.code !== 0, 'Expected deterministic nonzero runner exit');
}

test('SEC009-RUNNER-SIGNAL-01: black-box owned runtime lifecycle', async context => {
  assert.ok(Number(process.versions.node.split('.')[0]) >= 26, 'Required Node >=26');
  assert.ok(['darwin', 'linux'].includes(process.platform), 'POSIX process-group regression');
  const auditBytes = fs.readFileSync(path.join(root, auditFile));
  assert.equal(sha(auditBytes), auditHash, 'Independent oracle evidence changed');
  const audit = JSON.parse(auditBytes);
  for (const [file, expected] of Object.entries(remediation)) {
    assert.match(expected ?? '', /^[a-f0-9]{64}$/, `Coordinator must supply post-fix freeze hash for ${file}`);
    if (file.endsWith('/run-tests.mjs')) {
      assert.notEqual(expected, audit.physicalSnapshot.files[file], 'Unsafe pre-fix runner is not executable here');
    }
  }
  const ownership = crypto.randomUUID();
  const owned = fs.mkdtempSync(path.join(tempParent, '009-sig-'));
  const marker = path.join(owned, '.runner-signals-owner');
  const pkg = path.join(owned, 'packages/tenancy');
  const snapshots = [];
  const barriers = [];
  const priorCleanupFailures = [];
  function assertOwnedTree() {
    assert.equal(fs.realpathSync(owned), owned);
    assert.equal(fs.lstatSync(owned).isSymbolicLink(), false);
    const stat = fs.lstatSync(marker);
    assert.ok(stat.isFile() && !stat.isSymbolicLink());
    assert.equal(fs.readFileSync(marker, 'utf8'), ownership);
  }
  const execution = await captureOutcome(async () => {
    fs.writeFileSync(marker, ownership, { flag: 'wx' });
    const inputHashes = copySnapshot(owned, audit);
    const fixture = path.join(pkg, 'tests/runner-signal.test.ts');
    const signalExits = new Map();
    const scenarios = [
      { name: 'SIGINT after runtime handshake', mode: 'hang', signal: 'SIGINT' },
      { name: 'SIGTERM after runtime handshake', mode: 'hang', signal: 'SIGTERM' },
      { name: 'SIGINT kills resistant worker and grandchild', mode: 'resistant', signal: 'SIGINT' },
      { name: 'SIGTERM kills resistant worker and grandchild', mode: 'resistant', signal: 'SIGTERM' },
      { name: 'natural runtime zero releases lease', mode: 'zero' },
      { name: 'natural runtime nonzero invalidates receipt', mode: 'nonzero' },
      { name: 'node:test hang timeout invalidates receipt', mode: 'timeout' },
      { name: 'foreign lease and output survive refusal', mode: 'foreign' },
      { name: 'changed input invalidates fresh receipt before execution', mode: 'changed' },
    ];
    for (const scenario of scenarios) {
      await context.test(scenario.name, async subtest => {
        const token = crypto.randomUUID();
        const supervisor = new Supervisor(owned, token);
        const barrier = new Barrier(path.join(owned, 's'), token);
        snapshots.push(supervisor);
        barriers.push(barrier);
        const lease = path.join(pkg, '.checked-lease');
        const receipt = path.join(pkg, '.checked-test-receipt.json');
        const output = path.join(pkg, '.test-dist');
        let foreignMarker;
        let modified;
        let original;
        const scenarioExecution = await captureOutcome(async () => {
          await barrier.listen();
          fs.writeFileSync(fixture, suiteSource(barrier.address, token, scenario.mode));
          await prepare(supervisor, audit, subtest);
          if (scenario.mode === 'changed') {
            const source = path.join(pkg, 'src/contracts.ts');
            original = fs.readFileSync(source);
            modified = source;
            fs.appendFileSync(modified, '\n// owned receipt consumption mutation\n');
          }
          let foreignLease;
          let foreignOutput;
          if (scenario.mode === 'foreign') {
            fs.mkdirSync(lease);
            foreignMarker = path.join(lease, 'foreign-owner');
            fs.writeFileSync(foreignMarker, token, { flag: 'wx' });
            foreignLease = tree(lease);
            foreignOutput = tree(output);
          }
          const runner = supervisor.start('run-tests.mjs');
          if (['changed', 'foreign'].includes(scenario.mode)) {
            failed(await bounded(runner.closed, 15_000, 'refuse invalid consumption'));
            assert.equal(barrier.messages.size, 0, 'Invalid admission must not start our suite');
            if (scenario.mode === 'foreign') {
              assert.deepEqual(tree(lease), foreignLease, 'Foreign lease must not be removed or rewritten');
              assert.deepEqual(tree(output), foreignOutput, 'Foreign output must not be removed or rewritten');
            } else {
              assert.equal(fs.existsSync(receipt), false, 'Changed inputs must revoke receipt');
              assert.equal(fs.existsSync(lease), false);
            }
          } else {
            const roles = scenario.mode === 'resistant' ? ['suite', 'worker', 'grandchild'] : ['suite'];
            await barrier.ready(roles, runner);
            const identities = supervisor.identify(barrier.messages, runner);
            subtest.diagnostic(JSON.stringify({ handshake: [...barrier.messages.values()], processes: identities }));
            assert.ok(fs.existsSync(lease), 'Runtime must retain the lease until complete');
            if (scenario.signal) {
              const activeLease = tree(lease);
              const activeOutput = tree(output);
              const activeReceipt = fs.readFileSync(receipt);
              const competing = supervisor.start('compile-checked.mjs', ['test']);
              failed(await bounded(competing.closed, 15_000, 'preparation must refuse active runtime lease'));
              assert.deepEqual(tree(lease), activeLease);
              assert.deepEqual(tree(output), activeOutput);
              assert.deepEqual(fs.readFileSync(receipt), activeReceipt, 'Refused competing prepare must not revoke active admission');
              // Only this PID, not its process group: exercises forwarding by CLI.
              barrier.tearingDown = true;
              process.kill(runner.child.pid, scenario.signal);
            } else {
              barrier.tearingDown = true;
              if (scenario.mode !== 'timeout') barrier.release();
            }
            const record = await bounded(runner.closed, 15_000, 'runner handles completion and teardown');
            subtest.diagnostic(JSON.stringify({ runnerExit: record.code, signal: record.signal,
              stdout: record.stdout, stderr: record.stderr }));
            if (scenario.mode === 'zero') {
              assert.equal(record.error, null);
              assert.equal(record.signal, null);
              assert.equal(record.code, 0, record.stdout + record.stderr);
            } else {
              failed(record);
              if (scenario.signal) {
                if (signalExits.has(scenario.signal)) assert.equal(record.code, signalExits.get(scenario.signal), 'Signal exit must be deterministic across cooperative/resistant descendants');
                else signalExits.set(scenario.signal, record.code);
              }
              assert.equal(fs.existsSync(receipt), false, 'Failure/cancellation must revoke receipt');
            }
            assert.equal(fs.existsSync(lease), false, 'Owned lease must be released after full runtime lifetime');
          }
          // This assertion precedes emergency finally cleanup. A faulty runner
          // cannot become green merely because our supervisor reaps its orphans.
          await supervisor.absent('runner itself leaves zero known PIDs/PGIDs');
          if (barrier.failure) throw barrier.failure;
        });
        const cleanupFailures = await collectCleanupFailures([
          () => supervisor.cleanup(),
          () => barrier.close(),
          () => {
            if (modified) {
              assertOwnedTree();
              const stat = fs.lstatSync(modified);
              assert.ok(stat.isFile() && !stat.isSymbolicLink(), 'Refuse foreign source restoration');
              fs.writeFileSync(modified, original);
            }
          },
          () => {
            if (foreignMarker) {
              assertOwnedTree();
              const stat = fs.lstatSync(lease, { throwIfNoEntry: false });
              if (stat === undefined) return;
              assert.ok(stat.isDirectory() && !stat.isSymbolicLink(), 'Refuse foreign lease cleanup');
              const markerStat = fs.lstatSync(foreignMarker);
              assert.ok(markerStat.isFile() && !markerStat.isSymbolicLink());
              assert.equal(fs.readFileSync(foreignMarker, 'utf8'), token);
              assert.deepEqual(fs.readdirSync(lease), ['foreign-owner']);
              fs.rmSync(lease, { recursive: true }); // only our deliberately foreign fixture.
            }
          },
          () => { assert.deepEqual(supervisor.residual(), []); },
        ]);
        cleanupFailures.push(...await collectCleanupFailures([
          () => {
            if (!cleanupFailures.length) subtest.diagnostic('finally: zero owned PIDs/PGIDs; barrier closed');
          },
        ]));
        priorCleanupFailures.push(...cleanupFailures);
        settleOutcome(scenarioExecution, cleanupFailures);
      });
      if (priorCleanupFailures.length) break; // Contain uncertainty; never continue as green.
    }
    // Assert that we never silently tested a moving remediation or other writer.
    for (const [file, expected] of Object.entries(inputHashes)) {
      assert.equal(sha(fs.readFileSync(path.join(root, file))), expected, `Source moved during test: ${file}`);
    }
  });
  const cleanupFailures = [...priorCleanupFailures, ...await collectCleanupFailures([
    ...snapshots.map(supervisor => () => supervisor.cleanup()),
    ...barriers.map(barrier => () => barrier.close()),
    ...snapshots.map(supervisor => () => { assert.deepEqual(supervisor.residual(), []); }),
    assertOwnedTree,
  ])];
  // Write only status/owned IDs, never arbitrary primary/cleanup causes or config.
  cleanupFailures.push(...await collectCleanupFailures([() => {
    assertOwnedTree();
    fs.writeFileSync(path.join(owned, '.runner-cleanup-state.json'), JSON.stringify({
      observation: 'before-root-removal', outerPrimaryRejected: execution.status === 'rejected',
      cleanupFailureCount: cleanupFailures.length,
      ownedPids: [...new Set(snapshots.flatMap(supervisor => [...supervisor.pids]))],
      ownedGroups: [...new Set(snapshots.flatMap(supervisor => [...supervisor.groups]))],
      preservationRequired: cleanupFailures.length > 0,
    }), { flag: 'wx' });
  }]));
  if (!cleanupFailures.length) {
    cleanupFailures.push(...await collectCleanupFailures([() => {
      assertOwnedTree();
      fs.rmSync(owned, { recursive: true });
      assert.equal(fs.existsSync(owned), false);
      context.diagnostic('owned temporary tree removed; zero owned process groups');
    }]));
  }
  if (cleanupFailures.length) {
    cleanupFailures.push(...await collectCleanupFailures([
      () => { context.diagnostic(`cleanup uncertain; owned tree/evidence preserved when ownership permits: ${owned}`); },
    ]));
  }
  settleOutcome(execution, cleanupFailures);
});
