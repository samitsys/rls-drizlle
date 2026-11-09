// Private host-only pg integration. The base Docker harness has no pg/ORM/Nest imports.
import pg from 'pg';
import type { Pool, PoolClient } from 'pg';
import { lstat, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  HarnessError, localDocker, PostgresFixture, RLS_PROFILES, safeCode, signalScope,
} from './postgres-harness.js';
import type { Docker, LocalDocker, RunEvidence } from './postgres-harness.js';
import { CLI_X01_AVAILABLE_SCENARIOS, cliX01Inventory, cliX01ProbePlan, openCliX01Wire } from './cli-x01-fixture-cases.js';
import type { CliX01ScenarioEvidence, CliX01ScenarioHost, CliX01Wire } from './cli-x01-fixture-cases.js';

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

/** Eight closed installed scenarios with real PG and runtime-only work. The two
 * protocol faults reuse the source-proven wire modes, not an unsafe policy or
 * product hook. Their witnesses are frames/counters, never approval markers.
 * Injected DataRow/rollback faults do NOT prove physical DB leakage, a failed
 * container removal, or cancellation of SQL already executing.
 */
export function createCliX01ScenarioHost(): CliX01ScenarioHost {
  return async (id, work): Promise<CliX01ScenarioEvidence> => {
    if (!CLI_X01_AVAILABLE_SCENARIOS.some(value => value === id) || typeof work !== 'function') throw new Error('X01_SCENARIO_INVALID');
    const scope = signalScope();
    let local: LocalDocker | undefined, fixture: PostgresFixture | undefined, root: string | undefined;
    const wires: CliX01Wire[] = [];
    let readiness: Promise<void> | undefined, primary = false, cleanupFailed = false;
    let authenticated = false, signalDelivered = false, sessionsAbsent = false, protectedReads = 0, customFunctionCalls = 0;
    let faultKind: CliX01ScenarioEvidence['faultKind'] = 'none', faultApplied = false, rootRollbackAttempts = 0;
    try {
      local = await localDocker();
      root = await realpath(await mkdtemp(join(tmpdir(), 'x01-installed-owned-')));
      const native = local.docker;
      const guarded: Docker = { call: command => {
        if ((command.phase === 'container-remove' || command.phase === 'network-remove')
          && wires.some(wire => wire.sessions.some(session => !session.frontendClosed || !session.backendClosed))) throw new HarnessError('PG_POOL_RESIDUAL');
        return native.call(command);
      } };
      fixture = new PostgresFixture(guarded, scope.signal);
      await fixture.preflight(); await fixture.acquire(); await fixture.ready();
      const kind = id === 'K-X01-INDEX-CUSTOM' ? 'index-custom-am' : id === 'K-X01-INDEX-PARTIAL' ? 'index-partial'
        : id === 'K-X01-INDEX-INCLUDE' ? 'index-include' : 'baseline';
      await fixture.prepareCliX01Scenario(kind);
      const inventoryPath = join(root, 'inventory.json');
      await writeFile(inventoryPath, JSON.stringify(cliX01Inventory(1)), { mode: 0o600 });
      const missingAfter = id === 'K-X01-MISSING-AFTER', cleanupFault = id === 'K-X01-CLEANUP';
      const probePlanPath = join(root, 'private-probe.json');
      if (missingAfter || cleanupFault) await writeFile(probePlanPath, JSON.stringify(cliX01ProbePlan(1)), { mode: 0o600, flag: 'wx' });
      const endpoint = await fixture.endpoint();
      const environment: NodeJS.ProcessEnv = {};
      // Internal closed selection only: no wire mode enters argv, JSON, ENV or
      // any public/runtime configuration surface.
      const addWire = async (mode: 'observe' | 'hold-authenticated' | 'missing-after' | 'rollback-root-fail' = 'observe'): Promise<CliX01Wire> => {
        const wire = await openCliX01Wire(endpoint, mode); wires.push(wire);
        const uri = new URL('postgresql://127.0.0.1'); uri.username = endpoint.user; uri.password = endpoint.password;
        uri.port = String(wire.endpoint.port); uri.pathname = '/fixture'; uri.searchParams.set('sslmode', 'disable');
        environment[`X01_SCENARIO_${wires.length - 1}`] = uri.toString(); return wire;
      };
      const batch = id === 'K-X01-DEADLINE' || id === 'K-X01-CANCEL' || cleanupFault;
      const heldIndex = cleanupFault ? 2 : 1;
      let argv: readonly string[];
      if (batch) {
        await addWire();
        if (cleanupFault) await addWire('rollback-root-fail');
        const held = await addWire('hold-authenticated'); await addWire();
        const drift = cliX01Inventory(1), tables = drift.tables as Record<string, unknown>[];
        tables.push({ ...tables[0]!, name: 'missing_declared_table' });
        const driftPath = join(root, 'drift.json'); await writeFile(driftPath, JSON.stringify(drift), { mode: 0o600 });
        const file = join(root, 'batch.json');
        // 5000ms leaves room for the first finding and all four probe reads plus
        // the rollback fault before the authenticated target consumes the budget.
        const targets = cleanupFault ? [
          { command: 'doctor', inventoryPath: driftPath, connectionEnv: 'X01_SCENARIO_0' },
          { command: 'probe', inventoryPath, connectionEnv: 'X01_SCENARIO_1', probePlanPath },
          { command: 'doctor', inventoryPath, connectionEnv: 'X01_SCENARIO_2' },
          { command: 'indexes', inventoryPath, connectionEnv: 'X01_SCENARIO_3' },
        ] : [
            { command: 'doctor', inventoryPath: driftPath, connectionEnv: 'X01_SCENARIO_0' },
            { command: 'doctor', inventoryPath, connectionEnv: 'X01_SCENARIO_1' },
            { command: 'indexes', inventoryPath, connectionEnv: 'X01_SCENARIO_2' },
          ];
        await writeFile(file, JSON.stringify({ version: 1, concurrency: 1,
          deadlineMs: cleanupFault ? 5000 : id === 'K-X01-DEADLINE' ? 1000 : 10_000, targets }), { mode: 0o600 });
        argv = ['batch', '--batch', file, '--json'];
        // Bounded witness produced by real PostgreSQL ReadyForQuery AFTER auth,
        // not a startup timer. Only CANCEL passes it to the existing capture.
        readiness = held.waitAuthenticated(1); void readiness.catch(() => undefined);
      } else if (missingAfter) {
        await addWire('missing-after');
        argv = ['probe', '--inventory', inventoryPath, '--probe-plan', probePlanPath, '--connection-env', 'X01_SCENARIO_0', '--json'];
      } else { await addWire(); argv = ['indexes', '--inventory', inventoryPath, '--connection-env', 'X01_SCENARIO_0', '--json']; }
      const receipt = await work({ command: batch ? 'batch' : missingAfter ? 'probe' : 'indexes', argv, environment,
        ...(id === 'K-X01-CANCEL' && readiness ? { authenticatedReady: readiness } : {}) });
      if (readiness) await readiness;
      authenticated = batch ? wires[heldIndex]!.sessions.some(session => session.authenticated && Number.isSafeInteger(session.backendPid))
        : wires[0]!.sessions.some(session => session.authenticated && Number.isSafeInteger(session.backendPid));
      // Signal delivery comes from the existing owned child capture (kill return
      // plus child close), cross-checked with the real authenticated witness.
      signalDelivered = id === 'K-X01-CANCEL' && authenticated && receipt.authenticatedSignalDelivered;
      const deadline = performance.now() + 3_000;
      while (wires.some(wire => wire.sessions.some(session => !session.frontendClosed || !session.backendClosed)) && performance.now() < deadline) await new Promise<void>(resolve => setTimeout(resolve, 5));
      if (wires.some(wire => wire.failure || wire.sessions.some(session => !session.frontendClosed || !session.backendClosed
        || !session.authenticated || !Number.isSafeInteger(session.backendPid) || session.prohibitedActions !== 0
        || session.protectedReads !== session.constrainedReads || session.notices !== 0))) throw new Error('X01_SCENARIO_RUNTIME_OBSERVATION_FAILED');
      const expectedSessionCounts = cleanupFault ? [1, 1, 1, 0] : batch ? [1, 1, 0] : [1];
      if (wires.length !== expectedSessionCounts.length || wires.some((wire, index) => wire.sessions.length !== expectedSessionCounts[index])) throw new Error('X01_SCENARIO_QUEUE_OBSERVATION_FAILED');
      protectedReads = wires.reduce((sum, wire) => sum + wire.sessions.reduce((n, session) => n + session.protectedReads, 0), 0);
      rootRollbackAttempts = wires.reduce((sum, wire) => sum + wire.sessions.reduce((n, session) => n + session.rootRollbacks, 0), 0);
      faultApplied = wires.some(wire => wire.sessions.some(session => session.faultApplied));
      if (missingAfter || cleanupFault) {
        const faultIndex = cleanupFault ? 1 : 0, session = wires[faultIndex]!.sessions[0]!;
        faultKind = cleanupFault ? 'rollback-root-fail' : 'missing-after';
        faultApplied = session.faultApplied;
        const reads = session.events.flatMap((event, index) => event === 'protected-read' ? [index] : []);
        const rollbacks = session.events.flatMap((event, index) => event === 'rollback-to' ? [index] : []);
        // rowCounts are the real backend's rows BEFORE the missing-after wire
        // injection. Expected multisets remain independent and private in RAM.
        if (!faultApplied || protectedReads !== 4 || session.protectedReads !== 4 || session.constrainedReads !== 4
          || session.rootRollbacks < 1 || JSON.stringify(session.rowCounts) !== '[0,2,2,0]'
          || !session.readOnlyObserved || !session.repeatableReadObserved || !session.searchPathObserved
          || session.setters !== 2 || session.localSetters !== 2 || session.rollbackTo !== 2
          || reads.length !== 4 || rollbacks.length !== 2
          || !(reads[1]! < rollbacks[0]! && rollbacks[0]! < reads[2]! && reads[2]! < rollbacks[1]!
            && rollbacks[1]! < reads[3]! && reads[3]! < session.events.indexOf('rollback-root'))
          || wires.some((wire, index) => index !== faultIndex && wire.sessions.some(value => value.faultApplied || value.protectedReads !== 0))) throw new Error('X01_SCENARIO_FAULT_WITNESS_MISSING');
      } else if (protectedReads !== 0 || faultApplied) throw new Error('X01_SCENARIO_UNEXPECTED_FAULT_OR_READ');
      customFunctionCalls = await fixture.cliX01TrapCalls();
      sessionsAbsent = (await fixture.cliX01RuntimeSessions()).length === 0;
      if (!authenticated || !sessionsAbsent || customFunctionCalls !== 0 || rootRollbackAttempts < 1
        || id === 'K-X01-CANCEL' && !signalDelivered) throw new Error('X01_SCENARIO_EVIDENCE_INCOMPLETE');
      await fixture.oracleCliX01();
    } catch { primary = true; }
    finally {
      // A rejected work callback cannot skip readiness observation or teardown.
      if (readiness) await Promise.allSettled([readiness]);
      for (const wire of wires) { try { await wire.close(); } catch { cleanupFailed = true; } }
      if (fixture) {
        try { if ((await fixture.cliX01RuntimeSessions()).length !== 0) cleanupFailed = true; } catch { cleanupFailed = true; }
        try { await fixture.cleanup(); } catch { cleanupFailed = true; }
        if (local) for (const [kind, resource] of [['container', fixture.evidence.container], ['network', fixture.evidence.network]] as const) {
          if (!resource) continue;
          try {
            if (!/^[a-f0-9]{64}$/.test(resource)) cleanupFailed = true;
            else {
              const result = await local.docker.call({ phase: 'independent-absence', args: [kind, 'ls', '--no-trunc',
                ...(kind === 'container' ? ['--all'] : []), '--filter', `id=${resource}`, '--format', '{{.ID}}'] });
              if (result.exit !== 0 || result.stdout.trim() !== '') cleanupFailed = true;
            }
          } catch { cleanupFailed = true; }
        }
      }
      if (root) {
        try {
          await rm(root, { recursive: true, force: false });
          let missing = false; try { await lstat(root); } catch (error) { missing = typeof error === 'object' && error !== null && 'code' in error && error.code === 'ENOENT'; }
          if (!missing) cleanupFailed = true;
        } catch { cleanupFailed = true; }
      }
      if (local) { try { await local.dispose(); } catch { cleanupFailed = true; } }
      scope.dispose();
    }
    if (primary || cleanupFailed) throw new Error(primary && cleanupFailed ? 'X01_SCENARIO_PRIMARY_AND_CLEANUP_FAILED' : primary ? 'X01_SCENARIO_PRIMARY_FAILED' : 'X01_SCENARIO_CLEANUP_FAILED');
    return { authenticated, signalDelivered, sessionsAbsent, cleanupComplete: true, protectedReads, customFunctionCalls,
      faultKind, faultApplied, rootRollbackAttempts };
  };
}
