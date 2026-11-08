import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { Module, Scope } from '@nestjs/common';
import type { DynamicModule, FactoryProvider, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import type { AnyRelations } from 'drizzle-orm';
import type { ContextDimensions, ContextProfiles } from '../contracts.js';
import { captureArray, captureRecord } from '../context/config.js';
import { captureContextDatabaseOptions, captureTenantDatabaseOptions } from '../drizzle/executor.js';
import { createContextDatabase, createTenantDatabase } from '../drizzle/index.js';
import type { ContextDatabase, ContextDatabaseOptions, TenantDatabase, TenantDatabaseOptions } from '../drizzle/index.js';
import type { AsyncContextTenancyOptions, AsyncTenancyOptions } from './contracts.js';
import { CONTEXT_DATABASE, TENANT_DATABASE } from './tokens.js';

const messages = Object.freeze({
  TENANT_NEST_CONFIG_INVALID: 'Tenant Nest configuration is invalid.',
  TENANT_NEST_FACTORY_FAILED: 'Tenant Nest configuration factory failed.',
  TENANT_NEST_DUPLICATE_REGISTRATION: 'Tenant Nest configuration must be registered once per application.',
  TENANT_NEST_BINDING_INVALID: 'Tenant Nest registration cannot be bound.',
  TENANT_NEST_BOOTSTRAP_INCOMPLETE: 'Tenant Nest registration is incomplete at bootstrap.',
  TENANT_NEST_NOT_ACTIVE: 'Tenant Nest database is not active.',
  TENANT_NEST_CLOSED: 'Tenant Nest database is closed.',
});

class NestTenancyError extends Error {
  constructor(readonly code: keyof typeof messages) {
    super(messages[code]);
    this.name = 'NestTenancyError';
  }
}

function captureOptions<TRelations extends AnyRelations>(
  options: TenantDatabaseOptions<TRelations>,
): TenantDatabaseOptions<TRelations> {
  try {
    return captureTenantDatabaseOptions(options);
  } catch {
    // Getters/proxies or invalid input never become external causes in our error.
    throw new NestTenancyError('TENANT_NEST_CONFIG_INVALID');
  }
}

function captureContextOptions<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>>(
  options: ContextDatabaseOptions<R, D, P>,
): ContextDatabaseOptions<R, D, P> {
  try { return captureContextDatabaseOptions(options); }
  catch { throw new NestTenancyError('TENANT_NEST_CONFIG_INVALID'); }
}

type RegistrationState = 'unregistered' | 'claimed' | 'configured' | 'active' | 'failed' | 'closed';

interface RegistrationBinding {
  readonly assertPending: () => void;
  readonly bind: () => void;
  readonly fail: () => void;
  readonly assertActive: () => void;
}

interface RegistrationRegistry extends OnApplicationBootstrap, OnModuleDestroy {
  readonly reserve: (marker: string) => string;
  readonly register: (marker: string) => RegistrationBinding;
}

/** Per-container state only. Arrows also work when DI instruments the receiver. */
function createRegistrationRegistry(): RegistrationRegistry {
  let state: RegistrationState = 'unregistered';
  let registeredMarker: string | undefined;
  let issued = false;
  const fail = (): void => { if (state !== 'closed') state = 'failed'; };
  const assertPending = (): void => {
    if (state !== 'claimed') {
      fail();
      throw new NestTenancyError('TENANT_NEST_BINDING_INVALID');
    }
  };
  const reserve = (marker: string): string => {
    if (state === 'closed' || state === 'failed') throw new NestTenancyError('TENANT_NEST_BINDING_INVALID');
    if (registeredMarker !== undefined && registeredMarker !== marker) {
      fail();
      throw new NestTenancyError('TENANT_NEST_DUPLICATE_REGISTRATION');
    }
    registeredMarker = marker;
    if (state === 'unregistered') state = 'claimed';
    return marker; // Presence only, not a binding capability or secret.
  };
  const register = (marker: string): RegistrationBinding => {
    assertPending();
    if (registeredMarker !== marker || issued) {
      fail();
      throw new NestTenancyError('TENANT_NEST_BINDING_INVALID');
    }
    issued = true;
    // This capability stays in the database factory invocation, never in DI.
    return Object.freeze({
      assertPending,
      bind: (): void => { assertPending(); state = 'configured'; },
      fail,
      assertActive: (): void => {
        if (state === 'closed') throw new NestTenancyError('TENANT_NEST_CLOSED');
        if (state !== 'active') throw new NestTenancyError('TENANT_NEST_NOT_ACTIVE');
      },
    });
  };
  const onApplicationBootstrap = (): void => {
    if (state !== 'configured') {
      fail();
      throw new NestTenancyError('TENANT_NEST_BOOTSTRAP_INCOMPLETE');
    }
    state = 'active';
  };
  const onModuleDestroy = (): void => { state = 'closed'; };
  // Frozen data properties forbid a Proxy.get trap from returning a traced
  // method wrapper. Accessors retain immutability without that identity rule.
  return Object.freeze({
    get reserve() { return reserve; },
    get register() { return register; },
    get onApplicationBootstrap() { return onApplicationBootstrap; },
    get onModuleDestroy() { return onModuleDestroy; },
  });
}

const REGISTRY = Symbol('TENANT_REGISTRATION_REGISTRY');
const MARKER = Symbol('TENANT_REGISTRATION_MARKER');
const RESERVATION = Symbol('TENANT_REGISTRATION_RESERVATION');

class RegistryModule {}
const registryProvider: FactoryProvider<RegistrationRegistry> = {
  provide: REGISTRY,
  scope: Scope.DEFAULT,
  useFactory: createRegistrationRegistry,
};
Module({ providers: [registryProvider], exports: [REGISTRY] })(RegistryModule);

function failRegistration(binding: RegistrationBinding, reason: unknown): never {
  binding.fail();
  if (reason instanceof NestTenancyError) throw reason;
  throw new NestTenancyError('TENANT_NEST_FACTORY_FAILED');
}

function tenantDatabase<TRelations extends AnyRelations>(
  options: TenantDatabaseOptions<TRelations>, binding: RegistrationBinding,
): TenantDatabase<TRelations> {
  const delegate = createTenantDatabase(options);
  const transaction: TenantDatabase<TRelations>['transaction'] = (access, work, transactionOptions) => {
    // Synchronous refusal, not an await-bootstrap barrier/deadlock.
    binding.assertActive();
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
  return Object.freeze({ get transaction() { return transaction; } });
}

function registration<TDatabase extends object>(
  imports: NonNullable<DynamicModule['imports']>,
  provider: FactoryProvider<TDatabase>,
  token: symbol,
): DynamicModule {
  // Eager presence cannot inherit request scope from async user dependencies.
  const reservation: FactoryProvider<string> = {
    provide: RESERVATION,
    scope: Scope.DEFAULT,
    inject: [REGISTRY, MARKER],
    useFactory: (registry: RegistrationRegistry, marker: string) => registry.reserve(marker),
  };
  return {
    module: TenancyModule,
    imports: [RegistryModule, ...imports],
    providers: [
      { provide: MARKER, useValue: randomUUID() },
      reservation,
      provider,
    ],
    exports: [token],
  };
}

function syncRegistration<TOptions, TDatabase extends object>(
  options: TOptions,
  capture: (input: TOptions) => TOptions,
  create: (options: TOptions, binding: RegistrationBinding) => TDatabase,
  token: symbol,
): DynamicModule {
  const template = capture(options);
  const provider: FactoryProvider<TDatabase> = {
    provide: token,
    scope: Scope.DEFAULT,
    inject: [REGISTRY, RESERVATION],
    useFactory: (registry: RegistrationRegistry, marker: string): TDatabase => {
      const binding = registry.register(marker);
      try {
        binding.assertPending();
        const database = create(capture(template), binding);
        binding.bind();
        return database;
      } catch (reason) {
        return failRegistration(binding, reason);
      }
    },
  };
  return registration([], provider, token);
}

function asyncRegistration<TOptions, TDependencies extends unknown[], TDatabase extends object>(
  options: unknown,
  capture: (input: TOptions) => TOptions,
  create: (options: TOptions, binding: RegistrationBinding) => TDatabase,
  token: symbol,
): DynamicModule {
  try {
    const fields = captureRecord(options, 'TENANT_CONFIG_INVALID', ['imports', 'inject', 'useFactory'], ['inject', 'useFactory']);
    const inject = captureArray(fields.inject, 'TENANT_CONFIG_INVALID');
    const imports = fields.imports === undefined ? [] : captureArray(fields.imports, 'TENANT_CONFIG_INVALID');
    if (typeof fields.useFactory !== 'function') throw new NestTenancyError('TENANT_NEST_CONFIG_INVALID');
    for (const dependency of inject) {
      if (typeof dependency !== 'string' && typeof dependency !== 'symbol' && typeof dependency !== 'function') {
        throw new NestTenancyError('TENANT_NEST_CONFIG_INVALID');
      }
    }
    // Signature is supplied by the typed static entrypoints; capture validates its output.
    const useFactory = fields.useFactory as (...dependencies: TDependencies) => TOptions | Promise<TOptions>;
    const provider: FactoryProvider<TDatabase> = {
      provide: token,
      scope: Scope.DEFAULT,
      inject: [REGISTRY, RESERVATION, ...inject] as NonNullable<FactoryProvider<TDatabase>['inject']>,
      useFactory: async (registry: RegistrationRegistry, marker: string, ...dependencies: TDependencies): Promise<TDatabase> => {
        const binding = registry.register(marker);
        let configured: TOptions;
        try { configured = await useFactory(...dependencies); }
        catch {
          binding.fail();
          throw new NestTenancyError('TENANT_NEST_FACTORY_FAILED');
        }
        try {
          binding.assertPending();
          const database = create(capture(configured), binding);
          binding.bind();
          return database;
        } catch (reason) {
          return failRegistration(binding, reason);
        }
      },
    };
    // Module references are opaque; only the own dense list is captured, not frozen recursively.
    return registration([...imports] as NonNullable<DynamicModule['imports']>, provider, token);
  } catch {
    throw new NestTenancyError('TENANT_NEST_CONFIG_INVALID');
  }
}

export class TenancyModule {
  static forRoot<TRelations extends AnyRelations>(options: TenantDatabaseOptions<TRelations>): DynamicModule {
    return syncRegistration(options, captureOptions, tenantDatabase<TRelations>, TENANT_DATABASE);
  }

  static forRootAsync<TRelations extends AnyRelations, TDependencies extends unknown[]>(
    options: AsyncTenancyOptions<TRelations, TDependencies>,
  ): DynamicModule {
    return asyncRegistration<TenantDatabaseOptions<TRelations>, TDependencies, TenantDatabase<TRelations>>(
      options, captureOptions, tenantDatabase<TRelations>, TENANT_DATABASE,
    );
  }

  static forContext<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>>(
    options: ContextDatabaseOptions<R, D, P>,
  ): DynamicModule {
    return syncRegistration(options, captureContextOptions, contextDatabase<R, D, P>, CONTEXT_DATABASE);
  }

  static forContextAsync<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>, TDependencies extends unknown[]>(
    options: AsyncContextTenancyOptions<R, D, P, TDependencies>,
  ): DynamicModule {
    return asyncRegistration<ContextDatabaseOptions<R, D, P>, TDependencies, ContextDatabase<R, D, P>>(
      options, captureContextOptions, contextDatabase<R, D, P>, CONTEXT_DATABASE,
    );
  }
}
Module({})(TenancyModule);
