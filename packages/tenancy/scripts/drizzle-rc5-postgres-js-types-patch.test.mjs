import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { test, mock } from 'node:test';
import { pathToFileURL } from 'node:url';
import { apply, inspect, parseArguments, recipe, recipeSha256 } from '../compat/drizzle-rc5-postgres-js-types.mjs';
import { inspect as inspect020 } from '../compat/drizzle-rc5-exact-optional-types.mjs';
import { ensurePrivateTemporaryRoot } from '../tests/support/host-profile.ts';

const workspace = path.resolve(import.meta.dirname, '../../..');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
// Independent complete declaration oracle: no helper recipe or transform produces these bytes.
function declaration(suffix, patched) {
  const js = suffix === 'ts' ? 'js' : 'cjs';
  const imports = suffix === 'ts' ? `import { PgDialect } from "../pg-core/dialect.js";
import { PgAsyncPreparedQuery, PgAsyncSession, PgAsyncTransaction } from "../pg-core/async/session.js";
import { Cache } from "../cache/core/index.js";
import { AnyRelations } from "../relations.js";
import { Row, RowList, Sql, TransactionSql } from "postgres";
import { QueryMetadata, WithCacheConfig } from "../cache/core/types.js";
import { PgQueryResultHKT, PgTransactionConfig, PreparedQueryConfig } from "../pg-core/session.js";`
    : `import { AnyRelations } from "../relations.cjs";
import { QueryMetadata, WithCacheConfig } from "../cache/core/types.cjs";
import { PgDialect } from "../pg-core/dialect.cjs";
import { PgQueryResultHKT, PgTransactionConfig, PreparedQueryConfig } from "../pg-core/session.cjs";
import { PgAsyncPreparedQuery, PgAsyncSession, PgAsyncTransaction } from "../pg-core/async/session.cjs";
import { Cache } from "../cache/core/index.cjs";
import { Row, RowList, Sql, TransactionSql } from "postgres";`;
  return `import { entityKind } from "../entity.${js}";
import { Query } from "../sql/sql.${js}";
import { Assume } from "../utils.${js}";
import { Logger } from "../logger.${js}";
${imports}
//#region src/postgres-js/session.d.ts
interface PostgresJsSessionOptions {
  logger?: Logger;
  cache?: Cache;
  paramsInErrors?: boolean;
}
${patched ? 'declare class PostgresJsSession<TSQL extends Sql | TransactionSql, TRelations extends AnyRelations> extends PgAsyncSession<PostgresJsQueryResultHKT, TRelations> {' : 'declare class PostgresJsSession<TSQL extends Sql, TRelations extends AnyRelations> extends PgAsyncSession<PostgresJsQueryResultHKT, TRelations> {'}
  client: TSQL;
  private relations;
  static readonly [entityKind]: string;
  logger: Logger;
  private cache;
  constructor(client: TSQL, dialect: PgDialect, relations: TRelations,
  /** @internal */
  options?: PostgresJsSessionOptions);
  prepareQuery<T extends PreparedQueryConfig = PreparedQueryConfig>(query: Query, mode: 'arrays' | 'objects' | 'raw', name: string | boolean, mapper: ((rows: any[]) => any) | undefined, queryMetadata?: QueryMetadata, cacheConfig?: WithCacheConfig): PgAsyncPreparedQuery<T>;
  transaction<T>(transaction: (tx: PostgresJsTransaction<TRelations>) => Promise<T>, config?: PgTransactionConfig): Promise<T>;
}
declare class PostgresJsTransaction<TRelations extends AnyRelations> extends PgAsyncTransaction<PostgresJsQueryResultHKT, TRelations> {
  static readonly [entityKind]: string;
  constructor(dialect: PgDialect,
  /** @internal */
  session: PostgresJsSession<TransactionSql, TRelations>, relations: TRelations, nestedIndex?: number);
  transaction<T>(transaction: (tx: PostgresJsTransaction<TRelations>) => Promise<T>): Promise<T>;
}
type PostgresJsRawExecuteResult = RowList<Record<string, unknown>[]> | RowList<Record<string, unknown>[]>[];
interface PostgresJsQueryResultHKT extends PgQueryResultHKT {
  type: [this['row']] extends [never] ? RowList<never[]> : [this['row']] extends ['unknown'] ? PostgresJsRawExecuteResult : RowList<Assume<this['row'], Row>[]>;
}
//#endregion
export { PostgresJsQueryResultHKT, PostgresJsRawExecuteResult, PostgresJsSession, PostgresJsSessionOptions, PostgresJsTransaction };
//# sourceMappingURL=session.d.${suffix}.map`;
}
const files = [
  { path: 'postgres-js/session.d.ts', beforeBytes: 2528, afterBytes: 2545, beforeSha256: 'a6d59ed5446d25f2e71ad7c8be0210e44bb2f55be115415ee39ffabce99fad1b', afterSha256: '985821e23d012e672f22f7bebf3fef67a7dd7968ecc3d35d055fac12eb6a0cb1', suffix: 'ts' },
  { path: 'postgres-js/session.d.cts', beforeBytes: 2539, afterBytes: 2556, beforeSha256: '33a572309cc708439ac3544ac424c2331545feec53a6d3096079b325bf10989f', afterSha256: 'a5a67a2724df58b010fffa4c8c5e0c7c5abb27c95ca35b5c9951f474c5a13164', suffix: 'cts' },
];
const witnesses = ['session.js', 'session.cjs', 'session.js.map', 'session.cjs.map', 'driver.js', 'driver.cjs', 'driver.js.map', 'driver.cjs.map'];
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
  const root = fs.mkdtempSync(path.join(ensurePrivateTemporaryRoot(), '022-helper-'));
  const owned = fs.lstatSync(root, { bigint: true }), drizzle = path.join(root, 'node_modules/drizzle-orm');
  fs.mkdirSync(path.join(drizzle, 'postgres-js'), { recursive: true });
  fs.mkdirSync(path.join(root, 'node_modules/postgres'));
  const manifest = { private: true, devDependencies: { postgres: '4.1.0' } };
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify(manifest));
  const actualLock = JSON.parse(fs.readFileSync(path.join(workspace, 'package-lock.json')));
  fs.writeFileSync(path.join(root, 'package-lock.json'), JSON.stringify({ lockfileVersion: 3, packages: {
    '': manifest, 'node_modules/drizzle-orm': actualLock.packages['node_modules/drizzle-orm'], 'node_modules/postgres': actualLock.packages['node_modules/postgres'],
  } }));
  for (const name of ['drizzle-orm', 'postgres']) fs.copyFileSync(path.join(workspace, 'node_modules', name, 'package.json'), path.join(root, 'node_modules', name, 'package.json'));
  for (const entry of files) fs.writeFileSync(path.join(drizzle, entry.path), declaration(entry.suffix, false));
  for (const name of witnesses) fs.copyFileSync(path.join(workspace, 'node_modules/drizzle-orm/postgres-js', name), path.join(drizzle, 'postgres-js', name));
  fs.writeFileSync(path.join(drizzle, 'unchanged.txt'), 'foreign control\n');
  return { root, drizzle, dispose() {
    const current = fs.lstatSync(root, { bigint: true });
    assert.equal(current.dev, owned.dev); assert.equal(current.ino, owned.ino); assert.equal(current.isSymbolicLink(), false);
    fs.rmSync(root, { recursive: true }); assert.equal(fs.existsSync(root), false);
  } };
}
test('022 helper: independent exact pre/postimages, two changes only, inspect readonly and stable idempotence', () => {
  assert.equal(recipeSha256, 'de8b9ac2ad3272e9c16aca9607f15e3932ec31998ca3454698a1770383ff10fa');
  const f = fixture();
  try {
    const before = tree(f.root); assert.equal(inspect(f.root).stateAfter, 'PRISTINE'); assert.deepEqual(tree(f.root), before);
    for (const entry of files) for (const patched of [false, true]) {
      const bytes = Buffer.from(declaration(entry.suffix, patched));
      assert.equal(bytes.length, patched ? entry.afterBytes : entry.beforeBytes);
      assert.equal(hash(bytes), patched ? entry.afterSha256 : entry.beforeSha256);
    }
    const result = apply(f.root); assert.equal(result.cleanupComplete, true); assert.equal(result.driverPresence, 'EXACT'); assert.equal(result.stateAfter, 'PATCHED');
    for (const entry of files) assert.equal(fs.readFileSync(path.join(f.drizzle, entry.path), 'utf8'), declaration(entry.suffix, true));
    const after = tree(f.root);
    assert.deepEqual(Object.keys(after).filter(n => after[n] !== before[n]).sort(), files.map(f => 'node_modules/drizzle-orm/' + f.path).sort());
    const stats = files.map(e => fs.lstatSync(path.join(f.drizzle, e.path), { bigint: true }));
    assert.equal(apply(f.root).action, 'already-patched'); assert.deepEqual(tree(f.root), after);
    files.forEach((e, i) => assert.deepEqual(fs.lstatSync(path.join(f.drizzle, e.path), { bigint: true }), stats[i]));
  } finally { f.dispose(); }
});
test('022 helper: absence is inspectable but never an apply target; wrong identities/partial/witness/duplicate refused', () => {
  const mutations = [
    f => fs.appendFileSync(path.join(f.drizzle, files[0].path), ' '),
    f => fs.writeFileSync(path.join(f.drizzle, files[0].path), declaration('ts', true)),
    f => fs.appendFileSync(path.join(f.drizzle, 'postgres-js/session.js'), ' '),
    ...['drizzle-orm', 'postgres'].flatMap(name => ['version', 'resolved', 'integrity', 'link'].map(key => f => {
      const file = path.join(f.root, 'package-lock.json'), lock = JSON.parse(fs.readFileSync(file));
      lock.packages['node_modules/' + name][key] = key === 'link' ? true : 'unknown'; fs.writeFileSync(file, JSON.stringify(lock));
    })),
    f => { const file = path.join(f.root, 'node_modules/postgres/package.json'); fs.writeFileSync(file, '{"name":"postgres","version":"3.4.9"}'); },
    f => fs.mkdirSync(path.join(f.root, 'node_modules/other/node_modules/postgres'), { recursive: true }),
    f => fs.mkdirSync(path.join(f.drizzle, '.drizzle-rc5-eopt-lease')),
    f => fs.writeFileSync(path.join(f.root, 'package.json'), Buffer.alloc(1048577)),
    f => fs.writeFileSync(path.join(f.root, 'package-lock.json'), '{'),
  ];
  for (const mutate of mutations) {
    const f = fixture(); try { mutate(f); const before = tree(f.root); assert.throws(() => apply(f.root)); assert.deepEqual(tree(f.root), before); } finally { f.dispose(); }
  }
  const f = fixture();
  try {
    fs.unlinkSync(path.join(f.root, 'node_modules/postgres/package.json')); fs.rmdirSync(path.join(f.root, 'node_modules/postgres'));
    const lockPath = path.join(f.root, 'package-lock.json'), lock = JSON.parse(fs.readFileSync(lockPath)); delete lock.packages['node_modules/postgres']; fs.writeFileSync(lockPath, JSON.stringify(lock));
    assert.equal(inspect(f.root).driverPresence, 'ABSENT'); const before = tree(f.root);
    assert.throws(() => apply(f.root), /physically installed/); assert.deepEqual(tree(f.root), before);
  } finally { f.dispose(); }
});
test('022 helper: symlink/hardlink/parent/FD races refused without touching foreign inodes', () => {
  for (const kind of ['symlink', 'hardlink', 'parent', 'fd']) {
    const f = fixture(); let fault;
    try {
      const leaf = path.join(f.drizzle, files[0].path), saved = path.join(f.root, 'saved');
      if (kind === 'parent') { fs.renameSync(path.dirname(leaf), saved); fs.symlinkSync(saved, path.dirname(leaf)); }
      else if (kind === 'fd') {
        const open = fs.openSync; let once = false;
        fault = mock.method(fs, 'openSync', (file, ...args) => {
          if (file === leaf && !once) { once = true; fs.renameSync(leaf, saved); fs.writeFileSync(leaf, declaration('ts', false)); } return open(file, ...args);
        });
      } else { fs.renameSync(leaf, saved); if (kind === 'symlink') fs.symlinkSync(saved, leaf); else fs.linkSync(saved, leaf); }
      assert.throws(() => apply(f.root));
      assert.equal(fs.existsSync(path.join(f.drizzle, '.drizzle-rc5-eopt-lease')), false);
      if (kind !== 'parent') assert.equal(fs.readFileSync(saved, 'utf8'), declaration('ts', false));
    } finally { fault?.mock.restore(); f.dispose(); }
  }
});
test('022 helper: staging and each promotion fault roll back own inputs and clean lease', () => {
  for (const kind of ['write', 'stage1', 'stage2', 'stage3', 'stage4', 'rename1', 'rename2']) {
    const f = fixture(); let fault;
    try {
      const before = tree(f.root); let count = 0;
      if (kind === 'write') { const write = fs.writeFileSync; fault = mock.method(fs, 'writeFileSync', (file, ...args) => { if (typeof file === 'number' && ++count === 2) throw new Error('FOCAL_WRITE'); return write(file, ...args); }); }
      else if (kind.startsWith('stage')) { const open = fs.openSync; fault = mock.method(fs, 'openSync', (file, ...args) => { if (/^(before|after)-\d+$/.test(path.basename(file)) && args[0] & fs.constants.O_CREAT && ++count === Number(kind.slice(5))) throw new Error('FOCAL_STAGE'); return open(file, ...args); }); }
      else { const rename = fs.renameSync; fault = mock.method(fs, 'renameSync', (from, to) => { if (path.basename(from).startsWith('after-') && ++count === Number(kind.slice(6))) throw new Error('FOCAL_RENAME'); return rename(from, to); }); }
      assert.throws(() => apply(f.root), /FOCAL_/); fault.mock.restore(); assert.deepEqual(tree(f.root), before);
      assert.equal(fs.existsSync(path.join(f.drizzle, '.drizzle-rc5-eopt-lease')), false);
    } finally { fault?.mock.restore(); f.dispose(); }
  }
});
test('022 helper: primary plus rollback/cleanup faults retained, foreign residue never removed', () => {
  for (const kind of ['rollback', 'cleanup', 'foreign', 'replace', 'recheck']) {
    const f = fixture(); const faults = [];
    try {
      const rename = fs.renameSync, unlink = fs.unlinkSync; let count = 0;
      if (kind === 'cleanup') faults.push(mock.method(fs, 'unlinkSync', file => { if (path.basename(file) === 'before-0') throw new Error('FOCAL_CLEANUP'); return unlink(file); }));
      else faults.push(mock.method(fs, 'renameSync', (from, to) => {
        if (path.basename(from).startsWith('after-') && ++count === 2) {
          if (kind === 'foreign') fs.writeFileSync(path.join(f.drizzle, '.drizzle-rc5-eopt-lease/foreign'), 'keep');
          if (kind === 'replace') { unlink(path.join(f.drizzle, files[0].path)); fs.writeFileSync(path.join(f.drizzle, files[0].path), 'foreign'); }
          throw new Error('FOCAL_PRIMARY');
        }
        if (kind === 'rollback' && path.basename(from).startsWith('before-')) throw new Error('FOCAL_ROLLBACK');
        const result = rename(from, to);
        if (kind === 'recheck' && path.basename(from) === 'after-0') fs.appendFileSync(path.join(f.drizzle, 'postgres-js/driver.js'), 'tampered');
        return result;
      }));
      assert.throws(() => apply(f.root)); faults.forEach(f => f.mock.restore());
      if (kind === 'foreign') assert.equal(fs.readFileSync(path.join(f.drizzle, '.drizzle-rc5-eopt-lease/foreign'), 'utf8'), 'keep');
      if (kind === 'replace') assert.equal(fs.readFileSync(path.join(f.drizzle, files[0].path), 'utf8'), 'foreign');
      if (kind !== 'recheck') assert.throws(() => inspect(f.root), /lease/);
    } finally { faults.forEach(f => f.mock.restore()); f.dispose(); }
  }
});
test('022 helper: closed CLI/recipe,020 lease interoperability and unchanged original', async () => {
  const original = path.join(workspace, 'packages/tenancy/compat/drizzle-rc5-exact-optional-types.mjs');
  assert.equal(hash(fs.readFileSync(original)), '5b26a576c0cde0f237bb9dae9ac92abff5e9652ff975e847ed4300e48565dd51');
  assert.equal(Object.isFrozen(recipe.transform), true);
  for (const argv of [[], ['--check'], ['--apply', '--project-root', '.'], ['--check', '--apply', '--project-root', '/x'], ['--check', '--project-root', '/x', '--recipe', '{}']]) assert.throws(() => parseArguments(argv));
  assert.deepEqual(parseArguments(['--check', '--project-root', '/x']), { mode: '--check', projectRoot: '/x' });
  const f = fixture();
  try {
    const lease = path.join(f.drizzle, '.drizzle-rc5-eopt-lease'); fs.mkdirSync(lease); fs.writeFileSync(path.join(lease, 'owner'), '020-owned');
    assert.throws(() => inspect020(f.root), /lease/); assert.throws(() => inspect(f.root), /lease/);
    assert.equal(fs.readFileSync(path.join(lease, 'owner'), 'utf8'), '020-owned');
    const source = fs.readFileSync(new URL('../compat/drizzle-rc5-postgres-js-types.mjs', import.meta.url), 'utf8');
    const mutant = path.join(f.root, 'mutant.mjs'); fs.writeFileSync(mutant, source.replace('"line": 18', '"line": 19'));
    const loaded = await import(pathToFileURL(mutant).href); assert.throws(() => loaded.inspect(f.root), /Unknown patch recipe/);
  } finally { f.dispose(); }
});
