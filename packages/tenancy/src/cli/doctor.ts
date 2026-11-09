import { Socket } from 'node:net';
import type { Client, ClientConfig } from 'pg';
import { boolean, catalogPolicies, catalogRows, CatalogMetadataError, integer, nullableText, single, text } from './catalog.js';
import type { CatalogQuery, CatalogRow } from './catalog.js';
import type { InventoryV1 } from './inventory.js';
import type { InventoryDocument, InventoryV2 } from './inventory-v2.js';
import type { ContextPolicyBinding } from './context-policy-profile.js';
import type { ContextPolicyCatalogIdentity } from './policy-identities.js';
import { formatCliOutput } from './output.js';
import type { CliCheck, CliFinding, CliLimitation, CliOutput, CliStatus } from './output.js';
import type { PolicyCatalogIdentity } from './policy-profile.js';
import { findContextPolicyIdentity } from './policy-identities.js';

interface ConnectionTarget {
  readonly host: string;
  readonly port: number;
  readonly database: string;
  readonly user: string;
  readonly password: string;
  readonly tls: boolean;
}

/** URI-only subset; never pass connectionString to pg or resolve env/.pgpass. */
export function connectionTarget(source: string): ConnectionTarget | null {
  try {
    if (typeof source !== 'string' || !source.isWellFormed() || source.length === 0 || source.length > 16384
      || source.trim() !== source || /\p{Cc}/u.test(source)) return null;
    const url = new URL(source);
    if (!['postgres:', 'postgresql:'].includes(url.protocol) || url.hash !== '') return null;
    const entries = [...url.searchParams];
    if (entries.some(([key]) => key !== 'sslmode') || entries.length > 1) return null;
    const mode = url.searchParams.get('sslmode') ?? 'verify-full';
    if (mode !== 'verify-full' && mode !== 'disable') return null;
    let host = url.hostname;
    if (host.startsWith('[') && host.endsWith(']')) host = host.slice(1, -1);
    if (host.length === 0 || /[\s,/%]/.test(host)) return null;
    if (mode === 'disable' && host !== '127.0.0.1' && host !== '::1') return null;
    const user = decodeURIComponent(url.username);
    const password = decodeURIComponent(url.password);
    const database = decodeURIComponent(url.pathname.slice(1));
    if (!url.pathname.startsWith('/') || url.pathname.slice(1).includes('/')
      || [user, password, database].some(value => value.length === 0 || value.includes('\0'))) return null;
    const port = url.port === '' ? 5432 : Number(url.port);
    if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
    return { host, port, database, user, password, tls: mode === 'verify-full' };
  } catch { return null; }
}

interface Diagnosis {
  readonly status: CliStatus;
  readonly findings: readonly CliFinding[];
  readonly checksExecuted: readonly CliCheck[];
  readonly limitations: readonly CliLimitation[];
}
/** Private lifecycle observation for batch; never changes a legacy report. */
export interface DoctorLifecycle { cleanupFailed: boolean; }

/** Dedicated runtime login/session. No injected clients, pools, SQL or config. */
export function runDoctor(inventory: InventoryV1, connectionUri: string, json: boolean, signal?: AbortSignal, lifecycle?: DoctorLifecycle): Promise<CliOutput>;
export function runDoctor(inventory: InventoryV2, connectionUri: string, json: boolean, signal?: AbortSignal, lifecycle?: DoctorLifecycle): Promise<CliOutput>;
export function runDoctor(inventory: InventoryDocument, connectionUri: string, json: boolean, signal?: AbortSignal, lifecycle?: DoctorLifecycle): Promise<CliOutput>;
export async function runDoctor(inventory: InventoryDocument, connectionUri: string, json: boolean,
  signal?: AbortSignal, lifecycle?: DoctorLifecycle): Promise<CliOutput> {
  if (lifecycle !== undefined) lifecycle.cleanupFailed = false;
  const findings: CliFinding[] = [];
  const checks: CliCheck[] = [inventory.version === 2 ? 'inventory-v2' : 'inventory-v1'];
  const limitations = new Set<CliLimitation>();
  const output = (status: CliStatus): CliOutput => formatCliOutput({ command: 'doctor', status, json,
    scope: { schemas: inventory.schemas.length, tables: inventory.tables.length },
    checksExecuted: checks, findings, limitations: [...limitations], reportVersion: inventory.version });
  if (signal?.aborted) { findings.push({ code: 'CANCELLED' }); return output('cancelled'); }
  const target = connectionTarget(connectionUri);
  if (target === null) { findings.push({ code: 'ARGV_INVALID' }); return output('usage-error'); }
  if (inventory.tables.some(table => table.scope === 'tenant' && table.policyProfile !== 'pg18-rls-v1')) {
    findings.push({ code: 'SURFACE_UNSUPPORTED' }); return output('unsupported');
  }
  let driver: typeof import('pg');
  try { driver = await import('pg'); }
  catch { findings.push({ code: 'EXECUTION_FAILED' }); return output('execution-error'); }
  if (signal?.aborted) { findings.push({ code: 'CANCELLED' }); return output('cancelled'); }
  const socket = new Socket();
  const socketClosed = new Promise<void>(resolve => socket.once('close', () => resolve()));
  socket.on('error', () => { /* Driver owns error classification; no raw logging. */ });
  // Truthy explicit values prevent pg's falsy-config PG* fallbacks. replication
  // is the documented PostgreSQL startup parameter, fixed to false, never input.
  const config: ClientConfig & { replication: string; binary: boolean } = {
    host: target.host, port: target.port, database: target.database, user: target.user,
    password: async () => target.password, ssl: target.tls ? { rejectUnauthorized: true } : false,
    sslnegotiation: 'postgres', options: '-c default_transaction_read_only=on -c client_encoding=UTF8', replication: 'false',
    client_encoding: 'UTF8', application_name: 'rls-drizzle-doctor',
    fallback_application_name: 'rls-drizzle-doctor', binary: false, pipeline: false,
    connectionTimeoutMillis: 5000, statement_timeout: 5000, lock_timeout: 2000,
    idle_in_transaction_session_timeout: 5000, query_timeout: 6000,
    keepAlive: true, stream: () => socket,
  };
  let client: Client;
  try { client = new driver.Client(config); }
  catch {
    socket.destroy(); await socketClosed;
    findings.push({ code: 'EXECUTION_FAILED' }); return output('execution-error');
  }
  let ending: Promise<void> | undefined;
  let cleanupFailed = false;
  let broken = false;
  let stop: 'cancelled' | 'deadline' | undefined;
  let rejectStop: (reason: Error) => void = () => {};
  const stopped = new Promise<never>((_, reject) => { rejectStop = reject; });
  void stopped.catch(() => {});
  const endOnce = (): Promise<void> => {
    if (ending === undefined) ending = Promise.resolve().then(() => client.end());
    return ending;
  };
  const interrupt = (reason: 'cancelled' | 'deadline'): void => {
    if (stop !== undefined) return;
    stop = reason;
    rejectStop(new Error('DOCTOR_INTERRUPTED'));
    socket.destroy();
    void endOnce().catch(() => { cleanupFailed = true; });
  };
  const onAbort = (): void => interrupt('cancelled');
  const onError = (): void => { if (stop === undefined) broken = true; socket.destroy(); };
  client.on('error', onError);
  signal?.addEventListener('abort', onAbort, { once: true });
  const deadline = setTimeout(() => interrupt('deadline'), 15000);
  const guard = (): void => {
    if (signal?.aborted) interrupt('cancelled');
    if (stop !== undefined || broken) throw new Error('DOCTOR_INTERRUPTED');
  };
  const operation = async <T>(promise: Promise<T>): Promise<T> => {
    const result = await Promise.race([promise, stopped]); guard(); return result;
  };
  let begun = false;
  let catalogPhase = false;
  let status: CliStatus = 'execution-error';
  try {
    guard();
    await operation(client.connect());
    await operation(client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY'));
    begun = true;
    await operation(client.query('SET LOCAL search_path = pg_catalog'));
    catalogPhase = true;
    const diagnosis = await inspectCatalog(client, inventory, guard, operation, findings, checks, limitations);
    status = diagnosis.status;
    guard();
  } catch (error: unknown) {
    if (stop === 'cancelled' || signal?.aborted) { status = 'cancelled'; findings.push({ code: 'CANCELLED' }); }
    else if (error instanceof CatalogMetadataError
      || (catalogPhase && error instanceof driver.DatabaseError && error.code === '42501')) {
      status = findings.some(finding => finding.code === 'CATALOG_DRIFT') ? 'findings' : 'inconclusive';
      findings.push({ code: 'EVIDENCE_INSUFFICIENT' }); limitations.add('INCOMPLETE_EXECUTION');
    } else { status = 'execution-error'; findings.push({ code: 'EXECUTION_FAILED' }); }
  } finally {
    if (begun && stop === undefined && !broken) {
      try { await operation(client.query('ROLLBACK')); }
      catch { if (stop !== 'cancelled') cleanupFailed = true; }
    }
    const cleanupDeadline = setTimeout(() => { cleanupFailed = true; socket.destroy(); }, 2000);
    try { await endOnce(); }
    catch { cleanupFailed = true; socket.destroy(); }
    finally {
      await socketClosed;
      clearTimeout(cleanupDeadline); clearTimeout(deadline);
      signal?.removeEventListener('abort', onAbort);
      client.removeListener('error', onError);
    }
  }
  if (cleanupFailed || broken || stop === 'deadline') {
    status = 'execution-error'; findings.push({ code: 'EXECUTION_FAILED' });
  } else if (stop === 'cancelled' || signal?.aborted) {
    status = 'cancelled'; findings.push({ code: 'CANCELLED' });
  }
  if (lifecycle !== undefined) lifecycle.cleanupFailed = cleanupFailed;
  return output(status);
}

export async function inspectCatalog(client: Client, inventory: InventoryDocument, guard: () => void,
  operation: <T>(promise: Promise<T>) => Promise<T>, findings: CliFinding[], checks: CliCheck[],
  limitations: Set<CliLimitation>, fullContextIdentity = false): Promise<Diagnosis> {
  let drift = false, unsupported = false, inconclusive = false;
  const add = (kind: 'finding' | 'unsupported' | 'inconclusive', tableIndex?: number): void => {
    if (kind === 'finding') drift = true;
    else if (kind === 'unsupported') unsupported = true;
    else inconclusive = true;
    const code = kind === 'finding' ? 'CATALOG_DRIFT'
      : kind === 'unsupported' ? 'SURFACE_UNSUPPORTED' : 'EVIDENCE_INSUFFICIENT';
    findings.push(tableIndex === undefined ? { code } : { code, tableIndex });
  };
  const done = (): Diagnosis => {
    if (['catalog-roles', 'catalog-tables', 'catalog-grants', 'catalog-policies']
      .some(check => !checks.some(executed => executed === check))) limitations.add('INCOMPLETE_EXECUTION');
    return { status: drift ? 'findings' : unsupported ? 'unsupported'
      : inconclusive ? 'inconclusive' : 'conformant', findings, checksExecuted: checks,
      limitations: [...limitations] };
  };
  const rows = async (query: CatalogQuery, values: unknown[]): Promise<CatalogRow[]> => {
    guard(); return operation(catalogRows(client, query, values));
  };
  const session = single(await rows('session', [inventory.runtimeRole]));
  if (text(session, 'readonly') !== 'on' || text(session, 'isolation') !== 'repeatable read') {
    throw new CatalogMetadataError();
  }
  if (fullContextIdentity && text(single(await rows('activeSession', [])), 'search_path') !== 'pg_catalog') throw new CatalogMetadataError();
  if (session.role_oid === null) { add('finding'); checks.push('catalog-roles'); return done(); }
  const roleOid = integer(session, 'role_oid');
  const databaseOwner = integer(session, 'database_owner');
  if (text(session, 'current_role') !== inventory.runtimeRole || text(session, 'session_role') !== inventory.runtimeRole
    || !boolean(session, 'login') || ['superuser', 'bypass', 'create_role', 'create_db', 'replication']
      .some(key => boolean(session, key)) || databaseOwner === roleOid) {
    add('finding'); checks.push('catalog-roles'); return done();
  }
  const version = integer(session, 'version');
  if (version !== 180006 || text(session, 'encoding') !== 'UTF8'
    || text(session, 'client_encoding') !== 'UTF8' || integer(session, 'identifier_limit') !== 63) {
    add('unsupported'); checks.push('catalog-roles'); return done();
  }
  const schemas = await rows('schemas', [[...inventory.schemas], roleOid]);
  if (schemas.length !== inventory.schemas.length) add('finding');
  for (const schema of schemas) {
    if (integer(schema, 'owner') === roleOid) add('finding');
    if (!boolean(schema, 'usage')) add('inconclusive');
  }
  const relations = await rows('relations', [[...inventory.schemas]]);
  const ownedOids = new Set([databaseOwner, ...schemas.map(schema => integer(schema, 'owner')),
    ...relations.map(relation => integer(relation, 'owner'))]);
  const memberships = await rows('memberships', [roleOid]);
  for (const membership of memberships) {
    const privileged = ['superuser', 'bypass', 'create_role', 'create_db', 'replication']
      .some(key => boolean(membership, key));
    const owner = ownedOids.has(integer(membership, 'oid'));
    if ((boolean(membership, 'settable') && (privileged || owner))
      || (boolean(membership, 'inherited') && owner) || (boolean(membership, 'admin') && privileged)) add('finding');
    else add('unsupported'); // Even benign membership is outside the initial profile.
  }
  checks.push('catalog-roles');
  // New active-read callers cannot proceed toward deparse after an unsafe role,
  // recoverable membership, missing schema or other earlier metadata finding.
  // Default false preserves the historical doctor's projection and behavior.
  if (fullContextIdentity && (drift || unsupported || inconclusive)) return done();
  const catalogIdentity: PolicyCatalogIdentity = {
    serverBuild: text(session, 'build'), databaseCollation: text(session, 'database_collation'),
    databaseCtype: text(session, 'database_ctype'),
    functions: (await rows('profileFunctions', [])).map(row => ({
      oid: integer(row, 'oid'), namespace: text(row, 'namespace'), name: text(row, 'name'),
      arguments: text(row, 'arguments'), returnTypeOid: integer(row, 'return_type'),
    })),
    operators: (await rows('profileOperators', [])).map(row => ({
      oid: integer(row, 'oid'), namespace: text(row, 'namespace'), name: text(row, 'name'),
      leftTypeOid: integer(row, 'left_type'), rightTypeOid: integer(row, 'right_type'),
      implementationOid: integer(row, 'implementation'),
    })),
  };
  // Same runtime login, repeatable-read snapshot, read-only transaction and fixed
  // metadata allowlist as V1. No observed result here becomes trusted evidence.
  let contextIdentity: ContextPolicyCatalogIdentity | undefined;
  if (fullContextIdentity || inventory.tables.some(table => table.scope === 'protected'
    || (table.scope === 'tenant' && (table.tenantColumn === 'organization_id'
      || catalogIdentity.serverBuild === 'PostgreSQL 18.6 (Debian 18.6-1.pgdg12+2) on aarch64-unknown-linux-gnu, compiled by gcc (Debian 12.2.0-14+deb12u1) 12.2.0, 64-bit')))) {
    const locale = single(await rows('contextSession', []));
    contextIdentity = {
      ...catalogIdentity, serverVersionNum: version, serverEncoding: text(session, 'encoding'),
      clientEncoding: text(session, 'client_encoding'), maxIdentifierLength: integer(session, 'identifier_limit'),
      databaseLocaleProvider: text(locale, 'locale_provider'), databaseLocale: nullableText(locale, 'locale'),
      databaseIcuRules: nullableText(locale, 'icu_rules'),
      databaseCollationVersion: nullableText(locale, 'collation_version'),
      types: (await rows('contextTypes', [])).map(row => ({
        oid: integer(row, 'oid'), namespace: text(row, 'namespace'), name: text(row, 'name'), kind: text(row, 'kind'),
        elementTypeOid: integer(row, 'element_type'), arrayTypeOid: integer(row, 'array_type'), baseTypeOid: integer(row, 'base_type'),
        inputFunctionOid: integer(row, 'input_function'), outputFunctionOid: integer(row, 'output_function'),
        ...(text(row, 'name') === 'bool'
          ? { receiveFunctionName: text(row, 'receive_name'), sendFunctionName: text(row, 'send_name') }
          : { receiveFunctionOid: integer(row, 'receive_function'), sendFunctionOid: integer(row, 'send_function') }),
        collationOid: integer(row, 'collation_oid'),
      })),
      contextFunctions: (await rows('contextFunctions', [])).map(row => {
        const arguments_: unknown = row.argument_types;
        if (!Array.isArray(arguments_)) throw new CatalogMetadataError();
        return { oid: integer(row, 'oid'), namespace: text(row, 'namespace'), name: text(row, 'name'),
          argumentTypeOids: arguments_.map((value: unknown) => integer({ value }, 'value')),
          returnTypeOid: integer(row, 'return_type'), language: text(row, 'language'), source: text(row, 'source'),
          kind: text(row, 'kind'), volatility: text(row, 'volatility'), strict: boolean(row, 'strict'),
          securityDefiner: boolean(row, 'security_definer') };
      }),
      casts: (await rows('contextCasts', [])).map(row => ({
        oid: integer(row, 'oid'), sourceTypeOid: integer(row, 'source_type'), targetTypeOid: integer(row, 'target_type'),
        functionOid: integer(row, 'function_oid'), context: text(row, 'context'), method: text(row, 'method'),
      })),
      collations: (await rows('contextCollations', [])).map(row => ({
        oid: integer(row, 'oid'), namespace: text(row, 'namespace'), name: text(row, 'name'),
        provider: text(row, 'provider'), encoding: text(row, 'encoding') === '-1' ? -1 : integer(row, 'encoding'),
        deterministic: boolean(row, 'deterministic'), locale: nullableText(row, 'locale'),
        collate: nullableText(row, 'collate'), ctype: nullableText(row, 'ctype'),
        rules: nullableText(row, 'rules'), version: nullableText(row, 'version'),
      })),
    };
  }
  if (fullContextIdentity && (contextIdentity === undefined || findContextPolicyIdentity(contextIdentity) === undefined)) {
    add('unsupported'); return done();
  }
  for (const relation of relations) {
    const index = inventory.tables.findIndex(table => table.schema === text(relation, 'schema')
      && table.name === text(relation, 'name'));
    if (index === -1 && text(relation, 'kind') === 'r') add('finding');
    if (text(relation, 'kind') !== 'r' || text(relation, 'persistence') !== 'p'
      || boolean(relation, 'partition') || boolean(relation, 'inheritance')) add('unsupported', index < 0 ? undefined : index);
  }
  for (const [index, table] of inventory.tables.entries()) {
    guard();
    const matches = relations.filter(relation => text(relation, 'schema') === table.schema
      && text(relation, 'name') === table.name);
    if (matches.length === 0) { add('finding', index); continue; }
    const relation = single(matches);
    const oid = integer(relation, 'oid');
    if (integer(relation, 'owner') === roleOid) add('finding', index);
    if (text(relation, 'kind') !== 'r' || text(relation, 'persistence') !== 'p'
      || boolean(relation, 'partition') || boolean(relation, 'inheritance')) continue;
    const grants = single(await rows('grants', [roleOid, oid]));
    if (boolean(grants, 'truncate')) add('finding', index);
    // Read column-level access as well, but "some column" is not full-table CRUD
    // or a declared workload. Missing/restricted grants are a limitation, not an
    // unsafe-configuration finding or proof of isolation through lack of access.
    for (const key of ['select_column', 'insert_column', 'update_column']) boolean(grants, key);
    if (!['select_table', 'insert_table', 'update_table', 'delete_table']
      .every(key => boolean(grants, key))) add('inconclusive', index);
    if (table.scope === 'shared') {
      const policies = await rows('policies', [oid]); // Presence only; never deparse shared policies.
      if (policies.length !== 0 || boolean(relation, 'rls')) add('unsupported', index);
      continue;
    }
    if (!boolean(relation, 'rls') || (table.forceRls && !boolean(relation, 'force'))) add('finding', index);
    if (table.scope === 'protected') {
      if (inventory.version !== 2) throw new CatalogMetadataError();
      const bindings: Record<string, ContextPolicyBinding> = {};
      for (const [name, binding] of Object.entries(table.bindings)) {
        const columns = await rows('column', [oid, binding.column]);
        if (columns.length === 0) { add('finding', index); continue; }
        const column = single(columns);
        if (binding.requireNotNull && !boolean(column, 'not_null')) add('finding', index);
        const expectedType = integer(session, binding.columnType === 'text' ? 'text_oid' : 'uuid_oid');
        if (expectedType !== (binding.columnType === 'text' ? 25 : 2950)
          || text(column, 'type_namespace') !== 'pg_catalog' || text(column, 'type_kind') !== 'b'
          || integer(column, 'type_oid') !== expectedType) add('unsupported', index);
        const dimension = inventory.dimensions[binding.dimension];
        if (dimension === undefined) throw new CatalogMetadataError();
        bindings[name] = { ...binding, dimensionType: dimension.type, settingKey: dimension.settingKey,
          columnNumber: integer(column, 'number'), columnTypeOid: integer(column, 'type_oid'),
          columnTypeNamespace: text(column, 'type_namespace'), columnTypeKind: text(column, 'type_kind'),
          collationOid: integer(column, 'collation_oid'), collationNamespace: nullableText(column, 'collation_namespace'),
          collationName: nullableText(column, 'collation_name'),
          collationDeterministic: column.deterministic === null ? null : boolean(column, 'deterministic') };
      }
      const { decision: result } = await operation(catalogPolicies(client, oid, guard, {
        profile: table.policy.profile, serverVersionNum: version, relationOid: oid, runtimeRoleOid: roleOid,
        bindings, using: table.policy.using, withCheck: table.policy.withCheck,
        ...(contextIdentity === undefined ? {} : { catalogIdentity: contextIdentity }),
      }));
      if (result.status !== 'recognized') add(result.status, index);
      if (result.reason === 'POLICY_OBSERVATION_MISSING' || result.reason === 'POLICY_IDENTITIES_MISSING'
        || result.reason === 'POLICY_BINDINGS_MISSING') limitations.add('POLICY_RECOGNITION_PENDING');
      continue;
    }
    if (inventory.version !== 1) throw new CatalogMetadataError();
    const columns = await rows('column', [oid, table.tenantColumn]);
    if (columns.length === 0) { add('finding', index); continue; }
    const column = single(columns);
    if (table.requireNotNull && !boolean(column, 'not_null')) add('finding', index);
    const expectedType = integer(session, table.tenantColumnType === 'text' ? 'text_oid' : 'uuid_oid');
    if (expectedType !== (table.tenantColumnType === 'text' ? 25 : 2950)
      || text(column, 'type_namespace') !== 'pg_catalog' || text(column, 'type_kind') !== 'b'
      || integer(column, 'type_oid') !== expectedType) { add('unsupported', index); continue; }
    if (table.tenantColumnType === 'text' && (column.deterministic !== true
      || column.collation_namespace !== 'pg_catalog' || column.collation_name !== 'default')) {
      add('unsupported', index); continue;
    }
    const { decision: result } = await operation(catalogPolicies(client, oid, guard, {
      profile: table.policyProfile, serverVersionNum: version,
      relationOid: oid, runtimeRoleOid: roleOid, tenantColumn: table.tenantColumn,
      tenantColumnNumber: integer(column, 'number'),
      tenantColumnType: table.tenantColumnType, settingKey: inventory.settingKey,
      collationOid: integer(column, 'collation_oid'), catalogIdentity: contextIdentity ?? catalogIdentity,
      columnTypeOid: integer(column, 'type_oid'), columnTypeNamespace: text(column, 'type_namespace'),
      columnTypeKind: text(column, 'type_kind'), collationNamespace: nullableText(column, 'collation_namespace'),
      collationName: nullableText(column, 'collation_name'),
      collationDeterministic: column.deterministic === null ? null : boolean(column, 'deterministic'),
    }));
    if (result.status !== 'recognized') add(result.status, index);
    if (result.reason === 'POLICY_OBSERVATION_MISSING') limitations.add('POLICY_RECOGNITION_PENDING');
  }
  checks.push('catalog-tables', 'catalog-grants', 'catalog-policies');
  if (unsupported || inconclusive) limitations.add('INCOMPLETE_EXECUTION');
  return done();
}
