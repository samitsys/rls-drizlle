// Private runtime host fixture. No admin client, DSN or caller PoolConfig.
import pg from 'pg';
import type { Pool, PoolClient } from 'pg';
import { HarnessError, PostgresFixture, safeCode } from './postgres-harness.js';
import type { RunEvidence } from './postgres-harness.js';
import { HOST_LIMITS } from './rls-fixture.js';
import { defineRlsContext } from '../../src/index.js';
import type { ContextAuthorizer, ContextAccessRequest, ContextResolution, ContextDimensions, ContextProfiles, RlsContextDefinition } from '../../src/index.js';
import type { InventoryV2 } from '../../src/cli/inventory-v2.js';
import { CONTEXT_IDS as ids } from './context-fixture-cases.js';

export const fixtureContext = defineRlsContext({
  dimensions: {
    organization: { settingKey: 'app.tenant_id', type: 'uuid' },
    subject: { settingKey: 'app.user_id', type: 'uuid' },
    accounts: { settingKey: 'app.account_scope', type: 'uuid[]' },
    organization_text: { settingKey: 'app.organization_text', type: 'text' },
  },
  profiles: {
    identity: { allowed: ['subject'], required: ['subject'], empty: {} },
    organization: { allowed: ['organization'], required: ['organization'], empty: {} },
    text: { allowed: ['organization_text'], required: ['organization_text'], empty: {} },
    accounts: { allowed: ['organization', 'accounts', 'subject'], required: ['organization', 'accounts'], empty: { accounts: 'deny' } },
    accounts_subject: { allowed: ['organization', 'accounts', 'subject'], required: ['organization', 'accounts', 'subject'], empty: { accounts: 'deny' } },
    optional_allow: { allowed: ['subject', 'accounts'], required: ['subject'], empty: { accounts: 'allow' } },
    optional_deny: { allowed: ['subject', 'accounts'], required: ['subject'], empty: { accounts: 'deny' } },
  },
});
export type FixtureContextAuthorizer = ContextAuthorizer<typeof fixtureContext.dimensions, typeof fixtureContext.profiles>;
export class ContextFixtureAuthorizer implements FixtureContextAuthorizer {
  readonly principalA = Object.freeze({ subject: 'fixture-authenticated-a' });
  readonly principalB = Object.freeze({ subject: 'fixture-authenticated-b' });
  calls = 0;
  async authorize(request: ContextAccessRequest<keyof typeof fixtureContext.profiles>): Promise<ContextResolution<typeof fixtureContext.dimensions, typeof fixtureContext.profiles> | null> {
    this.calls++;
    const side = request.principal === this.principalA ? 'A' : request.principal === this.principalB ? 'B' : undefined;
    if (!side) return null;
    const organization = side === 'A' ? ids.organizationA : ids.organizationB;
    const subject = side === 'A' ? ids.subjectA : ids.subjectB;
    const account = side === 'A' ? ids.accountA : ids.accountB;
    const candidates = request.candidates;
    let empty = false;
    if (candidates !== undefined) {
      if (typeof candidates !== 'object' || candidates === null || Array.isArray(candidates)) return null;
      if ('profile' in candidates && candidates.profile !== request.profile) return null;
      if ('organization' in candidates && candidates.organization !== organization) return null;
      if ('subject' in candidates && candidates.subject !== subject) return null;
      if ('accounts' in candidates) {
        if (!Array.isArray(candidates.accounts) || !candidates.accounts.every((id: unknown) => id === account)) return null;
        empty = candidates.accounts.length === 0;
      }
    }
    const accounts = empty ? [] : [account];
    switch (request.profile) {
      case 'identity': return { profile: 'identity', values: { subject } };
      case 'organization': return { profile: 'organization', values: { organization } };
      case 'text': return { profile: 'text', values: { organization_text: side === 'A' ? 'org_A' : 'org_B' } };
      case 'accounts': return { profile: 'accounts', values: { organization, accounts } };
      case 'accounts_subject': return { profile: 'accounts_subject', values: { organization, subject, accounts } };
      case 'optional_allow': return { profile: 'optional_allow', values: { subject, ...(candidates === undefined ? {} : { accounts }) } };
      case 'optional_deny': return { profile: 'optional_deny', values: { subject, accounts } };
    }
  }
}

/** Private intention check. Does not authorize a request or certify runtime RLS. */
export function assertContextInventoryCoherence<D extends ContextDimensions, P extends ContextProfiles<D>>(
  definition: RlsContextDefinition<D, P>, inventory: InventoryV2, tableProfiles: Readonly<Record<string, keyof P & string>>,
): void {
  const fail = () => { throw new Error('CONTEXT_INVENTORY_INCOHERENT'); };
  for (const [name, dimension] of Object.entries(inventory.dimensions)) {
    const expected = definition.dimensions[name];
    if (!expected || expected.settingKey !== dimension.settingKey || expected.type !== dimension.type) fail();
  }
  for (const table of inventory.tables) {
    if (table.scope !== 'protected') continue;
    const name = tableProfiles[`${table.schema}.${table.name}`];
    const profile = name === undefined ? undefined : definition.profiles[name];
    if (!profile) { fail(); continue; }
    for (const binding of Object.values(table.bindings)) {
      const dimension = inventory.dimensions[binding.dimension];
      if (!dimension || !profile.required.some(name => name === binding.dimension) || !profile.allowed.some(name => name === binding.dimension)) fail();
      if (dimension?.type === 'uuid[]' && profile.empty[binding.dimension as keyof typeof profile.empty] !== 'deny') fail();
    }
  }
}

export type ContextLane = 'serial' | 'parallel';
export interface ContextWork { readonly pool: Pool; readonly fixture: PostgresFixture; readonly signal: AbortSignal; }
export interface ContextRunResult {
  readonly ok: boolean;
  readonly primary: string | undefined;
  readonly poolCleanupError: string | undefined;
  readonly cleanupError: string | undefined;
  readonly evidence: RunEvidence;
  readonly host: { created: number; removed: number; acquired: number; released: number; errors: number; ended: boolean; roleVerified: boolean };
}
const roleSql = `SELECT session_user AS session,current_user AS current,pg_backend_pid() AS pid,
 r.rolsuper AS super,r.rolbypassrls AS bypass,r.rolcreatedb AS createdb,r.rolcreaterole AS createrole,r.rolreplication AS replication,
 (SELECT count(*)::int FROM pg_auth_members WHERE member=r.oid) AS memberships,
 (EXISTS(SELECT FROM pg_class WHERE relowner=r.oid) OR EXISTS(SELECT FROM pg_namespace WHERE nspowner=r.oid) OR EXISTS(SELECT FROM pg_database WHERE datdba=r.oid)) AS owns,
 has_database_privilege(current_user,current_database(),'CREATE') AS dbcreate,
 has_database_privilege(current_user,current_database(),'TEMP') AS temporary,
 (SELECT count(*)::int FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='context_fixture' AND c.relkind='r') AS tables,
 (SELECT bool_and(c.relrowsecurity AND c.relforcerowsecurity AND has_table_privilege(current_user,c.oid,'SELECT') AND has_table_privilege(current_user,c.oid,'INSERT') AND has_table_privilege(current_user,c.oid,'UPDATE') AND has_table_privilege(current_user,c.oid,'DELETE') AND NOT has_table_privilege(current_user,c.oid,'TRUNCATE') AND NOT has_table_privilege(current_user,c.oid,'TRIGGER') AND NOT has_table_privilege(current_user,c.oid,'REFERENCES')) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='context_fixture' AND c.relkind='r') AS grants,
 (SELECT has_schema_privilege(current_user,n.oid,'USAGE') AND NOT has_schema_privilege(current_user,n.oid,'CREATE') FROM pg_namespace n WHERE n.nspname='context_fixture') AS schema
 FROM pg_roles r WHERE rolname=current_user;`;

export function verifyContextRuntimeRole(rows: readonly Record<string, unknown>[]): void {
  const row = rows[0];
  if (rows.length !== 1 || !row || row.session !== 'fixture_app' || row.current !== 'fixture_app' ||
    row.super !== false || row.bypass !== false || row.createdb !== false || row.createrole !== false ||
    row.replication !== false || row.memberships !== 0 || row.owns !== false || row.dbcreate !== false || row.temporary !== false ||
    row.tables !== 5 || row.grants !== true || row.schema !== true || typeof row.pid !== 'number' || !Number.isSafeInteger(row.pid) || row.pid <= 0) throw new HarnessError('UNSAFE_RUNTIME_ROLE');
}

async function closeContextPool(pool: Pool, connected: ReadonlySet<PoolClient>, active: ReadonlySet<PoolClient>,
  host: ContextRunResult['host'], notify: () => void, waitForChange: () => Promise<void>): Promise<void> {
  let timer: NodeJS.Timeout | undefined;
  let timedOut = false, endSettled = false, endRejected = false;
  try {
    // No foreign-client release or forced socket close on timeout. A residual
    // remains a failure and prevents container removal, like the SQL lane.
    timer = setTimeout(() => { timedOut = true; notify(); }, HOST_LIMITS.closeMs);
    // Rejection is recorded by presence, even for undefined/null/false reasons.
    const ending = pool.end().then(() => { endSettled = true; notify(); }, () => { endSettled = true; endRejected = true; notify(); });
    for (;;) {
      if (timedOut) throw new HarnessError('PG_CLOSE_DEADLINE');
      if (endRejected) throw new HarnessError('PG_CLEANUP_FAILED');
      if (endSettled && connected.size === 0 && active.size === 0 && host.created === host.removed &&
        host.acquired === host.released && pool.totalCount === 0 && pool.waitingCount === 0) break;
      await waitForChange();
    }
    await ending; host.ended = true;
  } finally { if (timer) clearTimeout(timer); }
}

export async function executeContextFixture(fixture: PostgresFixture, lane: ContextLane,
  work: (context: ContextWork) => Promise<void>): Promise<ContextRunResult> {
  // Validate before resource acquisition. No config bags to widen accidentally.
  if (arguments.length !== 3 || !(fixture instanceof PostgresFixture) || typeof work !== 'function'
    || (lane !== 'serial' && lane !== 'parallel')) throw new HarnessError('UNSUPPORTED_ARGUMENT');
  let pool: Pool | undefined;
  let primary: string | undefined, poolCleanupError: string | undefined, cleanupError: string | undefined;
  const host = { created: 0, removed: 0, acquired: 0, released: 0, errors: 0, ended: false, roleVerified: false };
  const connected = new Set<PoolClient>(), active = new Set<PoolClient>();
  let changed = Promise.withResolvers<void>();
  const notify = () => { const old = changed; changed = Promise.withResolvers<void>(); old.resolve(); };
  try {
    await fixture.preflight(); await fixture.acquire(); await fixture.ready(); await fixture.setupContext();
    const endpoint = await fixture.endpoint();
    if (fixture.cancelled) throw new HarnessError('CANCELLED');
    pool = new pg.Pool({ ...endpoint, ssl: false, max: lane === 'serial' ? 1 : 3,
      idleTimeoutMillis: 0, connectionTimeoutMillis: HOST_LIMITS.connectionMs,
      query_timeout: HOST_LIMITS.queryMs, statement_timeout: HOST_LIMITS.statementMs,
      lock_timeout: 2_000, idle_in_transaction_session_timeout: 3_000,
      application_name: 'rls-private-context-015', client_encoding: 'UTF8', options: '-c search_path=pg_catalog' });
    pool.on('error', () => { host.errors++; notify(); });
    pool.on('connect', client => { connected.add(client); host.created++; client.on('error', () => { host.errors++; notify(); }); notify(); });
    pool.on('acquire', client => { active.add(client); host.acquired++; notify(); });
    pool.on('release', (_error, client) => { active.delete(client); host.released++; notify(); });
    pool.on('remove', client => { connected.delete(client); host.removed++; notify(); });
    verifyContextRuntimeRole((await pool.query<Record<string, unknown>>(roleSql)).rows); host.roleVerified = true;
    await work({ pool, fixture, signal: fixture.cancellationSignal });
    if (host.errors) throw new HarnessError('PG_POOL_ERROR');
  } catch (error) { primary = fixture.cancelled ? 'CANCELLED' : safeCode(error); }
  // All work failures are captured above. Cleanup runs outside finally so its
  // control flow cannot replace the primary; channels remain independent.
  if (pool) {
    try { await closeContextPool(pool, connected, active, host, notify, () => changed.promise); }
    catch (error) { poolCleanupError = safeCode(error); }
  }
  if (!pool || host.ended) {
    try { await fixture.cleanup(); } catch (error) { cleanupError = safeCode(error); }
  } else cleanupError = 'PG_POOL_RESIDUAL';
  if (fixture.cancelled) primary ??= 'CANCELLED';
  return { ok: primary === undefined && poolCleanupError === undefined && cleanupError === undefined,
    primary, poolCleanupError, cleanupError, evidence: fixture.evidence, host };
}
