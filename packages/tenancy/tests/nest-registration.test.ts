// Test-only alternative driver. No fake adapter or arbitrary factory is publicly shipped.
import 'reflect-metadata';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Module, Scope } from '@nestjs/common';
import type { DynamicModule, INestApplicationContext, Provider } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import pg from 'pg';
import { TenancyModule } from '../src/nest/index.js';
import { captureRecord } from '../src/context/config.js';
import { asyncRegistration, NestTenancyError, syncRegistration } from '../src/nest/registration.js';
import type { RegistrationBinding } from '../src/nest/registration.js';
import { fixtureContext, ContextFixtureAuthorizer } from './support/context-fixture.js';
import { contextRelations } from './support/context-test-schema.js';
import { bounded, nestError, relations, usingCleanup } from './support/nest-http-app.js';

const FAKE = Symbol('022_TEST_ONLY_ALTERNATIVE_DRIVER');
interface Resource { label: string; }
interface Options { readonly resource: Resource; }
interface FakeDatabase { run<T>(work: (resource: Resource) => Promise<T>): Promise<T>; }
const capture = (input: Options): Options => {
  const fields = captureRecord(input, 'TENANT_CONFIG_INVALID', ['resource'], ['resource']);
  if (typeof fields.resource !== 'object' || fields.resource === null) throw new NestTenancyError('TENANT_NEST_CONFIG_INVALID');
  // Resource is opaque. The registration helper never clones/freezes it.
  return Object.freeze({ resource: fields.resource as Resource });
};
const create = (options: Options, binding: RegistrationBinding): FakeDatabase => {
  const run: FakeDatabase['run'] = work => { binding.assertActive(); return work(options.resource); };
  return Object.freeze({ get run() { return run; } });
};
class AlternativeDriverModule {}
Module({})(AlternativeDriverModule);
function alternative(mode: 'sync' | 'async' | 'request' | 'transient', resource: Resource, count = () => {}): DynamicModule {
  if (mode === 'sync') return syncRegistration(AlternativeDriverModule, { resource }, capture, (o, binding) => { count(); return create(o, binding); }, FAKE);
  const RESOURCE = Symbol('022_TEST_RESOURCE'); class Dependencies {}
  Module({ providers: [{ provide: RESOURCE, scope: mode === 'request' ? Scope.REQUEST : mode === 'transient' ? Scope.TRANSIENT : Scope.DEFAULT,
    useFactory: () => resource }], exports: [RESOURCE] })(Dependencies);
  return asyncRegistration<Options, [Resource], FakeDatabase>(AlternativeDriverModule,
    { imports: [Dependencies], inject: [RESOURCE], useFactory: async (r: Resource) => { count(); return { resource: r }; } }, capture, create, FAKE);
}
function root(imports: DynamicModule[], providers: Provider[] = []) {
  class Root {} Module({ imports, providers })(Root); return Root;
}
const open = (module: ReturnType<typeof root>) => bounded(NestFactory.createApplicationContext(module, { logger: false, abortOnError: false }), '022 registration bootstrap');
function inert() {
  const directory = mkdtempSync(join(tmpdir(), '022-registration-'));
  const pool = new pg.Pool({ host: directory, port: 5432, user: 'fixture_app', password: 'inert-not-a-credential', database: 'fixture', ssl: false, max: 1, connectionTimeoutMillis: 100 });
  let acquire = 0; pool.on('acquire', () => { acquire++; });
  const authorizer = { authorize: async () => null };
  const legacy = { pool, authorizer, relations, tenantIdType: 'text' as const, settingKey: 'app.tenant_id' };
  const contextual = { pool, authorizer: new ContextFixtureAuthorizer(), relations: contextRelations, context: fixtureContext };
  return { pool, legacy, contextual, async close() {
    await usingCleanup(async () => { assert.equal(acquire, 0); assert.equal(pool.totalCount, 0); assert.equal(pool.waitingCount, 0); await pool.end(); },
      async () => { rmSync(directory, { recursive: true }); assert.equal(existsSync(directory), false); });
  } };
}

for (const mode of ['sync', 'async', 'transient'] as const) test(`022 private seam ${mode}: concrete factory, accessors/proxy, eager refusal, reexport and two applications`, async () => {
  const resource = { label: 'opaque' }; let factories = 0, eager = 0;
  const configured = alternative(mode, resource, () => { factories++; });
  assert.equal(configured.module, AlternativeDriverModule); assert.equal(configured.providers?.length, 3); assert.deepEqual(configured.exports, [FAKE]);
  let first: INestApplicationContext | undefined, second: INestApplicationContext | undefined;
  const EAGER = Symbol('022_EAGER');
  const graph = root([configured], [{ provide: EAGER, inject: [FAKE], useFactory: (db: FakeDatabase) => {
    eager++; assert.throws(() => db.run(async () => 1), e => nestError(e, 'TENANT_NEST_NOT_ACTIVE')); return db;
  } }]);
  await usingCleanup(async () => {
    first = await open(graph); second = await open(graph);
    assert.equal(factories, 2); assert.equal(eager, 2);
    const a = first.get<FakeDatabase>(FAKE), b = second.get<FakeDatabase>(FAKE);
    assert.notEqual(a, b); assert.equal(first.get<FakeDatabase>(EAGER), a); assert.equal(a.run, a.run);
    assert.equal(Object.isFrozen(a), true); assert.equal(Object.isFrozen(resource), false);
    const descriptor = Object.getOwnPropertyDescriptor(a, 'run'); assert.ok(descriptor); assert.equal('value' in descriptor, false); assert.equal(descriptor.set, undefined);
    const proxy = new Proxy(a, { get(target, key, receiver): unknown {
      const method: unknown = Reflect.get(target, key, receiver);
      return typeof method === 'function' ? (...args: unknown[]) => Reflect.apply(method, receiver, args) : method;
    } });
    const pending = Promise.resolve({ count: 22 });
    const observed = proxy.run(async r => { assert.equal(r, resource); return pending; });
    assert.equal(observed instanceof Promise, true); assert.deepEqual(await observed, { count: 22 });
    assert.equal(a.run(() => pending), pending);
    resource.label = 'changed'; assert.equal(await proxy.run(async r => r.label), 'changed');
    await first.close(); first = undefined;
    assert.throws(() => proxy.run(async () => 1), e => nestError(e, 'TENANT_NEST_CLOSED'));
    assert.equal(await b.run(async () => 22), 22);
  }, async () => { await first?.close(); await second?.close(); });
});

test('022 alternative seam: reexport of one configuration is not another registration', async () => {
  const configured = alternative('sync', { label: 'owned' }); class Infrastructure {} class Left {} class Right {}
  Module({ imports: [configured], exports: [AlternativeDriverModule] })(Infrastructure);
  Module({ imports: [Infrastructure], exports: [Infrastructure] })(Left); Module({ imports: [Infrastructure], exports: [Infrastructure] })(Right);
  class Root {} Module({ imports: [Left, Right] })(Root);
  let app: INestApplicationContext | undefined;
  try { app = await open(Root); assert.equal(await app.get<FakeDatabase>(FAKE).run(async r => r.label), 'owned'); }
  finally { await app?.close(); }
});

for (const pgMode of ['legacy-sync', 'legacy-async', 'context-sync', 'context-async'] as const) {
  for (const otherMode of ['sync', 'async', 'request', 'transient'] as const) for (const reverse of [false, true]) {
    test(`022 shared registry mixed drivers ${pgMode}/${otherMode}/reverse=${reverse}: eager duplicate`, async () => {
      const fixture = inert(); let app: INestApplicationContext | undefined;
      const pgModule = pgMode === 'legacy-sync' ? TenancyModule.forRoot(fixture.legacy)
        : pgMode === 'legacy-async' ? TenancyModule.forRootAsync({ inject: [], useFactory: () => fixture.legacy })
          : pgMode === 'context-sync' ? TenancyModule.forContext(fixture.contextual)
            : TenancyModule.forContextAsync({ inject: [], useFactory: () => fixture.contextual });
      const imports = [pgModule, alternative(otherMode, { label: 'other' })]; if (reverse) imports.reverse();
      await usingCleanup(async () => {
        await assert.rejects(async () => { app = await open(root(imports)); }, e => nestError(e, 'TENANT_NEST_DUPLICATE_REGISTRATION'));
      }, () => usingCleanup(async () => { await app?.close(); }, () => fixture.close()));
    });
  }
}
test('022 alternative request dependency alone fails bootstrap before user factory; mixed request registrations duplicate eagerly', async () => {
  let factories = 0;
  for (const duplicates of [false, true]) {
    let app: INestApplicationContext | undefined;
    const imports = [alternative('request', { label: 'one' }, () => { factories++; })];
    if (duplicates) imports.push(alternative('request', { label: 'two' }, () => { factories++; }));
    try { await assert.rejects(async () => { app = await open(root(imports)); }, e => nestError(e, duplicates ? 'TENANT_NEST_DUPLICATE_REGISTRATION' : 'TENANT_NEST_BOOTSTRAP_INCOMPLETE')); }
    finally { await app?.close(); }
  }
  assert.equal(factories, 0);
});

for (const mode of ['legacy', 'context'] as const) for (const scope of [Scope.REQUEST, Scope.TRANSIENT]) for (const reverse of [false, true]) {
  test(`022 private seam: scoped pg ${mode}/${scope} and alternative driver still share eager registry reverse=${reverse}`, async () => {
    const fixture = inert(); let app: INestApplicationContext | undefined;
    const DEPENDENCY = Symbol('022_SCOPED_PG_DEPENDENCY'); class Dependencies {}
    Module({ providers: [{ provide: DEPENDENCY, scope, useFactory: () => ({ label: 'opaque-dependency' }) }], exports: [DEPENDENCY] })(Dependencies);
    const configured = mode === 'legacy'
      ? TenancyModule.forRootAsync({ imports: [Dependencies], inject: [DEPENDENCY], useFactory: (_dependency: Resource) => fixture.legacy })
      : TenancyModule.forContextAsync({ imports: [Dependencies], inject: [DEPENDENCY], useFactory: (_dependency: Resource) => fixture.contextual });
    const imports = [configured, alternative('async', { label: 'other' })]; if (reverse) imports.reverse();
    await usingCleanup(async () => {
      await assert.rejects(async () => { app = await open(root(imports)); }, error => nestError(error, 'TENANT_NEST_DUPLICATE_REGISTRATION'));
    }, () => usingCleanup(async () => { await app?.close(); }, () => fixture.close()));
  });
}

test('022 private seam: distinct alternative registrations with same resource content are duplicates', async () => {
  let app: INestApplicationContext | undefined;
  try {
    await assert.rejects(async () => { app = await open(root([alternative('sync', { label: 'same' }), alternative('async', { label: 'same' })])); },
      error => nestError(error, 'TENANT_NEST_DUPLICATE_REGISTRATION'));
  } finally { await app?.close(); }
});
