import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resourceKey, ResourceKeyError, shortenResourceKey } from '../src/cache/resource-key.js';

const base = { app: 'app1', environment: 'prod', resource: 'invoice', version: 'v1', tenantId: 'A' };

test('deterministic: same dimensions always produce the same key', () => {
  assert.equal(resourceKey(base), resourceKey({ ...base }));
});

test('A/B same key: different tenantId always produces a different key', () => {
  assert.notEqual(resourceKey(base), resourceKey({ ...base, tenantId: 'B' }));
});

test('two apps/resources: varying any single dimension produces a different key', () => {
  const variants = [
    { ...base, app: 'app2' }, { ...base, environment: 'staging' }, { ...base, resource: 'order' },
    { ...base, version: 'v2' }, { ...base, scope: ['locale=en'] },
  ];
  const keys = new Set([resourceKey(base), ...variants.map(resourceKey)]);
  assert.equal(keys.size, variants.length + 1);
});

test('framing prevents separator-collision ambiguity between differently-split dimensions', () => {
  // Naive ":"-joined encoding would collide these two very differently
  // structured inputs into the same string; netstring framing must not.
  const a = resourceKey({ app: '1:a', environment: 'b', resource: 'r', version: 'v', tenantId: 't' });
  const b = resourceKey({ app: '1', environment: 'a:b', resource: 'r', version: 'v', tenantId: 't' });
  assert.notEqual(a, b);
});

test('unicode dimensions are distinct from visually similar ASCII and stay deterministic', () => {
  const unicode = resourceKey({ ...base, resource: 'café' });
  const ascii = resourceKey({ ...base, resource: 'cafe' });
  assert.notEqual(unicode, ascii);
  assert.equal(unicode, resourceKey({ ...base, resource: 'café' }));
});

test('long dimension values still produce a deterministic key, no silent truncation', () => {
  const long = 'x'.repeat(10_000);
  const key = resourceKey({ ...base, resource: long });
  assert.equal(key, resourceKey({ ...base, resource: long }));
  assert.notEqual(key, resourceKey({ ...base, resource: long.slice(0, 9_999) }));
});

test('empty dimension throws (no raw fallback), including an empty scope entry', () => {
  assert.throws(() => resourceKey({ ...base, app: '' }), (error: unknown) => error instanceof ResourceKeyError && error.code === 'EMPTY_DIMENSION');
  assert.throws(() => resourceKey({ ...base, scope: [''] }), (error: unknown) => error instanceof ResourceKeyError && error.code === 'EMPTY_DIMENSION');
});

test('shortenResourceKey: deterministic bounded-length digest, distinct keys stay distinct', () => {
  const keyA = resourceKey(base);
  const keyB = resourceKey({ ...base, tenantId: 'B' });
  const shortA = shortenResourceKey(keyA);
  assert.equal(shortA, shortenResourceKey(keyA));
  assert.notEqual(shortA, shortenResourceKey(keyB));
  assert.equal(shortA.length, 64);
});
