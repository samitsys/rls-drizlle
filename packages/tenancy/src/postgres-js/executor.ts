import { sql } from 'drizzle-orm';
import type { AnyRelations } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import type { Sql } from 'postgres';
import type { ContextAccessRequest, ContextDimensions, ContextMetadata, ContextProfiles, TenantAccessRequest, TenantMetadata } from '../contracts.js';
import { ContextScope } from '../context/context-scope.js';
import { TenantScope } from '../context/tenant-scope.js';
import { contextColumn } from '../context/values.js';
import type { ContextSetting } from '../context/values.js';
import { TenancyError } from '../errors.js';
import type { TenancyErrorCode } from '../errors.js';
import { captureContextOptions, captureTenantOptions, captureTransactionOptions } from './capture.js';
import type { PostgresJsContextDatabase, PostgresJsContextDatabaseOptions, PostgresJsTenantDatabase, PostgresJsTenantDatabaseOptions, PostgresJsTransaction, PostgresJsTransactionOptions } from './contracts.js';
import { claimSql } from './ownership.js';
import type { OwnershipPorts } from './ownership.js';
import { executeTransaction } from './transaction.js';
import type { NativeTransaction } from './transaction.js';

/**
 * RowList is an array with command/count, not node-postgres' rows/fields shape.
 * Accepts one row with exactly the generated columns, in order.
 */
export function readContextAck(result: unknown, expected: number): readonly (string | null)[] {
  const fail = (): never => { throw new TenancyError('TENANT_TRANSACTION_COMMAND_UNCONFIRMED'); };
  const own = (value: object, key: string): unknown => {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (descriptor === undefined || !Object.hasOwn(descriptor, 'value')) return fail();
    const item: unknown = descriptor.value; return item;
  };
  if (!Array.isArray(result) || own(result, 'length') !== 1) return fail();
  // postgres4 Result exposes these documented fields through prototype getters.
  // Read each real public accessor once; do not mistake it for a plain record.
  const command: unknown = Reflect.get(result, 'command'), count: unknown = Reflect.get(result, 'count');
  const columns: unknown = Reflect.get(result, 'columns');
  if (command !== 'SELECT' || count !== 1) return fail();
  if (!Array.isArray(columns) || own(columns, 'length') !== expected) return fail();
  const row = own(result, '0');
  if (typeof row !== 'object' || row === null || Array.isArray(row)) return fail();
  const names = Reflect.ownKeys(row);
  if (names.length !== expected) return fail();
  const values: (string | null)[] = [];
  for (let index = 0; index < expected; index++) {
    const name = contextColumn(index), column = own(columns, String(index));
    if (typeof column !== 'object' || column === null || own(column, 'name') !== name || names[index] !== name) return fail();
    const value = own(row, name);
    if (value !== null && typeof value !== 'string') return fail();
    values.push(value);
  }
  return values;
}

/** Preflight and write stay separate statements; only the generated column name is raw SQL. */
export async function configure<R extends AnyRelations>(native: NativeTransaction<R>, keys: readonly string[], settings: readonly ContextSetting[]): Promise<void> {
  if (keys.length > 0) {
    const columns = keys.map((key, index) =>
      sql`NULLIF(pg_catalog.current_setting(${key}, true), '') AS ${sql.raw(contextColumn(index))}`);
    const values = readContextAck(await native.execute(sql`SELECT ${sql.join(columns, sql`, `)}`, 'raw'), keys.length);
    if (values.some(value => value !== null && value !== '')) throw new TenancyError('TENANT_SESSION_CONTEXT_PRESENT');
  }
  if (settings.length > 0) {
    const columns = settings.map((setting, index) =>
      sql`pg_catalog.set_config(${setting.settingKey}, ${setting.value}, true) AS ${sql.raw(contextColumn(index))}`);
    const values = readContextAck(await native.execute(sql`SELECT ${sql.join(columns, sql`, `)}`, 'raw'), settings.length);
    if (settings.some((setting, index) => values[index] !== setting.value)) {
      throw new TenancyError('TENANT_TRANSACTION_COMMAND_UNCONFIRMED');
    }
  }
}

function engine<R extends AnyRelations, S extends Sql>(client: S, relations: R, ports: OwnershipPorts, keys: readonly string[], code: TenancyErrorCode) {
  const owner = claimSql(client, ports, code);
  try {
    const db = drizzle({ client, relations, logger: false });
    owner.constructed();
    return Object.freeze({
      shutdown: owner.shutdown,
      execute<M extends object, T>(metadata: M, settings: readonly ContextSetting[],
        work: (tx: PostgresJsTransaction<R, M>, metadata: M) => Promise<T>, options: PostgresJsTransactionOptions | undefined): Promise<T> {
        const token = owner.admit();
        return executeTransaction(db, owner, token, metadata, native => configure(native, keys, settings), work, options);
      },
    });
  } catch { owner.constructionFailed(); throw new TenancyError(code); }
}

export function createPostgresJsTenantDatabase<R extends AnyRelations, S extends Sql>(
  options: PostgresJsTenantDatabaseOptions<R, S>,
): PostgresJsTenantDatabase<R> {
  const config = captureTenantOptions(options);
  const scope = new TenantScope({ authorizer: config.authorizer, tenantIdType: config.tenantIdType });
  const native = engine(config.sql, config.relations, config.ports, Object.freeze([config.settingKey]), 'TENANT_CONFIG_INVALID');
  const transaction = async <T>(access: TenantAccessRequest,
    work: (tx: PostgresJsTransaction<R>, metadata: Readonly<TenantMetadata>) => Promise<T>, options?: PostgresJsTransactionOptions): Promise<T> => {
    if (typeof work !== 'function') throw new TenancyError('TENANT_CONFIG_INVALID');
    const captured = captureTransactionOptions(options, 'TENANT_CONFIG_INVALID');
    return scope.execute(access, metadata => native.execute(metadata,
      Object.freeze([Object.freeze({ settingKey: config.settingKey, value: metadata.tenantId })]), work, captured));
  };
  return Object.freeze({ get transaction() { return transaction; }, get shutdown() { return native.shutdown; } });
}

export function createPostgresJsContextDatabase<R extends AnyRelations, const D extends ContextDimensions, const P extends ContextProfiles<D>, S extends Sql>(
  options: PostgresJsContextDatabaseOptions<R, D, P, S>,
): PostgresJsContextDatabase<R, D, P> {
  const config = captureContextOptions(options);
  const scope = new ContextScope(config.context, config.authorizer);
  const keys = Object.freeze(Object.keys(config.context.dimensions).sort().map(name => config.context.dimensions[name]!.settingKey));
  const native = engine(config.sql, config.relations, config.ports, keys, 'CONTEXT_CONFIG_INVALID');
  const transaction = async <K extends keyof P & string, T>(access: ContextAccessRequest<K>,
    work: (tx: PostgresJsTransaction<R, ContextMetadata<D, P, K>>, metadata: ContextMetadata<D, P, K>) => Promise<T>, options?: PostgresJsTransactionOptions): Promise<T> => {
    if (typeof work !== 'function') throw new TenancyError('CONTEXT_CONFIG_INVALID');
    const captured = captureTransactionOptions(options, 'CONTEXT_CONFIG_INVALID');
    return scope.execute(access, (metadata, settings) => native.execute(metadata, settings, work, captured));
  };
  return Object.freeze({ get transaction() { return transaction; }, get shutdown() { return native.shutdown; } });
}
