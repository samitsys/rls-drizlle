// Explicit Docker lane, NOT a node:test entrypoint. Lane source: Story030 §Allowlist.
// Proves createTenantDatabase (real public lib, not raw SQL) isolates tenants
// correctly through both PgBouncer pooling modes. Reuses the S-BASE/T-BASE
// companions and RLS schema already validated by stories025/026; adds no new
// pooler variant and touches no frozen file.
import assert from 'node:assert/strict';
import pg from 'pg';
import { DrizzleQueryError, eq, sql } from 'drizzle-orm';
import {
  HarnessError, localDocker, PostgresFixture, RLS_PROFILES, RLS_TENANTS, rlsBaseline, safeCode, signalScope,
} from './support/postgres-harness.js';
import type { Docker, LocalDocker, RlsRow } from './support/postgres-harness.js';
import { PoolerFixture, poolerSafeCode } from './support/pgbouncer-fixture.js';
import type { PoolVariant } from './support/pgbouncer-fixture.js';
import { sqlTestSchema } from './support/sql-test-schema.js';
import { createTenantDatabase } from '../src/drizzle/index.js';
import type { TenantAuthorizer } from '../src/contracts.js';

const allow: TenantAuthorizer = { authorize: async request => ({ tenantId: request.tenantId }) };
const profile = RLS_PROFILES.find(candidate => candidate.name === 'text');
if (!profile) throw new HarnessError('UNSUPPORTED_ARGUMENT');

async function runVariant(
  variant: PoolVariant, docker: Docker, signal: AbortSignal, snapshot: { network: string; pgContainer: string },
  appPassword: string, imageId: string, baseline: readonly RlsRow[],
): Promise<{ variant: PoolVariant; ok: true; cleanupAbsent: boolean; pids: readonly number[] }> {
  const pooler = new PoolerFixture(docker, signal, snapshot, appPassword, variant, { imageId });
  await pooler.preflight(); await pooler.acquire(); await pooler.ready();
  const endpoint = await pooler.endpoint();
  const pool = new pg.Pool({ host: endpoint.host, port: endpoint.port, database: endpoint.database,
    user: endpoint.user, password: endpoint.password, ssl: false, max: 2, connectionTimeoutMillis: 10_000 });
  try {
    const { relations, parents } = sqlTestSchema(profile!);
    const db = createTenantDatabase({ pool, relations, authorizer: allow, tenantIdType: 'text', settingKey: profile!.key });
    const [a, b] = RLS_TENANTS.text;
    const expected = (tenant: string) => baseline.filter(row => row[0] === 'text' && row[1].startsWith('parent:') && row[2] === tenant).length;

    // AC1/AC2 + AC4: sequential A/B/A/B through the pooled, reused connection —
    // every lease must see exactly its own tenant's rows, never a leftover.
    // F030-QA-01: pg_backend_pid() witnesses the reuse positively (pool max:2,
    // 4 strictly sequential leases must land on <=2 distinct backends), not
    // just infer it from the absence of leaked rows.
    const pids: number[] = [];
    for (const tenant of [a, b, a, b]) {
      await db.transaction({ tenantId: tenant, principal: {} }, async tx => {
        const rows = await tx.db.select({ id: parents.id }).from(parents);
        assert.equal(rows.length, expected(tenant));
        const pid = (await tx.db.execute<{ pid: number }>(sql`SELECT pg_backend_pid() AS pid`, 'objects'))[0]!.pid;
        pids.push(pid);
      });
    }
    assert.ok(new Set(pids).size <= 2, `expected <=2 distinct backends over 4 sequential leases, got ${JSON.stringify(pids)}`);

    // AC3: cross-tenant write still rejected by the RLS policy through the real lib API.
    await assert.rejects(db.transaction({ tenantId: a, principal: {} }, async tx => {
      await tx.db.insert(parents).values({ tenantId: b, id: 9998, value: 'cross-tenant-lib-runtime' });
    }), (error: unknown) => {
      const native = error instanceof DrizzleQueryError ? error.cause : error;
      return typeof native === 'object' && native !== null && 'code' in native && (native as { code: unknown }).code === '42501';
    });

    // Own-tenant write still works end-to-end through the lib (insert/select/delete), not just reads.
    await db.transaction({ tenantId: a, principal: {} }, async tx => {
      await tx.db.insert(parents).values({ tenantId: a, id: 9997, value: 'own-tenant-lib-runtime' });
      const row = (await tx.db.select({ id: parents.id }).from(parents).where(eq(parents.id, 9997)))[0];
      assert.ok(row);
      await tx.db.delete(parents).where(eq(parents.id, 9997));
    });

    return { variant, ok: true, cleanupAbsent: false, pids };
  } finally {
    // F030-QA-02: pooler.cleanup() must still run even if pool.end() throws —
    // otherwise a failed local pool teardown could leave the companion orphaned.
    try { await pool.end(); } finally { await pooler.cleanup(); }
  }
}

async function main(): Promise<void> {
  const scope = signalScope();
  let local: LocalDocker | undefined;
  let pg_: PostgresFixture | undefined;
  try {
    const imageId = process.env.X02_PGBOUNCER_IMAGE_ID;
    if (typeof imageId !== 'string' || !/^sha256:[a-f0-9]{64}$/.test(imageId)) throw new HarnessError('UNEXPECTED_IMAGE');
    local = await localDocker();
    pg_ = new PostgresFixture(local.docker, scope.signal);
    await pg_.preflight(); await pg_.acquire(); await pg_.ready(); await pg_.setupRls();
    const endpoint = await pg_.endpoint();
    const snapshot = { network: pg_.evidence.network, pgContainer: pg_.evidence.container };
    const baseline = rlsBaseline(pg_.evidence.run);

    const results = [];
    for (const variant of ['S-BASE', 'T-BASE'] as const) {
      results.push(await runVariant(variant, local.docker, scope.signal, snapshot, endpoint.password, imageId, baseline));
    }
    await pg_.cleanup();
    if (scope.signal.aborted) throw new HarnessError('CANCELLED');
    process.stdout.write(`${JSON.stringify({ schemaVersion: 1, claim: 'private-pgbouncer-tenancy-lib-runtime-only-not-production-support', node: process.version, results })}\n`);
  } catch (error) {
    const code = error instanceof HarnessError ? safeCode(error) : poolerSafeCode(error);
    try { await pg_?.cleanup(); } catch { /* preserved in primary error above */ }
    process.stderr.write(`${JSON.stringify({ ok: false, code })}\n`);
    process.exitCode = 1;
  } finally {
    if (local) await local.dispose();
    scope.dispose();
  }
}

await main();
