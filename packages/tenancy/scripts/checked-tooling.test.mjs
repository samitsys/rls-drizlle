import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ensurePrivateTemporaryRoot } from '../tests/support/host-profile.ts';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { packageRoot, installation, allowedDiagnostics, classify, digest, execute,
  parseCompiler, snapshot, declaredHashes, sha256, assertGraph } from './type-diagnostics.mjs';
import { lease, leaseAsync, fixedPaths, verifyArtifacts, inventory, finalizeBuildBin, verifyBuildBin, verifyReceipt } from './compile-checked.mjs';
import { captureBuildArtifact } from './run-consumer.mjs';

// Deliberately small TOOLING fixtures, never presented as full product gates.
// Copy only owned core/contract inputs: do not snapshot concurrent 010 writers.
export function fixture() {
  const directory = fs.mkdtempSync(path.join(ensurePrivateTemporaryRoot(), 'tenancy-009-tooling-'));
  const pkg = path.join(directory, 'packages/tenancy');
  fs.mkdirSync(path.join(pkg, 'src/context'), { recursive: true });
  fs.mkdirSync(path.join(pkg, 'tests'));
  const root = path.resolve(packageRoot, '../..');
  for (const name of ['package.json', 'package-lock.json', 'tsconfig.base.json', '.npmrc', '.nvmrc']) fs.copyFileSync(path.join(root, name), path.join(directory, name));
  fs.mkdirSync(path.join(directory, 'node_modules'));
  for (const name of fs.readdirSync(path.join(root, 'node_modules'))) {
    if (name === 'drizzle-orm' || name === 'postgres' || name === '@temporalio') fs.cpSync(path.join(root, 'node_modules', name), path.join(directory, 'node_modules', name), { recursive: true });
    else fs.symlinkSync(path.join(root, 'node_modules', name), path.join(directory, 'node_modules', name));
  } // Patch targets and the exact driver must be physical owned copies, never links or patched here.
  for (const file of ['index.ts', 'contracts.ts', 'errors.ts']) fs.copyFileSync(path.join(packageRoot, 'src', file), path.join(pkg, 'src', file));
  fs.cpSync(path.join(packageRoot, 'src/context'), path.join(pkg, 'src/context'), { recursive: true });
  fs.cpSync(path.join(packageRoot, 'src/drizzle'), path.join(pkg, 'src/drizzle'), { recursive: true });
  fs.cpSync(path.join(packageRoot, 'src/postgres-js'), path.join(pkg, 'src/postgres-js'), { recursive: true });
  fs.cpSync(path.join(packageRoot, 'src/nest'), path.join(pkg, 'src/nest'), { recursive: true });
  fs.cpSync(path.join(packageRoot, 'src/cache'), path.join(pkg, 'src/cache'), { recursive: true });
  fs.cpSync(path.join(packageRoot, 'src/search'), path.join(pkg, 'src/search'), { recursive: true });
  fs.cpSync(path.join(packageRoot, 'src/transport'), path.join(pkg, 'src/transport'), { recursive: true });
  if (Object.hasOwn(JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8')).exports, './cli')) fs.cpSync(path.join(packageRoot, 'src/cli'), path.join(pkg, 'src/cli'), { recursive: true });
  fs.cpSync(path.join(packageRoot, 'scripts'), path.join(pkg, 'scripts'), { recursive: true });
  fs.cpSync(path.join(packageRoot, 'compat'), path.join(pkg, 'compat'), { recursive: true });
  for (const file of ['package.json', 'tsconfig.json', 'tsconfig.test.json', 'tsconfig.build.json', 'tsconfig.types.json']) fs.copyFileSync(path.join(packageRoot, file), path.join(pkg, file));
  fs.copyFileSync(path.join(packageRoot, 'tests/executor-contract.types.ts'), path.join(pkg, 'tests/executor-contract.types.ts'));
  return { directory, pkg,
    run(script, args = []) { return spawnSync(process.execPath, [path.join(pkg, 'scripts', script), ...args], {
      cwd: pkg, encoding: 'utf8', timeout: 120_000, maxBuffer: 64 * 1024 * 1024,
      env: { PATH: `${path.dirname(process.execPath)}:/usr/bin:/bin`, TMPDIR: directory, LANG: 'en_US.UTF-8', TZ: 'UTC' },
    }); },
    dispose() { fs.rmSync(directory, { recursive: true }); assert.equal(fs.existsSync(directory), false); },
  };
}
function synthetic(identity, diagnostics = allowedDiagnostics, exit = 1) {
  return { cwd: packageRoot, exit, error: null, signal: null, stderr: '',
    stdout: diagnostics.map(([f, l, c, code, msg]) => `${path.join(identity.drizzleRoot, f)}(${l},${c}): error ${code}: ${msg}`).join('\n') + '\n' };
}
test('classifier: exact four and clean preserve native status; all tuple mutations fail closed', () => {
  const identity = installation();
  const record = synthetic(identity);
  assert.equal(classify(record, identity).admission, 'WAIVER_APPLIED');
  assert.equal(record.exit, 1);
  assert.equal(classify({ ...record, exit: 2 }, identity, 'emitter').admission, 'WAIVER_APPLIED');
  assert.equal(classify({ ...record, stdout: '', exit: 0 }, identity).admission, 'CLEAN');
  const missingDriver = [
    ['singlestore/driver.d.ts', 8, 47, 'TS2307', "Cannot find module 'mysql2' or its corresponding type declarations."],
    ['singlestore/driver.d.ts', 9, 60, 'TS2307', "Cannot find module 'mysql2/promise' or its corresponding type declarations."],
    ['singlestore/session.d.ts', 9, 79, 'TS2307', "Cannot find module 'mysql2/promise' or its corresponding type declarations."],
  ];
  assert.equal(classify(synthetic(identity, [...allowedDiagnostics, ...missingDriver]), identity).admission, 'BLOCKED');
  for (let tuple = 0; tuple < allowedDiagnostics.length; tuple++) {
    for (let field = 0; field < 5; field++) {
      const changed = allowedDiagnostics.map(d => [...d]);
      changed[tuple][field] = field === 3 ? 'TS9999' : typeof changed[tuple][field] === 'number' ? changed[tuple][field] + 1 : changed[tuple][field] + 'changed';
      assert.equal(classify(synthetic(identity, changed), identity).admission, 'BLOCKED');
    }
    assert.equal(classify(synthetic(identity, allowedDiagnostics.filter((_, i) => i !== tuple)), identity).admission, 'BLOCKED');
    assert.equal(classify(synthetic(identity, [...allowedDiagnostics, allowedDiagnostics[tuple]]), identity).admission, 'BLOCKED');
  }
  for (const exit of [0, 2, 3, 255]) assert.equal(classify({ ...record, exit }, identity).admission, 'BLOCKED');
  assert.equal(classify({ ...record, stdout: '', exit: 1 }, identity).admission, 'BLOCKED');
  assert.throws(() => classify(record, { ...identity, version: '0.45.4' }), /version/);
  for (const extra of ["error TS9999: global error\n", "local.ts(1,1): error TS2578: Unused '@ts-expect-error' directive.\n", "local.ts(1,1): error TS2322: local regression\n"]) {
    assert.equal(classify({ ...record, stdout: record.stdout + extra }, identity).admission, 'BLOCKED');
    assert.equal(classify({ ...record, exit: 2, stdout: record.stdout + extra }, identity, 'emitter').admission, 'BLOCKED');
  }
  const multiline = record.stdout.replace("      Type 'undefined' is not assignable to type 'boolean'.", "      Type 'undefined' is not assignable to type 'number'.");
  assert.equal(classify({ ...record, stdout: multiline }, identity).admission, 'BLOCKED');
  assert.equal(classify({ ...record, stdout: record.stdout.replaceAll('\n', '\r\n') }, identity).admission, 'WAIVER_APPLIED');
});
test('classifier: malformed, truncated, stderr, signal and process failures are not zero diagnostics', () => {
  const identity = installation();
  const good = synthetic(identity);
  for (const change of [{ error: 'spawn failed' }, { signal: 'SIGTERM' }, { exit: null },
    { stderr: 'warning' }, { stdout: 'unparseable output' }, { stdout: good.stdout.slice(0, -20) },
    { stdout: '\u001b[31m' + good.stdout }]) {
    const record = { ...good, ...change };
    try { assert.equal(classify(record, identity).admission, 'BLOCKED'); }
    catch (error) { assert.notEqual(error.code, 'ERR_ASSERTION', error.message); }
  }
  assert.throws(() => parseCompiler({ ...good, stdout: '  orphan continuation\n' }), /Unparseable/);
  assert.equal(execute(['/nonexistent/009-tsc'], packageRoot).exit, null);
  const timeout = execute([process.execPath, '-e', 'setInterval(() => {}, 1000)'], packageRoot, 30);
  assert.ok(timeout.error || timeout.signal);
});
test('identity: exact snapshot hashes, lock integrity, graph and config inputs are captured', () => {
  const f = fixture();
  try {
    const identity = installation(f.pkg);
    assert.equal(Object.keys(declaredHashes).length, 6);
    const before = snapshot(f.pkg, identity);
    fs.writeFileSync(path.join(f.pkg, 'src/new.ts'), 'export const changed = 1;\n');
    assert.notEqual(digest(before), digest(snapshot(f.pkg, identity)));
    const lockFile = path.join(f.directory, 'package-lock.json');
    const lock = JSON.parse(fs.readFileSync(lockFile));
    lock.packages['node_modules/drizzle-orm'].integrity = 'changed';
    fs.writeFileSync(lockFile, JSON.stringify(lock));
    assert.throws(() => installation(f.pkg), /integrity/);
  } finally { f.dispose(); }
});
test('022 identity: CLEAN graph binds the separate helper, both declarations, witnesses and driver requirement', () => {
  const identity = installation(), inputs = snapshot(packageRoot, identity);
  const result = { graph: [path.join(packageRoot, 'src/index.ts')], admission: 'CLEAN' };
  assertGraph(result, inputs, identity);
  assert.equal(identity.postgresJsPatch.driverPresence, 'EXACT');
  assert.equal(identity.postgresJsPatch.stateAfter, 'PATCHED');
  assert.equal(identity.postgresJsRequirement, 'REQUIRED');
  const paths = ['compat/drizzle-rc5-postgres-js-types.mjs'].map(name => path.join(packageRoot, name))
    .concat(identity.postgresJsPatch.files.map(file => path.join(identity.drizzleRoot, file.path)),
      identity.postgresJsPatch.runtimeWitnesses.map(file => path.join(identity.drizzleRoot, file.path)));
  for (const name of paths) assert.throws(() => assertGraph(result, { ...inputs, [name]: '0'.repeat(64) }, identity), /022/);
  for (const change of [
    { postgresJsPatch: undefined }, { postgresJsRequirement: 'NOT_REQUIRED' },
    { postgresJsPatch: { ...identity.postgresJsPatch, stateAfter: 'PRISTINE' } },
    { postgresJsPatch: { ...identity.postgresJsPatch, files: [] } },
    { postgresJsPatch: { ...identity.postgresJsPatch, runtimeWitnesses: [] } },
  ]) assert.throws(() => assertGraph(result, inputs, { ...identity, ...change }), /022/);
  const ts2344 = synthetic(identity, [['postgres-js/session.d.ts', 34, 30, 'TS2344', "Type 'TransactionSql' does not satisfy the constraint 'Sql'."]]);
  assert.equal(classify(ts2344, identity).admission, 'BLOCKED');
});
test('022 identity: pristine is blocked with the exact physical driver, but ABSENT records NOT_REQUIRED without claiming PATCHED', () => {
  const f = fixture();
  try {
    const orm = path.join(f.directory, 'node_modules/drizzle-orm');
    for (const [name, expected] of [
      ['postgres-js/session.d.ts', 'a6d59ed5446d25f2e71ad7c8be0210e44bb2f55be115415ee39ffabce99fad1b'],
      ['postgres-js/session.d.cts', '33a572309cc708439ac3544ac424c2331545feec53a6d3096079b325bf10989f'],
    ]) {
      const file = path.join(orm, name), source = fs.readFileSync(file, 'utf8');
      const pristine = source.replace('TSQL extends Sql | TransactionSql,', 'TSQL extends Sql,');
      assert.equal(sha256(pristine), expected); fs.writeFileSync(file, pristine);
    }
    assert.throws(() => installation(f.pkg), /ADR0014 PATCHED/);
    // Only the owned physical copy is removed, never a shared node_modules link.
    const driver = path.join(f.directory, 'node_modules/postgres');
    assert.equal(fs.lstatSync(driver).isSymbolicLink(), false); fs.rmSync(driver, { recursive: true });
    assert.equal(fs.existsSync(driver), false);
    const file = path.join(f.directory, 'package-lock.json'), lock = JSON.parse(fs.readFileSync(file, 'utf8'));
    delete lock.packages['node_modules/postgres']; fs.writeFileSync(file, JSON.stringify(lock));
    const identity = installation(f.pkg);
    assert.equal(identity.postgresJsPatch.driverPresence, 'ABSENT');
    assert.equal(identity.postgresJsPatch.stateAfter, 'PRISTINE');
    assert.equal(identity.postgresJsRequirement, 'NOT_REQUIRED');
    assertGraph({ graph: [path.join(f.pkg, 'src/index.ts')], admission: 'CLEAN' }, snapshot(f.pkg, identity), identity);
  } finally { f.dispose(); }
});
test('lease/path: reject concurrent preparation, arbitrary target, parents and dangling symlinks', () => {
  const f = fixture();
  try {
    assert.throws(() => fixedPaths(f.pkg, '../..'), /target/);
    lease(f.pkg, () => assert.throws(() => lease(f.pkg, () => {}), /EEXIST/));
    const alias = path.join(f.directory, 'alias');
    fs.symlinkSync(f.pkg, alias);
    assert.throws(() => fixedPaths(alias, 'test'), /Unsafe parent/);
    const missing = path.join(f.directory, 'missing');
    fs.symlinkSync(missing, path.join(f.pkg, '.test-dist'));
    const blocked = f.run('compile-checked.mjs', ['test']);
    assert.notEqual(blocked.status, 0);
    assert.match(blocked.stderr, /unsafe output/);
    assert.equal(fs.existsSync(path.join(f.pkg, '.checked-lease')), false);
    assert.equal(fs.existsSync(missing), false);
  } finally { f.dispose(); }
});
test('config and identity regression: relaxed flags, omitted fixtures, duplicate versions and changed declarations block', () => {
  const f = fixture();
  try {
    const configFile = path.join(f.pkg, 'tsconfig.json');
    const original = fs.readFileSync(configFile, 'utf8');
    const config = JSON.parse(original);
    config.compilerOptions.skipLibCheck = true;
    fs.writeFileSync(configFile, JSON.stringify(config));
    const relaxed = f.run('type-diagnostics.mjs', ['--native']);
    assert.notEqual(relaxed.status, 0); assert.match(relaxed.stderr, /Relaxed/);
    fs.writeFileSync(configFile, JSON.stringify({ ...JSON.parse(original), exclude: ['tests/**/*.types.ts'] }));
    const omitted = f.run('type-diagnostics.mjs', ['--native']);
    assert.notEqual(omitted.status, 0); assert.match(omitted.stderr, /excludes source/);
    fs.writeFileSync(configFile, original);
    const lockFile = path.join(f.directory, 'package-lock.json');
    const lockSource = fs.readFileSync(lockFile, 'utf8');
    const lock = JSON.parse(lockSource);
    lock.packages['node_modules/other/node_modules/drizzle-orm'] = { version: '0.45.4' };
    fs.writeFileSync(lockFile, JSON.stringify(lock));
    assert.throws(() => installation(f.pkg), /Ambiguous/);
    fs.writeFileSync(lockFile, lockSource);
    const nodeModules = path.join(f.directory, 'node_modules');
    fs.appendFileSync(path.join(nodeModules, 'drizzle-orm/pg-core/roles.d.ts'), '\n// controlled tamper in disposable copy');
    // A fresh process avoids Node's legitimate require-resolution cache after
    // replacing the disposable node_modules symlink; no shared dependency edits.
    const changed = f.run('type-diagnostics.mjs', ['--native']);
    assert.notEqual(changed.status, 0); assert.match(changed.stderr, /Unknown\/partial Drizzle patch state/);
  } finally { f.dispose(); }
});
test('artifact inventory: missing, extra, escaping or symlink outputs never admit', () => {
  const f = fixture();
  try {
    const stage = path.join(f.pkg, 'owned-output'); fs.mkdirSync(stage);
    const checked = { effective: { files: ['./src/index.ts'], compilerOptions: {} } };
    const parsed = { emitted: [path.join(stage, 'index.js')] };
    assert.throws(() => verifyArtifacts(f.pkg, 'build', checked, parsed, stage), /inventory/);
    fs.writeFileSync(path.join(stage, 'index.js'), 'export {};');
    assert.throws(() => verifyArtifacts(f.pkg, 'build', checked, { emitted: ['/outside/index.js'] }, stage), /outside staging/);
    fs.writeFileSync(path.join(stage, 'extra.js'), '');
    assert.throws(() => verifyArtifacts(f.pkg, 'build', checked, parsed, stage), /inventory/);
    fs.unlinkSync(path.join(stage, 'extra.js'));
    fs.symlinkSync(path.join(f.directory, 'absent'), path.join(stage, 'link'));
    assert.throws(() => verifyArtifacts(f.pkg, 'build', checked, parsed, stage), /Symlink/);
  } finally { f.dispose(); }
});
test('cleanup regression: uncertain lease residue fails closed without deleting unrelated sentinels', () => {
  const f = fixture();
  try {
    const sentinel = path.join(f.directory, 'outside-sentinel'); fs.writeFileSync(sentinel, 'preserve');
    assert.throws(() => lease(f.pkg, () => {
      fs.writeFileSync(path.join(f.pkg, '.checked-lease/residual'), 'owned fault injection');
    }), /ENOTEMPTY/);
    assert.equal(fs.readFileSync(sentinel, 'utf8'), 'preserve');
    assert.throws(() => lease(f.pkg, () => {}), /EEXIST/);
    assert.equal(fs.existsSync(path.join(f.pkg, '.checked-test-receipt.json')), false);
  } finally { f.dispose(); }
});
test('pipeline: real strict CLEAN checker0/emitter0, contraproofs and current receipt runtime', () => {
  const f = fixture();
  try {
    fs.writeFileSync(path.join(f.pkg, 'tests/current.test.ts'), "import {test} from 'node:test'; test('owned-runtime-marker', () => {});\n");
    const checked = f.run('type-diagnostics.mjs', ['--native']);
    assert.equal(checked.status, 0, checked.stdout + checked.stderr);
    assert.match(checked.stdout, /accepted=0; unexpected=0/);
    const prepared = f.run('compile-checked.mjs', ['test']);
    assert.equal(prepared.status, 0, prepared.stdout + prepared.stderr);
    const receipt = JSON.parse(fs.readFileSync(path.join(f.pkg, '.checked-test-receipt.json')));
    assert.equal(receipt.compilerExitCode, 0); assert.equal(receipt.emitterExitCode, 0);
    const evidence = JSON.parse(fs.readFileSync(path.join(f.pkg, '.checked-test-last.json')));
    assert.deepEqual(evidence.negatives.attempts.map(x => x.local.length), [16, 16]);
    assert.equal(evidence.admission, 'CLEAN');
    assert.equal(receipt.patch.stateAfter, 'PATCHED');
    assert.equal(evidence.emitted.effective.compilerOptions.noEmitOnError, true);
    assert.equal(fs.existsSync(path.join(f.pkg, '.test-dist/tests/executor-contract.types.js')), false);
    const runtime = f.run('run-tests.mjs');
    assert.equal(runtime.status, 0, runtime.stdout + runtime.stderr);
    assert.match(runtime.stdout, /owned-runtime-marker/);
    fs.appendFileSync(path.join(f.pkg, '.test-dist/tests/current.test.js'), '\n// tampered');
    const tampered = f.run('run-tests.mjs');
    assert.notEqual(tampered.status, 0); assert.match(tampered.stderr, /output changed/);
    assert.equal(fs.existsSync(path.join(f.pkg, '.checked-lease')), false);
  } finally { f.dispose(); }
});
test('failure regression: new local error invalidates old output before emitter', () => {
  const f = fixture();
  try {
    const prepared = f.run('compile-checked.mjs', ['build']);
    assert.equal(prepared.status, 0, prepared.stdout + prepared.stderr);
    fs.writeFileSync(path.join(f.pkg, 'src/new-error.ts'), 'export const invalid: string = 1;\n');
    const blocked = f.run('compile-checked.mjs', ['build']);
    assert.notEqual(blocked.status, 0);
    const evidence = JSON.parse(fs.readFileSync(path.join(f.pkg, '.checked-build-last.json')));
    assert.equal(evidence.wrapperExitCode, 1);
    assert.equal(evidence.full.classification.admission, 'BLOCKED');
    assert.equal(evidence.full.classification.unexpected[0].code, 'TS2322');
    assert.equal(evidence.emitted, undefined);
    assert.equal(fs.existsSync(path.join(f.pkg, 'dist')), false);
    assert.equal(fs.existsSync(path.join(f.pkg, '.checked-build-receipt.json')), false);
    assert.equal(fs.existsSync(path.join(f.pkg, '.checked-lease')), false);
    assert.deepEqual(fs.readdirSync(f.pkg).filter(n => n.startsWith('.checked-staging-')), []);
  } finally { f.dispose(); }
});

test('output regression: stale suites, zero runtime tests, deleted build files and symlink sentinels', () => {
  const f = fixture();
  const success = (result) => assert.equal(result.status, 0, result.stdout + result.stderr);
  const suite = name => `import {test} from 'node:test'; test('${name}', () => {});\n`;
  try {
    const oldSource = path.join(f.pkg, 'tests/old.test.ts');
    const newSource = path.join(f.pkg, 'tests/new.test.ts');
    fs.writeFileSync(oldSource, suite('stale-runtime-marker'));
    success(f.run('compile-checked.mjs', ['test']));
    const first = f.run('run-tests.mjs'); success(first); assert.match(first.stdout, /stale-runtime-marker/);
    fs.unlinkSync(oldSource); fs.writeFileSync(newSource, suite('current-runtime-marker'));
    const stale = f.run('run-tests.mjs'); assert.notEqual(stale.status, 0); assert.match(stale.stderr, /inputs changed/);
    success(f.run('compile-checked.mjs', ['test']));
    const renamed = f.run('run-tests.mjs'); success(renamed);
    assert.equal(renamed.stdout.includes('stale-runtime-marker'), false); assert.match(renamed.stdout, /current-runtime-marker/);
    assert.equal(fs.existsSync(path.join(f.pkg, '.test-dist/tests/old.test.js')), false);
    const absent = f.run('run-tests.mjs', ['sql']); assert.notEqual(absent.status, 0); assert.match(absent.stderr, /Missing compiled lane/);
    fs.unlinkSync(newSource);
    success(f.run('compile-checked.mjs', ['test']));
    const empty = f.run('run-tests.mjs'); assert.notEqual(empty.status, 0); assert.match(empty.stderr, /No compiled runtime tests found/);
    assert.equal(fs.existsSync(path.join(f.pkg, '.test-dist/tests/new.test.js')), false);
    const buildConfigFile = path.join(f.pkg, 'tsconfig.build.json');
    const buildConfig = JSON.parse(fs.readFileSync(buildConfigFile, 'utf8'));
    assert.equal(buildConfig.compilerOptions.sourceMap, false);
    assert.equal(buildConfig.compilerOptions.declarationMap, false);
    assert.equal(buildConfig.compilerOptions.declaration, true);
    success(f.run('compile-checked.mjs', ['build']));
    const buildReceipt = verifyReceipt(f.pkg, 'build');
    assert.equal(buildReceipt.compilerExitCode, 0); assert.equal(buildReceipt.emitterExitCode, 0);
    const buildEvidence = JSON.parse(fs.readFileSync(path.join(f.pkg, '.checked-build-last.json'), 'utf8'));
    assert.deepEqual(buildEvidence.negatives.attempts.map(attempt => attempt.local.length), [16, 16]);
    assert.equal(Object.keys(buildReceipt.files).some(name => name.endsWith('.map')), false);
    assert.ok(Object.hasOwn(buildReceipt.files, 'index.js') && Object.hasOwn(buildReceipt.files, 'index.d.ts'));
    const bin = path.join(f.pkg, 'dist/cli/main.js'), binBytes = fs.readFileSync(bin);
    assert.equal(fs.lstatSync(bin).mode & 0o7777, 0o755);
    verifyBuildBin(f.pkg, path.join(f.pkg, 'dist'));
    for (const mode of [0o644, 0o775, 0o4755]) {
      fs.chmodSync(bin, mode);
      assert.deepEqual(fs.readFileSync(bin), binBytes);
      assert.throws(() => verifyReceipt(f.pkg, 'build'), /Build bin mode/);
      fs.chmodSync(bin, 0o755); verifyReceipt(f.pkg, 'build');
    }
    const backup = path.join(f.directory, 'owned-bin-backup');
    fs.renameSync(bin, backup);
    try {
      assert.throws(() => verifyBuildBin(f.pkg, path.join(f.pkg, 'dist')), { code: 'ENOENT' });
      assert.throws(() => verifyReceipt(f.pkg, 'build'), /output changed/);
      fs.symlinkSync(backup, bin);
      assert.throws(() => verifyBuildBin(f.pkg, path.join(f.pkg, 'dist')), /Unsafe build bin/);
      assert.throws(() => verifyReceipt(f.pkg, 'build'), /Symlink/);
      assert.equal(fs.lstatSync(backup).mode & 0o7777, 0o755);
      assert.deepEqual(fs.readFileSync(backup), binBytes);
    } finally {
      if (fs.existsSync(bin)) fs.unlinkSync(bin);
      fs.renameSync(backup, bin);
    }
    verifyReceipt(f.pkg, 'build');
    fs.writeFileSync(bin, Buffer.concat([Buffer.from('!'), binBytes.subarray(1)]));
    try {
      assert.throws(() => verifyBuildBin(f.pkg, path.join(f.pkg, 'dist')), /Invalid build bin shebang/);
      assert.throws(() => verifyReceipt(f.pkg, 'build'), /output changed/);
    } finally { fs.writeFileSync(bin, binBytes); }
    verifyReceipt(f.pkg, 'build');
    const hardlink = path.join(f.directory, 'owned-bin-link');
    fs.linkSync(bin, hardlink);
    try { assert.throws(() => verifyReceipt(f.pkg, 'build'), /Unsafe build bin/); }
    finally { fs.unlinkSync(hardlink); }
    verifyReceipt(f.pkg, 'build');
    const manifest = path.join(f.pkg, 'package.json'), originalManifest = fs.readFileSync(manifest, 'utf8');
    for (const invalidBin of [{ 'tenancy-internal': '../outside.js' }, { 'tenancy-internal': './dist/cli/../cli/main.js' },
      { other: './dist/cli/main.js' }, { 'tenancy-internal': './dist/cli/main.js', extra: './dist/cli/main.js' }]) {
      fs.writeFileSync(manifest, JSON.stringify({ ...JSON.parse(originalManifest), bin: invalidBin }));
      try { assert.throws(() => verifyBuildBin(f.pkg, path.join(f.pkg, 'dist')), /Unexpected build bin metadata/); }
      finally { fs.writeFileSync(manifest, originalManifest); }
    }
    verifyReceipt(f.pkg, 'build');
    fs.writeFileSync(buildConfigFile, JSON.stringify({ ...buildConfig,
      compilerOptions: { ...buildConfig.compilerOptions, sourceMap: true, declarationMap: true } }));
    const obsolete = path.join(f.pkg, 'src/obsolete.ts'); fs.writeFileSync(obsolete, 'export const obsolete = 1;\n');
    success(f.run('compile-checked.mjs', ['build']));
    for (const fName of ['obsolete.js', 'obsolete.js.map', 'obsolete.d.ts', 'obsolete.d.ts.map']) assert.ok(fs.existsSync(path.join(f.pkg, 'dist', fName)));
    fs.unlinkSync(obsolete); success(f.run('compile-checked.mjs', ['build']));
    for (const fName of ['obsolete.js', 'obsolete.js.map', 'obsolete.d.ts', 'obsolete.d.ts.map']) assert.equal(fs.existsSync(path.join(f.pkg, 'dist', fName)), false);
    assert.ok(fs.existsSync(path.join(f.pkg, 'dist/index.js')));
    const protectedDirectory = path.join(f.directory, 'protected'); fs.mkdirSync(protectedDirectory);
    const sentinel = path.join(protectedDirectory, 'sentinel'); fs.writeFileSync(sentinel, 'preserve');
    for (const [target, name] of [['test', '.test-dist'], ['build', 'dist']]) {
      fs.rmSync(path.join(f.pkg, name), { recursive: true });
      fs.symlinkSync(protectedDirectory, path.join(f.pkg, name));
      assert.notEqual(f.run('compile-checked.mjs', [target]).status, 0);
      assert.notEqual(f.run('clean-output.mjs', [target]).status, 0);
      assert.equal(fs.readFileSync(sentinel, 'utf8'), 'preserve');
      fs.unlinkSync(path.join(f.pkg, name));
    }
    assert.notEqual(f.run('clean-output.mjs', ['../..']).status, 0);
    assert.equal(fs.readFileSync(sentinel, 'utf8'), 'preserve');
    assert.equal(fs.existsSync(path.join(f.pkg, '.checked-lease')), false);
    assert.deepEqual(fs.readdirSync(f.pkg).filter(n => n.startsWith('.checked-staging-')), []);
  } finally { f.dispose(); }
});

// No import/call from the compilation pipeline itself: bootstrap is independent.
test('async lease: await work, reject competitors, preserve foreign ownership and symlinks', async () => {
  const directory = fs.mkdtempSync(path.join(ensurePrivateTemporaryRoot(), 'tenancy-009-async-lease-'));
  const pkg = path.join(directory, 'pkg'); fs.mkdirSync(pkg);
  let release;
  let entered;
  const ready = new Promise(resolve => { entered = resolve; });
  const barrier = new Promise(resolve => { release = resolve; });
  try {
    const pending = leaseAsync(pkg, async () => { entered(); await barrier; return 42; });
    await ready;
    assert.ok(fs.existsSync(path.join(pkg, '.checked-lease/owner.json')));
    assert.throws(() => lease(pkg, () => {}), /EEXIST/);
    release(); assert.equal(await pending, 42);
    assert.equal(fs.existsSync(path.join(pkg, '.checked-lease')), false);
    await assert.rejects(leaseAsync(pkg, async () => {
      fs.writeFileSync(path.join(pkg, '.checked-lease/residual'), 'owned cleanup fault');
    }), /ENOTEMPTY/);
    assert.ok(fs.existsSync(path.join(pkg, '.checked-lease/owner.json')));
    fs.unlinkSync(path.join(pkg, '.checked-lease/residual'));
    fs.unlinkSync(path.join(pkg, '.checked-lease/owner.json')); fs.rmdirSync(path.join(pkg, '.checked-lease'));
    await assert.rejects(leaseAsync(pkg, async () => { await Promise.resolve(); throw new Error('work rejection'); }), /work rejection/);
    assert.equal(fs.existsSync(path.join(pkg, '.checked-lease')), false);
    await assert.rejects(leaseAsync(pkg, async () => {
      fs.writeFileSync(path.join(pkg, '.checked-lease/owner.json'), JSON.stringify({ token: 'foreign-owner' }));
      await Promise.resolve();
    }), /ownership changed/);
    assert.equal(JSON.parse(fs.readFileSync(path.join(pkg, '.checked-lease/owner.json'))).token, 'foreign-owner');
    fs.rmSync(path.join(pkg, '.checked-lease'), { recursive: true }); // Test-owned simulated foreign fixture only.
    const sentinel = path.join(directory, 'sentinel'); fs.writeFileSync(sentinel, 'preserve');
    await assert.rejects(leaseAsync(pkg, async () => {
      fs.unlinkSync(path.join(pkg, '.checked-lease/owner.json'));
      fs.symlinkSync(sentinel, path.join(pkg, '.checked-lease/owner.json'));
      await Promise.resolve();
    }), /ownership changed/);
    assert.equal(fs.readFileSync(sentinel, 'utf8'), 'preserve');
    fs.unlinkSync(path.join(pkg, '.checked-lease/owner.json')); fs.rmdirSync(path.join(pkg, '.checked-lease'));
    const originalLease = path.join(pkg, 'original-test-lease');
    await assert.rejects(leaseAsync(pkg, async () => {
      fs.renameSync(path.join(pkg, '.checked-lease'), originalLease);
      fs.mkdirSync(path.join(pkg, '.checked-lease'));
      fs.writeFileSync(path.join(pkg, '.checked-lease/owner.json'), JSON.stringify({ token: 'foreign-directory' }));
    }), /directory ownership changed/);
    assert.equal(JSON.parse(fs.readFileSync(path.join(pkg, '.checked-lease/owner.json'))).token, 'foreign-directory');
    fs.unlinkSync(path.join(pkg, '.checked-lease/owner.json')); fs.rmdirSync(path.join(pkg, '.checked-lease'));
    fs.unlinkSync(path.join(originalLease, 'owner.json')); fs.rmdirSync(originalLease);
    const unresolved = new Error('owned group not empty'); unresolved.retainLease = true;
    await assert.rejects(leaseAsync(pkg, async () => { throw unresolved; }), /not empty/);
    assert.ok(fs.existsSync(path.join(pkg, '.checked-lease/owner.json')));
  } finally { release(); fs.rmSync(directory, { recursive: true }); assert.equal(fs.existsSync(directory), false); }
});

test('bin finalization: real BUILD promotes0755, preserves bytes/other modes and refuses unsafe staging inputs', () => {
  const f = fixture();
  try {
    const built = f.run('compile-checked.mjs', ['build']);
    assert.equal(built.status, 0, built.stdout + built.stderr);
    const dist = path.join(f.pkg, 'dist'), manifestPath = path.join(f.pkg, 'package.json');
    const manifestBytes = fs.readFileSync(manifestPath), manifest = JSON.parse(manifestBytes);
    const receipt = JSON.parse(fs.readFileSync(path.join(f.pkg, '.checked-build-receipt.json')));
    const evidence = JSON.parse(fs.readFileSync(path.join(f.pkg, '.checked-build-last.json')));
    const binRelative = 'cli/main.js', builtBin = path.join(dist, binRelative), bytes = fs.readFileSync(builtBin);
    assert.equal(bytes.subarray(0, 20).toString(), '#!/usr/bin/env node\n');
    assert.equal(sha256(bytes), receipt.files[binRelative]);
    for (const relative of Object.keys(receipt.files)) {
      assert.equal(fs.statSync(path.join(dist, relative)).mode & 0o111, relative === binRelative ? 0o111 : 0);
    }
    assert.equal(fs.statSync(builtBin).mode & 0o7777, 0o755);
    assert.equal(captureBuildArtifact(dist, binRelative, receipt.files[binRelative]).packMode, 0o755);
    const sentinel = path.join(f.directory, 'bin-sentinel'); fs.writeFileSync(sentinel, bytes, { mode: 0o644 });
    const variants = [
      ['already0755', () => {}, true],
      ['emitted0644', stage => fs.chmodSync(path.join(stage, binRelative), 0o644), true],
      ['world-writable', stage => fs.chmodSync(path.join(stage, binRelative), 0o777), false],
      ['setuid', stage => fs.chmodSync(path.join(stage, binRelative), 0o4755), false],
      ['setgid', stage => fs.chmodSync(path.join(stage, binRelative), 0o2755), false],
      ['sticky', stage => fs.chmodSync(path.join(stage, binRelative), 0o1755), false],
      ['parent-privileged', stage => fs.chmodSync(path.join(stage, 'cli'), 0o2755), false],
      ['other-output-privileged', stage => fs.chmodSync(path.join(stage, 'index.js'), 0o4755), false],
      ['symlink', stage => { fs.unlinkSync(path.join(stage, binRelative)); fs.symlinkSync(sentinel, path.join(stage, binRelative)); }, false],
      ['hardlink', stage => { fs.unlinkSync(path.join(stage, binRelative)); fs.linkSync(sentinel, path.join(stage, binRelative)); }, false],
      ['parent-symlink', stage => { fs.rmSync(path.join(stage, 'cli'), { recursive: true }); fs.symlinkSync(path.join(dist, 'cli'), path.join(stage, 'cli')); }, false],
      ['stage-replaced', stage => { fs.renameSync(stage, stage + '-saved'); fs.cpSync(dist, stage, { recursive: true }); }, false],
      ['wrong-inventory', stage => fs.appendFileSync(path.join(stage, binRelative), '\n// changed'), false],
      ['no-shebang', stage => fs.writeFileSync(path.join(stage, binRelative), 'export {};\n'), false],
    ];
    for (const [label, mutate, accepted] of variants) {
      const stage = fs.mkdtempSync(path.join(f.pkg, '.checked-staging-'));
      const saved = stage + '-saved';
      try {
        fs.cpSync(dist, stage, { recursive: true });
        const owner = fs.lstatSync(stage, { bigint: true });
        const files = verifyArtifacts(f.pkg, 'build', evidence.emitted,
          { emitted: Object.keys(receipt.files).map(relative => path.join(stage, relative)) }, stage);
        mutate(stage);
        const file = path.join(stage, binRelative), before = fs.lstatSync(file, { bigint: true });
        const expectedFiles = label === 'no-shebang' ? inventory(stage) : files;
        const finish = () => finalizeBuildBin(f.pkg, stage, owner, expectedFiles, sha256(manifestBytes));
        if (accepted) {
          finish();
          const after = fs.lstatSync(file, { bigint: true });
          assert.equal(Number(after.mode) & 0o7777, 0o755); assert.equal(after.ino, before.ino);
          if (label === 'already0755') assert.equal(after.ctimeNs, before.ctimeNs);
          assert.deepEqual(inventory(stage), files);
          for (const relative of Object.keys(files).filter(relative => relative !== binRelative)) {
            assert.equal(fs.statSync(path.join(stage, relative)).mode & 0o7777, fs.statSync(path.join(dist, relative)).mode & 0o7777);
          }
        } else {
          assert.throws(finish);
          assert.equal(fs.lstatSync(file, { bigint: true }).mode, before.mode, label);
        }
        assert.deepEqual(fs.readFileSync(sentinel), bytes);
        assert.equal(fs.statSync(sentinel).mode & 0o7777, 0o644);
        assert.deepEqual(fs.readFileSync(builtBin), bytes);
        assert.equal(fs.statSync(builtBin).mode & 0o7777, 0o755);
      } finally {
        for (const owned of [stage, saved]) {
          if (fs.existsSync(owned)) fs.rmSync(owned, { recursive: true });
          assert.equal(fs.existsSync(owned), false);
        }
      }
    }
    const stage = fs.mkdtempSync(path.join(f.pkg, '.checked-staging-'));
    try {
      fs.cpSync(dist, stage, { recursive: true });
      const owner = fs.lstatSync(stage, { bigint: true });
      const bin = path.join(stage, binRelative); fs.chmodSync(bin, 0o644);
      const invalidMetadata = [
        { ...manifest, private: false },
        ...['../outside.js', './dist/cli/../main.js', '/dist/cli/main.js', './dist/other.js'].map(value => ({ ...manifest, bin: { 'tenancy-internal': value } })),
        { ...manifest, bin: { ...manifest.bin, extra: './dist/index.js' } },
        { ...manifest, exports: { ...manifest.exports, './cli': { types: './dist/cli/index.d.ts', import: './dist/index.js' } } },
        { ...manifest, exports: Object.fromEntries(Object.entries(manifest.exports).filter(([key]) => key !== './context')) },
        { ...manifest, exports: { ...manifest.exports, './context': { types: './dist/context/index.d.ts', import: './dist/index.js' } } },
        { ...manifest, exports: { ...manifest.exports, './context': { types: './dist/index.d.ts', import: './dist/context/index.js' } } },
        { ...manifest, exports: { ...manifest.exports, './unknown': { types: './dist/index.d.ts', import: './dist/index.js' } } },
        { ...manifest, exports: { ...manifest.exports, './*': './dist/*.js' } },
        { ...manifest, exports: Object.fromEntries(Object.entries(manifest.exports).filter(([key]) => key !== './postgres-js')) },
        { ...manifest, exports: { ...manifest.exports, './postgres-js': { types: './dist/postgres-js/index.d.ts', import: './dist/index.js' } } },
        { ...manifest, exports: { ...manifest.exports, './postgres-js': { types: './dist/index.d.ts', import: './dist/postgres-js/index.js' } } },
        { ...manifest, exports: { ...manifest.exports, './postgres-js': { types: './dist/postgres-js/index.d.ts', import: './dist/postgres-js/index.js', require: './dist/postgres-js/index.js' } } },
      ];
      for (const value of invalidMetadata) {
        const changed = JSON.stringify(value); fs.writeFileSync(manifestPath, changed);
        assert.throws(() => finalizeBuildBin(f.pkg, stage, owner, receipt.files, sha256(changed)));
        assert.equal(fs.statSync(bin).mode & 0o7777, 0o644);
      }
      fs.writeFileSync(manifestPath, manifestBytes);
      assert.throws(() => finalizeBuildBin(f.pkg, stage, owner, receipt.files, sha256('different manifest')));
      assert.throws(() => finalizeBuildBin(f.pkg, dist, owner, receipt.files, sha256(manifestBytes)));
      const alias = path.join(f.pkg, 'bin-manifest-owned.json');
      for (const kind of ['symlink', 'hardlink']) {
        fs.renameSync(manifestPath, alias);
        try {
          if (kind === 'symlink') fs.symlinkSync(alias, manifestPath);
          else fs.linkSync(alias, manifestPath);
          assert.throws(() => finalizeBuildBin(f.pkg, stage, owner, receipt.files, sha256(manifestBytes)));
          assert.equal(fs.statSync(bin).mode & 0o7777, 0o644);
          assert.deepEqual(fs.readFileSync(alias), manifestBytes);
        } finally { fs.unlinkSync(manifestPath); fs.renameSync(alias, manifestPath); }
      }
      for (const files of [Object.fromEntries(Object.entries(receipt.files).filter(([relative]) => relative !== binRelative)),
        { ...receipt.files, '../outside.js': sha256(bytes) }]) {
        assert.throws(() => finalizeBuildBin(f.pkg, stage, owner, files, sha256(manifestBytes)));
        assert.equal(fs.statSync(bin).mode & 0o7777, 0o644);
      }
    } finally { fs.writeFileSync(manifestPath, manifestBytes); fs.rmSync(stage, { recursive: true }); assert.equal(fs.existsSync(stage), false); }
    // Exercise the unchanged real rollback path after an admitted emission but
    // unauthorized metadata, rather than blessing a helper-only rejection.
    fs.writeFileSync(manifestPath, JSON.stringify({ ...manifest, bin: { 'tenancy-internal': './dist/index.js' } }));
    assert.notEqual(f.run('compile-checked.mjs', ['build']).status, 0);
    assert.equal(fs.existsSync(dist), false);
    assert.equal(fs.existsSync(path.join(f.pkg, '.checked-build-receipt.json')), false);
    assert.equal(fs.existsSync(path.join(f.pkg, '.checked-lease')), false);
    assert.deepEqual(fs.readdirSync(f.pkg).filter(name => name.startsWith('.checked-staging-')), []);
  } finally { f.dispose(); }
});

test('pack authority: real file0755 is observed;0644/unsafe modes, links and paths cannot invent execute permission', () => {
  const f = fixture();
  try {
    const root = path.join(f.pkg, 'authority-output'); fs.mkdirSync(path.join(root, 'cli'), { recursive: true });
    const bin = path.join(root, 'cli/main.js'), bytes = Buffer.from('#!/usr/bin/env node\nexport {};\n');
    fs.writeFileSync(bin, bytes, { mode: 0o755 });
    for (const mode of [0o755, 0o644, 0o700, 0o777, 0o4755, 0o2755, 0o1755]) {
      fs.chmodSync(bin, mode);
      if (mode === 0o755) {
        const read = captureBuildArtifact(root, 'cli/main.js', sha256(bytes));
        assert.equal(read.observation.mode, mode); assert.equal(read.packMode, mode); assert.deepEqual(read.bytes, bytes);
      } else assert.throws(() => captureBuildArtifact(root, 'cli/main.js', sha256(bytes)));
      assert.equal(fs.statSync(bin).mode & 0o7777, mode); assert.deepEqual(fs.readFileSync(bin), bytes);
    }
    fs.chmodSync(bin, 0o755);
    assert.throws(() => captureBuildArtifact(root, 'cli/main.js', sha256('different')));
    for (const relative of ['../cli/main.js', '/cli/main.js', 'cli/../cli/main.js', 'cli\\main.js', './cli/main.js']) {
      assert.throws(() => captureBuildArtifact(root, relative, sha256(bytes)));
    }
    const linked = path.join(root, 'alias.js'); fs.linkSync(bin, linked);
    assert.throws(() => captureBuildArtifact(root, 'cli/main.js', sha256(bytes))); fs.unlinkSync(linked);
    fs.renameSync(bin, linked); fs.symlinkSync('../alias.js', bin);
    assert.throws(() => captureBuildArtifact(root, 'cli/main.js', sha256(bytes)));
    fs.unlinkSync(bin); fs.renameSync(linked, bin);
    for (const [mode, expected] of [[0o644, 0o644], [0o700, 0o755]]) {
      const ordinary = path.join(root, 'index.js'); fs.writeFileSync(ordinary, bytes); fs.chmodSync(ordinary, mode);
      assert.equal(captureBuildArtifact(root, 'index.js', sha256(bytes)).packMode, expected);
      assert.equal(fs.statSync(ordinary).mode & 0o7777, mode);
    }
  } finally { f.dispose(); }
});
test('caller umask regression: BUILD under umask 002 emits0644/0755 and labels expected negative output', () => {
  const f = fixture();
  const previous = process.umask(0o002); // Simulates IDE/pnpm shells; the child inherits it via spawnSync.
  let built;
  try { built = f.run('compile-checked.mjs', ['build']); } finally { process.umask(previous); }
  try {
    assert.equal(built.status, 0, built.stdout + built.stderr);
    const dist = path.join(f.pkg, 'dist'), binRelative = 'cli/main.js';
    const receipt = JSON.parse(fs.readFileSync(path.join(f.pkg, '.checked-build-receipt.json')));
    for (const relative of Object.keys(receipt.files)) {
      assert.equal(fs.statSync(path.join(dist, relative)).mode & 0o7777, relative === binRelative ? 0o755 : 0o644, relative);
    }
    for (const mode of ['removed', 'repaired']) {
      assert.match(built.stdout, new RegExp(`^NEGATIVE PROBE \\(${mode}\\): expected diagnostics follow, not a failure`, 'm'));
      assert.match(built.stdout, new RegExp(`^NEGATIVE PROBE \\(${mode}\\): end`, 'm'));
    }
  } finally { f.dispose(); }
});
