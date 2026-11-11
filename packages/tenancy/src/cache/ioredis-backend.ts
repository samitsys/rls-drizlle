import type { Redis } from 'ioredis';
import type { TenantCacheBackend } from './adapter.js';

/** Thin real-backend binding over an already-connected ioredis client. */
export function ioredisBackend(client: Redis): TenantCacheBackend {
  return {
    async get(key) { return client.get(key); },
    async set(key, value, ttlMs) { await client.set(key, value, 'PX', ttlMs); },
    async delete(key) { await client.del(key); },
  };
}
