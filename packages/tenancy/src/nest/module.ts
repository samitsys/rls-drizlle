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

interface RegistrationClaim {
  readonly registry: RegistrationRegistry;
  readonly marker: string;
}

/** Binding state only; no DB, Promise, Pool or generic-erased delegate is stored. */
class RegistrationRegistry implements OnApplicationBootstrap, OnModuleDestroy {
  #state: RegistrationState = 'unregistered';
  #claim: RegistrationClaim | undefined;
  #bound = false;

  claim(marker: string): RegistrationClaim {
    if (this.#state === 'closed' || this.#state === 'failed') {
      throw new NestTenancyError('TENANT_NEST_BINDING_INVALID');
    }
    if (this.#claim !== undefined) {
      if (this.#claim.marker !== marker) {
        this.fail();
        throw new NestTenancyError('TENANT_NEST_DUPLICATE_REGISTRATION');
      }
      return this.#claim;
    }
    this.#claim = Object.freeze({ registry: this, marker });
    this.#state = 'claimed';
    return this.#claim;
  }

  assertClaim(claim: RegistrationClaim): void {
    if (this.#claim !== claim || this.#state !== 'claimed' || this.#bound) {
      this.fail();
      throw new NestTenancyError('TENANT_NEST_BINDING_INVALID');
    }
  }

  bind(claim: RegistrationClaim): void {
    this.assertClaim(claim);
    this.#bound = true;
    this.#state = 'configured';
  }

  fail(): void {
    if (this.#state !== 'closed') this.#state = 'failed';
  }

  assertActive(claim: RegistrationClaim): void {
    if (this.#state === 'closed') throw new NestTenancyError('TENANT_NEST_CLOSED');
    if (this.#state !== 'active' || this.#claim !== claim || !this.#bound) {
      throw new NestTenancyError('TENANT_NEST_NOT_ACTIVE');
    }
  }

  onApplicationBootstrap(): void {
    if (this.#state !== 'configured' || this.#claim === undefined || !this.#bound) {
      this.fail();
      throw new NestTenancyError('TENANT_NEST_BOOTSTRAP_INCOMPLETE');
    }
    this.#state = 'active';
  }

  onModuleDestroy(): void {
    this.#state = 'closed';
  }
}

const REGISTRY = Symbol('TENANT_REGISTRATION_REGISTRY');
const MARKER = Symbol('TENANT_REGISTRATION_MARKER');
const CLAIM = Symbol('TENANT_REGISTRATION_CLAIM');
const OPTIONS = Symbol('TENANT_REGISTRATION_OPTIONS');

class RegistryModule {}
const registryProvider: FactoryProvider<RegistrationRegistry> = {
  provide: REGISTRY,
  scope: Scope.DEFAULT,
  useFactory: () => new RegistrationRegistry(),
};
Module({ providers: [registryProvider], exports: [REGISTRY] })(RegistryModule);

function failRegistration(claim: RegistrationClaim, reason: unknown): never {
  claim.registry.fail();
  if (reason instanceof NestTenancyError) throw reason;
  throw new NestTenancyError('TENANT_NEST_FACTORY_FAILED');
}

function databaseProvider<TRelations extends AnyRelations>(): FactoryProvider<TenantDatabase<TRelations>> {
  return {
    provide: TENANT_DATABASE,
    scope: Scope.DEFAULT,
    inject: [CLAIM, OPTIONS],
    useFactory: (claim: RegistrationClaim, options: TenantDatabaseOptions<TRelations>): TenantDatabase<TRelations> => {
      try {
        claim.registry.assertClaim(claim);
        const delegate = createTenantDatabase(captureOptions(options));
        claim.registry.bind(claim);
        const transaction: TenantDatabase<TRelations>['transaction'] = (access, work, transactionOptions) => {
          // Synchronous refusal, not an await-bootstrap barrier/deadlock.
          claim.registry.assertActive(claim);
          return delegate.transaction(access, work, transactionOptions);
        };
        return Object.freeze({ transaction });
      } catch (reason) {
        return failRegistration(claim, reason);
      }
    },
  };
}

function contextDatabaseProvider<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>>(
): FactoryProvider<ContextDatabase<R, D, P>> {
  return {
    provide: CONTEXT_DATABASE,
    scope: Scope.DEFAULT,
    inject: [CLAIM, OPTIONS],
    useFactory: (claim: RegistrationClaim, options: ContextDatabaseOptions<R, D, P>): ContextDatabase<R, D, P> => {
      try {
        claim.registry.assertClaim(claim);
        const delegate = createContextDatabase(captureContextOptions(options));
        claim.registry.bind(claim);
        const transaction: ContextDatabase<R, D, P>['transaction'] = (access, work, transactionOptions) => {
          claim.registry.assertActive(claim);
          return delegate.transaction(access, work, transactionOptions);
        };
        return Object.freeze({ transaction });
      } catch (reason) {
        return failRegistration(claim, reason);
      }
    },
  };
}

function registration<TOptions, TDatabase extends object>(
  optionsProvider: FactoryProvider<TOptions>,
  imports: NonNullable<DynamicModule['imports']>,
  provider: FactoryProvider<TDatabase>,
  token: symbol,
): DynamicModule {
  const claimProvider: FactoryProvider<RegistrationClaim> = {
    provide: CLAIM,
    scope: Scope.DEFAULT,
    inject: [REGISTRY, MARKER],
    useFactory: (registry: RegistrationRegistry, marker: string) => registry.claim(marker),
  };
  return {
    module: TenancyModule,
    imports: [RegistryModule, ...imports],
    providers: [
      { provide: MARKER, useValue: randomUUID() },
      claimProvider,
      optionsProvider,
      provider,
    ],
    exports: [token],
  };
}

function syncRegistration<TOptions, TDatabase extends object>(
  options: TOptions,
  capture: (input: TOptions) => TOptions,
  provider: FactoryProvider<TDatabase>,
  token: symbol,
): DynamicModule {
  const template = capture(options);
  const optionsProvider: FactoryProvider<TOptions> = {
    provide: OPTIONS,
    scope: Scope.DEFAULT,
    inject: [CLAIM],
    useFactory: (claim: RegistrationClaim): TOptions => {
      try {
        claim.registry.assertClaim(claim);
        return capture(template);
      } catch (reason) {
        return failRegistration(claim, reason);
      }
    },
  };
  return registration(optionsProvider, [], provider, token);
}

function asyncRegistration<TOptions, TDependencies extends unknown[], TDatabase extends object>(
  options: unknown,
  capture: (input: TOptions) => TOptions,
  provider: FactoryProvider<TDatabase>,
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
    const optionsProvider: FactoryProvider<TOptions> = {
      provide: OPTIONS,
      scope: Scope.DEFAULT,
      inject: [CLAIM, ...inject] as NonNullable<FactoryProvider<TOptions>['inject']>,
      useFactory: async (claim: RegistrationClaim, ...dependencies: TDependencies): Promise<TOptions> => {
        claim.registry.assertClaim(claim);
        let configured: TOptions;
        try { configured = await useFactory(...dependencies); }
        catch {
          claim.registry.fail();
          throw new NestTenancyError('TENANT_NEST_FACTORY_FAILED');
        }
        try {
          claim.registry.assertClaim(claim);
          return capture(configured);
        } catch (reason) {
          return failRegistration(claim, reason);
        }
      },
    };
    // Module references are opaque; only the own dense list is captured, not frozen recursively.
    return registration(optionsProvider, [...imports] as NonNullable<DynamicModule['imports']>, provider, token);
  } catch {
    throw new NestTenancyError('TENANT_NEST_CONFIG_INVALID');
  }
}

export class TenancyModule {
  static forRoot<TRelations extends AnyRelations>(options: TenantDatabaseOptions<TRelations>): DynamicModule {
    return syncRegistration(options, captureOptions, databaseProvider<TRelations>(), TENANT_DATABASE);
  }

  static forRootAsync<TRelations extends AnyRelations, TDependencies extends unknown[]>(
    options: AsyncTenancyOptions<TRelations, TDependencies>,
  ): DynamicModule {
    return asyncRegistration<TenantDatabaseOptions<TRelations>, TDependencies, TenantDatabase<TRelations>>(
      options, captureOptions, databaseProvider<TRelations>(), TENANT_DATABASE,
    );
  }

  static forContext<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>>(
    options: ContextDatabaseOptions<R, D, P>,
  ): DynamicModule {
    return syncRegistration(options, captureContextOptions, contextDatabaseProvider<R, D, P>(), CONTEXT_DATABASE);
  }

  static forContextAsync<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>, TDependencies extends unknown[]>(
    options: AsyncContextTenancyOptions<R, D, P, TDependencies>,
  ): DynamicModule {
    return asyncRegistration<ContextDatabaseOptions<R, D, P>, TDependencies, ContextDatabase<R, D, P>>(
      options, captureContextOptions, contextDatabaseProvider<R, D, P>(), CONTEXT_DATABASE,
    );
  }
}
Module({})(TenancyModule);
