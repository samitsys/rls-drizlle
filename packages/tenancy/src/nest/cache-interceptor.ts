import { defer, of, switchMap, tap } from 'rxjs';
import type { Observable } from 'rxjs';
import type { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common';
import type { TenantCacheAdapter } from '../cache/adapter.js';
import { resourceKey } from '../cache/resource-key.js';
import type { TenantAccessRequest } from '../contracts.js';

export interface TenantHttpCacheOptions {
  readonly app: string;
  readonly environment: string;
  readonly version: string;
  readonly ttlMs: number;
  /**
   * Reads the already-authenticated access claim off the request. This
   * interceptor never authenticates anything itself — "No TenancyModule/
   * guard bypass per resource" (X04-03 TSV): it only runs after an
   * existing guard has already set the claim, and throws if it is
   * missing, same as every other consumer of that claim.
   */
  readonly access: (request: unknown) => TenantAccessRequest;
  /** Extra response-varying dimensions beyond method+path+tenant (query shape, locale, Accept header, etc.) — omitting one that actually varies the response breaks correctness, not just cache efficiency. */
  readonly scope?: (request: unknown) => readonly string[];
}

/**
 * Caches GET responses only (X04-03 TSV: "GET-only conservative
 * proposal; method exceptions require explicit decision" — no implicit
 * extension to other methods). Method eligibility is checked BEFORE any
 * key/metadata work, so a non-GET request never even computes a
 * `resourceKey` or touches the cache. Authorization happens on every
 * request via the underlying `TenantCacheAdapter` (fresh per call, never
 * cached) — "Auth before hit".
 */
export function createTenantHttpCacheInterceptor(cache: TenantCacheAdapter, options: TenantHttpCacheOptions): NestInterceptor {
  return {
    intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
      const request = context.switchToHttp().getRequest<{ method: string; url: string }>();
      if (request.method !== 'GET') return next.handle();
      return defer(() => {
        const access = options.access(request);
        const scope = options.scope?.(request);
        const key = resourceKey({
          app: options.app, environment: options.environment, resource: request.url,
          version: options.version, tenantId: access.tenantId, ...(scope === undefined ? {} : { scope }),
        });
        return cache.get(access, key).then(hit => ({ access, key, hit }));
      }).pipe(switchMap(({ access, key, hit }) => {
        if (hit !== null) return of(JSON.parse(hit) as unknown);
        return next.handle().pipe(tap(response => { void cache.set(access, key, JSON.stringify(response), options.ttlMs); }));
      }));
    },
  };
}
