// Story031/X02-05: driver-specific Nest registration for postgres.js. Reuses
// the SAME private registration seam as src/nest/ (src/nest/registration.ts)
// unmodified — only the postgres.js-specific capture/factory/tokens are new.
// Real (lazy, unconnected) Sql via postgres({host,port:1}), same pattern as
// postgres-js-adapter.test.ts; no fake/mock Sql object.
import 'reflect-metadata';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Module } from '@nestjs/common';
import type { INestApplicationContext, ModuleMetadata, Type } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import pg from 'pg';
import postgres from 'postgres';
import { defineRelations } from 'drizzle-orm';
import { defineRlsContext } from '../src/index.js';
import { POSTGRES_JS_CONTEXT_DATABASE, POSTGRES_JS_TENANT_DATABASE, PostgresJsTenancyModule } from '../src/postgres-js/nest/index.js';
import type { NestPostgresJsContextDatabase, NestPostgresJsTenantDatabase } from '../src/postgres-js/nest/index.js';
import { TENANT_DATABASE, TenancyModule } from '../src/nest/index.js';
import { bounded, nestError, usingCleanup } from './support/nest-http-app.js';

type Sql = ReturnType<typeof postgres>;
type TenantDb = NestPostgresJsTenantDatabase<typeof relations>;
type ContextDb = NestPostgresJsContextDatabase<typeof relations, typeof context.dimensions, typeof context.profiles>;

const relations = defineRelations({});
const authorizer = { async authorize(access: { tenantId: string; principal: unknown }) {
  return access.principal === 'authenticated' ? { tenantId: access.tenantId } : null;
} };
const context = defineRlsContext({ dimensions: { tenant: { settingKey: 'app.tenant_id', type: 'text' } },
  profiles: { tenant: { allowed: ['tenant'], required: ['tenant'], empty: {} } } });

function inertSql(): Sql { return postgres({ host: '127.0.0.1', port: 1 }); }
// Construction does not open a socket (same pattern as nest-module.test.ts's
// inert() helper): a fresh/owned Unix socket directory with no listener.
function inertPool() {
  const directory = mkdtempSync(join(tmpdir(), '031-inert-pool-'));
  const pool = new pg.Pool({ host: directory, port: 5432, user: 'fixture_app', database: 'fixture',
    password: 'inert-not-a-credential', ssl: false, max: 1, connectionTimeoutMillis: 150 });
  return { pool, async dispose() { await pool.end(); rmSync(directory, { recursive: true }); } };
}
function tenantOptions(sql: Sql) {
  return { sql, ownership: 'exclusive-consumer-owned-close-on-fault' as const, relations, authorizer, tenantIdType: 'text' as const, settingKey: 'app.tenant_id' };
}
function contextOptions(sql: Sql) {
  return { sql, ownership: 'exclusive-consumer-owned-close-on-fault' as const, relations, context,
    authorizer: { async authorize() { return { profile: 'tenant' as const, values: { tenant: 'A' } }; } } };
}
function root(imports: NonNullable<ModuleMetadata['imports']>, providers: ModuleMetadata['providers'] = []): Type<unknown> {
  class Root {}
  Module({ imports, providers })(Root); return Root;
}
async function app(module: Type<unknown>): Promise<INestApplicationContext> {
  return bounded(NestFactory.createApplicationContext(module, { logger: false, abortOnError: false }), 'DI bootstrap');
}
function tenantGate(db: TenantDb, expected: 'TENANT_NEST_NOT_ACTIVE' | 'TENANT_NEST_CLOSED'): void {
  let calls = 0;
  assert.throws(() => {
    const pending = db.transaction({ tenantId: 'A', principal: 'authenticated' }, async () => { calls++; });
    void pending.catch(() => {});
  }, error => nestError(error, expected));
  assert.equal(calls, 0);
}
function contextGate(db: ContextDb, expected: 'TENANT_NEST_NOT_ACTIVE' | 'TENANT_NEST_CLOSED'): void {
  let calls = 0;
  assert.throws(() => {
    const pending = db.transaction({ profile: 'tenant', principal: 'authenticated' }, async () => { calls++; });
    void pending.catch(() => {});
  }, error => nestError(error, expected));
  assert.equal(calls, 0);
}

test('X02-05/forRoot: eager constructor rejected before bootstrap, active after, closed after app.close', async () => {
  const sql = inertSql();
  let rejectedEarly = 0;
  class Eager { constructor(readonly db: TenantDb) { tenantGate(db, 'TENANT_NEST_NOT_ACTIVE'); rejectedEarly++; } }
  let application: INestApplicationContext | undefined;
  await usingCleanup(async () => {
    const configured = PostgresJsTenancyModule.forRoot(tenantOptions(sql));
    application = await app(root([configured],
      [{ provide: Eager, inject: [POSTGRES_JS_TENANT_DATABASE], useFactory: (db: TenantDb) => new Eager(db) }]));
    assert.equal(rejectedEarly, 1);
    const db = application.get<TenantDb>(POSTGRES_JS_TENANT_DATABASE);
    assert.deepEqual(Object.keys(db), ['transaction']);
    await application.close(); application = undefined;
    tenantGate(db, 'TENANT_NEST_CLOSED');
  }, () => usingCleanup(async () => { await application?.close(); }, () => sql.end()));
});

test('X02-05/forRootAsync: imports/inject factory, same contract shape as pg equivalent', async () => {
  const sql = inertSql(); let calls = 0;
  const configured = PostgresJsTenancyModule.forRootAsync({ inject: [], useFactory: () => { calls++; return tenantOptions(sql); } });
  let application: INestApplicationContext | undefined;
  await usingCleanup(async () => {
    application = await app(root([configured]));
    assert.equal(calls, 1);
    const db = application.get<TenantDb>(POSTGRES_JS_TENANT_DATABASE);
    assert.deepEqual(Object.keys(db), ['transaction']);
  }, () => usingCleanup(async () => { await application?.close(); }, () => sql.end()));
});

test('X02-05/forContext: own dedicated token, independent from pg CONTEXT_DATABASE and from POSTGRES_JS_TENANT_DATABASE', async () => {
  const sql = inertSql();
  let application: INestApplicationContext | undefined;
  await usingCleanup(async () => {
    const configured = PostgresJsTenancyModule.forContext(contextOptions(sql));
    application = await app(root([configured]));
    const db = application.get<ContextDb>(POSTGRES_JS_CONTEXT_DATABASE);
    assert.deepEqual(Object.keys(db), ['transaction']);
    assert.throws(() => application!.get(POSTGRES_JS_TENANT_DATABASE));
    assert.throws(() => application!.get(TENANT_DATABASE));
    await application.close(); application = undefined;
    contextGate(db, 'TENANT_NEST_CLOSED');
  }, () => usingCleanup(async () => { await application?.close(); }, () => sql.end()));
});

test('X02-05/invalid factory output is rejected with the same NestTenancyError codes as the pg module', async () => {
  const sql = inertSql();
  const { authorizer: _authorizer, ...missing } = tenantOptions(sql);
  const configured = PostgresJsTenancyModule.forRootAsync({ inject: [], useFactory: () => missing as never });
  let application: INestApplicationContext | undefined;
  await usingCleanup(async () => {
    await assert.rejects(async () => { application = await app(root([configured])); }, error => nestError(error, 'TENANT_NEST_CONFIG_INVALID'));
  }, () => usingCleanup(async () => { await application?.close(); }, () => sql.end()));
});

test('X02-05/duplicate registration within the module is rejected — same private registry contract as pg', async () => {
  const sqlA = inertSql(), sqlB = inertSql();
  let application: INestApplicationContext | undefined;
  await usingCleanup(async () => {
    class Left {} class Right {}
    Module({ imports: [PostgresJsTenancyModule.forRoot(tenantOptions(sqlA))], exports: [PostgresJsTenancyModule] })(Left);
    Module({ imports: [PostgresJsTenancyModule.forRoot({ ...tenantOptions(sqlB), settingKey: 'app.other_key' })], exports: [PostgresJsTenancyModule] })(Right);
    await assert.rejects(async () => { application = await app(root([Left, Right])); }, error => nestError(error, 'TENANT_NEST_DUPLICATE_REGISTRATION'));
  }, () => usingCleanup(async () => { await application?.close(); }, () => usingCleanup(() => sqlA.end(), () => sqlB.end())));
});

// F031-QA-02: AC4 (duplicate registration) explicitly covered for forContext too, not only forRoot.
test('X02-05/duplicate registration via forContext is rejected — same private registry contract as pg', async () => {
  const sqlA = inertSql(), sqlB = inertSql();
  let application: INestApplicationContext | undefined;
  await usingCleanup(async () => {
    class Left {} class Right {}
    Module({ imports: [PostgresJsTenancyModule.forContext(contextOptions(sqlA))], exports: [PostgresJsTenancyModule] })(Left);
    Module({ imports: [PostgresJsTenancyModule.forContext({ ...contextOptions(sqlB), authorizer: { async authorize() { return null; } } })], exports: [PostgresJsTenancyModule] })(Right);
    await assert.rejects(async () => { application = await app(root([Left, Right])); }, error => nestError(error, 'TENANT_NEST_DUPLICATE_REGISTRATION'));
  }, () => usingCleanup(async () => { await application?.close(); }, () => usingCleanup(() => sqlA.end(), () => sqlB.end())));
});

// F031-QA-01: the cross-driver scenario the Dev Agent Record's achado4 actually
// describes — pg TenancyModule and PostgresJsTenancyModule share the SAME
// module-singleton registry (src/nest/registration.ts), so registering both
// in the same app is rejected exactly like two same-driver registrations.
test('X02-05/cross-driver duplicate registration: pg TenancyModule + PostgresJsTenancyModule share the same registry', async () => {
  const sql = inertSql(), pgFixture = inertPool();
  let application: INestApplicationContext | undefined;
  await usingCleanup(async () => {
    class Left {} class Right {}
    Module({ imports: [TenancyModule.forRoot({ pool: pgFixture.pool, relations, authorizer, tenantIdType: 'text', settingKey: 'app.tenant_id' })], exports: [TenancyModule] })(Left);
    Module({ imports: [PostgresJsTenancyModule.forRoot(tenantOptions(sql))], exports: [PostgresJsTenancyModule] })(Right);
    await assert.rejects(async () => { application = await app(root([Left, Right])); }, error => nestError(error, 'TENANT_NEST_DUPLICATE_REGISTRATION'));
  }, () => usingCleanup(async () => { await application?.close(); }, () => usingCleanup(() => sql.end(), () => pgFixture.dispose())));
});
