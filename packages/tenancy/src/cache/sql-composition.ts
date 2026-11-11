import type { TenantAccessRequest, TenantResolution } from '../contracts.js';
import type { TenantCacheAdapter } from './adapter.js';
import { resourceKey } from './resource-key.js';
import type { ResourceKeyDimensions } from './resource-key.js';

export class CacheSqlCompositionError extends Error {
  constructor(readonly code: 'TENANT_CACHE_SQL_UNAUTHORIZED' | 'TENANT_CACHE_SQL_SCOPE_DIVERGENCE') {
    super(code);
    this.name = 'CacheSqlCompositionError';
  }
}

export interface CachedTenantQueryOptions<TRow> {
  readonly cache: TenantCacheAdapter;
  readonly access: TenantAccessRequest;
  readonly dimensions: Omit<ResourceKeyDimensions, 'tenantId'>;
  readonly ttlMs: number;
  /** The same authorizer the caller's own DB-authorized query path uses — never a separate/looser check. */
  readonly authorize: (access: TenantAccessRequest) => Promise<TenantResolution | null>;
  readonly query: (resolution: TenantResolution) => Promise<TRow>;
  readonly serialize?: (row: TRow) => string;
  readonly deserialize?: (text: string) => TRow;
}

/**
 * Composes a cache lookup with a DB-authorized query so the resource's
 * canonical scope (the cache key) always matches what the DB actually
 * authorized — never a shortcut around authorization (X04-04 TSV: "not
 * skip-authorizer token"). Authorization is resolved once before even
 * checking the cache, driving the key; on a cache MISS, authorization is
 * resolved again immediately before the query ("miss divergence blocks
 * before query") — if the two resolutions disagree on tenant (a
 * principal revoked/reassigned between the two awaits), this throws
 * rather than caching the query's result under the first resolution's
 * key ("never cache B under A on revalidation divergence"). Never
 * changes the DB authorizer's own decision — only calls it.
 */
export async function cachedTenantQuery<TRow>(options: CachedTenantQueryOptions<TRow>): Promise<TRow> {
  const { cache, access, dimensions, ttlMs, query, authorize } = options;
  const serialize = options.serialize ?? ((row: TRow) => JSON.stringify(row));
  const deserialize = options.deserialize ?? ((text: string) => JSON.parse(text) as TRow);

  const resolution = await authorize(access);
  if (!resolution) throw new CacheSqlCompositionError('TENANT_CACHE_SQL_UNAUTHORIZED');
  const key = resourceKey({ ...dimensions, tenantId: resolution.tenantId });

  const hit = await cache.get(access, key);
  if (hit !== null) return deserialize(hit);

  const freshResolution = await authorize(access);
  if (!freshResolution) throw new CacheSqlCompositionError('TENANT_CACHE_SQL_UNAUTHORIZED');
  if (freshResolution.tenantId !== resolution.tenantId) throw new CacheSqlCompositionError('TENANT_CACHE_SQL_SCOPE_DIVERGENCE');

  const row = await query(freshResolution);
  await cache.set(access, key, serialize(row), ttlMs);
  return row;
}
