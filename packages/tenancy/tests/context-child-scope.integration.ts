// Explicit Docker lane, NOT a node:test entrypoint. Lane source: Story048
// §Allowlist. Proves withContext/non-escalation/ALS-auto-join/queued-spawn
// (src/drizzle/transaction.ts + src/context/child-context.ts) over a REAL
// PostgreSQL+RLS (createContextDatabase), reusing the frozen `fixtureContext`
// schema/profiles (context-fixture.ts, context-test-schema.ts) — no new DDL.
import assert from 'node:assert/strict';
import pg from 'pg';
import postgres from 'postgres';
import { eq, sql } from 'drizzle-orm';
import {
  HarnessError, localDocker, PostgresFixture, safeCode, signalScope,
} from './support/postgres-harness.js';
import { createContextDatabase } from '../src/drizzle/index.js';
import { createPostgresJsContextDatabase } from '../src/postgres-js/index.js';
import { fixtureContext } from './support/context-fixture.js';
import { CONTEXT_IDS as ids } from './support/context-fixture-cases.js';
import * as contextSchema from './support/context-test-schema.js';
import { TenancyError } from '../src/errors.js';
import type { ContextAuthorizer } from '../src/contracts.js';

type D = typeof fixtureContext.dimensions;
type P = typeof fixtureContext.profiles;
const accountA2 = '77777777-7777-4777-8777-777777777777';
const wide = Object.freeze({ scope: 'wide' });
const narrow = Object.freeze({ scope: 'narrow' });
const foreign = Object.freeze({ scope: 'foreign' }); // same subject/accounts shape, but a DIFFERENT organization

const authorizer: ContextAuthorizer<D, P> = {
  async authorize(request) {
    switch (request.profile) {
      case 'organization': return { profile: 'organization', values: { organization: ids.organizationA } };
      case 'identity': return { profile: 'identity', values: { subject: ids.subjectA } };
      case 'accounts_subject':
        if (request.principal === wide) return { profile: 'accounts_subject', values: { organization: ids.organizationA, subject: ids.subjectA, accounts: [ids.accountA, accountA2] } };
        if (request.principal === narrow) return { profile: 'accounts_subject', values: { organization: ids.organizationA, subject: ids.subjectA, accounts: [ids.accountA] } };
        if (request.principal === foreign) return { profile: 'accounts_subject', values: { organization: ids.organizationB, subject: ids.subjectA, accounts: [accountA2] } };
        return null;
      default: return null;
    }
  },
};

const KEYS = ['app.account_scope', 'app.tenant_id', 'app.organization_text', 'app.user_id'] as const;
const READ_KEYS = sql`SELECT pg_backend_pid() AS pid, NULLIF(current_setting('app.account_scope', true), '') AS accounts,
  NULLIF(current_setting('app.tenant_id', true), '') AS organization, NULLIF(current_setting('app.organization_text', true), '') AS portal,
  NULLIF(current_setting('app.user_id', true), '') AS subject`;
type Effective = { pid: number; accounts: string | null; organization: string | null; portal: string | null; subject: string | null };
const wideValues = { accounts: `{${[ids.accountA, accountA2].sort().join(',')}}`, organization: ids.organizationA, portal: null, subject: ids.subjectA };
const foreignValues = { accounts: `{${accountA2}}`, organization: ids.organizationB, portal: null, subject: ids.subjectA };
const wideAccess = { profile: 'accounts_subject', principal: wide } as const;
const foreignAccess = { profile: 'accounts_subject', principal: foreign } as const;

/** 0.1.2: grouped preflight/write proven on real PostgreSQL, one physical connection per pool. */
async function groupedSetup(endpoint: pg.PoolConfig): Promise<Record<string, unknown>> {
  const pool = new pg.Pool({ ...endpoint, max: 1 });
  const log: string[] = [];
  let failPreflight = false;
  pool.on('connect', client => {
    const original = client.query;
    Object.defineProperty(client, 'query', { configurable: true, writable: true, value: (...args: unknown[]) => {
      let text = args[0];
      if (typeof text === 'string') {
        log.push(text);
        if (failPreflight && text.startsWith('SELECT NULLIF(pg_catalog.current_setting(')) {
          failPreflight = false;
          // A genuine server error while evaluating the THIRD of the four columns.
          text = text.replace("current_setting($3, true), '')", "current_setting($3, true), (1/0)::text)");
        }
      }
      return Reflect.apply(original, client, [text, ...args.slice(1)]);
    } });
  });
  try {
    // PostgreSQL itself: every set_config of one list runs, and each column is the NEW value.
    const client = await pool.connect();
    try {
      const names = Array.from({ length: 16 }, (_, index) => `app.grouped_${index}`);
      const columns = names.map((_, index) => `pg_catalog.set_config($${index * 2 + 1}, $${index * 2 + 2}, true) AS c${index}`).join(', ');
      const write = (prefix: string) => client.query<Record<string, string>>(`SELECT ${columns}`, names.flatMap((name, index) => [name, `${prefix}${index}`]));
      const read = async () => (await client.query<{ value: string | null }>(
        "SELECT NULLIF(current_setting(name, true), '') AS value FROM unnest($1::text[]) WITH ORDINALITY AS item(name, position) ORDER BY position", [names])).rows.map(item => item.value);
      const expected = (prefix: string) => names.map((_, index) => `${prefix}${index}`);
      await client.query('BEGIN');
      assert.deepEqual(Object.values((await write('old')).rows[0]!), expected('old')); assert.deepEqual(await read(), expected('old'));
      assert.deepEqual(Object.values((await write('new')).rows[0]!), expected('new')); assert.deepEqual(await read(), expected('new'));
      await client.query('ROLLBACK'); assert.deepEqual(await read(), names.map(() => null));
    } finally { client.release(); }

    const db = createContextDatabase({ pool, relations: contextSchema.contextRelations, context: fixtureContext, authorizer });
    const effective = async (tx: { db: { execute(query: typeof READ_KEYS, mode: 'objects'): PromiseLike<unknown> } }) =>
      ((await tx.db.execute(READ_KEYS, 'objects')) as Effective[])[0]!;
    log.length = 0;
    await db.transaction(wideAccess, async () => undefined);
    const statements = log.length; assert.equal(statements, 4, log.join('\n'));

    // Same connection, two customers, no carry-over in either direction.
    const first = await db.transaction(wideAccess, async tx => ({ ...await effective(tx), rows: (await tx.db.select().from(contextSchema.organizations)).map(item => item.organizationId) }));
    const between = await pool.query<{ pid: number; clean: boolean }>(`SELECT pg_backend_pid() AS pid, ${KEYS.map(key => `COALESCE(current_setting('${key}', true), '') = ''`).join(' AND ')} AS clean`);
    const second = await db.transaction(foreignAccess, async tx => ({ ...await effective(tx), rows: (await tx.db.select().from(contextSchema.organizations)).map(item => item.organizationId) }));
    assert.deepEqual(first, { pid: first.pid, ...wideValues, rows: [ids.organizationA] });
    assert.deepEqual(between.rows, [{ pid: first.pid, clean: true }]);
    assert.deepEqual(second, { pid: first.pid, ...foreignValues, rows: [ids.organizationB] });

    // Rollback: the write is gone and the next customer starts clean.
    const stop = new Error('rollback');
    await assert.rejects(db.transaction(wideAccess, async tx => {
      await tx.db.delete(contextSchema.accounts).where(eq(contextSchema.accounts.id, 50)); throw stop;
    }), reason => reason === stop);
    const afterRollback = await db.transaction(foreignAccess, effective);
    assert.deepEqual(afterRollback, { pid: afterRollback.pid, ...foreignValues });
    assert.equal((await db.transaction(wideAccess, async tx => tx.db.select().from(contextSchema.accounts))).length, 2);

    // Server error in the middle of the preflight: no work, no write, connection replaced.
    const before = (await db.transaction(wideAccess, effective)).pid; let work = 0;
    log.length = 0; failPreflight = true;
    await assert.rejects(db.transaction(wideAccess, async () => { work++; }), reason => reason instanceof Error && 'code' in reason && reason.code === '22012');
    assert.equal(work, 0); assert.equal(failPreflight, false);
    assert.equal(log.some(text => text.includes('set_config(')), false); assert.equal(log.includes('COMMIT'), false);
    const after = await db.transaction(foreignAccess, effective);
    assert.notEqual(after.pid, before); assert.deepEqual(after, { pid: after.pid, ...foreignValues });

    // Child with another scope, then the exact parent values again.
    const nested = await db.transaction(wideAccess, async tx => ({ start: await effective(tx),
      child: await tx.withContext({ profile: 'accounts_subject', principal: narrow }, effective), end: await effective(tx),
      other: await tx.withContext({ profile: 'organization', principal: {} }, effective), last: await effective(tx) }));
    assert.deepEqual(nested.start, { pid: after.pid, ...wideValues });
    assert.deepEqual(nested.child, { ...nested.start, accounts: `{${ids.accountA}}` });
    assert.equal(nested.other.organization, ids.organizationA);
    assert.deepEqual(nested.end, nested.start); assert.deepEqual(nested.last, nested.start);

    // postgres.js: same count, same reuse, same isolation.
    const sent: string[] = [];
    const client2 = postgres({ host: String(endpoint.host), port: Number(endpoint.port), database: String(endpoint.database), user: String(endpoint.user),
      password: String(endpoint.password), ssl: false, max: 1, fetch_types: false, onnotice: () => undefined, debug: (_connection, query) => { sent.push(query); } });
    const js = createPostgresJsContextDatabase({ sql: client2, relations: contextSchema.contextRelations, context: fixtureContext, authorizer, ownership: 'exclusive-consumer-owned-close-on-fault' });
    try {
      await js.transaction(wideAccess, async () => undefined);
      assert.deepEqual(sent.map(text => text.trim().split(' ')[0]!.toUpperCase()), ['BEGIN', 'SELECT', 'SELECT', 'COMMIT'], sent.join('\n'));
      const one = await js.transaction(wideAccess, effective), two = await js.transaction(foreignAccess, effective);
      assert.deepEqual(one, { pid: one.pid, ...wideValues }); assert.deepEqual(two, { pid: one.pid, ...foreignValues });
    } finally { await js.shutdown(); await client2.end({ timeout: 2 }); }
    return { statements, postgresJsStatements: 4, sameConnection: true, preflightErrorReplacedConnection: true, setConfigColumns: 16 };
  } finally { await pool.end(); }
}

async function main(): Promise<void> {
  const scope = signalScope();
  let local: Awaited<ReturnType<typeof localDocker>> | undefined;
  let pg_: PostgresFixture | undefined;
  let pool: pg.Pool | undefined;
  try {
    local = await localDocker();
    pg_ = new PostgresFixture(local.docker, scope.signal);
    await pg_.preflight(); await pg_.acquire(); await pg_.ready(); await pg_.setupContext();
    const endpoint = await pg_.endpoint();
    pool = new pg.Pool({ host: endpoint.host, port: endpoint.port, database: endpoint.database,
      user: endpoint.user, password: endpoint.password, ssl: false, max: 4, connectionTimeoutMillis: 10_000 });

    const db = createContextDatabase({ pool, relations: contextSchema.contextRelations, context: fixtureContext, authorizer });

    // Seed a second account for org A, as its own already-authorized write
    // under the SAME wide accounts_subject profile — no new DDL, no admin bypass.
    await db.transaction({ profile: 'accounts_subject', principal: wide }, async tx => {
      await tx.db.insert(contextSchema.accounts).values({ organizationId: ids.organizationA, subjectId: ids.subjectA, accountId: accountA2, id: 50, value: 'seed-account-A2' });
    });

    // AC1: narrowing accounts_subject -> organization succeeds; the child sees
    // org-scoped data; back in the parent, the FULL (wide) account scope is
    // restored (the leak this story exists to close) rather than left empty
    // or narrowed by whatever the child happened to touch.
    const narrowingResult = await db.transaction({ profile: 'accounts_subject', principal: wide }, async (tx, parentMetadata) => {
      assert.deepEqual([...parentMetadata.values.accounts].sort(), [ids.accountA, accountA2].sort());
      const beforeChild = await tx.db.select({ id: contextSchema.accounts.id }).from(contextSchema.accounts);
      assert.equal(beforeChild.length, 2);
      const childResult = await tx.withContext({ profile: 'organization', principal: {} }, async (child, childMetadata) => {
        assert.equal(childMetadata.profile, 'organization'); assert.equal(childMetadata.values.organization, ids.organizationA);
        const pid = (await child.db.execute<{ pid: number }>(sql`SELECT pg_backend_pid() AS pid`, 'objects'))[0]!.pid;
        const organizationsVisible = await child.db.select({ id: contextSchema.organizations.id }).from(contextSchema.organizations);
        return { pid, organizationsVisible: organizationsVisible.length };
      });
      // Back in the parent: restored, not leaked — still exactly the WIDE accounts set.
      const afterChild = await tx.db.select({ id: contextSchema.accounts.id }).from(contextSchema.accounts);
      const parentPid = (await tx.db.execute<{ pid: number }>(sql`SELECT pg_backend_pid() AS pid`, 'objects'))[0]!.pid;
      return { childResult, afterChildCount: afterChild.length, parentPid };
    });
    assert.equal(narrowingResult.childResult.organizationsVisible, 1); // org profile: only org A's own row
    assert.equal(narrowingResult.childResult.pid, narrowingResult.parentPid); // same connection, same savepoint-backed child
    assert.equal(narrowingResult.afterChildCount, 2); // restored: BOTH accounts visible again, not leaked-narrow

    // AC2: narrowing accounts_subject(wide) -> accounts_subject(narrow, real
    // subset of accounts) succeeds; escalating narrow -> wide (a superset) is
    // denied even though both sides resolve the SAME profile.
    await db.transaction({ profile: 'accounts_subject', principal: wide }, async tx => {
      await tx.withContext({ profile: 'accounts_subject', principal: narrow }, async (child, childMetadata) => {
        assert.deepEqual(childMetadata.values.accounts, [ids.accountA]);
        const rows = await child.db.select({ id: contextSchema.accounts.id }).from(contextSchema.accounts);
        assert.equal(rows.length, 1);
      });
    });
    let narrowToWideDenied = 'NONE';
    await db.transaction({ profile: 'accounts_subject', principal: narrow }, async tx => {
      try { await tx.withContext({ profile: 'accounts_subject', principal: wide }, async () => { assert.fail('must not run'); }); }
      catch (error) { narrowToWideDenied = error instanceof TenancyError ? error.code : 'UNEXPECTED'; }
    });
    assert.equal(narrowToWideDenied, 'CONTEXT_ESCALATION_DENIED');

    // AC3: a child resolving a DIFFERENT organization (same accounts subset,
    // different org) is denied — the rule is per-dimension, not just a count.
    let foreignDenied = 'NONE';
    await db.transaction({ profile: 'accounts_subject', principal: wide }, async tx => {
      try { await tx.withContext({ profile: 'accounts_subject', principal: foreign }, async () => { assert.fail('must not run'); }); }
      catch (error) { foreignDenied = error instanceof TenancyError ? error.code : 'UNEXPECTED'; }
    });
    assert.equal(foreignDenied, 'CONTEXT_ESCALATION_DENIED');

    // AC4: widening organization -> accounts_subject is denied (parent never
    // resolved accounts/subject at all).
    let widenDenied = 'NONE';
    await db.transaction({ profile: 'organization', principal: {} }, async tx => {
      try { await tx.withContext({ profile: 'accounts_subject', principal: wide }, async () => { assert.fail('must not run'); }); }
      catch (error) { widenDenied = error instanceof TenancyError ? error.code : 'UNEXPECTED'; }
    });
    assert.equal(widenDenied, 'CONTEXT_ESCALATION_DENIED');

    // AC5: ALS auto-join — nesting db.transaction() (the SAME database
    // instance) inside an already-open one joins via withContext instead of
    // throwing TENANT_TRANSACTION_REENTRY, on the exact same connection.
    const joinResult = await db.transaction({ profile: 'organization', principal: {} }, async (outerTx) => {
      const outerPid = (await outerTx.db.execute<{ pid: number }>(sql`SELECT pg_backend_pid() AS pid`, 'objects'))[0]!.pid;
      const innerPid = await db.transaction({ profile: 'organization', principal: {} }, async innerTx =>
        (await innerTx.db.execute<{ pid: number }>(sql`SELECT pg_backend_pid() AS pid`, 'objects'))[0]!.pid);
      return { outerPid, innerPid };
    });
    assert.equal(joinResult.outerPid, joinResult.innerPid);

    // QA F1/F2 regression: an ALS join from INSIDE a nested child (tx.transaction /
    // tx.withContext) must target that child, never its ancestor (self-deadlock);
    // a child calling its own parent directly is BUSY at once (never queued).
    const noHang = <T>(operation: Promise<T>): Promise<T> => {
      let timer: NodeJS.Timeout | undefined;
      return Promise.race([operation, new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new HarnessError('PRIVATE_FAILURE')), 5000); // deadlock
      })]).finally(() => clearTimeout(timer));
    };
    const nestedJoin = await noHang(db.transaction({ profile: 'accounts_subject', principal: wide }, async tx => {
      const pid = async (handle: { readonly db: typeof tx.db }) =>
        (await handle.db.execute<{ pid: number }>(sql`SELECT pg_backend_pid() AS pid`, 'objects'))[0]!.pid;
      const viaTransaction = await tx.transaction(async () =>
        db.transaction({ profile: 'organization', principal: {} }, async inner => pid(inner)));
      const viaWithContext = await tx.withContext({ profile: 'organization', principal: {} }, async () =>
        db.transaction({ profile: 'organization', principal: {} }, async inner => pid(inner)));
      return { parent: await pid(tx), viaTransaction, viaWithContext };
    }));
    assert.equal(nestedJoin.viaTransaction, nestedJoin.parent);
    assert.equal(nestedJoin.viaWithContext, nestedJoin.parent);
    let childToParent = 'NONE';
    const busyOutcome = await noHang(db.transaction({ profile: 'accounts_subject', principal: wide }, async tx =>
      tx.withContext({ profile: 'organization', principal: {} }, async () => {
        try { await tx.withContext({ profile: 'identity', principal: {} }, async () => 0); }
        catch (error) { childToParent = error instanceof TenancyError ? error.code : 'UNEXPECTED'; }
        return 'caught';
      })).then(() => 'COMMITTED', (error: unknown) => error instanceof TenancyError ? error.code : 'UNEXPECTED'));
    assert.equal(childToParent, 'TENANT_TRANSACTION_BUSY');
    assert.equal(busyOutcome, 'TENANT_TRANSACTION_BUSY'); // caught BUSY still taints: never commits

    // AC6: the joined nested call is STILL escalation-checked: a narrower
    // profile already resolved by the outer cannot nest-join a wider one.
    let joinedEscalationDenied = 'NONE';
    await db.transaction({ profile: 'organization', principal: {} }, async () => {
      try { await db.transaction({ profile: 'accounts_subject', principal: wide }, async () => { assert.fail('must not run'); }); }
      catch (error) { joinedEscalationDenied = error instanceof TenancyError ? error.code : 'UNEXPECTED'; }
    });
    assert.equal(joinedEscalationDenied, 'CONTEXT_ESCALATION_DENIED');

    // AC7: concurrent withContext spawns under the SAME parent queue instead
    // of racing/BUSY-rejecting; both complete on the same connection.
    const concurrentResult = await db.transaction({ profile: 'accounts_subject', principal: wide }, async tx => {
      const [a, b] = await Promise.all([
        tx.withContext({ profile: 'organization', principal: {} }, async child =>
          (await child.db.execute<{ pid: number }>(sql`SELECT pg_backend_pid() AS pid`, 'objects'))[0]!.pid),
        tx.withContext({ profile: 'identity', principal: {} }, async child =>
          (await child.db.execute<{ pid: number }>(sql`SELECT pg_backend_pid() AS pid`, 'objects'))[0]!.pid),
      ]);
      return { a, b };
    });
    assert.equal(concurrentResult.a, concurrentResult.b); // queued on the SAME connection, never two parallel connections

    // AC8: load test — a real burst of concurrent spawns (withContext AND
    // ALS auto-join, mixed) under one parent never grows the pool beyond
    // the ONE connection the parent transaction already leased, and every
    // single one lands on the same backend PID: true serialization under
    // real network/async I/O round-trips, not an accident of pool size.
    const LOAD = 40;
    const poolTotalBefore = pool.totalCount;
    const loadResult = await db.transaction({ profile: 'accounts_subject', principal: wide }, async tx => {
      const operations = Array.from({ length: LOAD }, (_, i) => {
        if (i % 3 === 2) {
          // Every 3rd spawn re-enters through the TOP-level db.transaction()
          // (ALS auto-join), not tx.withContext() directly — same queue.
          return db.transaction({ profile: 'organization', principal: {} }, async child =>
            (await child.db.execute<{ pid: number; i: number }>(sql`SELECT pg_backend_pid() AS pid, ${i}::int AS i`, 'objects'))[0]!);
        }
        const profile = i % 3 === 0 ? 'organization' as const : 'identity' as const;
        return tx.withContext({ profile, principal: {} }, async child =>
          (await child.db.execute<{ pid: number; i: number }>(sql`SELECT pg_backend_pid() AS pid, ${i}::int AS i`, 'objects'))[0]!);
      });
      const results = await Promise.all(operations);
      return { results, poolTotalDuring: pool!.totalCount };
    });
    const poolTotalAfter = pool.totalCount;
    assert.equal(new Set(loadResult.results.map(row => row.pid)).size, 1); // all LOAD concurrent spawns, same connection
    assert.deepEqual(loadResult.results.map(row => row.i).sort((a, b) => a - b), Array.from({ length: LOAD }, (_, i) => i));
    assert.equal(loadResult.poolTotalDuring, poolTotalBefore); // pool never grew to serve the burst
    assert.equal(poolTotalAfter, poolTotalBefore);

    const grouped = await groupedSetup({ host: endpoint.host, port: endpoint.port, database: endpoint.database,
      user: endpoint.user, password: endpoint.password, ssl: false, connectionTimeoutMillis: 10_000 });

    // Cleanup: remove the seeded accountA2 row so the fixture's own baseline
    // oracle (not invoked here) would still see only the original dataset.
    await db.transaction({ profile: 'accounts_subject', principal: wide }, async tx => {
      await tx.db.delete(contextSchema.accounts).where(eq(contextSchema.accounts.id, 50));
    });

    await pool.end();
    await pg_.cleanup();
    if (scope.signal.aborted) throw new HarnessError('CANCELLED');

    process.stdout.write(`${JSON.stringify({ schemaVersion: 1, claim: 'private-context-child-scope-only-no-product-authorization', node: process.version,
      results: { organizationsVisible: narrowingResult.childResult.organizationsVisible, afterChildCount: narrowingResult.afterChildCount,
        samePid: narrowingResult.childResult.pid === narrowingResult.parentPid, narrowToWideDenied, foreignDenied, widenDenied,
        joinSamePid: joinResult.outerPid === joinResult.innerPid, nestedJoinSamePid: nestedJoin.viaTransaction === nestedJoin.parent && nestedJoin.viaWithContext === nestedJoin.parent, childToParent, joinedEscalationDenied, concurrentSamePid: concurrentResult.a === concurrentResult.b,
        loadCount: LOAD, loadDistinctPids: new Set(loadResult.results.map(row => row.pid)).size, loadPoolStable: poolTotalAfter === poolTotalBefore, grouped } })}\n`);
  } catch (error) {
    const errorCode = error instanceof HarnessError ? safeCode(error) : 'PRIVATE_FAILURE';
    try { await pool?.end(); } catch { /* preserved in primary error above */ }
    try { await pg_?.cleanup(); } catch { /* preserved in primary error above */ }
    process.stderr.write(`${JSON.stringify({ ok: false, code: errorCode, message: error instanceof Error ? error.message : String(error) })}\n`);
    process.exitCode = 1;
  } finally {
    if (local) await local.dispose();
    scope.dispose();
  }
}

await main();
