// Private test infrastructure. Never imported by src or exported from the package.
// Catalog, barriers and oracles for the PgBouncer session/transaction lanes
// (Story025/026 §ACs).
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
function evidence(caseId: string, over: Partial<PoolerCaseEvidence> = {}): PoolerCaseEvidence {
  return { caseId, profile: undefined, ok: true, pids: [], sqlStates: [], counters: {}, phases: [], frontendIds: [], ...over };
}
/** PgBouncer rewrites every client-chosen prepared-statement name to its own
 * internal `PGBOUNCER_N` scheme (confirmed empirically against real
 * PgBouncer1.26.1 transaction pooling): the name column in
 * pg_prepared_statements is never the client's own name. Filter by the exact
 * SQL text instead (story026 §4: "filtrando SQL próprio", "não comparar
 * nomes frontend com PGBOUNCER_{unique_id}"). */
async function preparedStatementTexts(client: InstanceType<typeof pg.Client>, candidates: readonly string[]): Promise<string[]> {
  const rows = (await client.query<{ statement: string }>(
    'SELECT statement FROM pg_prepared_statements WHERE statement = ANY($1) ORDER BY statement', [candidates])).rows;
  return rows.map(row => row.statement);
}
/** Shared by PB-S-PREFLIGHT and PB-T-PREFLIGHT (story025 F025-QA-01 / story026
 * same AC text): structured rows against a closed template, never a
 * success-text substring; plus the two cross-role boundaries both ACs name. */
async function preflightWitness(context: SessionCaseContext, expectedPoolMode: 'session' | 'transaction'): Promise<readonly string[]> {
  const { endpoint } = context;
  const rows = (text: string): string[][] => text.split('\n').filter(line => line.length > 0).map(line => line.split('|'));
  const configMap = new Map(rows(await context.showConfig()).map(row => [row[0], row[1]]));
  assert.equal(configMap.get('pool_mode'), expectedPoolMode);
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

  return ['console-show-config', 'console-show-databases', 'console-show-users', 'console-show-pools', 'app-denied-admin-db', 'control-denied-app-alias'];
}

export async function runSessionCase(caseId: SessionCaseId, context: SessionCaseContext): Promise<PoolerCaseEvidence> {
  const { endpoint, profile, baseline } = context;
  const [a, b] = RLS_TENANTS[profile.type];
  const key = profile.key;
  switch (caseId) {
    case 'PB-S-PREFLIGHT': {
      const phases = await preflightWitness(context, 'session');
      return evidence(caseId, { profile: profile.name, phases: [...phases] });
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

export const TRANSACTION_CASE_IDS = Object.freeze([
  'PB-T-PREFLIGHT', 'PB-T-AUTH', 'PB-T-ROLE-CRUD', 'PB-T-ABA', 'PB-T-RAW-MISSING', 'PB-T-ROLLBACK',
  'PB-T-OVERLAP', 'PB-T-REUSE', 'PB-T-CHURN', 'PB-T-LRU', 'PB-T-SQL-PREPARE', 'PB-T-RESET-TRACK',
  'PB-T-LEASE', 'PB-T-RECONNECT', 'PB-T-CAP0', 'PB-T-TIMEOUT', 'PB-T-CONTROLS', 'PB-T-CLEANUP',
] as const);
export type TransactionCaseId = typeof TRANSACTION_CASE_IDS[number];
export function isTransactionCaseId(value: unknown): value is TransactionCaseId {
  return typeof value === 'string' && (TRANSACTION_CASE_IDS as readonly string[]).includes(value);
}
/** Same shape as SessionCaseContext (story026 reuses the identical wiring);
 * kept as its own alias so case code reads self-documenting by mode. */
export type TransactionCaseContext = SessionCaseContext;

export async function runTransactionCase(caseId: TransactionCaseId, context: TransactionCaseContext): Promise<PoolerCaseEvidence> {
  const { endpoint, profile, baseline } = context;
  const [a, b] = RLS_TENANTS[profile.type];
  const key = profile.key;
  switch (caseId) {
    case 'PB-T-PREFLIGHT': {
      const phases = await preflightWitness(context, 'transaction');
      return evidence(caseId, { profile: profile.name, phases: [...phases] });
    }
    case 'PB-T-AUTH': {
      await expectConnectFailure(endpoint, { password: 'deliberately-wrong-owned-fixture' });
      await expectConnectFailure(endpoint, { user: 'x02_pb_unknown_user' });
      return evidence(caseId, { profile: profile.name, counters: { deniedAcquire: 2 }, phases: ['boundary-missing', 'boundary-unauthorized'] });
    }
    case 'PB-T-ROLE-CRUD': {
      return withClient(endpoint, {}, async client => {
        const role = (await client.query<{ session: string; current: string; super: boolean; bypass: boolean }>(
          "SELECT session_user AS session, current_user AS current, (SELECT rolsuper FROM pg_roles WHERE rolname=current_user) AS super, (SELECT rolbypassrls FROM pg_roles WHERE rolname=current_user) AS bypass")).rows[0];
        assert.ok(role); assert.equal(role.session, 'fixture_app'); assert.equal(role.current, 'fixture_app');
        assert.equal(role.super, false); assert.equal(role.bypass, false);
        await client.query('BEGIN'); await client.query(`SELECT set_config($1,$2,true)`, [key, a]);
        const pid = await backendPid(client);
        const rows = (await client.query(`SELECT id FROM ${quoted(profile.schema)}.${quoted(profile.parent)} ORDER BY id`)).rows;
        const expectedA = baseline.filter(row => row[0] === profile.name && row[1].startsWith('parent:') && row[2] === a).length;
        assert.equal(rows.length, expectedA);
        assert.equal(await backendPid(client), pid); // same PID throughout the transaction
        await assert.rejects(client.query(`INSERT INTO ${quoted(profile.schema)}.${quoted(profile.parent)}
          (id,${quoted(profile.tenantColumn)},${quoted(profile.valueColumn)}) VALUES (9999,$1,'cross-tenant-write')`, [b]));
        await client.query('COMMIT');
        return evidence(caseId, { profile: profile.name, pids: [pid], phases: ['role-verified', 'crud-read', 'cross-write-denied', 'committed'] });
      });
    }
    case 'PB-T-ABA': {
      // Transaction pooling: PID is stable only *within* each lease; between
      // leases it may or may not change — never asserted either way here.
      return withClient(endpoint, {}, async client => {
        const pids: number[] = [];
        for (const tenant of [a, b, a]) {
          await client.query('BEGIN'); await client.query('SELECT set_config($1,$2,true)', [key, tenant]);
          const pid = await backendPid(client);
          const rows = (await client.query(`SELECT id FROM ${quoted(profile.schema)}.${quoted(profile.parent)}`)).rows;
          const expected = baseline.filter(row => row[0] === profile.name && row[1].startsWith('parent:') && row[2] === tenant).length;
          assert.equal(rows.length, expected);
          assert.equal(await backendPid(client), pid);
          pids.push(pid);
          await client.query('COMMIT');
        }
        return evidence(caseId, { profile: profile.name, pids, phases: ['aba-a', 'aba-b', 'aba-a-again'] });
      });
    }
    case 'PB-T-RAW-MISSING': {
      return withClient(endpoint, {}, async client => {
        const pid = await backendPid(client);
        const guc = await gucValue(client, key); assert.equal(guc, null);
        const rows = (await client.query(`SELECT id FROM ${quoted(profile.schema)}.${quoted(profile.parent)}`)).rows;
        assert.equal(rows.length, 0);
        await assert.rejects(client.query(`INSERT INTO ${quoted(profile.schema)}.${quoted(profile.parent)}
          (id,${quoted(profile.tenantColumn)},${quoted(profile.valueColumn)}) VALUES (9996,$1,'raw-missing')`, [a]));
        return evidence(caseId, { profile: profile.name, pids: [pid], phases: ['raw-probe-no-local'] });
      });
    }
    case 'PB-T-ROLLBACK': {
      return withClient(endpoint, {}, async client => {
        await client.query('BEGIN'); await client.query('SELECT set_config($1,$2,true)', [key, a]);
        const pid = await backendPid(client);
        await client.query(`INSERT INTO ${quoted(profile.schema)}.${quoted(profile.parent)}
          (id,${quoted(profile.tenantColumn)},${quoted(profile.valueColumn)}) VALUES (9995,$1,'rollback-temp')`, [a]);
        const sqlStates: string[] = [];
        await assert.rejects(client.query('SELECT 1/0'), (error: unknown) => {
          if (error && typeof error === 'object' && 'code' in error) sqlStates.push(String((error as { code: unknown }).code));
          return true;
        });
        await client.query('ROLLBACK');
        const after = (await client.query('SELECT id FROM ' + `${quoted(profile.schema)}.${quoted(profile.parent)}` + ' WHERE id=9995')).rows;
        assert.equal(after.length, 0);
        // Backend release confirmed by a fresh, healthy next transaction.
        await client.query('BEGIN'); await client.query('SELECT set_config($1,$2,true)', [key, b]);
        assert.equal(await gucValue(client, key), b);
        const bRows = (await client.query(`SELECT id FROM ${quoted(profile.schema)}.${quoted(profile.parent)}`)).rows;
        const expectedB = baseline.filter(row => row[0] === profile.name && row[1].startsWith('parent:') && row[2] === b).length;
        assert.equal(bRows.length, expectedB);
        await client.query('COMMIT');
        return evidence(caseId, { profile: profile.name, pids: [pid], sqlStates, phases: ['write', 'error', 'rollback', 'absence-confirmed', 'next-tenant-healthy'] });
      });
    }
    case 'PB-T-OVERLAP': {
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
    case 'PB-T-REUSE': {
      // Same frontend, two sequential transactions, no disconnect: proves the
      // backend is handed back clean at COMMIT without relying on
      // server_reset_query (transaction mode does not run it between leases).
      return withClient(endpoint, {}, async client => {
        await client.query('BEGIN'); await client.query("SET LOCAL x02.pb_reuse_marker = 'contaminant'");
        const first = await backendPid(client);
        await client.query('COMMIT');
        await client.query('BEGIN');
        const second = await backendPid(client);
        assert.equal(await gucValue(client, 'x02.pb_reuse_marker'), null);
        await client.query('COMMIT');
        return evidence(caseId, { profile: profile.name, pids: [first, second], phases: ['local-contaminant-set', 'release-no-reset-query', 'next-tx-clean'] });
      });
    }
    case 'PB-T-CHURN': return churnSchedule(endpoint, profile.name);
    case 'PB-T-LRU': return lruSchedule(endpoint, profile, baseline, key, a);
    case 'PB-T-SQL-PREPARE': {
      // Backend forçadamente diferente: com pool_size=2, um holder que ocupa
      // a vaga recém-liberada (reuse LIFO, já confirmado por PB-T-REUSE) força
      // a segunda transação do client para a ÚNICA outra vaga restante.
      return withClient(endpoint, {}, async client => {
        await client.query('BEGIN');
        const pidFirst = await backendPid(client);
        await client.query('PREPARE x02_pb_tsqlprep_neg AS SELECT 1');
        await client.query('COMMIT');
        const holder = new pg.Client(clientConfig(endpoint));
        await holder.connect();
        try {
          await holder.query('BEGIN');
          const holderPid = await backendPid(holder);
          assert.equal(holderPid, pidFirst); // LIFO reuse claims the just-released backend
          await client.query('BEGIN');
          const pidSecond = await backendPid(client);
          assert.notEqual(pidSecond, pidFirst); // forced onto the only other backend: holder occupies pidFirst
          const sqlStates: string[] = [];
          await assert.rejects(client.query('EXECUTE x02_pb_tsqlprep_neg'), (error: unknown) => {
            if (error && typeof error === 'object' && 'code' in error) sqlStates.push(String((error as { code: unknown }).code));
            return true;
          });
          await client.query('ROLLBACK');
          return evidence(caseId, { profile: profile.name, pids: [pidFirst, pidSecond], sqlStates,
            phases: ['prepare-on-backend-1', 'commit-release', 'holder-claims-backend-1', 'forced-backend-2', 'execute-unsupported-rejected'] });
        } finally { await holder.query('COMMIT').catch(() => undefined); await holder.end(); }
      });
    }
    case 'PB-T-RESET-TRACK': {
      // DISCARD ALL cannot run inside a transaction block; every statement
      // here is its own autocommit transaction (story026 §4 "fora de tx").
      return withClient(endpoint, {}, async client => {
        await client.query("SET x02.pb_reset_marker = 'present'");
        const probe = 'SELECT 1 AS marker /* x02_pb_treset_probe */';
        await client.query({ name: 'x02_pb_treset_probe', text: probe });
        const pid = await backendPid(client);
        await client.query('DISCARD ALL');
        assert.equal(await gucValue(client, 'x02.pb_reset_marker'), null);
        assert.deepEqual(await preparedStatementTexts(client, [probe]), []);
        // Fresh protocol command after DISCARD ALL: no fictitious retry of the old handle.
        const probe2 = 'SELECT 2 AS marker /* x02_pb_treset_probe2 */';
        await client.query({ name: 'x02_pb_treset_probe2', text: probe2 });
        assert.deepEqual(await preparedStatementTexts(client, [probe2]), [probe2]);
        return evidence(caseId, { profile: profile.name, pids: [pid], phases: ['discard-all', 'inventory-empty', 'fresh-protocol-command'] });
      });
    }
    case 'PB-T-LEASE': {
      const client = new pg.Client(clientConfig(endpoint));
      await client.connect();
      const pid = await backendPid(client);
      await client.end();
      await assert.rejects(client.query('SELECT 1'));
      return evidence(caseId, { profile: profile.name, pids: [pid], phases: ['lease-closed', 'escaped-handle-rejected'] });
    }
    case 'PB-T-RECONNECT': {
      const before = await withClient(endpoint, {}, backendPid);
      await context.reconnect();
      const after = await withClient(endpoint, {}, backendPid);
      assert.notEqual(before, after);
      return evidence(caseId, { profile: profile.name, pids: [before, after], phases: ['console-reconnect-alias', 'new-pid-confirmed'] });
    }
    case 'PB-T-CAP0':
      // Handled by the orchestrator against its own T-CAP0 companion
      // acquisition (story026 §2: separate hash/INI, never the shared T-BASE
      // companion). This branch is unreachable via the shared context loop.
      throw new Error('PB-T-CAP0 must be run via runCap0Case against a dedicated T-CAP0 pooler');
    case 'PB-T-TIMEOUT': {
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
    case 'PB-T-CONTROLS':
      return evidence(caseId, { profile: profile.name, phases: ['delegated-to-unit-controls'] });
    case 'PB-T-CLEANUP':
      return evidence(caseId, { profile: profile.name, phases: ['delegated-to-integration-signal-harness'] });
    default: {
      const exhaustive: never = caseId;
      throw new Error(`Unhandled transaction case ${String(exhaustive)}`);
    }
  }
}

/** Story026 §4 "Scheduling determinístico transaction": F1 opens P1, F2 opens
 * and holds P2, F3 queues for a backend. F1 commits → F3 must be served P1
 * next (FIFO). F2 commits → F1 (same frontend/prepared name) opens a new
 * transaction and must land on P2 (the only backend left free, since F3
 * still holds P1). Named prepared statement proves protocol-level rewriting
 * across the backend switch. Every barrier is an awaited signal, never a
 * sleep; if a witness does not arrive, the schedule failed, not succeeded. */
async function churnSchedule(endpoint: PoolerEndpoint, profileName: 'text' | 'uuid' | 'override'): Promise<PoolerCaseEvidence> {
  const f1Ready = Promise.withResolvers<void>();
  const f1CanCommit = Promise.withResolvers<void>();
  const f2Ready = Promise.withResolvers<void>();
  const f2CanCommit = Promise.withResolvers<void>();
  const f3InP1 = Promise.withResolvers<void>();
  const f3CanCommit = Promise.withResolvers<void>();
  const f1SecondCaptured = Promise.withResolvers<void>();
  const pids: number[] = [];
  const frontendIds: string[] = [];

  const f1 = (async () => {
    const client = new pg.Client(clientConfig(endpoint));
    await client.connect();
    try {
      await client.query('BEGIN');
      await client.query({ name: 'x02_pb_churn_probe', text: 'SELECT 1 AS marker_churn' });
      const p1 = await backendPid(client);
      pids.push(p1); frontendIds.push('churn-f1-p1');
      f1Ready.resolve();
      await f1CanCommit.promise;
      await client.query('COMMIT');
      // Same frontend/connection, same prepared name: must land on the only
      // backend still free (P2), since F3 holds P1 by now.
      await f2CanCommit.promise; // only proceed once F2 has released P2
      await client.query('BEGIN');
      const p2 = await backendPid(client);
      assert.notEqual(p2, p1);
      pids.push(p2); frontendIds.push('churn-f1-p2');
      f1SecondCaptured.resolve(); // only now may F3 release P1 (otherwise P1/P2 free near-simultaneously races LIFO reuse)
      const row = (await client.query({ name: 'x02_pb_churn_probe', text: 'SELECT 1 AS marker_churn' })).rows[0];
      assert.ok(row);
      await client.query('COMMIT');
      return { p1, p2 };
    } finally { await client.end(); }
  })();

  const f2 = (async () => {
    await f1Ready.promise; // ensure F1 already took a backend first
    const client = new pg.Client(clientConfig(endpoint));
    await client.connect();
    try {
      await client.query('BEGIN');
      const p2 = await backendPid(client);
      pids.push(p2); frontendIds.push('churn-f2');
      f2Ready.resolve();
      await f3InP1.promise; // keep P2 held until F3 has proven it took P1
      await client.query('COMMIT');
      f2CanCommit.resolve();
      return p2;
    } finally { await client.end(); }
  })();

  const f3 = (async () => {
    await f2Ready.promise; // both backends now busy: F1 holds P1, F2 holds P2
    const client = new pg.Client(clientConfig(endpoint));
    await client.connect();
    try {
      f1CanCommit.resolve(); // let F1 release P1 so F3's queued BEGIN can be served
      await client.query('BEGIN'); // blocks until a backend is queued to it
      const p3 = await backendPid(client);
      pids.push(p3); frontendIds.push('churn-f3');
      f3InP1.resolve();
      await f3CanCommit.promise;
      await client.query('COMMIT');
      return p3;
    } finally { await client.end(); }
  })();

  const orchestrate = (async () => {
    await f2Ready.promise;
    await f3InP1.promise;
    await f1SecondCaptured.promise; // F1 must have safely landed on P2 before F3 frees P1
    f3CanCommit.resolve();
  })();

  const [f1Result, f2Pid, f3Pid] = await Promise.all([f1, f2, f3]);
  await orchestrate;
  assert.equal(f3Pid, f1Result.p1); // F3 proven to have taken the backend F1 released
  assert.equal(f1Result.p2, f2Pid); // F1's second lease proven to land where F2 released
  return evidence('PB-T-CHURN', { profile: profileName, pids: [f1Result.p1, f2Pid, f3Pid, f1Result.p2], frontendIds,
    phases: ['f1-p1-prepared', 'f2-p2-held', 'f1-commits-p1', 'f3-takes-p1', 'f2-commits-p2', 'f1-second-lease-p2-rewritten'] });
}

/** Story026 §4 LRU: one transaction, one backend, cap=2 named prepared
 * statements. Third distinct statement forces eviction of the first; a raw
 * (unprepared, own-SQL-filtered) introspection query against
 * pg_prepared_statements is the independent oracle at each step — never a
 * stats counter. Re-executing the evicted name proves transparent
 * re-preparation, not a crash. */
async function lruSchedule(endpoint: PoolerEndpoint, profile: RlsProfile, baseline: readonly RlsRow[], key: string, tenant: string): Promise<PoolerCaseEvidence> {
  return withClient(endpoint, {}, async client => {
    await client.query('BEGIN'); await client.query('SELECT set_config($1,$2,true)', [key, tenant]);
    const pid = await backendPid(client);
    const expected = baseline.filter(row => row[0] === profile.name && row[1].startsWith('parent:') && row[2] === tenant).length;
    const prefix = 'x02_pb_lru_';
    const stmt = (suffix: string, column: string) => {
      const text = `SELECT ${quoted(column)} FROM ${quoted(profile.schema)}.${quoted(profile.parent)} /* ${prefix}${suffix} */`;
      return { query: { name: `${prefix}${suffix}`, text }, text };
    };
    const one = stmt('1', 'id'), two = stmt('2', profile.valueColumn), three = stmt('3', profile.tenantColumn);
    const all = [one.text, two.text, three.text];

    const first = await client.query(one.query); assert.equal(first.rows.length, expected);
    assert.equal(await backendPid(client), pid);
    assert.deepEqual(await preparedStatementTexts(client, all), [one.text]);

    const second = await client.query(two.query); assert.equal(second.rows.length, expected);
    assert.deepEqual((await preparedStatementTexts(client, all)).sort(), [one.text, two.text].sort());

    const third = await client.query(three.query); assert.equal(third.rows.length, expected);
    const afterThird = (await preparedStatementTexts(client, all)).sort();
    assert.deepEqual(afterThird, [two.text, three.text].sort()); // cap 2: LRU (query 1) evicted

    // Re-execute the evicted statement: must transparently re-prepare, not error.
    const again = await client.query(one.query); assert.equal(again.rows.length, expected);
    assert.equal(await backendPid(client), pid);
    const afterReprepare = (await preparedStatementTexts(client, all)).sort();
    assert.deepEqual(afterReprepare, [one.text, three.text].sort()); // query 2 (now LRU) evicted instead

    await client.query('COMMIT');
    return evidence('PB-T-LRU', { profile: profile.name, pids: [pid],
      phases: ['prepare-1', 'prepare-2-cap-reached', 'prepare-3-evicts-1', 'reexecute-1-evicts-2-reprepared'] });
  });
}

/** Story026 §2/PB-T-CAP0: a dedicated T-CAP0 companion (max_prepared_statements=0),
 * never the shared T-BASE one. Classifies failure/accidental success as a
 * counterproof, never a positive prepared-support claim. Same
 * forced-different-backend technique as PB-T-SQL-PREPARE. */
export async function runCap0Case(endpoint: PoolerEndpoint): Promise<PoolerCaseEvidence> {
  const holder = new pg.Client(clientConfig(endpoint));
  await holder.connect(); await holder.query('BEGIN');
  try {
    const first = await backendPid(holder);
    return await withClient(endpoint, {}, async client => {
      await client.query('BEGIN');
      const pidFirst = await backendPid(client);
      assert.notEqual(pidFirst, first);
      const sqlStates: string[] = [];
      let outcome: 'rejected' | 'accidental-success';
      try {
        await client.query({ name: 'x02_pb_cap0_probe', text: 'SELECT 1 AS marker_cap0' });
        outcome = 'accidental-success';
      } catch (error) {
        outcome = 'rejected';
        if (error && typeof error === 'object' && 'code' in error) sqlStates.push(String((error as { code: unknown }).code));
      }
      await client.query('COMMIT');
      // Either outcome is recorded as a counterproof, never as prepared-statement support.
      return evidence('PB-T-CAP0', { profile: undefined, pids: [pidFirst], sqlStates,
        counters: { capZeroSupportClaimed: 0 }, phases: ['cap0-dedicated-companion', `cap0-${outcome}`] });
    });
  } finally { await holder.query('COMMIT').catch(() => undefined); await holder.end(); }
}
