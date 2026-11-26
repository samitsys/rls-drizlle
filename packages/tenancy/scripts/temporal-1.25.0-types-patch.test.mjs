import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { test, mock } from 'node:test';
import { apply, inspect, parseArguments, recipe, recipeSha256 } from '../compat/temporal-1.25.0-exact-optional-types.mjs';
import { ensurePrivateTemporaryRoot } from '../tests/support/host-profile.ts';

const workspace = path.resolve(import.meta.dirname, '../../..');
const fixtures = path.resolve(import.meta.dirname, '../tests/fixtures/temporal-1.25.0');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const fixtureKey = entry => `${entry.package}:${entry.path}`;
const pristineText = Object.fromEntries(recipe.files.map(entry => [fixtureKey(entry), fs.readFileSync(path.join(fixtures,
  entry.package === '@temporalio/common' ? 'common-workflow-options.d.ts.txt'
    : entry.package === '@temporalio/client' ? 'client-workflow-options.d.ts.txt' : 'worker.d.ts.txt'), 'utf8')]));
// Independent oracle: apply each declared transform by plain string replace, not by importing transform().
function patchedText(entry) {
  let text = pristineText[fixtureKey(entry)];
  for (const [from, to] of entry.transforms) {
    assert.equal(text.split(from).length - 1, 1);
    text = text.replace(from, to);
  }
  return text;
}
for (const entry of recipe.files) {
  test(`temporal helper: ${entry.package}/${entry.path} independent pre/postimage bytes`, () => {
    const before = Buffer.from(pristineText[fixtureKey(entry)]), after = Buffer.from(patchedText(entry));
    assert.equal(before.length, entry.beforeBytes); assert.equal(hash(before), entry.beforeSha256);
    assert.equal(after.length, entry.afterBytes); assert.equal(hash(after), entry.afterSha256);
  });
}

function tree(root) {
  const out = {};
  for (const name of fs.readdirSync(root).sort()) {
    const file = path.join(root, name), stat = fs.lstatSync(file);
    if (stat.isDirectory()) for (const [sub, h] of Object.entries(tree(file))) out[name + '/' + sub] = h;
    else out[name] = stat.isSymbolicLink() ? 'link:' + fs.readlinkSync(file) : hash(fs.readFileSync(file));
  }
  return out;
}
function fixture() {
  const root = fs.mkdtempSync(path.join(ensurePrivateTemporaryRoot(), 'temporal-helper-'));
  const owned = fs.lstatSync(root, { bigint: true });
  const actualLock = JSON.parse(fs.readFileSync(path.join(workspace, 'package-lock.json')));
  const tenancyManifest = { private: true, devDependencies: {
    '@temporalio/client': recipe.packages['@temporalio/client'].version,
    '@temporalio/worker': recipe.packages['@temporalio/worker'].version,
  } };
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ private: true }));
  fs.mkdirSync(path.join(root, 'packages/tenancy'), { recursive: true });
  fs.writeFileSync(path.join(root, 'packages/tenancy/package.json'), JSON.stringify(tenancyManifest));
  const lockPackages = { '': { private: true } };
  for (const name of Object.keys(recipe.packages)) lockPackages[`node_modules/${name}`] = actualLock.packages[`node_modules/${name}`];
  fs.writeFileSync(path.join(root, 'package-lock.json'), JSON.stringify({ lockfileVersion: 3, packages: lockPackages }));
  const roots = {};
  for (const name of Object.keys(recipe.packages)) {
    const dir = path.join(root, 'node_modules', name);
    fs.mkdirSync(path.join(dir, 'lib'), { recursive: true });
    fs.copyFileSync(path.join(workspace, 'node_modules', name, 'package.json'), path.join(dir, 'package.json'));
    roots[name] = dir;
  }
  for (const entry of recipe.files) fs.writeFileSync(path.join(roots[entry.package], entry.path), pristineText[fixtureKey(entry)]);
  for (const entry of recipe.runtimeWitnesses) fs.copyFileSync(path.join(workspace, 'node_modules', entry.package, entry.path), path.join(roots[entry.package], entry.path));
  return { root, roots, dispose() {
    const current = fs.lstatSync(root, { bigint: true });
    assert.equal(current.dev, owned.dev); assert.equal(current.ino, owned.ino); assert.equal(current.isSymbolicLink(), false);
    fs.rmSync(root, { recursive: true }); assert.equal(fs.existsSync(root), false);
  } };
}
test('temporal helper: recipe pin, inspect readonly, apply/idempotence, bytes match independent fixtures', () => {
  assert.equal(recipeSha256, '7f51d8e98db38fdbec40365fc2e9cf603c5845319e2b1a26b82d7ecae11ab428');
  const f = fixture();
  try {
    const before = tree(f.root);
    assert.equal(inspect(f.root).stateAfter, 'PRISTINE'); assert.deepEqual(tree(f.root), before);
    const result = apply(f.root); assert.equal(result.cleanupComplete, true); assert.equal(result.stateAfter, 'PATCHED');
    for (const entry of recipe.files) assert.equal(fs.readFileSync(path.join(f.roots[entry.package], entry.path), 'utf8'), patchedText(entry));
    const after = tree(f.root);
    assert.deepEqual(Object.keys(after).filter(n => after[n] !== before[n]).sort(),
      recipe.files.map(e => `node_modules/${e.package}/${e.path}`).sort());
    assert.equal(apply(f.root).action, 'already-patched'); assert.deepEqual(tree(f.root), after);
  } finally { f.dispose(); }
});
test('temporal helper: wrong identity/partial/witness/lease/devDependency pin refused, nothing touched', () => {
  const mutations = [
    f => fs.appendFileSync(path.join(f.roots['@temporalio/common'], recipe.files[0].path), ' '),
    f => fs.writeFileSync(path.join(f.roots['@temporalio/common'], recipe.files[0].path), patchedText(recipe.files[0])),
    f => fs.appendFileSync(path.join(f.roots['@temporalio/worker'], recipe.runtimeWitnesses.find(w => w.package === '@temporalio/worker').path), ' '),
    ...Object.keys(recipe.packages).flatMap(name => ['version', 'resolved', 'integrity', 'link'].map(key => f => {
      const file = path.join(f.root, 'package-lock.json'), lock = JSON.parse(fs.readFileSync(file));
      lock.packages['node_modules/' + name][key] = key === 'link' ? true : 'unknown'; fs.writeFileSync(file, JSON.stringify(lock));
    })),
    f => { const file = path.join(f.root, 'packages/tenancy/package.json'), manifest = JSON.parse(fs.readFileSync(file));
      manifest.devDependencies['@temporalio/client'] = '1.24.0'; fs.writeFileSync(file, JSON.stringify(manifest)); },
    f => fs.mkdirSync(path.join(f.roots['@temporalio/common'], '.temporal-1.25.0-eopt-lease')),
    f => fs.writeFileSync(path.join(f.root, 'package-lock.json'), '{'),
  ];
  for (const mutate of mutations) {
    const f = fixture(); try { mutate(f); const before = tree(f.root); assert.throws(() => apply(f.root)); assert.deepEqual(tree(f.root), before); } finally { f.dispose(); }
  }
});
test('temporal helper: symlink/parent/FD races refused without touching foreign inodes', () => {
  for (const kind of ['symlink', 'hardlink', 'parent', 'fd']) {
    const f = fixture(); let fault;
    try {
      const entry = recipe.files[0], leaf = path.join(f.roots[entry.package], entry.path), saved = path.join(f.root, 'saved');
      if (kind === 'parent') { fs.renameSync(path.dirname(leaf), saved); fs.symlinkSync(saved, path.dirname(leaf)); }
      else if (kind === 'fd') {
        const open = fs.openSync; let once = false;
        fault = mock.method(fs, 'openSync', (file, ...args) => {
          if (file === leaf && !once) { once = true; fs.renameSync(leaf, saved); fs.writeFileSync(leaf, pristineText[fixtureKey(entry)]); } return open(file, ...args);
        });
      } else { fs.renameSync(leaf, saved); if (kind === 'symlink') fs.symlinkSync(saved, leaf); else fs.linkSync(saved, leaf); }
      assert.throws(() => apply(f.root));
      assert.equal(fs.existsSync(path.join(f.roots[entry.package], '.temporal-1.25.0-eopt-lease')), false);
      if (kind !== 'parent') assert.equal(fs.readFileSync(saved, 'utf8'), pristineText[fixtureKey(entry)]);
    } finally { fault?.mock.restore(); f.dispose(); }
  }
});
test('temporal helper: staging/promotion faults roll back and leave no lease residue', () => {
  for (const kind of ['write', 'stage', 'rename']) {
    const f = fixture(); let fault, count = 0;
    try {
      const before = tree(f.root);
      if (kind === 'write') { const write = fs.writeFileSync; fault = mock.method(fs, 'writeFileSync', (file, ...args) => { if (typeof file === 'number' && ++count === 2) throw new Error('FOCAL_WRITE'); return write(file, ...args); }); }
      else if (kind === 'stage') { const open = fs.openSync; fault = mock.method(fs, 'openSync', (file, ...args) => { if (path.basename(file) === 'after' && args[0] & fs.constants.O_CREAT && ++count === 2) throw new Error('FOCAL_STAGE'); return open(file, ...args); }); }
      else { const rename = fs.renameSync; fault = mock.method(fs, 'renameSync', (from, to) => { if (path.basename(from) === 'after' && ++count === 2) throw new Error('FOCAL_RENAME'); return rename(from, to); }); }
      assert.throws(() => apply(f.root), /FOCAL_/); fault.mock.restore(); assert.deepEqual(tree(f.root), before);
      for (const name of Object.keys(recipe.packages)) assert.equal(fs.existsSync(path.join(f.roots[name], '.temporal-1.25.0-eopt-lease')), false);
    } finally { fault?.mock.restore(); f.dispose(); }
  }
});
test('temporal helper: closed CLI/recipe pin', () => {
  const original = path.join(workspace, 'packages/tenancy/compat/temporal-1.25.0-exact-optional-types.mjs');
  assert.ok(fs.existsSync(original));
  assert.equal(Object.isFrozen(recipe.files), true);
  for (const argv of [[], ['--check'], ['--apply', '--project-root', '.'], ['--check', '--apply', '--project-root', '/x']]) assert.throws(() => parseArguments(argv));
  assert.deepEqual(parseArguments(['--check', '--project-root', '/x']), { mode: '--check', projectRoot: '/x' });
});
