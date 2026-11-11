// Explicit Docker lane, NOT a node:test entrypoint. Lane source: Story045 §Allowlist.
// Proves cachedTenantQuery (src/cache/sql-composition.ts) over a REAL
// PostgreSQL+RLS (createTenantDatabase) + an in-memory cache backend (the
// ioredis binding itself is already proven real in story043; this lane's
// subject is the composition logic, not a specific backend).
import assert from 'node:assert/strict';
import pg from 'pg';
import {
  HarnessError, localDocker, PostgresFixture, RLS_PROFILES, RLS_TENANTS, rlsBaseline, safeCode, signalScope,
} from './support/postgres-harness.js';
import { createTenantCache } from '../src/cache/adapter.js';
import type { TenantCacheBackend } from '../src/cache/adapter.js';
import { cachedTenantQuery, CacheSqlCompositionError } from '../src/cache/sql-composition.js';
import { createTenantDatabase } from '../src/drizzle/index.js';
import { sqlTestSchema } from './support/sql-test-schema.js';
import type { TenantAuthorizer } from '../src/contracts.js';

const profile = RLS_PROFILES.find(candidate => candidate.name === 'text');
if (!profile) throw new HarnessError('UNSUPPORTED_ARGUMENT');

function memoryBackend(): TenantCacheBackend {
  const store = new Map<string, string>();
  return {
    async get(key) { return store.get(key) ?? null; },
    async set(key, value) { store.set(key, value); },
    async delete(key) { store.delete(key); },
  };
}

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
    const baseline = rlsBaseline(pg_.evidence.run);

    pool = new pg.Pool({ host: pgEndpoint.host, port: pgEndpoint.port, database: pgEndpoint.database,
      user: pgEndpoint.user, password: pgEndpoint.password, ssl: false, max: 2, connectionTimeoutMillis: 10_000 });
    const { relations, parents } = sqlTestSchema(profile!);
    const [a, b] = RLS_TENANTS.text;
    const expectedA = baseline.filter(row => row[0] === 'text' && row[1].startsWith('parent:') && row[2] === a).length;
    const expectedB = baseline.filter(row => row[0] === 'text' && row[1].startsWith('parent:') && row[2] === b).length;

    let authorized = true;
    let diverge = false;
    let authorizeCalls = 0;
    const dbAuthorizer: TenantAuthorizer = { authorize: async access => {
      authorizeCalls++;
      if (!authorized) return null;
      // Simulate a resolution that diverges on the SECOND call within the
      // same cachedTenantQuery invocation (the "miss" re-check), proving the
      // composition catches it rather than caching under the stale tenant.
      if (diverge && authorizeCalls % 2 === 0) return { tenantId: b };
      return { tenantId: access.tenantId };
    } };
    const db = createTenantDatabase({ pool, relations, authorizer: { authorize: async access => ({ tenantId: access.tenantId }) }, tenantIdType: 'text', settingKey: profile!.key });
    const cache = createTenantCache(memoryBackend(), { authorize: async access => ({ tenantId: access.tenantId }) });

    let queryCalls = 0;
    const runQuery = (access: { tenantId: string; principal: Record<string, never> }, resource = 'parents') => cachedTenantQuery({
      cache, access, dimensions: { app: 'composition-probe', environment: 'test', resource, version: 'v1' }, ttlMs: 60_000,
      authorize: req => dbAuthorizer.authorize(req),
      query: async resolution => {
        queryCalls++;
        return db.transaction({ tenantId: resolution.tenantId, principal: {} }, async tx => tx.db.select({ id: parents.id }).from(parents));
      },
    });

    // AC: miss then hit — second call does not re-query the DB.
    const firstA = await runQuery({ tenantId: a, principal: {} });
    const secondA = await runQuery({ tenantId: a, principal: {} });
    const queryCallsAfterHit = queryCalls;

    // AC: unauthorized — denied before touching cache or DB.
    authorized = false;
    let unauthorized = 'NONE';
    try { await runQuery({ tenantId: 'denied', principal: {} }); } catch (error) { unauthorized = error instanceof CacheSqlCompositionError ? error.code : 'UNEXPECTED'; }
    authorized = true;

    // AC: scope divergence on the miss re-check is caught, not silently cached under the wrong tenant.
    diverge = true; authorizeCalls = 0;
    let divergence = 'NONE';
    try { await runQuery({ tenantId: a, principal: {} }, 'parents-divergence-probe'); } catch (error) { divergence = error instanceof CacheSqlCompositionError ? error.code : 'UNEXPECTED'; }
    diverge = false;

    // AC: tenant B gets its own independent cache entry (real RLS row count).
    const firstB = await runQuery({ tenantId: b, principal: {} });

    await pool.end();
    await pg_.cleanup();
    if (scope.signal.aborted) throw new HarnessError('CANCELLED');

    assert.equal(firstA.length, expectedA);
    assert.deepEqual(firstA, secondA);
    assert.equal(queryCallsAfterHit, 1); // only the first call actually queried
    assert.equal(unauthorized, 'TENANT_CACHE_SQL_UNAUTHORIZED');
    assert.equal(divergence, 'TENANT_CACHE_SQL_SCOPE_DIVERGENCE');
    assert.equal(firstB.length, expectedB);

    process.stdout.write(`${JSON.stringify({ schemaVersion: 1, claim: 'private-cache-sql-composition-only-no-product-cache', node: process.version,
      results: { firstARows: firstA.length, queryCallsAfterHit, unauthorized, divergence, firstBRows: firstB.length } })}\n`);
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
