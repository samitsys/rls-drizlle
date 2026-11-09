import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defineRlsContext, TenancyError } from '../src/index.js';
import { assertContextScopeEqual, createContextRuntime } from '../src/context/index.js';

const context = defineRlsContext({
  dimensions: { subject: { settingKey: 'app.user_id', type: 'text' }, organization: { settingKey: 'app.tenant_id', type: 'text' }, accounts: { settingKey: 'app.accounts', type: 'uuid[]' } },
  profiles: {
    identity: { allowed: ['subject'], required: ['subject'], empty: {} },
    identity_alias: { allowed: ['subject'], required: ['subject'], empty: {} },
    organization: { allowed: ['organization'], required: ['organization'], empty: {} },
    optional: { allowed: ['subject', 'accounts'], required: ['subject'], empty: { accounts: 'allow' } },
    required: { allowed: ['subject', 'accounts'], required: ['subject', 'accounts'], empty: { accounts: 'deny' } },
  },
});
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';
const identity = { profile: 'identity' as const, values: { subject: 'same' } };
const optional = (accounts?: readonly string[]) => ({ profile: 'optional' as const, values: { subject: 'same', ...(accounts === undefined ? {} : { accounts }) } });
const code = (name: string) => (error: unknown) => error instanceof TenancyError && error.code === name;
function compare(left: unknown, right: unknown, definition: unknown = context): unknown {
  return Reflect.apply(assertContextScopeEqual, undefined, [definition, left, right]);
}
test('022 scope equality: identical independent snapshots and key-order independence, no capability/normalization', () => {
  assert.equal(assertContextScopeEqual(context, identity, { profile: 'identity', values: { subject: 'same' } }), undefined);
  assertContextScopeEqual(context, optional([]), optional([])); assertContextScopeEqual(context, optional(), optional());
  assertContextScopeEqual(context, optional([A, B]), { profile: 'optional', values: { accounts: [A, B], subject: 'same' } });
  const fake = JSON.parse(JSON.stringify(identity)) as typeof identity;
  assert.equal(assertContextScopeEqual(context, fake, identity), undefined); // data equality does not authenticate fake
});
test('022 scope equality: full profile, exact strings, key presence and ordered arrays; sanitized mismatch', () => {
  for (const [left, right] of [
    [identity, { profile: 'identity_alias', values: { subject: 'same' } }],
    [identity, { profile: 'organization', values: { organization: 'same' } }],
    [identity, { profile: 'identity', values: { subject: 'Same' } }],
    [optional(), optional([])], [optional([A, B]), optional([B, A])], [optional([A]), optional([A, B])],
  ]) assert.throws(() => compare(left, right), error => {
    assert.ok(code('CONTEXT_SCOPE_MISMATCH')(error)); assert.ok(error instanceof Error);
    assert.equal(error.message, 'RLS context scopes do not match.'); assert.equal(Reflect.has(error, 'cause'), false);
    assert.deepEqual(Object.keys(error).sort(), ['code', 'name']); return true;
  });
});
test('022 scope equality: malformed typed inputs keep existing resolution/required/empty/config errors', () => {
  const malformed: readonly [unknown, string][] = [
    [null, 'CONTEXT_RESOLUTION_INVALID'], [{}, 'CONTEXT_RESOLUTION_INVALID'],
    [{ profile: 'unknown', values: {} }, 'CONTEXT_RESOLUTION_INVALID'],
    [{ profile: 'identity', values: {} }, 'CONTEXT_REQUIRED_MISSING'],
    [{ profile: 'identity', values: { subject: null } }, 'CONTEXT_RESOLUTION_INVALID'],
    [{ profile: 'identity', values: { subject: 'same', extra: true } }, 'CONTEXT_RESOLUTION_INVALID'],
    [{ profile: 'optional', values: { subject: 'same', accounts: undefined } }, 'CONTEXT_RESOLUTION_INVALID'],
    [{ profile: 'optional', values: { subject: 'same', accounts: null } }, 'CONTEXT_RESOLUTION_INVALID'],
    [{ profile: 'optional', values: { subject: 'same', accounts: [A, A] } }, 'CONTEXT_RESOLUTION_INVALID'],
    [{ profile: 'optional', values: { subject: 'same', accounts: ['AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA'] } }, 'CONTEXT_RESOLUTION_INVALID'],
    [{ profile: 'required', values: { subject: 'same', accounts: [] } }, 'CONTEXT_EMPTY_DENIED'],
  ];
  for (const [input, expected] of malformed) {
    assert.throws(() => compare(input, identity), code(expected)); assert.throws(() => compare(identity, input), code(expected));
  }
  assert.throws(() => compare(identity, identity, {}), code('CONTEXT_CONFIG_INVALID'));
});
test('022 scope equality: hostile descriptors/dense arrays/plain prototypes rejected without invoking getters', () => {
  let getters = 0;
  const array: string[] = [A]; Object.defineProperty(array, '0', { get() { getters++; return A; }, enumerable: true });
  const sparse: string[] = []; sparse.length = 1;
  for (const input of [
    { get profile() { getters++; return 'identity'; }, values: { subject: 'same' } },
    { profile: 'identity', get values() { getters++; return { subject: 'same' }; } },
    { profile: 'identity', values: { get subject() { getters++; return 'same'; } } },
    Object.assign(Object.create({}), identity), Object.defineProperty({ ...identity }, 'hidden', { value: 1 }),
    { ...identity, [Symbol('extra')]: true }, optional(array), optional(sparse),
    optional(Object.assign([A], { extra: true })), new Proxy({}, { ownKeys() { throw new Error('PRIVATE'); } }),
  ]) assert.throws(() => compare(input, input), code('CONTEXT_RESOLUTION_INVALID'));
  assert.equal(getters, 0);
});
test('022 scope equality: both boundaries authorize again; changed/revoked permission blocks effect before query analogue', async () => {
  const principal = {}; let allowed: string | null = 'A', authorizations = 0, queries = 0;
  const authorizer = { async authorize() {
    authorizations++; await Promise.resolve(); return allowed === null ? null : { profile: 'identity' as const, values: { subject: allowed } };
  } };
  const resource = createContextRuntime({ context, authorizer }), databaseAnalogue = createContextRuntime({ context, authorizer });
  const access = { profile: 'identity' as const, principal };
  await assert.rejects(resource.run(access, async resourceMetadata => {
    allowed = 'B'; return databaseAnalogue.run(access, async dbMetadata => {
      assertContextScopeEqual(context, resourceMetadata, dbMetadata); queries++; return 1;
    });
  }), code('CONTEXT_SCOPE_MISMATCH'));
  assert.equal(authorizations, 2); assert.equal(queries, 0);
  allowed = 'A';
  await assert.rejects(resource.run(access, async () => {
    allowed = null; return databaseAnalogue.run(access, async () => { queries++; });
  }), code('CONTEXT_ACCESS_DENIED'));
  assert.equal(authorizations, 4); assert.equal(queries, 0);
  // This unit test proves ordering only; the real pg composition lives in its SQL lane.
});
