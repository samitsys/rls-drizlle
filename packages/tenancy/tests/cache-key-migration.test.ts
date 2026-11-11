import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTenantCache } from '../src/cache/adapter.js';
import type { TenantCacheBackend } from '../src/cache/adapter.js';
import { invalidateResourceKey } from '../src/cache/key-migration.js';
import { resourceKey } from '../src/cache/resource-key.js';
import type { TenantAuthorizer } from '../src/contracts.js';

function memoryBackend(): TenantCacheBackend {
  const store = new Map<string, string>();
  return {
    async get(key) { return store.get(key) ?? null; },
    async set(key, value) { store.set(key, value); },
    async delete(key) { store.delete(key); },
  };
}

const allow: TenantAuthorizer = { authorize: async access => ({ tenantId: access.tenantId }) };
const base = { app: 'app1', environment: 'prod', resource: 'invoice', version: 'v1' };

test('invalidateResourceKey deletes exactly the owned key, not a sibling with a different tenant', async () => {
  const cache = createTenantCache(memoryBackend(), allow);
  const access = { tenantId: 'A', principal: {} };
  const dims = { ...base, tenantId: 'A' };
  const dimsB = { ...base, tenantId: 'B' };
  await cache.set(access, resourceKey(dims), 'value-A', 60_000);
  await cache.set({ tenantId: 'B', principal: {} }, resourceKey(dimsB), 'value-B', 60_000);

  await invalidateResourceKey(cache, access, dims);

  assert.equal(await cache.get(access, resourceKey(dims)), null);
  assert.equal(await cache.get({ tenantId: 'B', principal: {} }, resourceKey(dimsB)), 'value-B');
});

test('invalidateResourceKey does not affect a sibling with a different version (old/new coexistence)', async () => {
  const cache = createTenantCache(memoryBackend(), allow);
  const access = { tenantId: 'A', principal: {} };
  const oldDims = { ...base, tenantId: 'A', version: 'v1' };
  const newDims = { ...base, tenantId: 'A', version: 'v2' };
  await cache.set(access, resourceKey(oldDims), 'old-format', 60_000);
  await cache.set(access, resourceKey(newDims), 'new-format', 60_000);

  await invalidateResourceKey(cache, access, oldDims);

  assert.equal(await cache.get(access, resourceKey(oldDims)), null);
  assert.equal(await cache.get(access, resourceKey(newDims)), 'new-format');
});

test('invalidateResourceKey reauthorizes (never a bypass around the cache adapter)', async () => {
  const deny: TenantAuthorizer = { authorize: async () => null };
  const cache = createTenantCache(memoryBackend(), deny);
  await assert.rejects(invalidateResourceKey(cache, { tenantId: 'A', principal: {} }, { ...base, tenantId: 'A' }));
});
