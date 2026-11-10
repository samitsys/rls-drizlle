import 'reflect-metadata';
import { Module } from '@nestjs/common';
import type { DynamicModule } from '@nestjs/common';
import type { AnyRelations } from 'drizzle-orm';
import type { Sql } from 'postgres';
import type { ContextDimensions, ContextProfiles } from '../../contracts.js';
import { NestTenancyError, asyncRegistration, syncRegistration } from '../../nest/registration.js';
import type { RegistrationBinding } from '../../nest/registration.js';
import { captureContextOptions, captureTenantOptions } from '../capture.js';
import { createPostgresJsContextDatabase, createPostgresJsTenantDatabase } from '../executor.js';
import type { PostgresJsContextDatabase, PostgresJsContextDatabaseOptions, PostgresJsTenantDatabase, PostgresJsTenantDatabaseOptions } from '../contracts.js';
import type { AsyncPostgresJsContextTenancyOptions, AsyncPostgresJsTenancyOptions } from './contracts.js';
import { POSTGRES_JS_CONTEXT_DATABASE, POSTGRES_JS_TENANT_DATABASE } from './tokens.js';

// Validates/claims-eligibility-checks via captureTenantOptions, but returns the
// SAME options shape (not the transformed {sql,ports,...} internal config) —
// syncRegistration/asyncRegistration's `capture: (O) => O` contract requires
// round-tripping the same type across its two capture calls (template, then
// per-registration). The real sql claim still only happens once, inside
// createPostgresJsTenantDatabase at factory time (engine() -> claimSql).
function captureOptions<R extends AnyRelations, S extends Sql>(
  options: PostgresJsTenantDatabaseOptions<R, S>,
): PostgresJsTenantDatabaseOptions<R, S> {
  try {
    captureTenantOptions(options);
    const { sql, ownership, relations, authorizer, tenantIdType, settingKey } = options;
    return Object.freeze({ sql, ownership, relations, authorizer, tenantIdType, settingKey });
  } catch { throw new NestTenancyError('TENANT_NEST_CONFIG_INVALID'); }
}
function captureContextTenancyOptions<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>, S extends Sql>(
  options: PostgresJsContextDatabaseOptions<R, D, P, S>,
): PostgresJsContextDatabaseOptions<R, D, P, S> {
  try {
    captureContextOptions(options);
    const { sql, ownership, relations, context, authorizer } = options;
    return Object.freeze({ sql, ownership, relations, context, authorizer });
  } catch { throw new NestTenancyError('TENANT_NEST_CONFIG_INVALID'); }
}

// Exposes only `transaction` via DI — same shape as the pg TenancyModule's
// TenantDatabase/ContextDatabase. `shutdown` is deliberately not re-exported
// through the token: the consumer owns the Sql's lifecycle directly
// (ownership: 'exclusive-consumer-owned-close-on-fault'), same as the pg
// module never exposes Pool.end() through its DI-bound database either.
export type NestPostgresJsTenantDatabase<R extends AnyRelations> = Pick<PostgresJsTenantDatabase<R>, 'transaction'>;
export type NestPostgresJsContextDatabase<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>> =
  Pick<PostgresJsContextDatabase<R, D, P>, 'transaction'>;

function tenantDatabase<R extends AnyRelations, S extends Sql>(
  options: PostgresJsTenantDatabaseOptions<R, S>, binding: RegistrationBinding,
): NestPostgresJsTenantDatabase<R> {
  const delegate = createPostgresJsTenantDatabase(options);
  const transaction: NestPostgresJsTenantDatabase<R>['transaction'] = (access, work, transactionOptions) => {
    binding.assertActive(); // Synchronous gate, never an await-bootstrap barrier.
    return delegate.transaction(access, work, transactionOptions);
  };
  return Object.freeze({ get transaction() { return transaction; } });
}
function contextDatabase<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>, S extends Sql>(
  options: PostgresJsContextDatabaseOptions<R, D, P, S>, binding: RegistrationBinding,
): NestPostgresJsContextDatabase<R, D, P> {
  const delegate = createPostgresJsContextDatabase(options);
  const transaction: NestPostgresJsContextDatabase<R, D, P>['transaction'] = (access, work, transactionOptions) => {
    binding.assertActive();
    return delegate.transaction(access, work, transactionOptions);
  };
  return Object.freeze({ get transaction() { return transaction; } });
}

export class PostgresJsTenancyModule {
  static forRoot<R extends AnyRelations, S extends Sql>(options: PostgresJsTenantDatabaseOptions<R, S>): DynamicModule {
    return syncRegistration(PostgresJsTenancyModule, options, captureOptions<R, S>, tenantDatabase<R, S>, POSTGRES_JS_TENANT_DATABASE);
  }
  static forRootAsync<R extends AnyRelations, Deps extends unknown[], S extends Sql = Sql>(
    options: AsyncPostgresJsTenancyOptions<R, Deps, S>,
  ): DynamicModule {
    return asyncRegistration<PostgresJsTenantDatabaseOptions<R, S>, Deps, NestPostgresJsTenantDatabase<R>>(
      PostgresJsTenancyModule, options, captureOptions<R, S>, tenantDatabase<R, S>, POSTGRES_JS_TENANT_DATABASE,
    );
  }
  static forContext<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>, S extends Sql>(
    options: PostgresJsContextDatabaseOptions<R, D, P, S>,
  ): DynamicModule {
    return syncRegistration(PostgresJsTenancyModule, options, captureContextTenancyOptions<R, D, P, S>, contextDatabase<R, D, P, S>, POSTGRES_JS_CONTEXT_DATABASE);
  }
  static forContextAsync<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>, Deps extends unknown[], S extends Sql = Sql>(
    options: AsyncPostgresJsContextTenancyOptions<R, D, P, Deps, S>,
  ): DynamicModule {
    return asyncRegistration<PostgresJsContextDatabaseOptions<R, D, P, S>, Deps, NestPostgresJsContextDatabase<R, D, P>>(
      PostgresJsTenancyModule, options, captureContextTenancyOptions<R, D, P, S>, contextDatabase<R, D, P, S>, POSTGRES_JS_CONTEXT_DATABASE,
    );
  }
}
Module({})(PostgresJsTenancyModule);
