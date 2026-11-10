// Explicit Docker lane, NOT a node:test entrypoint. Lane source: Story031 §Allowlist.
// Proves PostgresJsTenancyModule (real Nest DI, not a fake container) +
// createPostgresJsTenantDatabase (real public lib) isolate tenants correctly
// through a real PostgreSQL + RLS schema, driven by the postgres.js driver —
// not pg. Reuses PostgresFixture.setupRls() and sqlTestSchema already
// validated by other lanes; no new fixture, no change to src/postgres-js/*
// besides the new nest/ subdirectory.
import 'reflect-metadata';
import assert from 'node:assert/strict';
import { Module } from '@nestjs/common';
import type { INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import postgres from 'postgres';
import { eq } from 'drizzle-orm';
import {
  HarnessError, localDocker, PostgresFixture, RLS_PROFILES, RLS_TENANTS, rlsBaseline, safeCode, signalScope,
} from './support/postgres-harness.js';
import type { LocalDocker, RlsRow } from './support/postgres-harness.js';
import { sqlTestSchema } from './support/sql-test-schema.js';
import { POSTGRES_JS_TENANT_DATABASE, PostgresJsTenancyModule } from '../src/postgres-js/nest/index.js';
import type { NestPostgresJsTenantDatabase } from '../src/postgres-js/nest/index.js';
import type { TenantAuthorizer } from '../src/contracts.js';

const allow: TenantAuthorizer = { authorize: async request => ({ tenantId: request.tenantId }) };
const profile = RLS_PROFILES.find(candidate => candidate.name === 'text');
if (!profile) throw new HarnessError('UNSUPPORTED_ARGUMENT');

async function run(endpoint: { host: string; port: number; database: string; user: string; password: string },
  baseline: readonly RlsRow[]): Promise<{ ok: true }> {
  const sql = postgres({ host: endpoint.host, port: endpoint.port, database: endpoint.database,
    user: endpoint.user, password: endpoint.password, ssl: false, max: 2, connect_timeout: 10 });
  let application: INestApplicationContext | undefined;
  try {
    const { relations, parents } = sqlTestSchema(profile!);
    const configured = PostgresJsTenancyModule.forRoot({ sql, ownership: 'exclusive-consumer-owned-close-on-fault' as const,
      relations, authorizer: allow, tenantIdType: 'text' as const, settingKey: profile!.key });
    class Root {}
    Module({ imports: [configured] })(Root);
    application = await NestFactory.createApplicationContext(Root, { logger: false, abortOnError: false });
    const db = application.get<NestPostgresJsTenantDatabase<typeof relations>>(POSTGRES_JS_TENANT_DATABASE);
    const [a, b] = RLS_TENANTS.text;
    const expected = (tenant: string) => baseline.filter(row => row[0] === 'text' && row[1].startsWith('parent:') && row[2] === tenant).length;

    // AC5: isolation A/B/A/B through the real Nest-registered database.
    for (const tenant of [a, b, a, b]) {
      await db.transaction({ tenantId: tenant, principal: {} }, async tx => {
        const rows = await tx.db.select({ id: parents.id }).from(parents);
        assert.equal(rows.length, expected(tenant));
      });
    }

    // Cross-tenant write still rejected by RLS through the Nest-registered API.
    await assert.rejects(db.transaction({ tenantId: a, principal: {} }, async tx => {
      await tx.db.insert(parents).values({ tenantId: b, id: 9998, value: 'cross-tenant-nest-postgres-js' });
    }));

    // Own-tenant CRUD end to end.
    await db.transaction({ tenantId: a, principal: {} }, async tx => {
      await tx.db.insert(parents).values({ tenantId: a, id: 9997, value: 'own-tenant-nest-postgres-js' });
      const row = (await tx.db.select({ id: parents.id }).from(parents).where(eq(parents.id, 9997)))[0];
      assert.ok(row);
      await tx.db.delete(parents).where(eq(parents.id, 9997));
    });

    await application.close(); application = undefined;
    return { ok: true };
  } finally {
    try { await application?.close(); } finally { await sql.end(); }
  }
}

async function main(): Promise<void> {
  const scope = signalScope();
  let local: LocalDocker | undefined;
  let pg_: PostgresFixture | undefined;
  try {
    local = await localDocker();
    pg_ = new PostgresFixture(local.docker, scope.signal);
    await pg_.preflight(); await pg_.acquire(); await pg_.ready(); await pg_.setupRls();
    const endpoint = await pg_.endpoint();
    const baseline = rlsBaseline(pg_.evidence.run);
    const result = await run(endpoint, baseline);
    await pg_.cleanup();
    if (scope.signal.aborted) throw new HarnessError('CANCELLED');
    process.stdout.write(`${JSON.stringify({ schemaVersion: 1, claim: 'private-postgres-js-nest-lib-runtime-only-not-production-support', node: process.version, result })}\n`);
  } catch (error) {
    const code = error instanceof HarnessError ? safeCode(error) : 'PRIVATE_FAILURE';
    try { await pg_?.cleanup(); } catch { /* preserved in primary error above */ }
    process.stderr.write(`${JSON.stringify({ ok: false, code })}\n`);
    process.exitCode = 1;
  } finally {
    if (local) await local.dispose();
    scope.dispose();
  }
}

await main();
