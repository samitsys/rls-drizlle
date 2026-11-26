import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { packageRoot, sha256, json, digest, requireThat, plainParents, walk,
  installation, snapshot, compiler, classify, assertGraph, printRecord, diagnosticKey, allowedDiagnostics } from './type-diagnostics.mjs';

const targets = Object.freeze({ test: '.test-dist', build: 'dist' });
export function fixedPaths(pkg, target) {
  requireThat(Object.hasOwn(targets, target), 'Expected exactly one output target: test or build.');
  plainParents(pkg);
  return { output: path.join(pkg, targets[target]), receipt: path.join(pkg, `.checked-${target}-receipt.json`), evidence: path.join(pkg, `.checked-${target}-last.json`) };
}
function metadata(file) { try { return fs.lstatSync(file); } catch (error) { if (error.code !== 'ENOENT') throw error; } }
function removeFile(file) {
  const stat = metadata(file);
  if (!stat) return;
  requireThat(stat.isFile() && !stat.isSymbolicLink(), `Unsafe receipt/evidence: ${file}`);
  fs.unlinkSync(file);
}
function removeOutput(file) {
  const stat = metadata(file);
  if (!stat) return;
  requireThat(stat.isDirectory() && !stat.isSymbolicLink(), `Refusing unsafe output directory: ${file}`);
  fs.rmSync(file, { recursive: true }); // Fixed own destination only; rm never follows nested symlinks.
}
function acquireLease(pkg) {
  plainParents(pkg);
  const directory = path.join(pkg, '.checked-lease');
  const token = randomUUID();
  fs.mkdirSync(directory); // EEXIST includes stale/uncertain ownership: never steal it.
  const directoryStat = fs.lstatSync(directory);
  const owner = path.join(directory, 'owner.json');
  try { fs.writeFileSync(owner, JSON.stringify({ token, pid: process.pid }), { flag: 'wx' }); }
  catch (error) {
    const current = metadata(directory);
    if (current?.isDirectory() && !current.isSymbolicLink() && current.dev === directoryStat.dev
      && current.ino === directoryStat.ino && fs.readdirSync(directory).length === 0) fs.rmdirSync(directory);
    throw error;
  }
  const ownerStat = fs.lstatSync(owner);
  function assertOwner() {
    plainParents(pkg);
    const current = metadata(directory);
    requireThat(current?.isDirectory() && !current.isSymbolicLink()
      && current.dev === directoryStat.dev && current.ino === directoryStat.ino, 'Lease directory ownership changed; refusing cleanup');
    const currentOwner = metadata(owner);
    requireThat(currentOwner?.isFile() && !currentOwner.isSymbolicLink()
      && currentOwner.dev === ownerStat.dev && currentOwner.ino === ownerStat.ino
      && json(owner).token === token, 'Lease ownership changed; refusing cleanup');
  }
  return { token, assertOwner, release() {
    assertOwner();
    requireThat(fs.readdirSync(directory).length === 1, 'ENOTEMPTY: uncertain lease residue; refusing cleanup');
    fs.unlinkSync(owner); fs.rmdirSync(directory);
  } };
}
/** Synchronous preparation lease; runtime uses the awaited variant below. */
export function lease(pkg, work) {
  const owned = acquireLease(pkg);
  let value;
  let failure;
  try {
    value = work();
  } catch (error) { failure = error; }
  try {
    owned.release();
  } catch (error) {
    failure = failure ? new AggregateError([failure, error], 'Operation and lease cleanup failed') : error;
  }
  if (failure) throw failure;
  return value;
}
/** Runtime work must settle (including owned-group teardown) before release. */
export async function leaseAsync(pkg, work) {
  const owned = acquireLease(pkg);
  let value;
  let failure;
  try { value = await work(owned); } catch (error) { failure = error; }
  if (!failure?.retainLease) {
    try { owned.release(); } catch (error) {
      failure = failure ? new AggregateError([failure, error], 'Operation and lease cleanup failed') : error;
    }
  }
  if (failure) throw failure;
  return value;
}
export function inventory(directory) {
  requireThat(metadata(directory)?.isDirectory() && !metadata(directory).isSymbolicLink(), 'Unsafe/missing output');
  return Object.fromEntries(walk(directory).map(f => [path.relative(directory, f), sha256(fs.readFileSync(f))]));
}

// Message hashes are independent oracles established by real TS7 directive-removal
// experiments. Positions refer to the next statement after each named directive.
export const negativeOracles = Object.freeze({
  'column': { code: 'TS2339', column: 30, messageSha256: '4a76a1f7a68cafc1b128c75658c865d0c9f26d99f1744d90a0dbeef7bb938128' },
  'relation': { code: 'TS2353', column: 37, messageSha256: 'ce1c45578404fcf9c97a0a6af907f52816e39b2d6e109d53683a46a34bca8285' },
  'value': { code: 'TS2769', column: 29, messageSha256: 'ef76d9bc3cc9777ac7c876a5bce90c37b168a9ff3b54b60b6b9652511c6f0810' },
  'return': { code: 'TS2322', column: 9, messageSha256: 'f456f93ed2b2d8324a617395522ea41ac5f317dc1a886ae23b0c36731a4519fb' },
  'metadata': { code: 'TS2540', column: 10, messageSha256: 'd23721a288683e4880e14c68ee178fcba3b6a5a62aa850534fa9fbf5895c94f8' },
  'access': { code: 'TS2554', column: 4, messageSha256: '70b1236c957b662921305813e45048908694fe3a177c6e075df3a352f02b5249' },
  'access-type': { code: 'TS2345', column: 16, messageSha256: 'b240174bcd78ad08743b3694ca7b816aaa6f857dd2beb669b3246d9a2989d0cf' },
  'sync': { code: 'TS2322', column: 30, messageSha256: '537b0192ec9bb01597d230727b440133e2243aa8de70d7e1d505b47b8d3aa419' },
  'result': { code: 'TS2322', column: 44, messageSha256: 'a4582347f5aee45814503e775484e542f9cb057c753116438d4da1d263f53688' },
  'isolation': { code: 'TS2322', column: 41, messageSha256: '8a39d647c4e593bd968f7ee7747d2b5a890620e146d53a2a1059a37c217b3313' },
  'snapshot': { code: 'TS2353', column: 41, messageSha256: '674715aff6d0bc7008c47399bd42eef98aa6b0a87a37fc68be56c9368b27ba50' },
  'pool': { code: 'TS2339', column: 9, messageSha256: '73188689a2db28179526729d982ec137676bfcd4649042af1d89aa5ae5cd6586' },
  'bypass': { code: 'TS2339', column: 9, messageSha256: '6b9e5a864f78f2f3e2d6181bf9abbc1bfac2c343c1b9b57ce0274ddbdd5b3459' },
  'run': { code: 'TS2339', column: 9, messageSha256: '042de195e49f8e3d00dc536af1dbfd844ca3b91a7250dab6116b603819d1558d' },
  'factory-db': { code: 'TS2353', column: 142, messageSha256: '3df7b24152013074043863536ac3cf648e1c63254667b3256644361da8af8ea0' },
  'factory-cache': { code: 'TS2353', column: 139, messageSha256: 'e3f748bf117a7dfbd6206092f551fc553912ff49f87a52951c9939b2201b61c0' },
});
export function negativeCases(source) {
  const lines = source.split('\n');
  const cases = [];
  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(/^\s*\/\/ @ts-expect-error negative=([\w-]+)$/);
    if (match) cases.push({ id: match[1], directiveLine: i + 1, line: i + 2 });
  }
  requireThat(cases.length === 16 && new Set(cases.map(c => c.id)).size === 16, 'Contract negative cases changed/unrecognized directives');
  return cases;
}
export function negativeChecks(pkg, identity, expectedUpstream) {
  requireThat(Array.isArray(expectedUpstream) && [0, allowedDiagnostics.length].includes(expectedUpstream.length), 'Invalid negative baseline');
  const upstreamKeys = expectedUpstream.map(diagnosticKey).sort();
  const sourceFile = path.join(pkg, 'tests/executor-contract.types.ts');
  const source = fs.readFileSync(sourceFile, 'utf8');
  const cases = negativeCases(source);
  requireThat(cases.every(c => Object.hasOwn(negativeOracles, c.id)), 'Missing negative oracles');
  const directory = fs.mkdtempSync(path.join(fs.realpathSync(tmpdir()), 'tenancy-009-negatives-'));
  const copied = path.join(directory, 'packages/tenancy');
  const evidence = { cases, directory, attempts: [] };
  try {
    fs.mkdirSync(copied, { recursive: true });
    for (const folder of ['src', 'tests']) fs.cpSync(path.join(pkg, folder), path.join(copied, folder), { recursive: true });
    for (const file of ['package.json', 'tsconfig.json', 'tsconfig.types.json']) fs.copyFileSync(path.join(pkg, file), path.join(copied, file));
    for (const file of ['package.json', 'tsconfig.base.json']) fs.copyFileSync(path.join(identity.root, file), path.join(directory, file));
    fs.symlinkSync(fs.realpathSync(path.join(identity.root, 'node_modules')), path.join(directory, 'node_modules'), 'dir');
    const file = path.join(copied, 'tests/executor-contract.types.ts');
    for (const mode of ['removed', 'repaired']) {
      const lines = source.split('\n');
      for (const c of cases) {
        if (mode === 'removed') lines[c.directiveLine - 1] = '';
        else {
          const indent = lines[c.line - 1].match(/^\s*/)[0];
          lines[c.line - 1] = indent + (c.id === 'return' ? "const wrong = '';"
            : c.id === 'factory-db' ? 'const arbitrary = options;'
            : c.id === 'factory-cache' ? 'const cached = options;' : 'void 0;');
        }
      }
      fs.writeFileSync(file, lines.join('\n'));
      const check = compiler(copied, identity, 'tsconfig.types.json');
      // Deliberate probe: its native diagnostics are expected evidence, not a build failure.
      console.log(`NEGATIVE PROBE (${mode}): expected diagnostics follow, not a failure; tests/executor-contract.types.ts`);
      printRecord(check);
      console.log(`NEGATIVE PROBE (${mode}): end`);
      const parsed = classify(check.record, identity);
      const local = parsed.diagnostics.filter(d => d.file === file);
      const upstreamRecord = { ...check.record, stdout: check.record.stdout }; // Keep the full native output in evidence.
      evidence.attempts.push({ mode, checked: { ...check, record: upstreamRecord }, local });
      requireThat(check.record.exit === 1 && digest(parsed.accepted.map(diagnosticKey).sort()) === digest(upstreamKeys)
        && parsed.unexpected.length === local.length && local.length === cases.length, `Negative ${mode}: unexpected diagnostics`);
      const allowedKeys = new Set(parsed.accepted.map(diagnosticKey));
      requireThat(allowedKeys.size === expectedUpstream.length, 'Negative upstream duplicate/missing tuple');
      for (const c of cases) {
        const expected = mode === 'removed' ? negativeOracles[c.id]
          : { code: 'TS2578', column: source.split('\n')[c.directiveLine - 1].indexOf('//') + 1, messageSha256: sha256("Unused '@ts-expect-error' directive.") };
        const line = mode === 'removed' ? c.line : c.directiveLine;
        const diagnostic = local.find(d => d.line === line);
        requireThat(diagnostic && diagnostic.column === expected.column && diagnostic.code === expected.code
          && sha256(diagnostic.message) === expected.messageSha256, `Negative oracle failed: ${mode}/${c.id}`);
      }
    }
    return evidence;
  } catch (error) {
    error.negativeEvidence = evidence;
    throw error;
  } finally {
    requireThat(fs.realpathSync(directory) === directory && !metadata(directory).isSymbolicLink(), 'Unsafe negative cleanup');
    fs.rmSync(directory, { recursive: true });
    requireThat(!fs.existsSync(directory), 'Negative cleanup residual');
  }
}

function expectedOutputs(pkg, target, checked) {
  const root = target === 'test' ? pkg : path.join(pkg, 'src');
  const result = [];
  for (const f of checked.effective.files) {
    const file = path.resolve(pkg, f);
    if (file.endsWith('.d.ts')) continue;
    requireThat(file.endsWith('.ts') && !file.endsWith('.types.ts'), 'Unsupported/negative emitted source');
    const relative = path.relative(root, file).slice(0, -3);
    requireThat(relative !== '..' && !relative.startsWith(`..${path.sep}`), 'Source outside emission root');
    result.push(`${relative}.js`);
    if (checked.effective.compilerOptions.sourceMap) result.push(`${relative}.js.map`);
    if (checked.effective.compilerOptions.declaration) result.push(`${relative}.d.ts`);
    if (checked.effective.compilerOptions.declarationMap) result.push(`${relative}.d.ts.map`);
  }
  return result.sort();
}
export function verifyArtifacts(pkg, target, checked, parsed, staging) {
  const files = inventory(staging);
  const expected = expectedOutputs(pkg, target, checked);
  requireThat(expected.length > 0 && digest(Object.keys(files).sort()) === digest(expected), 'Incomplete/extra emitted output inventory');
  requireThat(digest(parsed.emitted.slice().sort()) === digest(expected.map(f => path.join(staging, f)).sort()), 'Emission list differs from staged files or writes outside staging');
  if (target === 'build') {
    for (const entry of Object.values(json(path.join(pkg, 'package.json')).exports)) {
      for (const value of Object.values(entry)) {
        requireThat(typeof value === 'string' && value.startsWith('./dist/'), 'Unexpected build export target');
        requireThat(Object.hasOwn(files, value.slice('./dist/'.length)), `Missing build export: ${value}`);
      }
    }
  }
  return files;
}

/** Private tooling seam: only prepare's owned, fully inventoried BUILD staging. */
export function finalizeBuildBin(pkg, staging, owner, files, manifestHash) {
  requireThat(path.isAbsolute(pkg) && path.normalize(pkg) === pkg && path.dirname(staging) === pkg
    && path.normalize(staging) === staging && /^\.checked-staging-[A-Za-z0-9]+$/.test(path.basename(staging)), 'Unsafe bin staging path');
  const sameStat = (left, right) => ['dev', 'ino', 'mode', 'nlink', 'size', 'uid', 'gid', 'mtimeNs', 'ctimeNs'].every(key => left[key] === right[key]);
  const assertStage = () => {
    plainParents(staging);
    const current = fs.lstatSync(staging, { bigint: true });
    requireThat(current.isDirectory() && fs.realpathSync(staging) === staging
      && current.dev === owner.dev && current.ino === owner.ino && current.uid === owner.uid && current.gid === owner.gid
      && current.mode === owner.mode && (Number(current.mode) & 0o7777) === 0o700, 'Bin staging ownership changed');
  };
  const regular = stat => requireThat(stat.isFile() && stat.nlink === 1n
    && !(Number(stat.mode) & 0o7000), 'Unsafe bin input/output file');
  const readBytes = (fd, size) => {
    const bytes = Buffer.alloc(Number(size) + 1);
    requireThat(fs.readSync(fd, bytes, 0, bytes.length, 0) === Number(size), 'Bin input/output size changed');
    return bytes.subarray(0, Number(size));
  };
  const manifestPath = path.join(pkg, 'package.json');
  const readManifest = () => {
    plainParents(pkg);
    const fd = fs.openSync(manifestPath, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
    try {
      const before = fs.fstatSync(fd, { bigint: true }); regular(before);
      requireThat(before.size <= 65536n, 'Oversized bin manifest');
      const bytes = readBytes(fd, before.size);
      const after = fs.fstatSync(fd, { bigint: true }), named = fs.lstatSync(manifestPath, { bigint: true });
      requireThat(sameStat(before, after) && sameStat(after, named) && sha256(bytes) === manifestHash, 'Bin manifest changed');
      return { stat: after, value: JSON.parse(bytes.toString('utf8')) };
    } finally { fs.closeSync(fd); }
  };
  assertStage();
  const manifest = readManifest(), metadata = manifest.value;
  requireThat(metadata.private === undefined && metadata.version === '0.1.0' && metadata.license === 'PolyForm-Noncommercial-1.0.0'
    && digest(metadata.bin) === digest({ 'tenancy-internal': './dist/cli/main.js' })
    && digest(metadata.exports) === digest({
      '.': { types: './dist/index.d.ts', import: './dist/index.js' },
      './context': { types: './dist/context/index.d.ts', import: './dist/context/index.js' },
      './drizzle': { types: './dist/drizzle/index.d.ts', import: './dist/drizzle/index.js' },
      './nest': { types: './dist/nest/index.d.ts', import: './dist/nest/index.js' },
      './cli': { types: './dist/cli/index.d.ts', import: './dist/cli/index.js' },
      './cache': { types: './dist/cache/index.d.ts', import: './dist/cache/index.js' },
      './cache/ioredis': { types: './dist/cache/ioredis-backend.d.ts', import: './dist/cache/ioredis-backend.js' },
      './search': { types: './dist/search/index.d.ts', import: './dist/search/index.js' },
      './transport': { types: './dist/transport/index.d.ts', import: './dist/transport/index.js' },
      './transport/grpc': { types: './dist/transport/grpc.d.ts', import: './dist/transport/grpc.js' },
      './transport/kafka': { types: './dist/transport/kafka.d.ts', import: './dist/transport/kafka.js' },
      './transport/nats': { types: './dist/transport/nats.d.ts', import: './dist/transport/nats.js' },
      './transport/bullmq': { types: './dist/transport/bullmq.d.ts', import: './dist/transport/bullmq.js' },
      './transport/bull-classic': { types: './dist/transport/bull-classic.d.ts', import: './dist/transport/bull-classic.js' },
      './transport/hot-source': { types: './dist/transport/hot-source.d.ts', import: './dist/transport/hot-source.js' },
      './postgres-js': { types: './dist/postgres-js/index.d.ts', import: './dist/postgres-js/index.js' },
      './postgres-js/nest': { types: './dist/postgres-js/nest/index.d.ts', import: './dist/postgres-js/nest/index.js' },
    }), 'Unauthorized private bin/exports');
  const binRelative = 'cli/main.js', bin = path.join(staging, binRelative);
  requireThat(Object.hasOwn(files, binRelative), 'Missing inventoried bin');
  const modes = () => Object.fromEntries(Object.keys(files).map(relative => {
    requireThat(!path.isAbsolute(relative) && !relative.includes('\\')
      && relative.split('/').every(part => part !== '' && part !== '.' && part !== '..'), 'Unsafe bin inventory path');
    const name = path.join(staging, relative); plainParents(path.dirname(name));
    const stat = fs.lstatSync(name, { bigint: true }); regular(stat);
    return [relative, Number(stat.mode) & 0o777];
  }));
  const beforeModes = modes();
  requireThat(digest(inventory(staging)) === digest(files), 'Bin inventory changed before mode finalization');
  const parent = fs.lstatSync(path.dirname(bin), { bigint: true });
  requireThat(parent.isDirectory() && parent.uid === owner.uid && !(Number(parent.mode) & 0o7000), 'Unsafe bin parent mode/owner');
  const assertParent = () => {
    assertStage(); plainParents(path.dirname(bin));
    requireThat(sameStat(parent, fs.lstatSync(path.dirname(bin), { bigint: true })), 'Bin parent changed');
  };
  assertParent();
  const fd = fs.openSync(bin, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
  let finalizedStat;
  try {
    const before = fs.fstatSync(fd, { bigint: true }); regular(before);
    requireThat(before.uid === owner.uid && before.size <= 16777216n
      && [0o644, 0o755].includes(Number(before.mode) & 0o777), 'Unsafe initial bin owner/mode/size');
    const bytes = readBytes(fd, before.size);
    requireThat(bytes.subarray(0, 20).toString('utf8') === '#!/usr/bin/env node\n'
      && sha256(bytes) === files[binRelative], 'Bin bytes/shebang differ from inventory');
    assertParent();
    requireThat(sameStat(before, fs.fstatSync(fd, { bigint: true }))
      && sameStat(before, fs.lstatSync(bin, { bigint: true })), 'Bin identity changed before chmod');
    if ((Number(before.mode) & 0o777) !== 0o755) fs.fchmodSync(fd, 0o755);
    const after = fs.fstatSync(fd, { bigint: true }); regular(after);
    requireThat(['dev', 'ino', 'size', 'uid', 'gid', 'mtimeNs'].every(key => before[key] === after[key])
      && (Number(after.mode) & 0o7777) === 0o755, 'Bin identity/mode changed after chmod');
    requireThat(sha256(readBytes(fd, after.size)) === files[binRelative], 'Bin bytes changed after chmod');
    assertParent();
    requireThat(sameStat(after, fs.fstatSync(fd, { bigint: true }))
      && sameStat(after, fs.lstatSync(bin, { bigint: true })), 'Bin named identity changed after chmod');
    finalizedStat = after;
  } finally { fs.closeSync(fd); }
  requireThat(digest(modes()) === digest({ ...beforeModes, [binRelative]: 0o755 })
    && digest(inventory(staging)) === digest(files), 'Bin finalization changed other outputs/bytes');
  requireThat(sameStat(manifest.stat, readManifest().stat), 'Bin manifest identity changed');
  assertParent();
  requireThat(sameStat(finalizedStat, fs.lstatSync(bin, { bigint: true })), 'Final bin identity changed');
}

// Read-only post-finalization/freshness verifier. finalizeBuildBin remains the
// sole mode-changing build step; receipt hashes alone cannot detect chmod.
export function verifyBuildBin(pkg, output) {
  const bin = json(path.join(pkg, 'package.json')).bin;
  requireThat(bin && typeof bin === 'object' && !Array.isArray(bin) && Object.keys(bin).length === 1
    && bin['tenancy-internal'] === './dist/cli/main.js', 'Unexpected build bin metadata');
  requireThat(path.isAbsolute(output) && path.normalize(output) === output && fs.realpathSync(output) === output,
    'Unsafe build bin output path');
  const file = path.join(output, 'cli/main.js'); plainParents(path.dirname(file));
  const named = fs.lstatSync(file, { bigint: true });
  requireThat(named.isFile() && !named.isSymbolicLink() && named.nlink === 1n, 'Unsafe build bin file');
  const fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
  try {
    const before = fs.fstatSync(fd, { bigint: true });
    requireThat(before.isFile() && before.nlink === 1n && before.dev === named.dev && before.ino === named.ino,
      'Build bin identity changed');
    requireThat((Number(before.mode) & 0o7777) === 0o755, 'Build bin mode must be 0755');
    const shebang = Buffer.from('#!/usr/bin/env node\n'), prefix = Buffer.alloc(shebang.length);
    requireThat(fs.readSync(fd, prefix, 0, prefix.length, 0) === prefix.length && prefix.equals(shebang), 'Invalid build bin shebang');
    plainParents(path.dirname(file)); requireThat(fs.realpathSync(file) === file, 'Unsafe build bin file path');
    const after = fs.fstatSync(fd, { bigint: true }), current = fs.lstatSync(file, { bigint: true });
    requireThat(['dev', 'ino', 'mode', 'nlink', 'size', 'uid', 'gid', 'mtimeNs', 'ctimeNs'].every(key => before[key] === after[key] && after[key] === current[key]),
      'Build bin identity changed');
    requireThat(current.isFile() && !current.isSymbolicLink() && (Number(after.mode) & 0o7777) === 0o755, 'Unsafe build bin file');
  } finally { fs.closeSync(fd); }
}

export function prepare(pkg = packageRoot, target) {
  const paths = fixedPaths(pkg, target);
  let attemptedToken;
  try {
  return lease(pkg, () => {
    removeFile(paths.receipt);
    removeOutput(paths.output);
    const staging = fs.mkdtempSync(path.join(pkg, '.checked-staging-'));
    const stagingIdentity = fs.lstatSync(staging, { bigint: true });
    const assertStaging = () => {
      plainParents(staging);
      const current = fs.lstatSync(staging, { bigint: true });
      requireThat(current.isDirectory() && !current.isSymbolicLink() && fs.realpathSync(staging) === staging
        && ['dev', 'ino', 'uid', 'gid', 'mode'].every(key => current[key] === stagingIdentity[key]), 'Staging ownership changed');
    };
    const token = randomUUID();
    attemptedToken = token;
    const attempt = { token, target, start: new Date().toISOString(), admission: 'BLOCKED', wrapperExitCode: 1, staging };
    let promoted = false;
    let receipt;
    let failure;
    try {
      const stagingOwner = stagingIdentity;
      const identity = installation(pkg);
      const inputs = snapshot(pkg, identity);
      attempt.identity = identity; attempt.inputs = inputs;
      const full = compiler(pkg, identity, 'tsconfig.json'); printRecord(full);
      attempt.full = full;
      const fullResult = classify(full.record, identity); assertGraph(fullResult, inputs, identity);
      attempt.full = { ...full, classification: fullResult };
      requireThat(fullResult.admission === 'CLEAN', 'Full checker requires CLEAN/native0');
      const config = `tsconfig.${target}.json`;
      const checked = compiler(pkg, identity, config); printRecord(checked);
      attempt.checked = checked;
      const result = classify(checked.record, identity); assertGraph(result, inputs, identity);
      attempt.checked = { ...checked, classification: result };
      requireThat(result.admission === 'CLEAN', 'Target checker requires CLEAN/native0');
      attempt.negatives = negativeChecks(pkg, identity, result.accepted);
      requireThat(digest(inputs) === digest(snapshot(pkg, identity)), 'Inputs changed before emission');
      const emitted = compiler(pkg, identity, config, staging); printRecord(emitted);
      attempt.emitted = emitted;
      const emission = classify(emitted.record, identity, 'emitter'); assertGraph(emission, inputs, identity);
      attempt.emitted = { ...emitted, classification: emission };
      requireThat(emission.admission === 'CLEAN' && emission.admission === result.admission
        && digest(emission.diagnostics.map(diagnosticKey).sort()) === digest(result.diagnostics.map(diagnosticKey).sort())
        && digest(emission.graph.slice().sort()) === digest(result.graph.slice().sort()), 'Emitter/checker disagreement');
      const checkOptions = { ...checked.effective.compilerOptions };
      const emitOptions = { ...emitted.effective.compilerOptions };
      for (const key of ['noEmit', 'noEmitOnError', 'outDir', 'listEmittedFiles', 'listFiles']) { delete checkOptions[key]; delete emitOptions[key]; }
      requireThat(digest(checkOptions) === digest(emitOptions)
        && digest(checked.effective.files) === digest(emitted.effective.files), 'Emitter changed config/includes');
      const files = verifyArtifacts(pkg, target, emitted, emission, staging);
      if (target === 'build') {
        assertStaging(); finalizeBuildBin(pkg, staging, stagingOwner, files, inputs[path.join(pkg, 'package.json')]);
        verifyBuildBin(pkg, staging);
      }
      requireThat(digest(inputs) === digest(snapshot(pkg, identity)), 'Inputs changed after emission');
      receipt = { format: 1, token, target, admission: result.admission, patch: identity.patch, inputs, files,
        compilerExitCode: checked.record.exit, emitterExitCode: emitted.record.exit,
        fullCompilerExitCode: full.record.exit, compilerIdentity: identity.nativeSha256,
        diagnosticsDigest: digest(emission.diagnostics.map(diagnosticKey).sort()) };
      // No child processes remain; remove owned negative sandboxes before promotion.
      requireThat(!metadata(paths.output), 'Output appeared while preparing');
      if (target === 'build') { assertStaging(); verifyBuildBin(pkg, staging); }
      fs.renameSync(staging, paths.output); promoted = true;
      if (target === 'build') verifyBuildBin(pkg, paths.output);
      fs.writeFileSync(paths.receipt, JSON.stringify(receipt, null, 2), { flag: 'wx' });
      attempt.admission = result.admission; attempt.files = files; attempt.wrapperExitCode = 0;
      console.log(`TYPECHECK: ${checked.record.exit === 0 ? 'CLEAN' : 'FAIL'}; nativeExit=${checked.record.exit}; accepted=${result.accepted.length}; unexpected=${result.unexpected.length}`);
      console.log(`ADMISSION: ${result.admission}; ADR0013 explicit patch; drizzle-orm@1.0.0-rc.5`);
      console.log(`EMISSION: nativeExit=${emitted.record.exit}; artifacts=${Object.keys(files).length}`);
      console.log('PREPARE: wrapperExit=0; strict compilation CLEAN for this target\nG4/runtime and G5 require independent validation; not general compatibility');
    } catch (error) {
      attempt.failure = error.stack;
      if (error.negativeEvidence) attempt.negatives = error.negativeEvidence;
      if (error.compilerEvidence) attempt.compilerFailure = error.compilerEvidence;
      failure = error;
    } finally {
      try {
        if (metadata(staging)) {
          if (target === 'build') assertStaging();
          removeOutput(staging);
        }
        if (attempt.wrapperExitCode !== 0 && promoted) removeOutput(paths.output);
        if (attempt.wrapperExitCode !== 0) removeFile(paths.receipt);
        attempt.end = new Date().toISOString();
        removeFile(paths.evidence);
        fs.writeFileSync(paths.evidence, JSON.stringify(attempt, null, 2), { flag: 'wx' });
      } catch (error) {
        removeFile(paths.receipt);
        if (promoted) removeOutput(paths.output);
        failure = failure ? new AggregateError([failure, error], 'Preparation and cleanup failed') : error;
      }
    }
    if (failure) throw failure;
    return receipt;
  });
  } catch (error) {
    // Even lease-finalization failure revokes a just-promoted artifact. Never
    // invalidate a different attempt when acquisition/ownership was uncertain.
    const receipt = metadata(paths.receipt);
    if (attemptedToken && receipt?.isFile() && !receipt.isSymbolicLink() && json(paths.receipt).token === attemptedToken) {
      removeFile(paths.receipt); removeOutput(paths.output);
    }
    const evidence = metadata(paths.evidence);
    if (attemptedToken && evidence?.isFile() && !evidence.isSymbolicLink()) {
      const record = json(paths.evidence);
      if (record.token === attemptedToken) fs.writeFileSync(paths.evidence, JSON.stringify({ ...record, admission: 'BLOCKED', wrapperExitCode: 1, finalFailure: error.stack }, null, 2));
    }
    throw error;
  }
}
export function verifyReceipt(pkg = packageRoot, target = 'test') {
  const paths = fixedPaths(pkg, target);
  const stat = metadata(paths.receipt);
  requireThat(stat?.isFile() && !stat.isSymbolicLink(), 'Missing/unsafe checked receipt');
  const receipt = json(paths.receipt);
  requireThat(receipt.format === 1 && receipt.target === target && typeof receipt.token === 'string'
    && receipt.admission === 'CLEAN', 'Invalid checked receipt');
  requireThat(receipt.compilerExitCode === (receipt.admission === 'CLEAN' ? 0 : 1)
    && receipt.emitterExitCode === (receipt.admission === 'CLEAN' ? 0 : 2)
    && receipt.fullCompilerExitCode === 0, 'Invalid native exits in receipt');
  const identity = installation(pkg);
  requireThat(digest(receipt.patch) === digest(identity.patch), 'Patch identity changed since admission');
  requireThat(receipt.compilerIdentity === identity.nativeSha256, 'Compiler changed since admission');
  requireThat(digest(receipt.inputs) === digest(snapshot(pkg, identity)), 'Stale checked receipt: inputs changed');
  requireThat(digest(receipt.files) === digest(inventory(paths.output)), 'Stale checked receipt: output changed');
  if (target === 'build') verifyBuildBin(pkg, paths.output);
  return receipt;
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  let admitted;
  for (const [signal, code] of [['SIGINT', 130], ['SIGTERM', 143]]) process.on(signal, () => {
    try {
      if (admitted) {
        const paths = fixedPaths(packageRoot, process.argv[2]);
        const stat = metadata(paths.receipt);
        if (stat?.isFile() && !stat.isSymbolicLink() && json(paths.receipt).token === admitted.token) {
          removeFile(paths.receipt); removeOutput(paths.output);
        }
      }
    } catch (error) { console.error(error); }
    process.exitCode = code;
  });
  // Deterministic artifact modes regardless of the caller's umask (e.g. 002 in IDE/pnpm shells):
  // tsc writes 0o666 & ~umask and finalizeBuildBin admits only an initial 0644/0755 bin.
  process.umask(0o022);
  try { requireThat(process.argv.length === 3, 'Expected one target'); admitted = prepare(packageRoot, process.argv[2]); }
  catch (error) { console.error(error); process.exitCode = 1; }
}
