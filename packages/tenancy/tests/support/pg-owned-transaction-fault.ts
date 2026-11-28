// Native PRODUCT entrypoint. Parent owns fixture/proxy/wire/oracles; no transport here.
import assert from 'node:assert/strict';
import { AssertionError } from 'node:assert';
import pg, { DatabaseError } from 'pg';
import type { Pool, PoolClient } from 'pg';
import { DrizzleQueryError, eq, sql } from 'drizzle-orm';
import { createTenantDatabase } from '../../src/drizzle/index.js';
import { TenancyError } from '../../src/errors.js';
import { signalScope } from './postgres-harness.js';
import { HOST_LIMITS, RLS_PROFILES } from './rls-fixture.js';
import { sqlTestSchema } from './sql-test-schema.js';

type Scenario = 'root-rollback-healthy' | 'root-rollback-fault' | 'savepoint-recovery-healthy'
  | 'rollback-to-fault' | 'release-fault' | 'release-after-rollback-fault' | 'child-root-rollback-combo'
  | 'commit-healthy' | 'commit-unknown' | 'commit-tag-rollback';
const scenarios: readonly Scenario[] = ['root-rollback-healthy', 'root-rollback-fault', 'savepoint-recovery-healthy',
  'rollback-to-fault', 'release-fault', 'release-after-rollback-fault', 'child-root-rollback-combo',
  'commit-healthy', 'commit-unknown', 'commit-tag-rollback'];
type Phase = 'root-work' | 'child-work' | 'child-return' | 'after-child' | 'verify-unit' | 'verify-cleanup';
interface Config {
  readonly run: string; readonly scenario: Scenario;
  readonly endpoint: { readonly host: '127.0.0.1'; readonly port: number;
    readonly database: 'fixture'; readonly user: 'fixture_app'; readonly password: string };
}
interface Proof {
  stage: 'CONFIG' | 'ROLE' | 'WORK' | 'CHILD' | 'RESULT' | 'VERIFY' | 'CLEANUP' | 'END';
  callbackSettled: boolean; rootResolved: boolean; rootRejected: boolean;
  primaryIdentity: boolean; primaryOpaquePreserved: boolean; childRejected: boolean;
  childPrimaryIdentity: boolean; childErrorPreserved: boolean; ownAggregateShape: boolean;
  secondaryCount: number; nonEventSecondaryCount: number; secondaryDistinct: boolean;
  secondaryAreErrors: boolean; deliveredOrderStable: boolean; caughtRealSqlAbort: boolean;
  unconfirmedCommitRejected: boolean; uncertainCommit: boolean; canaryCleanupConfirmed: boolean;
  unitAcquires: number; unitReleases: number; discardSignals: number; earlyRelease: boolean;
  created: number; removed: number; ends: number; nativeClientErrors: number; poolErrors: number;
  activeLeases: number; cleanupQueries: number; endSettled: boolean; closeDeadline: boolean;
}
function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function parseConfig(value: unknown): Config {
  if (!object(value) || Object.keys(value).sort().join(',') !== 'endpoint,run,scenario,type'
    || value.type !== 'CONFIG' || typeof value.run !== 'string' || !/^[a-f0-9]{32}$/.test(value.run)
    || !object(value.endpoint)) throw new Error('PG_OWNED_CONFIG_INVALID');
  const scenario = scenarios.find(item => item === value.scenario), endpoint = value.endpoint;
  if (scenario === undefined || endpoint.host !== '127.0.0.1' || endpoint.database !== 'fixture'
    || endpoint.user !== 'fixture_app' || typeof endpoint.port !== 'number' || !Number.isInteger(endpoint.port)
    || endpoint.port < 1 || endpoint.port > 65535 || typeof endpoint.password !== 'string'
    || !/^[a-f0-9]{48}$/.test(endpoint.password)
    || Object.keys(endpoint).sort().join(',') !== 'database,host,password,port,user') throw new Error('PG_OWNED_ENDPOINT_INVALID');
  return { run: value.run, scenario, endpoint: { host: '127.0.0.1', port: endpoint.port,
    database: 'fixture', user: 'fixture_app', password: endpoint.password } };
}

export async function runPgOwnedTransactionFaultChild(): Promise<void> {
  const scope = signalScope(); // Before IPC/Pool/acquire; parent still owns fatal rescue.
  const configured = Promise.withResolvers<Config>();
  let config: Config | undefined, pool: Pool | undefined, failed = false, protocolFailed = false;
  let pending: { phase: Phase; resolve: (committed: boolean) => void } | undefined;
  let unitPhase = false, backendPid = 0;
  const ownedBackendPids = new Set<number>();
  const clients = new Set<PoolClient>(), leases = new Set<PoolClient>();
  // Public event witness ONLY in this AC3 lane, never the fatal availability child.
  // Error values remain RAM-only and help distinguish query errors from event identities.
  const nativeClientErrors: unknown[] = [];
  const proof: Proof = { stage: 'CONFIG', callbackSettled: false, rootResolved: false, rootRejected: false,
    primaryIdentity: false, primaryOpaquePreserved: false, childRejected: false, childPrimaryIdentity: false,
    childErrorPreserved: false, ownAggregateShape: false, secondaryCount: 0, nonEventSecondaryCount: 0,
    secondaryDistinct: false, secondaryAreErrors: false, deliveredOrderStable: false,
    caughtRealSqlAbort: false, unconfirmedCommitRejected: false, uncertainCommit: false,
    canaryCleanupConfirmed: false, unitAcquires: 0, unitReleases: 0, discardSignals: 0, earlyRelease: false,
    created: 0, removed: 0, ends: 0, nativeClientErrors: 0, poolErrors: 0, activeLeases: 0,
    cleanupQueries: 0, endSettled: false, closeDeadline: false };
  const nestedPrimary = new Error('Owned inner primary; never serialized.');
  const P = new AggregateError([nestedPrimary], 'Owned opaque primary; never serialized.');
  let rootFailure: { reason: unknown } | undefined, childFailure: { reason: unknown } | undefined;
  let delivered: readonly unknown[] = [];
  let changed = Promise.withResolvers<void>();
  const notify = () => { const previous = changed; changed = Promise.withResolvers<void>(); previous.resolve(); };
  const send = (value: object): void => {
    try {
      if (!process.connected || !process.send) { protocolFailed = true; pending?.resolve(false); return; }
      process.send(value, (error: Error | null) => { if (error) { protocolFailed = true; pending?.resolve(false); } });
    } catch { protocolFailed = true; pending?.resolve(false); }
  };
  const receive = (value: unknown): void => {
    if (config === undefined) {
      try { config = parseConfig(value); configured.resolve(config); }
      catch { protocolFailed = true; configured.reject(new Error('PG_OWNED_CONFIG_INVALID')); }
      return;
    }
    const gate = pending;
    const verification = gate?.phase === 'verify-unit';
    if (!object(value) || gate === undefined || value.type !== 'RESUME' || value.run !== config.run
      || value.phase !== gate.phase || Object.keys(value).sort().join(',') !== (verification ? 'committed,phase,run,type' : 'phase,run,type')
      || (verification && typeof value.committed !== 'boolean')) {
      protocolFailed = true; gate?.resolve(false); return;
    }
    gate.resolve(verification ? value.committed === true : false);
  };
  const gate = async (phase: Phase, type: 'WORK_THROW_READY' | 'CHILD_THROW_READY' | 'CHILD_RETURN_READY'
    | 'COMMIT_READY' | 'CHILD_REJECTED' | 'UNIT_RESULT' | 'CLEANUP_DONE'): Promise<boolean> => {
    assert.equal(pending, undefined);
    const ready = Promise.withResolvers<boolean>(); pending = { phase, resolve: ready.resolve };
    const timer = setTimeout(() => { protocolFailed = true; ready.resolve(false); }, HOST_LIMITS.closeMs);
    send({ type, protocol: 'pg-owned-v1', run: config?.run, scenario: config?.scenario, phase, backendPid,
      ownedBackendPids: [...ownedBackendPids], proof: { ...proof } });
    try {
      const committed = await ready.promise;
      assert.equal(protocolFailed, false); assert.equal(scope.signal.aborted, false); return committed;
    } finally { clearTimeout(timer); pending = undefined; }
  };
  process.on('message', receive);
  const abort = () => { protocolFailed = true; configured.reject(new Error('PG_OWNED_CANCELLED')); pending?.resolve(false); notify(); };
  scope.signal.addEventListener('abort', abort, { once: true });
  const startup = setTimeout(() => { protocolFailed = true; configured.reject(new Error('PG_OWNED_CONFIG_DEADLINE')); }, HOST_LIMITS.closeMs);
  const closePool = async (): Promise<void> => {
    if (pool !== undefined) {
      const currentPool = pool; let endFailed = false;
      const timer = setTimeout(() => { proof.closeDeadline = true; notify(); }, HOST_LIMITS.closeMs);
      try {
        const ending = currentPool.end().then(() => { proof.endSettled = true; notify(); }, () => { endFailed = true; notify(); });
        for (;;) {
          if (endFailed || proof.closeDeadline) throw new Error('PG_OWNED_CLOSE_INCOMPLETE');
          if (proof.endSettled && clients.size === 0 && leases.size === 0 && proof.created === proof.removed && proof.created === proof.ends
            && currentPool.totalCount === 0 && currentPool.waitingCount === 0) break;
          await changed.promise;
        }
        await ending;
      } catch { failed = true; }
      finally { clearTimeout(timer); }
    }
  };
  try {
    assert.ok(Number(process.versions.node.split('.')[0]) >= 26); assert.equal(process.argv.length, 3);
    assert.equal(process.argv[2], '--pg-owned-transaction-fault-child');
    config = await configured.promise; clearTimeout(startup);
    assert.equal(scope.signal.aborted, false); assert.equal(protocolFailed, false);
    const scenario = config.scenario;
    pool = new pg.Pool({ ...config.endpoint, ssl: false, max: 1, idleTimeoutMillis: 0,
      connectionTimeoutMillis: HOST_LIMITS.connectionMs, query_timeout: HOST_LIMITS.queryMs,
      statement_timeout: HOST_LIMITS.statementMs, lock_timeout: 2_000,
      idle_in_transaction_session_timeout: HOST_LIMITS.closeMs * 4, client_encoding: 'UTF8',
      application_name: 'rls-private-pg-owned-fault', options: '-c search_path=pg_catalog' });
    const currentPool = pool;
    currentPool.on('error', () => { proof.poolErrors++; notify(); });
    currentPool.on('connect', client => {
      clients.add(client); proof.created++;
      client.on('error', (reason: unknown) => { nativeClientErrors.push(reason); proof.nativeClientErrors++; notify(); });
      client.once('end', () => { proof.ends++; notify(); send({ type: 'CLIENT_END', protocol: 'pg-owned-v1', run: config?.run,
        scenario, unitBackendPid: backendPid, endedClients: proof.ends, unitPhase, callbackSettled: proof.callbackSettled }); });
      notify();
    });
    currentPool.on('acquire', client => { leases.add(client); if (unitPhase) proof.unitAcquires++; notify(); });
    currentPool.on('release', (reason: unknown, client) => {
      leases.delete(client);
      if (unitPhase) { proof.unitReleases++; proof.earlyRelease ||= !proof.callbackSettled; if (reason === true) proof.discardSignals++; }
      notify();
    });
    currentPool.on('remove', client => { clients.delete(client); proof.removed++; notify(); });
    proof.stage = 'ROLE';
    const role = await currentPool.query<{ pid: number; session: string; current: string; version: number;
      super: boolean; bypass: boolean; memberships: number }>(
      `select pg_backend_pid() as pid,session_user as session,current_user as current,
       pg_catalog.current_setting('server_version_num')::int as version,r.rolsuper as super,r.rolbypassrls as bypass,
       (select count(*)::int from pg_auth_members where member=r.oid) as memberships from pg_roles r where rolname=current_user`);
    assert.equal(role.rows.length, 1); const row = role.rows[0]; assert.ok(row);
    assert.equal(row.session, 'fixture_app'); assert.equal(row.current, 'fixture_app'); assert.equal(row.version, 180006);
    assert.equal(row.super, false); assert.equal(row.bypass, false); assert.equal(row.memberships, 0);
    assert.ok(Number.isSafeInteger(row.pid) && row.pid > 0); backendPid = row.pid; ownedBackendPids.add(row.pid);
    const schema = sqlTestSchema(RLS_PROFILES[0]);
    const db = createTenantDatabase({ pool: currentPool, relations: schema.relations, tenantIdType: 'text', settingKey: 'app.tenant_id',
      authorizer: { authorize: async () => ({ tenantId: 'A' }) } });
    const access = { tenantId: 'claim-A', principal: { subject: 'owned-pg-test-principal' } };
    send({ type: 'READY', protocol: 'pg-owned-v1', run: config.run, scenario, backendPid, queryTimeoutMs: HOST_LIMITS.queryMs });
    const rootPrimaryCase = scenario === 'root-rollback-healthy' || scenario === 'root-rollback-fault';
    const nestedCase = scenario.startsWith('savepoint-') || scenario === 'rollback-to-fault'
      || scenario.startsWith('release-') || scenario === 'child-root-rollback-combo';
    const faultWithP = scenario === 'root-rollback-fault' || scenario === 'rollback-to-fault'
      || scenario === 'release-after-rollback-fault' || scenario === 'child-root-rollback-combo';
    unitPhase = true;
    try {
      const result = await db.transaction(access, async root => {
        proof.stage = 'WORK';
        try {
          assert.deepEqual(await root.db.select().from(schema.parents), [{ id: 1, tenantId: 'A', value: `${config?.run}_A` }]);
          assert.deepEqual(await root.db.insert(schema.parents).values({ tenantId: 'A', id: 160, value: `${config?.run}_pg_owned_outer` })
            .returning({ id: schema.parents.id }), [{ id: 160 }]);
          if (rootPrimaryCase) { await gate('root-work', 'WORK_THROW_READY'); throw P; }
          if (nestedCase) {
            proof.stage = 'CHILD';
            try {
              await root.transaction(async child => {
                assert.deepEqual(await child.db.insert(schema.parents).values({ tenantId: 'A', id: 161, value: `${config?.run}_pg_owned_inner` })
                  .returning({ id: schema.parents.id }), [{ id: 161 }]);
                if (scenario === 'release-fault') { await gate('child-return', 'CHILD_RETURN_READY'); return 'child-result'; }
                await gate('child-work', 'CHILD_THROW_READY'); throw P;
              });
            } catch (reason) {
              childFailure = { reason }; proof.childRejected = true; proof.childPrimaryIdentity = reason === P;
              if (scenario === 'release-fault') {
                assert.ok(reason instanceof Error); assert.equal(reason instanceof TenancyError, false);
                assert.equal(reason instanceof AssertionError, false);
              } else assert.equal(reason, P);
            }
            assert.ok(childFailure, 'child must reject in every selected nested scenario');
            await gate('after-child', 'CHILD_REJECTED');
            if (scenario === 'savepoint-recovery-healthy') {
              assert.deepEqual(await root.db.select({ id: schema.parents.id }).from(schema.parents).orderBy(schema.parents.id), [{ id: 1 }, { id: 160 }]);
            }
            return 'root-result'; // A caught child fault must not become a false commit.
          }
          if (scenario === 'commit-tag-rollback') {
            try { await root.db.execute(sql`select 1 / 0`); }
            catch (reason) {
              const native = reason instanceof DrizzleQueryError ? reason.cause : reason;
              assert.ok(native instanceof DatabaseError); assert.equal(native.code, '22012');
              proof.caughtRealSqlAbort = true;
            }
            assert.equal(proof.caughtRealSqlAbort, true);
          }
          await gate('root-work', 'COMMIT_READY'); return 'root-result';
        } finally { proof.callbackSettled = true; }
      });
      assert.equal(result, 'root-result'); proof.rootResolved = true;
    } catch (reason) { rootFailure = { reason }; proof.rootRejected = true; }
    finally { unitPhase = false; }
    proof.stage = 'RESULT';
    assert.equal(proof.callbackSettled, true); assert.equal(proof.earlyRelease, false);
    assert.equal(proof.unitAcquires, 1); assert.equal(proof.unitReleases, 1); assert.equal(leases.size, 0);
    const successful = scenario === 'commit-healthy' || scenario === 'savepoint-recovery-healthy';
    assert.equal(proof.rootResolved, successful); assert.equal(proof.rootRejected, !successful);
    assert.equal(proof.discardSignals, successful ? 0 : 1); assert.equal(proof.poolErrors, 0);
    assert.equal(proof.created, 1);
    if (successful) { assert.equal(proof.removed, 0); assert.equal(proof.ends, 0); assert.equal(clients.size, 1); }
    else { assert.equal(proof.removed, 1); assert.equal(proof.ends, 1); assert.equal(clients.size, 0); }
    const reason = rootFailure?.reason;
    delivered = rootFailure === undefined ? [] : reason === P ? [P]
      : reason instanceof AggregateError ? [...reason.errors] : [reason];
    proof.primaryIdentity = reason === P || delivered[0] === P;
    proof.primaryOpaquePreserved = P.errors.length === 1 && P.errors[0] === nestedPrimary
      && (!proof.primaryIdentity || delivered[0] === P);
    proof.ownAggregateShape = reason instanceof AggregateError && reason !== P
      && reason.message === 'Tenant transaction lifecycle failed.';
    const secondary = delivered.filter(item => item !== P);
    proof.secondaryCount = secondary.length;
    proof.secondaryDistinct = secondary.every((item, index) => !secondary.slice(0, index).some(previous => Object.is(previous, item)));
    proof.secondaryAreErrors = secondary.every(item => item instanceof Error && !(item instanceof TenancyError)
      && !(item instanceof AssertionError) && !(item instanceof AggregateError));
    const nonEventSecondary = secondary.filter(item => !nativeClientErrors.some(event => Object.is(event, item)));
    proof.nonEventSecondaryCount = nonEventSecondary.length;
    proof.childErrorPreserved = childFailure !== undefined && (successful || delivered.some(item => Object.is(item, childFailure?.reason)));
    assert.equal(proof.primaryOpaquePreserved, true);
    if (scenario === 'root-rollback-healthy') { assert.equal(reason, P); assert.equal(secondary.length, 0); }
    if (faultWithP) {
      assert.equal(proof.primaryIdentity, true); assert.equal(proof.primaryOpaquePreserved, true);
      assert.equal(proof.ownAggregateShape, true); assert.ok(secondary.length >= 1);
      assert.equal(proof.secondaryAreErrors, true); assert.equal(proof.secondaryDistinct, true);
      // A timeout of the held command is a real pg query rejection, not a supervisor timer.
      assert.equal(proof.nonEventSecondaryCount, scenario === 'child-root-rollback-combo' ? 2 : 1);
      assert.equal(secondary[0], nonEventSecondary[0]);
      if (scenario === 'child-root-rollback-combo') {
        assert.ok(proof.nativeClientErrors >= 1); // CUT must have a real public event identity.
        assert.equal(secondary[1], nonEventSecondary[1]); assert.notEqual(nonEventSecondary[0], nonEventSecondary[1]);
      }
      assert.ok(secondary.slice(nonEventSecondary.length).every(item => nativeClientErrors.some(event => Object.is(event, item))));
    }
    if (scenario === 'release-fault') {
      assert.ok(childFailure); assert.equal(delivered[0], childFailure.reason);
      assert.equal(proof.childErrorPreserved, true); assert.equal(proof.secondaryAreErrors, true);
      assert.equal(proof.nonEventSecondaryCount, 1); assert.equal(nonEventSecondary[0], childFailure.reason);
    }
    if (scenario === 'commit-unknown') {
      proof.uncertainCommit = true; assert.ok(rootFailure); assert.ok(secondary.length >= 1);
      assert.equal(proof.secondaryAreErrors, true); assert.equal(proof.nonEventSecondaryCount, 1);
      assert.equal(delivered[0], nonEventSecondary[0]);
    }
    if (scenario === 'commit-tag-rollback') {
      assert.ok(reason instanceof TenancyError); assert.equal(reason.code, 'TENANT_TRANSACTION_COMMAND_UNCONFIRMED');
      proof.unconfirmedCommitRejected = true; assert.equal(proof.caughtRealSqlAbort, true);
    }
    const committed = await gate('verify-unit', 'UNIT_RESULT');
    proof.stage = 'VERIFY';
    if (successful) assert.equal(committed, true);
    else if (scenario !== 'commit-unknown') assert.equal(committed, false);
    // Parent must verify exact18/known19 and old backend/disposal BEFORE this ACK.
    if (committed) {
      proof.stage = 'CLEANUP';
      await db.transaction(access, async tx => {
        const pidRows = await tx.db.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`, 'objects');
        assert.equal(pidRows.length, 1); const pid = pidRows[0]?.pid;
        assert.ok(typeof pid === 'number' && Number.isSafeInteger(pid) && pid > 0); ownedBackendPids.add(pid);
        assert.deepEqual(await tx.db.select({ id: schema.parents.id, value: schema.parents.value }).from(schema.parents).orderBy(schema.parents.id),
          [{ id: 1, value: `${config?.run}_A` }, { id: 160, value: `${config?.run}_pg_owned_outer` }]);
        assert.deepEqual(await tx.db.delete(schema.parents).where(eq(schema.parents.id, 160)).returning({ id: schema.parents.id }), [{ id: 160 }]);
        proof.cleanupQueries += 3;
      });
    }
    proof.canaryCleanupConfirmed = true;
    const currentItems: readonly unknown[] = rootFailure === undefined ? [] : reason === P ? [P]
      : reason instanceof AggregateError ? reason.errors : [reason];
    proof.deliveredOrderStable = currentItems.length === delivered.length
      && delivered.every((item, index) => Object.is(item, currentItems[index]));
    assert.equal(proof.deliveredOrderStable, true);
    await gate('verify-cleanup', 'CLEANUP_DONE'); // Parent exact18 before caller Pool.end.
  } catch { failed = true; }
  finally {
    clearTimeout(startup); process.off('message', receive); scope.signal.removeEventListener('abort', abort);
    await closePool();
    const finalReason = rootFailure?.reason;
    const finalItems: readonly unknown[] = rootFailure === undefined ? [] : finalReason === P ? [P]
      : finalReason instanceof AggregateError ? finalReason.errors : [finalReason];
    proof.deliveredOrderStable = proof.deliveredOrderStable && finalItems.length === delivered.length
      && delivered.every((item, index) => Object.is(item, finalItems[index]));
    proof.activeLeases = leases.size; proof.stage = 'END';
    const ok = !failed && !protocolFailed && !scope.signal.aborted && proof.endSettled
      && !proof.closeDeadline && clients.size === 0 && leases.size === 0 && proof.canaryCleanupConfirmed && proof.deliveredOrderStable;
    const report = { type: 'END', protocol: 'pg-owned-v1', ok, run: config?.run ?? null, scenario: config?.scenario ?? null,
      backendPid, ownedBackendPids: [...ownedBackendPids], proof: { ...proof } };
    if (process.connected && process.send) await new Promise<void>(resolve => {
      try { process.send?.(report, () => resolve()); } catch { resolve(); }
    });
    process.exitCode = scope.received() === 'SIGINT' ? 130 : scope.received() === 'SIGTERM' ? 143 : ok ? 0 : 1;
    scope.dispose(); process.disconnect?.();
  }
}
if (process.argv[2] === '--pg-owned-transaction-fault-child') await runPgOwnedTransactionFaultChild();
