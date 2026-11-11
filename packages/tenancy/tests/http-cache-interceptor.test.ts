import 'reflect-metadata';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import type { IncomingMessage } from 'node:http';
import { test } from 'node:test';
import { Controller, Get, Module, Post } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import { createTenantCache, TenantCacheError } from '../src/cache/adapter.js';
import type { TenantCacheBackend } from '../src/cache/adapter.js';
import { createTenantHttpCacheInterceptor } from '../src/nest/cache-interceptor.js';
import type { TenantAccessRequest, TenantAuthorizer } from '../src/contracts.js';

function memoryBackend(): TenantCacheBackend & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    async get(key) { return store.get(key) ?? null; },
    async set(key, value) { store.set(key, value); },
    async delete(key) { store.delete(key); },
  };
}

interface Req { headers: Record<string, string | undefined>; method: string; url: string }
function accessFromHeader(req: Req): TenantAccessRequest {
  const tenantId = req.headers['x-tenant'];
  if (!tenantId) throw new Error('missing x-tenant header');
  return { tenantId, principal: {} };
}

let getCalls = 0;
let postCalls = 0;
class ProbeController {
  get(): { count: number } { getCalls++; return { count: getCalls }; }
  post(): { count: number } { postCalls++; return { count: postCalls }; }
}
// Decorators applied as plain function calls (not `@Decorator` syntax) — same
// pattern already established in tests/support/nest-http-app.ts for this
// project's TypeScript/decorator configuration.
Controller()(ProbeController);
Get('probe')(ProbeController.prototype, 'get', Object.getOwnPropertyDescriptor(ProbeController.prototype, 'get')!);
Post('probe')(ProbeController.prototype, 'post', Object.getOwnPropertyDescriptor(ProbeController.prototype, 'post')!);
class ProbeModule {}
Module({ controllers: [ProbeController] })(ProbeModule);

interface HttpReply { status: number; body: string }
function http(url: string, method: string, headers: Record<string, string>): Promise<HttpReply> {
  return new Promise((resolve, reject) => {
    const req = request(url, { method, headers }, (res: IncomingMessage) => {
      let body = '';
      res.on('data', chunk => { body += chunk; });
      res.on('end', () => resolve({ status: res.statusCode ?? 0, body }));
    });
    req.on('error', reject);
    req.end();
  });
}

async function bootApp(authorizer: TenantAuthorizer): Promise<{ app: INestApplication; url: string; backend: TenantCacheBackend & { store: Map<string, string> } }> {
  const backend = memoryBackend();
  const cache = createTenantCache(backend, authorizer);
  const interceptor = createTenantHttpCacheInterceptor(cache, {
    app: 'probe-app', environment: 'test', version: 'v1', ttlMs: 60_000, access: req => accessFromHeader(req as Req),
  });
  const app = await NestFactory.create(ProbeModule, new ExpressAdapter(), { logger: false });
  app.useGlobalInterceptors(interceptor);
  await app.listen(0);
  const address = app.getHttpServer().address();
  const port = typeof address === 'object' && address !== null ? address.port : 0;
  return { app, url: `http://127.0.0.1:${port}`, backend };
}

test('GET is cached: repeated calls from the same tenant do not re-invoke the handler', async () => {
  getCalls = 0; postCalls = 0;
  const authorizer: TenantAuthorizer = { authorize: async access => ({ tenantId: access.tenantId }) };
  const { app, url } = await bootApp(authorizer);
  try {
    const first = await http(`${url}/probe`, 'GET', { 'x-tenant': 'A' });
    const second = await http(`${url}/probe`, 'GET', { 'x-tenant': 'A' });
    assert.equal(first.body, second.body);
    assert.equal(getCalls, 1);
  } finally { await app.close(); }
});

test('POST is never cached (GET-only conservative default): handler re-invoked every call', async () => {
  getCalls = 0; postCalls = 0;
  const authorizer: TenantAuthorizer = { authorize: async access => ({ tenantId: access.tenantId }) };
  const { app, url } = await bootApp(authorizer);
  try {
    const first = await http(`${url}/probe`, 'POST', { 'x-tenant': 'A' });
    const second = await http(`${url}/probe`, 'POST', { 'x-tenant': 'A' });
    assert.notEqual(first.body, second.body);
    assert.equal(postCalls, 2);
  } finally { await app.close(); }
});

test('different tenants get independent cache entries, no cross-tenant sharing', async () => {
  getCalls = 0; postCalls = 0;
  const authorizer: TenantAuthorizer = { authorize: async access => ({ tenantId: access.tenantId }) };
  const { app, url } = await bootApp(authorizer);
  try {
    const a1 = await http(`${url}/probe`, 'GET', { 'x-tenant': 'A' });
    await http(`${url}/probe`, 'GET', { 'x-tenant': 'B' });
    const a2 = await http(`${url}/probe`, 'GET', { 'x-tenant': 'A' });
    assert.equal(a1.body, a2.body); // A's second call hit A's own cache entry
    assert.equal(getCalls, 2); // one real invocation per tenant, not shared
  } finally { await app.close(); }
});

test('revoke-after-warm: a cached response becomes inaccessible once the principal is revoked (auth before hit, never served stale)', async () => {
  getCalls = 0; postCalls = 0;
  let authorized = true;
  const authorizer: TenantAuthorizer = { authorize: async access => authorized ? { tenantId: access.tenantId } : null };
  const { app, url, backend } = await bootApp(authorizer);
  try {
    const first = await http(`${url}/probe`, 'GET', { 'x-tenant': 'A' });
    assert.equal(first.status, 200);
    assert.equal(backend.store.size, 1); // the response really did get cached
    authorized = false;
    const second = await http(`${url}/probe`, 'GET', { 'x-tenant': 'A' });
    assert.notEqual(second.status, 200); // denied, not a cache hit
    assert.equal(backend.store.size, 1); // still physically present, just inaccessible via the adapter
  } finally { await app.close(); }
});

test('revoked backend error surfaces as TenantCacheError, not silently swallowed as a miss', async () => {
  const backend = memoryBackend();
  const authorizer: TenantAuthorizer = { authorize: async () => null };
  const cache = createTenantCache(backend, authorizer);
  await assert.rejects(cache.get({ tenantId: 'A', principal: {} }, 'k'), (error: unknown) => error instanceof TenantCacheError && error.code === 'TENANT_CACHE_UNAUTHORIZED');
});
