// Opt-in private QA runner. No credentials, SQL, rows, raw child output or errors are logged.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import { createRequire } from 'node:module';
import { createHash, randomBytes } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { spawn, spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

const NODE = '/Users/satanare/.nvm/versions/node/v26.13.0/bin/node', NPM = '/Users/satanare/.nvm/versions/node/v26.13.0/bin/npm';
const BASE = '/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const WORKER = path.join(ROOT, 'docs/qa/evidence/017-external-postgres-worker.mjs');
const WORKER_SHA = '7df2a9892cc661be4f341a949354e09b7ac4a2086988c932bfe108ce782dc39c';
const ARTIFACT = path.join(ROOT, 'docs/qa/evidence/014-cli-final-consumerResources-014-run-6ke6Qr-rls-drizzle-tenancy-internal-0.0.0.tgz');
const ARTIFACT_SHA = '08d00b5ad3a87d2e36f14ab374677f21dd169f1233849e60cec41536d0efecf2';
const ARTIFACT_SHA512 = '3ef4ca98d0cb2d57cbb31d2e7184b0ea9f79418dc097da7d043e5dca5550b3820a7cff1a748ebe1ee8f02f1f1c2349fc537a587666dca0d6d1a65d76edb5f190';
const CASES = ['ROLE', 'OUTSIDE', 'IDENTITY', 'ORGANIZATION', 'ACCOUNTS_A', 'ACCOUNTS_B', 'HEALTHY_REUSE', 'CROSS_WRITE',
  'CRUD_ROLLBACK', 'EMPTY_DENY', 'CONCURRENT', 'native-second', 'native-last', 'ack-second', 'ack-last', 'CLEAN_FINAL'];
const I = { oa: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', ob: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', sa: '11111111-1111-4111-8111-111111111111',
  sb: '22222222-2222-4222-8222-222222222222', aa: '33333333-3333-4333-8333-333333333333', ab: '44444444-4444-4444-8444-444444444444' };
const sha = x => createHash('sha256').update(x).digest('hex');
const canon = x => x === null || typeof x !== 'object' ? JSON.stringify(x)
  : Array.isArray(x) ? '[' + x.map(canon).join(',') + ']' : '{' + Object.keys(x).sort().map(k => JSON.stringify(k) + ':' + canon(x[k])).join(',') + '}';
function failures(primary, cleanup) {
  const all = primary.present ? [primary.value] : []; for (const e of cleanup) if (!all.some(x => Object.is(x, e))) all.push(e);
  if (all.length === 1) throw all[0]; if (all.length) throw new AggregateError(all, 'PRIVATE_FAILURE');
}
const exact = (x, keys) => { assert(x && Object.getPrototypeOf(x) === Object.prototype); assert.deepEqual(Object.keys(x).sort(), [...keys].sort()); };
const positive = x => assert(Number.isSafeInteger(x) && x > 0);
function plain(filename) { for (let p = path.dirname(filename); ; p = path.dirname(p)) { const s = fs.lstatSync(p); assert(s.isDirectory() && !s.isSymbolicLink()); if (path.dirname(p) === p) break; } }
function bytes(filename, max = 16 * 1024 * 1024) {
  plain(filename); const fd = fs.openSync(filename, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
  try { const a = fs.fstatSync(fd, { bigint: true }); assert(a.isFile() && a.nlink === 1n && a.size <= BigInt(max) && !(Number(a.mode) & 0o7000));
    const b = fs.readFileSync(fd), z = fs.fstatSync(fd, { bigint: true }), p = fs.lstatSync(filename, { bigint: true });
    for (const k of ['dev', 'ino', 'size', 'mtimeNs', 'ctimeNs']) assert(a[k] === z[k] && z[k] === p[k]); assert(!p.isSymbolicLink()); return b;
  } finally { fs.closeSync(fd); }
}
function archive() {
  const packed = bytes(ARTIFACT); assert.equal(packed.length, 54322); assert.equal(sha(packed), ARTIFACT_SHA);
  assert.equal(createHash('sha512').update(packed).digest('hex'), ARTIFACT_SHA512);
  const data = gunzipSync(packed, { maxOutputLength: 16 * 1024 * 1024 }), files = new Map(); let offset = 0;
  const field = (b, a, z) => b.subarray(a, z).toString('ascii').replace(/\0.*$/s, '');
  const octal = value => { assert(/^[0-7]+$/.test(value.trim())); return Number.parseInt(value.trim(), 8); };
  while (offset + 512 <= data.length && data.subarray(offset, offset + 512).some(x => x !== 0)) {
    const h = data.subarray(offset, offset + 512), sum = [...h].reduce((n, b, i) => n + (i >= 148 && i < 156 ? 32 : b), 0);
    assert.equal(octal(field(h, 148, 156)), sum); assert.equal(field(h, 257, 263), 'ustar'); assert([0, 48].includes(h[156]));
    const name = [field(h, 345, 500), field(h, 0, 100)].filter(Boolean).join('/'), size = octal(field(h, 124, 136)), mode = octal(field(h, 100, 108));
    assert(name.startsWith('package/') && !name.split('/').some(x => !x || x === '.' || x === '..') && !name.includes('\\') && !files.has(name));
    assert(size < 2 * 1024 * 1024 && offset + 512 + size <= data.length && [0o644, 0o755].includes(mode));
    const content = data.subarray(offset + 512, offset + 512 + size); files.set(name, { bytes: size, sha256: sha(content), mode, content });
    offset += 512 + Math.ceil(size / 512) * 512;
  }
  assert(data.length - offset >= 1024 && data.subarray(offset).every(x => x === 0)); assert.equal(files.size, 59);
  const metadata = JSON.parse(files.get('package/package.json').content.toString('utf8'));
  assert.equal(metadata.name, '@rls-drizzle/tenancy-internal'); assert.equal(metadata.version, '0.0.0');
  assert.deepEqual(Object.keys(metadata.exports).sort(), ['.', './cli', './drizzle', './nest']);
  assert.equal(files.get('package/dist/cli/main.js').mode, 0o755); assert(files.get('package/dist/cli/main.js').content.toString('utf8').startsWith('#!/usr/bin/env node\n'));
  return { files, metadata, sri: 'sha512-' + Buffer.from(ARTIFACT_SHA512, 'hex').toString('base64') };
}
function installed(directory, frozen) {
  const folder = path.join(directory, 'node_modules/@rls-drizzle/tenancy-internal'), names = [];
  const walk = d => { plain(path.join(d, '_')); for (const name of fs.readdirSync(d)) { const file = path.join(d, name), s = fs.lstatSync(file);
    assert(!s.isSymbolicLink()); if (s.isDirectory()) walk(file); else { const key = 'package/' + path.relative(folder, file), entry = frozen.files.get(key); assert(entry);
      const content = bytes(file); assert.equal(content.length, entry.bytes); assert.equal(sha(content), entry.sha256); assert.equal(s.mode & 0o7777, entry.mode); names.push(key); } } };
  walk(folder); assert.deepEqual(names.sort(), [...frozen.files.keys()].sort());
  for (const entry of Object.values(frozen.metadata.exports)) for (const target of Object.values(entry)) {
    assert(typeof target === 'string' && target.startsWith('./dist/')); assert(fs.realpathSync(path.join(folder, target)).startsWith(folder + '/'));
  }
  for (const [name, version] of [['pg', '8.23.1'], ['pg-pool', '3.14.0'], ['drizzle-orm', '1.0.0-rc.5'], ['@types/pg', '8.23.1'], ['mysql2', '3.24.6']]) assert.equal(JSON.parse(bytes(path.join(directory, 'node_modules', name, 'package.json'))).version, version);
  const lock = JSON.parse(bytes(path.join(directory, 'package-lock.json'))), entry = lock.packages['node_modules/@rls-drizzle/tenancy-internal'];
  assert(!entry.link && entry.integrity === frozen.sri && entry.resolved.startsWith('file:'));
  assert.equal(fs.realpathSync(path.resolve(directory, entry.resolved.slice(5))), ARTIFACT);
}
function members() {
  const p = spawnSync('/bin/ps', ['-axo', 'pid=,pgid='], { encoding: 'utf8', timeout: 2000, maxBuffer: 1024 * 1024, env: { PATH: '/usr/bin:/bin', LANG: 'C' } });
  assert(p.status === 0 && !p.error && !p.signal); const found = [];
  for (const line of p.stdout.trim().split('\n')) { const m = /^\s*(\d+)\s+(\d+)\s*$/.exec(line); assert(m); if (Number(m[2]) === process.pid && ![process.pid, p.pid].includes(Number(m[1]))) found.push(Number(m[1])); }
  assert(new RegExp('(?:^|\\n)\\s*' + process.pid + '\\s+' + process.pid + '\\s*(?:\\n|$)').test(p.stdout)); return found;
}
// Two finite child operations only; outer original009 retains group supervision.
async function childOperation(command, args, cwd, env, timeout, onMessage, ipc = false) {
  assert(timeout === 90000 && (command === NPM && !ipc && args.join(' ') === 'install --engine-strict --no-audit --no-fund'
    || command === NODE && ipc && args.length === 1 && args[0] === path.join(cwd, 'worker.mjs')));
  const child = spawn(command, args, { cwd, env, detached: false, shell: false, stdio: ipc ? ['ignore', 'pipe', 'pipe', 'ipc'] : ['ignore', 'pipe', 'pipe'] });
  const result = { pid: child.pid ?? null, nativeExit: null, signal: null, deadline: false, forced: false, outputBytes: 0, spawnFailed: false, protocolFailed: false, startedAt: new Date().toISOString(), endedAt: null };
  let closed = false, killTimer, failure;
  const stop = () => { if (closed) return; result.forced = true; child.kill('SIGTERM'); killTimer ??= setTimeout(() => { if (!closed) child.kill('SIGKILL'); }, 1000); };
  const timer = setTimeout(() => { result.deadline = true; stop(); }, timeout);
  for (const stream of [child.stdout, child.stderr]) stream.on('data', chunk => { result.outputBytes += chunk.length; if (ipc || result.outputBytes > 4 * 1024 * 1024) { result.protocolFailed = true; stop(); } });
  child.once('error', () => { result.spawnFailed = true; stop(); });
  let chain = Promise.resolve();
  if (ipc) child.on('message', message => { chain = chain.then(() => onMessage(message, child)).catch(error => { failure ??= error; result.protocolFailed = true; stop(); }); });
  const cancel = () => stop(); process.once('SIGINT', cancel); process.once('SIGTERM', cancel);
  await new Promise(resolve => { child.once('close', (code, signal) => { closed = true; result.nativeExit = code; result.signal = signal; resolve(); }); });
  clearTimeout(timer); if (killTimer) clearTimeout(killTimer); process.removeListener('SIGINT', cancel); process.removeListener('SIGTERM', cancel);
  await chain; result.endedAt = new Date().toISOString(); if (failure) result.protocolFailed = true; return result;
}
function checkFacts(id, f, roleOid) {
  if (id === 'ROLE') { exact(f, ['oid', 'same', 'rolsuper', 'rolbypassrls', 'rolcreatedb', 'rolcreaterole', 'rolinherit', 'rolreplication', 'memberships', 'owns']);
    assert.deepEqual(f, { oid: roleOid, same: true, rolsuper: false, rolbypassrls: false, rolcreatedb: false, rolcreaterole: false, rolinherit: false, rolreplication: false, memberships: 0, owns: false }); }
  else if (['OUTSIDE', 'CLEAN_FINAL'].includes(id)) { exact(f, ['pid', 'counts', 'absent']); positive(f.pid); assert.deepEqual(f.counts, [0, 0, 0]); assert.equal(f.absent, 3); }
  else if (['IDENTITY', 'ORGANIZATION', 'ACCOUNTS_A', 'ACCOUNTS_B'].includes(id)) {
    exact(f, ['pid', 'users', 'organizations', 'contacts', 'settings', ...(id === 'ORGANIZATION' ? ['optionalSubjectAbsent'] : [])]); positive(f.pid); const b = id === 'ACCOUNTS_B', identity = id === 'IDENTITY';
    if (id === 'ORGANIZATION') assert.equal(f.optionalSubjectAbsent, true);
    assert.deepEqual(f.users, [b ? 2 : 1]); assert.deepEqual(f.organizations, identity ? [] : [b ? 2 : 1]); assert.deepEqual(f.contacts, id.startsWith('ACCOUNTS') ? [b ? 3 : 1] : []);
    assert.equal(f.settings, identity ? 1 : id === 'ORGANIZATION' ? 2 : 3);
  } else if (id === 'HEALTHY_REUSE') { exact(f, ['pids', 'units', 'rollback', 'absent']); assert.equal(f.pids.length, 5); f.pids.forEach(positive); assert.equal(new Set(f.pids).size, 1); assert.equal(f.units, 3); assert.equal(f.rollback, 1); assert.equal(f.absent, 3); }
  else if (id === 'CROSS_WRITE') { exact(f, ['sqlstate', 'causeDepth', 'inserted']); assert.deepEqual(f, { sqlstate: '42501', causeDepth: 1, inserted: 0 }); }
  else if (id === 'CRUD_ROLLBACK') { exact(f, ['inserted', 'updated', 'deleted', 'rollbackIdentity']); assert.deepEqual(f, { inserted: 1, updated: 1, deleted: 1, rollbackIdentity: true }); }
  else if (id === 'EMPTY_DENY') { exact(f, ['acquired', 'works', 'code']); assert.deepEqual(f, { acquired: 0, works: 0, code: 'CONTEXT_EMPTY_DENIED' }); }
  else if (id === 'CONCURRENT') { exact(f, ['entered', 'pids', 'contacts']); assert.equal(f.entered, 2); assert.equal(f.pids.length, 2); f.pids.forEach(positive); assert.equal(new Set(f.pids).size, 2); assert.deepEqual(f.contacts, [1, 3]); }
  else {
    exact(f, ['target', 'native', 'sqlstate', 'code', 'works', 'called', 'confirmed', 'preflights', 'setterKeys', 'firstSetterIndex', 'rollback', 'rollbackAck', 'commit', 'removed', 'clientEnded', 'before', 'after', 'clean']);
    const native = id.startsWith('native'), target = id.endsWith('second') ? 2 : 3;
    assert.equal(f.target, target); assert.equal(f.native, native); assert.equal(f.sqlstate, native ? '22012' : null); assert.equal(f.code, native ? null : 'TENANT_TRANSACTION_COMMAND_UNCONFIRMED');
    assert.equal(f.works, 0); assert.equal(f.called, target); assert.equal(f.confirmed, native ? target - 1 : target); assert.deepEqual(f.preflights, [0, 1, 2]); assert.deepEqual(f.setterKeys, [0, 1, 2].slice(0, target));
    assert.equal(f.firstSetterIndex, 4); for (const k of ['rollback', 'rollbackAck', 'removed', 'clientEnded']) assert.equal(f[k], 1); assert.equal(f.commit, 0);
    positive(f.before); positive(f.after); assert.notEqual(f.before, f.after); assert.equal(f.clean, true);
  }
}

async function main() {
  assert(process.env.RLS017_ALLOW_EXTERNAL_CREATE === '1'); assert.equal(process.version, 'v26.13.0'); assert.equal(fs.realpathSync(process.execPath), fs.realpathSync(NODE)); assert.equal(fs.realpathSync(process.cwd()), ROOT);
  assert(process.argv.length === 4 && process.argv[2] === '--report' && path.isAbsolute(process.argv[3])); const reportFile = path.resolve(process.argv[3]);
  assert.equal(path.dirname(reportFile), path.join(ROOT, 'docs/qa/evidence')); assert(/^017-external-postgres-[a-z0-9-]+\.json$/.test(path.basename(reportFile))); plain(reportFile);
  assert.equal(fs.statSync(path.dirname(reportFile)).uid, process.getuid());
  try { fs.lstatSync(reportFile); assert.fail('PRIVATE_REPORT_EXISTS'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const runId = randomBytes(16).toString('hex'), nonce = randomBytes(16).toString('hex'), suffix = randomBytes(12).toString('hex');
  const dbName = 'rls017_' + suffix, roleName = 'rls017r_' + suffix, marker = 'rls017:' + runId + ':' + nonce;
  const report = { format: 1, runId, outcome: 'RUNNING', stage: 'INSTALL', artifactSha256: ARTIFACT_SHA, artifactSha512: ARTIFACT_SHA512,
    toolchain: { node: process.version, npm: '11.20.0', pg: '8.23.1', pgPool: '3.14.0', drizzle: '1.0.0-rc.5', mysql2Development: '3.24.6' },
    install: null, worker: null, cases: [], catalogValidated: false, oracleChecks: 0, server: null, temporary: null,
    owned: { dbName, roleName, dbOid: null, roleOid: null, ownerOid: null, markerSha256: sha(marker), dbAttempted: false, roleAttempted: false, dbAck: false, roleAck: false, dbMarked: false, roleMarked: false },
    cleanup: { forced: false, runtimeSessionsAbsent: null, dbAbsent: null, roleAbsent: null, adminClosed: false, tmpAbsent: false, childrenAbsent: false, outerGroupAbsent: 'OUTER_OBSERVER_REQUIRED', codes: [] },
    deadlines: { workMs: 200000, installMs: 90000, workerMs: 90000, cleanupMs: 25000, queryMs: 5000, lockMs: 2000, originalOuterMs: 240000 },
    credentialPrinted: false, limits: ['Experimental artifact/native type waiver unchanged; no new typecheck', 'Admin is provisioning/oracle only, never RLS proof', 'Existing DBs/PUBLIC grants outside the new DB are untouched', 'Only runtime query-hook faults identified here; no ORM patch', 'Live runner cannot prove its own PGID absent; original009 outer observer required'] };
  // One newly-created projection journal only; never rewrite an existing report/proof.
  const reportFd = fs.openSync(reportFile, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL | fs.constants.O_NOFOLLOW, 0o600);
  const reportIdentity = fs.fstatSync(reportFd, { bigint: true });
  const persist = () => {
    const actual = fs.lstatSync(reportFile, { bigint: true });
    assert(actual.isFile() && !actual.isSymbolicLink() && actual.nlink === 1n && actual.uid === BigInt(process.getuid()) && (Number(actual.mode) & 0o7777) === 0o600 && actual.dev === reportIdentity.dev && actual.ino === reportIdentity.ino);
    const data = Buffer.from(JSON.stringify(report, null, 2) + '\n');
    fs.ftruncateSync(reportFd, 0); assert.equal(fs.writeSync(reportFd, data, 0, data.length, 0), data.length); fs.fsyncSync(reportFd);
  };
  let temp, tempIdentity, maintenance, database, serverHash, adminOid, DatabaseError, primary = { present: false }, workEnd = performance.now() + 200000, interrupted = false;
  const interrupt = () => { interrupted = true; }; process.on('SIGINT', interrupt); process.on('SIGTERM', interrupt);
  const within = () => { assert(!interrupted && performance.now() < workEnd); };
  const quote = (name, prefix) => { assert(new RegExp('^' + prefix + '[a-f0-9]{24}$').test(name)); return '"' + name + '"'; };
  const dbId = quote(dbName, 'rls017_'), roleId = quote(roleName, 'rls017r_');
  const q = async (client, query, values) => { within(); return client.query(query, values); };
  const observeServer = async client => {
    const r = (await q(client, "SELECT current_setting('server_version_num')::int AS version,r.oid::int AS oid,session_user=current_user AS same,rolsuper,rolbypassrls,rolcreatedb,rolcreaterole,(SELECT system_identifier::text FROM pg_catalog.pg_control_system()) AS system FROM pg_roles r WHERE rolname=current_user")).rows[0];
    assert(r.version === 180006 && r.same && r.rolsuper && r.rolbypassrls && r.rolcreatedb && r.rolcreaterole); return { version: r.version, oid: r.oid, hash: sha(r.system) };
  };
  const databaseRecord = async () => (await q(maintenance, "SELECT oid::int AS oid,datdba::int AS owner,datistemplate,pg_catalog.shobj_description(oid,'pg_database') AS marker FROM pg_database WHERE datname=$1", [dbName])).rows;
  const roleRecord = async () => (await q(maintenance, "SELECT oid::int AS oid,rolsuper,rolbypassrls,rolcreatedb,rolcreaterole,rolinherit,rolreplication,rolcanlogin,pg_catalog.shobj_description(oid,'pg_authid') AS marker,(SELECT count(*)::int FROM pg_auth_members WHERE member=r.oid OR roleid=r.oid) AS memberships FROM pg_roles r WHERE rolname=$1", [roleName])).rows;
  const ownedDb = async () => { assert(report.owned.dbAck && report.owned.dbMarked); const rows = await databaseRecord(); assert.equal(rows.length, 1); assert.deepEqual(rows[0], { oid: report.owned.dbOid, owner: adminOid, datistemplate: false, marker }); };
  const ownedRole = async () => { assert(report.owned.roleAck && report.owned.roleMarked); const rows = await roleRecord(); assert.equal(rows.length, 1);
    assert.deepEqual(rows[0], { oid: report.owned.roleOid, rolsuper: false, rolbypassrls: false, rolcreatedb: false, rolcreaterole: false, rolinherit: false, rolreplication: false, rolcanlogin: true, marker, memberships: 0 }); };
  const expected = {
    users: [{ id: 1, subject: I.sa, label: 'USER_A' }, { id: 2, subject: I.sb, label: 'USER_B' }],
    organizations: [{ id: 1, organization: I.oa, label: 'ORG_A' }, { id: 2, organization: I.ob, label: 'ORG_B' }],
    contacts: [[1, I.oa, I.aa, I.sa, 'CONTACT_A'], [2, I.oa, I.ab, I.sa, 'CONTACT_OTHER'], [3, I.ob, I.ab, I.sb, 'CONTACT_B'], [4, I.oa, I.aa, I.sb, 'CONTACT_SUBJECT_B'], [5, I.ob, I.aa, I.sa, 'CONTACT_ORG_B']].map(([id, organization, account, subject, label]) => ({ id, organization, account, subject, label })),
  };
  const oracle = async () => {
    assert.deepEqual((await q(database, 'SELECT id,subject_id::text AS subject,label FROM rls017.users ORDER BY id')).rows, expected.users);
    assert.deepEqual((await q(database, 'SELECT id,organization_id::text AS organization,label FROM rls017.organizations ORDER BY id')).rows, expected.organizations);
    assert.deepEqual((await q(database, 'SELECT id,organization_id::text AS organization,account_id::text AS account,subject_id::text AS subject,label FROM rls017.contacts ORDER BY id')).rows, expected.contacts); report.oracleChecks++;
  };
  try {
    persist(); members(); const frozen = archive(), workerBytes = bytes(WORKER); assert.equal(sha(workerBytes), WORKER_SHA);
    assert.equal(JSON.parse(bytes(path.resolve(path.dirname(fs.realpathSync(NPM)), '../package.json'))).version, '11.20.0');
    temp = fs.mkdtempSync(path.join(BASE, 'rls017-')); const stat = fs.lstatSync(temp, { bigint: true }); tempIdentity = { dev: stat.dev, ino: stat.ino };
    report.temporary = { basename: path.basename(temp), dev: String(stat.dev), ino: String(stat.ino), markerSha256: sha(runId + nonce), markerAck: false };
    fs.writeFileSync(path.join(temp, '.owned'), runId + nonce, { flag: 'wx', mode: 0o600 });
    report.temporary.markerAck = true; persist();
    for (const d of ['home', 'cache', 'tmp']) fs.mkdirSync(path.join(temp, d), { mode: 0o700 });
    for (const name of ['user.npmrc', 'global.npmrc']) fs.writeFileSync(path.join(temp, name), '', { flag: 'wx', mode: 0o600 });
    const environment = { PATH: path.dirname(NODE) + ':/usr/bin:/bin:/usr/sbin:/sbin', HOME: path.join(temp, 'home'), TMPDIR: path.join(temp, 'tmp'), LANG: 'C', LC_ALL: 'C', TZ: 'UTC' };
    fs.writeFileSync(path.join(temp, 'package.json'), JSON.stringify({ private: true, type: 'module', name: 'rls017-external-private', version: '0.0.0',
      dependencies: { '@rls-drizzle/tenancy-internal': 'file:' + ARTIFACT, 'drizzle-orm': '1.0.0-rc.5', pg: '8.23.1', '@types/pg': '8.23.1' }, devDependencies: { mysql2: '3.24.6' } }), { flag: 'wx', mode: 0o600 });
    fs.writeFileSync(path.join(temp, 'worker.mjs'), workerBytes, { flag: 'wx', mode: 0o600 });
    report.install = await childOperation(NPM, ['install', '--engine-strict', '--no-audit', '--no-fund'], temp, { ...environment,
      npm_config_cache: path.join(temp, 'cache'), npm_config_userconfig: path.join(temp, 'user.npmrc'), npm_config_globalconfig: path.join(temp, 'global.npmrc'), npm_config_registry: 'https://registry.npmjs.org/' }, 90000);
    assert(report.install.nativeExit === 0 && report.install.signal === null && !report.install.forced && !report.install.spawnFailed && !report.install.protocolFailed);
    installed(temp, frozen); assert.deepEqual(members(), []); report.installedLockSha256 = sha(bytes(path.join(temp, 'package-lock.json')));
    report.stage = 'AUTHORITY'; const source = parseEnv(bytes(path.join(ROOT, '.env'), 1024 * 1024).toString('utf8')).DATABASE_URL;
    assert(typeof source === 'string'); const original = new URL(source); assert(['postgres:', 'postgresql:'].includes(original.protocol)); assert(original.username && original.password && !original.hash);
    for (const key of original.searchParams.keys()) assert(['sslmode', 'sslrootcert'].includes(key));
    assert(['localhost', '127.0.0.1', '[::1]', '::1'].includes(original.hostname) || ['verify-full', 'verify-ca', 'require'].includes(original.searchParams.get('sslmode')));
    assert('/' + dbName !== original.pathname); const adminUrl = new URL(original); adminUrl.pathname = '/postgres';
    for (const key of Object.keys(process.env)) if (key.startsWith('PG') || key === 'DATABASE_URL') delete process.env[key];
    const req = createRequire(path.join(ROOT, 'package.json')); assert.equal(JSON.parse(bytes(req.resolve('pg/package.json'))).version, '8.23.1');
    // Metadata read only: pg-pool exports ".", not "./package.json".
    const poolEntry = req.resolve('pg-pool'); assert.equal(poolEntry, path.join(ROOT, 'node_modules/pg-pool/index.js'));
    const poolMetadata = JSON.parse(bytes(path.join(path.dirname(poolEntry), 'package.json')));
    assert(poolMetadata.name === 'pg-pool' && poolMetadata.version === '3.14.0');
    const { default: rootPg } = await import(req.resolve('pg')); DatabaseError = rootPg.DatabaseError;
    const config = connectionString => ({ connectionString, connectionTimeoutMillis: 5000, query_timeout: 5000, statement_timeout: 5000, lock_timeout: 2000, application_name: 'rls017-parent' });
    maintenance = new rootPg.Client(config(adminUrl.href)); maintenance.on('error', () => { interrupted = true; }); await maintenance.connect();
    const identity = await observeServer(maintenance); adminOid = identity.oid; serverHash = identity.hash; report.server = { version: identity.version, systemIdentifierSha256: serverHash }; report.owned.ownerOid = adminOid;
    assert.deepEqual(await databaseRecord(), []); assert.deepEqual(await roleRecord(), []); within();
    report.stage = 'CREATE_DB'; report.owned.dbAttempted = true; persist(); await q(maintenance, `CREATE DATABASE ${dbId} TEMPLATE template0`); report.owned.dbAck = true; persist();
    const newDb = await databaseRecord(); assert.equal(newDb.length, 1); assert.equal(newDb[0].owner, adminOid); report.owned.dbOid = newDb[0].oid; persist();
    await q(maintenance, `COMMENT ON DATABASE ${dbId} IS '${marker}'`); report.owned.dbMarked = true; await ownedDb(); persist();
    report.stage = 'CREATE_ROLE'; const password = randomBytes(32).toString('hex');
    await q(maintenance, 'BEGIN');
    report.owned.roleAttempted = true; persist(); await q(maintenance, `CREATE ROLE ${roleId} LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION PASSWORD '${password}'`);
    await q(maintenance, `COMMENT ON ROLE ${roleId} IS '${marker}'`); const createdRole = await roleRecord(); assert.equal(createdRole.length, 1); report.owned.roleOid = createdRole[0].oid; persist();
    await q(maintenance, 'COMMIT'); report.owned.roleAck = true; report.owned.roleMarked = true; persist(); await ownedRole();
    await q(maintenance, `REVOKE ALL ON DATABASE ${dbId} FROM PUBLIC`); await q(maintenance, `GRANT CONNECT ON DATABASE ${dbId} TO ${roleId}`);
    const newUrl = new URL(original); newUrl.pathname = '/' + dbName;
    database = new rootPg.Client(config(newUrl.href)); database.on('error', () => { interrupted = true; }); await database.connect();
    assert.deepEqual(await observeServer(database), { version: 180006, oid: adminOid, hash: serverHash }); report.stage = 'SCHEMA';
    await q(database, 'BEGIN'); await q(database, 'REVOKE ALL ON SCHEMA public FROM PUBLIC'); await q(database, 'CREATE SCHEMA rls017');
    await q(database, 'CREATE TABLE rls017.users(id integer PRIMARY KEY,subject_id uuid NOT NULL,label text NOT NULL)');
    await q(database, 'CREATE TABLE rls017.organizations(id integer PRIMARY KEY,organization_id uuid NOT NULL,label text NOT NULL)');
    await q(database, 'CREATE TABLE rls017.contacts(id integer PRIMARY KEY,organization_id uuid NOT NULL,account_id uuid NOT NULL,subject_id uuid NOT NULL,label text NOT NULL)');
    const expressions = { users: "subject_id=NULLIF(current_setting('app.user_id',true),'')::uuid", organizations: "organization_id=NULLIF(current_setting('app.tenant_id',true),'')::uuid",
      contacts: "organization_id=NULLIF(current_setting('app.tenant_id',true),'')::uuid AND account_id=ANY(NULLIF(current_setting('app.account_scope',true),'')::uuid[]) AND subject_id=NULLIF(current_setting('app.user_id',true),'')::uuid" };
    for (const [table, expression] of Object.entries(expressions)) {
      await q(database, `ALTER TABLE rls017.${table} ENABLE ROW LEVEL SECURITY`); await q(database, `ALTER TABLE rls017.${table} FORCE ROW LEVEL SECURITY`);
      await q(database, `CREATE POLICY tenant_policy ON rls017.${table} FOR ALL TO ${roleId} USING (${expression}) WITH CHECK (${expression})`);
      await q(database, `GRANT SELECT,INSERT,UPDATE,DELETE ON rls017.${table} TO ${roleId}`);
    }
    await q(database, `GRANT USAGE ON SCHEMA rls017 TO ${roleId}`);
    for (const row of expected.users) await q(database, 'INSERT INTO rls017.users VALUES($1,$2,$3)', [row.id, row.subject, row.label]);
    for (const row of expected.organizations) await q(database, 'INSERT INTO rls017.organizations VALUES($1,$2,$3)', [row.id, row.organization, row.label]);
    for (const row of expected.contacts) await q(database, 'INSERT INTO rls017.contacts VALUES($1,$2,$3,$4,$5)', [row.id, row.organization, row.account, row.subject, row.label]);
    await q(database, 'COMMIT');
    const catalog = (await q(database, "SELECT c.relname,c.relowner::int AS owner,c.relrowsecurity AS enabled,c.relforcerowsecurity AS forced,p.polcmd,p.polpermissive,p.polroles::oid[]::text AS roles,pg_get_expr(p.polqual,p.polrelid) AS using_expr,pg_get_expr(p.polwithcheck,p.polrelid) AS check_expr,(has_table_privilege($1,c.oid,'SELECT') AND has_table_privilege($1,c.oid,'INSERT') AND has_table_privilege($1,c.oid,'UPDATE') AND has_table_privilege($1,c.oid,'DELETE')) AS crud,has_table_privilege($1,c.oid,'TRUNCATE') AS can_truncate FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_policy p ON p.polrelid=c.oid WHERE n.nspname='rls017' ORDER BY c.relname", [roleName])).rows;
    assert.equal(catalog.length, 3); assert.deepEqual(catalog.map(r => r.relname), ['contacts', 'organizations', 'users']);
    for (const row of catalog) { assert(row.owner === adminOid && row.enabled && row.forced && row.polcmd === '*' && row.polpermissive && row.roles === '{' + report.owned.roleOid + '}' && row.using_expr === row.check_expr && row.crud && !row.can_truncate);
      for (const key of row.relname === 'contacts' ? ['app.tenant_id', 'app.account_scope', 'app.user_id'] : [row.relname === 'users' ? 'app.user_id' : 'app.tenant_id']) assert(row.using_expr.includes(key)); }
    const privileges = (await q(database, "SELECT has_database_privilege($1,current_database(),'CONNECT') AS can_connect,has_database_privilege($1,current_database(),'CREATE') AS can_create,has_database_privilege($1,current_database(),'TEMP') AS can_temp,has_schema_privilege($1,'rls017','USAGE') AS can_use,has_schema_privilege($1,'rls017','CREATE') AS schema_create", [roleName])).rows[0];
    assert.deepEqual(privileges, { can_connect: true, can_create: false, can_temp: false, can_use: true, schema_create: false }); report.catalogValidated = true; await oracle();
    const runtime = new URL(original); runtime.pathname = '/' + dbName; runtime.username = roleName; runtime.password = password;
    const binding = sha(canon({ runId, dbOid: report.owned.dbOid, roleOid: report.owned.roleOid, artifact: ARTIFACT_SHA, worker: WORKER_SHA, serverHash }));
    report.stage = 'WORKER'; persist(); let hello = false, closed = false, seq = 0, parentSeq = 1, count = 0;
    report.worker = await childOperation(NODE, [path.join(temp, 'worker.mjs')], temp, environment, 90000, async (message, child) => {
      within(); assert(Buffer.byteLength(JSON.stringify(message)) < 16384);
      const send = packet => new Promise((resolve, reject) => child.send(packet, error => error ? reject(new Error('PRIVATE_IPC')) : resolve()));
      if (!hello) { exact(message, ['kind', 'protocol', 'workerSha256']); assert.equal(message.kind, 'HELLO'); assert.equal(message.protocol, 1); assert.equal(message.workerSha256, WORKER_SHA); hello = true;
        await send({ kind: 'INIT', protocol: 1, runId, binding, sequence: 1, uri: runtime.href, roleOid: report.owned.roleOid }); return; }
      const { digest, ...body } = message; assert.equal(digest, sha(canon(body))); assert.equal(body.protocol, 1); assert.equal(body.runId, runId); assert.equal(body.binding, binding); assert.equal(body.sequence, ++seq); assert(!closed);
      if (body.kind === 'CASE') {
        exact(body, ['protocol', 'runId', 'binding', 'sequence', 'kind', 'id', 'outcome', 'facts']); assert.equal(body.id, CASES[count++]); assert(['PASS', 'FAIL', 'NOT_RUN'].includes(body.outcome));
        if (body.outcome === 'PASS') checkFacts(body.id, body.facts, report.owned.roleOid);
        else if (body.outcome === 'FAIL') { exact(body.facts, ['code', 'sqlstate']); assert.equal(body.facts.code, 'CASE_FAILED'); assert([null, '22012', '42501'].includes(body.facts.sqlstate)); }
        else exact(body.facts, []);
        await oracle(); report.cases.push({ id: body.id, outcome: body.outcome, facts: body.facts, independentOracle: true }); persist();
        await send({ kind: 'CONTINUE', runId, binding, sequence: ++parentSeq, id: body.id });
      } else {
        exact(body, ['protocol', 'runId', 'binding', 'sequence', 'kind', 'facts']); assert.equal(body.kind, 'CLOSED'); assert.equal(count, CASES.length);
        exact(body.facts, ['created', 'ended', 'total', 'waiting', 'tracked', 'errors']); assert.equal(body.facts.created, 2); assert.equal(body.facts.ended, 2);
        for (const key of ['total', 'waiting', 'tracked', 'errors']) assert.equal(body.facts[key], 0); closed = true;
      }
    }, true);
    assert(hello && closed && report.worker.nativeExit === 0 && report.worker.signal === null && !report.worker.forced && !report.worker.protocolFailed && !report.worker.spawnFailed && report.worker.outputBytes === 0);
    assert(report.cases.length === CASES.length && report.cases.every(c => c.outcome === 'PASS')); report.worker.closedAcknowledged = true;
    report.stage = 'ORACLE'; await oracle(); await ownedDb(); await ownedRole(); installed(temp, frozen); archive(); assert.equal(sha(bytes(WORKER)), WORKER_SHA);
    assert.equal(sha(bytes(path.join(temp, 'worker.mjs'))), WORKER_SHA); assert.equal(sha(bytes(path.join(temp, 'package-lock.json'))), report.installedLockSha256);
    report.outcome = 'PASS';
  } catch (error) { primary = { present: true, value: error }; report.outcome = 'FAILED'; }
  finally {
    workEnd = performance.now() + 25000; interrupted = false;
    const cleanup = [], capture = async (code, action) => { try { await action(); } catch (error) { cleanup.push(error); report.cleanup.codes.push(code); } };
    if (database) await capture('ADMIN_DATABASE_CLOSE', async () => { await database.end(); });
    if (maintenance) {
      await capture('ADMIN_ROLLBACK', async () => { await q(maintenance, 'ROLLBACK'); });
      await capture('OWNED_DATABASE_DROP', async () => {
        if (!report.owned.dbAck || !report.owned.dbMarked) { if (report.owned.dbAttempted) report.cleanup.dbAbsent = (await databaseRecord()).length === 0; return; }
        assert.deepEqual(await observeServer(maintenance), { version: 180006, oid: adminOid, hash: serverHash }); await ownedDb(); assert.deepEqual(members(), []);
        if (report.owned.roleAck && report.owned.roleMarked) {
          await ownedRole(); const active = (await q(maintenance, 'SELECT pid FROM pg_stat_activity WHERE datid=$1 AND usesysid=$2', [report.owned.dbOid, report.owned.roleOid])).rows;
          if (active.length) { report.cleanup.forced = true; for (const { pid } of active) {
            const ended = await q(maintenance, 'SELECT pg_terminate_backend(pid,1000) AS ended FROM pg_stat_activity WHERE pid=$1 AND datid=$2 AND usesysid=$3', [pid, report.owned.dbOid, report.owned.roleOid]); assert(ended.rows.every(row => row.ended));
          } }
          assert.equal((await q(maintenance, 'SELECT count(*)::int AS n FROM pg_stat_activity WHERE datid=$1 AND usesysid=$2', [report.owned.dbOid, report.owned.roleOid])).rows[0].n, 0);
          report.cleanup.runtimeSessionsAbsent = true;
        }
        await ownedDb(); await q(maintenance, `DROP DATABASE ${dbId}`); assert.deepEqual(await databaseRecord(), []); report.cleanup.dbAbsent = true;
      });
      await capture('OWNED_ROLE_DROP', async () => {
        if (!report.owned.roleAck || !report.owned.roleMarked) { if (report.owned.roleAttempted) report.cleanup.roleAbsent = (await roleRecord()).length === 0; return; }
        assert.equal(report.cleanup.dbAbsent, true); assert.deepEqual(await observeServer(maintenance), { version: 180006, oid: adminOid, hash: serverHash }); await ownedRole();
        await q(maintenance, `DROP ROLE ${roleId}`); assert.deepEqual(await roleRecord(), []); report.cleanup.roleAbsent = true;
      });
      await capture('ADMIN_MAINTENANCE_CLOSE', async () => { await maintenance.end(); });
    }
    report.cleanup.adminClosed = !report.cleanup.codes.some(x => x.startsWith('ADMIN_'));
    await capture('PROCESS_DRAIN', async () => { assert.deepEqual(members(), []); report.cleanup.childrenAbsent = true; });
    if (temp) await capture('TMP_REMOVAL', async () => {
      assert(report.cleanup.childrenAbsent); plain(path.join(temp, '_')); const current = fs.lstatSync(temp, { bigint: true });
      assert(current.isDirectory() && !current.isSymbolicLink() && current.dev === tempIdentity.dev && current.ino === tempIdentity.ino && path.dirname(temp) === BASE);
      assert.equal(bytes(path.join(temp, '.owned')).toString('utf8'), runId + nonce); fs.rmSync(temp, { recursive: true });
      try { fs.lstatSync(temp); assert.fail('PRIVATE_TMP_REMAINS'); } catch (e) { if (e.code !== 'ENOENT') throw e; } report.cleanup.tmpAbsent = true;
    });
    else report.cleanup.tmpAbsent = true;
    process.removeListener('SIGINT', interrupt); process.removeListener('SIGTERM', interrupt);
    if (cleanup.length || report.cleanup.forced || report.owned.dbAttempted && report.cleanup.dbAbsent !== true || report.owned.roleAttempted && report.cleanup.roleAbsent !== true) report.outcome = 'UNCERTAIN';
    if (primary.present) report.primary = { stage: report.stage, code: 'PRIVATE_TEST_FAILURE', kind: primary.value instanceof assert.AssertionError ? 'ASSERTION' : DatabaseError && primary.value instanceof DatabaseError ? 'POSTGRESQL' : 'JAVASCRIPT', sqlstate: ['42601', '25001', '0A000', '3D000', '42501', '22012', '57014', '42P04', '42710', '55006', '53300', '57P01', '28P01', '08006'].includes(primary.value?.code) ? primary.value.code : null, position: /^[1-9][0-9]{0,5}$/.test(primary.value?.position ?? '') ? Number(primary.value.position) : null };
    const observedCases = new Map(report.cases.map(c => [c.id, c]));
    report.cases = CASES.map(id => observedCases.get(id) ?? { id, outcome: 'NOT_OBSERVED', facts: {}, independentOracle: false });
    // Opaque originals stay in RAM; only closed projections above enter the report.
    try { failures(primary, cleanup); } catch { process.exitCode = 1; }
    if (report.outcome !== 'PASS') process.exitCode = 1;
    try { persist(); } finally { fs.closeSync(reportFd); }
    process.stdout.write('RLS017_REPORT_WRITTEN\n');
  }
}
void main().catch(() => { process.exitCode = 1; process.stdout.write('RLS017_REJECTED\n'); });
