// Private test infrastructure. Never imported by src or exported from the package.
// Catalog, barriers and oracles for the PgBouncer session/transaction lanes
// (Story025/026 §ACs). Session cases (PB-S-*) are implemented this round;
// transaction cases (PB-T-*) are explicitly deferred (Story025 §Allowlist).
import assert from 'node:assert/strict';
import pg from 'pg';
import type { ClientConfig } from 'pg';
import type { PoolerEndpoint } from './pgbouncer-fixture.js';
import type { PoolerCaseEvidence } from './pgbouncer-report.js';
import { RLS_TENANTS } from './postgres-harness.js';
import type { RlsProfile, RlsRow } from './postgres-harness.js';

export const SESSION_CASE_IDS = Object.freeze([
  'PB-S-PREFLIGHT', 'PB-S-AUTH', 'PB-S-ROLE-CRUD', 'PB-S-ABA', 'PB-S-RAW-MISSING', 'PB-S-ROLLBACK',
  'PB-S-OVERLAP', 'PB-S-REUSE', 'PB-S-CHURN', 'PB-S-LRU', 'PB-S-SQL-PREPARE', 'PB-S-RESET-TRACK',
  'PB-S-LEASE', 'PB-S-RECONNECT', 'PB-S-TIMEOUT', 'PB-S-CONTROLS', 'PB-S-CLEANUP',
] as const);
export type SessionCaseId = typeof SESSION_CASE_IDS[number];
export function isSessionCaseId(value: unknown): value is SessionCaseId {
  return typeof value === 'string' && (SESSION_CASE_IDS as readonly string[]).includes(value);
}

export interface SessionCaseContext {
  readonly endpoint: PoolerEndpoint;
  readonly profile: RlsProfile;
  readonly baseline: readonly RlsRow[];
  readonly showConfig: () => Promise<string>;
  readonly showDatabases: () => Promise<string>;
  readonly showUsers: () => Promise<string>;
  readonly showPools: () => Promise<string>;
  readonly controlEndpoint: () => Promise<PoolerEndpoint>;
  readonly adminDatabaseEndpoint: () => Promise<PoolerEndpoint>;
  readonly reconnect: () => Promise<void>;
  /** 10s/ação por budget fechado (desenho §2). */
  readonly actionDeadlineMs: number;
}
const clientConfig = (endpoint: PoolerEndpoint, overrides: Partial<ClientConfig> = {}): ClientConfig => ({
  host: endpoint.host, port: endpoint.port, database: endpoint.database, user: endpoint.user, password: endpoint.password,
  ssl: false, connectionTimeoutMillis: 10_000, application_name: 'rls-private-005-pgbouncer', ...overrides,
});
async function withClient<T>(endpoint: PoolerEndpoint, overrides: Partial<ClientConfig>, work: (client: InstanceType<typeof pg.Client>) => Promise<T>): Promise<T> {
  const client = new pg.Client(clientConfig(endpoint, overrides));
  await client.connect();
  try { return await work(client); } finally { await client.end(); }
}
async function expectConnectFailure(endpoint: PoolerEndpoint, overrides: Partial<ClientConfig>): Promise<void> {
  const client = new pg.Client(clientConfig(endpoint, overrides));
  await assert.rejects(client.connect());
  await client.end().catch(() => undefined);
}
async function backendPid(client: InstanceType<typeof pg.Client>): Promise<number> {
  const row = (await client.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0];
  assert.ok(row); assert.ok(Number.isSafeInteger(row.pid) && row.pid > 0);
  return row.pid;
}
async function preparedCount(client: InstanceType<typeof pg.Client>): Promise<number> {
  const row = (await client.query<{ n: string }>(
    "SELECT count(*)::text AS n FROM pg_prepared_statements WHERE name LIKE 'x02\\_pb\\_%' ESCAPE '\\'")).rows[0];
  assert.ok(row); return Number(row.n);
}
async function gucValue(client: InstanceType<typeof pg.Client>, key: string): Promise<string | null> {
  const row = (await client.query<{ value: string | null }>("SELECT NULLIF(current_setting($1,true),'') AS value", [key])).rows[0];
  assert.ok(row); return row.value;
}
function evidence(caseId: SessionCaseId, over: Partial<PoolerCaseEvidence> = {}): PoolerCaseEvidence {
  return { caseId, profile: undefined, ok: true, pids: [], sqlStates: [], counters: {}, phases: [], frontendIds: [], ...over };
}

export async function runSessionCase(caseId: SessionCaseId, context: SessionCaseContext): Promise<PoolerCaseEvidence> {
  const { endpoint, profile, baseline } = context;
  const [a, b] = RLS_TENANTS[profile.type];
  const key = profile.key;
  switch (caseId) {
    case 'PB-S-PREFLIGHT': {
      // F025-QA-01: structured rows compared against a closed template, never
      // a success-text substring; plus the two cross-role boundaries the AC
      // names explicitly (app never admin, control never the app's alias).
      const rows = (text: string): string[][] => text.split('\n').filter(line => line.length > 0).map(line => line.split('|'));
      const configMap = new Map(rows(await context.showConfig()).map(row => [row[0], row[1]]));
      assert.equal(configMap.get('pool_mode'), 'session');
      assert.equal(configMap.get('auth_type'), 'scram-sha-256');
      assert.equal(configMap.get('listen_port'), '6432');

      const control = await context.controlEndpoint();
      const users = new Set(rows(await context.showUsers()).map(row => row[0]));
      assert.deepEqual(users, new Set(['fixture_app', control.user, 'pgbouncer']));

      const databases = rows(await context.showDatabases());
      const appDatabase = databases.find(row => row[0] === endpoint.database);
      assert.ok(appDatabase && appDatabase[3] === 'fixture');
      assert.ok(databases.some(row => row[0] === 'pgbouncer'));
      assert.deepEqual(new Set(databases.map(row => row[0])), new Set([endpoint.database, 'pgbouncer']));

      // Before any app frontend has connected, only the control console's own
      // (bouncer-internal) pool may exist — never a foreign/unexpected one.
      const pools = rows(await context.showPools()).map(row => `${row[0]}:${row[1]}`);
      assert.deepEqual(pools, ['pgbouncer:pgbouncer']);

      // App não faz admin.
      await expectConnectFailure(await context.adminDatabaseEndpoint(), {});
      // Controle não acessa alias: bouncer-local identity, not a real backend role.
      await expectConnectFailure(control, {});

      return evidence(caseId, { profile: profile.name,
        phases: ['console-show-config', 'console-show-databases', 'console-show-users', 'console-show-pools', 'app-denied-admin-db', 'control-denied-app-alias'] });
    }
    case 'PB-S-AUTH': {
      await expectConnectFailure(endpoint, { password: 'deliberately-wrong-owned-fixture' });
      await expectConnectFailure(endpoint, { user: 'x02_pb_unknown_user' });
      return evidence(caseId, { profile: profile.name, counters: { deniedAcquire: 2 }, phases: ['boundary-missing', 'boundary-unauthorized'] });
    }
    case 'PB-S-ROLE-CRUD': {
      return withClient(endpoint, {}, async client => {
        const role = (await client.query<{ session: string; current: string; super: boolean; bypass: boolean }>(
          "SELECT session_user AS session, current_user AS current, (SELECT rolsuper FROM pg_roles WHERE rolname=current_user) AS super, (SELECT rolbypassrls FROM pg_roles WHERE rolname=current_user) AS bypass")).rows[0];
        assert.ok(role); assert.equal(role.session, 'fixture_app'); assert.equal(role.current, 'fixture_app');
        assert.equal(role.super, false); assert.equal(role.bypass, false);
        await client.query('BEGIN'); await client.query(`SELECT set_config($1,$2,true)`, [key, a]);
        const rows = (await client.query(`SELECT id FROM ${quoted(profile.schema)}.${quoted(profile.parent)} ORDER BY id`)).rows;
        const expectedA = baseline.filter(row => row[0] === profile.name && row[1].startsWith('parent:') && row[2] === a).length;
        assert.equal(rows.length, expectedA);
        await assert.rejects(client.query(`INSERT INTO ${quoted(profile.schema)}.${quoted(profile.parent)}
          (id,${quoted(profile.tenantColumn)},${quoted(profile.valueColumn)}) VALUES (9999,$1,'cross-tenant-write')`, [b]));
        await client.query('ROLLBACK');
        return evidence(caseId, { profile: profile.name, pids: [await backendPid(client)], phases: ['role-verified', 'crud-read', 'cross-write-denied'] });
      });
    }
    case 'PB-S-ABA': {
      return withClient(endpoint, {}, async client => {
        const pids: number[] = [];
        for (const tenant of [a, b, a]) {
          await client.query('BEGIN'); await client.query('SELECT set_config($1,$2,true)', [key, tenant]);
          pids.push(await backendPid(client));
          await client.query('COMMIT');
        }
        assert.equal(new Set(pids).size, 1);
        return evidence(caseId, { profile: profile.name, pids, phases: ['aba-a', 'aba-b', 'aba-a-again'] });
      });
    }
    case 'PB-S-RAW-MISSING': {
      return withClient(endpoint, {}, async client => {
        const pid = await backendPid(client);
        const guc = await gucValue(client, key); assert.equal(guc, null);
        const rows = (await client.query(`SELECT id FROM ${quoted(profile.schema)}.${quoted(profile.parent)}`)).rows;
        assert.equal(rows.length, 0);
        await assert.rejects(client.query(`INSERT INTO ${quoted(profile.schema)}.${quoted(profile.parent)}
          (id,${quoted(profile.tenantColumn)},${quoted(profile.valueColumn)}) VALUES (9998,$1,'raw-missing')`, [a]));
        return evidence(caseId, { profile: profile.name, pids: [pid], phases: ['raw-probe-no-local'] });
      });
    }
    case 'PB-S-ROLLBACK': {
      return withClient(endpoint, {}, async client => {
        await client.query('BEGIN'); await client.query('SELECT set_config($1,$2,true)', [key, a]);
        const pid = await backendPid(client);
        await client.query(`INSERT INTO ${quoted(profile.schema)}.${quoted(profile.parent)}
          (id,${quoted(profile.tenantColumn)},${quoted(profile.valueColumn)}) VALUES (9997,$1,'rollback-temp')`, [a]);
        const sqlStates: string[] = [];
        await assert.rejects(client.query('SELECT 1/0'), (error: unknown) => {
          if (error && typeof error === 'object' && 'code' in error) sqlStates.push(String((error as { code: unknown }).code));
          return true;
        });
        await client.query('ROLLBACK');
        const after = (await client.query('SELECT id FROM ' + `${quoted(profile.schema)}.${quoted(profile.parent)}` + ' WHERE id=9997')).rows;
        assert.equal(after.length, 0);
        return evidence(caseId, { profile: profile.name, pids: [pid], sqlStates, phases: ['write', 'error', 'rollback', 'absence-confirmed'] });
      });
    }
    case 'PB-S-OVERLAP': {
      const started = { a: Promise.withResolvers<void>(), b: Promise.withResolvers<void>() };
      const release = { a: Promise.withResolvers<void>(), b: Promise.withResolvers<void>() };
      const run = async (tenant: string, who: 'a' | 'b') => withClient(endpoint, {}, async client => {
        await client.query('BEGIN'); await client.query('SELECT set_config($1,$2,true)', [key, tenant]);
        const pid = await backendPid(client);
        started[who].resolve(); await release[who].promise;
        await client.query('COMMIT'); return pid;
      });
      const pending = Promise.all([run(a, 'a'), run(b, 'b')]);
      await Promise.all([started.a.promise, started.b.promise]);
      release.a.resolve(); release.b.resolve();
      const [pidA, pidB] = await pending;
      assert.notEqual(pidA, pidB);
      return evidence(caseId, { profile: profile.name, pids: [pidA, pidB], frontendIds: ['overlap-a', 'overlap-b'], phases: ['barrier-arrived', 'both-committed'] });
    }
    case 'PB-S-REUSE': {
      const first = await withClient(endpoint, {}, async client => {
        await client.query('BEGIN'); await client.query("SELECT set_config('x02.pb_reuse_marker','contaminant',true)");
        await client.query('PREPARE x02_pb_reuse_probe AS SELECT 1');
        const pid = await backendPid(client);
        await client.query('COMMIT'); return pid;
      });
      const second = await withClient(endpoint, {}, async client => {
        const pid = await backendPid(client);
        assert.equal(await gucValue(client, 'x02.pb_reuse_marker'), null);
        assert.equal(await preparedCount(client), 0);
        return pid;
      });
      assert.equal(first, second);
      return evidence(caseId, { profile: profile.name, pids: [first, second], phases: ['contaminant-set', 'frontend-disconnect', 'reset-confirmed-same-backend'] });
    }
    case 'PB-S-CHURN': {
      const before = await withClient(endpoint, {}, backendPid);
      await context.reconnect();
      const after = await withClient(endpoint, {}, async client => {
        const pid = await backendPid(client);
        assert.equal(await preparedCount(client), 0);
        return pid;
      });
      assert.notEqual(before, after);
      return evidence(caseId, { profile: profile.name, pids: [before, after], phases: ['console-reconnect', 'new-frontend-new-backend'] });
    }
    case 'PB-S-LRU':
      // Session pooling não possui LRU por backend (ADR0016/§3); registrado
      // como não aplicável, nunca contado como capacidade entregue.
      return { ...evidence(caseId), ok: true, counters: { applicable: 0 }, phases: ['not-applicable-session'] };
    case 'PB-S-SQL-PREPARE': {
      return withClient(endpoint, {}, async client => {
        await client.query('PREPARE x02_pb_sql_prepare AS SELECT 1');
        const row = (await client.query('EXECUTE x02_pb_sql_prepare')).rows[0];
        assert.ok(row);
        await client.query('DEALLOCATE x02_pb_sql_prepare');
        assert.equal(await preparedCount(client), 0);
        return evidence(caseId, { profile: profile.name, pids: [await backendPid(client)], phases: ['prepare', 'execute', 'deallocate'] });
      });
    }
    case 'PB-S-RESET-TRACK': {
      return withClient(endpoint, {}, async client => {
        await client.query("SELECT set_config('x02.pb_reset_marker','present',false)");
        await client.query('PREPARE x02_pb_reset_probe AS SELECT 1');
        await client.query('DISCARD ALL');
        assert.equal(await gucValue(client, 'x02.pb_reset_marker'), null);
        assert.equal(await preparedCount(client), 0);
        return evidence(caseId, { profile: profile.name, pids: [await backendPid(client)], phases: ['discard-all', 'inventory-empty'] });
      });
    }
    case 'PB-S-LEASE': {
      const client = new pg.Client(clientConfig(endpoint));
      await client.connect();
      const pid = await backendPid(client);
      await client.end();
      await assert.rejects(client.query('SELECT 1'));
      return evidence(caseId, { profile: profile.name, pids: [pid], phases: ['lease-closed', 'escaped-handle-rejected'] });
    }
    case 'PB-S-RECONNECT': {
      const before = await withClient(endpoint, {}, backendPid);
      await context.reconnect();
      const after = await withClient(endpoint, {}, async client => {
        const pid = await backendPid(client);
        assert.equal(await preparedCount(client), 0);
        return pid;
      });
      assert.notEqual(before, after);
      return evidence(caseId, { profile: profile.name, pids: [before, after], phases: ['console-reconnect-alias', 'new-pid-confirmed'] });
    }
    case 'PB-S-TIMEOUT': {
      return withClient(endpoint, {}, async client => {
        await client.query('BEGIN'); await client.query("SET LOCAL statement_timeout = '200ms'");
        const sqlStates: string[] = [];
        await assert.rejects(client.query('SELECT pg_sleep(2)'), (error: unknown) => {
          if (error && typeof error === 'object' && 'code' in error) sqlStates.push(String((error as { code: unknown }).code));
          return true;
        });
        await client.query('ROLLBACK');
        const pid = await backendPid(client); // same session, next tenant proceeds normally
        await client.query('BEGIN'); await client.query('SELECT set_config($1,$2,true)', [key, b]); await client.query('COMMIT');
        return evidence(caseId, { profile: profile.name, pids: [pid], sqlStates, phases: ['local-timeout', 'rollback', 'next-tenant-healthy'] });
      });
    }
    case 'PB-S-CONTROLS':
      // Contraprovas dataset/missing-row/policy (antes do companion) e os
      // unitários de catálogo/role/prepared/ID vivem em pgbouncer-report.test.ts
      // e pgbouncer-fixture.test.ts; este caso só referencia a cobertura.
      return evidence(caseId, { profile: profile.name, phases: ['delegated-to-unit-controls'] });
    case 'PB-S-CLEANUP':
      // SIGINT/SIGTERM antes/depois da aquisição vivem no entrypoint
      // .integration.ts (child process harness), análogo a postgres-harness.ts.
      return evidence(caseId, { profile: profile.name, phases: ['delegated-to-integration-signal-harness'] });
    default: {
      const exhaustive: never = caseId;
      throw new Error(`Unhandled session case ${String(exhaustive)}`);
    }
  }
}
function quoted(value: string): string { return `"${value.replaceAll('"', '""')}"`; }
