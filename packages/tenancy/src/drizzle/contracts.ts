import type { AnyRelations } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { PgTransactionConfig } from 'drizzle-orm/pg-core';
import type { Pool } from 'pg';
import type {
  ContextAccessRequest, ContextAuthorizer, ContextDimensions, ContextMetadata, ContextProfiles, RlsContextDefinition,
  TenantAccessRequest, TenantAuthorizer, TenantIdType, TenantMetadata,
} from '../contracts.js';

/** Deliberately excludes snapshot and per-call tenant/session overrides. */
export type TenantTransactionOptions = Readonly<Pick<PgTransactionConfig,
  'isolationLevel' | 'accessMode' | 'deferrable'>>;

/** Native query surface only; retained handles are not revoked or sandboxed. */
export type TenantQueryDatabase<TRelations extends AnyRelations> = Pick<
  NodePgDatabase<TRelations>,
  'query' | 'select' | 'selectDistinct' | 'selectDistinctOn'
  | 'insert' | 'update' | 'delete' | 'execute'
  | '$with' | 'with' | '$count' | 'refreshMaterializedView'
>;

export interface TenantTransaction<TRelations extends AnyRelations, TMetadata extends object = Readonly<TenantMetadata>> {
  readonly db: TenantQueryDatabase<TRelations>;
  transaction<TResult>(
    work: (tx: TenantTransaction<TRelations, TMetadata>, tenant: TMetadata) => Promise<TResult>,
  ): Promise<TResult>;
  rollback(): never;
}

export interface TenantDatabase<TRelations extends AnyRelations> {
  transaction<TResult>(
    access: TenantAccessRequest,
    work: (tx: TenantTransaction<TRelations>, tenant: Readonly<TenantMetadata>) => Promise<TResult>,
    options?: TenantTransactionOptions,
  ): Promise<TResult>;
}

/** The consumer owns the dedicated Pool; settingKey is required, without fallback. */
export interface TenantDatabaseOptions<TRelations extends AnyRelations> {
  readonly pool: Pool;
  readonly relations: TRelations;
  readonly authorizer: TenantAuthorizer;
  readonly tenantIdType: TenantIdType;
  readonly settingKey: string;
}

export type ContextQueryDatabase<R extends AnyRelations> = TenantQueryDatabase<R>;
export type ContextTransaction<R extends AnyRelations, M extends object> = TenantTransaction<R, M>;

export interface ContextDatabaseOptions<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>> {
  readonly pool: Pool;
  readonly relations: R;
  readonly context: RlsContextDefinition<D, P>;
  readonly authorizer: ContextAuthorizer<D, P>;
}

export interface ContextDatabase<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>> {
  transaction<K extends keyof P & string, TResult>(
    access: ContextAccessRequest<K>,
    work: (tx: ContextTransaction<R, ContextMetadata<D, P, K>>, context: ContextMetadata<D, P, K>) => Promise<TResult>,
    options?: TenantTransactionOptions,
  ): Promise<TResult>;
}
