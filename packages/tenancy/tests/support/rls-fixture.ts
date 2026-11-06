// Private host-only pg integration. The base Docker harness has no pg/ORM/Nest imports.
import pg from 'pg';
import type { Pool, PoolClient } from 'pg';
import {
  HarnessError, PostgresFixture, RLS_PROFILES, safeCode,
} from './postgres-harness.js';
import type { RunEvidence } from './postgres-harness.js';

export { RLS_PROFILES, RLS_TENANTS, rlsBaseline } from './postgres-harness.js';
export type { RlsProfile, RlsRow } from './postgres-harness.js';
export const HOST_LIMITS = Object.freeze({ connectionMs: 2_000, queryMs: 4_000, statementMs: 3_000, closeMs: 6_000 });

export interface HostEvidence {
  connected: boolean;
  roleVerified: boolean;
  poolEnded: boolean;
  poolErrors: number;
  clientErrors: number;
  leasesAtClose: number;
  leasesAfterClose: number;
  backendPid: number | undefined;
  lifecycle: { phase: string; elapsedMs: number; clients: number; leases: number }[];
}
export interface RlsRunResult {
  ok: boolean;
  primary: string | undefined;
  poolCleanupError: string | undefined;
  cleanupError: string | undefined;
  evidence: RunEvidence;
  host: HostEvidence;
}
export interface RlsWork {
  // Runtime-only pool; suitable for 011+ consuming the fixture without opening admin access.
  readonly pool: Pool;
  readonly fixture: PostgresFixture;
  readonly signal: AbortSignal;
}

const roleSql = `SELECT session_user AS session, current_user AS current, current_database() AS database, pg_backend_pid() AS backend_pid,
  inet_client_addr() IS NOT NULL AS tcp, r.rolsuper AS super, r.rolbypassrls AS bypass,
  r.rolcreatedb AS createdb, r.rolcreaterole AS createrole, r.rolreplication AS replication,
  (SELECT count(*)::int FROM pg_auth_members WHERE member=r.oid) AS memberships,
  (EXISTS(SELECT FROM pg_class WHERE relowner=r.oid) OR EXISTS(SELECT FROM pg_namespace WHERE nspowner=r.oid)
    OR EXISTS(SELECT FROM pg_database WHERE datdba=r.oid)) AS owns,
  has_database_privilege(current_user,current_database(),'CREATE') AS dbcreate,
  has_database_privilege(current_user,current_database(),'TEMP') AS temporary,
  (SELECT bool_and(has_schema_privilege(current_user,n.oid,'USAGE') AND NOT has_schema_privilege(current_user,n.oid,'CREATE'))
    FROM pg_namespace n WHERE n.nspname IN ('Fixture Text','Fixture UUID','Fixture Override')) AS schemas,
  (SELECT count(*)::int FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE c.relkind='r' AND n.nspname IN ('Fixture Text','Fixture UUID','Fixture Override')) AS tables,
  (SELECT bool_and(has_table_privilege(current_user,c.oid,'SELECT') AND has_table_privilege(current_user,c.oid,'INSERT')
    AND has_table_privilege(current_user,c.oid,'UPDATE') AND has_table_privilege(current_user,c.oid,'DELETE')
    AND NOT has_table_privilege(current_user,c.oid,'TRUNCATE') AND NOT has_table_privilege(current_user,c.oid,'TRIGGER')
    AND NOT has_table_privilege(current_user,c.oid,'REFERENCES') AND c.relrowsecurity AND c.relforcerowsecurity)
    FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE c.relkind='r' AND n.nspname IN ('Fixture Text','Fixture UUID','Fixture Override')) AS grants
  FROM pg_roles r WHERE rolname=current_user`;

export function verifyRuntimeRole(rows: readonly Record<string, unknown>[]): void {
  const row = rows[0];
  if (rows.length !== 1 || !row || row.session !== 'fixture_app' || row.current !== 'fixture_app' || row.database !== 'fixture' ||
    row.tcp !== true || row.super !== false || row.bypass !== false || row.createdb !== false || row.createrole !== false ||
    row.replication !== false || row.memberships !== 0 || row.owns !== false || row.dbcreate !== false || row.temporary !== false ||
    row.schemas !== true || row.tables !== RLS_PROFILES.length * 2 || row.grants !== true) throw new HarnessError('UNSAFE_RUNTIME_ROLE');
}

/** Acquires no external target: even Pool construction follows endpoint() ownership validation.
 * Callbacks must await work and release every borrowed client. Queries are bounded in the
 * fixture only; these are not executor/product timeout or cancellation guarantees. Abort
 * does not release leases or promise SQL cancellation: each operation drains under those
 * bounds, and its owner releases it, including explicit clients in a caller's finally.
 */
export async function executeRlsFixture(fixture: PostgresFixture, work: (context: RlsWork) => Promise<void>,
  options: { observe?: (event: { readonly phase: 'acquire' | 'release' | 'end' }) => void } = {}): Promise<RlsRunResult> {
  let pool: Pool | undefined;
  let primary: string | undefined;
  let poolCleanupError: string | undefined;
  let cleanupError: string | undefined;
  const signal = fixture.cancellationSignal;
  const active = new Set<PoolClient>();
  const connected = new Set<PoolClient>();
  const started = performance.now();
  const host: HostEvidence = { connected: false, roleVerified: false, poolEnded: false, poolErrors: 0, clientErrors: 0, leasesAtClose: 0, leasesAfterClose: 0, backendPid: undefined, lifecycle: [] };
  const trace = (phase: string) => { host.lifecycle.push({ phase, elapsedMs: Math.round(performance.now() - started), clients: connected.size, leases: active.size }); };
  const observe = (phase: 'acquire' | 'release' | 'end') => {
    try { options.observe?.(Object.freeze({ phase })); }
    catch { primary ??= 'HOST_OBSERVER_FAILED'; }
  };
  try {
    await fixture.preflight(); await fixture.acquire(); await fixture.ready(); await fixture.setupRls();
    const endpoint = await fixture.endpoint();
    if (signal.aborted) throw new HarnessError('CANCELLED');
    // Explicit fields defeat PGHOST/PGPORT/PGDATABASE/PGUSER/PGPASSWORD/PGOPTIONS/PGSSLMODE.
    // No DSN, environment target, SET ROLE, admin password, or caller-supplied PoolConfig.
    pool = new pg.Pool({ ...endpoint, ssl: false, max: 3, connectionTimeoutMillis: HOST_LIMITS.connectionMs, idleTimeoutMillis: 1_000,
      query_timeout: HOST_LIMITS.queryMs, statement_timeout: HOST_LIMITS.statementMs, lock_timeout: 2_000, idle_in_transaction_session_timeout: 3_000,
      application_name: 'rls-private-010', client_encoding: 'UTF8', options: '-c search_path=pg_catalog' });
    pool.on('error', () => { host.poolErrors++; });
    pool.on('connect', client => { connected.add(client); trace('client-connected'); client.on('error', () => { host.clientErrors++; }); });
    pool.on('remove', client => { connected.delete(client); trace('client-removed'); });
    // Events measure leases, not ownership. Pool.query owns its release, and an
    // explicit connect caller owns theirs. Never release either from an event/abort.
    pool.on('acquire', client => { active.add(client); observe('acquire'); });
    pool.on('release', (_error, client) => { active.delete(client); observe('release'); });
    const role = await pool.query<Record<string, unknown>>(roleSql);
    host.connected = true;
    if (signal.aborted) throw new HarnessError('CANCELLED');
    if (primary) throw new HarnessError(primary);
    verifyRuntimeRole(role.rows); host.roleVerified = true;
    const backendPid = role.rows[0]?.backend_pid;
    if (typeof backendPid !== 'number' || !Number.isSafeInteger(backendPid) || backendPid <= 0) throw new HarnessError('UNSAFE_RUNTIME_ROLE');
    host.backendPid = backendPid;
    fixture.evidence.runtime = { sessionUser: 'fixture_app', currentUser: 'fixture_app', superuser: false, bypassRls: false, memberships: 0, ownsObjects: false };
    await work({ pool, fixture, signal });
    if (host.poolErrors || host.clientErrors) throw new HarnessError('PG_POOL_ERROR');
  } catch (error) { primary = signal.aborted ? 'CANCELLED' : primary ?? safeCode(error); }
  finally {
    if (pool) {
      trace('pool-close-start');
      host.leasesAtClose = active.size;
      if (active.size) primary ??= signal.aborted ? 'CANCELLED' : 'PG_POOL_RESIDUAL';
      try {
        // Awaited queries/callbacks have settled and their owners have released. A
        // leaked explicit lease is a residual, not permission to release somebody
        // else's client. Pending connects retain the fixed connection deadline.
        let timer: NodeJS.Timeout | undefined;
        // Pool.end can resolve before Client.end callbacks emit public 'remove'.
        // Wait for those events too; totalCount alone is not socket-close evidence.
        let socketsDone!: () => void;
        const socketsClosed = new Promise<void>(resolve => { socketsDone = resolve; });
        const removed = () => { if (connected.size === 0) socketsDone(); };
        pool.on('remove', removed);
        const ended = pool.end().then(async () => { removed(); await socketsClosed; return true; }, () => false);
        const deadline = new Promise<boolean>(resolve => {
          timer = setTimeout(() => {
            poolCleanupError ??= 'PG_CLOSE_DEADLINE';
            // Public Client.end only; no stream/private fields or monkey patch.
            for (const client of connected) void client.end().catch(() => { poolCleanupError ??= 'PG_CLEANUP_FAILED'; });
            resolve(false);
          }, HOST_LIMITS.closeMs);
        });
        let closed: boolean;
        try { closed = await Promise.race([ended, deadline]); }
        finally { if (timer) clearTimeout(timer); pool.off('remove', removed); }
        host.leasesAfterClose = active.size;
        if (!closed || active.size || connected.size || pool.totalCount !== 0 || pool.waitingCount !== 0) poolCleanupError ??= 'PG_POOL_RESIDUAL';
        else { host.poolEnded = true; trace('pool-close-confirmed'); observe('end'); }
      } catch { poolCleanupError ??= 'PG_CLEANUP_FAILED'; }
    }
    // Never remove a container while a live pool may still own sockets.
    if (!pool || host.poolEnded) {
      trace('docker-cleanup-start');
      try { await fixture.cleanup(); } catch (error) { cleanupError = safeCode(error); }
    } else cleanupError = 'PG_POOL_RESIDUAL';
  }
  if (signal.aborted) primary ??= 'CANCELLED';
  if (host.poolErrors || host.clientErrors) primary ??= 'PG_POOL_ERROR';
  return { ok: primary === undefined && poolCleanupError === undefined && cleanupError === undefined,
    primary, poolCleanupError, cleanupError, evidence: fixture.evidence, host };
}
