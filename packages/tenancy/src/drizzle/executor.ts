import { AsyncLocalStorage } from 'node:async_hooks';
import type { AnyRelations } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import type { Pool, PoolClient } from 'pg';
import type {
  ContextAccessRequest, ContextDimensions, ContextMetadata, ContextProfiles,
  TenantAccessRequest, TenantAuthorizer, TenantMetadata,
} from '../contracts.js';
import { captureContextAuthorizer, captureMethod, captureRecord, defineRlsContext, isSettingKey } from '../context/config.js';
import { buildScopeMap, createChildContextResolver } from '../context/child-context.js';
import { ContextScope } from '../context/context-scope.js';
import { TenantScope } from '../context/tenant-scope.js';
import { contextColumn } from '../context/values.js';
import type { ContextSetting } from '../context/values.js';
import { TenancyError } from '../errors.js';
import type { TenancyErrorCode } from '../errors.js';
import type {
  ContextDatabase, ContextDatabaseOptions, ContextTransaction,
  TenantDatabase, TenantDatabaseOptions, TenantQueryDatabase, TenantTransaction, TenantTransactionOptions,
} from './contracts.js';
import { withTenantLease } from './lease.js';
import type { LeaseControl, ObservedLeaseErrors } from './lease.js';
import { createManagedTransaction, currentContext } from './transaction.js';
import type { ManagedTransactionRunner, TransactionCommand } from './transaction.js';

interface ActiveClientLease {
  readonly client: PoolClient;
  readonly observedErrors: () => ObservedLeaseErrors;
  readonly release: (discard: boolean) => Promise<void>;
}

type ClientPhase = 'active' | 'releasing-normal' | 'closing-discard' | 'handed-off' | 'ended';

/** Own listener state only: no work/tenant/principal/config closures in this guard. */
class ActiveClientObserver implements ActiveClientLease {
  #phase: ClientPhase = 'active';
  #seen = false;
  #reasons: unknown[] = [];
  #cleanupReasons: unknown[] = [];
  #ended = false;
  #handedOff = false;
  #releaseAttempted = false;
  #errorAttached = false;
  #endAttached = false;
  #onDetached: (() => void) | undefined;
  readonly #end = Promise.withResolvers<void>();

  constructor(readonly client: PoolClient, onDetached: () => void) {
    this.#onDetached = onDetached;
  }

  readonly #onError = (reason: unknown): void => {
    this.observeError(reason);
  };

  readonly #onEnd = (): void => {
    if (this.#ended) return;
    if (!this.#handedOff && (this.#phase === 'active' || this.#phase === 'releasing-normal') && !this.#seen) {
      this.observeError(new Error('Tenant client ended while its lease was active.'));
    }
    this.#ended = true;
    this.#phase = 'ended';
    this.#detach();
    this.#end.resolve();
  };

  observeError(reason: unknown): void {
    if (this.#handedOff) return;
    this.#reasons.push(reason);
    this.#seen = true;
  }

  recordCleanup(reason: unknown): void {
    this.#cleanupReasons.push(reason);
  }

  attach(): void {
    this.#errorAttached = true;
    this.client.on('error', this.#onError);
    this.#endAttached = true;
    this.client.on('end', this.#onEnd);
  }

  observedErrors(): ObservedLeaseErrors {
    return Object.freeze({
      seen: this.#seen,
      reasons: Object.freeze([...this.#reasons]),
      cleanupReasons: Object.freeze([...this.#cleanupReasons]),
    });
  }

  #dropMap(): void {
    const detached = this.#onDetached;
    this.#onDetached = undefined;
    try { detached?.(); } catch (reason) { this.recordCleanup(reason); }
  }

  #detach(): void {
    if (this.#errorAttached) {
      try { this.client.off('error', this.#onError); this.#errorAttached = false; }
      catch (reason) { this.recordCleanup(reason); }
    }
    if (this.#endAttached) {
      try { this.client.off('end', this.#onEnd); this.#endAttached = false; }
      catch (reason) { this.recordCleanup(reason); }
    }
    this.#dropMap();
  }

  handoff(): void {
    if (this.#phase !== 'releasing-normal' || this.#handedOff) return;
    // Monotonic ownership flag survives even a reentrant end/removeListener hook.
    this.#handedOff = true;
    this.#phase = 'handed-off';
    this.#detach();
  }

  async release(discard: boolean): Promise<void> {
    if (this.#releaseAttempted) throw new Error('Tenant client release was already attempted.');
    this.#releaseAttempted = true;
    const destroy = discard || this.#seen || this.#ended;
    if (!this.#ended) this.#phase = destroy ? 'closing-discard' : 'releasing-normal';
    let failure: { readonly reason: unknown } | undefined;
    try {
      if (destroy) this.client.release(true);
      else this.client.release();
    } catch (reason) {
      failure = { reason };
    }
    if (this.#handedOff || this.#ended) {
      if (failure !== undefined) throw failure.reason;
      return;
    }
    if (failure !== undefined || !destroy) {
      // A normal return without our public release handoff is not safe success.
      failure ??= { reason: new Error('Tenant client release handoff was not observed.') };
      this.#phase = 'closing-discard';
      try {
        await this.client.end();
      } catch (reason) {
        this.recordCleanup(reason);
        // Unknown end: keep only the client guard until end self-cleans. Drop the
        // factory/map callback, not the last regular error handler of a live client.
        this.#dropMap();
        throw failure.reason;
      }
      await this.#end.promise;
      throw failure.reason;
    }
    // release(true) may return before the public end event. Never detach early.
    await this.#end.promise;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function captureTransactionOptions(
  options: TenantTransactionOptions | undefined, code: TenancyErrorCode,
): TenantTransactionOptions | undefined {
  if (options === undefined) return undefined;
  const { isolationLevel, accessMode, deferrable } = captureRecord(options, code, ['isolationLevel', 'accessMode', 'deferrable']);
  if ((isolationLevel !== undefined && isolationLevel !== 'read uncommitted'
    && isolationLevel !== 'read committed' && isolationLevel !== 'repeatable read'
    && isolationLevel !== 'serializable')
    || (accessMode !== undefined && accessMode !== 'read only' && accessMode !== 'read write')
    || (deferrable !== undefined && typeof deferrable !== 'boolean')) {
    throw new TenancyError(code);
  }
  return Object.freeze({
    ...(isolationLevel === undefined ? {} : { isolationLevel }),
    ...(accessMode === undefined ? {} : { accessMode }),
    ...(deferrable === undefined ? {} : { deferrable }),
  });
}

function beginLiteral(options: TenantTransactionOptions | undefined): string {
  const fragments: string[] = [];
  switch (options?.isolationLevel) {
    case 'read uncommitted': fragments.push('ISOLATION LEVEL READ UNCOMMITTED'); break;
    case 'read committed': fragments.push('ISOLATION LEVEL READ COMMITTED'); break;
    case 'repeatable read': fragments.push('ISOLATION LEVEL REPEATABLE READ'); break;
    case 'serializable': fragments.push('ISOLATION LEVEL SERIALIZABLE'); break;
  }
  switch (options?.accessMode) {
    case 'read only': fragments.push('READ ONLY'); break;
    case 'read write': fragments.push('READ WRITE'); break;
  }
  if (options?.deferrable === true) fragments.push('DEFERRABLE');
  if (options?.deferrable === false) fragments.push('NOT DEFERRABLE');
  return fragments.length === 0 ? 'BEGIN' : `BEGIN ${fragments.join(', ')}`;
}

function requireAck(result: unknown, expected: string): void {
  if (!isRecord(result) || result.command !== expected) {
    throw new TenancyError('TENANT_TRANSACTION_COMMAND_UNCONFIRMED');
  }
}

/** One row with exactly the generated columns, in order; anything else is unconfirmed. */
function readContextValues(result: unknown, expected: number): readonly (string | null)[] {
  requireAck(result, 'SELECT');
  if (!isRecord(result)) throw new TenancyError('TENANT_TRANSACTION_COMMAND_UNCONFIRMED');
  const rows: unknown = result.rows;
  const fields: unknown = result.fields;
  if (!Array.isArray(rows) || rows.length !== 1 || result.rowCount !== 1
    || !Array.isArray(fields) || fields.length !== expected) {
    throw new TenancyError('TENANT_TRANSACTION_COMMAND_UNCONFIRMED');
  }
  const row: unknown = rows[0];
  if (!isRecord(row)) throw new TenancyError('TENANT_TRANSACTION_COMMAND_UNCONFIRMED');
  const names = Reflect.ownKeys(row);
  if (names.length !== expected) throw new TenancyError('TENANT_TRANSACTION_COMMAND_UNCONFIRMED');
  const values: (string | null)[] = [];
  for (let index = 0; index < expected; index++) {
    const name = contextColumn(index);
    const field: unknown = fields[index];
    if (!isRecord(field) || field.name !== name || names[index] !== name) {
      throw new TenancyError('TENANT_TRANSACTION_COMMAND_UNCONFIRMED');
    }
    const value = row[name];
    if (value !== null && typeof value !== 'string') {
      throw new TenancyError('TENANT_TRANSACTION_COMMAND_UNCONFIRMED');
    }
    values.push(value);
  }
  return values;
}

/** Refuses residue in ANY configured key, including keys outside the active profile. */
async function assertNoSessionContext(
  client: PoolClient, settingKeys: readonly string[], assertHealthy: () => void,
): Promise<void> {
  if (settingKeys.length === 0) return;
  assertHealthy();
  const columns = settingKeys.map((_, index) =>
    `NULLIF(pg_catalog.current_setting($${index + 1}, true), '') AS ${contextColumn(index)}`);
  const values = readContextValues(await client.query(`SELECT ${columns.join(', ')}`, [...settingKeys]), settingKeys.length);
  if (values.some(value => value !== null && value.length > 0)) throw new TenancyError('TENANT_SESSION_CONTEXT_PRESENT');
}

/** One verified set_config statement; reused for root settings AND child-context apply/restore. */
async function applyContextSettings(
  client: PoolClient, settings: readonly ContextSetting[], assertHealthy: () => void,
): Promise<void> {
  if (settings.length === 0) return;
  assertHealthy();
  const columns = settings.map((_, index) =>
    `pg_catalog.set_config($${index * 2 + 1}, $${index * 2 + 2}, true) AS ${contextColumn(index)}`);
  const values = readContextValues(await client.query(
    `SELECT ${columns.join(', ')}`, settings.flatMap(setting => [setting.settingKey, setting.value]),
  ), settings.length);
  if (settings.some((setting, index) => values[index] !== setting.value)) {
    throw new TenancyError('TENANT_TRANSACTION_COMMAND_UNCONFIRMED');
  }
}

/** Closed command adapter. All lifecycle queries use the very same PoolClient. */
function createCommandPort(
  client: PoolClient,
  settingKeys: readonly string[],
  settings: readonly ContextSetting[],
  options: TenantTransactionOptions | undefined,
  assertHealthy: () => void,
): (command: TransactionCommand) => Promise<void> {
  const begin = beginLiteral(options);
  let commitState: 'not-attempted' | 'attempted' | 'confirmed' | 'not-committed' | 'unknown' = 'not-attempted';
  return async command => {
    switch (command.kind) {
      case 'begin':
        requireAck(await client.query(begin), 'BEGIN');
        return;
      case 'preflight': return assertNoSessionContext(client, settingKeys, assertHealthy);
      case 'set-tenant': return applyContextSettings(client, settings, assertHealthy);
      case 'commit': {
        if (commitState !== 'not-attempted') throw new TenancyError('TENANT_TRANSACTION_COMMAND_UNCONFIRMED');
        commitState = 'attempted';
        try {
          const result: unknown = await client.query('COMMIT');
          const tag = isRecord(result) ? result.command : undefined;
          if (tag !== 'COMMIT') {
            commitState = tag === 'ROLLBACK' ? 'not-committed' : 'unknown';
            throw new TenancyError('TENANT_TRANSACTION_COMMAND_UNCONFIRMED');
          }
          commitState = 'confirmed';
        } catch (reason) {
          if (commitState === 'attempted') commitState = 'unknown';
          throw reason;
        }
        return;
      }
      case 'rollback':
        requireAck(await client.query('ROLLBACK'), 'ROLLBACK');
        return;
      case 'savepoint':
      case 'rollback-to':
      case 'release-savepoint': {
        if (!Number.isSafeInteger(command.sequence) || command.sequence < 1) {
          throw new TenancyError('TENANT_TRANSACTION_LIMIT');
        }
        const name = `tenant_sp_${command.sequence}`;
        switch (command.kind) {
          case 'savepoint': requireAck(await client.query(`SAVEPOINT ${name}`), 'SAVEPOINT'); return;
          case 'rollback-to': requireAck(await client.query(`ROLLBACK TO SAVEPOINT ${name}`), 'ROLLBACK'); return;
          case 'release-savepoint': requireAck(await client.query(`RELEASE SAVEPOINT ${name}`), 'RELEASE'); return;
        }
      }
    }
  };
}

/** Internal capture reused by Nest; consumer resources stay opaque and unfrozen. */
export function captureTenantDatabaseOptions<TRelations extends AnyRelations>(
  options: TenantDatabaseOptions<TRelations>,
): TenantDatabaseOptions<TRelations> {
  try {
    const fields = ['pool', 'relations', 'authorizer', 'tenantIdType', 'settingKey'];
    const { pool, relations, authorizer, tenantIdType, settingKey } = captureRecord(options, 'TENANT_CONFIG_INVALID', fields, fields);
    if (!isRecord(pool) || !isRecord(relations) || !isSettingKey(settingKey, false)
      || (tenantIdType !== 'text' && tenantIdType !== 'uuid')) {
      throw new TenancyError('TENANT_CONFIG_INVALID');
    }
    captureMethod(pool, 'connect', 'TENANT_CONFIG_INVALID');
    const authorize = captureMethod<Parameters<TenantAuthorizer['authorize']>, ReturnType<TenantAuthorizer['authorize']>>(
      authorizer, 'authorize', 'TENANT_CONFIG_INVALID',
    );
    return Object.freeze({ pool: pool as unknown as Pool, relations: relations as TRelations,
      authorizer: Object.freeze({ authorize }), tenantIdType, settingKey });
  } catch {
    throw new TenancyError('TENANT_CONFIG_INVALID');
  }
}

export function captureContextDatabaseOptions<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>>(
  options: ContextDatabaseOptions<R, D, P>,
): ContextDatabaseOptions<R, D, P> {
  try {
    const fields = ['pool', 'relations', 'context', 'authorizer'];
    const captured = captureRecord(options, 'CONTEXT_CONFIG_INVALID', fields, fields);
    if (!isRecord(captured.pool) || !isRecord(captured.relations)) throw new TenancyError('CONTEXT_CONFIG_INVALID');
    captureMethod(captured.pool, 'connect', 'CONTEXT_CONFIG_INVALID');
    // Only opaque references are asserted; structural config and methods are validated.
    const context = defineRlsContext(captured.context as ContextDatabaseOptions<R, D, P>['context']);
    const authorizer = captureContextAuthorizer(captured.authorizer as ContextDatabaseOptions<R, D, P>['authorizer']);
    return Object.freeze({ pool: captured.pool as unknown as Pool, relations: captured.relations as R, context, authorizer });
  } catch {
    throw new TenancyError('CONTEXT_CONFIG_INVALID');
  }
}

/** Opaque per-transaction child-context support, wired only by createContextDatabase. */
interface ChildContextHook<TMetadata extends object> {
  readonly rootScope: (settings: readonly ContextSetting[]) => ReadonlyMap<string, string>;
  readonly resolve: (request: unknown, parent: { readonly metadata: TMetadata; readonly scope: ReadonlyMap<string, string> }) => Promise<{
    readonly metadata: TMetadata;
    readonly scope: ReadonlyMap<string, string>;
    readonly apply: readonly ContextSetting[];
    readonly restore: readonly ContextSetting[];
  }>;
}

/** One lease/observer/manager engine for both public factories. */
function createEngine<TRelations extends AnyRelations>(pool: Pool, relations: TRelations, settingKeys: readonly string[]) {
  const config = Object.freeze({ pool, relations });
  const activeClients = new Map<PoolClient, ActiveClientObserver>();
  let dispatcherAttached = false;
  const dispatchRelease = (_reason: unknown, client: PoolClient): void => {
    const observer = activeClients.get(client);
    if (observer === undefined) return;
    try { observer.handoff(); } catch (reason) { observer.recordCleanup(reason); }
  };

  function acquireObservedClient(): Promise<ActiveClientLease> {
    return new Promise((resolve, reject) => {
      config.pool.connect((error, client) => {
        if (error !== undefined && error !== null) { reject(error); return; }
        if (client === undefined) { reject(new Error('Tenant pool acquisition returned no client.')); return; }
        const observer = new ActiveClientObserver(client, () => {
          if (activeClients.get(client) === observer) activeClients.delete(client);
          if (activeClients.size === 0 && dispatcherAttached) {
            dispatcherAttached = false;
            pool.off('release', dispatchRelease);
          }
        });
        activeClients.set(client, observer);
        try {
          observer.attach(); // Regular error listener, inside callback before resolve.
          if (!dispatcherAttached) {
            dispatcherAttached = true;
            pool.prependListener('release', dispatchRelease);
          }
        } catch (reason) {
          // Return an unhealthy owned resource; the helper skips SQL and awaits
          // its one discard/cleanup. Never throw out of the Pool callback.
          observer.observeError(reason);
        }
        resolve(observer);
      });
    });
  }
  return async function execute<TMetadata extends object, TResult>(
    metadata: TMetadata,
    settings: readonly ContextSetting[],
    work: (tx: TenantTransaction<TRelations, TMetadata>, metadata: TMetadata) => Promise<TResult>,
    transactionOptions: TenantTransactionOptions | undefined,
    childContext?: ChildContextHook<TMetadata>,
  ): Promise<TResult> {
    // Per authorized call, never shared across overlapping leases/tenants.
    let runner: ManagedTransactionRunner<TenantQueryDatabase<TRelations>, TMetadata> | undefined;
    const emptyObservation = Object.freeze({
      tainted: false,
      callbackReasons: Object.freeze([]),
      sqlReasons: Object.freeze([]),
    });
    const control: LeaseControl<ActiveClientLease, TenantTransaction<TRelations, TMetadata>> = {
      acquire: acquireObservedClient,
      transaction: (lease, run, assertHealthy) => {
        assertHealthy();
        const db: TenantQueryDatabase<TRelations> = drizzle({ client: lease.client, relations: config.relations });
        runner = createManagedTransaction({
          db,
          metadata,
          command: createCommandPort(lease.client, settingKeys, settings, transactionOptions, assertHealthy),
          assertHealthy,
          ...(childContext === undefined ? {} : {
            rootScope: childContext.rootScope(settings),
            enterContext: async (request: unknown, parent: { readonly metadata: TMetadata; readonly scope: unknown }) => {
              const resolved = await childContext.resolve(request, { metadata: parent.metadata, scope: parent.scope as ReadonlyMap<string, string> });
              return {
                metadata: resolved.metadata,
                scope: resolved.scope,
                apply: () => applyContextSettings(lease.client, resolved.apply, assertHealthy),
                restore: () => applyContextSettings(lease.client, resolved.restore, assertHealthy),
              };
            },
            // ContextDatabase only (Story050); TenantDatabase (childContext === undefined) never gets query().
            rawQuery: async <TRow>(text: string, params: readonly unknown[]): Promise<{ readonly rows: readonly TRow[]; readonly rowCount: number | null }> => {
              const result = await lease.client.query(text, params as unknown[]);
              // rowCount comes straight from pg's own result, never rows.length: the
              // driver reports null when a command doesn't report an affected-row count.
              return { rows: result.rows as TRow[], rowCount: result.rowCount };
            },
          }),
        });
        return runner.run(run);
      },
      release: (lease, discard) => lease.release(discard),
      observedErrors: lease => lease.observedErrors(),
      transactionErrors: () => runner?.observe() ?? emptyObservation,
    };
    // Setup SQL is owned by the manager; this retained seam is deliberately inert.
    return withTenantLease(control, async () => {}, tx => work(tx, metadata));
  };
}

/** Synchronous configuration only. The caller owns the dedicated Pool and end(). */
export function createTenantDatabase<TRelations extends AnyRelations>(
  options: TenantDatabaseOptions<TRelations>,
): TenantDatabase<TRelations> {
  const config = captureTenantDatabaseOptions(options);
  const scope = new TenantScope({ authorizer: config.authorizer, tenantIdType: config.tenantIdType });
  // Explicit private legacy dimension/profile adapter; no contextual budgets apply.
  const legacy = Object.freeze({
    dimensions: Object.freeze({ tenant: Object.freeze({ settingKey: config.settingKey, type: config.tenantIdType }) }),
    profiles: Object.freeze({ legacy: Object.freeze({ allowed: Object.freeze(['tenant']), required: Object.freeze(['tenant']), empty: Object.freeze({}) }) }),
  });
  const execute = createEngine(config.pool, config.relations, Object.freeze([legacy.dimensions.tenant.settingKey]));
  return Object.freeze({
    async transaction<TResult>(
      access: TenantAccessRequest,
      work: (tx: TenantTransaction<TRelations>, tenant: Readonly<TenantMetadata>) => Promise<TResult>,
      options?: TenantTransactionOptions,
    ): Promise<TResult> {
      if (typeof work !== 'function') throw new TenancyError('TENANT_CONFIG_INVALID');
      const transactionOptions = captureTransactionOptions(options, 'TENANT_CONFIG_INVALID');
      return scope.execute(access, metadata => execute(metadata, Object.freeze([
        Object.freeze({ settingKey: legacy.dimensions.tenant.settingKey, value: metadata.tenantId }),
      ]), work, transactionOptions));
    },
  });
}

interface ActiveContextHandle {
  readonly tx: {
    readonly withContext?: (request: unknown, work: (tx: unknown, metadata: unknown) => Promise<unknown>) => Promise<unknown>;
    readonly query?: (text: string, params?: readonly unknown[]) => Promise<{ readonly rows: readonly unknown[]; readonly rowCount: number | null }>;
  };
  readonly metadata: unknown;
}

export function createContextDatabase<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>>(
  options: ContextDatabaseOptions<R, D, P>,
): ContextDatabase<R, D, P> {
  const config = captureContextDatabaseOptions(options);
  const scope = new ContextScope<D, P>(config.context, config.authorizer);
  const keys = Object.freeze(Object.keys(config.context.dimensions).sort().map(name => config.context.dimensions[name]!.settingKey));
  const execute = createEngine(config.pool, config.relations, keys);
  const resolveChild = createChildContextResolver(config.context, config.authorizer);
  const childContext = Object.freeze({
    rootScope: (settings: readonly ContextSetting[]) => buildScopeMap(keys, settings),
    resolve: resolveChild,
  });
  // Per-instance ALS: nesting THIS exact database's own transaction() inside an
  // already-open one joins it via withContext (re-authorized, non-escalation
  // checked) instead of throwing reentry. A different database instance (even
  // over the same pool) has its own storage and never joins this one.
  const active = new AsyncLocalStorage<ActiveContextHandle>();
  function withActive<TResult>(tx: unknown, metadata: unknown, work: (tx: unknown, metadata: unknown) => Promise<TResult>): Promise<TResult> {
    return active.run({ tx: tx as ActiveContextHandle['tx'], metadata }, () => work(tx, metadata));
  }
  return Object.freeze({
    async transaction<K extends keyof P & string, TResult>(
      access: ContextAccessRequest<K>,
      work: (tx: ContextTransaction<R, D, P, ContextMetadata<D, P, K>>, metadata: ContextMetadata<D, P, K>) => Promise<TResult>,
      options?: TenantTransactionOptions,
    ): Promise<TResult> {
      if (typeof work !== 'function') throw new TenancyError('CONTEXT_CONFIG_INVALID');
      const transactionOptions = captureTransactionOptions(options, 'CONTEXT_CONFIG_INVALID');
      const inherited = active.getStore();
      if (inherited !== undefined) {
        // Join the frame running in THIS async context (deepest), never an
        // ancestor whose direct child is the caller itself (self-deadlock).
        const target = currentContext(inherited.tx);
        if (target.withContext === undefined) throw new TenancyError('TENANT_TRANSACTION_REENTRY');
        return target.withContext(access, (childTx, childMetadata) => withActive(childTx, childMetadata,
          (tx, metadata) => work(tx as ContextTransaction<R, D, P, ContextMetadata<D, P, K>>, metadata as ContextMetadata<D, P, K>))) as Promise<TResult>;
      }
      return scope.execute(access, (metadata, settings) => execute(metadata, settings,
        (tx, metadata2) => withActive(tx, metadata2, (tx2, metadata3) =>
          work(tx2 as unknown as ContextTransaction<R, D, P, ContextMetadata<D, P, K>>, metadata3 as ContextMetadata<D, P, K>)) as Promise<TResult>,
        transactionOptions, childContext));
    },
    async query<TRow>(text: string, params?: readonly unknown[]): Promise<{ readonly rows: readonly TRow[]; readonly rowCount: number | null }> {
      // Structurally scoped to THIS instance's own ALS; a sibling/other-instance
      // frame can never be read here (see Story050 "Restrição de comandos").
      const inherited = active.getStore();
      if (inherited === undefined) throw new TenancyError('CONTEXT_NOT_ACTIVE');
      const target = currentContext(inherited.tx);
      if (target.query === undefined) throw new TenancyError('CONTEXT_NOT_ACTIVE');
      return target.query(text, params) as Promise<{ readonly rows: readonly TRow[]; readonly rowCount: number | null }>;
    },
  });
}
