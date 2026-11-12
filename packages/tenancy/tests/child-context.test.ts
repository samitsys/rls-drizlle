import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defineRlsContext } from '../src/context/config.js';
import { buildScopeMap, createChildContextResolver } from '../src/context/child-context.js';
import { TenancyError } from '../src/errors.js';

const context = defineRlsContext({
  dimensions: {
    organization: { settingKey: 'app.tenant_id', type: 'uuid' },
    subject: { settingKey: 'app.user_id', type: 'uuid' },
    accounts: { settingKey: 'app.account_scope', type: 'uuid[]' },
  },
  profiles: {
    identity: { allowed: ['subject'], required: ['subject'], empty: {} },
    organization: { allowed: ['organization'], required: ['organization'], empty: {} },
    accounts: { allowed: ['organization', 'accounts', 'subject'], required: ['organization', 'accounts'], empty: { accounts: 'deny' } },
    accounts_subject: { allowed: ['organization', 'accounts', 'subject'], required: ['organization', 'accounts', 'subject'], empty: { accounts: 'deny' } },
  },
});
const org = '11111111-1111-4111-8111-111111111111', orgB = '22222222-2222-4222-8222-222222222222';
const subject = '33333333-3333-4333-8333-333333333333', subjectB = '44444444-4444-4444-8444-444444444444';
const accountA = '55555555-5555-4555-8555-555555555555', accountB = '66666666-6666-4666-8666-666666666666';
const keys = ['app.account_scope', 'app.tenant_id', 'app.user_id'];

function ownCode(reason: unknown, expected: string): void {
  assert.ok(reason instanceof TenancyError); assert.equal(reason.code, expected);
}
async function rejects(work: () => Promise<unknown>, expected: string): Promise<void> {
  await assert.rejects(work, (reason: unknown) => { ownCode(reason, expected); return true; });
}

test('buildScopeMap defaults every dimension key to empty string, overlays only present settings', () => {
  const map = buildScopeMap(keys, [{ settingKey: 'app.tenant_id', value: org }]);
  assert.equal(map.get('app.tenant_id'), org);
  assert.equal(map.get('app.user_id'), '');
  assert.equal(map.get('app.account_scope'), '');
  assert.equal(map.size, 3);
});

test('narrowing accounts_subject -> organization (required already resolved by parent) succeeds, apply/restore computed from parent scope', async () => {
  const resolve = createChildContextResolver(context, { authorize: async request =>
    request.profile === 'organization' ? { profile: 'organization', values: { organization: org } } : null });
  const parentScope = buildScopeMap(keys, [
    { settingKey: 'app.tenant_id', value: org }, { settingKey: 'app.user_id', value: subject },
    { settingKey: 'app.account_scope', value: `{${accountA}}` },
  ]);
  const parent = { metadata: { profile: 'accounts_subject' as const, values: { organization: org, subject, accounts: [accountA] } }, scope: parentScope };
  const result = await resolve({ profile: 'organization', principal: {} }, parent);
  assert.deepEqual(result.metadata, { profile: 'organization', values: { organization: org } });
  assert.deepEqual(result.apply, [{ settingKey: 'app.tenant_id', value: org }]);
  // Restore captures the PARENT's current value for every key the child touches.
  assert.deepEqual(result.restore, [{ settingKey: 'app.tenant_id', value: org }]);
  assert.equal(result.scope.get('app.tenant_id'), org); // unchanged (same org)
  assert.equal(result.scope.get('app.user_id'), subject); // untouched key keeps the parent's value
});

test('narrowing accounts_subject -> identity (required already resolved) succeeds', async () => {
  const resolve = createChildContextResolver(context, { authorize: async () => ({ profile: 'identity', values: { subject } }) });
  const parent = { metadata: { profile: 'accounts_subject' as const, values: { organization: org, subject, accounts: [accountA] } },
    scope: buildScopeMap(keys, [{ settingKey: 'app.tenant_id', value: org }, { settingKey: 'app.user_id', value: subject }, { settingKey: 'app.account_scope', value: `{${accountA}}` }]) };
  const result = await resolve({ profile: 'identity', principal: {} }, parent);
  assert.deepEqual(result.metadata, { profile: 'identity', values: { subject } });
  assert.deepEqual(result.restore, [{ settingKey: 'app.user_id', value: subject }]);
});

test('widening organization -> accounts_subject is denied: required dimensions never resolved by the parent', async () => {
  const resolve = createChildContextResolver(context, { authorize: async () =>
    ({ profile: 'accounts_subject', values: { organization: org, subject, accounts: [accountA] } }) });
  const parent = { metadata: { profile: 'organization' as const, values: { organization: org } }, scope: buildScopeMap(keys, [{ settingKey: 'app.tenant_id', value: org }]) };
  await rejects(() => resolve({ profile: 'accounts_subject', principal: {} }, parent), 'CONTEXT_ESCALATION_DENIED');
});

test('widening identity -> organization is denied: parent never resolved organization at all', async () => {
  const resolve = createChildContextResolver(context, { authorize: async () => ({ profile: 'organization', values: { organization: org } }) });
  const parent = { metadata: { profile: 'identity' as const, values: { subject } }, scope: buildScopeMap(keys, []) };
  await rejects(() => resolve({ profile: 'organization', principal: {} }, parent), 'CONTEXT_ESCALATION_DENIED');
});

test('child resolving a DIFFERENT organization than the parent is denied, even though both resolve it', async () => {
  const resolve = createChildContextResolver(context, { authorize: async () => ({ profile: 'organization', values: { organization: orgB } }) });
  const parent = { metadata: { profile: 'accounts_subject' as const, values: { organization: org, subject, accounts: [accountA] } },
    scope: buildScopeMap(keys, [{ settingKey: 'app.tenant_id', value: org }]) };
  await rejects(() => resolve({ profile: 'organization', principal: {} }, parent), 'CONTEXT_ESCALATION_DENIED');
});

test('child resolving a DIFFERENT subject than the parent is denied', async () => {
  const resolve = createChildContextResolver(context, { authorize: async () => ({ profile: 'identity', values: { subject: subjectB } }) });
  const parent = { metadata: { profile: 'accounts_subject' as const, values: { organization: org, subject, accounts: [accountA] } },
    scope: buildScopeMap(keys, []) };
  await rejects(() => resolve({ profile: 'identity', principal: {} }, parent), 'CONTEXT_ESCALATION_DENIED');
});

test('child accounts subset of parent accounts is allowed; a superset or disjoint set is denied', async () => {
  const parent = { metadata: { profile: 'accounts' as const, values: { organization: org, accounts: [accountA, accountB] } },
    scope: buildScopeMap(keys, [{ settingKey: 'app.tenant_id', value: org }, { settingKey: 'app.account_scope', value: `{${accountA},${accountB}}` }]) };
  const subsetResolve = createChildContextResolver(context, { authorize: async () => ({ profile: 'accounts', values: { organization: org, accounts: [accountA] } }) });
  const ok = await subsetResolve({ profile: 'accounts', principal: {} }, parent);
  assert.equal(ok.metadata.profile, 'accounts');
  assert.deepEqual(ok.metadata.profile === 'accounts' ? ok.metadata.values.accounts : undefined, [accountA]);

  const foreignResolve = createChildContextResolver(context, { authorize: async () => ({ profile: 'accounts', values: { organization: org, accounts: ['77777777-7777-4777-8777-777777777777'] } }) });
  await rejects(() => foreignResolve({ profile: 'accounts', principal: {} }, parent), 'CONTEXT_ESCALATION_DENIED');
});

test('child profile denied by the authorizer surfaces CONTEXT_ACCESS_DENIED, not escalation', async () => {
  const resolve = createChildContextResolver(context, { authorize: async () => null });
  const parent = { metadata: { profile: 'accounts_subject' as const, values: { organization: org, subject, accounts: [accountA] } }, scope: buildScopeMap(keys, []) };
  await rejects(() => resolve({ profile: 'identity', principal: {} }, parent), 'CONTEXT_ACCESS_DENIED');
});

test('authorizer throwing surfaces CONTEXT_AUTHORIZATION_FAILED, same as the root scope', async () => {
  const resolve = createChildContextResolver(context, { authorize: async () => { throw new Error('boom'); } });
  const parent = { metadata: { profile: 'accounts_subject' as const, values: { organization: org, subject, accounts: [accountA] } }, scope: buildScopeMap(keys, []) };
  await rejects(() => resolve({ profile: 'identity', principal: {} }, parent), 'CONTEXT_AUTHORIZATION_FAILED');
});

test('malformed child request is rejected before the authorizer is ever called', async () => {
  let calls = 0;
  const resolve = createChildContextResolver(context, { authorize: async () => { calls++; return null; } });
  const parent = { metadata: { profile: 'identity' as const, values: { subject } }, scope: buildScopeMap(keys, []) };
  for (const bad of [undefined, null, {}, { profile: 'identity' }, { profile: 'unknown-profile', principal: {} }, { profile: 'identity', principal: null }]) {
    await rejects(() => resolve(bad, parent), 'CONTEXT_ACCESS_REQUIRED');
  }
  assert.equal(calls, 0);
});
