// Explicit pg-owned SQL corpus; native0 is scoped completion, never full G4 approval.
import assert from 'node:assert/strict';
import pg, { DatabaseError } from 'pg';
import type { Pool, PoolClient } from 'pg';
import { and, DrizzleQueryError, eq, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { createContextDatabase, createTenantDatabase } from '../src/drizzle/index.js';
import { assertContextScopeEqual, createContextRuntime } from '../src/context/index.js';
import type { TenantAuthorizer } from '../src/contracts.js';
import { TenancyError } from '../src/errors.js';
import { HarnessError, localDocker, PostgresFixture, safeCode, signalScope } from './support/postgres-harness.js';
import type { Docker, LocalDocker } from './support/postgres-harness.js';
import { executeRlsFixture, HOST_LIMITS, rlsBaseline, RLS_PROFILES, RLS_TENANTS } from './support/rls-fixture.js';
import type { RlsProfile, RlsRunResult, RlsWork } from './support/rls-fixture.js';
import { sqlTestSchema } from './support/sql-test-schema.js';
import { ContextFixtureAuthorizer, executeContextFixture, fixtureContext } from './support/context-fixture.js';
import type { ContextWork, ContextRunResult } from './support/context-fixture.js';
import { CONTEXT_IDS as ids, CONTEXT_KEYS } from './support/context-fixture-cases.js';
import * as contextSchema from './support/context-test-schema.js';
import { classifySqlCorpus } from './support/sql-corpus-completion.js';
import type { SqlCorpusSnapshot } from './support/sql-corpus-completion.js';
import { pgPreparedCases } from './support/pg-prepared-cases.js';
import type { PgPreparedEvidence } from './support/pg-prepared-cases.js';

const pgPreparedEvidence: PgPreparedEvidence[] = [];

const access = (tenantId: string) => ({ tenantId, principal: { subject: 'synthetic-verified-by-test' } });
const allow: TenantAuthorizer = { authorize: async request => ({ tenantId: request.tenantId }) };
interface CaseRecord { readonly id: string; readonly profile: string; readonly observed: 'assertions-completed'; }
const records: CaseRecord[] = [];
const pids: { lane: string; tenant: string; pid: number }[] = [];
const counts: { lane: string; created: number; acquire: number; release: number; removed: number; poolEnded: boolean; closeDeadline: boolean; endSettled: boolean; endRejected: boolean }[] = [];
const setterFaultEvidence: { preparedPid: number; replacementPid: number; authorizations: number; workCalls: number;
  unitAcquires: number; unitReleases: number; discardSignals: number; samePreparedClient: boolean;
  clientRemoves: number; clientEnds: number; nativeErrorMatched: boolean; sqlstate: string; oldBackendAbsent: boolean }[] = [];
const setterDiagnostics: { stage: string; rejectionSeen: boolean; nativeCode: string | null; captureFailed: boolean;
  counters: (typeof setterFaultEvidence)[number] }[] = [];
const discardEvidence: { caseId: string; profile: string; kind: 'dirty-same' | 'dirty-other' | 'work';
  acquires: number; releases: number; discardSignals: number; removes: number; ends: number; replacementDifferent: boolean }[] = [];
// A failed close is a residual, not permission for the outer helper to remove DB.
const unconfirmedPoolClosures = new Set<Pool>();
const contextResults: ContextRunResult[] = [];
const contextProofs: { id: string; environment: string; facts: Readonly<Record<string, number | boolean>> }[] = [];
const contextSerialMarkers = Object.freeze([
  'CTX015-HEALTHY-REUSE-PRINCIPAL-OPTIONAL', 'CTX015-CRUD-RAW-PREPARED-RELATIONS-NESTED-AUTH',
  'CTX015-SNAPSHOT-BEFORE-NATIVE-ACQUIRE', 'CTX015-DIRECT-LOCAL-ROLLBACK-SAME-PID',
  'CTX015-ERROR-DISCARD-REPLACEMENT-NOT-ROLLBACK-CLEAN-PROOF', 'CTX015-ALL-KEY-PREFLIGHT-SECOND-LAST-SETTER',
  'CTX022-RESOURCE-DATABASE-REAUTH-EQUALITY',
]);
const contextParallelMarker = 'CTX015-PARALLEL-CAUSAL-BARRIER';
const contextEnvironments = Object.freeze([
  Object.freeze({ selector: 'alpine186', tag: 'postgres:18.6-alpine' } as const),
  Object.freeze({ selector: 'debian186', tag: 'postgres:18.6-bookworm' } as const),
]);
const expectedContextMarkers = Object.freeze(contextEnvironments.flatMap(environment =>
  [...contextSerialMarkers, contextParallelMarker].map(id => `${environment.tag}:${id}`)));
const observedContextMarkers = () => contextProofs.map(proof => `${proof.environment}:${proof.id}`);
const contextFixtures: {
  environment: string; lane: 'serial' | 'parallel';
  dataset: { expectedRows: 10; baselineBefore: boolean; baselineAfter: boolean };
  absence: { containerId: string; networkId: string; containerAbsent: boolean; networkAbsent: boolean };
}[] = [];

function contextual(pool: Pool, authorizer = new ContextFixtureAuthorizer()) {
  return { authorizer, db: createContextDatabase({ pool, relations: contextSchema.contextRelations, context: fixtureContext, authorizer }) };
}
async function contextPid(pool: Pool): Promise<number> {
  const row = (await pool.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]; assert.ok(row); return row.pid;
}
async function contextClean(pool: Pool): Promise<void> {
  for (const key of CONTEXT_KEYS) {
    const result = await pool.query<{ value: string | null }>("SELECT NULLIF(pg_catalog.current_setting($1,true),'') AS value", [key]);
    assert.deepEqual(result.rows, [{ value: null }]);
  }
}
async function contextSemantics(context: ContextWork): Promise<void> {
  const { pool, fixture } = context, { db, authorizer } = contextual(pool), run = fixture.evidence.run;
  const { organizations, identities, accounts, children } = contextSchema;
  const a = { profile: 'organization' as const, principal: authorizer.principalA };
  const b = { profile: 'organization' as const, principal: authorizer.principalB };
  const before = await contextPid(pool); const pids: number[] = [];
  for (const [request, expected] of [[a, 1], [b, 2]] as const) await db.transaction(request, async tx => {
    assert.deepEqual(await tx.db.select({ id: organizations.id }).from(organizations), [{ id: expected }]);
    const pid = (await tx.db.execute<{ pid: number }>(sql`SELECT pg_backend_pid() AS pid`, 'objects'))[0]!.pid; pids.push(pid);
  });
  await db.transaction({ profile: 'identity', principal: authorizer.principalA }, async tx => {
    pids.push((await tx.db.execute<{ pid: number }>(sql`SELECT pg_backend_pid() AS pid`, 'objects'))[0]!.pid);
    assert.deepEqual(await tx.db.select({ id: identities.id }).from(identities), [{ id: 1 }]);
    assert.deepEqual(await tx.db.select().from(organizations), []); assert.deepEqual(await tx.db.select().from(accounts), []);
  });
  for (const candidates of [undefined, { accounts: [] }]) await db.transaction({ profile: 'optional_allow', principal: authorizer.principalA,
    ...(candidates === undefined ? {} : { candidates }) }, async tx => {
    pids.push((await tx.db.execute<{ pid: number }>(sql`SELECT pg_backend_pid() AS pid`, 'objects'))[0]!.pid);
    assert.deepEqual(await tx.db.select({ id: identities.id }).from(identities), [{ id: 1 }]);
    assert.deepEqual(await tx.db.select().from(accounts), []); assert.deepEqual(await tx.db.select().from(organizations), []);
  });
  await db.transaction({ profile: 'text', principal: authorizer.principalA }, async tx => {
    pids.push((await tx.db.execute<{ pid: number }>(sql`SELECT pg_backend_pid() AS pid`, 'objects'))[0]!.pid);
    assert.deepEqual(await tx.db.select({ id: contextSchema.organizationText.id }).from(contextSchema.organizationText), [{ id: 1 }]);
    assert.deepEqual(await tx.db.select().from(contextSchema.organizationText).where(eq(contextSchema.organizationText.organizationId, 'org_B')), []);
  });
  await contextClean(pool); const after = await contextPid(pool);
  assert.ok(pids.every(pid => pid === before)); assert.equal(after, before);
  contextProofs.push({ id: 'CTX015-HEALTHY-REUSE-PRINCIPAL-OPTIONAL', environment: fixture.evidence.image.tag,
    facts: { before, after, samePid: pids.every(pid => pid === before), units: pids.length } });

  let changed = false;
  try {
    await db.transaction(a, async tx => {
      assert.deepEqual(await tx.db.select({ id: organizations.id }).from(organizations).prepare('ctx015_orgs').execute(), [{ id: 1 }]);
      assert.deepEqual(await tx.db.execute<{ id: number }>(sql`SELECT id FROM ${organizations} WHERE organization_id=${ids.organizationB}::uuid`, 'objects'), []);
      const values = { organizationId: ids.organizationA, id: 90, value: `${run}_temp` };
      assert.deepEqual(await tx.db.insert(organizations).values(values).returning({ id: organizations.id }), [{ id: 90 }]);
      assert.deepEqual(await tx.db.insert(organizations).values(values).onConflictDoUpdate({ target: [organizations.organizationId, organizations.id], set: { value: `${run}_upsert` } })
        .returning({ value: organizations.value }), [{ value: `${run}_upsert` }]);
      assert.deepEqual(await tx.db.delete(organizations).where(eq(organizations.id, 90)).returning({ id: organizations.id }), [{ id: 90 }]);
      assert.deepEqual(await tx.db.update(organizations).set({ value: `${run}_updated_A` }).where(eq(organizations.id, 1)).returning({ id: organizations.id }), [{ id: 1 }]);
    }); changed = true; await fixture.oracleContext('after-crud');
    await sqlstate(() => db.transaction(a, async tx => { await tx.db.update(organizations).set({ organizationId: ids.organizationB }).where(eq(organizations.id, 1)); }), '42501');
    await sqlstate(() => db.transaction(a, async tx => { await tx.db.insert(organizations).values({ organizationId: ids.organizationB, id: 91, value: 'cross' }); }), '42501');
    const accountAccess = { profile: 'accounts_subject' as const, principal: authorizer.principalA };
    await db.transaction(accountAccess, async (tx, metadata) => {
      const parent = await tx.db.query.accounts.findMany({ with: { children: true } });
      assert.equal(parent.length, 1); assert.equal(parent[0]!.organizationId, ids.organizationA);
      assert.deepEqual(parent[0]!.children.map(row => row.id), [11]);
      assert.deepEqual(await tx.db.select({ id: children.id }).from(children), [{ id: 11 }]);
      const nestedFailure = new Error('CTX_CHILD');
      await assert.rejects(tx.transaction(async (child, childMetadata) => {
        assert.equal(childMetadata, metadata); assert.ok(Object.isFrozen(childMetadata.values.accounts));
        await child.db.update(accounts).set({ value: 'rolled-back-child' }); throw nestedFailure;
      }), error => error === nestedFailure);
      assert.equal((await tx.db.select().from(accounts))[0]!.value, `${run}_account_A`);
      await tx.transaction(async (child, childMetadata) => {
        assert.equal(childMetadata, metadata); await child.transaction(async (_grandchild, actual) => { assert.equal(actual, metadata); });
      });
    });
    await sqlstate(() => db.transaction(accountAccess, async tx => {
      await tx.db.update(accounts).set({ accountId: ids.accountB }).where(eq(accounts.id, 1));
    }), '42501');
    await sqlstate(() => db.transaction(accountAccess, async tx => {
      await tx.db.update(accounts).set({ subjectId: ids.subjectB }).where(eq(accounts.id, 1));
    }), '42501');
    const original = new Error('CTX_ROOT');
    await assert.rejects(db.transaction(a, async tx => { await tx.db.update(organizations).set({ value: 'rolled-back-root' }); throw original; }), error => error === original);
    await fixture.oracleContext('after-crud');
    await sqlstate(() => db.transaction(accountAccess, async tx => {
      // Same-org account with no matching composite parent still fails the FK.
      await tx.db.insert(children).values({ organizationId: ids.organizationA, subjectId: ids.subjectA, accountId: ids.accountA, id: 99, parentId: 999, value: 'fk' });
    }), '23503');
    await sqlstate(() => db.transaction(a, async tx => {
      await tx.db.insert(organizations).values({ organizationId: ids.organizationA, id: 92, value: `${run}_updated_A` });
    }), '23505');
  } finally {
    if (changed) await db.transaction(a, async tx => { await tx.db.update(organizations).set({ value: `${run}_organization_A` }).where(eq(organizations.id, 1)); });
  }
  await fixture.oracleContext('baseline');

  let acquired = 0, worked = 0; const onAcquire = () => { acquired++; }; pool.on('acquire', onAcquire);
  try {
    for (const [profile, candidates, expected] of [
      ['accounts_subject', { organization: ids.organizationB, accounts: [ids.accountA] }, 'CONTEXT_ACCESS_DENIED'],
      ['accounts_subject', { organization: ids.organizationA, accounts: [ids.accountB] }, 'CONTEXT_ACCESS_DENIED'],
      ['accounts_subject', { profile: 'identity' }, 'CONTEXT_ACCESS_DENIED'],
      ['accounts_subject', { accounts: [] }, 'CONTEXT_EMPTY_DENIED'],
      ['optional_deny', { accounts: [] }, 'CONTEXT_EMPTY_DENIED'],
    ] as const) await assert.rejects(db.transaction({ profile, principal: authorizer.principalA, candidates }, async () => { worked++; }), code(expected));
    await assert.rejects(db.transaction({ profile: 'identity', principal: { ...authorizer.principalA } }, async () => { worked++; }), code('CONTEXT_ACCESS_DENIED'));
    assert.equal(acquired, 0); assert.equal(worked, 0);
  } finally { pool.off('acquire', onAcquire); }
  contextProofs.push({ id: 'CTX015-CRUD-RAW-PREPARED-RELATIONS-NESTED-AUTH', environment: fixture.evidence.image.tag, facts: { completed: true } });
}

async function contextSnapshotAtAcquire(context: ContextWork): Promise<void> {
  const { pool } = context, held = await pool.connect(), original = pool.connect, own = Object.getOwnPropertyDescriptor(pool, 'connect');
  const queued = Promise.withResolvers<void>(); const accounts: string[] = [ids.accountA];
  const resolution: { profile: 'accounts_subject'; values: { organization: string; subject: string; accounts: string[] } } = {
    profile: 'accounts_subject', values: { organization: ids.organizationA, subject: ids.subjectA, accounts },
  };
  let released = false, pending: Promise<unknown> | undefined;
  Object.defineProperty(pool, 'connect', { configurable: true, writable: true, value: (...args: unknown[]) => {
    const result: unknown = Reflect.apply(original, pool, args); queued.resolve(); return result;
  } });
  try {
    const db = createContextDatabase({ pool, relations: contextSchema.contextRelations, context: fixtureContext,
      authorizer: { authorize: async () => resolution } });
    pending = db.transaction({ profile: 'accounts_subject', principal: {} }, async (tx, metadata) => {
      assert.equal(metadata.values.organization, ids.organizationA); assert.deepEqual(metadata.values.accounts, [ids.accountA]);
      assert.deepEqual(await tx.db.execute<{ value: string }>(sql`SELECT pg_catalog.current_setting('app.account_scope',true) AS value`, 'objects'), [{ value: `{${ids.accountA}}` }]);
      assert.deepEqual(await tx.db.select({ id: contextSchema.accounts.id }).from(contextSchema.accounts), [{ id: 1 }]);
    }); void pending.then(() => queued.resolve(), () => queued.resolve());
    await queued.promise; assert.equal(pool.waitingCount, 1);
    // The authorizer's mutable object is already captured, but native acquire is
    // causally blocked by OUR held max1 client. No sleeps or timing assumption.
    accounts.push(ids.accountB); resolution.values.organization = ids.organizationB;
    assert.equal(Object.isFrozen(accounts), false); held.release(); released = true;
    await pending;
  } finally {
    if (!released) held.release(); if (pending) await Promise.allSettled([pending]);
    if (own) Object.defineProperty(pool, 'connect', own); else Reflect.deleteProperty(pool, 'connect');
  }
  await context.fixture.oracleContext('baseline');
  contextProofs.push({ id: 'CTX015-SNAPSHOT-BEFORE-NATIVE-ACQUIRE', environment: context.fixture.evidence.image.tag, facts: { queued: true, unchangedSql: true } });
}

async function contextLocalRollback(context: ContextWork): Promise<void> {
  const client = await context.pool.connect(); let rolledBack = false;
  try {
    const before = (await client.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid;
    await client.query('BEGIN');
    const values = [`{${ids.accountA}}`, 'org_A', ids.organizationA, ids.subjectA];
    for (const [index, key] of CONTEXT_KEYS.entries()) await client.query('SELECT pg_catalog.set_config($1,$2,true)', [key, values[index]]);
    assert.deepEqual((await client.query<{ id: number }>('SELECT id FROM context_fixture.accounts')).rows, [{ id: 1 }]);
    await client.query('ROLLBACK'); rolledBack = true;
    for (const key of CONTEXT_KEYS) assert.deepEqual((await client.query("SELECT NULLIF(pg_catalog.current_setting($1,true),'') AS value", [key])).rows, [{ value: null }]);
    const after = (await client.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid;
    assert.equal(after, before);
    // Missing context may yield zero SELECT rows, not an exception. INSERT must
    // still be refused by the real policy, independently of product setup.
    assert.deepEqual((await client.query('SELECT id FROM context_fixture.identities')).rows, []);
    await client.query('BEGIN'); rolledBack = false;
    await sqlstate(() => client.query('INSERT INTO context_fixture.identities VALUES ($1,99,$2)', [ids.subjectA, 'must-not-write']), '42501');
    await client.query('ROLLBACK'); rolledBack = true;
    await client.query('BEGIN'); rolledBack = false;
    await client.query('SELECT pg_catalog.set_config($1,$2,true)', ['app.tenant_id', ids.organizationA]);
    await client.query('SELECT pg_catalog.set_config($1,$2,true)', ['app.user_id', ids.subjectA]);
    await client.query('SELECT pg_catalog.set_config($1,$2,true)', ['app.account_scope', '{}']);
    assert.deepEqual((await client.query('SELECT id FROM context_fixture.accounts')).rows, []);
    assert.deepEqual((await client.query("UPDATE context_fixture.accounts SET value='must-not-update' RETURNING id")).rows, []);
    assert.deepEqual((await client.query('DELETE FROM context_fixture.accounts RETURNING id')).rows, []);
    await sqlstate(() => client.query('INSERT INTO context_fixture.accounts VALUES ($1,$2,$3,99,$4)',
      [ids.organizationA, ids.subjectA, ids.accountA, 'must-not-write-empty']), '42501');
    await client.query('ROLLBACK'); rolledBack = true;
    assert.equal((await client.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid, before);
    contextProofs.push({ id: 'CTX015-DIRECT-LOCAL-ROLLBACK-SAME-PID', environment: context.fixture.evidence.image.tag, facts: { before, after, samePid: true } });
  } finally {
    try { if (!rolledBack) await client.query('ROLLBACK'); } finally { client.release(); }
  }
  await context.fixture.oracleContext('baseline');
}

async function contextSetupFaults(context: ContextWork): Promise<void> {
  const { pool, fixture } = context;
  const setterText = 'SELECT pg_catalog.set_config($1, $2, true) AS c0, pg_catalog.set_config($3, $4, true) AS c1, pg_catalog.set_config($5, $6, true) AS c2';
  // Sort by logical accounts/organization/organization_text/subject, NOT by GUC.
  const expectedKeys = ['app.account_scope', 'app.tenant_id', 'app.organization_text', 'app.user_id'];
  for (const residualKey of CONTEXT_KEYS) {
    const client = await pool.connect();
    try { await client.query('SELECT pg_catalog.set_config($1,$2,false)', [residualKey, residualKey === 'app.account_scope' ? '{}' : ' ']); }
    finally { client.release(); }
    const witness = armNativeDiscard(pool, client); let works = 0;
    try {
      const { db, authorizer } = contextual(pool);
      await assert.rejects(db.transaction({ profile: 'identity', principal: authorizer.principalA }, async () => { works++; }), code('TENANT_SESSION_CONTEXT_PRESENT'));
      await witness.wait(); assert.equal(works, 0);
    } finally { witness.dispose(); }
    await contextClean(pool);
  }
  for (const fault of ['command', 'rowcount', 'field', 'extra', 'rows'] as const) {
    const client = await pool.connect(), original = client.query, own = Object.getOwnPropertyDescriptor(client, 'query');
    let workCalls = 0, setters = 0;
    Object.defineProperty(client, 'query', { configurable: true, writable: true, value: (...args: unknown[]) => {
      const text = typeof args[0] === 'string' ? args[0] : '';
      if (text.includes('pg_catalog.set_config(')) setters++;
      const result: unknown = Reflect.apply(original, client, args);
      if (!text.includes('NULLIF(pg_catalog.current_setting')) return result;
      assert.ok(result instanceof Promise);
      // The LAST of the four generated columns is the corrupted one.
      return result.then(() => ({ command: fault === 'command' ? 'UPDATE' : 'SELECT', rowCount: fault === 'rowcount' ? 0 : 1,
        fields: [{ name: 'c0' }, { name: 'c1' }, { name: 'c2' }, { name: fault === 'field' ? 'other' : 'c3' }],
        rows: fault === 'rows' ? [] : [{ c0: null, c1: null, c2: null, c3: null, ...(fault === 'extra' ? { extra: 'extra' } : {}) }] }));
    } });
    client.release(); const witness = armNativeDiscard(pool, client);
    try {
      const { db, authorizer } = contextual(pool);
      await assert.rejects(db.transaction({ profile: 'identity', principal: authorizer.principalA }, async () => { workCalls++; }), code('TENANT_TRANSACTION_COMMAND_UNCONFIRMED'));
      await witness.wait(); assert.equal(workCalls, 0); assert.equal(setters, 0);
    } finally { witness.dispose(); if (own) Object.defineProperty(client, 'query', own); else Reflect.deleteProperty(client, 'query'); }
  }
  const faults = ['native-second', 'native-last', 'ack-second', 'ack-last', 'ack-command-last', 'ack-field-last', 'ack-rowcount-last', 'ack-extra-last', 'ack-rows-last'] as const;
  for (const fault of faults) {
    const client = await pool.connect(), original = client.query, own = Object.getOwnPropertyDescriptor(client, 'query');
    const events: { kind: string; keys?: readonly string[] }[] = []; let setters = 0, workCalls = 0;
    const target = fault.endsWith('second') ? 2 : 3; // 1-based position inside the single setter statement
    Object.defineProperty(client, 'query', { configurable: true, writable: true, value: (...args: unknown[]) => {
      const text = typeof args[0] === 'string' ? args[0] : undefined;
      const values = Array.isArray(args[1]) ? args[1] as unknown[] : [];
      const setter = text === setterText;
      if (text?.includes('NULLIF(pg_catalog.current_setting')) events.push({ kind: 'preflight', keys: values.map(String) });
      else if (setter) { setters++; events.push({ kind: 'setter', keys: values.filter((_, index) => index % 2 === 0).map(String) }); }
      else if (text) events.push({ kind: text });
      // Real SQL error raised while evaluating exactly the targeted column.
      if (setter && fault.startsWith('native')) return Reflect.apply(original, client, [setterText.replace(`$${target * 2},`, `(1/0)::text || $${target * 2},`), values]);
      const result: unknown = Reflect.apply(original, client, args);
      if (setter && fault.startsWith('ack')) {
        assert.ok(result instanceof Promise);
        // Await REAL LOCAL setter, then corrupt only its protocol reply. This is
        // an ACK seam, not evidence PostgreSQL spontaneously returns bad ACKs.
        const wrong = fault === 'ack-second' || fault === 'ack-last';
        const read = [1, 2, 3].map(position => wrong && position === target ? 'WRONG_ACK' : String(values[position * 2 - 1]));
        return result.then(() => ({ command: fault === 'ack-command-last' ? 'UPDATE' : 'SELECT',
          rowCount: fault === 'ack-rowcount-last' ? 0 : 1,
          fields: [{ name: 'c0' }, { name: 'c1' }, { name: fault === 'ack-field-last' ? 'other' : 'c2' }],
          rows: fault === 'ack-rows-last' ? [] : [{ c0: read[0], c1: read[1], c2: read[2],
            ...(fault === 'ack-extra-last' ? { extra: 'extra' } : {}) }] }));
      }
      return result;
    } });
    client.release(); const witness = armNativeDiscard(pool, client);
    try {
      const { db, authorizer } = contextual(pool);
      const operation = () => db.transaction({ profile: 'accounts_subject', principal: authorizer.principalA }, async () => { workCalls++; });
      if (fault.startsWith('native')) await sqlstate(operation, '22012');
      else await assert.rejects(operation(), code('TENANT_TRANSACTION_COMMAND_UNCONFIRMED'));
      await witness.wait(); assert.equal(workCalls, 0); assert.equal(setters, 1);
      assert.deepEqual(events.filter(event => event.kind === 'preflight').map(event => event.keys), [expectedKeys]);
      assert.deepEqual(events.filter(event => event.kind === 'setter').map(event => event.keys), [['app.account_scope', 'app.tenant_id', 'app.user_id']]);
      assert.equal(events.findIndex(event => event.kind === 'setter'), 2); // BEGIN + one preflight of all4 keys
      assert.equal(events.filter(event => event.kind === 'ROLLBACK').length, 1);
      assert.equal(events.some(event => event.kind === 'COMMIT'), false);
    } finally {
      witness.dispose(); if (own) Object.defineProperty(client, 'query', own); else Reflect.deleteProperty(client, 'query');
    }
    await contextClean(pool); await fixture.oracleContext('baseline');
  }
  const { db, authorizer } = contextual(pool), before = await contextPid(pool); const witness = armNativeDiscard(pool, undefined);
  try {
    await sqlstate(() => db.transaction({ profile: 'identity', principal: authorizer.principalA }, async tx => { await tx.db.execute(sql`SELECT 1/0`); }), '22012');
    await witness.wait(); const after = await contextPid(pool); assert.notEqual(after, before);
    contextProofs.push({ id: 'CTX015-ERROR-DISCARD-REPLACEMENT-NOT-ROLLBACK-CLEAN-PROOF', environment: fixture.evidence.image.tag, facts: { before, after, differentPid: true } });
  } finally { witness.dispose(); }
  contextProofs.push({ id: 'CTX015-ALL-KEY-PREFLIGHT-SECOND-LAST-SETTER', environment: fixture.evidence.image.tag, facts: { residualKeys: 4, faultCases: faults.length, zeroWork: true } });
}

async function contextParallel(context: ContextWork): Promise<void> {
  const { db, authorizer } = contextual(context.pool), both = Promise.withResolvers<void>(), release = Promise.withResolvers<void>();
  let entered = 0; const backend = new Set<number>();
  const operations = [authorizer.principalA, authorizer.principalB].map((principal, index) => db.transaction({ profile: 'accounts_subject', principal }, async tx => {
    try {
      backend.add((await tx.db.execute<{ pid: number }>(sql`SELECT pg_backend_pid() AS pid`, 'objects'))[0]!.pid);
      if (++entered === 2) both.resolve(); await release.promise;
      const rows = await tx.db.select().from(contextSchema.accounts); assert.equal(rows.length, 1);
      assert.equal(rows[0]!.organizationId, index === 0 ? ids.organizationA : ids.organizationB);
      assert.equal(rows[0]!.subjectId, index === 0 ? ids.subjectA : ids.subjectB);
      assert.equal(rows[0]!.accountId, index === 0 ? ids.accountA : ids.accountB);
    } finally { both.resolve(); }
  }));
  const observed = Promise.allSettled(operations); // observe failures immediately, unblock in finally
  for (const operation of operations) void operation.then(() => both.resolve(), () => both.resolve());
  let failure: { reason: unknown } | undefined;
  try { await both.promise; assert.equal(entered, 2); assert.equal(backend.size, 2); }
  catch (reason) { failure = { reason }; }
  finally { release.resolve(); }
  const outcomes = await observed;
  if (failure) throw failure.reason;
  for (const result of outcomes) if (result.status === 'rejected') throw result.reason;
  await context.fixture.oracleContext('baseline');
  contextProofs.push({ id: 'CTX015-PARALLEL-CAUSAL-BARRIER', environment: context.fixture.evidence.image.tag, facts: { entered, distinctPids: backend.size } });
}

/** Independent runtime and DB authorization; equality precedes protected SQL. */
async function contextResourceComposition(context: ContextWork): Promise<void> {
  const authority = new ContextFixtureAuthorizer();
  const resource = createContextRuntime({ context: fixtureContext, authorizer: authority });
  let databaseAuthorizations = 0, protectedQueries = 0, databaseCallbacks = 0;
  const database = createContextDatabase({ pool: context.pool, relations: contextSchema.contextRelations, context: fixtureContext,
    authorizer: { authorize: async request => { databaseAuthorizations++; return authority.authorize(request); } } });
  for (const [principal, id] of [[authority.principalA, 1], [authority.principalB, 2]] as const) {
    const request = { profile: 'organization' as const, principal };
    const result = await resource.run(request, async resourceScope => database.transaction(request, async (tx, databaseScope) => {
      databaseCallbacks++;
      assertContextScopeEqual(fixtureContext, resourceScope, databaseScope);
      protectedQueries++;
      return tx.db.select({ id: contextSchema.organizations.id }).from(contextSchema.organizations);
    }));
    assert.deepEqual(result, [{ id }]);
  }
  assert.equal(databaseAuthorizations, 2); assert.equal(databaseCallbacks, 2); assert.equal(protectedQueries, 2);
  // Causal barriers put the authority change AFTER the resource snapshot and
  // DURING the independently awaited DB authorizer. No timer/race assumptions.
  let mismatches = 0, revocations = 0;
  for (const mode of ['changed', 'revoked'] as const) {
    const entered = Promise.withResolvers<void>(), release = Promise.withResolvers<void>();
    let permitted = true;
    let principal: typeof authority.principalA | typeof authority.principalB = authority.principalA;
    let callbacks = 0, queries = 0;
    const changingDatabase = createContextDatabase({ pool: context.pool, relations: contextSchema.contextRelations, context: fixtureContext,
      authorizer: { authorize: async request => {
        databaseAuthorizations++; entered.resolve(); await release.promise;
        if (!permitted) return null;
        return authority.authorize({ profile: request.profile, principal });
      } } });
    const request = { profile: 'organization' as const, principal: authority.principalA };
    const operation = resource.run(request, async resourceScope => changingDatabase.transaction(request, async (tx, databaseScope) => {
      callbacks++;
      assertContextScopeEqual(fixtureContext, resourceScope, databaseScope);
      // Even a write cannot be reached or persisted under the stale resource
      // scope; the fixture's independent admin oracle checks the full dataset.
      queries++;
      await tx.db.update(contextSchema.organizations).set({ value: 'must-not-write-stale-scope' });
    }));
    const rejected = assert.rejects(operation, code(mode === 'changed' ? 'CONTEXT_SCOPE_MISMATCH' : 'CONTEXT_ACCESS_DENIED'));
    // Observe the assertion immediately while the DB authorizer is suspended.
    void rejected.catch(() => entered.resolve());
    try {
      await entered.promise;
      assert.equal(callbacks, 0); assert.equal(queries, 0);
      if (mode === 'changed') principal = authority.principalB;
      else permitted = false;
    } finally { release.resolve(); await rejected; }
    assert.equal(queries, 0); assert.equal(callbacks, mode === 'changed' ? 1 : 0);
    if (mode === 'changed') mismatches++; else revocations++;
    await contextClean(context.pool); await context.fixture.oracleContext('baseline');
  }
  assert.equal(databaseAuthorizations, 4);
  assert.equal(protectedQueries, 2); assert.equal(mismatches, 1); assert.equal(revocations, 1);
  contextProofs.push({ id: 'CTX022-RESOURCE-DATABASE-REAUTH-EQUALITY', environment: context.fixture.evidence.image.tag,
    facts: { databaseAuthorizations, protectedQueries, mismatches, revocations, deniedProtectedQueries: 0, completed: true } });
}

async function contextMatrix(local: LocalDocker, signal: AbortSignal): Promise<void> {
  for (const environment of contextEnvironments) for (const lane of ['serial', 'parallel'] as const) {
    if (signal.aborted) throw new HarnessError('CANCELLED');
    const fixture = new PostgresFixture(local.docker, signal, { environment: environment.selector });
    const dataset = { expectedRows: 10 as const, baselineBefore: false, baselineAfter: false };
    const result = await executeContextFixture(fixture, lane, async context => {
      await fixture.oracleContext('baseline'); dataset.baselineBefore = true;
      if (lane === 'parallel') await contextParallel(context);
      else { await contextSemantics(context); await contextSnapshotAtAcquire(context); await contextLocalRollback(context); await contextSetupFaults(context); await contextResourceComposition(context); }
      await fixture.oracleContext('baseline'); dataset.baselineAfter = true;
    }); contextResults.push(result);
    const absence = { containerId: result.evidence.container, networkId: result.evidence.network, containerAbsent: false, networkAbsent: false };
    contextFixtures.push({ environment: environment.tag, lane, dataset, absence });
    // Independent read-only absence witnesses use only IDs of this fixture.
    // Never remove/adopt a target here; the fixture remains the cleanup owner.
    for (const [kind, id] of [['container', absence.containerId], ['network', absence.networkId]] as const) {
      assert.match(id, /^[a-f0-9]{64}$/);
      const response = await local.docker.call({ phase: 'context015-independent-absence', args: [kind, 'ls', '--no-trunc',
        ...(kind === 'container' ? ['--all'] : []), '--filter', `id=${id}`, '--format', '{{.ID}}'] });
      const absent = response.exit === 0 && response.stdout.trim() === '';
      if (kind === 'container') absence.containerAbsent = absent; else absence.networkAbsent = absent;
      assert.equal(absent, true);
    }
    assert.equal(result.ok, true); assert.equal(result.host.roleVerified, true); assert.equal(result.host.ended, true);
    assert.equal(result.primary, undefined); assert.equal(result.poolCleanupError, undefined); assert.equal(result.cleanupError, undefined);
    assert.equal(result.evidence.image.tag, environment.tag); assert.equal(result.evidence.oracleRows, dataset.expectedRows);
    assert.equal(dataset.baselineBefore, true); assert.equal(dataset.baselineAfter, true);
    assert.equal(result.host.created, result.host.removed); assert.equal(result.host.acquired, result.host.released); assert.equal(result.host.errors, 0);
    assert.deepEqual(result.evidence.cleanup, { containerAbsent: true, networkAbsent: true });
    const expected = lane === 'serial' ? contextSerialMarkers : [contextParallelMarker];
    assert.deepEqual(contextProofs.filter(proof => proof.environment === environment.tag && expected.includes(proof.id)).map(proof => proof.id).sort(), [...expected].sort());
    if (signal.aborted) throw new HarnessError('CANCELLED');
  }
  assert.equal(contextResults.length, 4); assert.equal(contextFixtures.length, 4);
  assert.equal(new Set(contextFixtures.map(fixture => fixture.absence.containerId)).size, 4);
  assert.equal(new Set(contextFixtures.map(fixture => fixture.absence.networkId)).size, 4);
  assert.deepEqual(observedContextMarkers().sort(), [...expectedContextMarkers].sort());
}
// Historical native-lane snapshot, not executions performed by this SQL command.
const blocked = [
  { id: 'PG-OWNED-NATIVE-FAULTS', status: 'NATIVE_PROOF_PENDING', reason: 'Pg-owned child requires independently reviewed/admitted existing parent transport; generic controls and old native PASS do not prove this implementation.' },
  { id: 'NATIVE-AC3-ROLLBACK', status: 'NATIVE_PROOF_PENDING', reason: 'Root/savepoint SQL errors, real secondary identities and uncertain COMMIT require the new product child and independent native execution; AC3 is not waived.' },
  { id: 'AC6-SIGNAL-PRODUCT', status: 'SPECIFIED_PENDING', reason: 'Fresh-emission selective runner and product-signal subprocess regression require 009/010 Done, QA-A acceptance and apply authorization.' },
];
function done(id: string, profile: RlsProfile): void { records.push({ id, profile: profile.name, observed: 'assertions-completed' }); }
function code(expected: string) {
  return (error: unknown): boolean => {
    assert.ok(error instanceof TenancyError); assert.equal(error.code, expected); return true;
  };
}
async function sqlstate(work: () => Promise<unknown>, expected: string): Promise<void> {
  await assert.rejects(work, error => {
    const native = error instanceof DrizzleQueryError ? error.cause : error;
    assert.ok(typeof native === 'object' && native !== null && 'code' in native);
    assert.equal(native.code, expected); return true;
  });
}
function database(pool: Pool, profile: RlsProfile, authorizer = allow) {
  const schema = sqlTestSchema(profile);
  return { ...schema, db: createTenantDatabase({ pool, relations: schema.relations, authorizer,
    tenantIdType: profile.type, settingKey: profile.key }) };
}

// Native public-event witness for ONE unit/client, armed before its acquisition.
// It never queries, releases, ends or resets a client to manufacture disposal.
function armNativeDiscard(pool: Pool, expectedClient: PoolClient | undefined) {
  const state: { client: PoolClient | undefined; acquires: number; releases: number; discardSignals: number; removes: number; ends: number } = {
    client: undefined, acquires: 0, releases: 0, discardSignals: 0, removes: 0, ends: 0,
  };
  const disposed = Promise.withResolvers<void>();
  const ready = () => { if (state.removes === 1 && state.ends === 1) disposed.resolve(); };
  const onEnd = () => { state.ends++; ready(); };
  const onAcquire = (client: PoolClient) => {
    state.acquires++;
    if (!state.client) { state.client = client; client.once('end', onEnd); }
  };
  const onRelease = (reason: unknown, client: PoolClient) => {
    if (client === state.client) { state.releases++; if (reason === true) state.discardSignals++; }
  };
  const onRemove = (client: PoolClient) => { if (client === state.client) { state.removes++; ready(); } };
  pool.on('acquire', onAcquire); pool.on('release', onRelease); pool.on('remove', onRemove);
  return {
    async wait() {
      const client = state.client; assert.ok(client); assert.equal(state.acquires, 1);
      if (expectedClient !== undefined) assert.equal(client, expectedClient);
      assert.equal(state.releases, 1);
      // Independent anti-eviction oracle: normal release(undefined), even followed
      // by idle/lifetime/maxUses removal, cannot produce this literal true signal.
      assert.equal(state.discardSignals, 1);
      let deadline = false;
      const timer = setTimeout(() => { deadline = true; disposed.resolve(); }, HOST_LIMITS.closeMs);
      try { await disposed.promise; if (deadline) throw new HarnessError('PG_CLOSE_DEADLINE'); }
      finally { clearTimeout(timer); }
      assert.equal(state.removes, 1); assert.equal(state.ends, 1);
      return { client, acquires: state.acquires, releases: state.releases,
        discardSignals: state.discardSignals, removes: state.removes, ends: state.ends };
    },
    dispose() {
      pool.off('acquire', onAcquire); pool.off('release', onRelease); pool.off('remove', onRemove);
      state.client?.off('end', onEnd);
    },
  };
}

// Subpools are fixture-owned, direct runtime login, never generic DSN/admin access.
async function ownedPool(context: RlsWork, max: 1 | 2, label: string, work: (pool: Pool) => Promise<void>): Promise<void> {
  const endpoint = await context.fixture.endpoint();
  const pool = new pg.Pool({ ...endpoint, ssl: false, max, connectionTimeoutMillis: HOST_LIMITS.connectionMs,
    idleTimeoutMillis: 0, query_timeout: HOST_LIMITS.queryMs, statement_timeout: HOST_LIMITS.statementMs,
    lock_timeout: 2_000, idle_in_transaction_session_timeout: 3_000,
    application_name: 'rls-private-011', client_encoding: 'UTF8', options: '-c search_path=pg_catalog' });
  const connected = new Set<PoolClient>();
  unconfirmedPoolClosures.add(pool);
  // Each event replaces the notification. Readiness always uses current state;
  // an earlier discard-to-empty cannot fulfill a later generation's shutdown.
  let changed = Promise.withResolvers<void>();
  const notify = () => {
    const previous = changed;
    changed = Promise.withResolvers<void>();
    previous.resolve();
  };
  const evidence = { lane: label, created: 0, acquire: 0, release: 0, removed: 0, poolEnded: false, closeDeadline: false, endSettled: false, endRejected: false };
  counts.push(evidence);
  let driverErrors = 0, failed = false, primary: unknown;
  pool.on('error', () => { driverErrors++; });
  pool.on('connect', client => {
    connected.add(client); evidence.created++;
    client.on('error', () => { driverErrors++; }); notify();
  });
  pool.on('acquire', () => { evidence.acquire++; notify(); });
  pool.on('release', () => { evidence.release++; notify(); });
  pool.on('remove', client => { connected.delete(client); evidence.removed++; notify(); });
  try {
    assert.equal(context.signal.aborted, false);
    const role = await pool.query<{ session: string; current: string; super: boolean; bypass: boolean; memberships: number }>(
      `SELECT session_user AS session,current_user AS current,r.rolsuper AS super,r.rolbypassrls AS bypass,
       (SELECT count(*)::int FROM pg_auth_members WHERE member=r.oid) AS memberships FROM pg_roles r WHERE rolname=current_user`);
    assert.deepEqual(role.rows, [{ session: 'fixture_app', current: 'fixture_app', super: false, bypass: false, memberships: 0 }]);
    await work(pool);
  } catch (error) { failed = true; primary = error; }
  const cleanup: unknown[] = [];
  // All work must already be awaited. Pool.end settlement alone is insufficient:
  // every connection generation must have emitted remove, and leases must balance.
  // On deadline/rejection retain the residual guard; do not claim socket closure
  // or permit Docker removal. The end rejection handler remains attached even
  // when the bounded wait fails, without a global unhandled-rejection handler.
  let timer: NodeJS.Timeout | undefined;
  const shutdown: { endSettled: boolean; endFailure: { reason: unknown } | undefined } = {
    endSettled: false, endFailure: undefined,
  };
  const terminal = () => shutdown.endSettled && shutdown.endFailure === undefined
    && connected.size === 0 && evidence.created === evidence.removed
    && evidence.acquire === evidence.release && pool.totalCount === 0 && pool.waitingCount === 0;
  try {
    timer = setTimeout(() => {
      evidence.closeDeadline = true; notify();
    }, HOST_LIMITS.closeMs);
    const ending = pool.end().then(() => {
      shutdown.endSettled = true; evidence.endSettled = true; notify();
    }, reason => {
      shutdown.endSettled = true; shutdown.endFailure = { reason };
      evidence.endSettled = true; evidence.endRejected = true; notify();
    });
    for (;;) {
      if (shutdown.endFailure) throw shutdown.endFailure.reason;
      if (evidence.closeDeadline) throw new HarnessError('PG_CLOSE_DEADLINE');
      if (terminal()) break;
      await changed.promise;
    }
    await ending;
    if (evidence.closeDeadline) throw new HarnessError('PG_CLOSE_DEADLINE');
    assert.ok(terminal());
    evidence.poolEnded = true;
    unconfirmedPoolClosures.delete(pool);
    assert.equal(driverErrors, 0);
  } catch (error) { cleanup.push(error); }
  finally { if (timer) clearTimeout(timer); }
  if (failed && cleanup.length) throw new AggregateError([primary, ...cleanup], 'SQL lane and cleanup failed');
  if (failed) throw primary;
  if (cleanup.length) throw new AggregateError(cleanup, 'SQL cleanup failed');
}

async function authorization(context: RlsWork, profile: RlsProfile): Promise<void> {
  await ownedPool(context, 1, 'authorization', async pool => {
    let authorizations = 0, works = 0, acquisitions = 0;
    const acquired = () => { acquisitions++; };
    pool.on('acquire', acquired);
    try {
      const entered = Promise.withResolvers<void>(), resume = Promise.withResolvers<void>();
      const options = { pool, relations: sqlTestSchema(profile).relations, authorizer: { authorize: async () => {
        authorizations++; entered.resolve(); await resume.promise; return { tenantId: 'A' };
      } }, tenantIdType: profile.type, settingKey: profile.key };
      for (const settingKey of ['', 'APP.tenant_id', ' app.tenant_id', 'app.tenant_id ', 'app.tenant_id\n', 'tenant_id', 'app.x;select', 'app.x.y']) {
        assert.throws(() => createTenantDatabase({ ...options, settingKey }), code('TENANT_CONFIG_INVALID'));
      }
      // Malformed JS caller boundaries are deliberately untyped, not fake ORM types.
      for (const invalid of [undefined, null, {}, { ...options, settingKey: undefined }, { ...options, settingKey: null },
        { ...options, cache: {} }, { ...options, logger: {} }, { ...options, db: {} }, { ...options, control: {} }]) {
        assert.throws(() => Reflect.apply(createTenantDatabase, undefined, [invalid]), code('TENANT_CONFIG_INVALID'));
      }
      assert.equal(acquisitions, 0); assert.equal(authorizations, 0);
      const db = createTenantDatabase(options);
      const pending = db.transaction(access('claimed-not-A'), async (tx, metadata) => {
        works++; assert.deepEqual(metadata, { tenantId: 'A' }); assert.equal(Object.isFrozen(metadata), true);
        assert.equal(Reflect.set(metadata, 'tenantId', 'B'), false);
        const setting = await tx.db.execute<{ tenant: string }>(sql`select pg_catalog.current_setting(${profile.key},true) as tenant`, 'objects');
        assert.deepEqual(setting, [{ tenant: 'A' }]);
      });
      try {
        await entered.promise;
        assert.equal(works, 0); assert.equal(acquisitions, 0); assert.equal(pool.waitingCount, 0);
        const mutableOptions: { settingKey: string } = options;
        mutableOptions.settingKey = 'app.changed_after_factory';
        assert.equal(Object.isFrozen(options), false); assert.equal(Object.isFrozen(options.authorizer), false);
      } finally { resume.resolve(); await pending; }
      assert.equal(authorizations, 1); assert.equal(works, 1); assert.equal(acquisitions, 1);
      done('AUTH01-AWAIT-CANONICAL', profile);
      for (const [authorizer, expected] of [
        [{ authorize: async () => null }, 'TENANT_ACCESS_DENIED'],
        [{ authorize: async () => ({ tenantId: '' }) }, 'TENANT_RESOLUTION_INVALID'],
      ] satisfies readonly (readonly [TenantAuthorizer, string])[]) {
        const { db: rejected } = database(pool, profile, authorizer);
        const before: number = acquisitions;
        await assert.rejects(rejected.transaction(access('B'), async () => { works++; }), code(expected));
        assert.equal(acquisitions, before); assert.equal(works, 1);
      }
      const original = new Error('authorization-only');
      const { db: failed } = database(pool, profile, { authorize: async () => { throw original; } });
      const before = acquisitions;
      await assert.rejects(failed.transaction(access('A'), async () => { works++; }), error => error === original);
      for (const input of [{ tenantId: '', principal: {} }, { tenantId: 'A', principal: null }]) {
        await assert.rejects(db.transaction(input, async () => { works++; }), code('TENANT_ACCESS_REQUIRED'));
      }
      assert.equal(acquisitions, before); assert.equal(works, 1);
      done('AUTH02-REJECT-NO-LEASE', profile);
      for (const tenantId of ['Acme North-Á', "A' ; select"]) {
        const { db: exact } = database(pool, profile, { authorize: async () => ({ tenantId }) });
        await exact.transaction(access('candidate'), async tx => {
          assert.deepEqual(await tx.db.execute<{ tenant: string }>(sql`select pg_catalog.current_setting(${profile.key},true) as tenant`, 'objects'), [{ tenant: tenantId }]);
        });
      }
      done('AUTH03-TEXT-EXACT-BOUND-VALUE', profile);
      const { db: recursive } = database(pool, profile, { authorize: async () => {
        const acquiredBefore = acquisitions;
        for (const id of ['A', 'B']) await assert.rejects(recursive.transaction(access(id), async () => assert.fail('reentrant')), code('TENANT_TRANSACTION_REENTRY'));
        assert.equal(acquisitions, acquiredBefore); return { tenantId: 'A' };
      } });
      await recursive.transaction(access('A'), async () => undefined);
      const { db: scoped } = database(pool, profile);
      await scoped.transaction(access('A'), async () => {
        const acquiredBefore = acquisitions;
        for (const id of ['A', 'B']) await assert.rejects(scoped.transaction(access(id), async () => assert.fail('reentrant')), code('TENANT_TRANSACTION_REENTRY'));
        assert.equal(acquisitions, acquiredBefore);
      });
      const lateGate = Promise.withResolvers<void>();
      let late: Promise<unknown> = Promise.resolve();
      await scoped.transaction(access('A'), async () => {
        late = lateGate.promise.then(() => scoped.transaction(access('B'), async () => assert.fail('closed')));
        // Attach a handler immediately; the assertion below still inspects rejection.
        void late.catch(() => undefined);
      });
      const acquiredBefore = acquisitions;
      lateGate.resolve(); await assert.rejects(late, code('TENANT_SCOPE_CLOSED'));
      assert.equal(acquisitions, acquiredBefore);
      done('CTX02-03-REENTRY-CLOSED', profile);
    } finally { pool.off('acquire', acquired); }
  });
  await context.fixture.oracleRls();
}

// AUTHORED_RUNTIME_PENDING: source expectation from REL_18_6, not a run result.
async function setterFault(context: RlsWork): Promise<void> {
  const profile = RLS_PROFILES[0], key = 'plpgsql.fixture_tenant';
  // Setup is pg-owned now: inspect the real pg error, never the old ORM wrapper.
  const observed: (typeof setterFaultEvidence)[number] = { preparedPid: 0, replacementPid: 0, authorizations: 0,
    workCalls: 0, unitAcquires: 0, unitReleases: 0, discardSignals: 0, samePreparedClient: false,
    clientRemoves: 0, clientEnds: 0, nativeErrorMatched: false, sqlstate: '', oldBackendAbsent: false };
  const diagnostic = { stage: 'oracle-before', rejectionSeen: false, nativeCode: null, captureFailed: false, counters: observed };
  const progress: (typeof setterDiagnostics)[number] = diagnostic; setterDiagnostics.push(progress);
  await context.fixture.oracleRls();
  await ownedPool(context, 1, 'setter-reserved-prefix', async pool => {
    progress.stage = 'prepare';
    const schema = sqlTestSchema(profile), prepared = await pool.connect();
    let preparedOk = false;
    try {
      const rows = (await prepared.query<{ version: number; session: string; current: string; pid: number }>(
        `select pg_catalog.current_setting('server_version_num')::int as version,session_user as session,
         current_user as current,pg_backend_pid() as pid`)).rows;
      assert.equal(rows.length, 1); const row = rows[0]; assert.ok(row);
      assert.equal(row.version, 180006); assert.equal(row.session, 'fixture_app'); assert.equal(row.current, 'fixture_app');
      assert.ok(Number.isSafeInteger(row.pid) && row.pid > 0); observed.preparedPid = row.pid;
      progress.stage = 'language';
      const language = await prepared.query<{ name: string; trusted: boolean; allowed: boolean }>(
        `select l.lanname as name,l.lanpltrusted as trusted,
         pg_catalog.has_language_privilege(current_user,l.oid,'USAGE') as allowed
         from pg_catalog.pg_language l where l.lanname='plpgsql'`);
      assert.deepEqual(language.rows, [{ name: 'plpgsql', trusted: true, allowed: true }]);
      progress.stage = 'do'; await prepared.query('DO LANGUAGE plpgsql $$BEGIN NULL; END$$;');
      progress.stage = 'missing-setting';
      assert.deepEqual((await prepared.query<{ value: string | null }>(
        'select pg_catalog.current_setting($1,true) as value', [key])).rows, [{ value: null }]);
      preparedOk = true;
    } finally { if (preparedOk) prepared.release(); else prepared.release(true); }
    assert.equal(pool.totalCount, 1); assert.equal(pool.idleCount, 1); assert.equal(pool.waitingCount, 0);
    const disposed = Promise.withResolvers<void>();
    const checkDisposed = () => { if (observed.clientRemoves === 1 && observed.clientEnds === 1) disposed.resolve(); };
    let unitPhase = false;
    const onAcquire = (client: PoolClient) => {
      if (unitPhase) { observed.unitAcquires++; observed.samePreparedClient = client === prepared; }
    };
    const onRelease = (reason: unknown, client: PoolClient) => {
      if (client === prepared) { observed.unitReleases++; if (reason === true) observed.discardSignals++; }
    };
    const onRemove = (client: PoolClient) => { if (client === prepared) { observed.clientRemoves++; checkDisposed(); } };
    const onEnd = () => { observed.clientEnds++; checkDisposed(); };
    pool.on('acquire', onAcquire); pool.on('release', onRelease); pool.on('remove', onRemove); prepared.once('end', onEnd);
    try {
      assert.equal(observed.clientRemoves, 0); assert.equal(observed.clientEnds, 0);
      progress.stage = 'factory';
      const fault = createTenantDatabase({ pool, relations: schema.relations, tenantIdType: 'text', settingKey: key,
        authorizer: { authorize: async request => {
          observed.authorizations++; assert.equal(request.tenantId, 'claim-A'); return { tenantId: 'A' };
        } } });
      unitPhase = true;
      try {
        progress.stage = 'transaction';
        await assert.rejects(fault.transaction(access('claim-A'), async () => { observed.workCalls++; }), error => {
          progress.rejectionSeen = true;
          try {
            if (typeof error === 'object' && error !== null && 'code' in error
              && typeof error.code === 'string' && /^[0-9A-Z]{5}$/.test(error.code)) progress.nativeCode = error.code;
          } catch { progress.captureFailed = true; }
          progress.stage = 'native-error-contract';
          assert.ok(error instanceof DatabaseError);
          const native = error;
          assert.equal('params' in error ? error.params : undefined, undefined);
          assert.equal('query' in error ? error.query : undefined, undefined);
          assert.ok('code' in native && typeof native.code === 'string' && 'detail' in native);
          assert.equal(native.code, '42602');
          assert.equal(native.message, 'invalid configuration parameter name "plpgsql.fixture_tenant"');
          assert.equal(native.detail, '"plpgsql" is a reserved prefix.');
          observed.nativeErrorMatched = true; observed.sqlstate = native.code; return true;
        });
      } finally { unitPhase = false; }
      progress.stage = 'work-zero-and-discard';
      assert.equal(progress.captureFailed, false);
      assert.equal(observed.authorizations, 1); assert.equal(observed.workCalls, 0);
      assert.equal(observed.unitAcquires, 1); assert.equal(observed.samePreparedClient, true);
      assert.equal(observed.unitReleases, 1); assert.equal(observed.discardSignals, 1);
      // This deferred belongs ONLY to P0, never to a later connection generation.
      let deadline = false;
      const timer = setTimeout(() => { deadline = true; disposed.resolve(); }, HOST_LIMITS.closeMs);
      try { await disposed.promise; if (deadline) throw new HarnessError('PG_CLOSE_DEADLINE'); }
      finally { clearTimeout(timer); }
      assert.equal(observed.clientRemoves, 1); assert.equal(observed.clientEnds, 1);
      progress.stage = 'replacement'; const fresh = await pool.connect();
      let freshOk = false;
      try {
        assert.ok(fresh !== prepared);
        const rows = (await fresh.query<{ pid: number; absent: boolean }>(
          'select pg_backend_pid() as pid,not exists(select 1 from pg_catalog.pg_stat_activity where pid=$1) as absent',
          [observed.preparedPid])).rows;
        assert.equal(rows.length, 1); const row = rows[0]; assert.ok(row);
        assert.ok(Number.isSafeInteger(row.pid) && row.pid > 0); assert.notEqual(row.pid, observed.preparedPid);
        assert.equal(row.absent, true); observed.replacementPid = row.pid; observed.oldBackendAbsent = row.absent;
        freshOk = true;
      } finally { if (freshOk) fresh.release(); else fresh.release(true); }
      await context.fixture.oracleRls();
      const { db: control, parents } = database(pool, profile);
      progress.stage = 'control-b';
      await control.transaction(access('B'), async (tx, metadata) => {
        assert.equal(metadata.tenantId, 'B');
        assert.deepEqual(await tx.db.select().from(parents), [{ id: 2, tenantId: 'B', value: `${context.fixture.evidence.run}_B` }]);
      });
      await context.fixture.oracleRls();
      assert.equal(observed.clientRemoves, 1); assert.equal(observed.clientEnds, 1);
    } finally {
      pool.off('acquire', onAcquire); pool.off('release', onRelease); pool.off('remove', onRemove); prepared.off('end', onEnd);
    }
  });
  // ownedPool's unchanged v2 terminal/guard must finish before the marker is added.
  progress.stage = 'final-oracle';
  await context.fixture.oracleRls(); setterFaultEvidence.push(Object.freeze({ ...observed }));
  progress.stage = 'complete';
  done('SQL01-SETTER-FAULT', profile);
}

async function semantics(context: RlsWork, profile: RlsProfile): Promise<void> {
  const { pool, fixture } = context, { db, parents, children } = database(pool, profile);
  const [a, b] = RLS_TENANTS[profile.type];
  const baseline = rlsBaseline(fixture.evidence.run);
  for (const [index, tenant] of RLS_TENANTS[profile.type].entries()) {
    await db.transaction(access(tenant), async (tx, metadata) => {
      assert.equal(metadata.tenantId, tenant);
      const before = await tx.db.execute<{ pid: number; xid: string; tenant: string }>(sql`select pg_backend_pid() as pid,pg_current_xact_id()::text as xid,pg_catalog.current_setting(${profile.key},true) as tenant`, 'objects');
      assert.equal(before.length, 1); assert.equal(before[0]?.tenant, tenant);
      assert.ok(Number.isSafeInteger(before[0]?.pid));
      assert.deepEqual(await tx.db.select().from(parents).orderBy(parents.id), [
        { id: index + 1, tenantId: tenant, value: `${fixture.evidence.run}_${['A', 'B', 'C'][index]}` },
      ]);
      const related = await tx.db.query.parents.findMany({ with: { children: true } });
      assert.deepEqual(related, [{ id: index + 1, tenantId: tenant, value: `${fixture.evidence.run}_${['A', 'B', 'C'][index]}`,
        children: [{ id: index + 11, tenantId: tenant, parentId: index + 1, value: `${fixture.evidence.run}_child_${['A', 'B', 'C'][index]}` }] }]);
      assert.deepEqual(await tx.db.select({ id: parents.id, child: children.id }).from(parents).innerJoin(children,
        and(eq(parents.tenantId, children.tenantId), eq(parents.id, children.parentId))), [{ id: index + 1, child: index + 11 }]);
      const raw = await tx.db.execute<{ id: number; tenant: string }>(sql`with visible as (select ${parents.id} as id,${parents.tenantId}::text as tenant from ${parents}) select id,tenant from visible order by id`, 'objects');
      assert.deepEqual(raw, [{ id: index + 1, tenant }]);
      const after = await tx.db.execute<{ pid: number; xid: string; tenant: string }>(sql`select pg_backend_pid() as pid,pg_current_xact_id()::text as xid,pg_catalog.current_setting(${profile.key},true) as tenant`, 'objects');
      assert.deepEqual(after, before);
    });
  }
  done('SQL01-03-08-09-ABC-NATIVE', profile);
  await fixture.oracleRls(baseline);
  const rollback = new Error('intentional-rollback');
  await assert.rejects(db.transaction(access(a), async tx => {
    assert.deepEqual(await tx.db.insert(parents).values({ tenantId: a, id: 101, value: 'own_insert' }).returning({ id: parents.id }), [{ id: 101 }]);
    assert.deepEqual(await tx.db.update(parents).set({ value: 'own_update' }).where(eq(parents.id, 101)).returning({ value: parents.value }), [{ value: 'own_update' }]);
    assert.deepEqual(await tx.db.delete(parents).where(eq(parents.id, 101)).returning({ id: parents.id }), [{ id: 101 }]);
    assert.deepEqual(await tx.db.update(parents).set({ value: 'cross' }).where(eq(parents.id, 2)).returning({ id: parents.id }), []);
    assert.deepEqual(await tx.db.delete(parents).where(eq(parents.id, 2)).returning({ id: parents.id }), []);
    await tx.db.update(parents).set({ value: 'rolled-back' }).where(eq(parents.id, 1));
    throw rollback;
  }), error => error === rollback);
  await fixture.oracleRls(baseline);
  for (const operation of [
    () => db.transaction(access(a), async tx => tx.db.insert(parents).values({ tenantId: b, id: 102, value: 'cross' })),
    () => db.transaction(access(a), async tx => tx.db.update(parents).set({ tenantId: b }).where(eq(parents.id, 1))),
    () => db.transaction(access(a), async tx => tx.db.insert(parents).values([{ tenantId: a, id: 103, value: 'bulk_a' }, { tenantId: b, id: 104, value: 'bulk_b' }])),
    () => db.transaction(access(a), async tx => tx.db.execute(sql`insert into ${parents} (${sql.identifier(parents.id.name)},${sql.identifier(parents.value.name)}) values (102,${'missing'})`)),
    () => db.transaction(access(a), async tx => tx.db.execute(sql`insert into ${parents} (${sql.identifier(parents.tenantId.name)},${sql.identifier(parents.id.name)},${sql.identifier(parents.value.name)}) values (null,102,${'null'})`)),
    () => db.transaction(access(a), async tx => tx.db.insert(parents).values({ tenantId: b, id: 2, value: 'cross_upsert' }).onConflictDoUpdate({ target: [parents.tenantId, parents.id], set: { value: 'cross_upsert' } })),
  ]) { await sqlstate(operation, '42501'); await fixture.oracleRls(baseline); }
  await assert.rejects(db.transaction(access(a), async tx => {
    assert.deepEqual(await tx.db.insert(parents).values({ tenantId: a, id: 1, value: 'own_upsert' }).onConflictDoUpdate({ target: [parents.tenantId, parents.id], set: { value: 'own_upsert' } }).returning({ value: parents.value }), [{ value: 'own_upsert' }]);
    throw rollback;
  }), error => error === rollback);
  await sqlstate(() => db.transaction(access(a), async tx => tx.db.insert(parents).values({ tenantId: a, id: 105, value: `${fixture.evidence.run}_A` })), '23505');
  await sqlstate(() => db.transaction(access(a), async tx => tx.db.insert(children).values({ tenantId: a, id: 111, parentId: 2, value: 'cross_fk' })), '23503');
  await fixture.oracleRls(baseline);
  done('SQL04-07-WRITES-ATOMIC-ORACLE', profile);
  await db.transaction(access(a), async tx => { await tx.db.insert(parents).values({ tenantId: a, id: 101, value: 'committed' }); });
  // Fixed expected tuple, never derived from the app's filtered query result.
  const order = new Map<string, number>(RLS_PROFILES.map((item, index) => [item.name, index]));
  const committed = [...baseline, [profile.name, 'parent:101', a, 'committed', ''] as const].sort((x, y) =>
    (order.get(x[0]) ?? -1) - (order.get(y[0]) ?? -1) || (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0));
  await fixture.oracleRls(committed);
  await db.transaction(access(a), async tx => { assert.deepEqual(await tx.db.delete(parents).where(eq(parents.id, 101)).returning({ id: parents.id }), [{ id: 101 }]); });
  await fixture.oracleRls(baseline);
  done('TX02-COMMIT-ROLLBACK-ORACLE', profile);

  await db.transaction(access(a), async tx => {
    await tx.transaction(async inner => {
      assert.deepEqual(await inner.db.insert(parents).values({ tenantId: a, id: 106, value: 'nested_ok' }).returning({ id: parents.id }), [{ id: 106 }]);
    });
    assert.deepEqual(await tx.db.select().from(parents).where(eq(parents.id, 106)), [{ id: 106, tenantId: a, value: 'nested_ok' }]);
    await assert.rejects(tx.transaction(async inner => {
      await inner.db.insert(parents).values({ tenantId: a, id: 107, value: 'nested_rollback' }); throw rollback;
    }), error => error === rollback);
    assert.deepEqual(await tx.db.select().from(parents).where(eq(parents.id, 106)), [{ id: 106, tenantId: a, value: 'nested_ok' }]);
    assert.deepEqual(await tx.db.select({ id: parents.id }).from(parents).where(eq(parents.id, 107)), []);
    assert.deepEqual(await tx.db.execute<{ tenant: string }>(sql`select pg_catalog.current_setting(${profile.key},true) as tenant`, 'objects'), [{ tenant: a }]);
    assert.deepEqual(await tx.db.delete(parents).where(eq(parents.id, 106)).returning(), [{ id: 106, tenantId: a, value: 'nested_ok' }]);
  });
  await fixture.oracleRls(baseline); done('TX01-SAVEPOINT', profile);
  // Fixture statement_timeout proves an SQL failure, not HTTP cancellation.
  await sqlstate(() => db.transaction(access(a), async tx => { await tx.db.execute(sql`select pg_catalog.set_config('statement_timeout',${'75ms'},true)`); await tx.db.execute(sql`select pg_sleep(2)`); }), '57014');
  await fixture.oracleRls(baseline); done('TX06-STATEMENT-TIMEOUT', profile);
  for (const statement of [sql`set role fixture_admin`, sql`truncate ${children}`, sql`alter table ${parents} disable row level security`]) {
    await sqlstate(() => db.transaction(access(a), async tx => { await tx.db.execute(statement); }), '42501');
  }
  await fixture.oracleRls(baseline); done('ROLE02-03-DENIED-PRIVILEGES', profile);
  if (profile.type === 'uuid') {
    let acquisitions = 0, works = 0;
    const acquire = () => { acquisitions++; }; pool.on('acquire', acquire);
    try {
      const { db: invalid } = database(pool, profile, { authorize: async () => ({ tenantId: a.toUpperCase() }) });
      await assert.rejects(invalid.transaction(access('claim'), async () => { works++; }), code('TENANT_RESOLUTION_INVALID'));
      assert.equal(acquisitions, 0); assert.equal(works, 0);
    } finally { pool.off('acquire', acquire); }
    done('AUTH03-UUID-CANONICAL-REJECT', profile);
  }
  if (profile.name === 'override') {
    const schema = sqlTestSchema(profile);
    const wrong = createTenantDatabase({ pool, relations: schema.relations, authorizer: allow,
      tenantIdType: 'text', settingKey: 'app.tenant_id' });
    await wrong.transaction(access(a), async tx => { assert.deepEqual(await tx.db.select().from(schema.parents), []); });
    done('SQL02-OVERRIDE-WRONG-KEY-CLOSED', profile);
  }
}

async function reuseAndLimits(context: RlsWork, profile: RlsProfile): Promise<void> {
  const [a, b] = RLS_TENANTS[profile.type];
  await ownedPool(context, 1, `reuse-${profile.name}`, async pool => {
    await pgPreparedCases(context, pool, profile, pgPreparedEvidence);
    const { db, parents, relations } = database(pool, profile);
    let firstPid: number | undefined;
    for (const tenant of [a, b, a]) {
      await db.transaction(access(tenant), async tx => {
        const rows = await tx.db.execute<{ pid: number; tenant: string }>(sql`select pg_backend_pid() as pid,pg_catalog.current_setting(${profile.key},true) as tenant`, 'objects');
        const row = rows[0]; assert.ok(row); assert.equal(row.tenant, tenant);
        if (firstPid === undefined) firstPid = row.pid;
        assert.equal(row.pid, firstPid); pids.push({ lane: `reuse-${profile.name}`, tenant, pid: row.pid });
        assert.deepEqual(await tx.db.select({ id: parents.id }).from(parents), [{ id: tenant === a ? 1 : 2 }]);
      });
      const outside = await pool.query<{ tenant: string | null; pid: number }>('select nullif(pg_catalog.current_setting($1,true),\'\') as tenant,pg_backend_pid() as pid', [profile.key]);
      assert.deepEqual(outside.rows, [{ tenant: null, pid: firstPid }]);
    }
    done('TX03-CACHE01-MAX1-ABA', profile);
    const requireNewB = async (previous: PoolClient): Promise<boolean> => {
      const next: { client: PoolClient | undefined; acquires: number } = { client: undefined, acquires: 0 };
      const acquired = (client: PoolClient) => { next.client = client; next.acquires++; };
      pool.on('acquire', acquired);
      try {
        await db.transaction(access(b), async (tx, metadata) => {
          assert.equal(metadata.tenantId, b);
          assert.deepEqual(await tx.db.select().from(parents), [{ id: 2, tenantId: b, value: `${context.fixture.evidence.run}_B` }]);
        });
      } finally { pool.off('acquire', acquired); }
      assert.equal(next.acquires, 1); assert.ok(next.client && next.client !== previous);
      await context.fixture.oracleRls();
      return next.client !== previous;
    };
    for (const dirty of [a, b]) {
      const client = await pool.connect();
      try { await client.query('select pg_catalog.set_config($1,$2,false)', [profile.key, dirty]); }
      finally { client.release(); }
      let works = 0;
      const witness = armNativeDiscard(pool, client);
      const discarded = await (async () => {
        try {
          await assert.rejects(db.transaction(access(a), async () => { works++; }), code('TENANT_SESSION_CONTEXT_PRESENT'));
          assert.equal(works, 0); return await witness.wait();
        } finally { witness.dispose(); }
      })();
      const { client: previous, ...proof } = discarded;
      await context.fixture.oracleRls();
      const replacementDifferent = await requireNewB(previous);
      discardEvidence.push({ ...proof, caseId: 'TX05-PREFLIGHT-NONEMPTY-SAME-OTHER', profile: profile.name,
        kind: dirty === a ? 'dirty-same' : 'dirty-other', replacementDifferent });
      assert.deepEqual((await pool.query<{ tenant: string | null }>('select nullif(pg_catalog.current_setting($1,true),\'\') as tenant', [profile.key])).rows, [{ tenant: null }]);
    }
    done('TX05-PREFLIGHT-NONEMPTY-SAME-OTHER', profile);
    const occupied = await pool.connect();
    let works = 0;
    try {
      await assert.rejects(db.transaction(access(a), async () => { works++; }), error => {
        assert.ok(error instanceof Error); assert.match(error.message, /timeout exceeded when trying to connect/); return true;
      });
      assert.equal(works, 0);
    } finally { occupied.release(); }
    done('TX06-ACQUISITION-TIMEOUT-NOT-SQL-ABORT', profile);
    const rollback = new Error('reuse-work-error');
    const workWitness = armNativeDiscard(pool, undefined);
    const workDiscarded = await (async () => {
      try {
        await assert.rejects(db.transaction(access(a), async tx => {
          const rows = await tx.db.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`, 'objects');
          assert.equal(rows.length, 1); const row = rows[0]; assert.ok(row);
          assert.ok(Number.isSafeInteger(row.pid) && row.pid > 0);
          pids.push({ lane: 'work-error-discard', tenant: a, pid: row.pid }); throw rollback;
        }), error => error === rollback);
        return await workWitness.wait();
      } finally { workWitness.dispose(); }
    })();
    const { client: previous, ...proof } = workDiscarded;
    await context.fixture.oracleRls();
    const replacementDifferent = await requireNewB(previous);
    discardEvidence.push({ ...proof, caseId: 'TX03-ERROR-THEN-B-NO-RESIDUAL', profile: profile.name, kind: 'work', replacementDifferent });
    assert.deepEqual((await pool.query<{ tenant: string | null }>('select nullif(pg_catalog.current_setting($1,true),\'\') as tenant', [profile.key])).rows, [{ tenant: null }]);
    done('TX03-ERROR-THEN-B-NO-RESIDUAL', profile);
    // Root DB runs outside the leased transaction: use another runtime pool below
    // to avoid a max1 deadlock; it never becomes protected by ALS.
    const root = drizzle({ client: pool, relations });
    const retainedBuilder = await db.transaction(access(a), async tx => ({ tx, builder: tx.db.select().from(parents) }));
    assert.ok(retainedBuilder.builder); assert.equal(typeof retainedBuilder.tx.transaction, 'function');
    // Never execute the escaped tx builder on a recycled connection.
    assert.deepEqual(await root.select().from(parents), []);
    done('TX04-RETAINED-HANDLE-LIMIT', profile);
  });

  await ownedPool(context, 2, `overlap-${profile.name}`, async pool => {
    const { db, parents, relations } = database(pool, profile);
    const enteredA = Promise.withResolvers<void>(), enteredB = Promise.withResolvers<void>();
    const releaseA = Promise.withResolvers<void>(), releaseB = Promise.withResolvers<void>();
    let pidA: number | undefined, pidB: number | undefined;
    const original = new Error('A-rollback');
    const left = db.transaction(access(a), async tx => {
      try {
        const row = (await tx.db.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`, 'objects'))[0];
        assert.ok(row); pidA = row.pid; enteredA.resolve();
        await releaseA.promise;
        await tx.db.insert(parents).values({ tenantId: a, id: 108, value: 'overlap_rollback' });
        throw original;
      } finally { enteredA.resolve(); }
    }).finally(() => enteredA.resolve());
    // Observe rejection immediately, not only after B is released.
    const leftObserved = left.then(() => ({ ok: true, error: undefined }), (error: unknown) => ({ ok: false, error }));
    const right = db.transaction(access(b), async tx => {
      try {
        const row = (await tx.db.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`, 'objects'))[0];
        assert.ok(row); pidB = row.pid; enteredB.resolve();
        await releaseB.promise;
        assert.deepEqual(await tx.db.select({ id: parents.id }).from(parents), [{ id: 2 }]);
        assert.deepEqual(await tx.db.execute<{ tenant: string }>(sql`select pg_catalog.current_setting(${profile.key},true) as tenant`, 'objects'), [{ tenant: b }]);
      } finally { enteredB.resolve(); }
    }).finally(() => enteredB.resolve());
    const rightObserved = right.then(() => ({ ok: true, error: undefined }), (error: unknown) => ({ ok: false, error }));
    try {
      await Promise.all([enteredA.promise, enteredB.promise]);
      assert.ok(pidA && pidB); assert.notEqual(pidA, pidB);
      pids.push({ lane: 'overlap', tenant: a, pid: pidA }, { lane: 'overlap', tenant: b, pid: pidB });
      releaseA.resolve(); const failed = await leftObserved;
      assert.equal(failed.ok, false); assert.equal(failed.error, original);
      releaseB.resolve(); assert.deepEqual(await rightObserved, { ok: true, error: undefined });
    } finally { releaseA.resolve(); releaseB.resolve(); await Promise.all([leftObserved, rightObserved]); }
    done('CTX01-TX03-MAX2-OVERLAP', profile);
    const root = drizzle({ client: pool, relations });
    const rootBuilder = root.select().from(parents);
    await db.transaction(access(a), async tx => {
      assert.deepEqual(await rootBuilder, []);
      // SQL is trusted. Explicit GUC forgery demonstrates the threat-model limit.
      await tx.db.execute(sql`select pg_catalog.set_config(${profile.key},${b},true)`);
      assert.deepEqual(await tx.db.select({ id: parents.id }).from(parents), [{ id: 2 }]);
    });
    done('TX04-05-ROOT-GUC-LIMIT', profile);
  });
  await context.fixture.oracleRls();
}

// HEALTHY native lifecycle lane only. Does not alter the fatal OLD/NEW child lane.
type HandoffStage = 'ORACLE_BEFORE' | 'PREPARE' | 'START_A' | 'A_QUERY' | 'A_HELD'
  | 'START_B' | 'B_QUERY' | 'B_HELD' | 'RELEASE_A' | 'A_DRAINED' | 'RELEASE_B'
  | 'IDLE_CHECK' | 'DRAIN' | 'OWN_LISTENERS_OFF' | 'POOL_CLOSED' | 'ORACLE_AFTER' | 'COMPLETE';
interface HandoffEvidence {
  readonly id: string; readonly max: 1 | 2; stage: HandoffStage; failedStage: HandoffStage | null;
  acquires: number; releases: number; callerErrors: number; callerEnds: number;
  activeWork: number; authorizations: number; positiveReads: number;
  normalReleases: boolean; queuedBeforeACallbackReturn: boolean;
  releaseABeforeAcquireB: boolean; acquireBBeforeAOutcome: boolean;
  expectedClientRelation: boolean; expectedPidRelation: boolean;
  oldAbsentAtRelease: boolean; oldAbsentAtAcquire: boolean; newObserverDistinct: boolean;
  singleFactoryDispatcher: boolean; firstReleaseDispatcherExpected: boolean;
  callerListenersPreserved: boolean; idleListenersRestored: boolean;
  factoryDispatcherGone: boolean; ownListenersRemoved: boolean; unitsDrained: boolean;
}
const handoffEvidence: HandoffEvidence[] = [];
type ListenerRef = ReturnType<PoolClient['listeners']>[number];
interface HandoffClient {
  readonly client: PoolClient; readonly pid: number;
  readonly error: ListenerRef[]; readonly end: ListenerRef[];
  readonly callerError: (error: unknown) => void; readonly callerEnd: () => void;
  idleError: ListenerRef | undefined;
}
interface HandoffObserver { readonly error: ListenerRef; readonly end: ListenerRef; readonly dispatcher: ListenerRef; }
type HandoffOutcome<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly reason: unknown };
function watchHandoff<T>(operation: Promise<T>, settled: () => void): Promise<HandoffOutcome<T>> {
  return operation.then<HandoffOutcome<T>, HandoffOutcome<T>>(
    value => { settled(); return { ok: true, value }; },
    reason => { settled(); return { ok: false, reason }; },
  );
}
function handoffValue<T>(outcome: HandoffOutcome<T>): T {
  if (!outcome.ok) throw outcome.reason;
  return outcome.value;
}
function sameListenerRefs(actual: readonly ListenerRef[], expected: readonly ListenerRef[]): boolean {
  if (actual.length !== expected.length) return false;
  const unmatched = [...expected];
  for (const ref of actual) {
    const index = unmatched.indexOf(ref);
    if (index < 0) return false;
    unmatched.splice(index, 1);
  }
  return unmatched.length === 0;
}

async function activeClientHandoff(context: RlsWork, max: 1 | 2): Promise<void> {
  const profile = RLS_PROFILES[0];
  const id = max === 1 ? 'ACTIVE-CLIENT-HANDOFF-MAX1-RECHECKOUT' : 'ACTIVE-CLIENT-HANDOFF-MAX2-DISPATCHER';
  const proof: HandoffEvidence = { id, max, stage: 'ORACLE_BEFORE', failedStage: null, acquires: 0, releases: 0,
    callerErrors: 0, callerEnds: 0, activeWork: 0, authorizations: 0, positiveReads: 0,
    normalReleases: true, queuedBeforeACallbackReturn: false, releaseABeforeAcquireB: false,
    acquireBBeforeAOutcome: false, expectedClientRelation: false, expectedPidRelation: false,
    oldAbsentAtRelease: false, oldAbsentAtAcquire: false, newObserverDistinct: false,
    singleFactoryDispatcher: false, firstReleaseDispatcherExpected: false,
    callerListenersPreserved: false, idleListenersRestored: false, factoryDispatcherGone: false,
    ownListenersRemoved: false, unitsDrained: false };
  handoffEvidence.push(proof);
  await context.fixture.oracleRls();
  await ownedPool(context, max, max === 1 ? 'handoff-max1' : 'handoff-max2', async pool => {
    proof.stage = 'PREPARE';
    const slots = new Map<PoolClient, HandoffClient>(); // Only our public snapshots, never a library/pg map.
    const prepared: PoolClient[] = [], acquired: PoolClient[] = [];
    const aEntered = Promise.withResolvers<void>(), bEntered = Promise.withResolvers<void>();
    const resumeA = Promise.withResolvers<void>(), resumeB = Promise.withResolvers<void>();
    const bAuthorized = Promise.withResolvers<void>();
    const running: Promise<HandoffOutcome<string>>[] = [];
    let aObserver: HandoffObserver | undefined, bObserver: HandoffObserver | undefined;
    let aSettled = false, aHeld = false, bHeld = false, releaseASeen = false;
    let failed = false, primary: unknown;
    const faults: unknown[] = [];
    const releaseBaseline = pool.listeners('release');
    let knownRelease: ListenerRef[] = [];
    const callersPresent = (slot: HandoffClient) => slot.client.listeners('error').includes(slot.callerError)
      && slot.client.listeners('end').includes(slot.callerEnd);
    const observerGone = (slot: HandoffClient, observer: HandoffObserver) =>
      !slot.client.listeners('error').includes(observer.error) && !slot.client.listeners('end').includes(observer.end);
    const callerRelease = (reason: unknown, client: PoolClient) => {
      proof.releases++; proof.normalReleases &&= reason === undefined;
      const slot = slots.get(client);
      if (proof.releases === 1) {
        releaseASeen = client === acquired[0];
        proof.oldAbsentAtRelease = slot !== undefined && aObserver !== undefined && observerGone(slot, aObserver);
        const extra = pool.listeners('release').filter(ref => !knownRelease.includes(ref));
        proof.firstReleaseDispatcherExpected = max === 1 ? extra.length === 0
          : extra.length === 1 && extra[0] === aObserver?.dispatcher;
      }
    };
    const onAcquire = (client: PoolClient) => {
      acquired.push(client); proof.acquires++;
      if (proof.acquires === 2 && max === 1) {
        const slot = slots.get(client);
        proof.releaseABeforeAcquireB = releaseASeen;
        proof.acquireBBeforeAOutcome = !aSettled;
        proof.oldAbsentAtAcquire = slot !== undefined && aObserver !== undefined && observerGone(slot, aObserver);
      }
    };
    const observerInWork = (slot: HandoffClient): HandoffObserver => {
      const idleError = slot.idleError; assert.ok(idleError);
      const error = slot.client.listeners('error').filter(ref => !slot.error.includes(ref));
      const end = slot.client.listeners('end').filter(ref => !slot.end.includes(ref));
      const dispatch = pool.listeners('release').filter(ref => !knownRelease.includes(ref));
      assert.equal(error.length, 1); assert.equal(end.length, 1); assert.equal(dispatch.length, 1);
      const errorRef = error[0], endRef = end[0], dispatcher = dispatch[0];
      assert.ok(errorRef); assert.ok(endRef); assert.ok(dispatcher);
      assert.equal(slot.client.listeners('error').includes(idleError), false);
      assert.ok(slot.error.every(ref => slot.client.listeners('error').includes(ref)));
      assert.ok(slot.end.every(ref => slot.client.listeners('end').includes(ref)));
      assert.ok(callersPresent(slot)); assert.ok(pool.listeners('release').includes(callerRelease));
      return { error: errorRef, end: endRef, dispatcher };
    };
    try {
      let preparedOk = false;
      try {
        for (let index = 0; index < max; index++) {
          const client = await pool.connect(); prepared.push(client);
          const row = await client.query<{ pid: number; session: string; current: string }>(
            'select pg_backend_pid() as pid,session_user as session,current_user as current');
          assert.equal(row.rows.length, 1); const identity = row.rows[0]; assert.ok(identity);
          assert.equal(identity.session, 'fixture_app'); assert.equal(identity.current, 'fixture_app');
          assert.ok(Number.isSafeInteger(identity.pid) && identity.pid > 0);
          const callerError = (_error: unknown) => { proof.callerErrors++; };
          const callerEnd = () => { proof.callerEnds++; };
          client.on('error', callerError); client.on('end', callerEnd);
          slots.set(client, { client, pid: identity.pid, error: client.listeners('error'), end: client.listeners('end'),
            callerError, callerEnd, idleError: undefined });
        }
        assert.equal(new Set(prepared).size, max);
        assert.equal(new Set([...slots.values()].map(slot => slot.pid)).size, max);
        preparedOk = true;
      } finally { for (const client of prepared) { if (preparedOk) client.release(); else client.release(true); } }
      for (const slot of slots.values()) {
        const extra = slot.client.listeners('error').filter(ref => !slot.error.includes(ref));
        assert.equal(extra.length, 1); slot.idleError = extra[0]; assert.ok(slot.idleError);
        assert.ok(sameListenerRefs(slot.client.listeners('end'), slot.end));
      }
      pool.on('release', callerRelease); pool.on('acquire', onAcquire);
      knownRelease = pool.listeners('release');
      const schema = sqlTestSchema(profile);
      const db = createTenantDatabase({ pool, relations: schema.relations, tenantIdType: profile.type, settingKey: profile.key,
        authorizer: { authorize: async request => {
          proof.authorizations++; if (request.tenantId === 'B') bAuthorized.resolve();
          return { tenantId: request.tenantId };
        } } });
      proof.stage = 'START_A';
      const left = watchHandoff<string>(db.transaction(access('A'), async (tx, metadata) => {
        proof.activeWork++; proof.stage = 'A_QUERY';
        try {
          const client = acquired[0]; assert.ok(client); const slot = slots.get(client); assert.ok(slot);
          assert.equal(metadata.tenantId, 'A');
          assert.deepEqual(await tx.db.select().from(schema.parents), [{ id: 1, tenantId: 'A', value: `${context.fixture.evidence.run}_A` }]);
          proof.positiveReads++;
          assert.deepEqual(await tx.db.execute<{ pid: number; tenant: string }>(
            sql`select pg_backend_pid() as pid,pg_catalog.current_setting(${profile.key},true) as tenant`, 'objects'), [{ pid: slot.pid, tenant: 'A' }]);
          aObserver = observerInWork(slot); aHeld = true; proof.stage = 'A_HELD'; aEntered.resolve();
          await resumeA.promise;
          // A real awaited positive query, not a sleep/poll to assume that B queued.
          assert.deepEqual(await tx.db.select().from(schema.parents), [{ id: 1, tenantId: 'A', value: `${context.fixture.evidence.run}_A` }]);
          proof.positiveReads++;
          if (max === 1) {
            proof.queuedBeforeACallbackReturn = pool.waitingCount === 1;
            assert.equal(pool.waitingCount, 1);
          }
          return 'handoff-a';
        } finally { proof.activeWork--; aEntered.resolve(); }
      }), () => { aSettled = true; aEntered.resolve(); });
      running.push(left);
      await aEntered.promise; assert.equal(aHeld, true); assert.equal(aSettled, false);
      proof.stage = 'START_B';
      const right = watchHandoff<string>(db.transaction(access('B'), async (tx, metadata) => {
        proof.activeWork++; proof.stage = 'B_QUERY';
        try {
          const client = acquired[1]; assert.ok(client); const slot = slots.get(client); assert.ok(slot);
          const first = acquired[0]; assert.ok(first); const firstSlot = slots.get(first); assert.ok(firstSlot);
          proof.expectedClientRelation = max === 1 ? client === first : client !== first;
          proof.expectedPidRelation = max === 1 ? slot.pid === firstSlot.pid : slot.pid !== firstSlot.pid;
          assert.equal(proof.expectedClientRelation, true); assert.equal(proof.expectedPidRelation, true);
          assert.equal(metadata.tenantId, 'B');
          assert.deepEqual(await tx.db.select().from(schema.parents), [{ id: 2, tenantId: 'B', value: `${context.fixture.evidence.run}_B` }]);
          proof.positiveReads++;
          assert.deepEqual(await tx.db.execute<{ pid: number; tenant: string }>(
            sql`select pg_backend_pid() as pid,pg_catalog.current_setting(${profile.key},true) as tenant`, 'objects'), [{ pid: slot.pid, tenant: 'B' }]);
          bObserver = observerInWork(slot); assert.ok(aObserver);
          proof.newObserverDistinct = bObserver.error !== aObserver.error && bObserver.end !== aObserver.end;
          proof.singleFactoryDispatcher = bObserver.dispatcher === aObserver.dispatcher;
          assert.equal(proof.newObserverDistinct, true); assert.equal(proof.singleFactoryDispatcher, true);
          if (max === 2) {
            assert.ok(first.listeners('error').includes(aObserver.error));
            assert.ok(first.listeners('end').includes(aObserver.end));
            assert.equal(proof.activeWork, 2);
          }
          bHeld = true; proof.stage = 'B_HELD'; bEntered.resolve(); await resumeB.promise;
          return 'handoff-b';
        } finally { proof.activeWork--; bEntered.resolve(); }
      }), () => { bAuthorized.resolve(); bEntered.resolve(); });
      running.push(right);
      await bAuthorized.promise;
      if (max === 2) { await bEntered.promise; assert.equal(bHeld, true); }
      proof.stage = 'RELEASE_A'; resumeA.resolve();
      assert.equal(handoffValue(await left), 'handoff-a'); proof.stage = 'A_DRAINED';
      await bEntered.promise; assert.equal(bHeld, true);
      assert.equal(proof.oldAbsentAtRelease, true); assert.equal(proof.firstReleaseDispatcherExpected, true);
      if (max === 1) {
        assert.equal(proof.queuedBeforeACallbackReturn, true);
        assert.equal(proof.releaseABeforeAcquireB, true); assert.equal(proof.acquireBBeforeAOutcome, true);
        assert.equal(proof.oldAbsentAtAcquire, true);
      } else {
        const second = acquired[1]; assert.ok(second); assert.ok(bObserver);
        assert.ok(second.listeners('error').includes(bObserver.error));
        assert.ok(second.listeners('end').includes(bObserver.end));
        assert.ok(pool.listeners('release').includes(bObserver.dispatcher));
      }
      proof.stage = 'RELEASE_B'; resumeB.resolve(); assert.equal(handoffValue(await right), 'handoff-b');
      proof.stage = 'IDLE_CHECK';
      assert.equal(proof.activeWork, 0); assert.equal(pool.waitingCount, 0);
      assert.equal(proof.acquires, 2); assert.equal(proof.releases, 2); assert.equal(proof.normalReleases, true);
      assert.equal(proof.authorizations, 2); assert.equal(proof.positiveReads, 3);
      assert.equal(pool.totalCount, max); assert.equal(pool.idleCount, max);
      assert.equal(proof.callerErrors, 0); assert.equal(proof.callerEnds, 0);
      proof.callerListenersPreserved = pool.listeners('release').includes(callerRelease)
        && [...slots.values()].every(callersPresent);
      proof.idleListenersRestored = [...slots.values()].every(slot => slot.idleError !== undefined
        && sameListenerRefs(slot.client.listeners('error'), [...slot.error, slot.idleError])
        && sameListenerRefs(slot.client.listeners('end'), slot.end));
      proof.factoryDispatcherGone = sameListenerRefs(pool.listeners('release'), knownRelease);
      assert.equal(proof.callerListenersPreserved, true); assert.equal(proof.idleListenersRestored, true);
      assert.equal(proof.factoryDispatcherGone, true);
    } catch (error) { failed = true; primary = error; proof.failedStage = proof.stage; }
    finally {
      proof.stage = 'DRAIN'; resumeA.resolve(); resumeB.resolve();
      const outcomes = await Promise.all(running);
      if (failed) faults.push(primary);
      for (const outcome of outcomes) {
        if (!outcome.ok && !faults.some(reason => Object.is(reason, outcome.reason))) faults.push(outcome.reason);
      }
      proof.unitsDrained = proof.activeWork === 0 && pool.waitingCount === 0;
      try {
        proof.stage = 'OWN_LISTENERS_OFF';
        pool.off('acquire', onAcquire); pool.off('release', callerRelease);
        for (const slot of slots.values()) {
          slot.client.off('error', slot.callerError); slot.client.off('end', slot.callerEnd);
        }
        proof.ownListenersRemoved = !pool.listeners('acquire').includes(onAcquire)
          && !pool.listeners('release').includes(callerRelease)
          && [...slots.values()].every(slot => !slot.client.listeners('error').includes(slot.callerError)
            && !slot.client.listeners('end').includes(slot.callerEnd));
        assert.equal(proof.ownListenersRemoved, true);
        assert.equal(proof.unitsDrained, true);
        if (!faults.length) assert.ok(sameListenerRefs(pool.listeners('release'), releaseBaseline));
      } catch (error) { faults.push(error); }
    }
    if (faults.length === 1) throw faults[0];
    if (faults.length > 1) throw new AggregateError(faults, 'Handoff work and cleanup failed');
  });
  proof.stage = 'POOL_CLOSED';
  assert.equal(unconfirmedPoolClosures.size, 0);
  proof.stage = 'ORACLE_AFTER'; await context.fixture.oracleRls();
  proof.stage = 'COMPLETE'; done(id, profile);
}

// Root options are captured before authorization; caller mutation must not alter BEGIN.
async function pgOwnedRootOptions(context: RlsWork): Promise<void> {
  await context.fixture.oracleRls();
  const profile = RLS_PROFILES[0], schema = sqlTestSchema(profile);
  const entered = Promise.withResolvers<void>(), resume = Promise.withResolvers<void>();
  let authorizations = 0, works = 0, acquires = 0;
  const acquired = () => { acquires++; };
  context.pool.on('acquire', acquired);
  const options: { isolationLevel: 'serializable' | 'read committed'; accessMode: 'read only' | 'read write'; deferrable: boolean } = {
    isolationLevel: 'serializable', accessMode: 'read only', deferrable: true,
  };
  let observed: Promise<HandoffOutcome<string>> | undefined;
  try {
    const db = createTenantDatabase({ pool: context.pool, relations: schema.relations, tenantIdType: 'text', settingKey: profile.key,
      authorizer: { authorize: async request => { authorizations++; entered.resolve(); await resume.promise; return { tenantId: request.tenantId }; } } });
    observed = watchHandoff(db.transaction(access('A'), async tx => {
      works++;
      assert.deepEqual(await tx.db.execute<{ isolation: string; read_only: string; deferrable: string }>(sql`
        select pg_catalog.current_setting('transaction_isolation') as isolation,
          pg_catalog.current_setting('transaction_read_only') as read_only,
          pg_catalog.current_setting('transaction_deferrable') as deferrable`, 'objects'),
        [{ isolation: 'serializable', read_only: 'on', deferrable: 'on' }]);
      assert.deepEqual(await tx.db.select().from(schema.parents), [{ id: 1, tenantId: 'A', value: `${context.fixture.evidence.run}_A` }]);
      return 'captured-root-options';
    }, options), () => entered.resolve());
    await entered.promise; assert.equal(authorizations, 1); assert.equal(works, 0); assert.equal(acquires, 0);
    options.isolationLevel = 'read committed'; options.accessMode = 'read write'; options.deferrable = false;
    assert.equal(Object.isFrozen(options), false); resume.resolve();
    assert.equal(handoffValue(await observed), 'captured-root-options'); assert.equal(works, 1); assert.equal(acquires, 1);
  } finally { resume.resolve(); if (observed !== undefined) await observed; context.pool.off('acquire', acquired); }
  await context.fixture.oracleRls(); done('PG-OWNED-ROOT-OPTIONS', profile);
}

async function absent(local: LocalDocker, result: RlsRunResult): Promise<void> {
  assert.equal(result.evidence.cleanup.containerAbsent, true); assert.equal(result.evidence.cleanup.networkAbsent, true);
  for (const [kind, id] of [['container', result.evidence.container], ['network', result.evidence.network]] as const) {
    assert.match(id, /^[a-f0-9]{64}$/);
    const response = await local.docker.call({ phase: 'sql011-independent-absence', args: [kind, 'ls', '--no-trunc',
      ...(kind === 'container' ? ['--all'] : []), '--filter', `id=${id}`, '--format', '{{.ID}}'] });
    assert.equal(response.exit, 0); assert.equal(response.stdout.trim(), '');
  }
}

async function main(): Promise<void> {
  const scope = signalScope();
  let local: LocalDocker | undefined, result: RlsRunResult | undefined;
  let primary: string | undefined, cleanup: string | undefined;
  let legacyFullOracleVerified = false, mainIndependentAbsenceVerified = false, localDisposed = false;
  // Exact private selectors only. Full selects this SQL/context corpus, not every G4 native lane.
  const mode = process.argv.length === 2 ? 'full' : process.argv.length === 4 && process.argv[2] === '--case'
    ? process.argv[3] === 'ACTIVE-CLIENT-HANDOFF' ? 'handoff'
      : process.argv[3] === 'SQL01-SETTER-FAULT' ? 'setter'
        : process.argv[3] === 'SQL_REMAINING_15' ? 'remaining15'
          : process.argv[3] === 'CONTEXT015' ? 'context015' : 'invalid' : 'invalid';
  const originalIds = [
    'AUTH01-AWAIT-CANONICAL', 'AUTH02-REJECT-NO-LEASE', 'AUTH03-TEXT-EXACT-BOUND-VALUE', 'CTX02-03-REENTRY-CLOSED',
    'SQL01-SETTER-FAULT', 'SQL01-03-08-09-ABC-NATIVE', 'SQL04-07-WRITES-ATOMIC-ORACLE', 'TX02-COMMIT-ROLLBACK-ORACLE',
    'TX01-SAVEPOINT', 'TX06-STATEMENT-TIMEOUT', 'ROLE02-03-DENIED-PRIVILEGES', 'AUTH03-UUID-CANONICAL-REJECT',
    'SQL02-OVERRIDE-WRONG-KEY-CLOSED', 'TX03-CACHE01-MAX1-ABA', 'TX05-PREFLIGHT-NONEMPTY-SAME-OTHER',
    'TX06-ACQUISITION-TIMEOUT-NOT-SQL-ABORT', 'TX03-ERROR-THEN-B-NO-RESIDUAL', 'TX04-RETAINED-HANDLE-LIMIT',
    'CTX01-TX03-MAX2-OVERLAP', 'TX04-05-ROOT-GUC-LIMIT',
  ];
  const handoffIds = ['ACTIVE-CLIENT-HANDOFF-MAX1-RECHECKOUT', 'ACTIVE-CLIENT-HANDOFF-MAX2-DISPATCHER'];
  const remainingIds = originalIds.slice(5);
  const extraIds = ['PG-OWNED-ROOT-OPTIONS'];
  const selectedCases = mode === 'full' ? [...extraIds, ...originalIds] : mode === 'handoff' ? handoffIds
    : mode === 'setter' ? ['SQL01-SETTER-FAULT'] : mode === 'remaining15' ? remainingIds
      : mode === 'context015' ? [...expectedContextMarkers] : [];
  let contextMatrixCompleted = false;
  let remainingStarted = false, remainingWorkCompleted = false;
  const remainingFunctionProgress: { function: 'semantics' | 'reuseAndLimits'; profile: string; phase: 'before' | 'after' }[] = [];
  try {
    assert.notEqual(mode, 'invalid'); assert.ok(Number(process.versions.node.split('.')[0]) >= 26);
    local = await localDocker();
    if (mode === 'full' || mode === 'context015') { await contextMatrix(local, scope.signal); contextMatrixCompleted = true; }
    if (mode !== 'context015') {
      const nativeDocker = local.docker;
      const guardedDocker: Docker = { call: command => {
        // Public fixture transport seam, not a pg/ORM patch. The sealed harness
        // issues these two owned removal commands. A missing remove/lease balance
        // must become explicit residual evidence, never premature DB teardown.
        if (unconfirmedPoolClosures.size && command.args[1] === 'rm'
          && (command.args[0] === 'container' || command.args[0] === 'network')) {
          throw new HarnessError('PG_POOL_RESIDUAL');
        }
        return nativeDocker.call(command);
      } };
      const fixture = new PostgresFixture(guardedDocker, scope.signal);
      result = await executeRlsFixture(fixture, async context => {
        if (mode === 'handoff') {
          await activeClientHandoff(context, 1); await activeClientHandoff(context, 2);
          return;
        }
        if (mode === 'setter') { await setterFault(context); return; }
        if (mode === 'remaining15') {
          assert.equal(remainingIds.length, 15); remainingStarted = true;
          await fixture.oracleRls();
          for (const profile of RLS_PROFILES) {
            assert.equal(context.signal.aborted, false);
            remainingFunctionProgress.push({ function: 'semantics', profile: profile.name, phase: 'before' });
            await semantics(context, profile);
            remainingFunctionProgress.push({ function: 'semantics', profile: profile.name, phase: 'after' });
            remainingFunctionProgress.push({ function: 'reuseAndLimits', profile: profile.name, phase: 'before' });
            await reuseAndLimits(context, profile);
            remainingFunctionProgress.push({ function: 'reuseAndLimits', profile: profile.name, phase: 'after' });
          }
          for (const mutation of ['dataset', 'missing-row', 'policy'] as const) await fixture.counterproofRls(mutation);
          await fixture.oracleRls(); remainingWorkCompleted = true;
          assert.ok(remainingIds.every(id => records.some(record => record.id === id)));
          assert.ok(records.every(record => remainingIds.includes(record.id)));
          return;
        }
        await pgOwnedRootOptions(context);
        await fixture.oracleRls();
        await authorization(context, RLS_PROFILES[0]);
        await setterFault(context);
        for (const profile of RLS_PROFILES) {
          assert.equal(context.signal.aborted, false);
          await semantics(context, profile); await reuseAndLimits(context, profile);
        }
        for (const mutation of ['dataset', 'missing-row', 'policy'] as const) await fixture.counterproofRls(mutation);
        await fixture.oracleRls();
        legacyFullOracleVerified = true;
      });
      assert.equal(result.ok, true);
      assert.equal(result.host.roleVerified, true); assert.equal(result.host.poolEnded, true); assert.equal(result.host.leasesAfterClose, 0);
      await absent(local, result);
      mainIndependentAbsenceVerified = true;
    }
  } catch (error) { primary = safeCode(error); }
  finally {
    if (local) { try { await local.dispose(); localDisposed = true; } catch (error) { cleanup = safeCode(error); } }
    scope.dispose();
  }
  if (scope.signal.aborted) primary ??= 'CANCELLED';
  const contextSelectedMarkers = mode === 'full' || mode === 'context015' ? [...expectedContextMarkers] : [];
  const notExecuted = [...originalIds, ...handoffIds, ...extraIds].filter(id => !selectedCases.includes(id));
  const temporaryAbsent = local !== undefined && localDisposed && cleanup === undefined;
  const snapshot: SqlCorpusSnapshot = {
    completionContract: 'sql-corpus022-v1', mode, nodeVersion: process.version, primary, cleanup,
    localCreated: local !== undefined, localDisposed, temporaryAbsent, signalAborted: scope.signal.aborted,
    cancelledSignal: scope.received() ?? null, unconfirmedOwnedPools: unconfirmedPoolClosures.size,
    legacyFullOracleVerified, mainIndependentAbsenceVerified, result, records, counts, selectedCases, notExecuted, handoffEvidence,
    contextMatrixCompleted, contextSelectedMarkers, contextResults, contextProofs, contextFixtures,
  };
  const completion = classifySqlCorpus(snapshot);
  // Corpus completion cannot approve the separate historical native obligations or G4.
  const report = { claim: mode === 'context015' ? 'executor-context015-scoped-only-not-full-G4'
    : mode === 'full' ? 'executor-sql-full-corpus-scoped-only-not-full-G4' : 'executor-sql-subset-only-not-final-QA', blocked,
    primary, cleanup, temporaryAbsent, nodeVersion: snapshot.nodeVersion, localCreated: snapshot.localCreated, signalAborted: snapshot.signalAborted,
      records, pids, counts, setterFaultEvidence, setterDiagnostics, discardEvidence, pgPreparedEvidence, unconfirmedOwnedPools: unconfirmedPoolClosures.size,
      result, contextResults, contextProofs, contextFixtures, contextMatrixCompleted,
      cancelledSignal: scope.received() ?? null, legacyFullOracleVerified, mainIndependentAbsenceVerified, localDisposed,
    selection: mode, selectedCases, notExecuted,
    remainingStarted, remainingWorkCompleted, remainingFunctionProgress,
    handoffEvidence, handoffSubsetCompleted: mode === 'handoff' && primary === undefined && cleanup === undefined
      && handoffEvidence.length === 2 && handoffEvidence.every(proof => proof.stage === 'COMPLETE'), ...completion };
  process.stdout.write(`${JSON.stringify(report)}\n`);
  process.exitCode = completion.exitCode;
}

await main();
