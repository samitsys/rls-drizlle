// Explicit Docker lane, NOT a node:test entrypoint. Lane source: Story046
// §Allowlist. Proves tsMatches/tsRank (src/search/postgres-fts.ts) over a
// REAL PostgreSQL+RLS (createTenantDatabase), reusing the frozen
// `parents` table/schema (sqlTestSchema) — no new DDL, no new doctor
// fixture case.
import assert from 'node:assert/strict';
import pg from 'pg';
import { and, asc, desc, eq, gte, sql } from 'drizzle-orm';
import {
  HarnessError, localDocker, PostgresFixture, RLS_PROFILES, RLS_TENANTS, safeCode, signalScope,
} from './support/postgres-harness.js';
import { createTenantDatabase } from '../src/drizzle/index.js';
import { sqlTestSchema } from './support/sql-test-schema.js';
import { tsMatches, tsRank } from '../src/search/postgres-fts.js';
import type { TenantAuthorizer } from '../src/contracts.js';

const profile = RLS_PROFILES.find(candidate => candidate.name === 'text');
if (!profile) throw new HarnessError('UNSUPPORTED_ARGUMENT');

async function main(): Promise<void> {
  const scope = signalScope();
  let local: Awaited<ReturnType<typeof localDocker>> | undefined;
  let pg_: PostgresFixture | undefined;
  let pool: pg.Pool | undefined;
  try {
    local = await localDocker();
    pg_ = new PostgresFixture(local.docker, scope.signal);
    await pg_.preflight(); await pg_.acquire(); await pg_.ready(); await pg_.setupRls();
    const pgEndpoint = await pg_.endpoint();

    pool = new pg.Pool({ host: pgEndpoint.host, port: pgEndpoint.port, database: pgEndpoint.database,
      user: pgEndpoint.user, password: pgEndpoint.password, ssl: false, max: 2, connectionTimeoutMillis: 10_000 });
    const { relations, parents } = sqlTestSchema(profile!);
    const [a, b] = RLS_TENANTS.text;
    const authorizer: TenantAuthorizer = { authorize: async access => ({ tenantId: access.tenantId }) };
    const db = createTenantDatabase({ pool, relations, authorizer, tenantIdType: 'text', settingKey: profile!.key });

    const seed = 1_000_000 + (Date.now() % 100_000); // well above the frozen baseline seed's tiny ids (1,2,3)
    const rowsA = [
      { tenantId: a, id: seed + 1, value: 'quick brown fox jumps over the lazy dog' },
      { tenantId: a, id: seed + 2, value: 'slow red turtle walks under the warm sun' },
    ];
    // AC: A/B duplicate content — same text for both tenants must never
    // leak across the search, even though it is byte-identical.
    const rowsB = [{ tenantId: b, id: seed + 1, value: 'quick brown fox jumps over the lazy dog' }];

    await db.transaction({ tenantId: a, principal: {} }, async tx => { await tx.db.insert(parents).values(rowsA); });
    await db.transaction({ tenantId: b, principal: {} }, async tx => { await tx.db.insert(parents).values(rowsB); });

    // AC: search + rank + pagination, scoped by RLS — tenant A sees only its own 2 matching rows, ranked.
    // (`gte(id, seed)` scopes to this run's own inserted rows, excluding the frozen baseline seed row.)
    const matchesA = await db.transaction({ tenantId: a, principal: {} }, async tx => tx.db
      .select({ id: parents.id, rank: tsRank(parents.value, 'fox') })
      .from(parents).where(and(eq(parents.tenantId, a), gte(parents.id, seed), tsMatches(parents.value, 'fox')))
      .orderBy(desc(tsRank(parents.value, 'fox'))).limit(10).offset(0));

    // AC: a non-matching term returns zero rows (negative case).
    const noMatch = await db.transaction({ tenantId: a, principal: {} }, async tx => tx.db
      .select({ id: parents.id }).from(parents).where(and(eq(parents.tenantId, a), gte(parents.id, seed), tsMatches(parents.value, 'elephant'))));

    // AC: pagination — limit(1) returns exactly one of the two real matches for tenant A.
    const paginated = await db.transaction({ tenantId: a, principal: {} }, async tx => tx.db
      .select({ id: parents.id }).from(parents).where(and(eq(parents.tenantId, a), gte(parents.id, seed)))
      .orderBy(asc(parents.id)).limit(1).offset(1));

    // AC: forged/cross-tenant update — tenant A cannot touch tenant B's row, even with the same id.
    const forgedUpdate = await db.transaction({ tenantId: a, principal: {} }, async tx => tx.db
      .update(parents).set({ value: 'forged-by-A' })
      .where(sql`${parents.tenantId} = ${b} AND ${parents.id} = ${seed + 1}`).returning({ id: parents.id }));

    // AC: real delete scoped by RLS — deleting under tenant B leaves tenant A's rows untouched.
    await db.transaction({ tenantId: b, principal: {} }, async tx => { await tx.db.delete(parents).where(eq(parents.id, seed + 1)); });
    const remainingA = await db.transaction({ tenantId: a, principal: {} }, async tx => tx.db
      .select({ id: parents.id }).from(parents).where(and(eq(parents.tenantId, a), gte(parents.id, seed))));

    await pool.end();
    await pg_.cleanup();
    if (scope.signal.aborted) throw new HarnessError('CANCELLED');

    assert.equal(matchesA.length, 1);
    assert.equal(matchesA[0]!.id, seed + 1);
    assert.ok(matchesA[0]!.rank > 0);
    assert.equal(noMatch.length, 0);
    assert.equal(paginated.length, 1);
    assert.equal(forgedUpdate.length, 0); // RLS silently excludes the row, no error, no rows affected
    assert.equal(remainingA.length, 2); // tenant B's delete never touched tenant A's rows

    process.stdout.write(`${JSON.stringify({ schemaVersion: 1, claim: 'private-search-postgres-fts-only-no-product-index', node: process.version,
      results: { matchesACount: matchesA.length, noMatchCount: noMatch.length, paginatedCount: paginated.length, forgedUpdateAffected: forgedUpdate.length, remainingACount: remainingA.length } })}\n`);
  } catch (error) {
    const code = error instanceof HarnessError ? safeCode(error) : 'PRIVATE_FAILURE';
    try { await pool?.end(); } catch { /* preserved in primary error above */ }
    try { await pg_?.cleanup(); } catch { /* preserved in primary error above */ }
    process.stderr.write(`${JSON.stringify({ ok: false, code, message: error instanceof Error ? error.message : String(error) })}\n`);
    process.exitCode = 1;
  } finally {
    if (local) await local.dispose();
    scope.dispose();
  }
}

await main();
