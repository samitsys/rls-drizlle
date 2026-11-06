// STAGED012. Real Nest DI + real inert Pool; no SQL/probe sentinel executor.
import 'reflect-metadata';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setImmediate as turn } from 'node:timers/promises';
import { Module, Scope } from '@nestjs/common';
import type { DynamicModule, INestApplicationContext, ModuleMetadata, Provider, Type } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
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
async function context(module: Type<unknown>): Promise<INestApplicationContext> {
  return bounded(NestFactory.createApplicationContext(module, { logger: false, abortOnError: false }), 'DI bootstrap');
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
    assert.deepEqual(Object.keys(db), ['transaction']);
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
for (const left of registrationModes) for (const right of registrationModes) {
  if (!left.startsWith('context') && !right.startsWith('context')) continue; // old exhaustive matrix remains below
  test(`CTX shared registry forbids ${left}+${right}`, async () => {
    const f = inert(); let app: INestApplicationContext | undefined;
    const configure = (mode: typeof registrationModes[number]) => {
      if (mode === 'legacy-sync') return TenancyModule.forRoot(f.options);
      if (mode === 'legacy-async') return TenancyModule.forRootAsync({ inject: [], useFactory: () => f.options });
      if (mode === 'context-sync') return TenancyModule.forContext(contextOptions(f.pool));
      return TenancyModule.forContextAsync({ inject: [], useFactory: () => contextOptions(f.pool) });
    };
    await usingCleanup(async () => {
      class Left {} class Right {}
      Module({ imports: [configure(left)], exports: [TenancyModule] })(Left);
      Module({ imports: [configure(right)], exports: [TenancyModule] })(Right);
      await assert.rejects(async () => { app = await context(root([Left, Right])); }, error => nestError(error, 'TENANT_NEST_DUPLICATE_REGISTRATION'));
      f.assertInert();
    }, () => usingCleanup(async () => { await app?.close(); }, () => f.dispose()));
  });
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
