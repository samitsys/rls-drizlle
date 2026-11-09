import assert from 'node:assert/strict';
import { test } from 'node:test';
import postgres from 'postgres';
import { defineRelations } from 'drizzle-orm';
import { defineRlsContext } from '../src/index.js';
import { createPostgresJsTenantDatabase, createPostgresJsContextDatabase, PostgresJsAdapterError } from '../src/postgres-js/index.js';
import { readContextAck } from '../src/postgres-js/executor.js';
import { addReason, lifecycleReason } from '../src/postgres-js/errors.js';
import { createPostgresJsProgress024 } from './support/postgres-js-adapter-cases.js';

const relations = defineRelations({});

test('PJ04 progress: undefined presence, aggregate slot order, Object.is identity and cycles are projected without reasons', () => {
  const p = createPostgresJsProgress024();
  p.begin('transaction', 'PJ04-PRIMARY');
  const secondary = new Error('PRIVATE_SECONDARY');
  p.fail(undefined); p.fail(new AggregateError([undefined, secondary, undefined, secondary], 'PRIVATE_AGGREGATE'));
  const cycle: { cause?: unknown } = {}; cycle.cause = cycle;
  p.fail(cycle);
  const s = p.snapshot(), first = s.failures[0], aggregate = s.failures[1], cyclic = s.failures[2];
  assert(first && aggregate && cyclic);
  assert.equal(first.reason.kind, 'undefined'); assert.equal(first.role, 'body');
  assert.equal(aggregate.reason.aggregateCount, 4);
  const entries = aggregate.reason.errors;
  assert.deepEqual(entries.map(e => e.index), [0, 1, 2, 3]); assert(entries.every(e => e.present && !e.accessor));
  assert.equal(entries[0]?.reason?.identity, first.reason.identity);
  assert.equal(entries[0]?.reason?.identity, entries[2]?.reason?.identity);
  assert.equal(entries[1]?.reason?.identity, entries[3]?.reason?.identity);
  assert.notEqual(entries[0]?.reason?.identity, entries[1]?.reason?.identity);
  p.rejection(new AggregateError([undefined, secondary]), { value: undefined });
  p.rejection(new AggregateError([secondary, undefined]), { value: undefined });
  assert.equal(p.snapshot().rejections[0]?.expectedPresent, true);
  assert.equal(p.snapshot().rejections[0]?.firstSlotPresent, true);
  assert.equal(p.snapshot().rejections[0]?.firstSlotObjectIs, true);
  assert.equal(p.snapshot().rejections[1]?.firstSlotObjectIs, false);
  assert.equal(cyclic.reason.cause?.repeated, true); assert.equal(cyclic.reason.cause?.truncated, true);
  assert(!JSON.stringify(s).includes('PRIVATE_'));
});

test('PJ04 progress: descriptor-only error projection ignores getters, unknown codes, stacks and secret canaries', () => {
  const p = createPostgresJsProgress024(); let getters = 0;
  const secret = 'postgres://auth:PRIVATE_CANARY@host/query?password=PRIVATE_CANARY';
  const reason = Object.defineProperties({}, Object.fromEntries(['code', 'cause', 'errors', 'message', 'stack', 'actual', 'expected', 'operator'].map(key => [key,
    { get() { getters++; throw new Error(secret); } }])));
  p.fail(reason); p.fail({ code: secret, query: secret, params: [secret], password: secret, stack: secret });
  const actual = { code: '57014', message: secret };
  p.fail({ code: 'ERR_ASSERTION', operator: 'strictEqual', actual, expected: actual, message: secret });
  p.fail({ code: 'ERR_ASSERTION', operator: secret, actual: secret, expected: false });
  const s = p.snapshot();
  assert.equal(getters, 0); assert(!JSON.stringify(s).includes('PRIVATE_CANARY'));
  assert.equal(s.failures[0]?.reason.code, 'UNKNOWN'); assert.equal(s.failures[0]?.reason.causeAccessor, true);
  assert.equal(s.failures[1]?.reason.code, 'UNKNOWN');
  assert.equal(s.failures[2]?.reason.assertion.objectIs, true);
  assert.equal(s.failures[2]?.reason.assertion.actualReason?.code, '57014');
  assert.equal(s.failures[3]?.reason.assertion.objectIs, false);
  assert.equal(s.failures[3]?.reason.assertion.operator, 'UNKNOWN');
});

test('PJ04 progress: setup-before-case and partial cleanup retain failure provenance without inventing roots or drain', () => {
  const p = createPostgresJsProgress024();
  p.begin('fixture-setup', 'NONE'); p.fail(undefined, 'lane');
  const before = p.snapshot();
  assert.equal(before.rootsKnown, false); assert.equal(before.wiresKnown, false); assert.equal(before.factsKnown, false);
  assert.equal(before.failures[0]?.stage, 'fixture-setup'); assert.equal(before.failures[0]?.caseId, 'NONE');
  p.begin('fixture-cleanup'); p.fail(new Error('PRIVATE_CLEANUP'), 'cleanup');
  p.begin('unrecognized-sensitive-stage', 'unknown-sensitive-case');
  assert.equal(p.snapshot().stage, 'UNKNOWN'); assert.equal(p.snapshot().caseId, 'UNKNOWN');
  p.inventoryKnown(); p.root(1, 'PENDING');
  p.root(1, 'REJECTED', { connections: 1, opening: 0, idle: 0, leased: 1, waiting: 0 });
  p.wire(1, { acceptedPairs: 1, listenerListening: false });
  p.partial([{ id: 'PJ04-DATA' }], []); p.event('PJ04-WIRE-COMMIT-LOST-ACK', 'armed');
  const after = p.snapshot();
  assert.equal(after.failures.length, 2); assert.equal(after.failures[0]?.reason.kind, 'undefined');
  assert.equal(after.failures[1]?.role, 'cleanup'); assert.equal(after.roots.length, 1);
  assert.equal(after.roots[0]?.end, 'REJECTED'); assert.equal(after.roots[0]?.workSettlement, 'UNKNOWN');
  assert.equal(after.wires[0]?.livePairs, 'UNKNOWN'); assert.equal(after.wires[0]?.drain, 'UNKNOWN');
  assert.equal(after.adapterDrain, 'UNKNOWN'); assert.equal(after.status, 'PARTIAL_NOT_PASS');
  assert.equal(after.protocolWitnesses.length, 0); assert.equal(after.events.length, 1);
});

test('PJ04 progress: deep, wide, sparse, accessor and repeated failure projections are bounded and marked', () => {
  const p = createPostgresJsProgress024();
  let deep: unknown = undefined;
  for (let i = 0; i < 20; i++) deep = { cause: deep };
  p.fail(deep); p.fail(new AggregateError(Array.from({ length: 100 }, () => ({}))));
  const sparse: unknown[] = Array.from({ length: 3 }); delete sparse[0];
  let getters = 0; Object.defineProperty(sparse, '1', { get() { getters++; return 'PRIVATE_ARRAY'; } });
  p.fail({ errors: sparse });
  for (let i = 0; i < 100; i++) p.fail({ code: 'PRIVATE_UNKNOWN' });
  const s = p.snapshot();
  assert.equal(s.failures.length, 64); assert.equal(s.failureCount, 103); assert.equal(s.truncated, true);
  assert.equal(s.failures[0]?.reason.cause?.cause?.cause?.cause?.truncated, true);
  assert.equal(s.failures[1]?.reason.errors.length, 8); assert.equal(s.failures[1]?.reason.truncated, true);
  assert.equal(s.failures[2]?.reason.errors[0]?.present, false);
  assert.equal(s.failures[2]?.reason.errors[1]?.accessor, true); assert.equal(getters, 0);
  assert(!JSON.stringify(s).includes('PRIVATE_')); assert(JSON.stringify(s).length < 200000);
});
const code = (expected: string) => (reason: unknown) => typeof reason === 'object' && reason !== null && 'code' in reason && reason.code === expected;
const authority = { async authorize(access: { tenantId: string; principal: unknown }) {
  return access.principal === 'authenticated' ? { tenantId: access.tenantId } : null;
} };
const config = (sql: ReturnType<typeof postgres>) => ({ sql, relations, authorizer: authority,
  ownership: 'exclusive-consumer-owned-close-on-fault' as const, tenantIdType: 'text' as const, settingKey: 'app.tenant_id' });

test('PJ04-OWN claim tombstone crosses factories after shutdown without SQL', async () => {
  const sql = postgres({ host: '127.0.0.1', port: 1 });
  try {
    const db = createPostgresJsTenantDatabase(config(sql));
    assert(Object.isFrozen(db)); assert.equal(db.transaction, db.transaction); assert.equal(db.shutdown, db.shutdown);
    assert.throws(() => createPostgresJsTenantDatabase(config(sql)), code('POSTGRES_JS_SQL_ALREADY_CLAIMED'));
    await db.shutdown();
    const context = defineRlsContext({ dimensions: { tenant: { settingKey: 'app.tenant_id', type: 'text' } },
      profiles: { tenant: { allowed: ['tenant'], required: ['tenant'], empty: {} } } });
    assert.throws(() => createPostgresJsContextDatabase({ sql, relations, context,
      ownership: 'exclusive-consumer-owned-close-on-fault', authorizer: { async authorize() { return null; } } }), code('POSTGRES_JS_SQL_ALREADY_CLAIMED'));
    await assert.rejects(db.transaction({ tenantId: 'A', principal: 'authenticated' }, async () => 1), code('POSTGRES_JS_CLOSED'));
    assert.deepEqual(sql.stats, { connections: 0, opening: 0, idle: 0, leased: 0, waiting: 0 });
  } finally { await sql.end(); }
});

test('PJ04-AUTH deferred authorization resolving after shutdown cannot acquire', async () => {
  const sql = postgres({ host: '127.0.0.1', port: 1 });
  const authorized = Promise.withResolvers<{ tenantId: string }>();
  try {
    let callbacks = 0, authorizations = 0;
    const db = createPostgresJsTenantDatabase({ ...config(sql), authorizer: { authorize() { authorizations++; return authorized.promise; } } });
    const pending = db.transaction({ tenantId: 'A', principal: 'authenticated' }, async () => { callbacks++; });
    assert.equal(authorizations, 1); assert.equal(sql.stats.connections, 0);
    await db.shutdown(); authorized.resolve({ tenantId: 'A' });
    await assert.rejects(pending, code('POSTGRES_JS_CLOSED'));
    assert.equal(callbacks, 0); assert.equal(sql.stats.connections, 0);
  } finally { authorized.resolve({ tenantId: 'A' }); await sql.end(); }
});

test('PJ04-CAPTURE descriptors reject extras/getters/symbols without invocation', async () => {
  const sql = postgres({ host: '127.0.0.1', port: 1 });
  try {
    let invoked = 0;
    for (const bad of [Object.defineProperty({ ...config(sql) }, 'relations', { enumerable: true, get() { invoked++; return relations; } }),
      { ...config(sql), extra: true }, { ...config(sql), [Symbol('extra')]: true }]) {
      assert.throws(() => createPostgresJsTenantDatabase(bad), code('TENANT_CONFIG_INVALID'));
    }
    assert.equal(invoked, 0);
    const db = createPostgresJsTenantDatabase(config(sql));
    let callbacks = 0;
    await assert.rejects(db.transaction({ tenantId: 'A', principal: 'spoofed' }, async () => { callbacks++; }), code('TENANT_ACCESS_DENIED'));
    assert.equal(callbacks, 0); assert.equal(sql.stats.connections, 0); await db.shutdown();
  } finally { await sql.end(); }
});

test('PJ04-SETUP independent RowList ACK counterproofs reject wrong shape/count/value', () => {
  const rowList = (rows: unknown[], command = 'SELECT', count = 1) => Object.assign(rows, { command, count, columns: [{ name: 'tenant_context' }] });
  assert.equal(readContextAck(rowList([{ tenant_context: null }])), null);
  assert.equal(readContextAck(rowList([{ tenant_context: 'A' }])), 'A');
  class NativeShape extends Array<unknown> {
    get command() { return 'SELECT'; }
    get count() { return 1; }
    get columns() { return [{ name: 'tenant_context' }]; }
  }
  assert.equal(readContextAck(new NativeShape({ tenant_context: 'A' })), 'A');
  let getters = 0;
  const accessor = Object.defineProperty({}, 'tenant_context', { enumerable: true, get() { getters++; return 'A'; } });
  assert.throws(() => readContextAck(rowList([accessor])), code('TENANT_TRANSACTION_COMMAND_UNCONFIRMED'));
  assert.equal(getters, 0);
  for (const value of [null, [], [{ tenant_context: 'A' }], { rows: [{ tenant_context: 'A' }], command: 'SELECT', count: 1 },
    rowList([{ tenant_context: 'A' }], 'UPDATE'), rowList([{ tenant_context: 'A' }], 'SELECT', 2),
    rowList([{ tenant_context: true }]), rowList([{ tenant_context: 'A', extra: 1 }]), rowList([[{ tenant_context: 'A' }]]),
    Object.assign(rowList([{ tenant_context: 'A' }]), { columns: [{ name: 'tenant_context' }, { name: 'tenant_context' }] }),
    Object.assign(rowList([{ tenant_context: 'A' }]), { columns: [{ name: 'wrong' }] })]) {
    assert.throws(() => readContextAck(value), code('TENANT_TRANSACTION_COMMAND_UNCONFIRMED'));
  }
});

test('PJ04-PRIMARY identity and aggregate order include undefined without duplicates', () => {
  const reasons: unknown[] = []; const primary = new Error('primary');
  addReason(reasons, primary); addReason(reasons, undefined); addReason(reasons, primary); addReason(reasons, undefined);
  const result = lifecycleReason(reasons); assert(result instanceof AggregateError);
  assert.equal(result.message, 'Tenant transaction lifecycle failed.'); assert.deepEqual(result.errors, [primary, undefined]);
  assert.equal(lifecycleReason([undefined]), undefined);
  const error = new PostgresJsAdapterError('POSTGRES_JS_BUSY');
  assert.equal(error.message, 'Postgres.js adapter has an active operation.');
});

test('PJ04-OWN native Sql construction failure retains a cross-mode tombstone', async () => {
  const sql = postgres({ host: '127.0.0.1', port: 1 });
  try {
    const brokenRelations = new Proxy(relations, { ownKeys() { throw new Error('owned-relations-fault'); } });
    assert.throws(() => createPostgresJsTenantDatabase({ ...config(sql), relations: brokenRelations }), code('TENANT_CONFIG_INVALID'));
    assert.deepEqual(sql.stats, { connections: 0, opening: 0, idle: 0, leased: 0, waiting: 0 });
    assert.throws(() => createPostgresJsTenantDatabase(config(sql)), code('POSTGRES_JS_SQL_ALREADY_CLAIMED'));
  } finally { await sql.end(); }
});

test('PJ04-CAPTURE authorizer is bound and top-level replacement cannot change capture', async () => {
  const sql = postgres({ host: '127.0.0.1', port: 1 });
  try {
    const authorizer = { calls: 0, async authorize() { this.calls++; return null; } };
    const options = { ...config(sql), authorizer };
    const db = createPostgresJsTenantDatabase(options);
    options.authorizer = { calls: 0, async authorize() { throw new Error('replacement-must-not-run'); } };
    options.settingKey = 'pg.invalid';
    await assert.rejects(db.transaction({ tenantId: 'A', principal: {} }, async () => 1), code('TENANT_ACCESS_DENIED'));
    assert.equal(authorizer.calls, 1); assert.equal(sql.stats.connections, 0); await db.shutdown();
  } finally { await sql.end(); }
});

test('PJ04-AUTH contextual invalid/empty resolution never acquires a connection', async () => {
  const context = defineRlsContext({ dimensions: { tenant: { settingKey: 'app.tenant_id', type: 'text' }, accounts: { settingKey: 'app.accounts', type: 'uuid[]' } },
    profiles: { scoped: { allowed: ['tenant', 'accounts'], required: ['tenant', 'accounts'], empty: { accounts: 'deny' } } } });
  const sql = postgres({ host: '127.0.0.1', port: 1 });
  try {
    let callbacks = 0;
    const db = createPostgresJsContextDatabase({ sql, relations, context, ownership: 'exclusive-consumer-owned-close-on-fault',
      authorizer: { async authorize() { return { profile: 'scoped', values: { tenant: 'A', accounts: [] } }; } } });
    await assert.rejects(db.transaction({ profile: 'scoped', principal: {} }, async () => { callbacks++; }), code('CONTEXT_EMPTY_DENIED'));
    assert.equal(callbacks, 0); assert.equal(sql.stats.connections, 0); await db.shutdown();
  } finally { await sql.end(); }
});
