import type { AnyRelations } from 'drizzle-orm';
import type { Sql } from 'postgres';
import type { ContextDimensions, ContextProfiles, TenantAuthorizer } from '../contracts.js';
import { captureContextAuthorizer, captureMethod, captureRecord, defineRlsContext, isSettingKey } from '../context/config.js';
import { TenancyError } from '../errors.js';
import type { TenancyErrorCode } from '../errors.js';
import type { PostgresJsContextDatabaseOptions, PostgresJsTenantDatabaseOptions, PostgresJsTransactionOptions } from './contracts.js';
import { assertUnclaimed } from './ownership.js';
import type { OwnershipPorts } from './ownership.js';

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function resource<S extends Sql>(value: unknown, code: TenancyErrorCode): Readonly<{ sql: S; ports: OwnershipPorts }> {
  if (typeof value !== 'function') throw new TenancyError(code);
  // Sql is an opaque callable resource, not a capability inferred from plain fields.
  const sql = value as S;
  assertUnclaimed(sql);
  const close = captureMethod<[], Promise<void>>(sql, 'close', code);
  captureMethod(sql, 'begin', code);
  captureMethod(sql, 'unsafe', code);
  return Object.freeze({ sql, ports: Object.freeze({ close, stats: () => sql.stats }) });
}

export function captureTenantOptions<R extends AnyRelations, S extends Sql>(options: PostgresJsTenantDatabaseOptions<R, S>) {
  const code = 'TENANT_CONFIG_INVALID';
  const keys = ['sql', 'ownership', 'relations', 'authorizer', 'tenantIdType', 'settingKey'];
  const fields = captureRecord(options, code, keys, keys);
  const { ownership, relations, tenantIdType, settingKey } = fields;
  if (ownership !== 'exclusive-consumer-owned-close-on-fault' || !record(relations)
    || !isSettingKey(settingKey, false) || (tenantIdType !== 'text' && tenantIdType !== 'uuid')) {
    throw new TenancyError(code);
  }
  const authorize = captureMethod<Parameters<TenantAuthorizer['authorize']>, ReturnType<TenantAuthorizer['authorize']>>(
    fields.authorizer, 'authorize', code,
  );
  const captured = resource<S>(fields.sql, code);
  return Object.freeze({ ...captured, relations: relations as R, authorizer: Object.freeze({ authorize }), tenantIdType, settingKey });
}

export function captureContextOptions<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>, S extends Sql>(
  options: PostgresJsContextDatabaseOptions<R, D, P, S>,
) {
  const code = 'CONTEXT_CONFIG_INVALID';
  const keys = ['sql', 'ownership', 'relations', 'context', 'authorizer'];
  const fields = captureRecord(options, code, keys, keys);
  if (fields.ownership !== 'exclusive-consumer-owned-close-on-fault' || !record(fields.relations)) throw new TenancyError(code);
  const context = defineRlsContext(fields.context as PostgresJsContextDatabaseOptions<R, D, P, S>['context']);
  const authorizer = captureContextAuthorizer(fields.authorizer as PostgresJsContextDatabaseOptions<R, D, P, S>['authorizer']);
  return Object.freeze({ ...resource<S>(fields.sql, code), relations: fields.relations as R, context, authorizer });
}

export function captureTransactionOptions(options: PostgresJsTransactionOptions | undefined, code: TenancyErrorCode): PostgresJsTransactionOptions | undefined {
  if (options === undefined) return undefined;
  const { isolationLevel, accessMode, deferrable } = captureRecord(options, code, ['isolationLevel', 'accessMode', 'deferrable']);
  if ((isolationLevel !== undefined && isolationLevel !== 'read uncommitted' && isolationLevel !== 'read committed'
    && isolationLevel !== 'repeatable read' && isolationLevel !== 'serializable')
    || (accessMode !== undefined && accessMode !== 'read only' && accessMode !== 'read write')
    || (deferrable !== undefined && typeof deferrable !== 'boolean')) throw new TenancyError(code);
  return Object.freeze({ ...(isolationLevel === undefined ? {} : { isolationLevel }),
    ...(accessMode === undefined ? {} : { accessMode }), ...(deferrable === undefined ? {} : { deferrable }) });
}
