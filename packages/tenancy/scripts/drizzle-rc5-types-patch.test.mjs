import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { test, mock } from 'node:test';
import { apply, inspect, parseArguments, recipe, recipeSha256 } from '../compat/drizzle-rc5-exact-optional-types.mjs';
import { packageRoot, sha256, classify, allowedDiagnostics } from './type-diagnostics.mjs';
import { superviseRuntime } from './run-tests.mjs';
import { ensurePrivateTemporaryRoot } from '../tests/support/host-profile.ts';

const temporary = ensurePrivateTemporaryRoot();
const workspace = path.resolve(packageRoot, '../..');
const helperPath = fileURLToPath(new URL('../compat/drizzle-rc5-exact-optional-types.mjs', import.meta.url));
const resolved = 'https://registry.npmjs.org/drizzle-orm/-/drizzle-orm-1.0.0-rc.5.tgz';
const integrity = 'sha512-7BMYTsAZbQ9DcQCtLG4G202Hq6nc/e8o1EBKN6nBweRI8EGPFe/VdyvWQCsU9fuZSiRjNpELolUSi//JFBq+lw==';

// Independently authored complete declaration fixtures. Neither expected bytes
// nor expected hashes are obtained from the helper's transform/receipt/recipe.
export function declarationFixture(dialect, kind, suffix, patched) {
  const prefix = dialect === 'pg' ? 'Pg' : 'Cockroach', fn = dialect === 'pg' ? 'pg' : 'cockroach';
  const js = suffix === 'ts' ? 'js' : 'cjs', u = patched ? ' | undefined' : '';
  if (kind === 'policies') return `import { ${prefix}Role } from "./roles.${js}";
import { ${prefix}Table } from "./table.${js}";
import { entityKind } from "../entity.${js}";
import { SQL } from "../sql/sql.${js}";
//#region src/${dialect}-core/policies.d.ts
type ${prefix}PolicyToOption = 'public' | ${dialect === 'pg' ? "'current_role' | " : ''}'current_user' | 'session_user' | (string & {}) | ${prefix}PolicyToOption[] | ${prefix}Role;
interface ${prefix}PolicyConfig {
  as?: 'permissive' | 'restrictive'${u};
  for?: 'all' | 'select' | 'insert' | 'update' | 'delete'${u};
  to?: ${prefix}PolicyToOption${u};
  using?: SQL${u};
  withCheck?: SQL${u};
}
declare class ${prefix}Policy implements ${prefix}PolicyConfig {
  readonly name: string;
  static readonly [entityKind]: string;
  static [Symbol.hasInstance](value: unknown): boolean;
  readonly as: ${prefix}PolicyConfig['as'];
  readonly for: ${prefix}PolicyConfig['for'];
  readonly to: ${prefix}PolicyConfig['to'];
  readonly using: ${prefix}PolicyConfig['using'];
  readonly withCheck: ${prefix}PolicyConfig['withCheck'];
  constructor(name: string, config?: ${prefix}PolicyConfig);
  link(table: ${prefix}Table): this;
}
declare function ${fn}Policy(name: string, config?: ${prefix}PolicyConfig): ${prefix}Policy;
//#endregion
export { ${prefix}Policy, ${prefix}PolicyConfig, ${prefix}PolicyToOption, ${fn}Policy };
//# sourceMappingURL=policies.d.${suffix}.map`;
  return `import { entityKind } from "../entity.${js}";
//#region src/${dialect}-core/roles.d.ts
interface ${prefix}RoleConfig {
  createDb?: boolean${u};
  createRole?: boolean${u};
${dialect === 'pg' ? `  inherit?: boolean${u};\n` : ''}}
declare class ${prefix}Role implements ${prefix}RoleConfig {
  readonly name: string;
  static readonly [entityKind]: string;
  static [Symbol.hasInstance](value: unknown): boolean;
  readonly createDb: ${prefix}RoleConfig['createDb'];
  readonly createRole: ${prefix}RoleConfig['createRole'];
${dialect === 'pg' ? "  readonly inherit: PgRoleConfig['inherit'];\n" : ''}  constructor(name: string, config?: ${prefix}RoleConfig);
  existing(): this;
}
declare function ${fn}Role(name: string, config?: ${prefix}RoleConfig): ${prefix}Role;
//#endregion
export { ${prefix}Role, ${prefix}RoleConfig, ${fn}Role };
//# sourceMappingURL=roles.d.${suffix}.map`;
}
export const fixtureDeclarations = Object.fromEntries(['pg', 'cockroach'].flatMap(dialect => ['policies', 'roles'].flatMap(kind => ['ts', 'cts'].map(suffix =>
  [`${dialect}-core/${kind}.d.${suffix}`, { before: declarationFixture(dialect, kind, suffix, false), after: declarationFixture(dialect, kind, suffix, true) }]))));
function tree(root) {
  const result = {};
  const visit = directory => {
    for (const name of fs.readdirSync(directory).sort()) {
      const file = path.join(directory, name), stat = fs.lstatSync(file);
      if (stat.isDirectory()) visit(file);
      else result[path.relative(root, file)] = stat.isSymbolicLink() ? 'link:' + fs.readlinkSync(file) : sha256(fs.readFileSync(file));
    }
  };
  visit(root); return result;
}
export function patchFixture() {
  const root = fs.mkdtempSync(path.join(temporary, '020-types-'));
  const owner = fs.lstatSync(root, { bigint: true }), drizzle = path.join(root, 'node_modules/drizzle-orm');
  fs.mkdirSync(drizzle, { recursive: true });
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ name: 'owned-types-fixture', type: 'module', private: true }));
  fs.writeFileSync(path.join(root, 'package-lock.json'), JSON.stringify({ lockfileVersion: 3, packages: {
    'node_modules/drizzle-orm': { version: '1.0.0-rc.5', resolved, integrity },
  } }));
  fs.copyFileSync(path.join(workspace, 'node_modules/drizzle-orm/package.json'), path.join(drizzle, 'package.json'));
  for (const [name, bytes] of Object.entries(fixtureDeclarations)) {
    fs.mkdirSync(path.dirname(path.join(drizzle, name)), { recursive: true });
    fs.writeFileSync(path.join(drizzle, name), bytes.before, { mode: 0o644 });
    for (const runtime of ['js', 'cjs']) {
      const witness = name.replace(/d\.(?:c?ts)$/, runtime);
      if (!fs.existsSync(path.join(drizzle, witness))) fs.copyFileSync(path.join(workspace, 'node_modules/drizzle-orm', witness), path.join(drizzle, witness));
    }
  }
  fs.writeFileSync(path.join(drizzle, 'unrelated.d.ts'), '// sentinel\n');
  fs.writeFileSync(path.join(drizzle, 'unchanged.js.map'), '{"unchanged":true}\n');
  return { root, drizzle, dispose() {
    const current = fs.lstatSync(root, { bigint: true });
    assert.equal(current.dev, owner.dev); assert.equal(current.ino, owner.ino); assert.equal(current.isSymbolicLink(), false);
    fs.rmSync(root, { recursive: true }); assert.equal(fs.existsSync(root), false);
  } };
}
test('020: exact eight preimages/postimages,30 edits; readonly check and inode-stable idempotence', () => {
  const f = patchFixture();
  try {
    const before = tree(f.drizzle), controls = tree(f.root);
    assert.equal(inspect(f.root).stateAfter, 'PRISTINE'); assert.deepEqual(tree(f.root), controls);
    const receipt = apply(f.root); assert.equal(receipt.action, 'applied'); assert.equal(receipt.cleanupComplete, true);
    assert.equal(receipt.recipeSha256, '4e79ce32ccb5de4afe2de028276fb0b07a060848c98c3810fc35422be5a05649');
    assert.equal(receipt.helperSha256, sha256(fs.readFileSync(helperPath)));
    let edits = 0;
    for (const [name, bytes] of Object.entries(fixtureDeclarations)) {
      assert.equal(fs.readFileSync(path.join(f.drizzle, name), 'utf8'), bytes.after);
      edits += (bytes.after.match(/ \| undefined;/g) ?? []).length;
      assert.equal(recipe.files.find(file => file.path === name).beforeSha256, sha256(bytes.before));
      assert.equal(recipe.files.find(file => file.path === name).afterSha256, sha256(bytes.after));
    }
    assert.equal(edits, 30);
    const after = tree(f.drizzle), allowed = Object.keys(fixtureDeclarations);
    assert.deepEqual(Object.keys(after).filter(name => after[name] !== before[name]).sort(), allowed.sort());
    const stats = allowed.map(name => fs.lstatSync(path.join(f.drizzle, name), { bigint: true }));
    assert.equal(apply(f.root).action, 'already-patched');
    assert.deepEqual(tree(f.drizzle), after);
    allowed.forEach((name, i) => assert.deepEqual(fs.lstatSync(path.join(f.drizzle, name), { bigint: true }), stats[i]));
  } finally { f.dispose(); }
});
test('020: closed recipe and CLI do not accept overrides/defaults/duplicate modes', async () => {
  assert.equal(recipeSha256, '4e79ce32ccb5de4afe2de028276fb0b07a060848c98c3810fc35422be5a05649');
  assert.equal(Object.isFrozen(recipe.files[0].fields[0]), true);
  for (const argv of [[], ['--check'], ['--apply', '--project-root', '.'], ['--check', '--apply', '--project-root', '/x'],
    ['--check', '--project-root', '/x', '--check'], ['--unknown', '--project-root', '/x'], ['--check', '--root', '/x'],
    ['--check', '--project-root', '/x/../x'], ['--check', '--project-root', '/x', '--recipe', '{}']]) assert.throws(() => parseArguments(argv));
  assert.deepEqual(parseArguments(['--check', '--project-root', '/x']), { mode: '--check', projectRoot: '/x' });
  assert.deepEqual(parseArguments(['--project-root', '/x', '--apply']), { mode: '--apply', projectRoot: '/x' });
  const f = patchFixture();
  try {
    const source = fs.readFileSync(helperPath, 'utf8');
    for (const [i, changed] of [source.replace('"format": 1,', '"format": 1, "unknown": true,'),
      source.replace('"pg-core/policies.d.ts"', '"../policies.d.ts"'), source.replace('"as", "  as?', '"unknown", "  as?')].entries()) {
      const copied = path.join(f.root, `mutant-${i}.mjs`); fs.writeFileSync(copied, changed);
      const module = await import(pathToFileURL(copied).href);
      assert.throws(() => module.inspect(f.root), /Unknown patch recipe/);
    }
  } finally { f.dispose(); }
});
test('020: pin/drift/partial/JSON/physical ambiguity and witness mutations fail before writing', () => {
  const mutations = [
    f => fs.appendFileSync(path.join(f.drizzle, 'pg-core/roles.d.ts'), ' '),
    f => fs.writeFileSync(path.join(f.drizzle, 'pg-core/roles.d.ts'), fixtureDeclarations['pg-core/roles.d.ts'].after),
    f => fs.unlinkSync(path.join(f.drizzle, 'pg-core/roles.d.cts')),
    f => fs.appendFileSync(path.join(f.drizzle, 'pg-core/roles.js'), '// changed'),
    f => fs.writeFileSync(path.join(f.root, 'package-lock.json'), '{'),
    f => fs.writeFileSync(path.join(f.root, 'package.json'), Buffer.alloc(1048577)),
    f => fs.writeFileSync(path.join(f.drizzle, 'pg-core/roles.d.ts'), Buffer.alloc(1048577)),
    ...['version', 'resolved', 'integrity', 'link'].map(key => f => {
      const file = path.join(f.root, 'package-lock.json'), lock = JSON.parse(fs.readFileSync(file));
      lock.packages['node_modules/drizzle-orm'][key] = key === 'link' ? true : 'wrong'; fs.writeFileSync(file, JSON.stringify(lock));
    }),
    ...['name', 'version'].map(key => f => {
      const file = path.join(f.drizzle, 'package.json'), metadata = JSON.parse(fs.readFileSync(file)); metadata[key] = 'wrong'; fs.writeFileSync(file, JSON.stringify(metadata));
    }),
    f => { const file = path.join(f.root, 'package-lock.json'), lock = JSON.parse(fs.readFileSync(file)); lock.packages['node_modules/other/node_modules/drizzle-orm'] = lock.packages['node_modules/drizzle-orm']; fs.writeFileSync(file, JSON.stringify(lock)); },
    f => fs.mkdirSync(path.join(f.root, 'node_modules/other/node_modules/drizzle-orm'), { recursive: true }),
    f => fs.mkdirSync(path.join(f.drizzle, '.drizzle-rc5-eopt-lease')),
  ];
  for (const mutate of mutations) {
    const f = patchFixture();
    try { mutate(f); const before = tree(f.root); assert.throws(() => apply(f.root)); assert.deepEqual(tree(f.root), before); }
    finally { f.dispose(); }
  }
});
test('020: leaf/parent symlinks, hardlinks, nonregular files and owners are rejected', () => {
  for (const kind of ['symlink', 'hardlink', 'parent', 'directory', 'owner']) {
    const f = patchFixture();
    try {
      const file = path.join(f.drizzle, 'pg-core/roles.d.ts'), saved = path.join(f.root, 'saved');
      if (kind === 'parent') { fs.renameSync(path.dirname(file), saved); fs.symlinkSync(saved, path.dirname(file)); }
      else if (kind === 'directory') { fs.unlinkSync(file); fs.mkdirSync(file); }
      else if (kind !== 'owner') { fs.renameSync(file, saved); if (kind === 'symlink') fs.symlinkSync(saved, file); else fs.linkSync(saved, file); }
      const before = tree(f.root);
      if (kind === 'owner') {
        const original = fs.lstatSync;
        const fault = mock.method(fs, 'lstatSync', (name, options) => {
          const stat = original(name, options);
          if (name === file) Object.defineProperty(stat, 'uid', { value: options?.bigint ? stat.uid + 1n : stat.uid + 1 });
          return stat;
        });
        try { assert.throws(() => apply(f.root), /owner/); } finally { fault.mock.restore(); }
      } else assert.throws(() => apply(f.root));
      assert.deepEqual(tree(f.root), before);
    } finally { f.dispose(); }
  }
});
test('020: private FS faults at every promotion rollback owned files, never mask cleanup failure', () => {
  for (let failAt = 1; failAt <= 16; failAt++) {
    const f = patchFixture();
    try {
      const before = tree(f.root), open = fs.openSync; let count = 0;
      const fault = mock.method(fs, 'openSync', (file, ...args) => {
        if (/^(?:before|after)-\d+$/.test(path.basename(file)) && args[0] & fs.constants.O_CREAT && ++count === failAt) throw new Error('OWNED_STAGING_FAULT');
        return open(file, ...args);
      });
      try { assert.throws(() => apply(f.root), /OWNED_STAGING_FAULT/); } finally { fault.mock.restore(); }
      assert.deepEqual(tree(f.root), before);
    } finally { f.dispose(); }
  }
  for (let failAt = 1; failAt <= 8; failAt++) {
    const f = patchFixture();
    try {
      const before = tree(f.root), rename = fs.renameSync; let count = 0;
      const fault = mock.method(fs, 'renameSync', (from, to) => { if (path.basename(from).startsWith('after-') && ++count === failAt) throw new Error('OWNED_PROMOTION_FAULT'); return rename(from, to); });
      try { assert.throws(() => apply(f.root), /OWNED_PROMOTION_FAULT/); } finally { fault.mock.restore(); }
      assert.deepEqual(tree(f.root), before); assert.equal(fs.existsSync(path.join(f.drizzle, '.drizzle-rc5-eopt-lease')), false);
    } finally { f.dispose(); }
  }
  for (const stage of ['write', 'rollback', 'cleanup', 'foreign-residue', 'replaced-target']) {
    const f = patchFixture(); const patches = [];
    try {
      const rename = fs.renameSync, write = fs.writeFileSync, unlink = fs.unlinkSync; let promotions = 0, once = false;
      if (stage === 'write') patches.push(mock.method(fs, 'writeFileSync', (file, ...args) => {
        if (typeof file === 'number' && !once) { once = true; throw new Error('OWNED_WRITE_FAULT'); } return write(file, ...args);
      }));
      else if (stage === 'cleanup') patches.push(mock.method(fs, 'unlinkSync', file => {
        if (!once && path.basename(file).startsWith('before-')) { once = true; throw new Error('OWNED_CLEANUP_FAULT'); } return unlink(file);
      }));
      else patches.push(mock.method(fs, 'renameSync', (from, to) => {
        if (path.basename(from).startsWith('after-') && ++promotions === 2) {
          if (stage === 'foreign-residue') write(path.join(f.drizzle, '.drizzle-rc5-eopt-lease/foreign'), 'preserve');
          if (stage === 'replaced-target') { unlink(path.join(f.drizzle, 'pg-core/policies.d.ts')); write(path.join(f.drizzle, 'pg-core/policies.d.ts'), 'foreign-target'); }
          throw new Error('OWNED_PROMOTION_FAULT');
        }
        if (stage === 'rollback' && path.basename(from).startsWith('before-')) throw new Error('OWNED_ROLLBACK_FAULT');
        return rename(from, to);
      }));
      assert.throws(() => apply(f.root));
      patches.forEach(patch => patch.mock.restore());
      if (stage === 'foreign-residue') assert.equal(fs.readFileSync(path.join(f.drizzle, '.drizzle-rc5-eopt-lease/foreign'), 'utf8'), 'preserve');
      if (stage === 'replaced-target') assert.equal(fs.readFileSync(path.join(f.drizzle, 'pg-core/policies.d.ts'), 'utf8'), 'foreign-target');
      if (stage === 'write') assert.equal(inspect(f.root).stateAfter, 'PRISTINE');
      if (stage === 'cleanup' || stage === 'foreign-residue' || stage === 'rollback' || stage === 'replaced-target') assert.throws(() => inspect(f.root), /lease/);
    } finally { patches.forEach(patch => patch.mock.restore()); f.dispose(); }
  }
});

test('020: FD/named identity replacement is rejected rather than overwriting the competing inode', () => {
  const f = patchFixture();
  try {
    const leaf = path.join(f.drizzle, 'pg-core/roles.d.ts'), saved = path.join(f.root, 'captured-original');
    const open = fs.openSync; let replaced = false;
    const fault = mock.method(fs, 'openSync', (file, ...args) => {
      if (file === leaf && !replaced) {
        replaced = true; fs.renameSync(leaf, saved); fs.writeFileSync(leaf, fixtureDeclarations['pg-core/roles.d.ts'].before);
      }
      return open(file, ...args);
    });
    try { assert.throws(() => apply(f.root), /FD identity/); } finally { fault.mock.restore(); }
    assert.equal(fs.readFileSync(saved, 'utf8'), fixtureDeclarations['pg-core/roles.d.ts'].before);
    assert.equal(fs.readFileSync(leaf, 'utf8'), fixtureDeclarations['pg-core/roles.d.ts'].before);
    assert.equal(fs.existsSync(path.join(f.drizzle, '.drizzle-rc5-eopt-lease')), false);
  } finally { f.dispose(); }
});

test('020: real CLI preserves native exits and JSON state; no implicit apply or argument fallback', async () => {
  const f = patchFixture(); let closed = true;
  try {
    const driver = path.join(f.root, 'cli-driver.mjs'), output = path.join(f.root, 'cli-results.json');
    fs.writeFileSync(driver, `import fs from 'node:fs';import {spawnSync} from 'node:child_process';
const args=${JSON.stringify([['--check', '--project-root', f.root], ['--apply', '--project-root', f.root], ['--check', '--project-root', f.root], ['--apply', '--project-root', f.root], [], ['--apply', '--project-root', '.'], ['--check', '--apply', '--project-root', f.root], ['--check', '--project-root', f.root, '--unknown']])};
const results=args.map(args=>{const r=spawnSync(process.execPath,[${JSON.stringify(helperPath)},...args],{encoding:'utf8',timeout:10000,maxBuffer:1048576});return {exit:r.status,signal:r.signal,error:r.error?.message??null,stdout:r.stdout,stderr:r.stderr};});
fs.writeFileSync(${JSON.stringify(output)},JSON.stringify(results));\n`);
    closed = false; const group = await superviseRuntime(process.execPath, [driver], { cwd: f.root, timeoutMs: 90000 }); closed = group.groupEmpty;
    assert.equal(group.exit, 0); assert.equal(group.childExit, 0); assert.equal(group.groupEmpty, true);
    const results = JSON.parse(fs.readFileSync(output, 'utf8'));
    assert.deepEqual(results.map(result => result.exit), [0, 0, 0, 0, 1, 1, 1, 1]);
    assert.deepEqual(results.slice(0, 4).map(result => JSON.parse(result.stdout).action), ['inspect', 'applied', 'inspect', 'already-patched']);
    assert.deepEqual(results.slice(0, 4).map(result => JSON.parse(result.stdout).stateAfter), ['PRISTINE', 'PATCHED', 'PATCHED', 'PATCHED']);
    assert.equal(results.every(result => result.signal === null && result.error === null), true);
    assert.equal(results.slice(4).every(result => result.stdout === '' && result.stderr !== ''), true);
  } finally { assert.equal(closed, true, 'Preserve fixture if CLI group teardown is uncertain'); f.dispose(); }
});

test('020: physical owned TS7 fixture; ESM native1/four→native0 and CJS declaration graph, positive/negative bounds', async () => {
  const f = patchFixture(); let groupsClosed = true;
  try {
    assert.ok(Number(process.versions.node.split('.')[0]) >= 26, 'Required Node >=26');
    // Copy physical packages, not a symlink to workspace dependencies. Nothing
    // here applies/reverses the workspace patch or performs install/ci.
    for (const name of fs.readdirSync(path.join(workspace, 'node_modules'))) {
      if (name === '.bin' || name === 'drizzle-orm' || name === '@rls-drizzle') continue;
      fs.cpSync(path.join(workspace, 'node_modules', name), path.join(f.root, 'node_modules', name), { recursive: true, dereference: true });
    }
    const old = path.join(f.root, 'node_modules/drizzle-orm');
    // Populate untouched Drizzle graph without overwriting independent preimages.
    fs.cpSync(path.join(workspace, 'node_modules/drizzle-orm'), old, { recursive: true, force: false, errorOnExist: false });
    for (const [name, data] of Object.entries(fixtureDeclarations)) fs.writeFileSync(path.join(old, name), data.before);
    fs.copyFileSync(path.join(workspace, 'package-lock.json'), path.join(f.root, 'package-lock.json'));
    const lock = JSON.parse(fs.readFileSync(path.join(f.root, 'package-lock.json'), 'utf8'));
    for (const [name, version] of [['typescript', '7.0.2'], ['mysql2', '3.24.6'], ['@nestjs/common', '12.3.3'], ['drizzle-orm', '1.0.0-rc.5']]) {
      assert.equal(JSON.parse(fs.readFileSync(path.join(f.root, 'node_modules', name, 'package.json'), 'utf8')).version, version);
      assert.equal(lock.packages['node_modules/' + name].version, version);
    }
    assert.equal(lock.packages['node_modules/drizzle-orm'].resolved, resolved); assert.equal(lock.packages['node_modules/drizzle-orm'].integrity, integrity);
    fs.mkdirSync(path.join(f.root, 'src'));
    const source = `import type { ModuleMetadata } from '@nestjs/common';
import type { PgPolicyConfig, PgRoleConfig } from 'drizzle-orm/pg-core';
import type { CockroachPolicyConfig, CockroachRoleConfig } from 'drizzle-orm/cockroach-core';
export type Contract = [ModuleMetadata, PgPolicyConfig, PgRoleConfig, CockroachPolicyConfig, CockroachRoleConfig];\n`;
    fs.writeFileSync(path.join(f.root, 'src/esm.mts'), source);
    fs.writeFileSync(path.join(f.root, 'src/cjs.cts'), source);
    const compilerOptions = { strict: true, exactOptionalPropertyTypes: true, skipLibCheck: false, noUncheckedIndexedAccess: true, noEmitOnError: true, noEmit: true, target: 'ES2024', module: 'NodeNext', moduleResolution: 'NodeNext', types: ['node'], lib: ['ES2024', 'DOM'] };
    for (const [name, file] of [['esm', 'esm.mts'], ['cjs', 'cjs.cts']]) fs.writeFileSync(path.join(f.root, name + '.json'), JSON.stringify({ compilerOptions, files: ['src/' + file] }));
    const driver = path.join(f.root, 'compiler-driver.mjs');
    fs.writeFileSync(driver, `import fs from 'node:fs';import {spawnSync} from 'node:child_process';
const r=spawnSync(process.execPath,['node_modules/typescript/bin/tsc','-p',process.argv[2],'--pretty','false','--locale','en','--listFiles'],{encoding:'utf8',timeout:120000,maxBuffer:64*1024*1024});
fs.writeFileSync(process.argv[3],JSON.stringify({cwd:process.cwd(),exit:r.status,error:r.error?.message??null,signal:r.signal,stdout:r.stdout??'',stderr:r.stderr??''}));\n`);
    const run = async (config, label) => {
      const output = path.join(f.root, label + '.json'); groupsClosed = false;
      const group = await superviseRuntime(process.execPath, [driver, config + '.json', output], { cwd: f.root, timeoutMs: 150000 });
      groupsClosed = group.groupEmpty; assert.equal(group.exit, 0); assert.equal(group.childExit, 0); assert.equal(group.groupEmpty, true);
      const result = JSON.parse(fs.readFileSync(output, 'utf8'));
      console.log('020_COMPILER_RAW ' + label + ' ' + JSON.stringify(result));
      assert.equal(result.stderr, ''); assert.equal(result.signal, null); assert.equal(result.error, null); return result;
    };
    const beforeInputs = tree(f.drizzle), sourceInputs = tree(path.join(f.root, 'src'));
    const configHashes = Object.fromEntries(['esm.json', 'cjs.json', 'package.json', 'package-lock.json'].map(name => [name, sha256(fs.readFileSync(path.join(f.root, name)))]));
    const nativeHash = sha256(fs.readFileSync(path.join(f.root, `node_modules/@typescript/typescript-${process.platform}-${process.arch}/lib/tsc`)));
    const identity = { version: '1.0.0-rc.5', drizzleRoot: f.drizzle };
    const esmBefore = await run('esm', 'esm-pristine'), esmParsed = classify(esmBefore, identity);
    assert.equal(esmParsed.admission, 'WAIVER_APPLIED'); assert.equal(esmParsed.diagnostics.length, 4); assert.equal(esmBefore.exit, 1);
    assert.equal(allowedDiagnostics.length, 4);
    const cjsBefore = await run('cjs', 'cjs-pristine');
    const cjsParsed = classify(cjsBefore, identity);
    assert.equal(cjsBefore.exit, 1); assert.equal(cjsParsed.diagnostics.length, 4);
    assert.deepEqual(cjsParsed.diagnostics.map(d => [path.relative(f.drizzle, d.file), d.code]).sort(),
      ['pg-core/policies.d.cts', 'pg-core/roles.d.cts', 'cockroach-core/policies.d.cts', 'cockroach-core/roles.d.cts'].map(file => [file, 'TS2420']).sort());
    apply(f.root);
    const esmAfter = await run('esm', 'esm-patched'), cjsAfter = await run('cjs', 'cjs-patched');
    for (const [before, after] of [[esmParsed, classify(esmAfter, identity)], [cjsParsed, classify(cjsAfter, identity)]]) {
      assert.equal(after.admission, 'CLEAN'); assert.equal(after.nativeExit, 0); assert.deepEqual(after.graph, before.graph);
    }
    assert.deepEqual(tree(path.join(f.root, 'src')), sourceInputs);
    for (const [name, digest] of Object.entries(configHashes)) assert.equal(sha256(fs.readFileSync(path.join(f.root, name))), digest);
    assert.equal(sha256(fs.readFileSync(path.join(f.root, `node_modules/@typescript/typescript-${process.platform}-${process.arch}/lib/tsc`))), nativeHash);
    const afterInputs = tree(f.drizzle);
    assert.deepEqual(Object.keys(afterInputs).filter(name => beforeInputs[name] !== afterInputs[name]).sort(), Object.keys(fixtureDeclarations).sort());
    const positives = source + `
const pgPolicy: PgPolicyConfig = { as: undefined, for: undefined, to: undefined, using: undefined, withCheck: undefined };
const crPolicy: CockroachPolicyConfig = { as: undefined, for: undefined, to: undefined, using: undefined, withCheck: undefined };
const pgRole: PgRoleConfig = { createDb: undefined, createRole: undefined, inherit: undefined };
const crRole: CockroachRoleConfig = { createDb: undefined, createRole: undefined };
void [pgPolicy,crPolicy,pgRole,crRole];
// @ts-expect-error patch-bound-enum
const badEnum: PgPolicyConfig = { as: 'unknown' };
// @ts-expect-error patch-bound-boolean
const badBoolean: PgRoleConfig = { createDb: 'yes' };
// @ts-expect-error patch-bound-SQL
const badSQL: CockroachPolicyConfig = { using: 'raw' };
// @ts-expect-error patch-does-not-relax-other-EOPT
const unchanged: { value?: string } = { value: undefined };
void [badEnum,badBoolean,badSQL,unchanged];\n`;
    fs.writeFileSync(path.join(f.root, 'src/esm.mts'), positives);
    assert.equal((await run('esm', 'positive-boundaries')).exit, 0);
    fs.writeFileSync(path.join(f.root, 'src/esm.mts'), positives.replaceAll('// @ts-expect-error', '// removed @ts-expect-error'));
    const rejected = classify(await run('esm', 'negative-boundaries'), identity);
    assert.equal(rejected.nativeExit, 1); assert.equal(rejected.diagnostics.length, 4);
    assert.deepEqual(rejected.diagnostics.map(d => d.code).sort(), ['TS2322', 'TS2322', 'TS2322', 'TS2375'].sort());
    fs.writeFileSync(path.join(f.root, 'src/esm.mts'), positives.replace(/const badEnum:.+;/, 'const badEnum = {};').replace(/const badBoolean:.+;/, 'const badBoolean = {};').replace(/const badSQL:.+;/, 'const badSQL = {};').replace(/const unchanged:.+;/, 'const unchanged = {};'));
    const unused = classify(await run('esm', 'unused-boundary-directives'), identity);
    assert.equal(unused.nativeExit, 1); assert.equal(unused.diagnostics.length, 4); assert.equal(unused.diagnostics.every(d => d.code === 'TS2578'), true);
  } finally {
    assert.equal(groupsClosed, true, 'Uncertain owned compiler group: preserve fixture instead of deleting active resources');
    f.dispose();
  }
});
