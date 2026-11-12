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

/**
 * A `TenantTransaction` plus `withContext`: opens a child savepoint under a
 * DIFFERENT profile on the SAME connection, re-authorized and non-escalation
 * checked against the dimensions this exact transaction already resolved
 * (see ADR for the exact rule). `transaction()`'s own child stays on the
 * SAME profile/metadata — only `withContext` switches it.
 */
export interface ContextTransaction<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>, M extends object> {
  readonly db: TenantQueryDatabase<R>;
  transaction<TResult>(
    work: (tx: ContextTransaction<R, D, P, M>, tenant: M) => Promise<TResult>,
  ): Promise<TResult>;
  withContext<K2 extends keyof P & string, TResult>(
    request: ContextAccessRequest<K2>,
    work: (tx: ContextTransaction<R, D, P, ContextMetadata<D, P, K2>>, metadata: ContextMetadata<D, P, K2>) => Promise<TResult>,
  ): Promise<TResult>;
  /**
   * Runs `text` on this transaction's OWN connection, in its OWN frame — no
   * savepoint, no fallback to the pool. `text` is trusted, application-owned
   * SQL: bind untrusted values only through `params` ($1/$2), never
   * interpolated. Rejects transaction/session control commands (BEGIN/COMMIT/
   * ROLLBACK/SAVEPOINT/RELEASE/SET/RESET/DISCARD/START/PREPARE and synonyms)
   * and multiple statements before sending anything — see
   * docs/security.md "query() trust boundary" for what this check does and
   * does not cover (it is not a SQL sandbox; RLS and the non-superuser role
   * are the actual data boundary).
   */
  query<TRow>(text: string, params?: readonly unknown[]): Promise<{ readonly rows: readonly TRow[]; readonly rowCount: number | null }>;
  rollback(): never;
}

export interface ContextDatabaseOptions<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>> {
  readonly pool: Pool;
  readonly relations: R;
  readonly context: RlsContextDefinition<D, P>;
  readonly authorizer: ContextAuthorizer<D, P>;
}

export interface ContextDatabase<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>> {
  transaction<K extends keyof P & string, TResult>(
    access: ContextAccessRequest<K>,
    work: (tx: ContextTransaction<R, D, P, ContextMetadata<D, P, K>>, context: ContextMetadata<D, P, K>) => Promise<TResult>,
    options?: TenantTransactionOptions,
  ): Promise<TResult>;
  /**
   * Runs `text` on the connection/transaction of the frame active in THIS
   * async context, for THIS `ContextDatabase` instance — never a sibling
   * branch, never another instance, never the pool. Throws `CONTEXT_NOT_ACTIVE`
   * when no such frame exists. See `ContextTransaction.query`
   * for the SQL trust boundary and command restrictions.
   */
  query<TRow>(text: string, params?: readonly unknown[]): Promise<{ readonly rows: readonly TRow[]; readonly rowCount: number | null }>;
}
