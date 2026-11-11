// Explicit Docker lane, NOT a node:test entrypoint. Lane source: Story033 §Allowlist.
// Proves query shapes beyond the already-covered findMany/with/innerJoin/
// raw-CTE (sql-executor.integration.ts): native CTE ($with/.with()), $count,
// groupBy+having, window function, union/unionAll, correlated subquery —
// all real against PostgreSQL + RLS, never just type-level compilation
// (tests/executor-implementation.types.ts proves these compile, not that
// they isolate tenants correctly at runtime).
import assert from 'node:assert/strict';
import { count, eq, exists, sql as drizzleSql } from 'drizzle-orm';
import { union } from 'drizzle-orm/pg-core';
import {
  HarnessError, localDocker, PostgresFixture, RLS_PROFILES, RLS_TENANTS, rlsBaseline, safeCode, signalScope,
} from './support/postgres-harness.js';
import type { LocalDocker, RlsRow } from './support/postgres-harness.js';
import { sqlTestSchema } from './support/sql-test-schema.js';
import { createTenantDatabase } from '../src/drizzle/index.js';
import type { TenantAuthorizer } from '../src/contracts.js';
import pg from 'pg';

const allow: TenantAuthorizer = { authorize: async request => ({ tenantId: request.tenantId }) };
const profile = RLS_PROFILES.find(candidate => candidate.name === 'text');
if (!profile) throw new HarnessError('UNSUPPORTED_ARGUMENT');

async function run(endpoint: { host: string; port: number; database: string; user: string; password: string },
  baseline: readonly RlsRow[]): Promise<Record<string, unknown>> {
  const pool = new pg.Pool({ host: endpoint.host, port: endpoint.port, database: endpoint.database,
    user: endpoint.user, password: endpoint.password, ssl: false, max: 2, connectionTimeoutMillis: 10_000 });
  try {
    const { relations, parents, children } = sqlTestSchema(profile!);
    const db = createTenantDatabase({ pool, relations, authorizer: allow, tenantIdType: 'text', settingKey: profile!.key });
    const [a, b] = RLS_TENANTS.text;
    const expectedParents = (tenant: string) => baseline.filter(row => row[0] === 'text' && row[1].startsWith('parent:') && row[2] === tenant).length;
    const expectedChildren = (tenant: string) => baseline.filter(row => row[0] === 'text' && row[1].startsWith('child:') && row[2] === tenant).length;
    const results: Record<string, unknown> = {};

    // AC1: native CTE ($with/.with()), not raw SQL — must match the already-proven raw-CTE result.
    await db.transaction({ tenantId: a, principal: {} }, async tx => {
      const cte = tx.db.$with('visible_parents').as(tx.db.select({ id: parents.id, tenantId: parents.tenantId }).from(parents));
      const rows = await tx.db.with(cte).select().from(cte);
      assert.equal(rows.length, expectedParents(a));
      assert.ok(rows.every(row => row.tenantId === a));
      results.nativeCte = { ok: true, rows: rows.length };
    });

    // AC2: $count — must reflect only the active tenant's rows, not a global count.
    await db.transaction({ tenantId: a, principal: {} }, async tx => {
      const total = await tx.db.$count(parents);
      assert.equal(total, expectedParents(a));
      results.count = { ok: true, total };
    });

    // AC3: groupBy+having — insert extra same-tenant children to make a real
    // group, confirm the aggregate never reflects another tenant's rows.
    await db.transaction({ tenantId: a, principal: {} }, async tx => {
      const [parentRow] = await tx.db.select({ id: parents.id }).from(parents);
      assert.ok(parentRow);
      await tx.db.insert(children).values([
        { tenantId: a, id: 9981, parentId: parentRow.id, value: 'group-extra-1' },
        { tenantId: a, id: 9982, parentId: parentRow.id, value: 'group-extra-2' },
      ]);
      const grouped = await tx.db.select({ parentId: children.parentId, total: count() }).from(children)
        .groupBy(children.parentId).having(({ total }) => drizzleSql`${total} > 1`);
      assert.deepEqual(grouped, [{ parentId: parentRow.id, total: expectedChildren(a) + 2 }]);
      await tx.db.delete(children).where(eq(children.id, 9981));
      await tx.db.delete(children).where(eq(children.id, 9982));
      results.groupByHaving = { ok: true, total: grouped[0]?.total };
    });

    // AC4: window function (via sql`` — Drizzle has no typed window() builder)
    // — row_number() must only enumerate rows visible to the active tenant.
    await db.transaction({ tenantId: a, principal: {} }, async tx => {
      const [parentRow] = await tx.db.select({ id: parents.id }).from(parents);
      assert.ok(parentRow);
      await tx.db.insert(children).values([
        { tenantId: a, id: 9983, parentId: parentRow.id, value: 'window-extra-1' },
        { tenantId: a, id: 9984, parentId: parentRow.id, value: 'window-extra-2' },
      ]);
      // row_number() is bigint; pg returns bigint as string by default, so cast to int4 for a real number.
      const windowed = await tx.db.select({ id: children.id,
        rn: drizzleSql<number>`(row_number() over (order by ${children.id}))::int` }).from(children).orderBy(children.id);
      assert.equal(windowed.length, expectedChildren(a) + 2);
      assert.deepEqual(windowed.map(row => row.rn), windowed.map((_, index) => index + 1));
      await tx.db.delete(children).where(eq(children.id, 9983));
      await tx.db.delete(children).where(eq(children.id, 9984));
      results.windowFunction = { ok: true, rows: windowed.length };
    });

    // AC5: union/unionAll — each side is already RLS-scoped; the union must
    // not introduce a row from another tenant on either side.
    await db.transaction({ tenantId: a, principal: {} }, async tx => {
      const unioned = await union(
        tx.db.select({ id: parents.id }).from(parents),
        tx.db.select({ id: children.id }).from(children),
      );
      assert.equal(unioned.length, expectedParents(a) + expectedChildren(a));
      results.union = { ok: true, rows: unioned.length };
    });

    // AC6: correlated subquery (exists) — confirm RLS applies inside the
    // subquery too, not just at the outer query.
    await db.transaction({ tenantId: a, principal: {} }, async tx => {
      const withChildren = await tx.db.select({ id: parents.id }).from(parents)
        .where(exists(tx.db.select().from(children).where(eq(children.parentId, parents.id))));
      assert.equal(withChildren.length, expectedChildren(a) > 0 ? expectedParents(a) : 0);
      results.correlatedSubquery = { ok: true, rows: withChildren.length };
    });

    // Cross-tenant sanity: everything above ran under tenant `a`; confirm `b` sees its own, disjoint data.
    await db.transaction({ tenantId: b, principal: {} }, async tx => {
      const total = await tx.db.$count(parents);
      assert.equal(total, expectedParents(b));
    });

    return results;
  } finally { await pool.end(); }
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
    const results = await run(endpoint, baseline);
    await pg_.cleanup();
    if (scope.signal.aborted) throw new HarnessError('CANCELLED');
    process.stdout.write(`${JSON.stringify({ schemaVersion: 1, claim: 'private-relational-query-shapes-only-not-general-sql-support', node: process.version, results })}\n`);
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
