import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { inspect, recipe, recipeSha256 } from '../compat/drizzle-rc5-exact-optional-types.mjs';
import { inspect as inspect022, recipe as recipe022, recipeSha256 as recipeSha256022 } from '../compat/drizzle-rc5-postgres-js-types.mjs';
import { inspect as inspectTemporal, recipe as recipeTemporal, recipeSha256 as recipeSha256Temporal } from '../compat/temporal-1.25.0-exact-optional-types.mjs';

export const packageRoot = fileURLToPath(new URL('../', import.meta.url)).replace(/\/$/, '');
export const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');
export const json = file => JSON.parse(fs.readFileSync(file, 'utf8'));
export const digest = value => sha256(JSON.stringify(value));
export const declaredHashes = Object.freeze({
  'singlestore/driver.d.ts': 'dea36fda5419b27976bb16f3517ee287d7bbc2d6cf0506c702651507b9bd62b0',
  'singlestore/session.d.ts': 'c1a3ddb0ae534c79bc237da49938977217676beb27e66580d57045f184ea1699',
  'cockroach-core/policies.d.ts': '6ba1f687798b873da1275f44f7a1ee6f040a0cab3a68b1984eb3cffec56ab004',
  'cockroach-core/roles.d.ts': '59d610e7c49bb527008cba3a4f00d654949557f349c3904e240e6c1707b657cf',
  'pg-core/policies.d.ts': 'adbdec0762f170c76bd0e9576f71efae58a32082906a318e98e55e03959868e1',
  'pg-core/roles.d.ts': 'be087003112f00fe86879f7692c3d6b3aa84b9ed4436c981d4b8413f8d382967',
}); // Byte hashes reconfirmed against 006-rc5-fixtures.json graphInputs.
const policyMessage = prefix => `Class '${prefix}Policy' incorrectly implements interface '${prefix}PolicyConfig'.\n  Types of property 'as' are incompatible.\n    Type '"permissive" | "restrictive" | undefined' is not assignable to type '"permissive" | "restrictive"'.\n      Type 'undefined' is not assignable to type '"permissive" | "restrictive"'.`;
const roleMessage = prefix => `Class '${prefix}Role' incorrectly implements interface '${prefix}RoleConfig'.\n  Types of property 'createDb' are incompatible.\n    Type 'boolean | undefined' is not assignable to type 'boolean'.\n      Type 'undefined' is not assignable to type 'boolean'.`;
export const allowedDiagnostics = Object.freeze([
  ['cockroach-core/policies.d.ts', 14, 15, 'TS2420', policyMessage('Cockroach')],
  ['cockroach-core/roles.d.ts', 7, 15, 'TS2420', roleMessage('Cockroach')],
  ['pg-core/policies.d.ts', 14, 15, 'TS2420', policyMessage('Pg')],
  ['pg-core/roles.d.ts', 8, 15, 'TS2420', roleMessage('Pg')],
]);

export function requireThat(condition, message) { if (!condition) throw new Error(message); }
export function plainParents(directory) {
  let current = path.resolve(directory);
  for (;;) {
    const stat = fs.lstatSync(current);
    requireThat(stat.isDirectory() && !stat.isSymbolicLink(), `Unsafe parent: ${current}`);
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
}
export function walk(directory) {
  const files = [];
  for (const item of fs.readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const file = path.join(directory, item.name);
    requireThat(!item.isSymbolicLink(), `Symlink in input/output: ${file}`);
    if (item.isDirectory()) files.push(...walk(file));
    else { requireThat(item.isFile(), `Not a regular file: ${file}`); files.push(file); }
  }
  return files;
}
export function execute(argv, cwd, timeout = 120_000) {
  const start = new Date().toISOString();
  const result = spawnSync(argv[0], argv.slice(1), {
    cwd, encoding: 'utf8', timeout, maxBuffer: 64 * 1024 * 1024,
    detached: process.platform !== 'win32',
    env: { PATH: `${path.dirname(process.execPath)}:/usr/bin:/bin`, LANG: 'en_US.UTF-8', TZ: 'UTC' },
  });
  if (result.pid && process.platform !== 'win32') {
    try { process.kill(-result.pid, 'SIGKILL'); } catch (error) { if (error.code !== 'ESRCH') throw error; }
  }
  return { argv, cwd, start, end: new Date().toISOString(), exit: result.status,
    signal: result.signal, error: result.error?.message ?? null,
    stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
}
export function installation(pkg = packageRoot) {
  requireThat(Number(process.versions.node.split('.')[0]) >= 26, 'Required Node >=26');
  const root = path.resolve(pkg, '../..');
  const req = createRequire(path.join(pkg, 'package.json'));
  const manifest = json(path.join(pkg, 'package.json'));
  const lock = json(path.join(root, 'package-lock.json'));
  const mysql = json(path.join(root, 'node_modules/mysql2/package.json'));
  requireThat(mysql.version === '3.24.6' && manifest.devDependencies?.mysql2 === '3.24.6'
    && lock.packages['node_modules/mysql2']?.version === '3.24.6', 'Wrong mysql2 development identity (ADR0010)');
  const drizzleRoot = fs.realpathSync(path.dirname(req.resolve('drizzle-orm')));
  const orm = json(path.join(drizzleRoot, 'package.json'));
  const entry = lock.packages['node_modules/drizzle-orm'];
  requireThat(orm.version === '1.0.0-rc.5' && entry?.version === orm.version, 'Wrong Drizzle version');
  requireThat(manifest.peerDependencies?.['drizzle-orm'] === orm.version
    && manifest.devDependencies?.['drizzle-orm'] === orm.version, 'Drizzle pins are not exact');
  requireThat(Object.keys(lock.packages).filter(p => /(^|\/)node_modules\/drizzle-orm$/.test(p)).length === 1, 'Ambiguous Drizzle lock identity');
  requireThat(fs.realpathSync(path.join(root, 'node_modules/drizzle-orm')) === drizzleRoot, 'Alternative Drizzle resolution');
  requireThat(entry.integrity === 'sha512-7BMYTsAZbQ9DcQCtLG4G202Hq6nc/e8o1EBKN6nBweRI8EGPFe/VdyvWQCsU9fuZSiRjNpELolUSi//JFBq+lw=='
    && entry.resolved === 'https://registry.npmjs.org/drizzle-orm/-/drizzle-orm-1.0.0-rc.5.tgz', 'Wrong Drizzle integrity/URL');
  const patch = inspect(root);
  requireThat(patch.stateAfter === 'PATCHED', 'Drizzle PATCHED identity required; explicitly apply ADR0013 helper after npm ci');
  const postgresJsPatch = inspect022(root);
  requireThat(postgresJsPatch.driverPresence === 'ABSENT' || postgresJsPatch.driverPresence === 'EXACT', 'Unknown postgres presence');
  requireThat(postgresJsPatch.driverPresence !== 'EXACT' || postgresJsPatch.stateAfter === 'PATCHED',
    'postgres4.1.0 requires explicit ADR0014 PATCHED identity');
  const postgresJsRequirement = postgresJsPatch.driverPresence === 'EXACT' ? 'REQUIRED' : 'NOT_REQUIRED';
  const temporalPatch = inspectTemporal(root);
  requireThat(temporalPatch.stateAfter === 'PATCHED', 'Temporal PATCHED identity required; explicitly apply temporal helper after npm ci');
  for (const [file, expected] of Object.entries(declaredHashes).filter(([file]) => file.startsWith('singlestore/'))) {
    requireThat(sha256(fs.readFileSync(path.join(drizzleRoot, file))) === expected, `Changed upstream declaration: ${file}`);
  }
  const tsRoot = path.dirname(req.resolve('typescript/package.json'));
  const platformRoot = path.dirname(req.resolve(`@typescript/typescript-${process.platform}-${process.arch}/package.json`));
  requireThat(json(path.join(tsRoot, 'package.json')).version === '7.0.2'
    && json(path.join(platformRoot, 'package.json')).version === '7.0.2', 'Wrong TypeScript version');
  const cli = path.join(tsRoot, 'bin/tsc');
  const native = path.join(platformRoot, 'lib', process.platform === 'win32' ? 'tsc.exe' : 'tsc');
  const version = execute([process.execPath, cli, '--version'], pkg);
  requireThat(version.exit === 0 && version.error === null && version.signal === null
    && version.stderr === '' && version.stdout === 'Version 7.0.2\n', 'Compiler identity process failed');
  return { root, pkg, drizzleRoot, version: orm.version, integrity: entry.integrity, cli, native, patch, postgresJsPatch, postgresJsRequirement, temporalPatch,
    compilerVersion: version, nativeSha256: sha256(fs.readFileSync(native)) };
}
export function snapshot(pkg, identity) {
  const files = new Set();
  for (const name of ['src', 'tests', 'scripts']) for (const file of walk(path.join(pkg, name))) files.add(fs.realpathSync(file));
  files.add(path.join(pkg, 'compat/drizzle-rc5-exact-optional-types.mjs'));
  files.add(path.join(pkg, 'compat/drizzle-rc5-postgres-js-types.mjs'));
  files.add(path.join(pkg, 'compat/temporal-1.25.0-exact-optional-types.mjs'));
  for (const name of fs.readdirSync(pkg).filter(n => /^tsconfig(?:\.[\w-]+)?\.json$/.test(n)).concat('package.json')) files.add(path.join(pkg, name));
  for (const name of ['package.json', 'package-lock.json', 'tsconfig.base.json', '.npmrc', '.nvmrc']) {
    const file = path.join(identity.root, name); if (fs.existsSync(file)) files.add(file);
  }
  const lock = json(path.join(identity.root, 'package-lock.json'));
  for (const [name, metadata] of Object.entries(lock.packages)) {
    if (!name.startsWith('node_modules/') || metadata.link) continue;
    const directory = path.join(identity.root, name);
    if (!fs.existsSync(directory)) continue; // Other-platform optional package, not resolved.
    for (const file of walk(fs.realpathSync(directory))) files.add(file);
  }
  files.add(identity.native);
  return Object.fromEntries([...files].sort().map(file => [file, sha256(fs.readFileSync(file))]));
}

/** CLI parser: retain exact indentation/messages; CRLF is the only transport rewrite. */
export function parseCompiler(record) {
  requireThat(record.error === null && record.signal === null && Number.isInteger(record.exit), 'Compiler process failed/truncated');
  requireThat(record.stderr === '', 'Unrecognized compiler stderr');
  requireThat(!record.stdout.includes('\u001b'), 'ANSI compiler output is not accepted');
  requireThat(record.stdout === '' || record.stdout.endsWith('\n'), 'Truncated compiler output: missing final newline');
  const diagnostics = [], graph = [], emitted = [];
  let previous;
  for (const line of record.stdout.replaceAll('\r\n', '\n').split('\n')) {
    if (line === '') { previous = undefined; continue; }
    const match = line.match(/^(.+)\((\d+),(\d+)\): error (TS\d+): (.*)$/);
    if (match) {
      previous = { file: path.resolve(record.cwd, match[1].replaceAll('\\', '/')), line: Number(match[2]), column: Number(match[3]), code: match[4], message: match[5] };
      diagnostics.push(previous); continue;
    }
    if (/^error TS\d+: /.test(line)) { previous = { file: null, line: 0, column: 0, code: line.match(/^error (TS\d+)/)[1], message: line }; diagnostics.push(previous); continue; }
    if (/^ {2,}\S/.test(line) && previous) { previous.message += `\n${line}`; continue; }
    previous = undefined;
    if (line.startsWith('TSFILE: ')) { emitted.push(path.resolve(record.cwd, line.slice(8))); continue; }
    const file = path.resolve(record.cwd, line.replaceAll('\\', '/'));
    requireThat(/\.[cm]?[jt]sx?$/.test(file) && fs.existsSync(file) && fs.statSync(file).isFile(), `Unparseable/truncated compiler line: ${line}`);
    graph.push(fs.realpathSync(file));
  }
  return { diagnostics, graph, emitted };
}
export const diagnosticKey = d => JSON.stringify([d.file, d.line, d.column, d.code, d.message]);
export function classify(record, identity, phase = 'checker') {
  const parsed = parseCompiler(record);
  requireThat(identity.version === '1.0.0-rc.5', 'Wrong classifier version');
  const allowed = allowedDiagnostics.map(([file, line, column, code, message]) => ({ file: path.join(identity.drizzleRoot, file), line, column, code, message }));
  const accepted = [], unexpected = [];
  for (const d of parsed.diagnostics) {
    // Lexical AND physical equality: no suffix matching or aliases to another file.
    const match = allowed.some(a => diagnosticKey(a) === diagnosticKey(d));
    if (match && fs.realpathSync(d.file) === d.file) accepted.push(d); else unexpected.push(d);
  }
  const exact = digest(accepted.map(diagnosticKey).sort()) === digest(allowed.map(diagnosticKey).sort());
  const expectedExit = phase === 'emitter' ? 2 : 1; // Characterized with local TS7; not any nonzero.
  let admission = 'BLOCKED';
  if (!parsed.diagnostics.length && record.exit === 0) admission = 'CLEAN';
  else if (exact && !unexpected.length && record.exit === expectedExit) admission = 'WAIVER_APPLIED';
  return { ...parsed, accepted, unexpected, admission, nativeExit: record.exit };
}
export function compiler(pkg, identity, config, emissionDirectory) {
  const common = ['-p', config, '--pretty', 'false', '--locale', 'en'];
  const controls = emissionDirectory === undefined ? ['--noEmit']
    : ['--noEmit', 'false', '--noEmitOnError', 'true', '--outDir', emissionDirectory, '--listEmittedFiles'];
  const configRecord = execute([process.execPath, identity.cli, ...common, ...controls, '--showConfig'], pkg);
  try {
  requireThat(configRecord.exit === 0 && !configRecord.error && !configRecord.signal && configRecord.stderr === '', 'showConfig failed');
  const effective = JSON.parse(configRecord.stdout);
  const opts = effective.compilerOptions;
  requireThat(opts.strict === true && opts.skipLibCheck === false && opts.exactOptionalPropertyTypes === true
    && opts.noEmitOnError === true && opts.noCheck !== true
    && !opts.incremental && !opts.composite && !opts.outFile && !opts.emitDeclarationOnly
    && opts.module.toLowerCase() === 'nodenext' && opts.moduleResolution.toLowerCase() === 'nodenext', 'Relaxed/unsupported compiler config');
  requireThat(Array.isArray(effective.files) && effective.files.length > 0, 'Empty compiler project');
  if (config === 'tsconfig.json') {
    const expected = ['src', 'tests'].flatMap(n => walk(path.join(pkg, n))).filter(f => f.endsWith('.ts')).map(f => path.resolve(f)).sort();
    requireThat(digest(expected) === digest(effective.files.map(f => path.resolve(pkg, f)).sort()), 'Full checker excludes source/tests');
  }
  const record = execute([process.execPath, identity.cli, ...common, ...controls, '--listFiles'], pkg);
  return { config, configRecord, effective, record };
  } catch (error) { error.compilerEvidence = { config, configRecord }; throw error; }
}
export function assertGraph(result, inputs, identity) {
  requireThat(result.graph.length > 0 && new Set(result.graph).size === result.graph.length, 'Missing/ambiguous compiler graph');
  for (const file of result.graph) requireThat(Object.hasOwn(inputs, file), `Untracked compiler graph entry: ${file}`);
  if (result.admission === 'WAIVER_APPLIED') {
    for (const file of Object.keys(declaredHashes)) requireThat(result.graph.includes(path.join(identity.drizzleRoot, file)), `Waiver declaration missing from graph: ${file}`);
  }
  if (result.admission === 'CLEAN' && identity.patch) {
    requireThat(identity.patch.stateAfter === 'PATCHED' && identity.patch.recipeSha256 === recipeSha256, 'Invalid corrected installation');
    for (const entry of recipe.files) requireThat(inputs[path.join(identity.drizzleRoot, entry.path)] === entry.afterSha256, 'Missing corrected declaration snapshot');
    for (const entry of recipe.runtimeWitnesses) requireThat(inputs[path.join(identity.drizzleRoot, entry.path)] === entry.sha256, 'Changed runtime witness snapshot');
    requireThat(inputs[path.join(identity.pkg, 'compat/drizzle-rc5-exact-optional-types.mjs')] === identity.patch.helperSha256, 'Unbound helper snapshot');
    const patch022 = identity.postgresJsPatch;
    requireThat(patch022?.recipeSha256 === recipeSha256022 && patch022.cleanupComplete === true && patch022.action === 'inspect', 'Missing022 physical receipt');
    requireThat(patch022.stateBefore === patch022.stateAfter && ['PRISTINE', 'PATCHED'].includes(patch022.stateAfter), 'Invalid022 physical state');
    requireThat(patch022.driverPresence === 'EXACT' ? identity.postgresJsRequirement === 'REQUIRED' && patch022.stateAfter === 'PATCHED'
      : patch022.driverPresence === 'ABSENT' && identity.postgresJsRequirement === 'NOT_REQUIRED', 'Invalid022 requirement');
    requireThat(inputs[path.join(identity.pkg, 'compat/drizzle-rc5-postgres-js-types.mjs')] === patch022.helperSha256, 'Unbound022 helper snapshot');
    requireThat(patch022.files.length === recipe022.files.length, 'Missing022 receipt targets');
    for (const entry of recipe022.files) {
      const expected = patch022.stateAfter === 'PATCHED' ? entry.afterSha256 : entry.beforeSha256;
      const bytes = patch022.stateAfter === 'PATCHED' ? entry.afterBytes : entry.beforeBytes;
      const actual = patch022.files.find(file => file.path === entry.path);
      requireThat(inputs[path.join(identity.drizzleRoot, entry.path)] === expected && actual?.afterSha256 === expected
        && actual.beforeSha256 === expected && actual.afterBytes === bytes && actual.beforeBytes === bytes, 'Unbound022 target receipt/snapshot');
    }
    requireThat(digest(patch022.runtimeWitnesses) === digest(recipe022.runtimeWitnesses), 'Changed022 witness receipt');
    for (const entry of recipe022.runtimeWitnesses) requireThat(inputs[path.join(identity.drizzleRoot, entry.path)] === entry.sha256, 'Changed022 runtime witness snapshot');
    const temporalPatch = identity.temporalPatch;
    requireThat(temporalPatch?.recipeSha256 === recipeSha256Temporal && temporalPatch.cleanupComplete === true && temporalPatch.action === 'inspect', 'Missing Temporal physical receipt');
    requireThat(temporalPatch.stateBefore === temporalPatch.stateAfter && temporalPatch.stateAfter === 'PATCHED', 'Invalid Temporal physical state');
    requireThat(inputs[path.join(identity.pkg, 'compat/temporal-1.25.0-exact-optional-types.mjs')] === temporalPatch.helperSha256, 'Unbound Temporal helper snapshot');
    requireThat(temporalPatch.files.length === recipeTemporal.files.length, 'Missing Temporal receipt targets');
    for (const entry of recipeTemporal.files) {
      const root = path.join(identity.root, 'node_modules', entry.package);
      const actual = temporalPatch.files.find(file => file.package === entry.package && file.path === entry.path);
      requireThat(inputs[path.join(root, entry.path)] === entry.afterSha256 && actual?.afterSha256 === entry.afterSha256
        && actual.beforeBytes === entry.afterBytes && actual.afterBytes === entry.afterBytes, 'Unbound Temporal target receipt/snapshot');
    }
    requireThat(digest(temporalPatch.runtimeWitnesses) === digest(recipeTemporal.runtimeWitnesses), 'Changed Temporal witness receipt');
    for (const entry of recipeTemporal.runtimeWitnesses) requireThat(inputs[path.join(identity.root, 'node_modules', entry.package, entry.path)] === entry.sha256, 'Changed Temporal runtime witness snapshot');
  }
}
export function printRecord(result) {
  process.stdout.write(result.record.stdout); process.stderr.write(result.record.stderr);
}
export function nativeCheck(pkg = packageRoot) {
  const identity = installation(pkg);
  const inputs = snapshot(pkg, identity);
  const checked = compiler(pkg, identity, 'tsconfig.json');
  printRecord(checked);
  fs.writeFileSync(path.join(pkg, '.checked-typecheck.json'), JSON.stringify({ identity, inputs, checked, admission: 'PENDING' }, null, 2));
  const classification = classify(checked.record, identity);
  assertGraph(classification, inputs, identity);
  requireThat(classification.admission === 'CLEAN', 'Current checker requires CLEAN/native0 (no waiver fallback)');
  requireThat(digest(inputs) === digest(snapshot(pkg, identity)), 'Inputs changed during checker');
  return { identity, inputs, checked, classification };
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    requireThat(process.argv.slice(2).every(a => a === '--native') && process.argv.length <= 3, 'Expected optional --native');
    const result = nativeCheck();
    fs.writeFileSync(path.join(packageRoot, '.checked-typecheck.json'), JSON.stringify(result, null, 2));
    console.log(`TYPECHECK: ${result.checked.record.exit === 0 ? 'CLEAN' : 'FAIL'}; nativeExit=${result.checked.record.exit}; accepted=${result.classification.accepted.length}; unexpected=${result.classification.unexpected.length}; admission=${result.classification.admission}`);
    console.log('G3: CLEAN/native0 with explicit ADR0013 patch; G4/runtime and G5 require independent validation; not general compatibility');
    process.exitCode = process.argv.includes('--native') ? (result.checked.record.exit || (result.classification.admission === 'BLOCKED' ? 1 : 0)) : result.classification.admission === 'BLOCKED' ? 1 : 0;
  } catch (error) {
    if (error.compilerEvidence) fs.writeFileSync(path.join(packageRoot, '.checked-typecheck.json'), JSON.stringify({ admission: 'BLOCKED', compilerEvidence: error.compilerEvidence }, null, 2));
    console.error(error); process.exitCode = 1;
  }
}
