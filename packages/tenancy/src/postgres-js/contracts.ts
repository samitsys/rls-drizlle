import type { AnyRelations } from 'drizzle-orm';
import type { PgTransactionConfig } from 'drizzle-orm/pg-core';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import type { Sql } from 'postgres';
import type {
  ContextAccessRequest, ContextAuthorizer, ContextDimensions, ContextMetadata,
  ContextProfiles, RlsContextDefinition, TenantAccessRequest, TenantAuthorizer,
  TenantIdType, TenantMetadata,
} from '../contracts.js';

export type PostgresJsTransactionOptions = Readonly<Pick<PgTransactionConfig,
  'isolationLevel' | 'accessMode' | 'deferrable'>>;

export type PostgresJsQueryDatabase<R extends AnyRelations> = Pick<PostgresJsDatabase<R>,
  'query' | 'select' | 'selectDistinct' | 'selectDistinctOn' | 'insert' | 'update'
  | 'delete' | 'execute' | '$with' | 'with' | '$count' | 'refreshMaterializedView'>;

export interface PostgresJsTransaction<R extends AnyRelations, M extends object = Readonly<TenantMetadata>> {
  readonly db: PostgresJsQueryDatabase<R>;
  transaction<T>(work: (tx: PostgresJsTransaction<R, M>, metadata: M) => Promise<T>): Promise<T>;
  rollback(): never;
}

export interface PostgresJsTenantDatabase<R extends AnyRelations> {
  shutdown(): Promise<void>;
  transaction<T>(access: TenantAccessRequest,
    work: (tx: PostgresJsTransaction<R>, metadata: Readonly<TenantMetadata>) => Promise<T>,
    options?: PostgresJsTransactionOptions): Promise<T>;
}

export interface PostgresJsContextDatabase<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>> {
  shutdown(): Promise<void>;
  transaction<K extends keyof P & string, T>(access: ContextAccessRequest<K>,
    work: (tx: PostgresJsTransaction<R, ContextMetadata<D, P, K>>, metadata: ContextMetadata<D, P, K>) => Promise<T>,
    options?: PostgresJsTransactionOptions): Promise<T>;
}

export interface PostgresJsTenantDatabaseOptions<R extends AnyRelations, S extends Sql = Sql> {
  readonly sql: S;
  readonly ownership: 'exclusive-consumer-owned-close-on-fault';
  readonly relations: R;
  readonly authorizer: TenantAuthorizer;
  readonly tenantIdType: TenantIdType;
  readonly settingKey: string;
}

export interface PostgresJsContextDatabaseOptions<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>, S extends Sql = Sql> {
  readonly sql: S;
  readonly ownership: 'exclusive-consumer-owned-close-on-fault';
  readonly relations: R;
  readonly context: RlsContextDefinition<D, P>;
  readonly authorizer: ContextAuthorizer<D, P>;
}
