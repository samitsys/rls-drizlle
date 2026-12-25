// Grouped setup (0.1.2): one preflight statement and one set_config statement per context,
// validated key by key. Fake drivers only; PostgreSQL proofs live in the lanes.
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import type { SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import type { Pool } from 'pg';
import { createContextDatabase } from '../src/drizzle/index.js';
import { TenancyError, defineRlsContext } from '../src/index.js';
import type { ContextAuthorizer } from '../src/index.js';
import { configure, readContextAck } from '../src/postgres-js/executor.js';

const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
const context = defineRlsContext({
  dimensions: {
    accounts: { settingKey: 'app.z_accounts', type: 'uuid[]' },
    organization: { settingKey: 'app.m_organization', type: 'uuid' },
    portal: { settingKey: 'app.k_portal', type: 'text' },
    subject: { settingKey: 'app.a_subject', type: 'uuid' },
  },
  profiles: {
    accounts: { allowed: ['organization', 'accounts', 'subject'], required: ['organization', 'accounts', 'subject'], empty: { accounts: 'deny' } },
    organization: { allowed: ['organization'], required: ['organization'], empty: {} },
    portal: { allowed: ['portal'], required: ['portal'], empty: {} },
  },
});
// Logical dimension order, NOT setting-key order.
const allKeys = ['app.z_accounts', 'app.m_organization', 'app.k_portal', 'app.a_subject'] as const;
const written = ['app.z_accounts', 'app.m_organization', 'app.a_subject'] as const;
const values = [`{${id(3)}}`, id(1), id(2)] as const;
const setPairs = written.flatMap((key, index) => [key, values[index]!]);
const preflightText = "SELECT NULLIF(pg_catalog.current_setting($1, true), '') AS c0, NULLIF(pg_catalog.current_setting($2, true), '') AS c1, "
  + "NULLIF(pg_catalog.current_setting($3, true), '') AS c2, NULLIF(pg_catalog.current_setting($4, true), '') AS c3";
const setText = 'SELECT pg_catalog.set_config($1, $2, true) AS c0, pg_catalog.set_config($3, $4, true) AS c1, pg_catalog.set_config($5, $6, true) AS c2';

type Dimensions = typeof context.dimensions;
type Profiles = typeof context.profiles;
const authorizer: ContextAuthorizer<Dimensions, Profiles> = {
  async authorize(request) {
    switch (request.profile) {
      case 'accounts': return { profile: 'accounts', values: { organization: id(1), subject: id(2), accounts: [id(3)] } };
      case 'organization': return { profile: 'organization', values: { organization: id(1) } };
      default: return { profile: 'portal', values: { portal: "it's; $1 --" } };
    }
  },
};
const access = { profile: 'accounts', principal: {} } as const;

interface Reply { command: unknown; rowCount: unknown; fields: unknown; rows: unknown }
type Stage = 'preflight' | 'set';
interface Statement { readonly text: string; readonly params: readonly unknown[] }
const stageOf = (text: string): Stage | undefined =>
  text.includes('set_config(') ? 'set' : text.includes('current_setting(') ? 'preflight' : undefined;
const row = (items: readonly unknown[]) => Object.fromEntries(items.map((value, index) => [`c${index}`, value]));
const reply = (items: readonly unknown[]): Reply => ({
  command: 'SELECT', rowCount: 1, fields: items.map((_, index) => ({ name: `c${index}` })), rows: [row(items)],
});
const code = (expected: string) => (reason: unknown) => reason instanceof TenancyError && reason.code === expected;

class FakeClient extends EventEmitter {
  constructor(readonly owner: FakePool) { super(); }
  async query(text: string, params: readonly unknown[] = []): Promise<unknown> { return this.owner.answer(this, text, params); }
  release(discard?: unknown): void {
    this.owner.releases.push(discard); this.owner.emit('release', undefined, this);
    if (discard) { this.emit('end'); this.owner.emit('remove', this); }
  }
  async end(): Promise<void> { this.emit('end'); }
}
class FakePool extends EventEmitter {
  readonly statements: Statement[] = [];
  readonly releases: unknown[] = [];
  readonly settings = new Map<string, string>();
  corrupt: ((stage: Stage, honest: Reply) => unknown) | undefined;
  before: ((stage: Stage | undefined, client: FakeClient, text: string) => void) | undefined;
  connect(callback: (error: unknown, client: FakeClient, release: () => void) => void): void {
    callback(undefined, new FakeClient(this), () => undefined);
  }
  texts(): string[] { return this.statements.map(item => item.text); }
  answer(client: FakeClient, text: string, params: readonly unknown[]): unknown {
    this.statements.push({ text, params });
    const stage = stageOf(text);
    this.before?.(stage, client, text);
    if (stage === undefined) return { command: text.split(' ')[0], rowCount: null, fields: [], rows: [] };
    const items: (string | null)[] = [];
    if (stage === 'preflight') for (const key of params) items.push(this.settings.get(String(key)) || null);
    else for (let index = 0; index < params.length; index += 2) {
      this.settings.set(String(params[index]), String(params[index + 1])); items.push(String(params[index + 1]));
    }
    const honest = reply(items);
    return this.corrupt === undefined ? honest : this.corrupt(stage, honest);
  }
}
function setup() {
  const pool = new FakePool();
  return { pool, db: createContextDatabase({ pool: pool as unknown as Pool, relations: {}, context, authorizer }) };
}
async function refused(pool: FakePool, db: ReturnType<typeof setup>['db'], expected: string, last: Stage): Promise<void> {
  let work = 0;
  await assert.rejects(db.transaction(access, async () => { work++; }), code(expected));
  assert.equal(work, 0);
  assert.deepEqual(pool.texts(), ['BEGIN', preflightText, ...(last === 'set' ? [setText] : []), 'ROLLBACK']);
  assert.deepEqual(pool.releases, [true], 'a refused setup never returns its connection to the pool');
}

/** Each entry breaks exactly one structural fact of an otherwise honest reply. */
const shapes: readonly (readonly [string, (honest: Reply) => unknown])[] = [
  ['no result', () => undefined],
  ['other command', honest => ({ ...honest, command: 'UPDATE' })],
  ['array of results', honest => [honest, honest]],
  ['zero rows', honest => ({ ...honest, rows: [], rowCount: 0 })],
  ['zero rows with a claimed count', honest => ({ ...honest, rows: [] })],
  ['two rows', honest => ({ ...honest, rows: [...honest.rows as unknown[], ...honest.rows as unknown[]], rowCount: 2 })],
  ['two rows with a claimed count', honest => ({ ...honest, rows: [...honest.rows as unknown[], ...honest.rows as unknown[]] })],
  ['wrong row count', honest => ({ ...honest, rowCount: 0 })],
  ['extra field', honest => ({ ...honest, fields: [...honest.fields as unknown[], { name: 'extra' }] })],
  ['extra property', honest => ({ ...honest, rows: [{ ...(honest.rows as object[])[0], extra: null }] })],
  ['extra symbol property', honest => ({ ...honest, rows: [{ ...(honest.rows as object[])[0], [Symbol('extra')]: null }] })],
  ['extra column everywhere', honest => {
    const items = Object.values((honest.rows as object[])[0]!) as unknown[]; return reply([...items, null]);
  }],
  ['missing column everywhere', honest => {
    const items = Object.values((honest.rows as object[])[0]!) as unknown[]; return reply(items.slice(0, -1));
  }],
  ['missing field', honest => ({ ...honest, fields: (honest.fields as unknown[]).slice(0, -1) })],
  ['missing property', honest => {
    const entries = Object.entries((honest.rows as object[])[0]!); return { ...honest, rows: [Object.fromEntries(entries.slice(0, -1))] };
  }],
  ['repeated field', honest => {
    const fields = [...honest.fields as unknown[]]; fields[fields.length - 1] = fields[0]; return { ...honest, fields };
  }],
  ['renamed field', honest => {
    const fields = [...honest.fields as unknown[]]; fields[1] = { name: 'other' }; return { ...honest, fields };
  }],
  ['renamed property', honest => {
    const entries = Object.entries((honest.rows as object[])[0]!); entries[1]![0] = 'other'; return { ...honest, rows: [Object.fromEntries(entries)] };
  }],
  ['fields out of order', honest => ({ ...honest, fields: [...honest.fields as unknown[]].reverse() })],
  ['properties out of order', honest => ({ ...honest, rows: [Object.fromEntries(Object.entries((honest.rows as object[])[0]!).reverse())] })],
  ['row as array', honest => ({ ...honest, rows: [Object.values((honest.rows as object[])[0]!)] })],
];
const nonText: readonly unknown[] = [undefined, true, 0, 1n, Buffer.from('x'), ['x'], {}];

test('GROUPED-SETUP a whole empty transaction is exactly four statements with bound keys and values', async () => {
  const { pool, db } = setup(); let work = 0;
  await db.transaction(access, async () => { work++; });
  assert.equal(work, 1);
  assert.deepEqual(pool.statements, [
    { text: 'BEGIN', params: [] }, { text: preflightText, params: [...allKeys] }, { text: setText, params: setPairs }, { text: 'COMMIT', params: [] },
  ]);
  for (const text of pool.texts()) for (const secret of [...allKeys, ...values]) assert.equal(text.includes(secret), false);
  assert.equal(pool.releases.length, 1); assert.notEqual(pool.releases[0], true);
});

test('GROUPED-SETUP residue in any single key is refused, including keys outside the profile', async () => {
  assert.equal((written as readonly string[]).includes('app.k_portal'), false);
  for (const residual of allKeys) for (const content of [' ', '{}', id(9)]) {
    const { pool, db } = setup(); pool.settings.set(residual, content);
    await refused(pool, db, 'TENANT_SESSION_CONTEXT_PRESENT', 'preflight');
  }
});

test('GROUPED-SETUP a value read back differently is refused at every position', async () => {
  for (const index of written.keys()) for (const wrong of ['WRONG', '', null, values[(index + 1) % values.length]!]) {
    const { pool, db } = setup();
    pool.corrupt = (stage, honest) => stage === 'set' ? reply(values.map((value, at) => at === index ? wrong : value)) : honest;
    await refused(pool, db, 'TENANT_TRANSACTION_COMMAND_UNCONFIRMED', 'set');
  }
});

for (const stage of ['preflight', 'set'] as const) {
  test(`GROUPED-SETUP ${stage} refuses every malformed reply and discards the connection`, async () => {
    for (const [, corrupt] of shapes) {
      const { pool, db } = setup();
      pool.corrupt = (at, honest) => at === stage ? corrupt(honest) : honest;
      await refused(pool, db, 'TENANT_TRANSACTION_COMMAND_UNCONFIRMED', stage);
    }
  });

  test(`GROUPED-SETUP ${stage} refuses a non-text value at every position`, async () => {
    const width = stage === 'preflight' ? allKeys.length : written.length;
    for (let index = 0; index < width; index++) for (const value of nonText) {
      const { pool, db } = setup();
      pool.corrupt = (at, honest) => {
        if (at !== stage) return honest;
        const items = Object.values((honest.rows as object[])[0]!) as unknown[]; items[index] = value; return reply(items);
      };
      await refused(pool, db, 'TENANT_TRANSACTION_COMMAND_UNCONFIRMED', stage);
    }
  });

  test(`GROUPED-SETUP a connection lost before ${stage} stops that statement and is discarded`, async () => {
    const { pool, db } = setup(), lost = new Error('connection lost'); let work = 0;
    // Error arrives together with the PREVIOUS statement's successful reply.
    pool.before = (at, client, text) => { if (stage === 'preflight' ? text === 'BEGIN' : at === 'preflight') client.emit('error', lost); };
    await assert.rejects(db.transaction(access, async () => { work++; }));
    assert.equal(work, 0); assert.deepEqual(pool.releases, [true]);
    assert.equal(pool.statements.some(item => stageOf(item.text) === stage), false);
    assert.equal(pool.texts().includes('COMMIT'), false);
  });

  test(`GROUPED-SETUP a native failure of ${stage} keeps its identity and discards the connection`, async () => {
    const { pool, db } = setup(), native = new Error('native'); let work = 0;
    pool.before = at => { if (at === stage) throw native; };
    await assert.rejects(db.transaction(access, async () => { work++; }), reason => reason === native);
    assert.equal(work, 0); assert.deepEqual(pool.releases, [true]); assert.equal(pool.texts().at(-1), 'ROLLBACK');
  });
}

// Empty writes are unreachable here: defineRlsContext requires one value per profile.
test('GROUPED-SETUP a single value still uses one bound column', async () => {
  const { pool, db } = setup();
  await db.transaction({ profile: 'portal', principal: {} }, async () => undefined);
  assert.deepEqual(pool.statements.slice(1, 3), [{ text: preflightText, params: [...allKeys] },
    { text: 'SELECT pg_catalog.set_config($1, $2, true) AS c0', params: ['app.k_portal', "it's; $1 --"] }]);
  assert.equal(pool.statements.length, 4); assert.notEqual(pool.releases[0], true);
});

test('GROUPED-SETUP child context applies and restores with one verified statement each', async () => {
  const child = { profile: 'organization', principal: {} } as const;
  const { pool, db } = setup();
  await db.transaction(access, async tx => { await tx.withContext(child, async () => undefined); });
  const setters = pool.statements.filter(item => stageOf(item.text) === 'set');
  assert.equal(setters.length, 3); // root, child apply, parent restore
  for (const setter of setters) {
    assert.match(setter.text, /^SELECT pg_catalog\.set_config\(\$1, \$2, true\) AS c0(?:, pg_catalog\.set_config\(\$\d+, \$\d+, true\) AS c\d+)*$/);
    assert.equal(setter.text.match(/set_config\(/g)?.length, setter.params.length / 2);
  }
  for (const [index, key] of written.entries()) assert.equal(pool.settings.get(key), values[index]);

  for (const target of [2, 3]) {
    const attempt = setup(); let seen = 0;
    attempt.pool.corrupt = (stage, honest) => {
      if (stage !== 'set' || ++seen !== target) return honest;
      const items = Object.values((honest.rows as object[])[0]!) as unknown[]; items[items.length - 1] = 'WRONG'; return reply(items);
    };
    await assert.rejects(attempt.db.transaction(access, async tx => { await tx.withContext(child, async () => undefined); }),
      code('TENANT_TRANSACTION_COMMAND_UNCONFIRMED'));
    assert.deepEqual(attempt.pool.releases, [true]); assert.equal(attempt.pool.texts().includes('COMMIT'), false);
  }
});

// postgres.js: the same contract over RowList (array + command/count/columns).
const dialect = new PgDialect();
const rowList = (honest: Reply): unknown => {
  if (honest === undefined || Array.isArray(honest)) return honest;
  return Object.assign([...honest.rows as unknown[]], { command: honest.command, count: honest.rowCount, columns: honest.fields });
};
function native(corrupt?: (stage: Stage, honest: Reply) => unknown, residue: readonly string[] = []) {
  const statements: Statement[] = [];
  const tx = { async execute(query: SQL, mode: unknown): Promise<unknown> {
    assert.equal(mode, 'raw');
    const { sql: text, params } = dialect.sqlToQuery(query); statements.push({ text, params });
    const stage = stageOf(text); assert.ok(stage);
    const honest = reply(stage === 'preflight' ? params.map(key => residue.includes(String(key)) ? ' ' : null) : params.filter((_, index) => index % 2 === 1));
    return rowList((corrupt === undefined ? honest : corrupt(stage, honest)) as Reply);
  } };
  return { statements, tx: tx as unknown as Parameters<typeof configure>[0] };
}
const settings = written.map((settingKey, index) => ({ settingKey, value: values[index]! }));

test('GROUPED-SETUP postgres.js configures with exactly two statements and bound keys and values', async () => {
  const { tx, statements } = native(); await configure(tx, allKeys, settings);
  assert.deepEqual(statements, [{ text: preflightText, params: [...allKeys] }, { text: setText, params: setPairs }]);
});

test('GROUPED-SETUP postgres.js empty lists issue no statement', async () => {
  const empty = native(); await configure(empty.tx, [], []); assert.deepEqual(empty.statements, []);
  const onlyKeys = native(); await configure(onlyKeys.tx, allKeys, []); assert.deepEqual(onlyKeys.statements.map(item => item.text), [preflightText]);
});

test('GROUPED-SETUP postgres.js refuses residue in any key and a wrong value at any position', async () => {
  for (const key of allKeys) {
    const { tx, statements } = native(undefined, [key]);
    await assert.rejects(configure(tx, allKeys, settings), code('TENANT_SESSION_CONTEXT_PRESENT')); assert.equal(statements.length, 1);
  }
  for (const index of written.keys()) for (const wrong of ['WRONG', '', null]) {
    const { tx } = native((stage, honest) => stage === 'set' ? reply(values.map((value, at) => at === index ? wrong : value)) : honest);
    await assert.rejects(configure(tx, allKeys, settings), code('TENANT_TRANSACTION_COMMAND_UNCONFIRMED'));
  }
});

test('GROUPED-SETUP postgres.js refuses every malformed reply and non-text value in both statements', async () => {
  for (const stage of ['preflight', 'set'] as const) {
    const width = stage === 'preflight' ? allKeys.length : written.length;
    const faults = [...shapes.map(([, corrupt]) => corrupt), ...Array.from({ length: width }, (_, index) => nonText.map(value => (honest: Reply) => {
      const items = Object.values((honest.rows as object[])[0]!) as unknown[]; items[index] = value; return reply(items);
    })).flat()];
    for (const corrupt of faults) {
      const { tx, statements } = native((at, honest) => at === stage ? corrupt(honest) : honest);
      await assert.rejects(configure(tx, allKeys, settings), code('TENANT_TRANSACTION_COMMAND_UNCONFIRMED'));
      assert.equal(statements.length, stage === 'preflight' ? 1 : 2);
    }
  }
});

test('GROUPED-SETUP postgres.js never invokes row or column accessors at any position', () => {
  for (let index = 0; index < 3; index++) {
    let getters = 0;
    const accessor = (name: string) => ({ enumerable: true, configurable: true, get() { getters++; return name; } });
    const honest = reply(['A', 'B', 'C']);
    const badRow = Object.defineProperty((honest.rows as object[])[0]!, `c${index}`, accessor('A'));
    assert.throws(() => readContextAck(rowList({ ...honest, rows: [badRow] }), 3), code('TENANT_TRANSACTION_COMMAND_UNCONFIRMED'));
    const other = reply(['A', 'B', 'C']);
    Object.defineProperty((other.fields as object[])[index]!, 'name', accessor(`c${index}`));
    assert.throws(() => readContextAck(rowList(other), 3), code('TENANT_TRANSACTION_COMMAND_UNCONFIRMED'));
    assert.equal(getters, 0);
  }
});
