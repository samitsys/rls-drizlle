// Explicit Docker lane, NOT a node:test entrypoint. Lane source: Story032 §Allowlist.
// Proves implicit pipelining (Promise.all of multiple tx.db queries, never
// awaited one by one) through the real public lib — createTenantDatabase (pg)
// and createPostgresJsTenantDatabase (postgres.js) — preserves tenant
// isolation and documents real partial-failure behavior. Drizzle has no
// db.batch() for either driver (TCP, not HTTP); sql.batch()/pipeline:true
// outside this Promise.all pattern are not reachable through tx.db and are
// explicitly out of scope (see story §Achado).
import assert from 'node:assert/strict';
import pg from 'pg';
import postgres from 'postgres';
import { DrizzleQueryError, eq, sql as drizzleSql } from 'drizzle-orm';
import {
  HarnessError, localDocker, PostgresFixture, RLS_PROFILES, RLS_TENANTS, rlsBaseline, safeCode, signalScope,
} from './support/postgres-harness.js';
import type { LocalDocker, RlsRow } from './support/postgres-harness.js';
import { sqlTestSchema } from './support/sql-test-schema.js';
import { createTenantDatabase } from '../src/drizzle/index.js';
import { createPostgresJsTenantDatabase } from '../src/postgres-js/index.js';
import type { TenantAuthorizer } from '../src/contracts.js';

const allow: TenantAuthorizer = { authorize: async request => ({ tenantId: request.tenantId }) };
const profile = RLS_PROFILES.find(candidate => candidate.name === 'text');
if (!profile) throw new HarnessError('UNSUPPORTED_ARGUMENT');

function nativeCode(error: unknown): string | undefined {
  const native = error instanceof DrizzleQueryError ? error.cause : error;
  return typeof native === 'object' && native !== null && 'code' in native && typeof (native as { code: unknown }).code === 'string'
    ? (native as { code: string }).code : undefined;
}

async function runPg(endpoint: { host: string; port: number; database: string; user: string; password: string },
  baseline: readonly RlsRow[]): Promise<{ driver: 'pg'; pipelineOk: boolean; partialFailureCode: string | undefined }> {
  const pool = new pg.Pool({ host: endpoint.host, port: endpoint.port, database: endpoint.database,
    user: endpoint.user, password: endpoint.password, ssl: false, max: 2, connectionTimeoutMillis: 10_000,
    pipeline: true } as pg.PoolConfig & { pipeline: boolean });
  try {
    const { relations, parents, children } = sqlTestSchema(profile!);
    const db = createTenantDatabase({ pool, relations, authorizer: allow, tenantIdType: 'text', settingKey: profile!.key });
    const [a] = RLS_TENANTS.text;
    const expectedParents = baseline.filter(row => row[0] === 'text' && row[1].startsWith('parent:') && row[2] === a).length;
    const expectedChildren = baseline.filter(row => row[0] === 'text' && row[1].startsWith('child:') && row[2] === a).length;

    // AC1: two independent queries fired without sequential await, same
    // transaction/connection, same tenant isolation as a single query.
    const pids: number[] = [];
    await db.transaction({ tenantId: a, principal: {} }, async tx => {
      const [parentRows, childRows, pid1, pid2] = await Promise.all([
        tx.db.select({ id: parents.id }).from(parents),
        tx.db.select({ id: children.id }).from(children),
        tx.db.execute<{ pid: number }>(drizzleSql`SELECT pg_backend_pid() AS pid`, 'objects').then(rows => rows[0]!.pid),
        tx.db.execute<{ pid: number }>(drizzleSql`SELECT pg_backend_pid() AS pid`, 'objects').then(rows => rows[0]!.pid),
      ]);
      assert.equal(parentRows.length, expectedParents);
      assert.equal(childRows.length, expectedChildren);
      pids.push(pid1, pid2);
    });
    assert.equal(new Set(pids).size, 1); // same connection throughout the pipelined group

    // AC3: partial failure inside the pipelined group — one query fails
    // (cross-tenant write rejected by RLS), the sibling succeeds in flight,
    // but the surrounding transaction aborts: the lib rolls back on throw,
    // so nothing commits even for the query that itself "succeeded".
    let partialFailureCode: string | undefined;
    await assert.rejects(db.transaction({ tenantId: a, principal: {} }, async tx => {
      const [sideEffect, failure] = await Promise.allSettled([
        tx.db.select({ id: parents.id }).from(parents),
        tx.db.insert(parents).values({ tenantId: 'cross-tenant-batch-b', id: 9996, value: 'batch-pipeline-cross-tenant' }),
      ]);
      assert.equal(sideEffect.status, 'fulfilled');
      assert.equal(failure.status, 'rejected');
      partialFailureCode = failure.status === 'rejected' ? nativeCode(failure.reason) : undefined;
      if (failure.status === 'rejected') throw failure.reason;
    }));
    assert.equal(partialFailureCode, '42501');

    // Confirm nothing from the aborted transaction leaked: a fresh transaction sees the same baseline.
    await db.transaction({ tenantId: a, principal: {} }, async tx => {
      const rows = await tx.db.select({ id: parents.id }).from(parents).where(eq(parents.id, 9996));
      assert.equal(rows.length, 0);
    });

    return { driver: 'pg', pipelineOk: true, partialFailureCode };
  } finally { await pool.end(); }
}

async function runPostgresJs(endpoint: { host: string; port: number; database: string; user: string; password: string },
  baseline: readonly RlsRow[]): Promise<{ driver: 'postgres-js'; pipelineOk: boolean; partialFailureCode: string | undefined }> {
  const sql = postgres({ host: endpoint.host, port: endpoint.port, database: endpoint.database,
    user: endpoint.user, password: endpoint.password, ssl: false, max: 2, connect_timeout: 10 });
  try {
    const { relations, parents, children } = sqlTestSchema(profile!);
    const db = createPostgresJsTenantDatabase({ sql, ownership: 'exclusive-consumer-owned-close-on-fault' as const,
      relations, authorizer: allow, tenantIdType: 'text', settingKey: profile!.key });
    const [a] = RLS_TENANTS.text;
    const expectedParents = baseline.filter(row => row[0] === 'text' && row[1].startsWith('parent:') && row[2] === a).length;
    const expectedChildren = baseline.filter(row => row[0] === 'text' && row[1].startsWith('child:') && row[2] === a).length;

    // AC2: implicit pipelining (no `pipeline` flag needed — postgres.js pipelines
    // automatically for queries not awaited one by one, same transaction).
    const pids: number[] = [];
    await db.transaction({ tenantId: a, principal: {} }, async tx => {
      const [parentRows, childRows, pid1, pid2] = await Promise.all([
        tx.db.select({ id: parents.id }).from(parents),
        tx.db.select({ id: children.id }).from(children),
        tx.db.execute<{ pid: number }>(drizzleSql`SELECT pg_backend_pid() AS pid`, 'raw').then(rows => rows[0]!.pid),
        tx.db.execute<{ pid: number }>(drizzleSql`SELECT pg_backend_pid() AS pid`, 'raw').then(rows => rows[0]!.pid),
      ]);
      assert.equal(parentRows.length, expectedParents);
      assert.equal(childRows.length, expectedChildren);
      pids.push(pid1, pid2);
    });
    assert.equal(new Set(pids).size, 1);

    let partialFailureCode: string | undefined;
    await assert.rejects(db.transaction({ tenantId: a, principal: {} }, async tx => {
      const [sideEffect, failure] = await Promise.allSettled([
        tx.db.select({ id: parents.id }).from(parents),
        tx.db.insert(parents).values({ tenantId: 'cross-tenant-batch-b', id: 9995, value: 'batch-pipeline-cross-tenant' }),
      ]);
      assert.equal(sideEffect.status, 'fulfilled');
      assert.equal(failure.status, 'rejected');
      partialFailureCode = failure.status === 'rejected' ? nativeCode(failure.reason) : undefined;
      if (failure.status === 'rejected') throw failure.reason;
    }));
    assert.equal(partialFailureCode, '42501');

    await db.transaction({ tenantId: a, principal: {} }, async tx => {
      const rows = await tx.db.select({ id: parents.id }).from(parents).where(eq(parents.id, 9995));
      assert.equal(rows.length, 0);
    });

    return { driver: 'postgres-js', pipelineOk: true, partialFailureCode };
  } finally { await sql.end(); }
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
    const results = [await runPg(endpoint, baseline), await runPostgresJs(endpoint, baseline)];
    await pg_.cleanup();
    if (scope.signal.aborted) throw new HarnessError('CANCELLED');
    process.stdout.write(`${JSON.stringify({ schemaVersion: 1, claim: 'private-batch-pipeline-implicit-only-no-drizzle-batch-no-raw-sql-batch', node: process.version, results })}\n`);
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
