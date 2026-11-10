import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TenantAccessRequest, TenantAuthorizer, TenantResolution } from '../src/contracts.js';
import type { TenantTransportAdapter } from '../src/transport/contracts.js';
import { deliverWithAuthorization, TenantTransportError } from '../src/transport/dispatch.js';
import type { TenantTransportErrorCode } from '../src/transport/dispatch.js';

interface Envelope { readonly tenantId?: string; readonly body: string; readonly delivered?: TenantResolution; }

const allow: TenantAuthorizer['authorize'] = async request => ({ tenantId: request.tenantId });
const deny: TenantAuthorizer['authorize'] = async () => null;

function hasCode(code: TenantTransportErrorCode) {
  return (error: unknown): boolean => {
    assert.ok(error instanceof TenantTransportError);
    assert.equal(error.code, code);
    return true;
  };
}

const consumerAdapter: TenantTransportAdapter<Envelope> = {
  extractContext: envelope => envelope.tenantId === undefined ? undefined : { tenantId: envelope.tenantId, principal: { subject: 'transport-actor' } },
};
const producerAdapter: TenantTransportAdapter<Envelope> = {
  injectContext: (envelope, resolution) => ({ ...envelope, delivered: resolution }),
};
const bothAdapter: TenantTransportAdapter<Envelope> = { ...consumerAdapter, ...producerAdapter };
const emptyAdapter: TenantTransportAdapter<Envelope> = {};

function authorizer(authorize: TenantAuthorizer['authorize'] = allow): TenantAuthorizer { return { authorize }; }

test('delivers to handle only after extracting and authorizing', async () => {
  let authorizations = 0;
  let handled: [Envelope, TenantResolution] | undefined;
  const auth = authorizer(async request => { authorizations++; return { tenantId: request.tenantId }; });
  const envelope: Envelope = { tenantId: 'A', body: 'payload' };
  await deliverWithAuthorization(consumerAdapter, auth, envelope, async (e, r) => { handled = [e, r]; });
  assert.equal(authorizations, 1);
  assert.deepEqual(handled, [envelope, { tenantId: 'A' }]);
});

test('adapter without extractContext always fails closed, never reaches handle', async () => {
  let works = 0;
  await assert.rejects(
    deliverWithAuthorization(emptyAdapter, authorizer(), { body: 'x' }, async () => { works++; }),
    hasCode('TENANT_TRANSPORT_CONTEXT_MISSING'));
  assert.equal(works, 0);
});

test('envelope with no extractable context fails closed, never reaches handle', async () => {
  let works = 0;
  await assert.rejects(
    deliverWithAuthorization(consumerAdapter, authorizer(), { body: 'no tenant claim' }, async () => { works++; }),
    hasCode('TENANT_TRANSPORT_CONTEXT_MISSING'));
  assert.equal(works, 0);
});

test('denied/revoked authorization fails closed, never reaches handle', async () => {
  let works = 0;
  await assert.rejects(
    deliverWithAuthorization(consumerAdapter, authorizer(deny), { tenantId: 'A', body: 'x' }, async () => { works++; }),
    hasCode('TENANT_TRANSPORT_UNAUTHORIZED'));
  assert.equal(works, 0);
});

test('reauthorizes per delivery: a principal revoked after extraction is denied, not cached', async () => {
  let revoked = false;
  const auth = authorizer(async request => revoked ? null : { tenantId: request.tenantId });
  const envelope: Envelope = { tenantId: 'A', body: 'retry' };
  await deliverWithAuthorization(consumerAdapter, auth, envelope, async () => {});
  revoked = true; // Simulates authorization being revoked between the first delivery and a retry.
  await assert.rejects(
    deliverWithAuthorization(consumerAdapter, auth, envelope, async () => { throw new Error('must not be called'); }),
    hasCode('TENANT_TRANSPORT_UNAUTHORIZED'));
});

test('producer-only adapter needs no extractContext to inject on the outbound path', async () => {
  // Producer-only adapters are not reachable through deliverWithAuthorization
  // (that function is for inbound delivery); this proves injectContext alone
  // is usable without ever implementing extractContext.
  const resolution: TenantResolution = { tenantId: 'A' };
  const result = producerAdapter.injectContext!({ body: 'outbound' }, resolution);
  assert.deepEqual(result, { body: 'outbound', delivered: resolution });
  assert.equal(producerAdapter.extractContext, undefined);
});

test('an adapter implementing both directions works through the same dispatcher', async () => {
  let handled = 0;
  await deliverWithAuthorization(bothAdapter, authorizer(), { tenantId: 'B', body: 'x' }, async () => { handled++; });
  assert.equal(handled, 1);
  const injected = bothAdapter.injectContext!({ body: 'y' }, { tenantId: 'B' });
  assert.deepEqual(injected, { body: 'y', delivered: { tenantId: 'B' } });
});

test('handle failures propagate; the dispatcher does not swallow application errors', async () => {
  await assert.rejects(
    deliverWithAuthorization(consumerAdapter, authorizer(), { tenantId: 'A', body: 'x' }, async () => { throw new Error('application-error'); }),
    /application-error/);
});

test('access request passed to authorize comes from extractContext, unmodified', async () => {
  let seen: TenantAccessRequest | undefined;
  const auth = authorizer(async request => { seen = request; return { tenantId: request.tenantId }; });
  await deliverWithAuthorization(consumerAdapter, auth, { tenantId: 'C', body: 'x' }, async () => {});
  assert.deepEqual(seen, { tenantId: 'C', principal: { subject: 'transport-actor' } });
});
