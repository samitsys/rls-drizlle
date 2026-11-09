// ADR0013: explicit, local, declaration-only opt-in. No installation hooks.
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const recipeData = /* RECIPE-BEGIN */ {
  "format": 1,
  "id": "drizzle-rc5-eopt-v1",
  "packageName": "drizzle-orm",
  "version": "1.0.0-rc.5",
  "resolved": "https://registry.npmjs.org/drizzle-orm/-/drizzle-orm-1.0.0-rc.5.tgz",
  "integrity": "sha512-7BMYTsAZbQ9DcQCtLG4G202Hq6nc/e8o1EBKN6nBweRI8EGPFe/VdyvWQCsU9fuZSiRjNpELolUSi//JFBq+lw==",
  "files": [
    { "path": "pg-core/policies.d.ts", "interfaceName": "PgPolicyConfig", "fields": [["as", "  as?: 'permissive' | 'restrictive';"], ["for", "  for?: 'all' | 'select' | 'insert' | 'update' | 'delete';"], ["to", "  to?: PgPolicyToOption;"], ["using", "  using?: SQL;"], ["withCheck", "  withCheck?: SQL;"]], "beforeBytes": 1163, "afterBytes": 1223, "beforeSha256": "adbdec0762f170c76bd0e9576f71efae58a32082906a318e98e55e03959868e1", "afterSha256": "7ef72c8dea30a944d4d61cf7890feb428f373fc7044d91ce50e81fd73de3cd93" },
    { "path": "pg-core/policies.d.cts", "interfaceName": "PgPolicyConfig", "fields": [["as", "  as?: 'permissive' | 'restrictive';"], ["for", "  for?: 'all' | 'select' | 'insert' | 'update' | 'delete';"], ["to", "  to?: PgPolicyToOption;"], ["using", "  using?: SQL;"], ["withCheck", "  withCheck?: SQL;"]], "beforeBytes": 1168, "afterBytes": 1228, "beforeSha256": "bbede913c042479b1fde32f3aba21293241d86b2cc1f1ed05b918702dc9f9546", "afterSha256": "0ee827b9716e234bcb3141e4e58490c94d840b2b2de3742c1c7fc4a1b6ebf71b" },
    { "path": "pg-core/roles.d.ts", "interfaceName": "PgRoleConfig", "fields": [["createDb", "  createDb?: boolean;"], ["createRole", "  createRole?: boolean;"], ["inherit", "  inherit?: boolean;"]], "beforeBytes": 714, "afterBytes": 750, "beforeSha256": "be087003112f00fe86879f7692c3d6b3aa84b9ed4436c981d4b8413f8d382967", "afterSha256": "4a530d44ecbe7fc7f530f3a65dc81447de03320856cab932bcbf5291904a5831" },
    { "path": "pg-core/roles.d.cts", "interfaceName": "PgRoleConfig", "fields": [["createDb", "  createDb?: boolean;"], ["createRole", "  createRole?: boolean;"], ["inherit", "  inherit?: boolean;"]], "beforeBytes": 716, "afterBytes": 752, "beforeSha256": "e5f0a99a56d9b7086498fb392716f69582bfff6d85053106d27f27af856e8c46", "afterSha256": "9e786c0b96a544828fd55e36b0ca51ecf7ae2309a7c152fc34b1186c5dfdc0c4" },
    { "path": "cockroach-core/policies.d.ts", "interfaceName": "CockroachPolicyConfig", "fields": [["as", "  as?: 'permissive' | 'restrictive';"], ["for", "  for?: 'all' | 'select' | 'insert' | 'update' | 'delete';"], ["to", "  to?: CockroachPolicyToOption;"], ["using", "  using?: SQL;"], ["withCheck", "  withCheck?: SQL;"]], "beforeBytes": 1314, "afterBytes": 1374, "beforeSha256": "6ba1f687798b873da1275f44f7a1ee6f040a0cab3a68b1984eb3cffec56ab004", "afterSha256": "b87fb922a2de9238457d0ebcd40e69a1dbe0cb08853edbd5a9626d3db60d8edb" },
    { "path": "cockroach-core/policies.d.cts", "interfaceName": "CockroachPolicyConfig", "fields": [["as", "  as?: 'permissive' | 'restrictive';"], ["for", "  for?: 'all' | 'select' | 'insert' | 'update' | 'delete';"], ["to", "  to?: CockroachPolicyToOption;"], ["using", "  using?: SQL;"], ["withCheck", "  withCheck?: SQL;"]], "beforeBytes": 1319, "afterBytes": 1379, "beforeSha256": "5ac56fdcdd9b5eb87b8bcc5f2126e50dec0e7e976caf1b1b6a07a49b83587e3b", "afterSha256": "f484fd1b3dc3d8d55370f21644fcb10c9e4c63e8c816bed9b5fece5a1a4f2ad1" },
    { "path": "cockroach-core/roles.d.ts", "interfaceName": "CockroachRoleConfig", "fields": [["createDb", "  createDb?: boolean;"], ["createRole", "  createRole?: boolean;"]], "beforeBytes": 739, "afterBytes": 763, "beforeSha256": "59d610e7c49bb527008cba3a4f00d654949557f349c3904e240e6c1707b657cf", "afterSha256": "a0b7169e58e9bd91c9156fd6264f9213465c1b590d3aa7dcf73557734ee97bec" },
    { "path": "cockroach-core/roles.d.cts", "interfaceName": "CockroachRoleConfig", "fields": [["createDb", "  createDb?: boolean;"], ["createRole", "  createRole?: boolean;"]], "beforeBytes": 741, "afterBytes": 765, "beforeSha256": "e599ca07603f43c4aec71462b67d7c3e7de033563f51737ef5fe450a3007109f", "afterSha256": "44ec740193419a8688ef9f73f839b2fee0e3b578b91adeac8ae78a655d4273ed" }
  ],
  "runtimeWitnesses": [
    { "path": "pg-core/policies.js", "sha256": "d5e32b4c7437789a3cdbc166e3f532dd367060f22a94c9bd3ca69d246d9b297b" },
    { "path": "pg-core/policies.cjs", "sha256": "230f68e271639226006604ef825c064d02b08318d84dd42762cf5a99a8b0dae1" },
    { "path": "pg-core/roles.js", "sha256": "e0a035f558110ffb46df8558f036927dec1c02f19b81137e651b08da79302e4f" },
    { "path": "pg-core/roles.cjs", "sha256": "71a2196d7db63f168f4052e498af3dab9aa7e8aa286897a324d68781d1cccd44" },
    { "path": "cockroach-core/policies.js", "sha256": "4ac7ff50b489a42d6abb0b7ec990f9d0f44615a449141764cfbdf072d5ef5eaf" },
    { "path": "cockroach-core/policies.cjs", "sha256": "fb76486bfc0e678b75a800bea2175ebfe4788c6b493a1f6ab970ef97259d77c5" },
    { "path": "cockroach-core/roles.js", "sha256": "bf768d93a37e83b52b25f539cf432f539910a1ca35e1e1d22d56fc5313c44cdf" },
    { "path": "cockroach-core/roles.cjs", "sha256": "21b34ef85de41bb222c5f4a2082ba3488100a037e716cce98cc5061bbe79726e" }
  ]
} /* RECIPE-END */;

function freeze(value) {
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
}
export const recipe = freeze(recipeData);
export const canonical = value => value === null || typeof value !== 'object' ? JSON.stringify(value)
  : Array.isArray(value) ? `[${value.map(canonical).join(',')}]`
  : `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
export const recipeSha256 = hash(canonical(recipe));
const limit = 1024 * 1024;
const leaseName = '.drizzle-rc5-eopt-lease';
const ensure = (value, message) => { if (!value) throw new Error(message); };
const sameStat = (a, b) => ['dev', 'ino', 'uid', 'gid', 'mode', 'nlink', 'size', 'mtimeNs', 'ctimeNs'].every(k => a[k] === b[k]);
const sameDirectory = (a, b) => ['dev', 'ino', 'uid', 'gid', 'mode'].every(k => a[k] === b[k]);
function parents(directory, ownedRoot) {
  const entries = [];
  for (let current = directory; ; current = path.dirname(current)) {
    const stat = fs.lstatSync(current, { bigint: true });
    ensure(stat.isDirectory() && !stat.isSymbolicLink() && !(Number(stat.mode) & 0o7000)
      && fs.realpathSync(current) === current, 'Unsafe patch parent');
    if (current === ownedRoot || current.startsWith(ownedRoot + path.sep)) ensure(stat.uid === BigInt(process.getuid()), 'Patch parent owner changed');
    entries.push([current, stat]);
    if (current === path.dirname(current)) break;
  }
  return () => { for (const [name, stat] of entries) ensure(sameDirectory(stat, fs.lstatSync(name, { bigint: true })), 'Patch parent identity changed'); };
}
function read(name, ownedRoot) {
  const recheck = parents(path.dirname(name), ownedRoot);
  const named = fs.lstatSync(name, { bigint: true });
  ensure(named.isFile() && !named.isSymbolicLink() && named.nlink === 1n && named.size <= BigInt(limit)
    && !(Number(named.mode) & 0o7000) && named.uid === BigInt(process.getuid()), 'Unsafe patch file size/link/owner/mode');
  const fd = fs.openSync(name, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
  try {
    const before = fs.fstatSync(fd, { bigint: true }); ensure(sameStat(named, before), 'Patch FD identity changed');
    const bytes = Buffer.alloc(Number(before.size) + 1);
    let size = 0;
    while (size < bytes.length) { const n = fs.readSync(fd, bytes, size, bytes.length - size, null); if (!n) break; size += n; }
    const after = fs.fstatSync(fd, { bigint: true });
    recheck();
    ensure(size === Number(before.size) && sameStat(before, after) && sameStat(after, fs.lstatSync(name, { bigint: true }))
      && fs.realpathSync(name) === name, 'Patch input changed while reading');
    return { name, bytes: bytes.subarray(0, size), stat: after, sha256: hash(bytes.subarray(0, size)), recheck };
  } finally { fs.closeSync(fd); }
}
function unchanged(capture, root) {
  capture.recheck(); const current = read(capture.name, root);
  ensure(sameStat(current.stat, capture.stat) && current.sha256 === capture.sha256, 'Patch input identity/bytes changed');
}
function missing(name) { try { fs.lstatSync(name); return false; } catch (e) { if (e.code === 'ENOENT') return true; throw e; } }
function transform(entry, bytes) {
  ensure(bytes.length === entry.beforeBytes && hash(bytes) === entry.beforeSha256, 'Unknown patch preimage');
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  const begin = `interface ${entry.interfaceName} {\n`, start = text.indexOf(begin), end = text.indexOf('\n}', start);
  ensure(start >= 0 && text.indexOf(begin, start + 1) < 0 && end > start, 'Unknown patch interface');
  const lines = text.slice(start + begin.length, end).split('\n');
  ensure(canonical(lines) === canonical(entry.fields.map(([, line]) => line)), 'Unknown patch fields');
  const replacement = entry.fields.map(([, line]) => line.slice(0, -1) + ' | undefined;').join('\n');
  const result = Buffer.from(text.slice(0, start + begin.length) + replacement + text.slice(end));
  ensure(result.length === entry.afterBytes && hash(result) === entry.afterSha256, 'Patch postimage mismatch');
  return result;
}
function captureInstallation(projectRoot, allowLease = false) {
  ensure(recipeSha256 === '4e79ce32ccb5de4afe2de028276fb0b07a060848c98c3810fc35422be5a05649', 'Unknown patch recipe schema/fields');
  ensure(typeof process.getuid === 'function' && typeof fs.constants.O_NOFOLLOW === 'number'
    && fs.constants.O_NOFOLLOW !== 0 && process.platform !== 'win32', 'Unsupported patch filesystem platform');
  ensure(typeof projectRoot === 'string' && path.isAbsolute(projectRoot) && path.normalize(projectRoot) === projectRoot
    && fs.realpathSync(projectRoot) === projectRoot, 'Expected canonical absolute project root');
  const root = path.join(projectRoot, 'node_modules/drizzle-orm');
  parents(root, projectRoot)();
  ensure(allowLease || missing(path.join(root, leaseName)), 'Existing patch lease; explicit reinstall required');
  const control = ['package.json', 'package-lock.json', 'node_modules/drizzle-orm/package.json'].map(n => read(path.join(projectRoot, n), projectRoot));
  const [manifest, lock, installed] = control.map(c => JSON.parse(c.bytes.toString('utf8')));
  ensure(manifest && typeof manifest === 'object' && !Array.isArray(manifest) && lock.lockfileVersion === 3
    && lock.packages && typeof lock.packages === 'object' && !Array.isArray(lock.packages), 'Invalid patch manifest/lock');
  const entries = Object.entries(lock.packages).filter(([name]) => /(^|\/)node_modules\/drizzle-orm$/.test(name));
  ensure(entries.length === 1 && entries[0][0] === 'node_modules/drizzle-orm', 'Ambiguous Drizzle lock identity');
  const upstream = entries[0][1];
  ensure(installed.name === recipe.packageName && installed.version === recipe.version && upstream.version === recipe.version
    && upstream.link !== true && upstream.resolved === recipe.resolved && upstream.integrity === recipe.integrity, 'Wrong Drizzle identity/version/integrity/URL');
  // Do not resolve or execute Drizzle JS. Reject physical duplicate packages too.
  function duplicates(directory) {
    for (const name of fs.readdirSync(directory)) {
      if (name === '.bin') continue;
      const current = path.join(directory, name), stat = fs.lstatSync(current);
      if (stat.isSymbolicLink()) { ensure(name !== 'drizzle-orm', 'Ambiguous linked Drizzle installation'); continue; } // unrelated workspace links are not targets
      if (!stat.isDirectory()) continue;
      if (name === 'drizzle-orm') ensure(current === root, 'Ambiguous physical Drizzle installation');
      if (name.startsWith('@')) duplicates(current);
      const nested = path.join(current, 'node_modules');
      if (!missing(nested)) { parents(nested, projectRoot)(); duplicates(nested); }
    }
  }
  duplicates(path.join(projectRoot, 'node_modules'));
  const files = recipe.files.map(entry => read(path.join(root, entry.path), projectRoot));
  ensure(files.reduce((sum, c) => sum + c.bytes.length, 0) <= limit, 'Oversized declaration set');
  const pristine = files.every((c, i) => c.sha256 === recipe.files[i].beforeSha256 && c.bytes.length === recipe.files[i].beforeBytes);
  const patched = files.every((c, i) => c.sha256 === recipe.files[i].afterSha256 && c.bytes.length === recipe.files[i].afterBytes);
  ensure(pristine || patched, 'Unknown/partial Drizzle patch state');
  const witnesses = recipe.runtimeWitnesses.map(entry => {
    const capture = read(path.join(root, entry.path), projectRoot);
    ensure(capture.sha256 === entry.sha256, 'Changed Drizzle runtime witness'); return capture;
  });
  const helper = read(fileURLToPath(import.meta.url), path.dirname(fileURLToPath(import.meta.url)));
  return { root, projectRoot, files, witnesses, control, helper, state: pristine ? 'PRISTINE' : 'PATCHED' };
}
function receipt(before, after, action) {
  return { format: 1, recipeId: recipe.id, recipeSha256, helperSha256: before.helper.sha256,
    packageIdentity: { name: recipe.packageName, version: recipe.version, resolved: recipe.resolved, integrity: recipe.integrity },
    stateBefore: before.state, stateAfter: after.state, action,
    files: recipe.files.map((entry, i) => ({ path: entry.path, beforeBytes: before.files[i].bytes.length, afterBytes: after.files[i].bytes.length,
      beforeSha256: before.files[i].sha256, afterSha256: after.files[i].sha256 })),
    runtimeWitnesses: recipe.runtimeWitnesses, cleanupComplete: true };
}
/** Read-only; PRISTINE is not a compilation admission. */
export function inspect(projectRoot) {
  const captured = captureInstallation(projectRoot);
  return receipt(captured, captured, 'inspect');
}
/** Eight renames, not an atomic transaction. Never recover a foreign/stale lease. */
export function apply(projectRoot) {
  const before = captureInstallation(projectRoot);
  if (before.state === 'PATCHED') return receipt(before, before, 'already-patched');
  const posts = recipe.files.map((entry, i) => transform(entry, before.files[i].bytes));
  const lease = path.join(before.root, leaseName), token = randomUUID();
  fs.mkdirSync(lease, { mode: 0o700 });
  const owner = fs.lstatSync(lease, { bigint: true });
  const captures = new Map(), promoted = new Map();
  let failure, after;
  const assertLease = () => {
    parents(before.root, projectRoot)();
    ensure(sameDirectory(owner, fs.lstatSync(lease, { bigint: true })), 'Patch lease ownership changed');
    if (captures.has('owner')) unchanged(captures.get('owner'), projectRoot);
  };
  const create = (name, bytes, mode) => {
    assertLease();
    const file = path.join(lease, name), fd = fs.openSync(file, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL | fs.constants.O_NOFOLLOW, mode);
    // Capture creation before any fallible write, so a short-write fault is owned.
    let created, written;
    try {
      created = fs.fstatSync(fd, { bigint: true });
      fs.writeFileSync(fd, bytes); fs.fchmodSync(fd, mode); fs.fsyncSync(fd);
      written = fs.fstatSync(fd, { bigint: true });
    } catch (error) {
      const current = fs.lstatSync(file, { bigint: true });
      if (created && current.dev === created.dev && current.ino === created.ino) {
        const partial = read(file, projectRoot);
        ensure(partial.stat.dev === created.dev && partial.stat.ino === created.ino && partial.stat.uid === created.uid && partial.stat.gid === created.gid, 'Patch staging creation ownership changed');
        captures.set(name, partial);
      }
      throw error;
    } finally { fs.closeSync(fd); }
    const capture = read(file, projectRoot);
    ensure(written && sameStat(written, capture.stat) && capture.stat.dev === created.dev && capture.stat.ino === created.ino, 'Patch staging FD/named ownership changed');
    captures.set(name, capture);
    ensure(capture.sha256 === hash(bytes) && (Number(capture.stat.mode) & 0o7777) === mode, 'Patch staging bytes/mode changed');
    return capture;
  };
  const recheck = () => {
    assertLease();
    for (const c of [...before.control, ...before.witnesses, before.helper]) unchanged(c, projectRoot);
    for (let i = 0; i < before.files.length; i++) unchanged(promoted.get(i) ?? before.files[i], projectRoot);
  };
  try {
    create('owner', Buffer.from(JSON.stringify({ token, pid: process.pid })), 0o600);
    recheck();
    for (let i = 0; i < posts.length; i++) {
      const mode = Number(before.files[i].stat.mode) & 0o777;
      create(`before-${i}`, before.files[i].bytes, mode);
      create(`after-${i}`, posts[i], mode);
    }
    for (let i = 0; i < posts.length; i++) {
      recheck(); const staged = captures.get(`after-${i}`); unchanged(staged, projectRoot);
      fs.renameSync(staged.name, before.files[i].name);
      captures.delete(`after-${i}`);
      promoted.set(i, { ...staged, name: before.files[i].name, recheck: before.files[i].recheck });
      // rename changes ctime. Bind the promoted inode before any later operation.
      const named = fs.lstatSync(before.files[i].name, { bigint: true });
      ensure(named.dev === staged.stat.dev && named.ino === staged.stat.ino, 'Patch promotion identity changed');
      promoted.set(i, { ...staged, name: before.files[i].name, stat: named, recheck: before.files[i].recheck });
      unchanged(promoted.get(i), projectRoot);
    }
    recheck(); after = captureInstallation(projectRoot, true);
    ensure(after.state === 'PATCHED', 'Patch final verification failed');
  } catch (error) {
    failure = error;
    for (const [i, owned] of [...promoted].reverse()) try {
      assertLease(); owned.recheck();
      const current = read(owned.name, projectRoot);
      ensure(current.stat.dev === owned.stat.dev && current.stat.ino === owned.stat.ino && current.sha256 === owned.sha256, 'Unknown rollback target identity');
      const backup = captures.get(`before-${i}`); unchanged(backup, projectRoot);
      fs.renameSync(backup.name, owned.name); captures.delete(`before-${i}`);
      const restored = read(owned.name, projectRoot);
      ensure(restored.stat.dev === backup.stat.dev && restored.stat.ino === backup.stat.ino
        && restored.sha256 === recipe.files[i].beforeSha256, 'Patch rollback mismatch');
      promoted.delete(i);
    } catch (rollback) { failure = new AggregateError([failure, rollback], 'Patch and rollback failed'); }
    try { ensure(captureInstallation(projectRoot, true).state === 'PRISTINE', 'Patch rollback incomplete'); }
    catch (rollback) { failure = new AggregateError([failure, rollback], 'Patch rollback not verified'); }
  }
  try {
    ensure(!failure || promoted.size === 0, 'Patch rollback incomplete; lease retained for explicit reinstall');
    assertLease();
    // Never recursive-delete: unknown entries or changed identities must survive.
    ensure(fs.readdirSync(lease).every(name => captures.has(name)), 'Foreign patch staging residue');
    for (const [name, captured] of [...captures].filter(([name]) => name !== 'owner')) {
      assertLease(); unchanged(captured, projectRoot); fs.unlinkSync(captured.name); captures.delete(name);
    }
    assertLease();
    if (captures.has('owner')) { fs.unlinkSync(captures.get('owner').name); captures.delete('owner'); }
    ensure(fs.readdirSync(lease).length === 0, 'Patch cleanup incomplete'); fs.rmdirSync(lease);
    ensure(missing(lease), 'Patch lease remains');
  } catch (cleanup) { failure = failure ? new AggregateError([failure, cleanup], 'Patch and cleanup failed') : cleanup; }
  if (failure) throw failure;
  const final = captureInstallation(projectRoot);
  ensure(final.state === 'PATCHED' && after.state === 'PATCHED', 'Patch state changed during cleanup');
  for (let i = 0; i < before.control.length; i++) unchanged(before.control[i], projectRoot);
  return receipt(before, final, 'applied');
}
export function parseArguments(argv) {
  ensure(Array.isArray(argv) && argv.length === 3, 'Expected (--check | --apply) --project-root <absolute-local-root>');
  const mode = argv.filter(arg => arg === '--check' || arg === '--apply');
  const index = argv.indexOf('--project-root');
  ensure(mode.length === 1 && (index === 0 || index === 1) && argv[index + 1] !== mode[0]
    && argv.every((arg, i) => arg === mode[0] || i === index || i === index + 1)
    && path.isAbsolute(argv[index + 1]) && path.normalize(argv[index + 1]) === argv[index + 1], 'Invalid patch arguments');
  return { mode: mode[0], projectRoot: argv[index + 1] };
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const { mode, projectRoot } = parseArguments(process.argv.slice(2));
    process.stdout.write(JSON.stringify(mode === '--check' ? inspect(projectRoot) : apply(projectRoot)) + '\n');
  } catch (error) { console.error(error); process.exitCode = 1; }
}
