// Dedicated pg-owned child ONLY; old archived child remains immutable.
// Import the real factory from this admitted tree; parent transport is separate.
import assert from 'node:assert/strict';
import pg from 'pg';
import type { Pool, PoolClient } from 'pg';
import { sql } from 'drizzle-orm';
import { createTenantDatabase } from '../../src/drizzle/index.js';
import { signalScope } from './postgres-harness.js';
import { HOST_LIMITS, RLS_PROFILES } from './rls-fixture.js';
import { sqlTestSchema } from './sql-test-schema.js';

interface FaultConfig {
  readonly run: string;
  readonly scenario: 'healthy' | 'fault';
  readonly endpoint: { readonly host: '127.0.0.1'; readonly port: number;
    readonly database: 'fixture'; readonly user: 'fixture_app'; readonly password: string };
}
function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function readConfig(value: unknown): FaultConfig {
  if (!object(value) || value.type !== 'CONFIG' || typeof value.run !== 'string' || !/^[a-f0-9]{32}$/.test(value.run)
    || (value.scenario !== 'healthy' && value.scenario !== 'fault') || !object(value.endpoint)
    || Object.keys(value).sort().join(',') !== 'endpoint,run,scenario,type') throw new Error('FAULT_CONFIG_INVALID');
  const endpoint = value.endpoint;
  if (endpoint.host !== '127.0.0.1' || typeof endpoint.port !== 'number' || !Number.isInteger(endpoint.port)
    || endpoint.port < 1 || endpoint.port > 65535 || endpoint.database !== 'fixture' || endpoint.user !== 'fixture_app'
    || typeof endpoint.password !== 'string' || !/^[a-f0-9]{48}$/.test(endpoint.password)
    || Object.keys(endpoint).sort().join(',') !== 'database,host,password,port,user') throw new Error('FAULT_ENDPOINT_INVALID');
  return { run: value.run, scenario: value.scenario, endpoint: { host: '127.0.0.1', port: endpoint.port,
    database: 'fixture', user: 'fixture_app', password: endpoint.password } };
}

export async function runActiveClientFaultChild(): Promise<void> {
  const scope = signalScope(); // Real signals before IPC/Pool resources.
  const configured = Promise.withResolvers<FaultConfig>(), resume = Promise.withResolvers<void>();
  const callbackDone = Promise.withResolvers<void>();
  let config: FaultConfig | undefined, paused = false, protocolFailed = false, callbackSettled = false;
  let callbackStarted = false, unitSettledBeforeCallback = false;
  let pool: Pool | undefined, endSettled = false, closeDeadline = false;
  let unitPhase = false, unitAcquires = 0, unitReleases = 0, discardSignals = 0;
  let releaseBeforeCallbackSettled = false, poolErrors = 0, created = 0, removed = 0, ends = 0;
  let backendPid = 0, activeErrorListenerCount = -1, rejected = false, unitResolved = false;
  let reasonKind = 'none', failure = false;
  const connected = new Set<PoolClient>(), leased = new Set<PoolClient>();
  let changed = Promise.withResolvers<void>();
  const notify = () => { const previous = changed; changed = Promise.withResolvers<void>(); previous.resolve(); };
  const send = (message: object) => {
    try {
      if (!process.connected || !process.send) { protocolFailed = true; resume.resolve(); return; }
      process.send(message, (error: Error | null) => { if (error) { protocolFailed = true; resume.resolve(); } });
    } catch { protocolFailed = true; resume.resolve(); }
  };
  const receive = (message: unknown) => {
    if (!config) {
      try { config = readConfig(message); configured.resolve(config); }
      catch { protocolFailed = true; configured.reject(new Error('FAULT_CONFIG_INVALID')); }
      return;
    }
    if (!object(message) || message.type !== 'RESUME' || message.run !== config.run || !paused
      || Object.keys(message).sort().join(',') !== 'run,type') protocolFailed = true;
    resume.resolve();
  };
  process.on('message', receive);
  const abort = () => { protocolFailed = true; configured.reject(new Error('FAULT_CANCELLED')); resume.resolve(); };
  scope.signal.addEventListener('abort', abort, { once: true });
  const startup = setTimeout(() => { protocolFailed = true; configured.reject(new Error('FAULT_CONFIG_DEADLINE')); }, HOST_LIMITS.closeMs);
  const closePool = async (): Promise<void> => {
    if (pool) {
      const currentPool = pool;
      const timer = setTimeout(() => { closeDeadline = true; notify(); }, HOST_LIMITS.closeMs);
      let endFailure = false;
      try {
        const ending = currentPool.end().then(() => { endSettled = true; notify(); }, () => { endFailure = true; notify(); });
        for (;;) {
          if (closeDeadline || endFailure) throw new Error('FAULT_CLOSE_INCOMPLETE');
          if (endSettled && connected.size === 0 && created === removed && leased.size === 0
            && currentPool.totalCount === 0 && currentPool.waitingCount === 0) break;
          await changed.promise;
        }
        await ending;
      } catch { failure = true; }
      finally { clearTimeout(timer); }
    }
  };
  try {
    assert.ok(Number(process.versions.node.split('.')[0]) >= 26); assert.equal(process.argv.length, 3);
    assert.equal(process.argv[2], '--active-client-fault-child');
    config = await configured.promise; clearTimeout(startup);
    assert.equal(scope.signal.aborted, false); assert.equal(protocolFailed, false);
    // Endpoint ownership is the PARENT'S obligation. Child accepts no CLI DSN/path.
    pool = new pg.Pool({ ...config.endpoint, ssl: false, max: 1, idleTimeoutMillis: 0,
      connectionTimeoutMillis: HOST_LIMITS.connectionMs, query_timeout: HOST_LIMITS.queryMs,
      statement_timeout: HOST_LIMITS.statementMs, lock_timeout: 2_000,
      idle_in_transaction_session_timeout: 3_000, client_encoding: 'UTF8', options: '-c search_path=pg_catalog',
      application_name: 'rls-private-active-fault' });
    const currentPool = pool;
    // Idle ownership only. NO external client error handler/errorMonitor/global handler.
    currentPool.on('error', () => { poolErrors++; });
    currentPool.on('connect', client => {
      created++; connected.add(client);
      client.once('end', () => {
        ends++; notify();
        send({ type: 'CLIENT_END', run: config?.run, callbackSettled, unitPhase });
      });
      notify();
    });
    currentPool.on('acquire', client => { leased.add(client); if (unitPhase) unitAcquires++; notify(); });
    currentPool.on('release', (reason: unknown, client) => {
      leased.delete(client);
      if (unitPhase) {
        unitReleases++; if (reason === true) discardSignals++;
        releaseBeforeCallbackSettled ||= !callbackSettled;
      }
      notify();
    });
    currentPool.on('remove', client => { removed++; connected.delete(client); notify(); });
    const role = await currentPool.query<{ session: string; current: string; version: number; pid: number }>(
      `select session_user as session,current_user as current,
       pg_catalog.current_setting('server_version_num')::int as version,pg_backend_pid() as pid`);
    assert.equal(role.rows.length, 1); const row = role.rows[0]; assert.ok(row);
    assert.equal(row.session, 'fixture_app'); assert.equal(row.current, 'fixture_app'); assert.equal(row.version, 180006);
    assert.ok(Number.isSafeInteger(row.pid) && row.pid > 0); backendPid = row.pid;
    const schema = sqlTestSchema(RLS_PROFILES[0]);
    const db = createTenantDatabase({ pool: currentPool, relations: schema.relations, tenantIdType: 'text', settingKey: 'app.tenant_id',
      authorizer: { authorize: async () => ({ tenantId: 'A' }) } });
    const run = config.run;
    unitPhase = true;
    try {
      await db.transaction({ tenantId: 'claim-A', principal: { subject: 'owned-fault-principal' } }, async tx => {
        callbackStarted = true;
        let workDeadline: NodeJS.Timeout | undefined;
        try {
          assert.deepEqual(await tx.db.select().from(schema.parents), [{ id: 1, tenantId: 'A', value: `${run}_A` }]);
          assert.deepEqual(await tx.db.execute<{ active_client_fault_probe: number }>(sql`select 1 as active_client_fault_probe`, 'objects'),
            [{ active_client_fault_probe: 1 }]);
          // Both query Promises settled. Parent MUST independently prove wire Ready T.
          const clients = [...connected]; assert.equal(created, 1); assert.equal(clients.length, 1); const client = clients[0]; assert.ok(client);
          activeErrorListenerCount = client.listenerCount('error');
          paused = true;
          workDeadline = setTimeout(() => { protocolFailed = true; resume.resolve(); }, HOST_LIMITS.closeMs);
          send({ type: 'PAUSED', run, backendPid, activeErrorListenerCount, queryPromisesSettled: true });
          await resume.promise;
          // Deliberately nominal after CUT: no query/manual throw to manufacture failure.
          return 'work-complete';
        } finally {
          if (workDeadline) clearTimeout(workDeadline); callbackSettled = true; callbackDone.resolve();
          send({ type: 'WORK_SETTLED', run });
        }
      });
      unitResolved = true;
    } catch (reason) {
      rejected = true;
      reasonKind = reason instanceof AggregateError ? 'aggregate' : reason instanceof Error ? 'error' : 'other';
    } finally { unitPhase = false; }
    unitSettledBeforeCallback = callbackStarted && !callbackSettled;
    if (unitSettledBeforeCallback) await callbackDone.promise;
    assert.equal(protocolFailed, false); assert.equal(callbackSettled, true);
    assert.equal(unitSettledBeforeCallback, false); assert.equal(poolErrors, 0);
    assert.equal(unitAcquires, 1); assert.equal(unitReleases, 1); assert.equal(releaseBeforeCallbackSettled, false);
    if (config.scenario === 'healthy') {
      assert.equal(unitResolved, true); assert.equal(rejected, false); assert.equal(discardSignals, 0);
    } else {
      assert.equal(unitResolved, false); assert.equal(rejected, true); assert.equal(discardSignals, 1);
      let disposalDeadline = false;
      const timer = setTimeout(() => { disposalDeadline = true; notify(); }, HOST_LIMITS.closeMs);
      try {
        while (ends !== 1 || removed !== 1 || connected.size !== 0) {
          if (disposalDeadline) throw new Error('FAULT_DISPOSAL_INCOMPLETE');
          await changed.promise;
        }
        if (disposalDeadline) throw new Error('FAULT_DISPOSAL_INCOMPLETE');
      } finally { clearTimeout(timer); }
      assert.equal(ends, 1); assert.equal(removed, 1); assert.equal(connected.size, 0);
    }
  } catch { failure = true; }
  finally {
    clearTimeout(startup); process.off('message', receive);
    scope.signal.removeEventListener('abort', abort);
    if (callbackStarted && !callbackSettled) { failure = true; await callbackDone.promise; }
    await closePool();
    const ok = !failure && !protocolFailed && endSettled && !closeDeadline && connected.size === 0 && leased.size === 0;
    // Deliberately no raw error, message, query, params, config or credential output.
    const report = { type: 'END', ok, run: config?.run, scenario: config?.scenario, backendPid,
      callbackSettled, unitSettledBeforeCallback, unitResolved, rejected, reasonKind, unitAcquires, unitReleases, discardSignals,
      releaseBeforeCallbackSettled, poolErrors, created, removed, ends, endSettled, closeDeadline,
      residualClients: connected.size, residualLeases: leased.size, activeErrorListenerCount };
    if (process.connected && process.send) {
      await new Promise<void>(resolve => {
        try { process.send?.(report, () => resolve()); } catch { resolve(); }
      });
    }
    process.exitCode = scope.received() === 'SIGINT' ? 130 : scope.received() === 'SIGTERM' ? 143 : ok ? 0 : 1;
    scope.dispose(); process.disconnect?.();
  }
}

if (process.argv[2] === '--active-client-fault-child') await runActiveClientFaultChild();
