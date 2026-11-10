// Declaration-only opt-in, independent of the Drizzle rc5 patches. No installation hooks.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const recipeData = /* RECIPE-BEGIN */ {
  "format": 1,
  "id": "temporal-1.25.0-eopt-v1",
  "packages": {
    "@temporalio/common": { "version": "1.25.0", "resolved": "https://registry.npmjs.org/@temporalio/common/-/common-1.25.0.tgz", "integrity": "sha512-R9q/5wJZLi47kktJ3GfGh+eMO2HleRxKQGDysCvoObdVjK7Q+F+Vq0M1EeMu4EMHQZdT9A4vgN5rQ9L8cTgU8w==" },
    "@temporalio/client": { "version": "1.25.0", "resolved": "https://registry.npmjs.org/@temporalio/client/-/client-1.25.0.tgz", "integrity": "sha512-IbWlxzQiQg2fuIum+d2PkQWOGPVPyeN294sKdBCylKxVsGc1IoixXjWjEZ0dxVuYNFZq+16Vn9Fh2UNVDfXePA==" },
    "@temporalio/worker": { "version": "1.25.0", "resolved": "https://registry.npmjs.org/@temporalio/worker/-/worker-1.25.0.tgz", "integrity": "sha512-I4b/OwhDb/UhyoHLJDCnuKqROSlT95xHACRxOsg0UjH6qgcYCusch+9mLol1IN7ml2cNkSbnm+5hvzpVuywP3Q==" }
  },
  "files": [
    { "package": "@temporalio/common", "path": "lib/workflow-options.d.ts", "interfaceName": "BaseWorkflowOptions/WithWorkflowArgs", "transforms": [
      ["    retry?: RetryPolicy;", "    retry?: RetryPolicy | undefined;"],
      ["    memo?: Record<string, unknown>;", "    memo?: Record<string, unknown> | undefined;"],
      ["    searchAttributes?: SearchAttributes;", "    searchAttributes?: SearchAttributes | undefined;"],
      ["    typedSearchAttributes?: SearchAttributePair[] | TypedSearchAttributes;", "    typedSearchAttributes?: SearchAttributePair[] | TypedSearchAttributes | undefined;"],
      ["    staticDetails?: string;", "    staticDetails?: string | undefined;"],
      ["    staticSummary?: string;", "    staticSummary?: string | undefined;"],
      ["    args?: Parameters<W> | Readonly<Parameters<W>>;", "    args?: Parameters<W> | Readonly<Parameters<W>> | undefined;"],
      ["    workflowRunTimeout?: Duration;", "    workflowRunTimeout?: Duration | undefined;"],
      ["    workflowExecutionTimeout?: Duration;", "    workflowExecutionTimeout?: Duration | undefined;"],
      ["    workflowTaskTimeout?: Duration;", "    workflowTaskTimeout?: Duration | undefined;"]
    ], "beforeBytes": 10690, "afterBytes": 10810, "beforeSha256": "d6599d1492c90f83633125f8c4df8d412e20cdb90499fdbad2d8be95dec431da", "afterSha256": "0406ae66c27a33a4578ddcdb15aa128dada6bb23cb95eecd36cf4fcb7c70387d" },
    { "package": "@temporalio/client", "path": "lib/workflow-options.d.ts", "interfaceName": "WorkflowOptions", "transforms": [
      ["    workflowExecutionTimeout?: google.protobuf.IDuration;", "    workflowExecutionTimeout?: google.protobuf.IDuration | undefined;"],
      ["    workflowRunTimeout?: google.protobuf.IDuration;", "    workflowRunTimeout?: google.protobuf.IDuration | undefined;"],
      ["    workflowTaskTimeout?: google.protobuf.IDuration;", "    workflowTaskTimeout?: google.protobuf.IDuration | undefined;"]
    ], "beforeBytes": 4758, "afterBytes": 4794, "beforeSha256": "3320d09cde661ebd4634ff693bf8b69be35a7bc69c52819413922cbe8ddff120", "afterSha256": "2e2ab465481aa5d10634ef1d5da2a3753fdb0af12c74bad645b32b4587e67577" },
    { "package": "@temporalio/worker", "path": "lib/worker.d.ts", "interfaceName": "Worker", "transforms": [
      ["    protected readonly evictionsEmitter: EventEmitter<[never]>;", "    protected readonly evictionsEmitter: EventEmitter<Record<never, never>>;"]
    ], "beforeBytes": 23778, "afterBytes": 23791, "beforeSha256": "d0ba8d9a64e2449633b4d9205a6fe837c92bab567abaaf35e85922a7877b2e0a", "afterSha256": "bfc17da995250c192b646d8c152e21b2272548fdd3e4a72cc6eaa559b67a6677" }
  ],
  "runtimeWitnesses": [
    { "package": "@temporalio/common", "path": "lib/workflow-options.js", "bytes": 6065, "sha256": "0f1dc3bfb66b672dd077090fd29f877eea6a8c21b3bd71cb9e40e40057b2cc32" },
    { "package": "@temporalio/common", "path": "lib/workflow-options.js.map", "bytes": 2044, "sha256": "0b90c65ef8ad97c26515013192efb02a93e9b3243c716661ace11e748e44f622" },
    { "package": "@temporalio/client", "path": "lib/workflow-options.js", "bytes": 1646, "sha256": "81460d24fda69578599c2fbbae51e3dbd483c203270ecde7e504b5a1a236abee" },
    { "package": "@temporalio/client", "path": "lib/workflow-options.js.map", "bytes": 598, "sha256": "178ccbc5c646e6679e14b5a72df5ca36786d303f1d3587a7ed228a90b5a52dbf" },
    { "package": "@temporalio/worker", "path": "lib/worker.js", "bytes": 103184, "sha256": "be2d261f493826c0d78550dc358fbc7742e4a16c156544bc63de0b8227d6c0df" },
    { "package": "@temporalio/worker", "path": "lib/worker.js.map", "bytes": 63208, "sha256": "7a38e46b179ab7f4704198ad093d6a648e363693d93e63e3ff8e05ebfb240dff" }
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
const expectedRecipeSha256 = '7f51d8e98db38fdbec40365fc2e9cf603c5845319e2b1a26b82d7ecae11ab428';
const limit = 1024 * 1024;
const leaseName = '.temporal-1.25.0-eopt-lease';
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
  let text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  for (const [from, to] of entry.transforms) {
    ensure(text.split(from).length - 1 === 1, `Unknown patch occurrence: ${entry.package}/${entry.path}`);
    text = text.replace(from, to);
  }
  const result = Buffer.from(text);
  ensure(result.length === entry.afterBytes && hash(result) === entry.afterSha256, 'Patch postimage mismatch');
  return result;
}
function captureInstallation(projectRoot, allowLease = false) {
  ensure(recipeSha256 === expectedRecipeSha256, 'Unknown patch recipe schema/fields');
  ensure(typeof process.getuid === 'function' && typeof fs.constants.O_NOFOLLOW === 'number'
    && fs.constants.O_NOFOLLOW !== 0 && process.platform !== 'win32', 'Unsupported patch filesystem platform');
  ensure(typeof projectRoot === 'string' && path.isAbsolute(projectRoot) && path.normalize(projectRoot) === projectRoot
    && fs.realpathSync(projectRoot) === projectRoot, 'Expected canonical absolute project root');
  const control = ['package.json', 'package-lock.json', 'packages/tenancy/package.json'].map(n => read(path.join(projectRoot, n), projectRoot));
  const [, lock, tenancyManifest] = control.map(c => JSON.parse(c.bytes.toString('utf8')));
  ensure(lock.lockfileVersion === 3 && lock.packages && typeof lock.packages === 'object' && !Array.isArray(lock.packages), 'Invalid patch lock');
  const roots = {};
  for (const [name, expected] of Object.entries(recipe.packages)) {
    const key = `node_modules/${name}`;
    const entries = Object.entries(lock.packages).filter(([n]) => n === key);
    ensure(entries.length === 1, `Ambiguous ${name} lock identity`);
    const upstream = entries[0][1];
    ensure(upstream.version === expected.version && upstream.link !== true
      && upstream.resolved === expected.resolved && upstream.integrity === expected.integrity, `Wrong ${name} identity/version/integrity/URL`);
    const root = path.join(projectRoot, 'node_modules', name);
    parents(root, projectRoot)();
    const installed = JSON.parse(read(path.join(root, 'package.json'), projectRoot).bytes.toString('utf8'));
    ensure(installed.name === name && installed.version === expected.version, `Wrong ${name} installed identity`);
    roots[name] = root;
  }
  ensure(tenancyManifest.devDependencies?.['@temporalio/client'] === recipe.packages['@temporalio/client'].version
    && tenancyManifest.devDependencies?.['@temporalio/worker'] === recipe.packages['@temporalio/worker'].version, 'Temporal devDependency pins are not exact');
  // Do not resolve or execute Temporal JS. Reject physical duplicate packages too.
  function duplicates(directory) {
    for (const name of fs.readdirSync(directory)) {
      if (name === '.bin') continue;
      const current = path.join(directory, name), stat = fs.lstatSync(current);
      const scopedName = path.basename(directory) === '@temporalio' ? `@temporalio/${name}` : null;
      if (stat.isSymbolicLink()) { ensure(!scopedName || !roots[scopedName], `Ambiguous linked ${scopedName} installation`); continue; }
      if (!stat.isDirectory()) continue;
      if (scopedName && roots[scopedName]) ensure(current === roots[scopedName], `Ambiguous physical ${scopedName} installation`);
      if (name.startsWith('@')) duplicates(current);
      const nested = path.join(current, 'node_modules');
      if (!missing(nested)) { parents(nested, projectRoot)(); duplicates(nested); }
    }
  }
  duplicates(path.join(projectRoot, 'node_modules'));
  for (const name of Object.keys(recipe.packages)) ensure(allowLease || missing(path.join(roots[name], leaseName)), `Existing patch lease for ${name}; explicit reinstall required`);
  const files = recipe.files.map(entry => read(path.join(roots[entry.package], entry.path), projectRoot));
  ensure(files.reduce((sum, c) => sum + c.bytes.length, 0) <= limit, 'Oversized declaration set');
  const pristine = files.every((c, i) => c.sha256 === recipe.files[i].beforeSha256 && c.bytes.length === recipe.files[i].beforeBytes);
  const patched = files.every((c, i) => c.sha256 === recipe.files[i].afterSha256 && c.bytes.length === recipe.files[i].afterBytes);
  ensure(pristine || patched, 'Unknown/partial Temporal patch state');
  const witnesses = recipe.runtimeWitnesses.map(entry => {
    const capture = read(path.join(roots[entry.package], entry.path), projectRoot);
    ensure(capture.sha256 === entry.sha256 && capture.bytes.length === entry.bytes, `Changed Temporal runtime witness: ${entry.package}/${entry.path}`);
    return capture;
  });
  const helper = read(fileURLToPath(import.meta.url), path.dirname(fileURLToPath(import.meta.url)));
  return { roots, projectRoot, files, witnesses, control, helper, state: pristine ? 'PRISTINE' : 'PATCHED' };
}
function receipt(before, after, action) {
  return { format: 1, recipeId: recipe.id, recipeSha256, helperSha256: before.helper.sha256,
    packages: recipe.packages,
    stateBefore: before.state, stateAfter: after.state, action,
    files: recipe.files.map((entry, i) => ({ package: entry.package, path: entry.path, beforeBytes: before.files[i].bytes.length, afterBytes: after.files[i].bytes.length,
      beforeSha256: before.files[i].sha256, afterSha256: after.files[i].sha256 })),
    runtimeWitnesses: recipe.runtimeWitnesses, cleanupComplete: true };
}
/** Read-only; PRISTINE is not a compilation admission. */
export function inspect(projectRoot) {
  const captured = captureInstallation(projectRoot);
  return receipt(captured, captured, 'inspect');
}
/** One lease per patched package root. Never recover a foreign/stale lease. */
export function apply(projectRoot) {
  const before = captureInstallation(projectRoot);
  if (before.state === 'PATCHED') return receipt(before, before, 'already-patched');
  const posts = recipe.files.map((entry, i) => transform(entry, before.files[i].bytes));
  const leaseDirs = recipe.files.map(entry => path.join(before.roots[entry.package], leaseName));
  for (const lease of leaseDirs) fs.mkdirSync(lease, { mode: 0o700 });
  const owners = leaseDirs.map(lease => fs.lstatSync(lease, { bigint: true }));
  const captures = new Map(), promoted = new Map();
  let failure, after;
  const assertLease = () => {
    for (let i = 0; i < leaseDirs.length; i++) {
      parents(before.roots[recipe.files[i].package], projectRoot)();
      ensure(sameDirectory(owners[i], fs.lstatSync(leaseDirs[i], { bigint: true })), 'Patch lease ownership changed');
      if (captures.has(`${i}:owner`)) unchanged(captures.get(`${i}:owner`), projectRoot);
    }
  };
  const create = (i, name, bytes, mode) => {
    assertLease();
    const file = path.join(leaseDirs[i], name), fd = fs.openSync(file, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL | fs.constants.O_NOFOLLOW, mode);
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
        captures.set(`${i}:${name}`, partial);
      }
      throw error;
    } finally { fs.closeSync(fd); }
    const capture = read(file, projectRoot);
    ensure(written && sameStat(written, capture.stat) && capture.stat.dev === created.dev && capture.stat.ino === created.ino, 'Patch staging FD/named ownership changed');
    captures.set(`${i}:${name}`, capture);
    ensure(capture.sha256 === hash(bytes) && (Number(capture.stat.mode) & 0o7777) === mode, 'Patch staging bytes/mode changed');
    return capture;
  };
  const recheck = () => {
    assertLease();
    for (const c of [...before.control, ...before.witnesses, before.helper]) unchanged(c, projectRoot);
    for (let i = 0; i < before.files.length; i++) unchanged(promoted.get(i) ?? before.files[i], projectRoot);
  };
  try {
    for (let i = 0; i < recipe.files.length; i++) create(i, 'owner', Buffer.from(JSON.stringify({ pid: process.pid })), 0o600);
    recheck();
    for (let i = 0; i < posts.length; i++) {
      const mode = Number(before.files[i].stat.mode) & 0o777;
      create(i, 'before', before.files[i].bytes, mode);
      create(i, 'after', posts[i], mode);
    }
    for (let i = 0; i < posts.length; i++) {
      recheck(); const staged = captures.get(`${i}:after`); unchanged(staged, projectRoot);
      fs.renameSync(staged.name, before.files[i].name);
      captures.delete(`${i}:after`);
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
      const backup = captures.get(`${i}:before`); unchanged(backup, projectRoot);
      fs.renameSync(backup.name, owned.name); captures.delete(`${i}:before`);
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
    for (let i = 0; i < leaseDirs.length; i++) ensure(fs.readdirSync(leaseDirs[i]).every(name => captures.has(`${i}:${name}`)), 'Foreign patch staging residue');
    for (const [key, captured] of Array.from(captures)) {
      if (key.endsWith(':owner')) continue;
      assertLease(); unchanged(captured, projectRoot); fs.unlinkSync(captured.name); captures.delete(key);
    }
    assertLease();
    for (const [key, captured] of Array.from(captures)) {
      if (!key.endsWith(':owner')) continue;
      fs.unlinkSync(captured.name); captures.delete(key);
    }
    for (const lease of leaseDirs) {
      ensure(fs.readdirSync(lease).length === 0, 'Patch cleanup incomplete'); fs.rmdirSync(lease);
      ensure(missing(lease), 'Patch lease remains');
    }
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
