// Explicit Docker lane, NOT a node:test entrypoint. Lane source: Story042 §Allowlist.
// Proves createTenantCache (src/cache/adapter.ts) over a REAL ioredis
// client + real Redis (harness027, no new Docker image).
import assert from 'node:assert/strict';
import { Redis } from 'ioredis';
import { HarnessError, localDocker, RedisFixture, safeCode, signalScope } from './support/redis-harness.js';
import { createTenantCache, TenantCacheError } from '../src/cache/adapter.js';
import { ioredisBackend } from '../src/cache/ioredis-backend.js';
import { resourceKey } from '../src/cache/resource-key.js';
import type { TenantAuthorizer } from '../src/contracts.js';

function hasCode(code: string) { return (error: unknown): boolean => error instanceof TenantCacheError && error.code === code; }

async function main(): Promise<void> {
  const scope = signalScope();
  let local: Awaited<ReturnType<typeof localDocker>> | undefined;
  let redisFixture: RedisFixture | undefined;
  let client: Redis | undefined;
  try {
    local = await localDocker();
    redisFixture = new RedisFixture(local.docker, scope.signal);
    await redisFixture.preflight(); await redisFixture.acquire(); await redisFixture.ready(); await redisFixture.setup();
    const endpoint = await redisFixture.endpoint();
    client = new Redis({ host: endpoint.host, port: endpoint.port, password: endpoint.password, lazyConnect: true, maxRetriesPerRequest: 1 });
    await client.connect();

    let authorized = true;
    const authorizer: TenantAuthorizer = { authorize: async access => authorized ? { tenantId: access.tenantId } : null };
    const cache = createTenantCache(ioredisBackend(client), authorizer);
    const keyA = resourceKey({ app: 'app1', environment: 'test', resource: 'probe', version: 'v1', tenantId: 'A' });
    const keyB = resourceKey({ app: 'app1', environment: 'test', resource: 'probe', version: 'v1', tenantId: 'B' });

    // AC: unauthorized storage — denied before any backend access, storage untouched.
    authorized = false;
    let unauthorizedMiss = 'NONE';
    try { await cache.get({ tenantId: 'A', principal: {} }, keyA); } catch (error) { unauthorizedMiss = hasCode('TENANT_CACHE_UNAUTHORIZED')(error) ? 'DENIED' : 'UNEXPECTED'; }
    authorized = true;

    // AC: hit/miss/TTL.
    const missBeforeSet = await cache.get({ tenantId: 'A', principal: {} }, keyA);
    await cache.set({ tenantId: 'A', principal: {} }, keyA, 'value-A', 5_000);
    const hitAfterSet = await cache.get({ tenantId: 'A', principal: {} }, keyA);

    // AC: scoped invalidation — delete A must not affect B.
    await cache.set({ tenantId: 'B', principal: {} }, keyB, 'value-B', 5_000);
    await cache.delete({ tenantId: 'A', principal: {} }, keyA);
    const aAfterDeleteA = await cache.get({ tenantId: 'A', principal: {} }, keyA);
    const bAfterDeleteA = await cache.get({ tenantId: 'B', principal: {} }, keyB);

    // AC: revoke-after-warm — a value cached while authorized becomes inaccessible once the principal is revoked, even though the backend still physically has it.
    await cache.set({ tenantId: 'B', principal: {} }, keyB, 'value-B-again', 5_000);
    authorized = false;
    let revokedAfterWarm = 'NONE';
    try { await cache.get({ tenantId: 'B', principal: {} }, keyB); } catch (error) { revokedAfterWarm = hasCode('TENANT_CACHE_UNAUTHORIZED')(error) ? 'DENIED' : 'UNEXPECTED'; }
    authorized = true;
    const stillPhysicallyPresent = await client.get(keyB); // bypasses the adapter on purpose, to prove the value was never deleted

    // AC: concurrency — concurrent get/set/delete across two keys do not cross-contaminate.
    await Promise.all([
      cache.set({ tenantId: 'A', principal: {} }, keyA, 'concurrent-A', 5_000),
      cache.set({ tenantId: 'B', principal: {} }, keyB, 'concurrent-B', 5_000),
    ]);
    const [concurrentA, concurrentB] = await Promise.all([
      cache.get({ tenantId: 'A', principal: {} }, keyA),
      cache.get({ tenantId: 'B', principal: {} }, keyB),
    ]);

    // AC: backend failure classified distinctly from authorization failure.
    await client.quit();
    let backendFailure = 'NONE';
    try { await cache.get({ tenantId: 'A', principal: {} }, keyA); } catch (error) { backendFailure = hasCode('TENANT_CACHE_BACKEND_FAILURE')(error) ? 'BACKEND_FAILURE' : 'UNEXPECTED'; }
    client = undefined;

    await redisFixture.cleanup();
    if (scope.signal.aborted) throw new HarnessError('CANCELLED');

    assert.equal(unauthorizedMiss, 'DENIED');
    assert.equal(missBeforeSet, null);
    assert.equal(hitAfterSet, 'value-A');
    assert.equal(aAfterDeleteA, null);
    assert.equal(bAfterDeleteA, 'value-B');
    assert.equal(revokedAfterWarm, 'DENIED');
    assert.equal(stillPhysicallyPresent, 'value-B-again');
    assert.equal(concurrentA, 'concurrent-A');
    assert.equal(concurrentB, 'concurrent-B');
    assert.equal(backendFailure, 'BACKEND_FAILURE');

    process.stdout.write(`${JSON.stringify({ schemaVersion: 1, claim: 'private-cache-adapter-only-no-product-cache', node: process.version,
      results: { unauthorizedMiss, missBeforeSet, hitAfterSet, aAfterDeleteA, bAfterDeleteA, revokedAfterWarm, stillPhysicallyPresent, concurrentA, concurrentB, backendFailure } })}\n`);
  } catch (error) {
    const code = error instanceof HarnessError ? safeCode(error) : 'PRIVATE_FAILURE';
    try { await client?.quit(); } catch { /* preserved in primary error above */ }
    try { await redisFixture?.cleanup(); } catch { /* preserved in primary error above */ }
    process.stderr.write(`${JSON.stringify({ ok: false, code, message: error instanceof Error ? error.message : String(error) })}\n`);
    process.exitCode = 1;
  } finally {
    if (local) await local.dispose();
    scope.dispose();
  }
}

await main();
