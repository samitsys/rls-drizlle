import { createHash } from 'node:crypto';

/**
 * Canonical response-scope dimensions for a cache key: app/environment/
 * resource/version namespaces (X04-01), plus the tenant and any extra
 * scope dimensions (locale, query shape, etc.) that make two otherwise
 * identical resources genuinely distinct responses.
 */
export interface ResourceKeyDimensions {
  readonly app: string;
  readonly environment: string;
  readonly resource: string;
  readonly version: string;
  readonly tenantId: string;
  readonly scope?: readonly string[];
}

export class ResourceKeyError extends Error {
  constructor(readonly code: 'EMPTY_DIMENSION') { super(code); this.name = 'ResourceKeyError'; }
}

/**
 * Netstring-style framing (`${byteLength}:${value}`): each dimension is
 * self-delimiting by its own length prefix, so dimensions are concatenated
 * directly with no separator at all. This is what makes the encoding
 * unambiguous regardless of content — a separator character (even one
 * chosen to be "unlikely") can always appear inside a real value and
 * collide two different dimension splits into the same joined string;
 * a length prefix cannot be spoofed by the framed value itself.
 */
function frame(value: string): string {
  return `${Buffer.byteLength(value, 'utf8')}:${value}`;
}

/**
 * Composes a canonical, unambiguous cache key from the resource's
 * dimensions. No raw fallback: an empty dimension throws rather than
 * silently producing an ambiguous/collidable key. Deterministic — the
 * same dimensions always produce the same key, different dimensions
 * (including just a different `scope` entry) always produce a different
 * key. Final max-length/normalization policy is intentionally open
 * (X04-01 TSV); see `shortenResourceKey` for callers that need a bounded
 * length — that is key-identity compression, not an ACL or anonymization
 * guarantee.
 */
export function resourceKey(dimensions: ResourceKeyDimensions): string {
  const { app, environment, resource, version, tenantId, scope = [] } = dimensions;
  const values = [app, environment, resource, version, tenantId, ...scope];
  for (const value of values) if (value === '') throw new ResourceKeyError('EMPTY_DIMENSION');
  return values.map(frame).join('');
}

/** Bounded-length identity compression (SHA-256 hex). Not an ACL check, not anonymization — a caller still needs its own authorization before trusting any cached value. */
export function shortenResourceKey(key: string): string {
  return createHash('sha256').update(key, 'utf8').digest('hex');
}
