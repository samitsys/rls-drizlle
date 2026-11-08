// ADR0014: explicit declaration-only opt-in. Independent of the immutable020 helper.
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const recipeData = /* RECIPE-BEGIN */ {
  "format": 1,
  "id": "drizzle-rc5-postgres-js-session-v1",
  "packageName": "drizzle-orm",
  "version": "1.0.0-rc.5",
  "resolved": "https://registry.npmjs.org/drizzle-orm/-/drizzle-orm-1.0.0-rc.5.tgz",
  "integrity": "sha512-7BMYTsAZbQ9DcQCtLG4G202Hq6nc/e8o1EBKN6nBweRI8EGPFe/VdyvWQCsU9fuZSiRjNpELolUSi//JFBq+lw==",
  "files": [
    { "path": "postgres-js/session.d.ts", "beforeBytes": 2528, "beforeSha256": "a6d59ed5446d25f2e71ad7c8be0210e44bb2f55be115415ee39ffabce99fad1b", "afterBytes": 2545, "afterSha256": "985821e23d012e672f22f7bebf3fef67a7dd7968ecc3d35d055fac12eb6a0cb1" },
    { "path": "postgres-js/session.d.cts", "beforeBytes": 2539, "beforeSha256": "33a572309cc708439ac3544ac424c2331545feec53a6d3096079b325bf10989f", "afterBytes": 2556, "afterSha256": "a5a67a2724df58b010fffa4c8c5e0c7c5abb27c95ca35b5c9951f474c5a13164" }
  ],
  "runtimeWitnesses": [
    { "path": "postgres-js/session.js", "bytes": 2371, "sha256": "2ffe55bf21e4facaa2b791455794bbbd7bc0aefc9eb70cbe0ccd8e748954103a" },
    { "path": "postgres-js/session.cjs", "bytes": 2617, "sha256": "fcc1c2ad2f0e6aa49662af49d30bcb463a45332813ce67c75ff07e2f6a64ca8f" },
    { "path": "postgres-js/session.js.map", "bytes": 6113, "sha256": "be531f5e2f6a40fc4cec1f40ecc7e2f8c6af2420e94239fdf84dc8acbfe005f2" },
    { "path": "postgres-js/session.cjs.map", "bytes": 6266, "sha256": "54e9d186223093545dfb7e5d09de2173d4bba8b205cd0ff996e668f24d8f681c" },
    { "path": "postgres-js/driver.js", "bytes": 2268, "sha256": "f5748cd94ff0ca50400cb7abacb2eff71d2392e47b16fc825865c2a48289fffc" },
    { "path": "postgres-js/driver.cjs", "bytes": 2793, "sha256": "389de1b32d755da4215fd7b5d43c82d6e3fb3c1249ca7d2679307791f1dbca5c" },
    { "path": "postgres-js/driver.js.map", "bytes": 5503, "sha256": "25248cced6f8bae56ccb3cf14220b47cbf1317412bfe7442427aac53adab5a0d" },
    { "path": "postgres-js/driver.cjs.map", "bytes": 5751, "sha256": "59bbf9a2e2c0d7fb88cf1697cb861b685d1a3d4702269c5610ffcf10d74434d9" }
  ],
  "transform": { "from": "TSQL extends Sql,", "line": 18, "occurrencesPerFile": 1, "to": "TSQL extends Sql | TransactionSql," }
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
const expectedRecipeSha256 = 'de8b9ac2ad3272e9c16aca9607f15e3932ec31998ca3454698a1770383ff10fa';
const driverIdentity = Object.freeze({ name: 'postgres', version: '4.1.0', resolved: 'https://registry.npmjs.org/postgres/-/postgres-4.1.0.tgz',
  integrity: 'sha512-s+0WH67YAyLdBQUb6XczbziBhY+C9uiQsg9S8R5RHdZhk6sdyK6202E+T2tXpiInSEEjDLRSJ3OpYBe3PN6MsQ==' });
const limit = 1024 * 1024, leaseName = '.drizzle-rc5-eopt-lease';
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
  const recheck = parents(path.dirname(name), ownedRoot), named = fs.lstatSync(name, { bigint: true });
  ensure(named.isFile() && !named.isSymbolicLink() && named.nlink === 1n && named.size <= BigInt(limit)
    && !(Number(named.mode) & 0o7000) && named.uid === BigInt(process.getuid()), 'Unsafe patch file size/link/owner/mode');
  const fd = fs.openSync(name, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
  try {
    const before = fs.fstatSync(fd, { bigint: true }); ensure(sameStat(named, before), 'Patch FD identity changed');
    const bytes = Buffer.alloc(Number(before.size) + 1); let size = 0;
    while (size < bytes.length) { const n = fs.readSync(fd, bytes, size, bytes.length - size, null); if (!n) break; size += n; }
    const after = fs.fstatSync(fd, { bigint: true }); recheck();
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
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes), { from, to, line, occurrencesPerFile } = recipe.transform;
  ensure(text.split(from).length - 1 === occurrencesPerFile && text.split('\n')[line - 1].includes(from), 'Unknown patch occurrence/line');
  const result = Buffer.from(text.replace(from, to));
  ensure(result.length === entry.afterBytes && hash(result) === entry.afterSha256, 'Patch postimage mismatch'); return result;
}
function captureInstallation(projectRoot, allowLease = false) {
  ensure(recipeSha256 === expectedRecipeSha256, 'Unknown patch recipe schema/fields');
  ensure(typeof process.getuid === 'function' && typeof fs.constants.O_NOFOLLOW === 'number'
    && fs.constants.O_NOFOLLOW !== 0 && process.platform !== 'win32', 'Unsupported patch filesystem platform');
  ensure(typeof projectRoot === 'string' && path.isAbsolute(projectRoot) && path.normalize(projectRoot) === projectRoot
    && fs.realpathSync(projectRoot) === projectRoot, 'Expected canonical absolute project root');
  const root = path.join(projectRoot, 'node_modules/drizzle-orm'); parents(root, projectRoot)();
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
  const driverEntries = Object.entries(lock.packages).filter(([name]) => /(^|\/)node_modules\/postgres$/.test(name));
  const driverRoot = path.join(projectRoot, 'node_modules/postgres');
  let driverPresence = 'ABSENT';
  if (!missing(driverRoot) || driverEntries.length) {
    ensure(!missing(driverRoot) && driverEntries.length === 1 && driverEntries[0][0] === 'node_modules/postgres', 'Ambiguous postgres lock/physical identity');
    const driver = read(path.join(driverRoot, 'package.json'), projectRoot); control.push(driver);
    const metadata = JSON.parse(driver.bytes.toString('utf8')), locked = driverEntries[0][1];
    ensure(metadata.name === driverIdentity.name && metadata.version === driverIdentity.version && locked.link !== true
      && locked.version === driverIdentity.version && locked.resolved === driverIdentity.resolved && locked.integrity === driverIdentity.integrity,
    'Wrong postgres identity/version/integrity/URL');
    // At least one exact project/workspace pin, not only an incidental lock entry.
    const pins = [manifest, ...Object.values(lock.packages)].flatMap(p => [p.dependencies?.postgres, p.devDependencies?.postgres, p.optionalDependencies?.postgres]).filter(v => v !== undefined);
    ensure(pins.length > 0 && pins.every(v => v === driverIdentity.version), 'Expected exact postgres project pin');
    driverPresence = 'EXACT';
  }
  function duplicates(directory) {
    for (const name of fs.readdirSync(directory)) {
      if (name === '.bin') continue;
      const current = path.join(directory, name), stat = fs.lstatSync(current);
      if (stat.isSymbolicLink()) { ensure(name !== 'drizzle-orm' && name !== 'postgres', 'Ambiguous linked patch dependency'); continue; }
      if (!stat.isDirectory()) continue;
      if (name === 'drizzle-orm') ensure(current === root, 'Ambiguous physical Drizzle installation');
      if (name === 'postgres') ensure(current === driverRoot && driverPresence === 'EXACT', 'Ambiguous physical postgres installation');
      if (name.startsWith('@')) duplicates(current);
      const nested = path.join(current, 'node_modules');
      if (!missing(nested)) { parents(nested, projectRoot)(); duplicates(nested); }
    }
  }
  duplicates(path.join(projectRoot, 'node_modules'));
  const files = recipe.files.map(entry => read(path.join(root, entry.path), projectRoot));
  const pristine = files.every((c, i) => c.sha256 === recipe.files[i].beforeSha256 && c.bytes.length === recipe.files[i].beforeBytes);
  const patched = files.every((c, i) => c.sha256 === recipe.files[i].afterSha256 && c.bytes.length === recipe.files[i].afterBytes);
  ensure(pristine || patched, 'Unknown/partial Drizzle patch state');
  const witnesses = recipe.runtimeWitnesses.map(entry => {
    const capture = read(path.join(root, entry.path), projectRoot);
    ensure(capture.sha256 === entry.sha256 && capture.bytes.length === entry.bytes, 'Changed Drizzle runtime witness'); return capture;
  });
  const helper = read(fileURLToPath(import.meta.url), path.dirname(fileURLToPath(import.meta.url)));
  return { root, projectRoot, files, witnesses, control, helper, driverPresence, state: pristine ? 'PRISTINE' : 'PATCHED' };
}
function receipt(before, after, action) {
  return { format: 1, recipeId: recipe.id, recipeSha256, helperSha256: before.helper.sha256,
    packageIdentity: { name: recipe.packageName, version: recipe.version, resolved: recipe.resolved, integrity: recipe.integrity },
    driverPresence: before.driverPresence, driverIdentity: before.driverPresence === 'EXACT' ? driverIdentity : null,
    stateBefore: before.state, stateAfter: after.state, action,
    files: recipe.files.map((entry, i) => ({ path: entry.path, beforeBytes: before.files[i].bytes.length, afterBytes: after.files[i].bytes.length,
      beforeSha256: before.files[i].sha256, afterSha256: after.files[i].sha256 })),
    runtimeWitnesses: recipe.runtimeWitnesses, cleanupComplete: true };
}
/** Read-only: physical state is independent of compiler admission. */
export function inspect(projectRoot) {
  const captured = captureInstallation(projectRoot); return receipt(captured, captured, 'inspect');
}
/** Two promotions, not an atomic transaction. Never reclaim a foreign/stale lease. */
export function apply(projectRoot) {
  const before = captureInstallation(projectRoot);
  ensure(before.driverPresence === 'EXACT', 'Apply requires postgres4.1.0 physically installed');
  if (before.state === 'PATCHED') return receipt(before, before, 'already-patched');
  const posts = recipe.files.map((entry, i) => transform(entry, before.files[i].bytes));
  const lease = path.join(before.root, leaseName), token = randomUUID();
  fs.mkdirSync(lease, { mode: 0o700 }); const owner = fs.lstatSync(lease, { bigint: true });
  const captures = new Map(), promoted = new Map(); let failure, after;
  const assertLease = () => {
    parents(before.root, projectRoot)();
    ensure(sameDirectory(owner, fs.lstatSync(lease, { bigint: true })), 'Patch lease ownership changed');
    if (captures.has('owner')) unchanged(captures.get('owner'), projectRoot);
  };
  const create = (name, bytes, mode) => {
    assertLease();
    const file = path.join(lease, name), fd = fs.openSync(file, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL | fs.constants.O_NOFOLLOW, mode);
    let created, written;
    try {
      created = fs.fstatSync(fd, { bigint: true });
      fs.writeFileSync(fd, bytes); fs.fchmodSync(fd, mode); fs.fsyncSync(fd); written = fs.fstatSync(fd, { bigint: true });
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
    ensure(capture.sha256 === hash(bytes) && (Number(capture.stat.mode) & 0o7777) === mode, 'Patch staging bytes/mode changed'); return capture;
  };
  const recheck = () => {
    assertLease();
    for (const c of [...before.control, ...before.witnesses, before.helper]) unchanged(c, projectRoot);
    for (let i = 0; i < before.files.length; i++) unchanged(promoted.get(i) ?? before.files[i], projectRoot);
  };
  try {
    create('owner', Buffer.from(JSON.stringify({ token, recipeId: recipe.id, pid: process.pid })), 0o600); recheck();
    for (let i = 0; i < posts.length; i++) {
      const mode = Number(before.files[i].stat.mode) & 0o777;
      create(`before-${i}`, before.files[i].bytes, mode); create(`after-${i}`, posts[i], mode);
    }
    for (let i = 0; i < posts.length; i++) {
      recheck(); const staged = captures.get(`after-${i}`); unchanged(staged, projectRoot);
      fs.renameSync(staged.name, before.files[i].name); captures.delete(`after-${i}`);
      promoted.set(i, { ...staged, name: before.files[i].name, recheck: before.files[i].recheck });
      const named = fs.lstatSync(before.files[i].name, { bigint: true });
      ensure(named.dev === staged.stat.dev && named.ino === staged.stat.ino, 'Patch promotion identity changed');
      promoted.set(i, { ...staged, name: before.files[i].name, stat: named, recheck: before.files[i].recheck });
      unchanged(promoted.get(i), projectRoot);
    }
    recheck(); after = captureInstallation(projectRoot, true); ensure(after.state === 'PATCHED', 'Patch final verification failed');
  } catch (error) {
    failure = error;
    for (const [i, owned] of [...promoted].reverse()) try {
      assertLease(); owned.recheck(); const current = read(owned.name, projectRoot);
      ensure(current.stat.dev === owned.stat.dev && current.stat.ino === owned.stat.ino && current.sha256 === owned.sha256, 'Unknown rollback target identity');
      const backup = captures.get(`before-${i}`); unchanged(backup, projectRoot);
      fs.renameSync(backup.name, owned.name); captures.delete(`before-${i}`);
      const restored = read(owned.name, projectRoot);
      ensure(restored.stat.dev === backup.stat.dev && restored.stat.ino === backup.stat.ino && restored.sha256 === recipe.files[i].beforeSha256, 'Patch rollback mismatch'); promoted.delete(i);
    } catch (rollback) { failure = new AggregateError([failure, rollback], 'Patch and rollback failed'); }
    try { ensure(captureInstallation(projectRoot, true).state === 'PRISTINE', 'Patch rollback incomplete'); }
    catch (rollback) { failure = new AggregateError([failure, rollback], 'Patch rollback not verified'); }
  }
  try {
    ensure(!failure || promoted.size === 0, 'Patch rollback incomplete; lease retained for explicit reinstall'); assertLease();
    ensure(fs.readdirSync(lease).every(name => captures.has(name)), 'Foreign patch staging residue');
    for (const [name, captured] of [...captures].filter(([name]) => name !== 'owner')) {
      assertLease(); unchanged(captured, projectRoot); fs.unlinkSync(captured.name); captures.delete(name);
    }
    assertLease(); if (captures.has('owner')) { fs.unlinkSync(captures.get('owner').name); captures.delete('owner'); }
    ensure(fs.readdirSync(lease).length === 0, 'Patch cleanup incomplete'); fs.rmdirSync(lease); ensure(missing(lease), 'Patch lease remains');
  } catch (cleanup) { failure = failure ? new AggregateError([failure, cleanup], 'Patch and cleanup failed') : cleanup; }
  if (failure) throw failure;
  const final = captureInstallation(projectRoot); ensure(final.state === 'PATCHED' && after.state === 'PATCHED', 'Patch state changed during cleanup');
  for (const c of before.control) unchanged(c, projectRoot);
  return receipt(before, final, 'applied');
}
export function parseArguments(argv) {
  ensure(Array.isArray(argv) && argv.length === 3, 'Expected (--check | --apply) --project-root <absolute-local-root>');
  const mode = argv.filter(arg => arg === '--check' || arg === '--apply'), index = argv.indexOf('--project-root');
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
