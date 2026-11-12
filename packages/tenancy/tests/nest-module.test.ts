// STAGED012. Real Nest DI + real inert Pool; no SQL/probe sentinel executor.
import 'reflect-metadata';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setImmediate as turn } from 'node:timers/promises';
import { Module, Scope } from '@nestjs/common';
import type { DynamicModule, FactoryProvider, INestApplicationContext, ModuleMetadata, Provider, Type } from '@nestjs/common';
import { NestFactory, Reflector } from '@nestjs/core';
import pg from 'pg';
import { CONTEXT_DATABASE, TENANT_DATABASE, TenancyModule } from '../src/nest/index.js';
import type { TenantAuthorizer } from '../src/index.js';
import { assertGate, bounded, CANARY, deferred, HttpState, nestError, relations, usingCleanup } from './support/nest-http-app.js';
import type { AppDb, AppOptions } from './support/nest-http-app.js';
import type { ContextDatabase, ContextDatabaseOptions } from '../src/drizzle/index.js';
import { ContextFixtureAuthorizer, fixtureContext } from './support/context-fixture.js';
import { contextRelations } from './support/context-test-schema.js';

type ContextDb = ContextDatabase<typeof contextRelations, typeof fixtureContext.dimensions, typeof fixtureContext.profiles>;
type ContextOptions = ContextDatabaseOptions<typeof contextRelations, typeof fixtureContext.dimensions, typeof fixtureContext.profiles>;
function contextOptions(pool: pg.Pool, authorizer = new ContextFixtureAuthorizer()): ContextOptions {
  return { pool, authorizer, context: fixtureContext, relations: contextRelations };
}
function contextGate(db: ContextDb, expected: 'TENANT_NEST_NOT_ACTIVE' | 'TENANT_NEST_CLOSED'): void {
  let calls = 0;
  assert.throws(() => {
    const pending = db.transaction({ profile: 'identity', principal: {} }, async () => { calls++; });
    void pending.catch(() => {});
  }, error => nestError(error, expected));
  assert.equal(calls, 0);
}

function root(imports: NonNullable<ModuleMetadata['imports']>, providers: Provider[] = []): Type<unknown> {
  class Root {}
  Module({ imports, providers })(Root); return Root;
}
function isFactory(provider: Provider): provider is FactoryProvider<unknown> {
  return typeof provider === 'object' && provider !== null && 'useFactory' in provider;
}

/** Models method tracing, not just a new object identity. No async conversion. */
function methodProxy<T extends object>(value: T): T {
  const methods = new WeakMap<object, (...args: unknown[]) => unknown>();
  return new Proxy(value, {
    get(target, key, receiver): unknown {
      const method: unknown = Reflect.get(target, key, receiver);
      if (typeof method !== 'function' || key === 'constructor') return method;
      let wrapper = methods.get(method);
      if (wrapper === undefined) {
        wrapper = (...args: unknown[]): unknown => Reflect.apply(method, receiver, args);
        methods.set(method, wrapper);
      }
      return wrapper;
    },
  });
}

test('019 method wrappers distinguish frozen data from accessors; preserve arguments, Promise and synchronous throws', async () => {
  const pending = Promise.resolve('019-result'), sentinel = new Error('019-sync');
  const args: unknown[][] = [];
  const transaction = (...input: unknown[]) => { args.push(input); if (input[0] === sentinel) throw sentinel; return pending; };
  const previous = methodProxy(Object.freeze({ transaction }));
  assert.throws(() => previous.transaction('before'), error => error instanceof TypeError && error.message.includes('read-only'));
  assert.equal(args.length, 0); // Refused at get, before the original function.
  const target = Object.freeze({ get transaction() { return transaction; } });
  const traced = methodProxy(target), request = {}, work = () => undefined;
  assert.equal(target.transaction, target.transaction); assert.equal(traced.transaction, traced.transaction);
  assert.notEqual(traced.transaction, target.transaction);
  assert.equal(traced.transaction(request, work), pending); assert.deepEqual(args[0], [request, work]);
  assert.equal(await pending, '019-result');
  assert.throws(() => traced.transaction(sentinel), error => error === sentinel);
  assert.equal(Object.isFrozen(target), true); assert.equal(Object.isFrozen(traced), true);
  assert.equal(Reflect.set(target, 'transaction', () => undefined), false);
});

/** Public module metadata only; never container internals or resource proxies.
 * Every DI test below runs with fresh-identity proxies, including the registry.
 * Mutations are serial within this test file and restored even on bootstrap failure.
 */
function instrumentation(model: 'methods' | 'forward' = 'methods') {
  const registries: object[] = [], databases: object[] = [], reservations: string[] = [];
  const restore: (() => void)[] = [], visited = new Set<unknown>(), reflector = new Reflector();
  const providers = (definitions: Provider[]) => {
    for (const provider of definitions) {
      if (!isFactory(provider)) continue;
      const registry = typeof provider.provide === 'symbol' && provider.provide.description === 'TENANT_REGISTRATION_REGISTRY';
      const reservation = typeof provider.provide === 'symbol' && provider.provide.description === 'TENANT_REGISTRATION_RESERVATION';
      if (!registry && !reservation && provider.provide !== TENANT_DATABASE && provider.provide !== CONTEXT_DATABASE) continue;
      const original = provider.useFactory;
      const wrap = (value: unknown): object | string => {
        if (reservation) { assert.equal(typeof value, 'string'); assert.ok(typeof value === 'string'); reservations.push(value); return value; }
        assert.ok(typeof value === 'object' && value !== null);
        assert.deepEqual(Reflect.ownKeys(value).sort(), registry
          ? ['onApplicationBootstrap', 'onModuleDestroy', 'register', 'reserve']
          : provider.provide === CONTEXT_DATABASE ? ['query', 'transaction'] : ['transaction']);
        assert.equal(Object.isFrozen(value), true);
        for (const key of Reflect.ownKeys(value)) {
          const descriptor = Object.getOwnPropertyDescriptor(value, key); assert.ok(descriptor);
          assert.equal('value' in descriptor, false); assert.equal(typeof descriptor.get, 'function');
          assert.equal(descriptor.set, undefined); assert.equal(descriptor.configurable, false);
          assert.equal(Reflect.get(value, key), Reflect.get(value, key));
          assert.equal(Reflect.set(value, key, () => undefined), false);
        }
        const proxy = model === 'methods' ? methodProxy(value) : new Proxy(value, {});
        assert.notEqual(proxy, value);
        for (const key of Reflect.ownKeys(value)) {
          assert.equal(Reflect.get(proxy, key), Reflect.get(proxy, key));
          if (model === 'methods') assert.notEqual(Reflect.get(proxy, key), Reflect.get(value, key));
        }
        (registry ? registries : databases).push(proxy);
        return proxy;
      };
      provider.useFactory = (...args: unknown[]) => {
        const value: unknown = Reflect.apply(original, undefined, args);
        return value instanceof Promise ? value.then(wrap) : wrap(value);
      };
      restore.push(() => { provider.useFactory = original; });
    }
  };
  const visit = (input: unknown): void => {
    if (visited.has(input)) return;
    visited.add(input);
    if (typeof input === 'function') {
      providers(reflector.get<Provider[] | undefined>('providers', input) ?? []);
      for (const child of reflector.get<unknown[] | undefined>('imports', input) ?? []) visit(child);
    } else if (typeof input === 'object' && input !== null && 'module' in input && typeof input.module === 'function') {
      visit(input.module);
      if ('providers' in input && Array.isArray(input.providers)) providers(input.providers);
      if ('imports' in input && Array.isArray(input.imports)) for (const child of input.imports) visit(child);
    }
  };
  return { registries, databases, reservations, install: visit, restore: () => { for (const undo of restore.reverse()) undo(); } };
}
async function context(module: Type<unknown>, observed: ReturnType<typeof instrumentation> | false = instrumentation()): Promise<INestApplicationContext> {
  try {
    if (observed) observed.install(module);
    return await bounded(NestFactory.createApplicationContext(module, { logger: false, abortOnError: false }), 'DI bootstrap');
  } finally { if (observed) observed.restore(); }
}
// Invalid JavaScript callers deliberately bypass static checking by Reflect.apply.
// This is not a typed adapter, mock module or claimed static proof of invalid values.
function javascriptRoot(input: unknown): Type<unknown> {
  const configured: unknown = Reflect.apply(TenancyModule.forRootAsync, TenancyModule, [input]);
  const decorator: unknown = Reflect.apply(Module, undefined, [{ imports: [configured] }]);
  if (typeof decorator !== 'function') throw new Error('FIXTURE_MODULE_DECORATOR');
  class JavaScriptCaller {}
  Reflect.apply(decorator, undefined, [JavaScriptCaller]); return JavaScriptCaller;
}
function inert() {
  const directory = mkdtempSync(join(tmpdir(), '012-inert-pool-'));
  // Construction does not open a socket. Even a regression has no external target:
  // the Unix socket directory is fresh/owned and contains no PostgreSQL listener.
  const pool = new pg.Pool({ host: directory, port: 5432, user: 'fixture_app', database: 'fixture',
    password: 'inert-not-a-credential', ssl: false, options: '-c search_path=pg_catalog', max: 1, connectionTimeoutMillis: 150 });
  const state = new HttpState('a'.repeat(32));
  let connects = 0, acquires = 0, ownerEnds = 0, poolErrors = 0;
  pool.on('connect', () => { connects++; }); pool.on('acquire', () => { acquires++; });
  pool.on('error', () => { poolErrors++; });
  const assertInert = () => {
    assert.equal(connects, 0); assert.equal(acquires, 0); assert.equal(pool.totalCount, 0);
    assert.equal(poolErrors, 0);
    assert.equal(pool.waitingCount, 0); assert.equal(pool.ending, false); assert.equal(pool.ended, false);
  };
  return { pool, state, options: state.options(pool), assertInert,
    async dispose() {
      await usingCleanup(async () => { assertInert(); }, async () => {
        await usingCleanup(async () => {
          if (!pool.ending && !pool.ended) { ownerEnds++; await bounded(pool.end(), 'inert Pool owner end'); }
        }, async () => { rmSync(directory, { recursive: true }); });
      });
      assert.equal(ownerEnds, 1); assert.equal(pool.ended, true);
      assert.equal(existsSync(directory), false);
    } };
}
class Consumer { constructor(readonly db: AppDb) {} }
function consumers(configured: DynamicModule) {
  class Infrastructure {}
  Module({ imports: [configured], exports: [TenancyModule] })(Infrastructure);
  const LEFT = Symbol('fixture-left'), RIGHT = Symbol('fixture-right');
  class Left {}
  class Right {}
  Module({ imports: [Infrastructure], providers: [{ provide: LEFT, inject: [TENANT_DATABASE],
    useFactory: (db: AppDb) => new Consumer(db) }], exports: [LEFT] })(Left);
  Module({ imports: [Infrastructure], providers: [{ provide: RIGHT, inject: [TENANT_DATABASE],
    useFactory: (db: AppDb) => new Consumer(db) }], exports: [RIGHT] })(Right);
  return { root: root([Left, Right]), LEFT, RIGHT };
}

for (const mode of ['sync', 'async'] as const) test(`CTX Nest ${mode} token-only/lifecycle/eager gates`, async () => {
  const f = inert(), authorizer = new ContextFixtureAuthorizer(); let app: INestApplicationContext | undefined;
  let eagerCalls = 0;
  class ContextConsumer {
    constructor(readonly db: ContextDb) { contextGate(db, 'TENANT_NEST_NOT_ACTIVE'); eagerCalls++; }
    onModuleInit() { contextGate(this.db, 'TENANT_NEST_NOT_ACTIVE'); eagerCalls++; }
  }
  await usingCleanup(async () => {
    const options = contextOptions(f.pool, authorizer);
    const configured = mode === 'sync' ? TenancyModule.forContext(options)
      : TenancyModule.forContextAsync({ inject: [], useFactory: (): ContextOptions => options });
    app = await context(root([configured], [{ provide: ContextConsumer, inject: [CONTEXT_DATABASE], useFactory: (db: ContextDb) => new ContextConsumer(db) }]));
    assert.equal(eagerCalls, 2);
    const db = app.get<ContextDb>(CONTEXT_DATABASE); assert.equal(app.get<ContextConsumer>(ContextConsumer).db, db);
    assert.throws(() => app!.get(TENANT_DATABASE));
    assert.deepEqual(Object.keys(db), ['transaction', 'query']);
    assert.equal(Object.isFrozen(f.pool), false); assert.equal(Object.isFrozen(authorizer), false);
    await app.close(); app = undefined; contextGate(db, 'TENANT_NEST_CLOSED');
    assert.equal(authorizer.calls, 0); f.assertInert();
  }, () => usingCleanup(async () => { await app?.close(); }, () => f.dispose()));
});

test('CTX Nest async imports/inject factory awaited once and independent application contexts', async () => {
  const f = inert(), authorizer = new ContextFixtureAuthorizer(), entered = deferred<void>(), resume = deferred<void>();
  const POOL = Symbol('CONTEXT_POOL'), AUTH = Symbol('CONTEXT_AUTH'); let calls = 0;
  class Dependencies {}
  Module({ providers: [{ provide: POOL, useValue: f.pool }, { provide: AUTH, useValue: authorizer }], exports: [POOL, AUTH] })(Dependencies);
  const configured = TenancyModule.forContextAsync({ imports: [Dependencies], inject: [POOL, AUTH],
    useFactory: async (pool: pg.Pool, injected: ContextFixtureAuthorizer): Promise<ContextOptions> => {
      calls++; entered.resolve(); await resume.promise; return contextOptions(pool, injected);
    } });
  let first: INestApplicationContext | undefined, second: INestApplicationContext | undefined;
  const building = context(root([configured])); void building.catch(() => {});
  await usingCleanup(async () => {
    await bounded(entered.promise, 'context factory entered'); assert.equal(calls, 1); f.assertInert(); resume.resolve();
    first = await building; second = await context(root([configured])); assert.equal(calls, 2);
    const a = first.get<ContextDb>(CONTEXT_DATABASE), b = second.get<ContextDb>(CONTEXT_DATABASE); assert.notEqual(a, b);
    await first.close(); first = undefined; contextGate(a, 'TENANT_NEST_CLOSED');
    await assert.rejects(b.transaction({ profile: 'identity', principal: {} }, async () => assert.fail('denied')), error =>
      error instanceof Error && 'code' in error && error.code === 'CONTEXT_ACCESS_DENIED');
    assert.equal(authorizer.calls, 1); f.assertInert();
  }, async () => {
    resume.resolve(); first ??= await building.catch(() => undefined);
    await usingCleanup(async () => { await first?.close(); await second?.close(); }, () => f.dispose());
  });
});

const registrationModes = ['legacy-sync', 'legacy-async', 'context-sync', 'context-async'] as const;
type RegistrationMode = typeof registrationModes[number];
function configure(mode: RegistrationMode, f: ReturnType<typeof inert>, different = false): DynamicModule {
  const legacy = different ? { ...f.options, settingKey: 'app.fixture_other' } : f.options;
  const contextual = different ? { ...contextOptions(f.pool), authorizer: { authorize: async () => null } } : contextOptions(f.pool);
  if (mode === 'legacy-sync') return TenancyModule.forRoot(legacy);
  if (mode === 'legacy-async') return TenancyModule.forRootAsync({ inject: [], useFactory: () => legacy });
  if (mode === 'context-sync') return TenancyModule.forContext(contextual);
  return TenancyModule.forContextAsync({ inject: [], useFactory: () => contextual });
}
for (const left of registrationModes) for (const right of registrationModes) {
  if (!left.startsWith('context') && !right.startsWith('context')) continue; // old exhaustive matrix remains below
  for (const different of [false, true]) test(`CTX shared registry forbids ${left}+${right}:different=${different}`, async () => {
    const f = inert(); let app: INestApplicationContext | undefined;
    await usingCleanup(async () => {
      class Left {} class Right {}
      Module({ imports: [configure(left, f)], exports: [TenancyModule] })(Left);
      Module({ imports: [configure(right, f, different)], exports: [TenancyModule] })(Right);
      await assert.rejects(async () => { app = await context(root([Left, Right])); }, error => nestError(error, 'TENANT_NEST_DUPLICATE_REGISTRATION'));
      f.assertInert();
    }, () => usingCleanup(async () => { await app?.close(); }, () => f.dispose()));
  });
}

function invoke(target: object, key: string, ...args: unknown[]): unknown {
  const method: unknown = Reflect.get(target, key);
  assert.equal(typeof method, 'function');
  assert.ok(typeof method === 'function');
  return Reflect.apply(method, target, args);
}

for (const model of ['methods', 'forward'] as const) for (const mode of registrationModes) test(`018 proxy ${model} ${mode}: capability absent, reexport and contexts independent after close/failure`, async () => {
  const f = inert(), first = instrumentation(model), second = instrumentation(model);
  let a: INestApplicationContext | undefined, b: INestApplicationContext | undefined;
  await usingCleanup(async () => {
    const configured = configure(mode, f);
    assert.equal(configured.providers?.length, 3); // marker + primitive reservation + database, no claim/options
    assert.deepEqual(configured.exports, [mode.startsWith('context') ? CONTEXT_DATABASE : TENANT_DATABASE]);
    class Infrastructure {} class Left {} class Right {}
    Module({ imports: [configured], exports: [TenancyModule] })(Infrastructure);
    Module({ imports: [Infrastructure] })(Left); Module({ imports: [Infrastructure] })(Right);
    const graph = root([Left, Right]), token = mode.startsWith('context') ? CONTEXT_DATABASE : TENANT_DATABASE;
    a = await context(graph, first); b = await context(graph, second);
    assert.equal(first.registries.length, 1); assert.equal(second.registries.length, 1);
    assert.equal(first.reservations.length, 1); assert.equal(second.reservations.length, 1);
    assert.equal(first.databases.length, 1); assert.equal(second.databases.length, 1);
    const dbA = a.get<AppDb | ContextDb>(token), dbB = b.get<AppDb | ContextDb>(token);
    assert.equal(dbA, first.databases[0]); assert.equal(dbB, second.databases[0]); assert.notEqual(dbA, dbB);
    const registry = first.registries[0]; assert.ok(registry);
    assert.equal(Reflect.has(registry, 'bind'), false); assert.equal(Reflect.has(registry, 'assertClaim'), false);
    const marker = configured.providers?.find(p => typeof p === 'object' && 'useValue' in p);
    assert.ok(marker && typeof marker === 'object' && 'useValue' in marker && typeof marker.useValue === 'string');
    // Receiver/fields cannot authenticate a second registration. The original
    // arrow acts on A even when forwarded with B as receiver.
    const register: unknown = Reflect.get(registry, 'register'); assert.ok(typeof register === 'function');
    assert.throws(() => Reflect.apply(register, second.registries[0], [marker.useValue]), error => nestError(error, 'TENANT_NEST_BINDING_INVALID'));
    if (mode.startsWith('context')) contextGate(a.get<ContextDb>(token), 'TENANT_NEST_NOT_ACTIVE');
    else assertGate(a.get<AppDb>(token), { tenantId: 'A', principal: {} }, 'TENANT_NEST_NOT_ACTIVE');
    await a.close(); a = undefined;
    assert.throws(() => invoke(dbA, 'transaction', {}, async () => assert.fail('closed callback')), error => nestError(error, 'TENANT_NEST_CLOSED'));
    if (mode.startsWith('context')) {
      await assert.rejects(b.get<ContextDb>(token).transaction({ profile: 'identity', principal: {} }, async () => assert.fail('denied')),
        error => error instanceof Error && 'code' in error && error.code === 'CONTEXT_ACCESS_DENIED');
    } else {
      await assert.rejects(b.get<AppDb>(token).transaction({ tenantId: 'A', principal: {} }, async () => assert.fail('denied')),
        error => error instanceof Error && 'code' in error && error.code === 'TENANT_ACCESS_DENIED');
      assert.equal(f.state.authorizations, 1);
    }
    assert.throws(() => invoke(registry, 'register', marker.useValue), error => nestError(error, 'TENANT_NEST_BINDING_INVALID'));
    f.assertInert();
  }, () => usingCleanup(async () => { await a?.close(); await b?.close(); }, () => f.dispose()));
});

for (const attempt of ['same-marker', 'different-marker', 'shape', 'forwarder'] as const) test(`018 registration negative ${attempt}`, async () => {
  const f = inert(), observed = instrumentation(); let app: INestApplicationContext | undefined;
  await usingCleanup(async () => {
    const configured = TenancyModule.forRoot(f.options);
    app = await context(root([configured]), observed);
    const registry = observed.registries[0]; assert.ok(registry);
    const marker = configured.providers?.find(p => typeof p === 'object' && 'useValue' in p);
    assert.ok(marker && typeof marker === 'object' && 'useValue' in marker);
    const fake = { registry, marker: marker.useValue, bind: () => assert.fail('fake binding invoked') };
    const candidate = attempt === 'same-marker' ? marker.useValue : attempt === 'different-marker' ? 'copied-foreign-marker'
      : attempt === 'shape' ? fake : new Proxy(fake, {});
    assert.throws(() => invoke(registry, 'register', candidate), error => nestError(error, 'TENANT_NEST_BINDING_INVALID'));
    assertGate(app.get<AppDb>(TENANT_DATABASE), { tenantId: 'A', principal: f.state.principalA }, 'TENANT_NEST_NOT_ACTIVE');
    assert.throws(() => invoke(registry, 'onApplicationBootstrap'), error => nestError(error, 'TENANT_NEST_BOOTSTRAP_INCOMPLETE'));
    assert.throws(() => invoke(registry, 'register', marker.useValue), error => nestError(error, 'TENANT_NEST_BINDING_INVALID'));
    assert.equal(f.state.authorizations, 0); f.assertInert();
  }, () => usingCleanup(async () => { await app?.close(); }, () => f.dispose()));
});

/** Direct private state-machine tests use the real factory via module metadata,
 * not a public test export, permissive registry replacement or a fake DB.
 */
function privateRegistry(configured: DynamicModule): object {
  const module = configured.imports?.[0]; assert.ok(typeof module === 'function');
  const providers = new Reflector().get<Provider[]>('providers', module);
  const provider = providers.find(p => isFactory(p) && typeof p.provide === 'symbol' && p.provide.description === 'TENANT_REGISTRATION_REGISTRY');
  assert.ok(provider && isFactory(provider));
  const value: unknown = Reflect.apply(provider.useFactory, undefined, []);
  assert.ok(typeof value === 'object' && value !== null);
  return new Proxy(value, {});
}

for (const phase of ['unreserved', 'reserved', 'issued'] as const) {
  for (const candidate of ['marker', 'foreign', 'shape', 'forwarder'] as const) {
    if (phase === 'reserved' && candidate === 'marker') continue; // legitimate first issuance, tested below
    test(`018 pre-bind ${phase} rejects ${candidate}`, async () => {
      const f = inert(), registry = privateRegistry(TenancyModule.forRoot(f.options));
      await usingCleanup(async () => {
        const marker = '018-owned-marker';
        if (phase !== 'unreserved') assert.equal(invoke(registry, 'reserve', marker), marker);
        const binding = phase === 'issued' ? invoke(registry, 'register', marker) : undefined;
        const fake = { registry, marker };
        const value = candidate === 'marker' ? marker : candidate === 'foreign' ? '018-other-marker'
          : candidate === 'shape' ? fake : new Proxy(fake, {});
        assert.throws(() => invoke(registry, 'register', value), error => nestError(error, 'TENANT_NEST_BINDING_INVALID'));
        if (binding !== undefined) {
          assert.ok(typeof binding === 'object' && binding !== null);
          assert.throws(() => invoke(binding, 'bind'), error => nestError(error, 'TENANT_NEST_BINDING_INVALID'));
          assert.throws(() => invoke(binding, 'assertActive'), error => nestError(error, 'TENANT_NEST_NOT_ACTIVE'));
        }
        assert.throws(() => invoke(registry, 'onApplicationBootstrap'), error => nestError(error, 'TENANT_NEST_BOOTSTRAP_INCOMPLETE'));
        assert.throws(() => invoke(registry, 'reserve', marker), error => nestError(error, 'TENANT_NEST_BINDING_INVALID'));
        assert.equal(f.state.authorizations, 0); f.assertInert();
      }, () => usingCleanup(async () => { invoke(registry, 'onModuleDestroy'); }, () => f.dispose()));
    });
  }
}

test('018 same-marker reservation is idempotent before/after issuance and binding, but not reopening', async () => {
  const f = inert(), registry = privateRegistry(TenancyModule.forRoot(f.options)), marker = '018-owned-marker';
  await usingCleanup(async () => {
    assert.equal(invoke(registry, 'reserve', marker), marker);
    assert.equal(invoke(registry, 'reserve', marker), marker);
    const binding = invoke(registry, 'register', marker); assert.ok(typeof binding === 'object' && binding !== null);
    assert.equal(invoke(registry, 'reserve', marker), marker); invoke(binding, 'assertPending');
    invoke(binding, 'bind');
    assert.equal(invoke(registry, 'reserve', marker), marker); invoke(registry, 'onApplicationBootstrap');
    assert.equal(invoke(registry, 'reserve', marker), marker); invoke(binding, 'assertActive');
    invoke(registry, 'onModuleDestroy'); invoke(binding, 'fail');
    assert.throws(() => invoke(binding, 'assertActive'), error => nestError(error, 'TENANT_NEST_CLOSED'));
    assert.throws(() => invoke(registry, 'reserve', marker), error => nestError(error, 'TENANT_NEST_BINDING_INVALID'));
    assert.throws(() => invoke(registry, 'register', marker), error => nestError(error, 'TENANT_NEST_BINDING_INVALID'));
    assert.equal(f.state.authorizations, 0); f.assertInert();
  }, () => usingCleanup(async () => { invoke(registry, 'onModuleDestroy'); }, () => f.dispose()));
});

for (const mode of ['legacy-async', 'context-async'] as const) for (const interrupt of ['failure', 'close'] as const) {
  test(`018 pending ${mode} interrupted by ${interrupt} cannot bind after await`, async () => {
    const f = inert(), observed = instrumentation(), entered = deferred<void>(), resume = deferred<void>();
    let app: INestApplicationContext | undefined;
    const configured = mode === 'legacy-async'
      ? TenancyModule.forRootAsync({ inject: [], useFactory: async () => { entered.resolve(); await resume.promise; return f.options; } })
      : TenancyModule.forContextAsync({ inject: [], useFactory: async () => { entered.resolve(); await resume.promise; return contextOptions(f.pool); } });
    const building = context(root([configured]), observed); void building.catch(() => {});
    await usingCleanup(async () => {
      await bounded(entered.promise, '018 factory entered');
      const registry = observed.registries[0]; assert.ok(registry);
      if (interrupt === 'close') invoke(registry, 'onModuleDestroy');
      else assert.throws(() => invoke(registry, 'reserve', 'foreign-marker'), error => nestError(error, 'TENANT_NEST_DUPLICATE_REGISTRATION'));
      resume.resolve();
      await assert.rejects(building, error => nestError(error, 'TENANT_NEST_BINDING_INVALID'));
      assert.equal(observed.databases.length, 0); f.assertInert();
    }, async () => {
      resume.resolve(); app = await building.catch(() => undefined);
      await usingCleanup(async () => { await app?.close(); }, () => f.dispose());
    });
  });
}

const scopeCompanions = [
  { kind: 'none' },
  { kind: 'default', mode: 'legacy-sync' }, { kind: 'default', mode: 'legacy-async' },
  { kind: 'default', mode: 'context-sync' }, { kind: 'default', mode: 'context-async' },
  { kind: 'request', mode: 'legacy-async' }, { kind: 'request', mode: 'context-async' },
] as const;
for (const mode of ['legacy-async', 'context-async'] as const) {
  for (const companion of scopeCompanions) for (const reverse of [false, true]) for (const proxied of [false, true]) {
    test(`018 eager presence ${mode} request + ${companion.kind}:${'mode' in companion ? companion.mode : 'none'}:reverse=${reverse}:proxied=${proxied}`, async () => {
      const f = inert(); let app: INestApplicationContext | undefined, calls = 0;
      const AUTH = Symbol('018-request-authorizer'); class RequestDependency {}
      Module({ providers: [{ provide: AUTH, scope: Scope.REQUEST, useFactory: () => f.state.authorizer }], exports: [AUTH] })(RequestDependency);
      const requestModule = (requestMode: 'legacy-async' | 'context-async') => requestMode === 'legacy-async'
        ? TenancyModule.forRootAsync({ imports: [RequestDependency], inject: [AUTH], useFactory: (_auth: TenantAuthorizer) => { calls++; return f.options; } })
        : TenancyModule.forContextAsync({ imports: [RequestDependency], inject: [AUTH], useFactory: (_auth: TenantAuthorizer) => { calls++; return contextOptions(f.pool); } });
      await usingCleanup(async () => {
        const imports = [requestModule(mode)];
        if (companion.kind !== 'none') imports.push(companion.kind === 'request' ? requestModule(companion.mode) : configure(companion.mode, f));
        if (reverse) imports.reverse();
        await assert.rejects(async () => { app = await context(root(imports), proxied ? instrumentation() : false); }, error => nestError(error,
          companion.kind === 'none' ? 'TENANT_NEST_BOOTSTRAP_INCOMPLETE' : 'TENANT_NEST_DUPLICATE_REGISTRATION'));
        assert.equal(calls, 0); assert.equal(f.state.authorizations, 0); f.assertInert();
      }, () => usingCleanup(async () => { await app?.close(); }, () => f.dispose()));
    });
  }
}

for (const variant of ['throw', 'reject', 'missing-context', 'null'] as const) test(`CTX Nest async invalid factory ${variant} has no acquire/end`, async () => {
  const f = inert(); let app: INestApplicationContext | undefined;
  const useFactory = () => {
    if (variant === 'throw') throw new Error(CANARY);
    if (variant === 'reject') return Promise.reject(new Error(CANARY));
    if (variant === 'null') return null;
    const { context: _context, ...missing } = contextOptions(f.pool); return missing;
  };
  await usingCleanup(async () => {
    const configured: unknown = Reflect.apply(TenancyModule.forContextAsync, TenancyModule, [{ inject: [], useFactory }]);
    assert.ok(typeof configured === 'object' && configured !== null);
    class Invalid {}
    const decorator: unknown = Reflect.apply(Module, undefined, [{ imports: [configured] }]); assert.ok(typeof decorator === 'function');
    Reflect.apply(decorator, undefined, [Invalid]);
    const expected = variant === 'throw' || variant === 'reject' ? 'TENANT_NEST_FACTORY_FAILED' : 'TENANT_NEST_CONFIG_INVALID';
    await assert.rejects(async () => { app = await context(Invalid); }, error => nestError(error, expected));
    f.assertInert();
  }, () => usingCleanup(async () => { await app?.close(); }, () => f.dispose()));
});

test('DI-01/sync-lifecycle: exported executor identity; Pool remains consumer-owned', async () => {
  const f = inert(); let app: INestApplicationContext | undefined;
  const frozenBefore = [Object.isFrozen(f.pool), Object.isFrozen(relations), Object.isFrozen(f.state.authorizer)];
  await usingCleanup(async () => {
    const graph = consumers(TenancyModule.forRoot(f.options)); app = await context(graph.root);
    const left = app.get<Consumer>(graph.LEFT), right = app.get<Consumer>(graph.RIGHT);
    assert.equal(left.db, right.db); assert.equal(typeof left.db.transaction, 'function');
    assert.deepEqual(Object.keys(left.db).filter(key => key !== 'transaction'), []);
    for (const key of ['pool', 'client', 'run', 'withoutTenant', 'scope', 'delegate']) assert.equal(Reflect.has(left.db, key), false);
    assert.equal(typeof TENANT_DATABASE, 'symbol'); assert.equal(Symbol.keyFor(TENANT_DATABASE), undefined);
    assert.deepEqual([Object.isFrozen(f.pool), Object.isFrozen(relations), Object.isFrozen(f.state.authorizer)], frozenBefore);
    await app.close(); app = undefined;
    assertGate(left.db, { tenantId: 'A', principal: f.state.principalA }, 'TENANT_NEST_CLOSED');
    f.assertInert();
  }, () => usingCleanup(async () => { await app?.close(); }, () => f.dispose()));
});

test('DI-01/async-awaited-once: imports/inject tuple, pending factory and dependent consumer', async () => {
  const f = inert(), entered = deferred<void>(), release = deferred<void>();
  const POOL = Symbol('fixture-pool'), AUTH = Symbol('fixture-authorizer');
  let factoryCalls = 0, consumerCalls = 0;
  class Dependencies {}
  Module({ providers: [{ provide: POOL, useValue: f.pool }, { provide: AUTH, useValue: f.state.authorizer }], exports: [POOL, AUTH] })(Dependencies);
  const configured = TenancyModule.forRootAsync({ imports: [Dependencies], inject: [POOL, AUTH],
    useFactory: async (pool: pg.Pool, authorizer: TenantAuthorizer): Promise<AppOptions> => {
      factoryCalls++; entered.resolve(); await release.promise; return { ...f.options, pool, authorizer };
    } });
  let app: INestApplicationContext | undefined;
  const building = context(root([configured], [{ provide: Consumer, inject: [TENANT_DATABASE],
    useFactory: (db: AppDb) => { consumerCalls++; return new Consumer(db); } }]));
  // Observe rejection immediately while retaining the original bootstrap Promise.
  void building.catch(() => {});
  await usingCleanup(async () => {
    await bounded(entered.promise, 'async factory entered'); await turn();
    assert.equal(factoryCalls, 1); assert.equal(consumerCalls, 0); f.assertInert();
    release.resolve(); app = await building; assert.equal(consumerCalls, 1);
    assert.equal(app.get<Consumer>(Consumer).db, app.get<AppDb>(TENANT_DATABASE));
    f.assertInert();
  }, async () => {
    release.resolve();
    await usingCleanup(async () => { app ??= await building.catch(() => undefined); await app?.close(); }, () => f.dispose());
  });
});

for (const mode of ['sync-sync', 'sync-async', 'async-async'] as const) {
  for (const different of [false, true]) for (const reverse of [false, true]) {
    test(`DI-01/duplicate:${mode}:different=${different}:reverse=${reverse}`, async () => {
      const f = inert(); let returned: INestApplicationContext | undefined;
      await usingCleanup(async () => {
        const second = different ? { ...f.options, settingKey: 'app.fixture_tenant' } : f.options;
        const asyncModule = (options: AppOptions) => TenancyModule.forRootAsync({ inject: [], useFactory: (): AppOptions => options });
        const one = mode === 'async-async' ? asyncModule(f.options) : TenancyModule.forRoot(f.options);
        const two = mode === 'sync-sync' ? TenancyModule.forRoot(second) : asyncModule(second);
        class A {} class B {}
        Module({ imports: [one], exports: [TenancyModule] })(A); Module({ imports: [two], exports: [TenancyModule] })(B);
        await assert.rejects(async () => { returned = await context(root(reverse ? [B, A] : [A, B])); }, error => nestError(error, 'TENANT_NEST_DUPLICATE_REGISTRATION'));
        assert.equal(returned, undefined); f.assertInert(); assert.equal(f.state.authorizations, 0);
      }, () => usingCleanup(async () => { await returned?.close(); }, () => f.dispose()));
    });
  }
}

test('DI-01/same-object-reexport-dedup: two branches resolve identical executor', async () => {
  const f = inert(); let app: INestApplicationContext | undefined;
  await usingCleanup(async () => {
    const configured = TenancyModule.forRoot(f.options), graph = consumers(configured);
    app = await context(graph.root); assert.equal(app.get<Consumer>(graph.LEFT).db, app.get<Consumer>(graph.RIGHT).db);
    f.assertInert();
  }, () => usingCleanup(async () => { await app?.close(); }, () => f.dispose()));
});

test('DI-02/same-object-two-contexts: factory once per context, independent delegates and close gates', async () => {
  const f = inert(); let first: INestApplicationContext | undefined, second: INestApplicationContext | undefined;
  let calls = 0;
  await usingCleanup(async () => {
    const configured = TenancyModule.forRootAsync({ inject: [], useFactory: (): AppOptions => { calls++; return f.options; } });
    const graph = consumers(configured); first = await context(graph.root); second = await context(graph.root);
    const a = first.get<Consumer>(graph.LEFT).db, b = second.get<Consumer>(graph.LEFT).db;
    assert.notEqual(a, b); assert.equal(calls, 2);
    await first.close(); first = undefined;
    assertGate(a, { tenantId: 'A', principal: f.state.principalA }, 'TENANT_NEST_CLOSED');
    // Functional ALS independence and second-context SQL remain in the explicit PG lane.
    assert.equal(second.get<Consumer>(graph.LEFT).db, b); f.assertInert();
  }, () => usingCleanup(
    () => usingCleanup(async () => { await first?.close(); }, async () => { await second?.close(); }),
    () => f.dispose(),
  ));
});

test('DI-01/eager-constructor-and-onModuleInit: reject without waiting for bootstrap or touching DB', async () => {
  const f = inert(); let app: INestApplicationContext | undefined;
  let rejected = 0;
  const attempt = (db: AppDb) => {
    assertGate(db, { tenantId: 'A', principal: f.state.principalA }, 'TENANT_NEST_NOT_ACTIVE'); rejected++;
  };
  class Eager {
    constructor(readonly db: AppDb) { attempt(db); }
    onModuleInit() { attempt(this.db); }
  }
  await usingCleanup(async () => {
    app = await context(root([TenancyModule.forRoot(f.options)], [{ provide: Eager, inject: [TENANT_DATABASE], useFactory: (db: AppDb) => new Eager(db) }]));
    assert.equal(rejected, 2);
    f.assertInert(); assert.equal(f.state.authorizations, 0);
  }, () => usingCleanup(async () => { await app?.close(); }, () => f.dispose()));
});

for (const variant of ['throw', 'reject', 'null', 'missing-authorizer'] as const) {
  test(`DI-01/factory-invalid:${variant}: real JS caller rejected, no permissive default`, async () => {
    const f = inert(); let app: INestApplicationContext | undefined;
    const useFactory = () => {
      if (variant === 'throw') throw new Error(CANARY);
      if (variant === 'reject') return Promise.reject(new Error(CANARY));
      if (variant === 'null') return null;
      const { authorizer: _authorizer, ...missing } = f.options; return missing;
    };
    await usingCleanup(async () => {
      const expected = variant === 'throw' || variant === 'reject' ? 'TENANT_NEST_FACTORY_FAILED' : 'TENANT_NEST_CONFIG_INVALID';
      await assert.rejects(async () => { app = await context(javascriptRoot({ inject: [], useFactory })); }, error => nestError(error, expected));
      f.assertInert(); assert.equal(f.state.authorizations, 0);
    }, () => usingCleanup(async () => { await app?.close(); }, () => f.dispose()));
  });
}

test('DI-01/missing-provider: Nest rejection precedes factory', async () => {
  const f = inert(); let app: INestApplicationContext | undefined, calls = 0;
  await usingCleanup(async () => {
    const configured = TenancyModule.forRootAsync({ inject: [Symbol('missing-owned-dependency')],
      useFactory: (pool: pg.Pool): AppOptions => { calls++; return { ...f.options, pool }; } });
    await assert.rejects(async () => { app = await context(root([configured])); }, error => error instanceof Error && error.constructor.name === 'UnknownDependenciesException');
    assert.equal(calls, 0); f.assertInert();
  }, () => usingCleanup(async () => { await app?.close(); }, () => f.dispose()));
});

test('DI-01/request-scope-without-eager-binding: bootstrap refuses unresolved registration', async () => {
  const f = inert(); let app: INestApplicationContext | undefined, calls = 0;
  const AUTH = Symbol('request-scoped-authorizer'); class RequestDependency {}
  Module({ providers: [{ provide: AUTH, scope: Scope.REQUEST, useFactory: (): TenantAuthorizer => f.state.authorizer }], exports: [AUTH] })(RequestDependency);
  await usingCleanup(async () => {
    const configured = TenancyModule.forRootAsync({ imports: [RequestDependency], inject: [AUTH],
      useFactory: (authorizer: TenantAuthorizer): AppOptions => { calls++; return { ...f.options, authorizer }; } });
    await assert.rejects(async () => { app = await context(root([configured])); }, error => nestError(error, 'TENANT_NEST_BOOTSTRAP_INCOMPLETE'));
    assert.equal(calls, 0); f.assertInert();
  }, () => usingCleanup(async () => { await app?.close(); }, () => f.dispose()));
});

for (const selector of ['missing-factory', 'useClass-undefined', 'useExisting', 'unknownSelector'] as const) {
  test(`DI-01/selector:${selector}: exact factory-only subset at runtime`, async () => {
    const f = inert();
    const valid = { inject: [], useFactory: (): AppOptions => f.options };
    const invalid = selector === 'missing-factory' ? { inject: [] }
      : selector === 'useClass-undefined' ? { ...valid, useClass: undefined }
        : selector === 'useExisting' ? { ...valid, useExisting: Symbol('foreign-selector') } : { ...valid, unknownSelector: true };
    await usingCleanup(async () => {
      assert.throws(() => Reflect.apply(TenancyModule.forRootAsync, TenancyModule, [invalid]), error => nestError(error, 'TENANT_NEST_CONFIG_INVALID')); f.assertInert();
    }, () => f.dispose());
  });
}

test('DI-01/later-bootstrap-failure: no whole-application atomicity claim', async () => {
  const f = inert(); let app: INestApplicationContext | undefined; const reached = deferred<void>();
  class Later { onApplicationBootstrap() { reached.resolve(); throw new Error('APPLICATION_LATE_HOOK'); } }
  await usingCleanup(async () => {
    await assert.rejects(async () => { app = await context(root([TenancyModule.forRoot(f.options)], [Later])); }, /APPLICATION_LATE_HOOK/);
    await bounded(reached.promise, 'application later hook'); f.assertInert();
    // No SQL is attempted here: gate activation before a later hook is not a promise
    // that every app bootstrap will complete atomically. No private registry access.
  }, () => usingCleanup(async () => { await app?.close(); }, () => f.dispose()));
});

test('HARNESS-012.cleanup preserves primary plus cleanup identities, including throw undefined', async () => {
  const primary = new Error('OWNED_PRIMARY'), cleanup = new Error('OWNED_CLEANUP');
  await assert.rejects(usingCleanup(async () => { throw primary; }, async () => { throw cleanup; }), error => {
    assert.ok(error instanceof AggregateError); assert.deepEqual(error.errors, [primary, cleanup]); return true;
  });
  await assert.rejects(usingCleanup(async () => { throw undefined; }, async () => { throw cleanup; }), error => {
    assert.ok(error instanceof AggregateError); assert.deepEqual(error.errors, [undefined, cleanup]); return true;
  });
});
