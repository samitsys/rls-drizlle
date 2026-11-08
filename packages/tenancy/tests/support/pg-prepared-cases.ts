// Story023: private source-only pg-direct witnesses. No product/cache instrumentation.
import assert from 'node:assert/strict';
import { DatabaseError } from 'pg';
import type { Pool, PoolClient } from 'pg';
import { DrizzleQueryError, fillPlaceholders, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { createTenantDatabase } from '../../src/drizzle/index.js';
import type { TenantQueryDatabase } from '../../src/drizzle/contracts.js';
import type { TenantAuthorizer } from '../../src/contracts.js';
import { TenancyError } from '../../src/errors.js';
import { HOST_LIMITS, RLS_TENANTS, rlsBaseline } from './rls-fixture.js';
import type { RlsProfile, RlsWork } from './rls-fixture.js';
import { sqlTestSchema } from './sql-test-schema.js';

const CASES = Object.freeze([
  'PGP-ABA-NAMED', 'PGP-PLACEHOLDERS', 'PGP-AUTH-NO-ACQUIRE', 'PGP-WORK-ERROR-ROLLBACK',
  'PGP-HEALTHY-REUSE', 'PGP-RECONNECT-REPREPARE', 'PGP-DISCARD-PLANS', 'PGP-DEALLOCATE-CLIENT-STATE',
] as const);
type CaseId = typeof CASES[number];
interface Statement { name: string; statement: string; from_sql: boolean; generic_plans: string; custom_plans: string; }
interface Session { client: number; pid: number; guc: string | null; statements: Statement[]; }
interface Event { kind: 'acquire' | 'release' | 'remove' | 'end'; client: number; discard?: boolean; }
export interface PgPreparedEvidence {
  readonly caseId: CaseId;
  readonly profile: string;
  readonly configuration: { pg: '8.23.1'; drizzle: '1.0.0-rc.5'; max: 1; key: string; tenantIdType: string };
  readonly name: string;
  readonly sql: string;
  readonly expected: unknown;
  readonly actions: unknown[];
  events: Event[];
  oracleBefore: boolean;
  oracleAfter: boolean;
  cleanup: 'pending' | 'local-leases-balanced-outer-owned-pool-cleanup-required';
  completed: boolean;
}

/** Called/awaited inside the existing max1 owned lane. Throws on incomplete closure.
 * Outer ownedPool/fixture remain the only owners of pool/container termination.
 */
export async function pgPreparedCases(context: RlsWork, pool: Pool, profile: RlsProfile,
  evidence: PgPreparedEvidence[]): Promise<void> {
  assert.equal(pool.options.max, 1);
  const schema = sqlTestSchema(profile), { parents, relations } = schema;
  const [a, b] = RLS_TENANTS[profile.type];
  const access = (tenantId: string) => ({ tenantId, principal: { subject: tenantId } });
  const authorizer: TenantAuthorizer = { authorize: async request =>
    request.principal && typeof request.principal === 'object' && 'subject' in request.principal
      && request.principal.subject === request.tenantId ? { tenantId: request.tenantId } : null };
  const options = { pool, relations, authorizer, tenantIdType: profile.type, settingKey: profile.key };
  const db = createTenantDatabase(options);
  const baseline = rlsBaseline(context.fixture.evidence.run);
  // Independent seed oracle, fixed before any protected action.
  const expectedA = baseline.filter(row => row[0] === profile.name && row[1] === 'parent:1' && row[2] === a)
    .map(row => ({ id: Number(row[1].slice('parent:'.length)) }));
  const expectedB = baseline.filter(row => row[0] === profile.name && row[1] === 'parent:2' && row[2] === b)
    .map(row => ({ id: Number(row[1].slice('parent:'.length)) }));
  assert.deepEqual(expectedA, [{ id: 1 }]); assert.deepEqual(expectedB, [{ id: 2 }]);
  const name = `x023_${profile.name}_read`, placeholderName = `x023_${profile.name}_params`;
  const read = (view: TenantQueryDatabase<typeof relations>) => view.select({ id: parents.id }).from(parents).orderBy(parents.id);
  const parameterRead = (view: TenantQueryDatabase<typeof relations>) => view.select({ id: parents.id }).from(parents)
    .where(sql`${parents.id} >= ${sql.placeholder('lo')} AND ${parents.id} <= ${sql.placeholder('hi')} AND (${parents.id} = ${sql.placeholder('pick')} OR ${parents.id} = ${sql.placeholder('pick')})`);
  const text = read(drizzle({ client: pool, relations })).toSQL().sql;
  const parameterText = parameterRead(drizzle({ client: pool, relations })).toSQL().sql;
  const events: Event[] = [], clients = new Map<PoolClient, number>();
  const endListeners = new Map<PoolClient, () => void>();
  let leases = 0, changed = Promise.withResolvers<void>();
  const notify = () => { const old = changed; changed = Promise.withResolvers<void>(); old.resolve(); };
  const identity = (client: PoolClient) => {
    let id = clients.get(client);
    if (id === undefined) {
      id = clients.size + 1; clients.set(client, id);
      const ended = () => { events.push({ kind: 'end', client: identity(client) }); notify(); };
      endListeners.set(client, ended); client.on('end', ended);
    }
    return id;
  };
  const acquired = (client: PoolClient) => { leases++; events.push({ kind: 'acquire', client: identity(client) }); notify(); };
  const released = (error: unknown, client: PoolClient) => {
    leases--; events.push({ kind: 'release', client: identity(client), discard: error === true }); notify();
  };
  const removed = (client: PoolClient) => { events.push({ kind: 'remove', client: identity(client) }); notify(); };
  pool.on('acquire', acquired); pool.on('release', released); pool.on('remove', removed);
  const onClient = async <T>(work: (client: PoolClient) => Promise<T>): Promise<T> => {
    const client = await pool.connect();
    try { return await work(client); } finally { client.release(); }
  };
  const snapshot = async (client: PoolClient, statementName = name): Promise<Session> => {
    const row = (await client.query<{ pid: number; guc: string | null }>(
      "SELECT pg_backend_pid() AS pid,NULLIF(pg_catalog.current_setting($1,true),'') AS guc", [profile.key])).rows[0];
    assert.ok(row); assert.ok(Number.isSafeInteger(row.pid) && row.pid > 0);
    const statements = (await client.query<Statement>(
      'SELECT name,statement,from_sql,generic_plans::text,custom_plans::text FROM pg_prepared_statements WHERE name=$1 ORDER BY name',
      [statementName])).rows;
    return { client: identity(client), ...row, statements };
  };
  const outside = async (proof: PgPreparedEvidence, statementName = name) => onClient(async client => {
    const state = await snapshot(client, statementName); assert.equal(state.guc, null); proof.actions.push({ outside: state }); return state;
  });
  const leasedSnapshot = async (statementName = name) => {
    const last = events.filter(event => event.kind === 'acquire').at(-1); assert.ok(last);
    const client = [...clients].find(([, id]) => id === last.client)?.[0]; assert.ok(client);
    return snapshot(client, statementName);
  };
  const present = (state: Session, statementText = text) => {
    assert.equal(state.statements.length, 1); assert.equal(state.statements[0]!.statement, statementText);
    assert.equal(state.statements[0]!.from_sql, false);
  };
  const same = (left: Session, right: Session) => { assert.equal(right.client, left.client); assert.equal(right.pid, left.pid); };
  const run = async (proof: PgPreparedEvidence, tenant: string) => {
    let observed: Session | undefined;
    await db.transaction(access(tenant), async tx => {
      const rows = await read(tx.db).prepare(name).execute();
      assert.deepEqual(rows, tenant === a ? expectedA : expectedB);
      // max1: the executor currently owns exactly this acquired public client.
      observed = await leasedSnapshot(); assert.equal(observed.guc, tenant); present(observed);
      proof.actions.push({ tenant, sql: text, params: [], rows, inside: observed });
    });
    assert.ok(observed); const clean = await outside(proof); same(observed, clean); present(clean); return clean;
  };
  const waitDiscard = async (state: Session, start: number, proof: PgPreparedEvidence) => {
    let expired = false;
    const timer = setTimeout(() => { expired = true; notify(); }, HOST_LIMITS.closeMs);
    try {
      for (;;) {
        const own = events.slice(start).filter(event => event.client === state.client);
        if (own.some(event => event.kind === 'remove') && own.some(event => event.kind === 'end')) {
          assert.equal(own.filter(event => event.kind === 'remove').length, 1);
          assert.equal(own.filter(event => event.kind === 'end').length, 1);
          assert.equal(own.filter(event => event.kind === 'release' && event.discard).length, 1); break;
        }
        assert.equal(expired, false, 'prepared client close deadline'); await changed.promise;
      }
    } finally { clearTimeout(timer); }
    // Separate pre-existing fixture pool, not the tested backend. Same-role session
    // visibility suffices; privileged fixture oracle below checks the dataset.
    const observations: boolean[] = [], deadline = performance.now() + HOST_LIMITS.closeMs;
    proof.actions.push({ backendAbsenceObservations: observations, old: state });
    for (;;) {
      const rows = (await context.pool.query<{ absent: boolean }>(
        'SELECT NOT EXISTS(SELECT FROM pg_stat_activity WHERE pid=$1) AS absent', [state.pid])).rows;
      assert.equal(rows.length, 1); assert.equal(typeof rows[0]!.absent, 'boolean'); observations.push(rows[0]!.absent);
      if (rows[0]!.absent) break;
      assert.equal(context.signal.aborted, false); assert.ok(performance.now() < deadline, 'old backend absence deadline');
    }
    proof.actions.push({ oldBackendAbsent: true });
  };
  const replacement = async (proof: PgPreparedEvidence, old: Session) => {
    const before = await outside(proof); assert.notEqual(before.pid, old.pid); assert.notEqual(before.client, old.client);
    assert.deepEqual(before.statements, []); const after = await run(proof, b); same(before, after); return after;
  };
  const nativeFailure = (expected: string, proof: PgPreparedEvidence) => (error: unknown): boolean => {
    // Persist the observation before checking the independently fixed expected.
    // A different SQLSTATE is a finding, never erased or accepted as an alternative.
    proof.actions.push({ error: error instanceof DrizzleQueryError && error.cause instanceof DatabaseError
      ? { wrapper: error.name, cause: error.cause.name, sqlstate: error.cause.code, message: error.cause.message }
      : { wrapper: error instanceof Error ? error.name : 'non-error', nativeCause: false } });
    assert.ok(error instanceof DrizzleQueryError); assert.ok(error.cause instanceof DatabaseError);
    assert.equal(error.cause.code, expected);
    return true;
  };
  const perform = async (caseId: CaseId, expected: unknown, work: (proof: PgPreparedEvidence) => Promise<void>, statementName = name) => {
    const proof: PgPreparedEvidence = { caseId, profile: profile.name,
      configuration: { pg: '8.23.1', drizzle: '1.0.0-rc.5', max: 1, key: profile.key, tenantIdType: profile.type },
      name: statementName, sql: statementName === placeholderName ? parameterText : text,
      expected, actions: [], events: [], oracleBefore: false, oracleAfter: false, cleanup: 'pending', completed: false };
    evidence.push(proof); const start = events.length;
    try {
      await context.fixture.oracleRls(baseline); proof.oracleBefore = true;
      await work(proof); await context.fixture.oracleRls(baseline); proof.oracleAfter = true;
      assert.equal(leases, 0); assert.equal(pool.waitingCount, 0);
      proof.cleanup = 'local-leases-balanced-outer-owned-pool-cleanup-required'; proof.completed = true;
    } finally { proof.events = events.slice(start); }
  };
  try {
    await perform('PGP-ABA-NAMED', { sequence: [expectedA, expectedB, expectedA], crossTenant: [], sql: text }, async proof => {
      const before = await outside(proof); assert.deepEqual(before.statements, []);
      for (const tenant of [a, b, a]) same(before, await run(proof, tenant));
      await db.transaction(access(a), async tx => {
        const query = tx.db.select({ id: parents.id }).from(parents).where(sql`${parents.id} = ${sql.placeholder('id')}`).prepare(`x023_${profile.name}_cross`);
        const rows = await query.execute({ id: 2 }); assert.deepEqual(rows, []);
        proof.actions.push({ crossTenant: { name: `x023_${profile.name}_cross`, sql: query.getQuery().sql, params: [2], expected: [], rows } });
      });
      same(before, await outside(proof));
    });
    await perform('PGP-PLACEHOLDERS', { sequence: [expectedA, expectedB, expectedA], bindOrder: ['lo', 'hi', 'pick', 'pick'] }, async proof => {
      const before = await outside(proof, placeholderName); assert.deepEqual(before.statements, []);
      let queryText: string | undefined;
      for (const tenant of [a, b, a]) {
        await db.transaction(access(tenant), async tx => {
          const query = parameterRead(tx.db).prepare(placeholderName);
          const compiled = query.getQuery(); queryText ??= compiled.sql; assert.equal(compiled.sql, queryText);
          assert.equal(compiled.sql, parameterText);
          assert.match(compiled.sql, /\$1/); assert.match(compiled.sql, /\$4/);
          assert.equal(compiled.sql.includes(`'${a}'`), false); assert.equal(compiled.sql.includes(`'${b}'`), false);
          const id = tenant === a ? 1 : 2, expected = tenant === a ? expectedA : expectedB;
          for (const params of [{ lo: 0, hi: 9, pick: id }, { lo: id, hi: id, pick: id }, { lo: 0, hi: 9, pick: id === 1 ? 2 : 1 }, { lo: 0, hi: 9, pick: id }]) {
            const binds = fillPlaceholders(compiled.params, params); assert.deepEqual(binds, [params.lo, params.hi, params.pick, params.pick]);
            const rows = await query.execute(params); assert.deepEqual(rows, params.pick === id ? expected : []);
            proof.actions.push({ tenant, sql: compiled.sql, params, binds, expected: params.pick === id ? expected : [], rows });
          }
          const inside = await leasedSnapshot(placeholderName); same(before, inside); present(inside, compiled.sql);
          assert.equal(inside.guc, tenant); proof.actions.push({ inside });
        });
        const after = await outside(proof, placeholderName); same(before, after); present(after, queryText);
      }
    }, placeholderName);
    await perform('PGP-AUTH-NO-ACQUIRE', { deniedAcquire: 0, deniedCallback: 0, pendingAcquire: 0, pendingCallback: 0 }, async proof => {
      let acquires = 0, callbacks = 0;
      const count = () => { acquires++; }; pool.on('acquire', count);
      const entered = Promise.withResolvers<void>(), resume = Promise.withResolvers<void>();
      let pending: Promise<void> | undefined;
      try {
        for (const [request, expectedCode] of [
          [{ tenantId: '', principal: undefined }, 'TENANT_ACCESS_REQUIRED'],
          [{ tenantId: b, principal: access(a).principal }, 'TENANT_ACCESS_DENIED'],
        ] as const) {
          await assert.rejects(db.transaction(request, async tx => { callbacks++; await read(tx.db).prepare(name).execute(); }), error => {
            assert.ok(error instanceof TenancyError); assert.equal(error.code, expectedCode);
            proof.actions.push({ denied: request.tenantId === '' ? 'missing' : 'spoof', code: error.code, acquires, callbacks }); return true;
          });
          assert.equal(acquires, 0); assert.equal(callbacks, 0);
        }
        const delayed = createTenantDatabase({ ...options, authorizer: { authorize: async () => {
          entered.resolve(); await resume.promise; return { tenantId: a };
        } } });
        pending = delayed.transaction(access(a), async tx => {
          callbacks++; const rows = await read(tx.db).prepare(name).execute(); assert.deepEqual(rows, expectedA);
          const inside = await leasedSnapshot(); assert.equal(inside.guc, a); present(inside);
          proof.actions.push({ tenant: a, sql: text, params: [], expected: expectedA, rows, inside });
        });
        await Promise.race([entered.promise, pending.then(() => { throw new Error('authorization barrier not entered'); })]);
        assert.equal(acquires, 0); assert.equal(callbacks, 0);
        proof.actions.push({ deniedAcquire: 0, deniedCallback: 0, pendingAcquire: acquires, pendingCallback: callbacks });
        resume.resolve(); await pending; assert.equal(acquires, 1); assert.equal(callbacks, 1);
      } finally { resume.resolve(); try { await pending; } finally { pool.off('acquire', count); } }
      await outside(proof);
    });
    await perform('PGP-WORK-ERROR-ROLLBACK', { sqlstate: '22012', dataset: baseline, replacement: expectedB }, async proof => {
      const before = await outside(proof), start = events.length;
      await assert.rejects(db.transaction(access(a), async tx => {
        const rows = await read(tx.db).prepare(name).execute(); assert.deepEqual(rows, expectedA);
        const inside = await leasedSnapshot(); same(before, inside); present(inside); assert.equal(inside.guc, a);
        proof.actions.push({ tenant: a, sql: text, params: [], expected: expectedA, rows, inside });
        const write = { tenantId: a, id: 923, value: `${context.fixture.evidence.run}_prepared_rollback` };
        assert.deepEqual(await tx.db.insert(parents).values(write).returning({ id: parents.id }), [{ id: 923 }]);
        proof.actions.push({ temporaryWrite: write }); await tx.db.execute(sql`SELECT 1 / 0`);
      }), nativeFailure('22012', proof));
      await waitDiscard(before, start, proof); await context.fixture.oracleRls(baseline); await replacement(proof, before);
    });
    await perform('PGP-HEALTHY-REUSE', { rollback: 'same-session', gucAfter: null, next: expectedB }, async proof => {
      const before = await run(proof, a);
      await onClient(async client => {
        const initial = await snapshot(client); same(before, initial); assert.equal(initial.guc, null);
        try {
          await client.query('BEGIN'); await client.query('SELECT pg_catalog.set_config($1,$2,true)', [profile.key, a]);
          const direct = drizzle({ client, relations }); const rows = await read(direct).prepare(name).execute(); assert.deepEqual(rows, expectedA);
          const inside = await snapshot(client); same(before, inside); assert.equal(inside.guc, a);
          proof.actions.push({ direct: 'BEGIN/set_config LOCAL/prepared/ROLLBACK', rows, inside });
        } finally { await client.query('ROLLBACK'); }
        const after = await snapshot(client); same(before, after); assert.equal(after.guc, null); present(after);
        proof.actions.push({ directRollbackAfter: after });
      });
      same(before, await run(proof, b));
    });
    await perform('PGP-RECONNECT-REPREPARE', { sameName: name, sameSql: text, replacement: expectedB }, async proof => {
      const old = await run(proof, a), start = events.length;
      const client = await pool.connect();
      try { same(old, await snapshot(client)); } finally { client.release(true); }
      await waitDiscard(old, start, proof); await replacement(proof, old);
    });
    await perform('PGP-DISCARD-PLANS', { command: 'DISCARD PLANS', nameRetained: true, next: expectedA }, async proof => {
      const before = await run(proof, b);
      await onClient(async client => {
        const initial = await snapshot(client); same(before, initial); present(initial);
        const command = await client.query('DISCARD PLANS'); assert.equal(command.command, 'DISCARD');
        const after = await snapshot(client); same(before, after); present(after); assert.equal(after.guc, null);
        proof.actions.push({ command: 'DISCARD PLANS', before: initial, after });
      });
      same(before, await run(proof, a));
    });
    await perform('PGP-DEALLOCATE-CLIENT-STATE', { sqlstate: '26000', sameName: name, sameSql: text, retry: false, replacement: expectedB }, async proof => {
      const before = await run(proof, a);
      await onClient(async client => {
        same(before, await snapshot(client));
        // Closed generated identifier, never input/tenant-derived SQL.
        assert.match(name, /^x023_(text|uuid|override)_read$/);
        const command = `DEALLOCATE "${name}"`; await client.query(command);
        const after = await snapshot(client); same(before, after); assert.deepEqual(after.statements, []); assert.equal(after.guc, null);
        proof.actions.push({ command, after });
      });
      const start = events.length;
      await assert.rejects(db.transaction(access(a), async tx => {
        // Rebuilt in this lease; no escaped prepared handle and no implicit retry.
        const rows = await read(tx.db).prepare(name).execute(); proof.actions.push({ unexpectedSuccess: rows });
      }), nativeFailure('26000', proof));
      await waitDiscard(before, start, proof); await replacement(proof, before);
    });
    // Independent literal closure: frequency, no omission/duplicate/extra cases.
    const own = evidence.filter(proof => proof.profile === profile.name);
    assert.deepEqual(own.map(proof => proof.caseId).sort(), [...CASES].sort());
    assert.ok(own.every(proof => proof.completed && proof.oracleBefore && proof.oracleAfter && proof.cleanup !== 'pending'));
  } finally {
    pool.off('acquire', acquired); pool.off('release', released); pool.off('remove', removed);
    for (const [client, listener] of endListeners) client.off('end', listener);
  }
}
