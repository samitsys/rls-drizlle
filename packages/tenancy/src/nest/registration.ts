// Private driver-independent mounting seam. Not exported by a public barrel.
import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { Module, Scope } from '@nestjs/common';
import type { DynamicModule, FactoryProvider, OnApplicationBootstrap, OnModuleDestroy, Type } from '@nestjs/common';
import { captureArray, captureRecord } from '../context/config.js';

const messages = Object.freeze({
  TENANT_NEST_CONFIG_INVALID: 'Tenant Nest configuration is invalid.',
  TENANT_NEST_FACTORY_FAILED: 'Tenant Nest configuration factory failed.',
  TENANT_NEST_DUPLICATE_REGISTRATION: 'Tenant Nest configuration must be registered once per application.',
  TENANT_NEST_BINDING_INVALID: 'Tenant Nest registration cannot be bound.',
  TENANT_NEST_BOOTSTRAP_INCOMPLETE: 'Tenant Nest registration is incomplete at bootstrap.',
  TENANT_NEST_NOT_ACTIVE: 'Tenant Nest database is not active.',
  TENANT_NEST_CLOSED: 'Tenant Nest database is closed.',
});

export class NestTenancyError extends Error {
  constructor(readonly code: keyof typeof messages) {
    super(messages[code]); this.name = 'NestTenancyError';
  }
}

type RegistrationState = 'unregistered' | 'claimed' | 'configured' | 'active' | 'failed' | 'closed';
export interface RegistrationBinding {
  readonly assertPending: () => void;
  readonly bind: () => void;
  readonly fail: () => void;
  readonly assertActive: () => void;
}
interface RegistrationRegistry extends OnApplicationBootstrap, OnModuleDestroy {
  readonly reserve: (marker: string) => string;
  readonly register: (marker: string) => RegistrationBinding;
}

/**018/019 per-container state; no DB, Promise, config or erased delegate stored. */
function createRegistrationRegistry(): RegistrationRegistry {
  let state: RegistrationState = 'unregistered';
  let registeredMarker: string | undefined;
  let issued = false;
  const fail = (): void => { if (state !== 'closed') state = 'failed'; };
  const assertPending = (): void => {
    if (state !== 'claimed') { fail(); throw new NestTenancyError('TENANT_NEST_BINDING_INVALID'); }
  };
  const reserve = (marker: string): string => {
    if (state === 'closed' || state === 'failed') throw new NestTenancyError('TENANT_NEST_BINDING_INVALID');
    if (registeredMarker !== undefined && registeredMarker !== marker) {
      fail(); throw new NestTenancyError('TENANT_NEST_DUPLICATE_REGISTRATION');
    }
    registeredMarker = marker;
    if (state === 'unregistered') state = 'claimed';
    return marker; // Eager presence only, not a capability or secret.
  };
  const register = (marker: string): RegistrationBinding => {
    assertPending();
    if (registeredMarker !== marker || issued) { fail(); throw new NestTenancyError('TENANT_NEST_BINDING_INVALID'); }
    issued = true;
    // Capability stays inside the provider invocation, never a DI provider.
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
    if (state !== 'configured') { fail(); throw new NestTenancyError('TENANT_NEST_BOOTSTRAP_INCOMPLETE'); }
    state = 'active';
  };
  const onModuleDestroy = (): void => { state = 'closed'; };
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
  provide: REGISTRY, scope: Scope.DEFAULT, useFactory: createRegistrationRegistry,
};
Module({ providers: [registryProvider], exports: [REGISTRY] })(RegistryModule);

function failRegistration(binding: RegistrationBinding, reason: unknown): never {
  binding.fail();
  if (reason instanceof NestTenancyError) throw reason;
  throw new NestTenancyError('TENANT_NEST_FACTORY_FAILED');
}

function registration<DB extends object>(
  module: Type<unknown>, imports: NonNullable<DynamicModule['imports']>, provider: FactoryProvider<DB>, token: symbol,
): DynamicModule {
  // This provider cannot inherit request scope from an async user dependency.
  const reservation: FactoryProvider<string> = {
    provide: RESERVATION, scope: Scope.DEFAULT, inject: [REGISTRY, MARKER],
    useFactory: (registry: RegistrationRegistry, marker: string) => registry.reserve(marker),
  };
  return {
    module, imports: [RegistryModule, ...imports],
    providers: [{ provide: MARKER, useValue: randomUUID() }, reservation, provider], exports: [token],
  };
}

export function syncRegistration<O, DB extends object>(
  module: Type<unknown>, options: O, capture: (input: O) => O,
  create: (options: O, binding: RegistrationBinding) => DB, token: symbol,
): DynamicModule {
  const template = capture(options);
  const provider: FactoryProvider<DB> = {
    provide: token, scope: Scope.DEFAULT, inject: [REGISTRY, RESERVATION],
    useFactory: (registry: RegistrationRegistry, marker: string): DB => {
      const binding = registry.register(marker);
      try {
        binding.assertPending();
        const database = create(capture(template), binding);
        binding.bind(); return database;
      } catch (reason) { return failRegistration(binding, reason); }
    },
  };
  return registration(module, [], provider, token);
}

export function asyncRegistration<O, Deps extends unknown[], DB extends object>(
  module: Type<unknown>, options: unknown, capture: (input: O) => O,
  create: (options: O, binding: RegistrationBinding) => DB, token: symbol,
): DynamicModule {
  try {
    const fields = captureRecord(options, 'TENANT_CONFIG_INVALID', ['imports', 'inject', 'useFactory'], ['inject', 'useFactory']);
    const inject = captureArray(fields.inject, 'TENANT_CONFIG_INVALID');
    const imports = fields.imports === undefined ? [] : captureArray(fields.imports, 'TENANT_CONFIG_INVALID');
    if (typeof fields.useFactory !== 'function') throw new NestTenancyError('TENANT_NEST_CONFIG_INVALID');
    for (const dependency of inject) {
      if (typeof dependency !== 'string' && typeof dependency !== 'symbol' && typeof dependency !== 'function') throw new NestTenancyError('TENANT_NEST_CONFIG_INVALID');
    }
    // Caller supplies the concrete tuple; capture validates the factory's output.
    const useFactory = fields.useFactory as (...dependencies: Deps) => O | Promise<O>;
    const provider: FactoryProvider<DB> = {
      provide: token, scope: Scope.DEFAULT,
      inject: [REGISTRY, RESERVATION, ...inject] as NonNullable<FactoryProvider<DB>['inject']>,
      useFactory: async (registry: RegistrationRegistry, marker: string, ...dependencies: Deps): Promise<DB> => {
        const binding = registry.register(marker);
        let configured: O;
        try { configured = await useFactory(...dependencies); }
        catch { binding.fail(); throw new NestTenancyError('TENANT_NEST_FACTORY_FAILED'); }
        try {
          binding.assertPending();
          const database = create(capture(configured), binding);
          binding.bind(); return database;
        } catch (reason) { return failRegistration(binding, reason); }
      },
    };
    // Imported modules/resources stay opaque, never recursively frozen.
    return registration(module, [...imports] as NonNullable<DynamicModule['imports']>, provider, token);
  } catch { throw new NestTenancyError('TENANT_NEST_CONFIG_INVALID'); }
}
