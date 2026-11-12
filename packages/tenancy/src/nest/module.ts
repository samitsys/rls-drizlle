import 'reflect-metadata';
import { Module } from '@nestjs/common';
import type { DynamicModule } from '@nestjs/common';
import type { AnyRelations } from 'drizzle-orm';
import type { ContextDimensions, ContextProfiles } from '../contracts.js';
import { captureContextDatabaseOptions, captureTenantDatabaseOptions } from '../drizzle/executor.js';
import { createContextDatabase, createTenantDatabase } from '../drizzle/index.js';
import type { ContextDatabase, ContextDatabaseOptions, TenantDatabase, TenantDatabaseOptions } from '../drizzle/index.js';
import type { AsyncContextTenancyOptions, AsyncTenancyOptions } from './contracts.js';
import { asyncRegistration, NestTenancyError, syncRegistration } from './registration.js';
import type { RegistrationBinding } from './registration.js';
import { CONTEXT_DATABASE, TENANT_DATABASE } from './tokens.js';

function captureOptions<R extends AnyRelations>(options: TenantDatabaseOptions<R>): TenantDatabaseOptions<R> {
  try { return captureTenantDatabaseOptions(options); }
  catch { throw new NestTenancyError('TENANT_NEST_CONFIG_INVALID'); }
}
function captureContextOptions<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>>(
  options: ContextDatabaseOptions<R, D, P>,
): ContextDatabaseOptions<R, D, P> {
  try { return captureContextDatabaseOptions(options); }
  catch { throw new NestTenancyError('TENANT_NEST_CONFIG_INVALID'); }
}

function tenantDatabase<R extends AnyRelations>(options: TenantDatabaseOptions<R>, binding: RegistrationBinding): TenantDatabase<R> {
  const delegate = createTenantDatabase(options);
  const transaction: TenantDatabase<R>['transaction'] = (access, work, transactionOptions) => {
    binding.assertActive(); // Synchronous gate, never an await-bootstrap barrier.
    return delegate.transaction(access, work, transactionOptions);
  };
  return Object.freeze({ get transaction() { return transaction; } });
}
function contextDatabase<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>>(
  options: ContextDatabaseOptions<R, D, P>, binding: RegistrationBinding,
): ContextDatabase<R, D, P> {
  const delegate = createContextDatabase(options);
  const transaction: ContextDatabase<R, D, P>['transaction'] = (access, work, transactionOptions) => {
    binding.assertActive();
    return delegate.transaction(access, work, transactionOptions);
  };
  const query: ContextDatabase<R, D, P>['query'] = (text, params) => {
    binding.assertActive();
    return delegate.query(text, params);
  };
  return Object.freeze({ get transaction() { return transaction; }, get query() { return query; } });
}

export class TenancyModule {
  static forRoot<R extends AnyRelations>(options: TenantDatabaseOptions<R>): DynamicModule {
    return syncRegistration(TenancyModule, options, captureOptions, tenantDatabase<R>, TENANT_DATABASE);
  }
  static forRootAsync<R extends AnyRelations, Deps extends unknown[]>(options: AsyncTenancyOptions<R, Deps>): DynamicModule {
    return asyncRegistration<TenantDatabaseOptions<R>, Deps, TenantDatabase<R>>(
      TenancyModule, options, captureOptions, tenantDatabase<R>, TENANT_DATABASE,
    );
  }
  static forContext<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>>(
    options: ContextDatabaseOptions<R, D, P>,
  ): DynamicModule {
    return syncRegistration(TenancyModule, options, captureContextOptions, contextDatabase<R, D, P>, CONTEXT_DATABASE);
  }
  static forContextAsync<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>, Deps extends unknown[]>(
    options: AsyncContextTenancyOptions<R, D, P, Deps>,
  ): DynamicModule {
    return asyncRegistration<ContextDatabaseOptions<R, D, P>, Deps, ContextDatabase<R, D, P>>(
      TenancyModule, options, captureContextOptions, contextDatabase<R, D, P>, CONTEXT_DATABASE,
    );
  }
}
Module({})(TenancyModule);
