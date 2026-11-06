import type { InjectionToken, ModuleMetadata } from '@nestjs/common';
import type { AnyRelations } from 'drizzle-orm';
import type { ContextDimensions, ContextProfiles } from '../contracts.js';
import type { ContextDatabaseOptions, TenantDatabaseOptions } from '../drizzle/contracts.js';

type DependencyTokens<TDependencies extends unknown[]> = {
  readonly [K in keyof TDependencies]: InjectionToken<TDependencies[K]>;
};

/** Annotate callback parameters and return type; symbols are not nominal tokens. */
export interface AsyncTenancyOptions<
  TRelations extends AnyRelations,
  TDependencies extends unknown[],
> {
  readonly imports?: NonNullable<ModuleMetadata['imports']>;
  readonly inject: NoInfer<DependencyTokens<TDependencies>>;
  readonly useFactory: (...dependencies: TDependencies) =>
    TenantDatabaseOptions<TRelations> | Promise<TenantDatabaseOptions<TRelations>>;
  readonly useClass?: never;
  readonly useExisting?: never;
}

export interface AsyncContextTenancyOptions<
  R extends AnyRelations,
  D extends ContextDimensions,
  P extends ContextProfiles<D>,
  TDependencies extends unknown[],
> {
  readonly imports?: NonNullable<ModuleMetadata['imports']>;
  readonly inject: NoInfer<DependencyTokens<TDependencies>>;
  readonly useFactory: (...dependencies: TDependencies) =>
    ContextDatabaseOptions<R, D, P> | Promise<ContextDatabaseOptions<R, D, P>>;
  readonly useClass?: never;
  readonly useExisting?: never;
}
