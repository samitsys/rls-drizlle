// Explicit Docker lane, NOT a node:test entrypoint. Lane source: Story050
// §Critérios de aceite/Matriz CQ01-CQ23. Proves ContextDatabase.query()/
// ContextTransaction.query() (src/drizzle/transaction.ts + executor.ts) over
// a REAL PostgreSQL+RLS (createContextDatabase), reusing the frozen
// `fixtureContext` schema/profiles (context-fixture.ts, context-test-schema.ts)
// — no new DDL. Pure-engine mechanics (FIFO/BUSY/blacklist/params) are proved
// in tests/transaction.test.ts (CQ01-04/17/19-22); this lane proves what only
// a real connection/transaction/role can prove: same backend, same commit/
// rollback, GUC restoration, instance/branch isolation, RLS, connection reuse.
import assert from 'node:assert/strict';
import pg from 'pg';
import { sql } from 'drizzle-orm';
import {
  HarnessError, localDocker, PostgresFixture, safeCode, signalScope,
} from './support/postgres-harness.js';
import { createContextDatabase } from '../src/drizzle/index.js';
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

const authorizer: ContextAuthorizer<D, P> = {
  async authorize(request) {
    switch (request.profile) {
      case 'organization': return { profile: 'organization', values: { organization: ids.organizationA } };
      case 'identity': return { profile: 'identity', values: { subject: ids.subjectA } };
      case 'accounts_subject':
        if (request.principal === wide) return { profile: 'accounts_subject', values: { organization: ids.organizationA, subject: ids.subjectA, accounts: [ids.accountA, accountA2] } };
        if (request.principal === narrow) return { profile: 'accounts_subject', values: { organization: ids.organizationA, subject: ids.subjectA, accounts: [ids.accountA] } };
        return null;
      default: return null;
    }
  },
};

const noHang = <T>(operation: Promise<T>): Promise<T> => {
  let timer: NodeJS.Timeout | undefined;
  return Promise.race([operation, new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new HarnessError('PRIVATE_FAILURE')), 5000); // deadlock
  })]).finally(() => clearTimeout(timer));
};
const codeOf = (error: unknown): string => error instanceof TenancyError ? error.code : 'UNEXPECTED';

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
    const pidOf = sql<{ pid: number }>`SELECT pg_backend_pid() AS pid`;

    // CQ05: a SECOND, distinct ContextDatabase instance never shares this
    // instance's ALS frame — its own query() fails CONTEXT_NOT_ACTIVE even
    // while db's transaction is active; both instances active at once never
    // cross (different physical connections, structurally distinct ALS).
    const dbSecond = createContextDatabase({ pool, relations: contextSchema.contextRelations, context: fixtureContext, authorizer });
    let crossInstance = 'NONE';
    await db.transaction({ profile: 'organization', principal: {} }, async () => {
      try { await dbSecond.query('SELECT 1'); } catch (error) { crossInstance = codeOf(error); }
    });
    assert.equal(crossInstance, 'CONTEXT_NOT_ACTIVE');
    const [pidFirstInstance, pidSecondInstance] = await Promise.all([
      db.transaction({ profile: 'organization', principal: {} }, async tx => (await tx.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid),
      dbSecond.transaction({ profile: 'organization', principal: {} }, async tx => (await tx.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid),
    ]);
    assert.notEqual(pidFirstInstance, pidSecondInstance); // two leases, two connections, never crossed

    // CQ06: two concurrent SIBLING branches (withContext children) under the
    // SAME parent, each calling query(): FIFO on the same connection, each
    // sees its OWN pid (same one, since it's one physical connection), never
    // a stale/foreign branch's result.
    const siblingResult = await db.transaction({ profile: 'accounts_subject', principal: wide }, async tx => {
      const [a, b] = await Promise.all([
        tx.withContext({ profile: 'organization', principal: {} }, async child => (await child.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid),
        tx.withContext({ profile: 'identity', principal: {} }, async child => (await child.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid),
      ]);
      const parentPid = (await tx.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid;
      return { a, b, parentPid };
    });
    assert.equal(siblingResult.a, siblingResult.parentPid); assert.equal(siblingResult.b, siblingResult.parentPid);

    // CQ07/CQ08/CQ09: same backend as tx.db; sees own uncommitted write; an
    // INSERT via query() is undone by an external ROLLBACK (caught rollback()).
    const sameBackend = await db.transaction({ profile: 'accounts_subject', principal: wide }, async tx => {
      const viaDb = (await tx.db.execute(pidOf, 'objects'))[0]!.pid;
      const viaQuery = (await tx.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid;
      await tx.db.insert(contextSchema.accounts).values({ organizationId: ids.organizationA, subjectId: ids.subjectA, accountId: accountA2, id: 51, value: 'cq08-uncommitted' });
      const seenByQuery = await tx.query<{ id: number }>(
        "SELECT id FROM context_fixture.accounts WHERE organization_id = $1 AND id = $2", [ids.organizationA, 51],
      );
      return { viaDb, viaQuery, seenByQueryCount: seenByQuery.rows.length };
    });
    assert.equal(sameBackend.viaDb, sameBackend.viaQuery);
    assert.equal(sameBackend.seenByQueryCount, 1); // query() saw the tx's own uncommitted INSERT

    // QA finding TEST-001: rowCount must come from the real pg driver
    // response, never from rows.length — proven by an UPDATE without
    // RETURNING, where `rows` is always empty but `rowCount` still reports
    // the real affected-row count. A fixture-only proof (transaction.test.ts)
    // cannot distinguish rowCount from rows.length; this one can.
    const rowCountProof = await db.transaction({ profile: 'accounts_subject', principal: wide }, async tx => {
      await tx.query(
        'INSERT INTO context_fixture.accounts (organization_id, subject_id, account_id, id, value) VALUES ($1, $2, $3, $4, $5)',
        [ids.organizationA, ids.subjectA, accountA2, 70, 'rowcount-proof'],
      );
      const updated = await tx.query(
        "UPDATE context_fixture.accounts SET value = 'rowcount-proof-updated' WHERE organization_id = $1 AND id = $2",
        [ids.organizationA, 70],
      );
      await tx.query('DELETE FROM context_fixture.accounts WHERE organization_id = $1 AND id = $2', [ids.organizationA, 70]);
      return { rowsLength: updated.rows.length, rowCount: updated.rowCount };
    });
    assert.equal(rowCountProof.rowsLength, 0); // UPDATE without RETURNING never returns rows
    assert.equal(rowCountProof.rowCount, 1); // but rowCount still reports the real affected-row count from pg

    let rollbackOutcome = 'NONE';
    await db.transaction({ profile: 'accounts_subject', principal: wide }, async tx => {
      await tx.query(
        "INSERT INTO context_fixture.accounts (organization_id, subject_id, account_id, id, value) VALUES ($1, $2, $3, $4, $5)",
        [ids.organizationA, ids.subjectA, accountA2, 52, 'cq09-must-be-rolled-back'],
      );
      try { tx.rollback(); } catch (error) { rollbackOutcome = codeOf(error); }
    }).catch(() => { /* root rollback is an expected final rejection, already asserted by code above */ });
    assert.equal(rollbackOutcome, 'TENANT_TRANSACTION_ROLLBACK');
    const afterRollback = await db.transaction({ profile: 'accounts_subject', principal: wide }, async tx =>
      tx.query<{ id: number }>("SELECT id FROM context_fixture.accounts WHERE organization_id = $1 AND id = $2", [ids.organizationA, 52]));
    assert.equal(afterRollback.rows.length, 0); // the INSERT via query() never survived the rollback

    // CQ10: query() sees the COMMIT of a withContext sibling that ran before
    // it in the FIFO queue (same transaction, read-your-writes).
    const queueVisibility = await db.transaction({ profile: 'accounts_subject', principal: wide }, async tx => {
      await tx.withContext({ profile: 'accounts_subject', principal: wide }, async child => {
        await child.db.insert(contextSchema.accounts).values({ organizationId: ids.organizationA, subjectId: ids.subjectA, accountId: accountA2, id: 53, value: 'cq10-visible-after-child' });
      });
      return tx.query<{ id: number }>("SELECT id FROM context_fixture.accounts WHERE organization_id = $1 AND id = $2", [ids.organizationA, 53]);
    });
    assert.equal(queueVisibility.rows.length, 1);
    await db.transaction({ profile: 'accounts_subject', principal: wide }, async tx => {
      await tx.query("DELETE FROM context_fixture.accounts WHERE organization_id = $1 AND id IN (51, 53)", [ids.organizationA]);
    });

    // CQ11: after a withContext child (different profile => different GUC)
    // completes, the PARENT's own query() sees its OWN GUC restored, not the
    // child's leaked value.
    const restoration = await db.transaction({ profile: 'accounts_subject', principal: wide }, async tx => {
      const beforeChild = (await tx.query<{ tid: string | null }>("SELECT current_setting('app.tenant_id', true) AS tid")).rows[0]!.tid;
      await tx.withContext({ profile: 'organization', principal: {} }, async child => {
        const duringChild = (await child.query<{ tid: string | null }>("SELECT current_setting('app.tenant_id', true) AS tid")).rows[0]!.tid;
        assert.equal(duringChild, ids.organizationA); // same org, but via the organization profile
      });
      const afterChild = (await tx.query<{ tid: string | null }>("SELECT current_setting('app.tenant_id', true) AS tid")).rows[0]!.tid;
      return { beforeChild, afterChild };
    });
    assert.equal(restoration.beforeChild, restoration.afterChild); // parent's own GUC restored, not left as the child's

    // T04: parent writes A via query(); a REAL savepoint child (tx.transaction())
    // writes B via query() then throws (forcing ROLLBACK TO SAVEPOINT); the
    // parent recovers and writes C via query(). After the external commit: A
    // and C are present, B is absent — exercises the Story048 savepoint
    // guarantee through query() at every step (parent write, child write, the
    // write AFTER recovery), not just the restore-only case CQ11 already covers.
    await db.transaction({ profile: 'accounts_subject', principal: wide }, async tx => {
      const insert = (id: number, value: string) => tx.query(
        'INSERT INTO context_fixture.accounts (organization_id, subject_id, account_id, id, value) VALUES ($1, $2, $3, $4, $5)',
        [ids.organizationA, ids.subjectA, accountA2, id, value],
      );
      await insert(60, 't04-a');
      const childFailure = new Error('t04-deliberate-child-failure');
      await assert.rejects(tx.transaction(async child => {
        await child.query(
          'INSERT INTO context_fixture.accounts (organization_id, subject_id, account_id, id, value) VALUES ($1, $2, $3, $4, $5)',
          [ids.organizationA, ids.subjectA, accountA2, 61, 't04-b-must-be-rolled-back'],
        );
        throw childFailure;
      }), error => error === childFailure);
      await insert(62, 't04-c');
    });
    const t04Rows = await db.transaction({ profile: 'accounts_subject', principal: wide }, async tx =>
      tx.query<{ id: number }>('SELECT id FROM context_fixture.accounts WHERE organization_id = $1 AND id IN (60, 61, 62) ORDER BY id', [ids.organizationA]));
    assert.deepEqual(t04Rows.rows.map(row => row.id), [60, 62]); // A and C present, B rolled back
    await db.transaction({ profile: 'accounts_subject', principal: wide }, async tx => {
      await tx.query('DELETE FROM context_fixture.accounts WHERE organization_id = $1 AND id IN (60, 61, 62)', [ids.organizationA]);
    });

    // T27: mutating the array the authorizer returned, AFTER resolution but
    // WHILE the transaction (and its query()) is running, never changes the
    // metadata/GUC query() observes — ContextScope snapshots/freezes the
    // resolution before the callback runs (same invariant context-runtime.test.ts
    // already proves generically), exercised here specifically through query().
    const mutableAccounts = [ids.accountA, accountA2];
    const mutableAuthorizer: ContextAuthorizer<D, P> = {
      async authorize(request) {
        if (request.profile !== 'accounts_subject') return null;
        return { profile: 'accounts_subject', values: { organization: ids.organizationA, subject: ids.subjectA, accounts: mutableAccounts } };
      },
    };
    const dbMutable = createContextDatabase({ pool, relations: contextSchema.contextRelations, context: fixtureContext, authorizer: mutableAuthorizer });
    const bogusAccount = '99999999-9999-4999-8999-999999999999';
    const t27 = await dbMutable.transaction({ profile: 'accounts_subject', principal: {} }, async (tx, metadata) => {
      const beforeMutation = [...metadata.values.accounts].sort();
      mutableAccounts.push(bogusAccount); // mutate the ORIGINAL array post-resolution, while query() still has to run
      const rows = await tx.query<{ account_id: string }>('SELECT account_id FROM context_fixture.accounts WHERE organization_id = $1', [ids.organizationA]);
      return { beforeMutation, afterMutation: [...metadata.values.accounts].sort(), sawBogusAccount: rows.rows.some(row => row.account_id === bogusAccount) };
    });
    assert.deepEqual(t27.beforeMutation, t27.afterMutation); // metadata snapshot immune to post-hoc mutation of the source array
    assert.equal(t27.sawBogusAccount, false); // query()/RLS never authorized the account pushed after resolution

    // CQ13: a retained tx handle, used AFTER its transaction() callback has
    // already returned (frame closed), rejects query() TENANT_SCOPE_CLOSED.
    let retained: { readonly query: (text: string) => Promise<unknown> } | undefined;
    await db.transaction({ profile: 'organization', principal: {} }, async tx => { retained = tx; });
    assert.ok(retained);
    let closedCode = 'NONE';
    try { await retained.query('SELECT 1'); } catch (error) { closedCode = codeOf(error); }
    assert.equal(closedCode, 'TENANT_SCOPE_CLOSED');

    // CQ14: a fire-and-forget query() never awaited by the callback still
    // keeps the transaction open until it settles — proven by real elapsed
    // time (pg_sleep), not just a mock. Exactly like a real pending child
    // (M10/CTX10 in transaction.test.ts), the callback returning early makes
    // the transaction TENANT_TRANSACTION_INCOMPLETE (never silently commits
    // with work still in flight) — but drain() still awaits the query itself
    // before the transaction settles, which the elapsed time proves.
    const lateStart = performance.now();
    let queryObservedDoneBeforeSettle = false;
    const lateCode = await db.transaction({ profile: 'organization', principal: {} }, async tx => {
      void tx.query('SELECT pg_sleep(0.3)').then(() => { queryObservedDoneBeforeSettle = true; });
      return 'callback-returns-immediately';
    }).then(() => 'COMMITTED', (error: unknown) => codeOf(error));
    const lateElapsedMs = performance.now() - lateStart;
    assert.equal(lateCode, 'TENANT_TRANSACTION_INCOMPLETE');
    assert.equal(queryObservedDoneBeforeSettle, true); // drain() awaited it before the transaction/frame closed
    assert.ok(lateElapsedMs >= 280, `expected >=280ms elapsed (pg_sleep 0.3s awaited), got ${lateElapsedMs}`);

    // CQ15: RLS real, non-superuser role (fixture_app) — query() on the narrow
    // (single-account) profile never sees the wide profile's second account.
    const rlsNarrow = await db.transaction({ profile: 'accounts_subject', principal: narrow }, async tx =>
      tx.query<{ id: number }>("SELECT account_id FROM context_fixture.accounts WHERE organization_id = $1", [ids.organizationA]));
    const distinctAccountsSeen = new Set(rlsNarrow.rows.map(row => String((row as unknown as { account_id: string }).account_id ?? row)));
    const rlsNarrowRaw = await db.transaction({ profile: 'accounts_subject', principal: narrow }, async tx =>
      tx.query<{ account_id: string }>('SELECT account_id FROM context_fixture.accounts'));
    assert.ok(rlsNarrowRaw.rows.every(row => row.account_id === ids.accountA)); // never the wide-only accountA2
    void distinctAccountsSeen;

    // CQ16: connection reuse — after a transaction using query() releases its
    // connection, a LATER, unrelated transaction on the (possibly reused) pool
    // connection never observes residual GUC from the earlier query()'s context.
    await db.transaction({ profile: 'organization', principal: {} }, async tx => { await tx.query('SELECT 1'); });
    const freshGuc = await db.transaction({ profile: 'identity', principal: {} }, async tx =>
      tx.query<{ tid: string | null }>("SELECT current_setting('app.tenant_id', true) AS tid"));
    // Postgres resets a once-defined custom GUC placeholder to '' (not NULL) at
    // end of the transaction that first created it on this session/connection —
    // documented native behavior, not a leak. The actual guarantee: the VALUE
    // of the prior tenant (organizationA) never survives into this unrelated
    // identity-profile transaction, which never even declares app.tenant_id.
    assert.notEqual(freshGuc.rows[0]!.tid, ids.organizationA);

    // CQ18: a real SQL failure in query() taints the transaction; the NEXT
    // queued query() on the same frame never runs as if nothing happened.
    let secondRan = false, firstFailed = 'NONE', secondOutcome = 'NONE';
    const faultOutcome = await db.transaction({ profile: 'organization', principal: {} }, async tx => {
      const first = tx.query('SELECT 1/0').catch((error: unknown) => { firstFailed = codeOf(error) === 'UNEXPECTED' ? 'SQL_ERROR' : codeOf(error); throw error; });
      const second = tx.query('SELECT 2').then(() => { secondRan = true; }).catch((error: unknown) => { secondOutcome = codeOf(error); });
      await Promise.allSettled([first, second]);
      return 'done';
    }).then(() => 'COMMITTED', (error: unknown) => codeOf(error) === 'UNEXPECTED' ? 'TAINTED' : codeOf(error));
    assert.equal(firstFailed, 'SQL_ERROR');
    assert.equal(secondRan, false); // never ran as if the prior failure hadn't happened
    assert.equal(faultOutcome, 'TAINTED'); // division-by-zero taints via sqlReasons; no silent commit
    void secondOutcome;

    const deadlockCheck = await noHang(db.transaction({ profile: 'organization', principal: {} }, async tx => tx.query('SELECT 1')));
    assert.ok(Array.isArray(deadlockCheck.rows));

    await pool.end();
    await pg_.cleanup();
    if (scope.signal.aborted) throw new HarnessError('CANCELLED');

    process.stdout.write(`${JSON.stringify({ schemaVersion: 1, claim: 'private-context-query-active-connection-only-no-product-authorization', node: process.version,
      results: {
        crossInstanceRejected: crossInstance === 'CONTEXT_NOT_ACTIVE', instancesNeverCrossed: pidFirstInstance !== pidSecondInstance,
        siblingSamePid: siblingResult.a === siblingResult.parentPid && siblingResult.b === siblingResult.parentPid,
        sameBackendAsTxDb: sameBackend.viaDb === sameBackend.viaQuery, sawOwnUncommittedWrite: sameBackend.seenByQueryCount === 1,
        insertUndoneByRollback: afterRollback.rows.length === 0, queueVisibilityOk: queueVisibility.rows.length === 1,
        gucRestoredAfterChild: restoration.beforeChild === restoration.afterChild,
        closedFrameRejected: closedCode === 'TENANT_SCOPE_CLOSED',
        pendingQueryAwaitedBeforeClose: queryObservedDoneBeforeSettle, lateElapsedMs,
        rlsNarrowNeverSeesWideAccount: rlsNarrowRaw.rows.every(row => row.account_id === ids.accountA),
        noResidualGucAfterReuse: freshGuc.rows[0]!.tid !== ids.organizationA,
        faultTaintsAndBlocksNext: faultOutcome === 'TAINTED' && secondRan === false,
        t04ParentChildRecoveryWriteOk: t04Rows.rows.map(row => row.id).join(',') === '60,62',
        t27ContextImmuneToPostHocMutation: JSON.stringify(t27.beforeMutation) === JSON.stringify(t27.afterMutation) && t27.sawBogusAccount === false,
        rowCountFromRealDriverNotRowsLength: rowCountProof.rowsLength === 0 && rowCountProof.rowCount === 1,
      } })}\n`);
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
