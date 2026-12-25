// STAGED012, explicit future PG/HTTP lane. No automatic node:test DB discovery.
// One real fixture owner, using the existing004/010 lifecycle in this process;
// no delegated acquisition, resource-ID IPC or additional supervisor.
// Source-authored only: runtime still requires separate security/apply admission.
import assert from 'node:assert/strict';
import pg from 'pg';
import type { PoolClient } from 'pg';
import { TenancyError } from '../src/index.js';
import { HarnessError, localDocker, PostgresFixture, signalScope } from './support/postgres-harness.js';
import { executeRlsFixture, HOST_LIMITS } from './support/rls-fixture.js';
import {
  assertGate, bootHttp, bounded, CANARY, credentials, deferred, forbidden, http, HttpState,
  payload, usingCleanup,
  bootContextHttp, contextHttpState,
} from './support/nest-http-app.js';
import type { FaultAction, HttpReply, Payload } from './support/nest-http-app.js';
import { executeContextFixture } from './support/context-fixture.js';
import { CONTEXT_IDS as ids } from './support/context-fixture-cases.js';

type Application = Awaited<ReturnType<typeof bootHttp>>;
interface Owner { closed: boolean; endCalls: number; }
interface CaseRecord { id: string; state: 'PASS'; }
const rows = (tenant: 'A' | 'B', run: string) => [{ tenantId: tenant, id: tenant === 'A' ? 1 : 2, value: `${run}_${tenant}` }];
function expected(reply: HttpReply, tenant: 'A' | 'B', run: string): Payload {
  const data = payload(reply); assert.equal(data.tenant, tenant); assert.deepEqual(data.rows, rows(tenant, run));
  return data;
}
function errorResponse(reply: HttpReply, status: number): void {
  assert.equal(reply.status, status); assert.equal(forbidden.test(reply.body), false);
  assert.deepEqual(JSON.parse(reply.body), { error: 'REQUEST_FAILED' });
}
async function intentionalFault(app: Application, state: HttpState, action: FaultAction): Promise<void> {
  const ticket = state.armFault(action);
  errorResponse(await http(app.url, `/${action}`, [...credentials('A'), 'X-Fault-Ticket', ticket]), 500);
  state.assertFault(ticket, action);
}

async function useApplication<T>(fixture: PostgresFixture, owners: Set<Owner>, max: number,
  work: (app: Application, state: HttpState) => Promise<T>): Promise<T> {
  const state = new HttpState(fixture.evidence.run);
  const endpoint = await fixture.endpoint(); // Only the freshly owned fixture can supply the target.
  const pool = new pg.Pool({ ...endpoint, ssl: false, max, connectionTimeoutMillis: HOST_LIMITS.connectionMs,
    statement_timeout: HOST_LIMITS.statementMs, query_timeout: HOST_LIMITS.queryMs,
    idleTimeoutMillis: 30_000, options: '-c search_path=pg_catalog' });
  const owner = { closed: false, endCalls: 0 }; owners.add(owner);
  const connected = new Set<PoolClient>(); const socketsGone = deferred<void>(); let closing = false;
  pool.on('connect', client => connected.add(client));
  pool.on('remove', client => { connected.delete(client); if (closing && connected.size === 0) socketsGone.resolve(); });
  let poolErrors = 0; pool.on('error', () => { poolErrors++; });
  let app: Application | undefined;
  return usingCleanup(async () => {
    app = await bootHttp(pool, state); const result = await work(app, state);
    assert.equal(poolErrors, 0); return result;
  }, async () => {
    const cleanupErrors: unknown[] = [];
    const current = app;
    const stop = current ? Promise.resolve().then(() => current.close()) : undefined;
    if (stop) void stop.catch(() => {});
    state.unblock();
    try { await state.drain(); } catch (error) { cleanupErrors.push(error); }
    if (stop) try { await bounded(stop, 'HTTP application close'); } catch (error) { cleanupErrors.push(error); }
    if (app && stop) try { await app.assertListenerClosed(); } catch (error) { cleanupErrors.push(error); }
    app?.detach();
    try {
      assert.equal(pool.ending, false); assert.equal(pool.ended, false); // Library must never own end().
      closing = true; owner.endCalls++; await bounded(pool.end(), 'consumer Pool end', HOST_LIMITS.closeMs);
      if (connected.size === 0) socketsGone.resolve(); await bounded(socketsGone.promise, 'consumer socket removes');
      assert.equal(owner.endCalls, 1); assert.equal(pool.totalCount, 0); assert.equal(pool.waitingCount, 0);
      assert.equal(connected.size, 0);
    } catch (error) { cleanupErrors.push(error); }
    if (!state.httpQuiescent || state.active.size !== 0) cleanupErrors.push(new HarnessError('HTTP_RESOURCE_RESIDUAL'));
    if (cleanupErrors.length) throw new AggregateError(cleanupErrors, 'HTTP application resource cleanup failed');
    owner.closed = true; // Includes HTTP/listener/work AND consumer Pool; never just pool.end().
  });
}

async function runHttpMatrix(fixture: PostgresFixture, owners: Set<Owner>): Promise<CaseRecord[]> {
  const completed: CaseRecord[] = [];
  async function scenario(id: string, max: number, work: (app: Application, state: HttpState) => Promise<void>) {
    if (fixture.cancelled) throw new HarnessError('CANCELLED');
    await useApplication(fixture, owners, max, work);
    await fixture.oracleRls(); // Independent closed admin oracle of the original010 dataset.
    completed.push({ id, state: 'PASS' });
  }
  await scenario('HTTP-01.order-and-canonical-A-B', 1, async (app, state) => {
    const release = deferred<void>(); state.authorizeGate = release.promise;
    const pending = http(app.url, '/rows', credentials('A', 'alpha')); void pending.catch(() => {});
    try {
      await bounded(state.authorizeEntered.promise, 'authorization entered');
      assert.equal(state.acquires, 0); assert.equal(state.works, 0);
      release.resolve(); expected(await pending, 'A', state.run);
      assert.deepEqual(state.trace.slice(0, 4).map(event => event.phase), ['auth', 'authorize', 'acquire', 'work']);
      state.authorizeGate = undefined; expected(await http(app.url, '/rows', credentials('B')), 'B', state.run);
    } finally { release.resolve(); await Promise.allSettled([pending]); }
  });
  for (const variant of ['missing', 'malformed', 'forged', 'expired'] as const) {
    await scenario(`AUTH-01/04.${variant}-credential`, 1, async (app, state) => {
      const headers = variant === 'missing' ? ['X-Tenant', 'A'] : ['Authorization',
        variant === 'malformed' ? 'not-bearer' : variant === 'expired' ? 'Bearer fixture-expired' : 'Bearer fixture-forged', 'X-Tenant', 'A'];
      errorResponse(await http(app.url, '/rows', headers), 401);
      assert.equal(state.acquires, 0); assert.equal(state.works, 0); assert.equal(state.authorizations, 0);
    });
  }
  await scenario('AUTH-04.membership-spoofing', 1, async (app, state) => {
    errorResponse(await http(app.url, '/rows', credentials('A', 'B')), 403);
    assert.equal(state.authorizations, 1); assert.equal(state.acquires, 0); assert.equal(state.works, 0);
  });
  for (const variant of ['missing', 'empty', 'duplicate', 'comma'] as const) {
    await scenario(`AUTH-04.${variant}-tenant-header`, 1, async (app, state) => {
      const base = ['Authorization', 'Bearer fixture-valid-a'];
      const headers = variant === 'missing' ? base : [...base, 'X-Tenant', variant === 'empty' ? '' : variant === 'comma' ? 'A,B' : 'A',
        ...(variant === 'duplicate' ? ['X-Tenant', 'B'] : [])];
      errorResponse(await http(app.url, '/rows', headers), 400);
      assert.equal(state.acquires, 0); assert.equal(state.works, 0); assert.equal(state.authorizations, 0);
    });
  }
  await scenario('AUTH-04.host-and-path-not-authority', 1, async (app, state) => {
    errorResponse(await http(app.url, '/rows', [...credentials('A'), 'Host', 'foreign.invalid']), 400);
    const path = await http(app.url, '/rows/%252fB', credentials('A'));
    assert(path.status >= 400 && path.status < 500); assert.equal(forbidden.test(path.body), false);
    assert.equal(state.acquires, 0); assert.equal(state.works, 0);
  });
  await scenario('HTTP-02.public-route-no-bypass', 1, async (app, state) => {
    const publicReply = await http(app.url, '/public', []); assert.equal(publicReply.status, 200);
    errorResponse(await http(app.url, '/public/protected', []), 403);
    assert.equal(state.acquires, 0); assert.equal(state.works, 0);
  });
  await scenario('HTTP-01.write-own-and-erase', 1, async (app, state) => {
    const write = payload(await http(app.url, '/write', credentials('A')));
    assert.deepEqual(write.rows, [...rows('A', state.run), { tenantId: 'A', id: 41, value: `${state.run}_http_temp` }]);
    expected(await http(app.url, '/rows', credentials('B')), 'B', state.run);
    expected(await http(app.url, '/erase', credentials('A')), 'A', state.run);
  });
  for (const action of ['cross', 'rollback', 'sql-error', 'reject'] as const) {
    await scenario(`HTTP-02.${action}-redacted-rollback`, 1, async (app, state) => {
      await intentionalFault(app, state, action);
      expected(await http(app.url, '/rows', credentials('B')), 'B', state.run);
      expected(await http(app.url, '/rows', credentials('A')), 'A', state.run);
    });
  }
  for (const fault of ['throw', 'aggregate'] as const) {
    await scenario(`AUTH-02.${fault}-redaction`, 1, async (app, state) => {
      state.authorizerFailure = fault === 'throw' ? new Error(CANARY)
        : new AggregateError([new Error(CANARY)], CANARY); // External auth fault, NOT a fabricated native rollback proof.
      errorResponse(await http(app.url, '/rows', credentials('A')), 500);
      assert.equal(state.acquires, 0); assert.equal(state.works, 0);
    });
  }
  await scenario('CTX-01/TX-03.sequential-A-B-A-real-reuse', 1, async (app, state) => {
    const a = expected(await http(app.url, '/rows', credentials('A')), 'A', state.run);
    const b = expected(await http(app.url, '/rows', credentials('B')), 'B', state.run);
    const again = expected(await http(app.url, '/rows', credentials('A')), 'A', state.run);
    assert.equal(a.pid, b.pid); assert.equal(b.pid, again.pid);
  });
  await scenario('CTX-01/HTTP-02.concurrent-A-B-barriers', 2, async (app, state) => {
    const aGate = state.gate('a'), bGate = state.gate('b');
    const a = http(app.url, '/rows', [...credentials('A'), 'X-Work-Slot', 'a']);
    const b = http(app.url, '/rows', [...credentials('B'), 'X-Work-Slot', 'b']);
    void a.catch(() => {}); void b.catch(() => {});
    try {
      await bounded(Promise.all([aGate.entered.promise, bGate.entered.promise]), 'overlap both native transactions');
      assert.equal(state.active.size, 2); aGate.release.resolve();
      const aData = expected(await a, 'A', state.run); assert.equal(state.active.size, 1);
      bGate.release.resolve(); const bData = expected(await b, 'B', state.run); assert.notEqual(aData.pid, bData.pid);
    } finally { state.unblock(); await Promise.allSettled([a, b]); }
  });
  await scenario('CTX-01/HTTP-02.failure-A-while-B-active', 2, async (app, state) => {
    const gate = state.gate('b');
    const b = http(app.url, '/rows', [...credentials('B'), 'X-Work-Slot', 'b']); void b.catch(() => {});
    try {
      await bounded(gate.entered.promise, 'B native transaction before A failure');
      await intentionalFault(app, state, 'reject');
      assert.equal(state.active.size, 1); gate.release.resolve(); expected(await b, 'B', state.run);
      expected(await http(app.url, '/rows', credentials('A')), 'A', state.run);
    } finally { state.unblock(); await Promise.allSettled([b]); }
  });
  await scenario('DI-02/CTX-01.two-HTTP-contexts-independent', 1, async (appA, stateA) => {
    await useApplication(fixture, owners, 1, async (appB, stateB) => {
      assert.notEqual(appA.db, appB.db); assert.notEqual(stateA.principalA, stateB.principalA);
      stateA.peer = { db: appB.db, access: { tenantId: 'B', principal: stateB.principalB } };
      const release = deferred<void>(); stateA.authorizeGate = release.promise;
      const a = http(appA.url, '/rows', credentials('A')); void a.catch(() => {});
      try {
        await bounded(stateA.authorizeEntered.promise, 'app A pending authorizer');
        assert.equal(stateA.acquires, 0); expected(await http(appB.url, '/rows', credentials('B')), 'B', stateB.run);
        release.resolve(); expected(await a, 'A', stateA.run); stateA.authorizeGate = undefined;
        expected(await http(appA.url, '/peer', credentials('A')), 'A', stateA.run);
        assert.deepEqual(stateA.peerRows, rows('B', stateB.run)); assert.equal(stateA.peerTenant, 'B');
        await appA.close();
        expected(await http(appB.url, '/rows', credentials('B')), 'B', stateB.run);
        const before = stateB.acquires;
        await assert.rejects(async () => appB.db.transaction({ tenantId: 'A', principal: stateA.principalA }, async () => {
          throw new Error('UNEXPECTED_CROSS_APP_IDENTITY');
        }), error => error instanceof TenancyError && error.code === 'TENANT_ACCESS_DENIED');
        assert.equal(stateB.acquires, before);
      } finally { release.resolve(); await Promise.allSettled([a]); }
    });
  });
  await scenario('CTX-02.closed-descendant-refuses-new-transaction', 1, async (app, state) => {
    expected(await http(app.url, '/descendant', credentials('A')), 'A', state.run);
    const acquired = state.acquires, worked = state.works;
    state.descendantStart.resolve();
    assert.equal(await bounded(state.descendantOutcome.promise, 'closed descendant result'), 'TENANT_SCOPE_CLOSED');
    assert.equal(state.acquires, acquired); assert.equal(state.works, worked);
  });
  await scenario('HTTP-02.client-abort-does-not-cancel-started-SQL-unit', 1, async (app, state) => {
    const controller = new AbortController();
    const pending = http(app.url, '/slow', credentials('A'), controller.signal);
    let deliberatelyAborted = false;
    const client = assert.rejects(pending, error => deliberatelyAborted && controller.signal.aborted
      && error instanceof Error && error.name === 'AbortError' && 'code' in error && error.code === 'ABORT_ERR');
    void client.catch(() => {});
    try {
      await bounded(state.sqlActive.promise, 'native NOTICE before client abort'); assert.equal(state.sqlFinished, false);
      assert.equal(controller.signal.aborted, false); deliberatelyAborted = true; controller.abort();
      assert.equal(controller.signal.aborted, true);
      await bounded(client, 'specific Node abort and request close');
      assert.equal(state.active.size, 1); await state.drain(); assert.equal(state.sqlState, '57014');
      expected(await http(app.url, '/rows', credentials('B')), 'B', state.run);
    } finally { controller.abort(); state.unblock(); await client; }
  });
  await scenario('HTTP-02.close-gate-no-revocation-of-started-work', 1, async (app, state) => {
    const pending = http(app.url, '/slow', credentials('A')); void pending.catch(() => {});
    let closing: Promise<void> | undefined;
    try {
      await bounded(state.sqlActive.promise, 'native NOTICE before close'); assert.equal(state.sqlFinished, false);
      closing = app.close(); void closing.catch(() => {});
      await bounded(state.shutdownEntered.promise, 'all module destroy hooks completed');
      const acquired = state.acquires;
      assertGate(app.db, { tenantId: 'A', principal: state.principalA }, 'TENANT_NEST_CLOSED');
      assert.equal(state.acquires, acquired); assert.equal(state.active.size, 1); assert.equal(state.sqlFinished, false);
      errorResponse(await pending, 500); assert.equal(state.sqlState, '57014'); await bounded(closing, 'drained close');
      await app.assertListenerClosed(); // Actual public Server close + !listening + address()===null.
    } finally { state.unblock(); await Promise.allSettled([pending, ...(closing ? [closing] : [])]); }
  });
  return completed;
}

async function main(): Promise<void> {
  assert.ok(Number(process.versions.node.split('.')[0]) >= 26);
  assert.equal(process.argv[2], '--012-http-runtime-authorized');
  const scope = signalScope();
  const owners = new Set<Owner>();
  // This is the actual fixture, not a structural substitute. Only the public
  // cleanup boundary is guarded:004 retains all private IDs/intents/validation.
  // acquire/preflight/endpoint/oracle and their failure handling stay inherited.
  class HttpFixture extends PostgresFixture {
    override async cleanup(): Promise<void> {
      if ([...owners].some(owner => !owner.closed)) throw new HarnessError('HTTP_RESOURCE_RESIDUAL');
      await super.cleanup();
    }
  }
  try {
    const local = await localDocker();
    await usingCleanup(async () => {
      // Construct BEFORE executeRlsFixture acquires anything. The same object
      // survives partial acquire failures and is cleaned by the existing finally.
      const fixture = new HttpFixture(local.docker, scope.signal);
      const result = await executeRlsFixture(fixture, async context => {
        assert.equal(context.fixture, fixture);
        const records = await runHttpMatrix(context.fixture, owners);
        assert.equal(records.length, 26);
        assert([...owners].every(owner => owner.closed && owner.endCalls === 1));
        // Every app/work/request/consumer Pool has settled before returning to
        // the010 control Pool close and004 Docker cleanup. No host Pool injection.
      });
      assert.equal(result.ok, true);
      assert.equal(result.host.poolEnded, true);
      assert.equal(result.evidence.cleanup.containerAbsent, true);
      assert.equal(result.evidence.cleanup.networkAbsent, true);
      assert.equal(scope.signal.aborted, false);
      for (const environment of ['alpine186', 'debian186'] as const) {
        const states = new Set<ReturnType<typeof contextHttpState>>();
        class ContextHttpFixture extends PostgresFixture {
          override async cleanup(): Promise<void> {
            if ([...states].some(state => !state.quiescent || state.pending.size !== 0)) throw new HarnessError('HTTP_RESOURCE_RESIDUAL');
            await super.cleanup();
          }
        }
        const contextResult = await executeContextFixture(new ContextHttpFixture(local.docker, scope.signal, { environment }), 'parallel', async context => {
          const leftState = contextHttpState(), rightState = contextHttpState(); states.add(leftState); states.add(rightState);
          let left: Awaited<ReturnType<typeof bootContextHttp>> | undefined, right: Awaited<ReturnType<typeof bootContextHttp>> | undefined;
          const gate = deferred<void>(); let pending: Promise<HttpReply> | undefined;
          await usingCleanup(async () => {
            left = await bootContextHttp(context.pool, leftState, 'sync'); right = await bootContextHttp(context.pool, rightState, 'async');
            assert.notEqual(left.db, right.db);
            errorResponse(await http(left.url, '/context/accounts', []), 401);
            errorResponse(await http(left.url, '/context/accounts', ['Authorization', 'Bearer forged']), 401);
            assert.equal(leftState.authority.calls, 0); assert.equal(leftState.works, 0);
            const acquired = leftState.acquires;
            leftState.authorizationGate = gate.promise;
            pending = http(left.url, '/context/accounts', ['Authorization', 'Bearer fixture-valid-a']); void pending.catch(() => {});
            await bounded(leftState.entered.promise, 'context authorizer entered');
            assert.equal(leftState.acquires, acquired); assert.equal(leftState.works, 0);
            // A pending authorizer in one real application cannot block or lend
            // its principal/frame to the other application's own authorizer.
            const rightReply = await http(right.url, '/context/accounts', ['Authorization', 'Bearer fixture-valid-b']);
            assert.equal(rightReply.status, 200);
            assert.deepEqual((JSON.parse(rightReply.body) as { rows: unknown }).rows, [{ id: 2 }]);
            gate.resolve(); const reply = await pending; assert.equal(reply.status, 200);
            assert.deepEqual((JSON.parse(reply.body) as { rows: unknown }).rows, [{ id: 1 }]);
            assert.deepEqual(leftState.trace.filter(event => event !== 'acquire').slice(0, 4), ['auth', 'authorize', 'work', 'sql']);
            const authorizeIndex = leftState.trace.indexOf('authorize'), workIndex = leftState.trace.indexOf('work');
            assert.ok(authorizeIndex >= 0 && leftState.trace.indexOf('acquire', authorizeIndex) > authorizeIndex && workIndex > authorizeIndex);
            assert.ok(leftState.trace.indexOf('sql') > workIndex); leftState.authorizationGate = undefined;
            const credentials = ['Authorization', 'Bearer fixture-valid-a'];
            for (const claim of [['X-Organization', ids.organizationB, 'X-Account', ids.accountA],
              ['X-Account', ids.accountB], ['X-Profile', 'identity'], ['X-Account', 'none']]) {
              const before: number = leftState.acquires;
              const works: number = leftState.works;
              errorResponse(await http(left.url, '/context/accounts', [...credentials, ...claim]), 403);
              assert.equal(leftState.acquires, before); assert.equal(leftState.works, works);
            }
            const identity = await http(left.url, '/context/identity', credentials);
            assert.equal(identity.status, 200); assert.deepEqual((JSON.parse(identity.body) as { rows: unknown }).rows, [{ id: 1 }]);
            const emptyIndependent = await http(left.url, '/context/optional', [...credentials, 'X-Account', 'none']);
            assert.equal(emptyIndependent.status, 200); assert.deepEqual((JSON.parse(emptyIndependent.body) as { rows: unknown }).rows, [{ id: 1 }]);
            for (const output of [reply.body, rightReply.body, identity.body, emptyIndependent.body]) assert.equal(forbidden.test(output), false);
            await left.close();
            assert.throws(() => { const result = left!.db.transaction({ profile: 'identity', principal: leftState.authority.principalA }, async () => 1); void result.catch(() => {}); },
              error => error instanceof Error && 'code' in error && error.code === 'TENANT_NEST_CLOSED');
            assert.equal((await http(right.url, '/context/identity', ['Authorization', 'Bearer fixture-valid-b'])).status, 200);
            assert.equal(context.pool.ending, false); assert.equal(context.pool.ended, false);
            await context.fixture.oracleContext('baseline');
          }, async () => {
            gate.resolve(); if (pending) await Promise.allSettled([pending]);
            await usingCleanup(async () => { await left?.close(); }, async () => { await right?.close(); });
          });
        });
        assert.equal(contextResult.ok, true); assert.equal(contextResult.host.ended, true);
        assert.deepEqual(contextResult.evidence.cleanup, { containerAbsent: true, networkAbsent: true });
      }
    }, () => local.dispose());
    if (scope.signal.aborted) throw new HarnessError('CANCELLED');
  } finally { scope.dispose(); }
}

try { await main(); }
catch {
  // Sanitized failure only; no arbitrary errors/SQL/credentials or resource IDs.
  // Existing runner009 owns this lane's process group. Hardkill/owner crash
  // recovery is NOT promised here, just the existing bounded004/010 lifecycle.
  process.stderr.write('HTTP012_FAILED\n');
  process.exitCode = 1;
}
