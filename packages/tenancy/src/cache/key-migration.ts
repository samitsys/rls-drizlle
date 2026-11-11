import type { TenantAccessRequest } from '../contracts.js';
import type { TenantCacheAdapter } from './adapter.js';
import { resourceKey } from './resource-key.js';
import type { ResourceKeyDimensions } from './resource-key.js';

/**
 * Explicitly invalidates ONE owned resource key — never a wildcard or
 * whole-store sweep (X04-05 TSV: "No whole-store reset or wildcard
 * cleanup of unowned resources"). The caller must know exactly which
 * dimensions identify the stale entry; there is no discovery/bus
 * mechanism here ("No generic invalidation bus in core") and no
 * cross-app/cross-tenant deletion is possible — the dimensions
 * themselves are the only thing that can ever be deleted, so a caller
 * can only ever invalidate exactly what it can compose a key for.
 *
 * A `version` bump is the default migration path, not deletion: entries
 * under an old `version` dimension are simply never read again once
 * callers move to the new version, and expire on their own TTL (old/new
 * coexist, as approved by X04-05 TSV). Use this function only to force
 * an entry gone before its TTL — e.g. it is known to be wrong, not just
 * a stale-but-otherwise-fine format.
 */
export async function invalidateResourceKey(cache: TenantCacheAdapter, access: TenantAccessRequest, dimensions: ResourceKeyDimensions): Promise<void> {
  await cache.delete(access, resourceKey(dimensions));
}
