import type { InjectionToken, ModuleMetadata } from '@nestjs/common';
import type { AnyRelations } from 'drizzle-orm';
import type { Sql } from 'postgres';
import type { ContextDimensions, ContextProfiles } from '../../contracts.js';
import type { PostgresJsContextDatabaseOptions, PostgresJsTenantDatabaseOptions } from '../contracts.js';

type DependencyTokens<TDependencies extends unknown[]> = {
  readonly [K in keyof TDependencies]: InjectionToken<TDependencies[K]>;
};

/** Annotate callback parameters and return type; symbols are not nominal tokens. */
export interface AsyncPostgresJsTenancyOptions<
  TRelations extends AnyRelations,
  TDependencies extends unknown[],
  S extends Sql = Sql,
> {
  readonly imports?: NonNullable<ModuleMetadata['imports']>;
  readonly inject: NoInfer<DependencyTokens<TDependencies>>;
  readonly useFactory: (...dependencies: TDependencies) =>
    PostgresJsTenantDatabaseOptions<TRelations, S> | Promise<PostgresJsTenantDatabaseOptions<TRelations, S>>;
  readonly useClass?: never;
  readonly useExisting?: never;
}

export interface AsyncPostgresJsContextTenancyOptions<
  R extends AnyRelations,
  D extends ContextDimensions,
  P extends ContextProfiles<D>,
  TDependencies extends unknown[],
  S extends Sql = Sql,
> {
  readonly imports?: NonNullable<ModuleMetadata['imports']>;
  readonly inject: NoInfer<DependencyTokens<TDependencies>>;
  readonly useFactory: (...dependencies: TDependencies) =>
    PostgresJsContextDatabaseOptions<R, D, P, S> | Promise<PostgresJsContextDatabaseOptions<R, D, P, S>>;
  readonly useClass?: never;
  readonly useExisting?: never;
}
