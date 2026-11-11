import type { TenantAccessRequest, TenantAuthorizer } from '../contracts.js';

/**
 * Storage-only contract: a backend never sees a tenant id or an
 * authorization decision, only opaque keys (already composed via
 * `resourceKey`, X04-01) and values. Scoping/isolation lives entirely in
 * the key, enforced by whoever composed it — this adapter's own job is
 * authorizing the CALLER before any storage access happens at all, not
 * scoping the storage itself (consistent with "No DB acquisition just to
 * authorize cache" — this never touches a database to authorize).
 */
export interface TenantCacheBackend {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlMs: number): Promise<void>;
  delete(key: string): Promise<void>;
}

export class TenantCacheError extends Error {
  constructor(readonly code: 'TENANT_CACHE_UNAUTHORIZED' | 'TENANT_CACHE_BACKEND_FAILURE', options?: { cause?: unknown }) {
    super(code, options);
    this.name = 'TenantCacheError';
  }
}

export interface TenantCacheAdapter {
  get(access: TenantAccessRequest, key: string): Promise<string | null>;
  set(access: TenantAccessRequest, key: string, value: string, ttlMs: number): Promise<void>;
  delete(access: TenantAccessRequest, key: string): Promise<void>;
}

/**
 * Wraps a storage backend so EVERY call (get/set/delete) reauthorizes
 * from scratch — never once at construction, never cached between calls.
 * A principal revoked after a value was cached ("warm") loses access on
 * the very next call, even though the value is still physically present
 * in the backend (ADR0018 posture: fail-closed per call, not per
 * session). Backend failures are classified separately from authorization
 * failures (`TENANT_CACHE_BACKEND_FAILURE` vs `TENANT_CACHE_UNAUTHORIZED`)
 * so a caller can tell "denied" from "storage is down" — error-versus-skip
 * policy on backend failure is left to the caller (X04-02 TSV), this
 * adapter never silently treats a backend failure as a cache miss.
 */
export function createTenantCache(backend: TenantCacheBackend, authorizer: TenantAuthorizer): TenantCacheAdapter {
  async function authorize(access: TenantAccessRequest): Promise<void> {
    const resolution = await authorizer.authorize(access);
    if (!resolution) throw new TenantCacheError('TENANT_CACHE_UNAUTHORIZED');
  }
  async function guarded<T>(work: () => Promise<T>): Promise<T> {
    try { return await work(); }
    catch (cause) { if (cause instanceof TenantCacheError) throw cause; throw new TenantCacheError('TENANT_CACHE_BACKEND_FAILURE', { cause }); }
  }
  return {
    async get(access, key) { await authorize(access); return guarded(() => backend.get(key)); },
    async set(access, key, value, ttlMs) { await authorize(access); return guarded(() => backend.set(key, value, ttlMs)); },
    async delete(access, key) { await authorize(access); return guarded(() => backend.delete(key)); },
  };
}
