import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { setImmediate as deliverSignals } from 'node:timers/promises';
import { fixedPaths, leaseAsync, verifyReceipt } from './compile-checked.mjs';
import { superviseRuntime } from './run-tests.mjs';
import { packageRoot, plainParents, walk } from './type-diagnostics.mjs';
import { closedChildPath, ensurePrivateTemporaryRoot, pinnedNode, privateTemporaryRoot } from '../tests/support/host-profile.ts';

// Host profile (single source): Darwin values unchanged; Linux derived from passwd home.
const TMP = privateTemporaryRoot();
const NODE = pinnedNode();
const CHILD_PATH = closedChildPath();
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const requireClosed = condition => { if (!condition) throw new Error('INSTALLED_WRAPPER_REJECTED'); };
const canon = value => value === null || typeof value !== 'object' ? JSON.stringify(value)
  : Array.isArray(value) ? `[${value.map(canon).join(',')}]`
  : `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canon(value[key])}`).join(',')}}`;

function directory(name) {
  plainParents(name);
  const stat = fs.lstatSync(name, { bigint: true });
  requireClosed(stat.isDirectory() && !stat.isSymbolicLink() && fs.realpathSync(name) === name);
  return Object.freeze({ path: name, dev: String(stat.dev), ino: String(stat.ino) });
}
function capture(name, max = 16 * 1024 * 1024) {
  plainParents(path.dirname(name));
  const fd = fs.openSync(name, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
  try {
    const before = fs.fstatSync(fd, { bigint: true });
    requireClosed(before.isFile() && before.nlink === 1n && before.size <= BigInt(max) && !(Number(before.mode) & 0o7000));
    const bytes = fs.readFileSync(fd), after = fs.fstatSync(fd, { bigint: true }), current = fs.lstatSync(name, { bigint: true });
    requireClosed(before.dev === after.dev && before.ino === after.ino && before.size === after.size
      && before.mtimeNs === after.mtimeNs && before.ctimeNs === after.ctimeNs
      && before.dev === current.dev && before.ino === current.ino && !current.isSymbolicLink());
    return { identity: Object.freeze({ path: name, dev: String(before.dev), ino: String(before.ino), sha256: hash(bytes) }), bytes,
      observation: Object.freeze({ path: name, dev: String(before.dev), ino: String(before.ino), size: String(before.size),
        mtimeNs: String(before.mtimeNs), ctimeNs: String(before.ctimeNs), mode: Number(before.mode) & 0o777 }) };
  } finally { fs.closeSync(fd); }
}
function same(left, right) { requireClosed(canon(left) === canon(right)); }
function missing(name) { try { fs.lstatSync(name); return false; } catch (error) { if (error.code === 'ENOENT') return true; throw error; } }
function exclusiveFile(name, bytes) {
  const fd = fs.openSync(name, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL | fs.constants.O_NOFOLLOW, 0o400);
  let created;
  try { fs.writeFileSync(fd, bytes); fs.fsyncSync(fd); const stat = fs.fstatSync(fd, { bigint: true });
    created = { path: name, dev: String(stat.dev), ino: String(stat.ino), sha256: hash(bytes) };
  } finally { fs.closeSync(fd); }
  same(capture(name).identity, created); return Object.freeze(created);
}
export function prepareInstalledEnvironment() {
  requireClosed(Number(process.versions.node.split('.')[0]) >= 26 && fs.realpathSync(process.execPath) === fs.realpathSync(NODE));
  const uid = process.getuid?.(); requireClosed(uid !== undefined);
  if (process.env.NODE !== undefined) {
    requireClosed(path.isAbsolute(process.env.NODE) && fs.realpathSync(process.env.NODE) === fs.realpathSync(NODE));
  }
  for (const key of Object.keys(process.env)) {
    requireClosed(!/^(?:PG|DATABASE_URL$|NODE_OPTIONS$|NODE_PATH$|RLS014_|NPM_TOKEN$|NODE_AUTH_TOKEN$|AUTH$)/i.test(key));
    requireClosed(!/(?:token|password|secret|credential|authorization|_auth)/i.test(key));
    if (/^npm_config_(?:userconfig|globalconfig|cache)$/i.test(key)) {
      const value = process.env[key]; requireClosed(typeof value === 'string' && value.startsWith(TMP + '/')
        && path.normalize(value) === value && fs.realpathSync(value) === value);
      if (/cache$/i.test(key)) directory(value);
      else requireClosed(capture(value, 0).bytes.length === 0);
      requireClosed(fs.lstatSync(value).uid === uid);
    }
    if (/^npm_config_registry$/i.test(key)) requireClosed(process.env[key] === 'https://registry.npmjs.org/');
  }
  const inheritedPath = process.env.PATH;
  requireClosed(typeof inheritedPath === 'string' && inheritedPath.isWellFormed());
  const components = inheritedPath.split(path.delimiter);
  requireClosed(components.includes(path.dirname(NODE)));
  for (const component of components) {
    requireClosed(path.isAbsolute(component) && path.normalize(component) === component);
    for (let index = 0; index < component.length; index++) {
      const code = component.charCodeAt(index); requireClosed(code >= 0x20 && code !== 0x7f);
    }
  }
  const childEnvironment = { PATH: CHILD_PATH, LANG: 'C', LC_ALL: 'C', TZ: 'UTC' };
  for (const key of ['HOME', 'TMPDIR']) {
    const value = process.env[key];
    requireClosed(typeof value === 'string' && value.startsWith(TMP + '/') && path.normalize(value) === value);
    directory(value); requireClosed(fs.lstatSync(value).uid === uid); childEnvironment[key] = value;
  }
  for (const key of Object.keys(process.env)) delete process.env[key];
  Object.assign(process.env, childEnvironment);
  requireClosed(process.env.PATH.split(path.delimiter)[0] === path.dirname(NODE));
}
function publicArguments(mode, argv) {
  requireClosed(mode === 'consumer' || mode === 'example');
  requireClosed(Array.isArray(argv) && (argv.length === 0 || argv.length === 2 && argv[0] === '--artifact'));
  if (!argv.length) { requireClosed(mode === 'consumer'); return null; }
  const file = argv[1]; requireClosed(typeof file === 'string' && path.isAbsolute(file) && path.normalize(file) === file && file.endsWith('.tgz'));
  requireClosed(fs.realpathSync(file) === file); capture(file, 32 * 1024 * 1024); return file;
}

/** Private capture used by the sole authority producer and real-file probes. */
export function captureBuildArtifact(root, relative, expectedHash) {
  // Private tooling seam, not a package export or a second authority producer.
  requireClosed(path.isAbsolute(root) && path.normalize(root) === root
    && !path.isAbsolute(relative) && !relative.includes('\\')
    && relative.split('/').every(part => part !== '' && part !== '.' && part !== '..'));
  const read = capture(path.join(root, relative)); requireClosed(read.identity.sha256 === expectedHash);
  if (relative === 'cli/main.js') requireClosed(read.observation.mode === 0o755);
  return { ...read, packMode: relative === 'cli/main.js' ? read.observation.mode : read.observation.mode & 0o111 ? 0o755 : 0o644 };
}

/** The only producer of pack authority: real verified009 receipts plus independently
 * captured output/package/document bytes, before pack or TAR inspection. */
function capturePackAuthority(owned, support) {
  owned.assertOwner();
  const test = verifyReceipt(packageRoot, 'test'), build = verifyReceipt(packageRoot, 'build');
  const receipt = capture(fixedPaths(packageRoot, 'build').receipt);
  same(JSON.parse(receipt.bytes.toString('utf8')), build);
  const entry = 'tests/installed-consumer.integration.js', helper = 'tests/support/installed-consumer.js';
  requireClosed(Object.hasOwn(test.files, entry) && Object.hasOwn(test.files, helper));
  const buildFiles = Object.fromEntries(Object.entries(build.files).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
  const actual = walk(path.join(packageRoot, 'dist')).map(file => path.relative(path.join(packageRoot, 'dist'), file)).sort();
  same(actual, Object.keys(buildFiles).sort());
  const metadataRead = capture(path.join(packageRoot, 'package.json'));
  requireClosed(build.inputs[path.join(packageRoot, 'package.json')] === metadataRead.identity.sha256);
  const metadata = JSON.parse(metadataRead.bytes.toString('utf8'));
  requireClosed(metadata.private === undefined && metadata.version === '0.1.0' && metadata.license === 'PolyForm-Noncommercial-1.0.0'
    && Object.keys(metadata.bin ?? {}).length === 1);
  const bin = Object.values(metadata.bin)[0]; requireClosed(typeof bin === 'string' && bin.replace(/^\.\//, '') === 'dist/cli/main.js');
  const expectedMembers = [], observations = [];
  for (const [relative, expectedHash] of Object.entries(buildFiles)) {
    requireClosed(relative !== '..' && !relative.startsWith('../') && !path.isAbsolute(relative) && !relative.includes('\\'));
    const read = captureBuildArtifact(path.join(packageRoot, 'dist'), relative, expectedHash);
    observations.push(read.observation);
    expectedMembers.push({ path: 'package/dist/' + relative, sha256: expectedHash, bytes: read.bytes.length,
      mode: read.packMode,
      required: true, origin: { kind: 'build', source: relative } });
  }
  observations.push(metadataRead.observation);
  expectedMembers.push({ path: 'package/package.json', sha256: metadataRead.identity.sha256, bytes: metadataRead.bytes.length,
    mode: 0o644, required: true, origin: { kind: 'package-input', source: 'package.json' } });
  const helpers = ['compat/drizzle-rc5-exact-optional-types.mjs', 'compat/drizzle-rc5-postgres-js-types.mjs'];
  same(metadata.files, ['dist', ...helpers]);
  for (const compat of helpers) {
    const patchHelper = capture(path.join(packageRoot, compat), 1024 * 1024);
    requireClosed(patchHelper.observation.mode === 0o644 && build.inputs[path.join(packageRoot, compat)] === patchHelper.identity.sha256);
    observations.push(patchHelper.observation);
    expectedMembers.push({ path: 'package/' + compat, sha256: patchHelper.identity.sha256, bytes: patchHelper.bytes.length,
      mode: 0o644, required: true, origin: { kind: 'package-input', source: compat } });
  }
  const workspace = path.resolve(packageRoot, '../..');
  const absences = [];
  for (const name of ['README.md', 'LICENSE', 'LICENCE', 'LICENSE.md', 'LICENCE.md', 'NOTICE', 'NOTICE.md']) {
    let file = path.join(packageRoot, name), required = true;
    if (missing(file)) { absences.push(file); file = path.join(workspace, name); required = false; }
    if (missing(file)) { absences.push(file); continue; }
    const read = capture(file); observations.push(read.observation);
    expectedMembers.push({ path: 'package/' + name, sha256: read.identity.sha256, bytes: read.bytes.length,
      mode: 0o644, required, origin: { kind: required ? 'package-input' : 'workspace-auto-doc', source: name } });
  }
  expectedMembers.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  const authority = support.decodePackAuthority({ format: 1, inputsSha256: hash(JSON.stringify(build.inputs)),
    buildReceiptSha256: receipt.identity.sha256, compilerIdentity: build.compilerIdentity, buildFiles,
    packageJsonUtf8: metadataRead.bytes.toString('utf8'), expectedMembers });
  function recheck() {
    owned.assertOwner(); verifyReceipt(packageRoot, 'test'); verifyReceipt(packageRoot, 'build');
    same(capture(fixedPaths(packageRoot, 'build').receipt).identity, receipt.identity);
    for (const observed of observations) same(capture(observed.path).observation, observed);
    for (const absent of absences) requireClosed(missing(absent) && !fs.lstatSync(path.dirname(absent)).isSymbolicLink());
  }
  recheck(); return { authority, authoritySha256: hash(canon(authority)), recheck, entry };
}

function createLaunch(mode, artifactPath, owned, pack) {
  owned.assertOwner(); requireClosed(ensurePrivateTemporaryRoot() === TMP); directory(TMP);
  const created = [];
  const makeDirectory = name => { fs.mkdirSync(name, { mode: 0o700 }); const identity = directory(name); created.push({ kind: 'directory', identity }); return identity; };
  const makeRoot = prefix => { const name = fs.mkdtempSync(path.join(TMP, prefix)); fs.chmodSync(name, 0o700);
    const identity = directory(name); created.push({ kind: 'directory', identity }); return identity; };
  try {
    const runRoot = makeRoot('014-run-'), controlRoot = makeRoot('014-control-');
    for (let ancestor = path.dirname(runRoot.path); ; ancestor = path.dirname(ancestor)) {
      requireClosed(missing(path.join(ancestor, 'node_modules')));
      if (ancestor === path.dirname(ancestor)) break;
    }
    const transient = makeDirectory(path.join(runRoot.path, 'transient')), retained = makeDirectory(path.join(runRoot.path, 'retained'));
    const pkg = directory(packageRoot), leaseDirectory = directory(path.join(packageRoot, '.checked-lease'));
    const leaseOwner = capture(path.join(leaseDirectory.path, 'owner.json')).identity;
    const leaseBindingSha256 = hash(canon({ packageRoot: pkg, leaseDirectory, leaseOwner }));
    const invocationId = randomBytes(16).toString('hex');
    const runId = hash('014-run-v1\n' + invocationId + '\n' + leaseBindingSha256 + '\n' + canon(runRoot)).slice(0, 32);
    const marker = exclusiveFile(path.join(runRoot.path, '.014-owner.json'), canon({ format: 1, invocationId, runId, mode,
      runRoot, transient, retained, leaseBindingSha256 })); created.push({ kind: 'file', identity: marker });
    const authority = { format: 1, invocationId, runId, mode, runRoot, transient, retained, marker, packageRoot: pkg, leaseDirectory,
      leaseOwner, leaseBindingSha256, packAuthority: pack.authority, packAuthoritySha256: pack.authoritySha256, artifactPath };
    const authorityFile = exclusiveFile(path.join(controlRoot.path, 'launch-authority.json'), canon(authority));
    created.push({ kind: 'file', identity: authorityFile });
    const binding = { format: 1, invocationId, runId, mode, runRoot, controlRoot, authorityFile };
    const proof = { ...binding, invocationBindingSha256: hash(canon(binding)) };
    return { proof, authority, created };
  } catch (primary) {
    // No entry has been launched. Remove only individually captured creations,
    // never recursively remove an unknown/replaced directory or follow symlinks.
    let cleanupFailed = false;
    for (const item of created.reverse()) try {
      if (item.kind === 'file') { same(capture(item.identity.path).identity, item.identity); fs.unlinkSync(item.identity.path); }
      else { same(directory(item.identity.path), item.identity); fs.rmdirSync(item.identity.path); }
    } catch { cleanupFailed = true; }
    if (cleanupFailed) { const error = new Error('LAUNCH_CLEANUP_UNCERTAIN'); error.retainLease = true; throw error; }
    throw primary;
  }
}

function rollbackCapturedLaunch(launch, owned) {
  owned.assertOwner();
  for (const item of [...launch.created].reverse()) {
    // Only producer-owned captures, never paths from a failed request decoder.
    if (missing(item.identity.path)) continue;
    owned.assertOwner();
    if (item.kind === 'file') { same(capture(item.identity.path).identity, item.identity); fs.unlinkSync(item.identity.path); }
    else { same(directory(item.identity.path), item.identity); fs.rmdirSync(item.identity.path); }
    requireClosed(missing(item.identity.path));
  }
}
function recordRetainedLaunch(launch, owned) {
  const value = { format: 1, code: 'INSTALLED_BOOTSTRAP_OWNERSHIP_UNCERTAIN', runId: launch.authority.runId,
    leaseDirectory: launch.authority.leaseDirectory, capturedCreations: launch.created };
  const basename = '014-bootstrap-retained-' + launch.authority.runId + '.json';
  try {
    owned.assertOwner(); same(directory(launch.authority.leaseDirectory.path), launch.authority.leaseDirectory);
    const filename = path.join(launch.authority.leaseDirectory.path, basename); exclusiveFile(filename, canon(value));
    process.stderr.write('INSTALLED_BOOTSTRAP_RETAINED ' + filename + '\n'); return;
  } catch { /* Loss of lease ownership is not permission to write that directory. */ }
  try {
    same(directory(launch.authority.retained.path), launch.authority.retained);
    const filename = path.join(launch.authority.retained.path, basename); exclusiveFile(filename, canon(value));
    process.stderr.write('INSTALLED_BOOTSTRAP_RETAINED ' + filename + '\n'); return;
  } catch { /* Preserve concrete creation identities even when no captured directory is writable. */ }
  process.stderr.write(canon(value) + '\n');
}

export async function runInstalledLane(mode, argv) {
  const r014Debug = process.env.R014_DEBUG === '1';
  const cancel = { signal: undefined, stop: undefined };
  const onInt = () => { cancel.signal ??= 'SIGINT'; cancel.stop?.(cancel.signal); };
  const onTerm = () => { cancel.signal ??= 'SIGTERM'; cancel.stop?.(cancel.signal); };
  process.on('SIGINT', onInt); process.on('SIGTERM', onTerm);
  const retainedCarrier = new Error('INSTALLED_OWNERSHIP_UNCERTAIN'); retainedCarrier.retainLease = true;
  let structured, finalization, leaseReturned = false;
  function sealFinal(draft) {
    same(directory(finalization.directory.path), finalization.directory);
    same(capture(finalization.entry.path, 8 * 1024 * 1024).identity, finalization.entry);
    exclusiveFile(path.join(finalization.directory.path, mode + '-wrapper-final.json'), canon(draft));
  }
  try {
    prepareInstalledEnvironment(); const artifact = publicArguments(mode, argv);
    await deliverSignals(); if (cancel.signal) return cancel.signal === 'SIGINT' ? 130 : 143;
    structured = await leaseAsync(packageRoot, async owned => {
      owned.assertOwner(); if (cancel.signal) return { exit: cancel.signal === 'SIGINT' ? 130 : 143 };
      const receipt = verifyReceipt(packageRoot, 'test'); verifyReceipt(packageRoot, 'build');
      requireClosed(Object.hasOwn(receipt.files, 'tests/support/installed-consumer.js')
        && Object.hasOwn(receipt.files, 'tests/installed-consumer.integration.js'));
      const support = await import(pathToFileURL(path.join(packageRoot, '.test-dist/tests/support/installed-consumer.js')).href);
      const pack = capturePackAuthority(owned, support);
      await deliverSignals(); if (cancel.signal) return { exit: cancel.signal === 'SIGINT' ? 130 : 143 };
      const launch = createLaunch(mode, artifact, owned, pack);
      let runtime, resourcesClosed = false, entryLaunched = false;
      try {
        const proof = support.decodeLaunchProof(launch.proof);
        const request = { authorized: true, mode, runDir: launch.authority.runRoot.path, ...(artifact === null ? {} : { artifactPath: artifact }) };
        support.validateLaneRequest(request, proof, support.observeLaunch(proof, false));
        const args = [path.join(packageRoot, '.test-dist', pack.entry), '--014-installed-runtime-authorized', '--mode', mode,
          '--run-dir', launch.authority.runRoot.path, '--launch-proof', Buffer.from(canon(proof)).toString('base64url'),
          ...(artifact === null ? [] : ['--artifact', artifact])];
        pack.recheck();
        await deliverSignals();
        if (cancel.signal) {
          // No entry/worker/fixture exists. Cancellation must not create one.
          const control = support.createExecutionControl({ role: 'parent', runId: proof.runId,
            invocationBindingSha256: proof.invocationBindingSha256 });
          control.accept({ kind: 'AUTHORITY', valid: true }); control.accept({ kind: 'CANCEL' });
          await support.performCleanupStep(control, {
            assertCurrentOwnership: async () => {
              owned.assertOwner(); support.validateLaneRequest(request, proof, support.observeLaunch(proof, false)); return true;
            },
            cleanupFixture: async () => { throw new Error('NO_FIXTURE_CREATED'); },
            removeTransient: async () => { same(directory(launch.authority.transient.path), launch.authority.transient); fs.rmdirSync(launch.authority.transient.path); },
          });
          requireClosed(control.view().transientRemoved && !control.view().uncertain);
          control.settle();
          same(capture(proof.authorityFile.path).identity, proof.authorityFile);
          same(capture(launch.authority.marker.path).identity, launch.authority.marker);
          same(directory(proof.controlRoot.path), proof.controlRoot);
          same(directory(launch.authority.retained.path), launch.authority.retained);
          same(directory(launch.authority.runRoot.path), launch.authority.runRoot);
          fs.unlinkSync(proof.authorityFile.path); fs.rmdirSync(proof.controlRoot.path);
          fs.unlinkSync(launch.authority.marker.path); fs.rmdirSync(launch.authority.retained.path); fs.rmdirSync(launch.authority.runRoot.path);
          requireClosed(missing(proof.controlRoot.path) && missing(launch.authority.runRoot.path));
          return { exit: cancel.signal === 'SIGINT' ? 130 : 143 };
        }
        // superviseRuntime forwards pending cancellation at spawn too. Keeping
        // the original supervisor is essential: no env/stdio/IPC hooks invented.
        entryLaunched = true;
        runtime = await superviseRuntime(process.execPath, args, { cwd: packageRoot,
          timeoutMs: 900000, graceMs: 30000, killWaitMs: 5000 }, cancel);
        const reportFile = path.join(launch.authority.retained.path, mode + '-result.json');
        const reportRead = capture(reportFile, 8 * 1024 * 1024);
        const result = JSON.parse(reportRead.bytes.toString('utf8'));
        same(Object.keys(result).sort(), ['schemaVersion', 'phase', 'runId', 'mode', 'artifactIdentity', 'inputFreezeSha256', 'invocationBindingSha256',
          'packAuthoritySha256', 'commands', 'lanes', 'gates', 'cleanup', 'supervisor', 'retainedArtifacts', 'outcome'].sort());
        requireClosed(result.schemaVersion === 1 && result.phase === 'entry-return'
          && result.supervisor?.kind === 'not-observed' && result.supervisor.reason === 'OUTER_RUNTIME_ACTIVE'
          && result.cleanup?.processGroupEmpty?.kind === 'not-observed' && result.cleanup.processGroupEmpty.reason === 'OUTER_RUNTIME_ACTIVE');
        requireClosed(result.runId === proof.runId && result.mode === mode
          && result.invocationBindingSha256 === proof.invocationBindingSha256
          && result.packAuthoritySha256 === launch.authority.packAuthoritySha256);
        const signalName = signal => signal === null || signal === undefined ? null
          : ['SIGINT', 'SIGTERM', 'SIGKILL', 'SIGHUP', 'SIGABRT', 'SIGBUS', 'SIGFPE', 'SIGILL', 'SIGPIPE', 'SIGSEGV'].includes(signal) ? signal : 'OTHER';
        const supervisorFailure = runtime.exit !== 0 || runtime.escalated || runtime.spawnError !== null;
        const uncertain = !runtime.groupEmpty || result.cleanup?.uncertain !== false;
        const wrapperFinal = { ...result, phase: 'wrapper-final',
          supervisor: { kind: 'observed', value: {
            pid: runtime.pid === undefined ? { kind: 'not-observed', reason: 'SPAWN_FAILED' } : { kind: 'observed', value: runtime.pid },
            pgid: runtime.pgid === undefined ? { kind: 'not-observed', reason: 'SPAWN_FAILED' } : { kind: 'observed', value: runtime.pgid },
            childExit: runtime.childExit, childSignal: signalName(runtime.childSignal), groupEmpty: runtime.groupEmpty,
            escalated: runtime.escalated, deadlineHit: runtime.stopReason === 'timeout', spawnFailed: runtime.spawnError !== null } },
          cleanup: { ...result.cleanup, processGroupEmpty: { kind: 'observed', value: runtime.groupEmpty }, uncertain,
            primaryPresent: result.cleanup.primaryPresent || supervisorFailure || Boolean(cancel.signal),
            primaryCode: result.cleanup.primaryCode ?? (cancel.signal ? 'CANCELLED' : supervisorFailure ? 'PROCESS_FAILED' : null),
            cancelledSignal: signalName(cancel.signal) ?? result.cleanup.cancelledSignal,
            deadlineHit: result.cleanup.deadlineHit || runtime.stopReason === 'timeout' },
          retainedArtifacts: [...result.retainedArtifacts, { kind: 'lane-result', pathLabel: 'retained/' + mode + '-result.json',
            sha256: { kind: 'observed', value: reportRead.identity.sha256 }, bytes: { kind: 'observed', value: reportRead.bytes.length } }],
          outcome: uncertain ? 'UNCERTAIN' : cancel.signal ? 'CANCELLED' : supervisorFailure ? 'FAILED' : result.outcome };
        finalization = { draft: wrapperFinal, directory: launch.authority.retained, entry: reportRead.identity,
          uncertainControl: { kind: 'uncertain-control', pathLabel: 'wrapper-control',
            sha256: { kind: 'observed', value: proof.authorityFile.sha256 }, bytes: { kind: 'not-observed', reason: 'NOT_APPLICABLE' } } };
        if (!runtime.groupEmpty) throw retainedCarrier;
        if (result.cleanup?.uncertain !== false || result.cleanup?.transientRemoved?.kind !== 'observed'
          || result.cleanup.transientRemoved.value !== true) throw retainedCarrier;
        try { fs.lstatSync(launch.authority.transient.path); throw retainedCarrier; }
        catch (error) { if (error.code !== 'ENOENT') throw retainedCarrier; }
        pack.recheck();
        // A legitimate removed transient is ENOENT, not an old inode. Every
        // remaining control object still matches an independent creation record.
        for (const id of [launch.authority.runRoot, launch.authority.retained, proof.controlRoot]) same(directory(id.path), id);
        same(capture(proof.authorityFile.path).identity, proof.authorityFile);
        same(capture(launch.authority.marker.path).identity, launch.authority.marker);
        owned.assertOwner();
        same(capture(reportFile, 8 * 1024 * 1024).identity, reportRead.identity);
        fs.unlinkSync(launch.authority.marker.path); fs.unlinkSync(proof.authorityFile.path); fs.rmdirSync(proof.controlRoot.path);
        requireClosed(missing(proof.controlRoot.path) && missing(launch.authority.marker.path));
        resourcesClosed = true;
        same(capture(reportFile, 8 * 1024 * 1024).identity, reportRead.identity);
        return { exit: cancel.signal ? cancel.signal === 'SIGINT' ? 130 : 143
          : runtime.exit !== 0 ? runtime.exit : ['LOCAL_CANDIDATE_READY_FOR_QA', 'EXPERIMENTAL_READY_FOR_QA'].includes(result.outcome) ? 0 : 1 };
      } catch {
        if (!entryLaunched) {
          try { rollbackCapturedLaunch(launch, owned); return { exit: cancel.signal ? cancel.signal === 'SIGINT' ? 130 : 143 : 1 }; }
          catch {
            retainedCarrier.ownedResources = launch.created;
            try { recordRetainedLaunch(launch, owned); } catch { /* Never release on a retention-record I/O failure. */ }
            throw retainedCarrier;
          }
        }
        // Missing/unbound reports or unknown drain are not permission to delete
        // a fixture/HOME/control or release a lease. No arbitrary cause crosses009.
        if (resourcesClosed) {
          if (finalization) finalization.draft = { ...finalization.draft, outcome: 'FAILED', cleanup: { ...finalization.draft.cleanup,
            primaryPresent: true, primaryCode: finalization.draft.cleanup.primaryCode ?? 'CLEANUP_FAILED',
            cleanupCodes: [...new Set([...finalization.draft.cleanup.cleanupCodes, 'CLEANUP_FAILED'])] } };
          process.stderr.write('INSTALLED_FINALIZATION_FAILED\n'); return { exit: 1 };
        }
        throw retainedCarrier;
      }
    });
    leaseReturned = true;
    await deliverSignals();
    if (finalization) {
      const draft = cancel.signal ? { ...finalization.draft, outcome: 'CANCELLED', cleanup: { ...finalization.draft.cleanup,
        primaryPresent: true, primaryCode: finalization.draft.cleanup.primaryCode ?? 'CANCELLED', cancelledSignal: cancel.signal } } : finalization.draft;
      sealFinal(draft);
      if (draft.outcome === 'EXPERIMENTAL_READY_FOR_QA') process.stdout.write('INSTALLED_EXPERIMENTAL_READY_NOT_TSC_G5_PASS\n');
    }
    return cancel.signal ? cancel.signal === 'SIGINT' ? 130 : 143 : structured.exit;
  } catch (error) {
    // A lease-release error cannot turn a structured lane failure into success;
    // output has only closed codes, never the error, proof, authority or argv.
    if (!leaseReturned && finalization) {
      try {
        if (error === retainedCarrier) sealFinal({ ...finalization.draft, outcome: 'UNCERTAIN',
          retainedArtifacts: finalization.draft.retainedArtifacts.some(entry => entry.kind === 'uncertain-control')
            ? finalization.draft.retainedArtifacts : [...finalization.draft.retainedArtifacts, finalization.uncertainControl],
          cleanup: { ...finalization.draft.cleanup, uncertain: true } });
        else sealFinal({ ...finalization.draft, outcome: cancel.signal ? 'CANCELLED' : 'FAILED', cleanup: { ...finalization.draft.cleanup,
          primaryPresent: true, primaryCode: finalization.draft.cleanup.primaryCode ?? 'LEASE_FAILED',
          cancelledSignal: cancel.signal ?? finalization.draft.cleanup.cancelledSignal,
          cleanupCodes: [...new Set([...finalization.draft.cleanup.cleanupCodes, 'LEASE_FAILED'])] } });
      } catch { /* A failed seal never creates an invented final report. */ }
    }
    process.stderr.write(error === retainedCarrier ? 'INSTALLED_OWNERSHIP_UNCERTAIN\n' : 'INSTALLED_WRAPPER_FAILED\n');
    if (r014Debug) console.error('R014_DEBUG', error === retainedCarrier ? 'RETAINED_CARRIER' : error?.stack ?? error);
    return cancel.signal ? cancel.signal === 'SIGINT' ? 130 : 143 : structured?.exit || 1;
  } finally { cancel.stop = undefined; process.off('SIGINT', onInt); process.off('SIGTERM', onTerm); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  process.exitCode = await runInstalledLane('consumer', process.argv.slice(2));
}
