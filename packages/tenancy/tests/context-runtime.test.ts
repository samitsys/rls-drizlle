// Authoring015: no PostgreSQL proof. Successful authorization stops at acquire.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import pg from 'pg';
import { defineRlsContext, TenancyError } from '../src/index.js';
import type { ContextAuthorizer, ContextDimensions, ContextProfiles } from '../src/index.js';
import { createContextDatabase } from '../src/drizzle/index.js';
import { contextRelations } from './support/context-test-schema.js';
import { CONTEXT_IDS as ids } from './support/context-fixture-cases.js';
import { ContextScope } from '../src/context/context-scope.js';
import { assertContextBudget, captureResolution } from '../src/context/values.js';
import { assertContextInventoryCoherence, ContextFixtureAuthorizer, fixtureContext, executeContextFixture, verifyContextRuntimeRole } from './support/context-fixture.js';
import { parseInventoryV2Json } from '../src/cli/inventory-v2.js';

function definition() {
  return defineRlsContext({
    dimensions: {
      organization: { settingKey: 'app.tenant_id', type: 'uuid' },
      subject: { settingKey: 'app.user_id', type: 'uuid' },
      accounts: { settingKey: 'app.account_scope', type: 'uuid[]' },
      label: { settingKey: 'app.organization_text', type: 'text' },
    },
    profiles: {
      identity: { allowed: ['subject'], required: ['subject'], empty: {} },
      organization: { allowed: ['organization'], required: ['organization'], empty: {} },
      accounts: { allowed: ['organization', 'accounts', 'subject'], required: ['organization', 'accounts'], empty: { accounts: 'deny' } },
      accounts_subject: { allowed: ['organization', 'accounts', 'subject'], required: ['organization', 'accounts', 'subject'], empty: { accounts: 'deny' } },
      optional_allow: { allowed: ['subject', 'accounts'], required: ['subject'], empty: { accounts: 'allow' } },
      optional_deny: { allowed: ['subject', 'accounts'], required: ['subject'], empty: { accounts: 'deny' } },
      text: { allowed: ['label'], required: ['label'], empty: {} },
    },
  });
}
type Definition = ReturnType<typeof definition>;
type Authorizer = ContextAuthorizer<Definition['dimensions'], Definition['profiles']>;
const code = (expected: string) => (error: unknown) => {
  assert.ok(error instanceof TenancyError); assert.equal(error.code, expected);
  assert.equal(Object.hasOwn(error, 'cause'), false); return true;
};
const configInvalid = (value: unknown) => assert.throws(() => Reflect.apply(defineRlsContext, undefined, [value]), code('CONTEXT_CONFIG_INVALID'));
const capture = (value: unknown): Definition => Reflect.apply(defineRlsContext, undefined, [value]) as Definition;

async function beforeAcquire(work: (rig: { pool: pg.Pool; acquired(): number; sentinel: Error }) => Promise<void>): Promise<void> {
  const pool = new pg.Pool({ host: '127.0.0.1', port: 1, database: 'never-connect', user: 'never-connect', password: 'never-connect', max: 1 });
  let count = 0;
  const sentinel = new Error('TEST_ACQUIRE_STOP');
  // A real Pool's public acquisition is deliberately a throwing boundary. Never
  // fabricate a native PoolClient/Drizzle transaction or claim SQL coverage.
  Object.defineProperty(pool, 'connect', { value: (callback: (error: Error) => void) => { count++; callback(sentinel); } });
  try { await work({ pool, acquired: () => count, sentinel }); }
  finally { await pool.end(); }
}
function rawAuthorizer(value: unknown): Authorizer {
  return { authorize: async () => value } as Authorizer;
}
function db(pool: pg.Pool, authorizer: Authorizer) {
  return createContextDatabase({ pool, relations: contextRelations, context: definition(), authorizer });
}

test('CTX bootstrap snapshots only own data; does not freeze consumer config', () => {
  const input = { dimensions: { subject: { settingKey: 'app.user_id', type: 'uuid' as const } },
    profiles: { identity: { allowed: ['subject'], required: ['subject'], empty: {} } } };
  const snapshot = capture(input);
  input.dimensions.subject.settingKey = 'app.changed'; input.profiles.identity.allowed.push('other');
  assert.equal(snapshot.dimensions.subject.settingKey, 'app.user_id');
  assert.deepEqual(snapshot.profiles.identity.allowed, ['subject']);
  assert.ok(Object.isFrozen(snapshot)); assert.ok(Object.isFrozen(snapshot.dimensions.subject));
  assert.ok(Object.isFrozen(snapshot.profiles.identity.allowed)); assert.equal(Object.isFrozen(input), false);
});

test('CTX accessors/prototypes/symbols/own undefined/array holes rejected without getter execution', () => {
  let getters = 0;
  const valid = () => ({ dimensions: { subject: { settingKey: 'app.user_id', type: 'uuid' } },
    profiles: { identity: { allowed: ['subject'], required: ['subject'], empty: {} } } });
  const getter = valid(); Object.defineProperty(getter.dimensions.subject, 'type', { enumerable: true, get() { getters++; return 'uuid'; } });
  const inherited = Object.assign(Object.create({ extra: true }) as object, valid());
  const symbol = { ...valid(), [Symbol('private')]: true };
  const sparse = valid(); sparse.profiles.identity.allowed = []; sparse.profiles.identity.allowed.length = 1;
  assert.equal(Object.hasOwn(sparse.profiles.identity.allowed, '0'), false);
  const extraArray = valid(); Object.assign(extraArray.profiles.identity.required, { extra: undefined });
  const arrayGetter = valid(); Object.defineProperty(arrayGetter.profiles.identity.allowed, '0', { enumerable: true, get() { getters++; return 'subject'; } });
  const pollutedArray = valid(); Object.setPrototypeOf(pollutedArray.profiles.identity.allowed, Object.create(Array.prototype) as object);
  for (const input of [getter, inherited, symbol, { ...valid(), limits: undefined }, sparse, extraArray, arrayGetter, pollutedArray]) configInvalid(input);
  assert.equal(getters, 0);
});

test('CTX config referential integrity, exact empty rules and no implicit admin', () => {
  const valid = definition();
  const base = { dimensions: { subject: valid.dimensions.subject, accounts: valid.dimensions.accounts }, profiles: {} };
  for (const profile of [
    { allowed: [], required: [], empty: {} },
    { allowed: ['subject'], required: [], empty: {} },
    { allowed: ['subject'], required: ['accounts'], empty: {} },
    { allowed: ['subject', 'subject'], required: ['subject'], empty: {} },
    { allowed: ['subject'], required: ['subject', 'subject'], empty: {} },
    { allowed: ['subject', 'missing'], required: ['subject'], empty: {} },
    { allowed: ['subject', 'accounts'], required: ['subject'], empty: {} },
    { allowed: ['subject', 'accounts'], required: ['accounts'], empty: { accounts: 'allow' } },
    { allowed: ['subject', 'accounts'], required: ['subject'], empty: { accounts: 'allow', subject: 'allow' } },
  ]) configInvalid({ ...base, profiles: { identity: profile } });
  configInvalid({ dimensions: { a: valid.dimensions.subject, b: valid.dimensions.subject }, profiles: { p: { allowed: ['a', 'b'], required: ['a'], empty: {} } } });
  configInvalid({ dimensions: { subject: valid.dimensions.subject, unused: valid.dimensions.organization }, profiles: { p: { allowed: ['subject'], required: ['subject'], empty: {} } } });
});

function sized(dimensionsCount: number, profileCount: number) {
  const dimensions: Record<string, { settingKey: string; type: 'text' }> = {};
  for (let n = 0; n < dimensionsCount; n++) dimensions[`d${n}`] = { settingKey: `app.d${n}`, type: 'text' };
  const profiles: Record<string, { allowed: string[]; required: string[]; empty: object }> = {};
  for (let n = 0; n < profileCount; n++) profiles[`p${n}`] = { allowed: Object.keys(dimensions), required: ['d0'], empty: {} };
  return { dimensions, profiles };
}
test('CTX bootstrap budgets at dimension16/profile32/logical48/GUC63 and +1', () => {
  assert.doesNotThrow(() => capture(sized(16, 32))); configInvalid(sized(17, 32)); configInvalid(sized(16, 33));
  const named = (name: string, key: string) => ({ dimensions: { [name]: { settingKey: key, type: 'text' } },
    profiles: { [name]: { allowed: [name], required: [name], empty: {} } } });
  assert.doesNotThrow(() => capture(named('a'.repeat(48), `app.${'a'.repeat(59)}`)));
  configInvalid(named('a'.repeat(49), 'app.key')); configInvalid(named('a', `app.${'a'.repeat(60)}`));
  for (const name of ['constructor', 'prototype', 'Upper', 'valid\n', '_prefix', 'a-b']) configInvalid(named(name, 'app.key'));
  for (const key of ['app.key\n', 'APP.key', 'app.key.extra', 'app.é', 'app.key ']) configInvalid(named('a', key));
});

const lowercaseAccount = '01234567-89ab-cdef-0123-456789abcdef';
const uppercaseAccounts = [lowercaseAccount.toUpperCase()];
const lowercaseUuidFormat = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const invalidValues: readonly [unknown, string][] = [
  [null, 'CONTEXT_RESOLUTION_INVALID'], [undefined, 'CONTEXT_RESOLUTION_INVALID'], ['', 'CONTEXT_RESOLUTION_INVALID'],
  ['{}', 'CONTEXT_RESOLUTION_INVALID'], [[], 'CONTEXT_EMPTY_DENIED'], [[ids.accountA, ids.accountA], 'CONTEXT_RESOLUTION_INVALID'],
  [uppercaseAccounts, 'CONTEXT_RESOLUTION_INVALID'], [[null], 'CONTEXT_RESOLUTION_INVALID'],
];
for (const [value, expected] of invalidValues) test(`CTX accounts ${JSON.stringify(value)} rejects before acquire`, async () => {
  if (value === uppercaseAccounts) {
    assert.match(lowercaseAccount, lowercaseUuidFormat);
    assert.notEqual(uppercaseAccounts[0], lowercaseAccount);
    assert.match(uppercaseAccounts[0]!, /[A-F]/);
    assert.doesNotMatch(uppercaseAccounts[0]!, lowercaseUuidFormat);
  }
  await beforeAcquire(async r => {
    const database = db(r.pool, rawAuthorizer({ profile: 'accounts', values: { organization: ids.organizationA, accounts: value } }));
    await assert.rejects(database.transaction({ profile: 'accounts', principal: {} }, async () => assert.fail('work')), code(expected));
    assert.equal(r.acquired(), 0);
  });
});

test('CTX required missing vs optional omitted/null/undefined and independent empty allow', async () => {
  await beforeAcquire(async r => {
    for (const values of [{}, { subject: ids.subjectA }]) {
      await assert.rejects(db(r.pool, rawAuthorizer({ profile: 'accounts', values })).transaction({ profile: 'accounts', principal: {} }, async () => 1), code('CONTEXT_REQUIRED_MISSING'));
    }
    for (const accounts of [null, undefined]) await assert.rejects(db(r.pool, rawAuthorizer({ profile: 'optional_allow', values: { subject: ids.subjectA, accounts } }))
      .transaction({ profile: 'optional_allow', principal: {} }, async () => 1), code('CONTEXT_RESOLUTION_INVALID'));
    await assert.rejects(db(r.pool, rawAuthorizer({ profile: 'optional_deny', values: { subject: ids.subjectA, accounts: [] } }))
      .transaction({ profile: 'optional_deny', principal: {} }, async () => 1), code('CONTEXT_EMPTY_DENIED'));
    assert.equal(r.acquired(), 0);
    for (const values of [{ subject: ids.subjectA }, { subject: ids.subjectA, accounts: [] }]) {
      await assert.rejects(db(r.pool, rawAuthorizer({ profile: 'optional_allow', values }))
        .transaction({ profile: 'optional_allow', principal: {} }, async () => assert.fail('work')), error => error === r.sentinel);
    }
    assert.equal(r.acquired(), 2); // allowed setup reaches the real acquire boundary
  });
});

test('CTX canonical authorizer only: candidate spoof/mismatch/downgrade and accessor privacy', async () => {
  await beforeAcquire(async r => {
    const candidates = { subject: 'CANARY_UNVERIFIED_SUBJECT', profile: 'organization' }, principal = { token: 'CANARY_PRINCIPAL' };
    let received = 0;
    class BoundAuthorizer implements Authorizer {
      readonly subject = ids.subjectA;
      async authorize(request: Parameters<Authorizer['authorize']>[0]) {
        assert.equal(this.subject, ids.subjectA); assert.equal(request.principal, principal); assert.equal(request.candidates, candidates); received++;
        return { profile: 'identity' as const, values: { subject: this.subject } };
      }
    }
    await assert.rejects(db(r.pool, new BoundAuthorizer()).transaction({ profile: 'identity', principal, candidates }, async () => 1), error => error === r.sentinel);
    assert.equal(received, 1); assert.equal(Object.isFrozen(candidates), false); assert.equal(Object.isFrozen(principal), false);
    const before = r.acquired();
    for (const resolution of [null, { profile: 'organization', values: { organization: ids.organizationA } },
      { profile: 'identity', values: { subject: ids.subjectA, organization: ids.organizationA } },
      { profile: 'identity', values: { subject: ids.subjectA }, source: 'CANARY_SOURCE' }]) {
      await assert.rejects(db(r.pool, rawAuthorizer(resolution)).transaction({ profile: 'identity', principal, candidates }, async () => 1),
        code(resolution === null ? 'CONTEXT_ACCESS_DENIED' : 'CONTEXT_RESOLUTION_INVALID'));
    }
    let getters = 0;
    const getterResolution = { profile: 'identity', values: { get subject() { getters++; return ids.subjectA; } } };
    await assert.rejects(db(r.pool, rawAuthorizer(getterResolution)).transaction({ profile: 'identity', principal }, async () => 1), code('CONTEXT_RESOLUTION_INVALID'));
    assert.equal(getters, 0); assert.equal(r.acquired(), before);
    const failed: Authorizer = { authorize: async () => { throw new Error('CANARY_PRIVATE_CAUSE'); } };
    await assert.rejects(db(r.pool, failed).transaction({ profile: 'identity', principal }, async () => 1), code('CONTEXT_AUTHORIZATION_FAILED'));
  });
});

test('CTX invalid access never invokes authorize or acquire, including getter/prototype/symbol', async () => {
  await beforeAcquire(async r => {
    let calls = 0, getters = 0;
    const database = db(r.pool, { authorize: async () => { calls++; return null; } });
    const accessor = { principal: {}, get profile() { getters++; return 'identity'; } };
    for (const value of [null, undefined, {}, { profile: 'identity' }, { profile: 'identity', principal: null },
      { profile: 'unknown', principal: {} }, { profile: 'identity', principal: {}, tenantId: 'CANARY' },
      { profile: 'identity', principal: {}, [Symbol('extra')]: 1 }, accessor,
      Object.assign(Object.create({ profile: 'identity' }) as object, { principal: {} })]) {
      await assert.rejects(async () => Reflect.apply(database.transaction, database, [value, async () => 1]), code('CONTEXT_ACCESS_REQUIRED'));
    }
    assert.equal(calls, 0); assert.equal(getters, 0); assert.equal(r.acquired(), 0);
  });
});

test('CTX runtime value text UTF8 boundary1024 and UUID array cardinality128/+1', async () => {
  await beforeAcquire(async r => {
    for (const label of ['a', 'é', 'a'.repeat(1024), 'é'.repeat(512)]) await assert.rejects(db(r.pool, rawAuthorizer({ profile: 'text', values: { label } }))
      .transaction({ profile: 'text', principal: {} }, async () => 1), error => error === r.sentinel);
    const before = r.acquired();
    for (const label of ['a'.repeat(1025), 'é'.repeat(513), '', ' a', 'a ', 'a\0b', '\ud800', 'valid\n']) {
      await assert.rejects(db(r.pool, rawAuthorizer({ profile: 'text', values: { label } })).transaction({ profile: 'text', principal: {} }, async () => 1), code('CONTEXT_RESOLUTION_INVALID'));
    }
    assert.equal(r.acquired(), before);
    const accounts = Array.from({ length: 128 }, (_, n) => `00000000-0000-4000-8000-${n.toString(16).padStart(12, '0')}`);
    await assert.rejects(db(r.pool, rawAuthorizer({ profile: 'accounts', values: { organization: ids.organizationA, accounts } }))
      .transaction({ profile: 'accounts', principal: {} }, async () => 1), error => error === r.sentinel);
    accounts.push('ffffffff-ffff-4fff-8fff-ffffffffffff');
    const atLimit = r.acquired();
    await assert.rejects(db(r.pool, rawAuthorizer({ profile: 'accounts', values: { organization: ids.organizationA, accounts } }))
      .transaction({ profile: 'accounts', principal: {} }, async () => 1), code('CONTEXT_RESOLUTION_INVALID'));
    assert.equal(r.acquired(), atLimit);
  });
});

test('CTX factory recaptures config and disallows legacy keys / getter authorize without invocation', async () => {
  await beforeAcquire(async r => {
    let getters = 0;
    const options = { pool: r.pool, relations: contextRelations, context: definition(), authorizer: rawAuthorizer(null) };
    for (const invalid of [{ ...options, settingKey: 'app.key' }, { ...options, tenantIdType: 'uuid' },
      { ...options, limits: undefined }, { ...options, authorizer: { get authorize() { getters++; return async () => null; } } },
      { ...options, context: { ...options.context, profiles: {} } }]) {
      assert.throws(() => Reflect.apply(createContextDatabase, undefined, [invalid]), code('CONTEXT_CONFIG_INVALID'));
    }
    const accessor = { ...options }; Object.defineProperty(accessor, 'pool', { enumerable: true, get() { getters++; return r.pool; } });
    assert.throws(() => Reflect.apply(createContextDatabase, undefined, [accessor]), code('CONTEXT_CONFIG_INVALID'));
    for (const key of ['pool', 'relations', 'authorizer', 'context']) {
      assert.throws(() => Reflect.apply(createContextDatabase, undefined, [{ ...options, [key]: undefined }]), code('CONTEXT_CONFIG_INVALID'));
    }
    assert.equal(getters, 0); assert.equal(r.acquired(), 0);
  });
});

// Positive public type control for dynamic but still closed configuration.
const dimensions: ContextDimensions = { subject: { settingKey: 'app.user_id', type: 'uuid' } };
const profiles: ContextProfiles<typeof dimensions> = { identity: { allowed: ['subject'], required: ['subject'], empty: {} } };
void [dimensions, profiles];

test('CTX budgets8192/32768 inclusive and +1; public cardinality precedes unreachable single-value budget', () => {
  assert.doesNotThrow(() => assertContextBudget(8192, 32768));
  for (const [value, total] of [[8193, 32768], [8192, 32769], [-1, 1], [1, NaN], [0.5, 1]]) {
    assert.throws(() => assertContextBudget(value!, total!), code('CONTEXT_RESOLUTION_INVALID'));
  }
  // A uuid[128] serializes to4737 bytes; text<=1024. Thus8192 cannot be
  // reached publicly by a valid single value. Keep the helper check above.
  const array = Array.from({ length: 128 }, (_, n) => `00000000-0000-0000-0000-${n.toString(16).padStart(12, '0')}`);
  const config = definition();
  const captured = captureResolution(config, 'accounts', { profile: 'accounts', values: { organization: ids.organizationA, accounts: array } });
  assert.equal(Buffer.byteLength(captured.settings.find(setting => setting.settingKey === 'app.account_scope')!.value), 4737);
  array.push('ffffffff-ffff-ffff-ffff-ffffffffffff');
  assert.throws(() => captureResolution(config, 'accounts', { profile: 'accounts', values: { organization: ids.organizationA, accounts: array } }), code('CONTEXT_RESOLUTION_INVALID'));
});

test('CTX aggregate budget public boundary uses key+serialized bytes, not cardinality-only', () => {
  const d: Record<string, { settingKey: string; type: 'uuid[]' }> = {};
  const names = Array.from({ length: 7 }, (_, n) => `d${n}`);
  for (const name of names) d[name] = { settingKey: `app.${name}`, type: 'uuid[]' };
  const config = defineRlsContext({ dimensions: d, profiles: { p: { allowed: names, required: names, empty: Object.fromEntries(names.map(name => [name, 'deny' as const])) } } });
  const uuids = Array.from({ length: 128 }, (_, n) => `00000000-0000-0000-0000-${n.toString(16).padStart(12, '0')}`);
  const values = Object.fromEntries(names.map(name => [name, uuids]));
  // Seven maximum arrays cross32768 while each value/key/count is valid.
  assert.throws(() => captureResolution(config, 'p', { profile: 'p', values }), code('CONTEXT_RESOLUTION_INVALID'));
  values.d6 = uuids.slice(0, 117);
  assert.doesNotThrow(() => captureResolution(config, 'p', { profile: 'p', values }));
  // Exact32768 is not attainable with this homogeneous UUID-only fixture
  // (serialized lengths are1+37n); helper covers its exact boundary above.
});

test('CTX resolution hostile descriptors, arrays and traps never invoke getters/acquire', async () => {
  await beforeAcquire(async r => {
    let getters = 0;
    const sparse: string[] = []; sparse.length = 1;
    assert.equal(Object.hasOwn(sparse, '0'), false);
    const accessor = [ids.accountA], extra = [ids.accountA];
    Object.defineProperty(accessor, '0', { enumerable: true, get() { getters++; return ids.accountA; } });
    Object.assign(extra, { extra: undefined });
    for (const values of [
      { subject: ids.subjectA, extra: undefined },
      Object.assign(Object.create({ inherited: true }) as object, { subject: ids.subjectA }),
      { subject: ids.subjectA, [Symbol('private')]: 1 },
      { get subject() { getters++; return ids.subjectA; } },
      new Proxy({}, { ownKeys() { throw new Error('CANARY_CAPTURE'); } }),
    ]) await assert.rejects(db(r.pool, rawAuthorizer({ profile: 'identity', values })).transaction({ profile: 'identity', principal: {} }, async () => 1), code('CONTEXT_RESOLUTION_INVALID'));
    for (const accounts of [sparse, accessor, extra, Object.setPrototypeOf([ids.accountA], null) as unknown,
      new Proxy([ids.accountA], { getOwnPropertyDescriptor() { throw new Error('CANARY_CAPTURE'); } })]) {
      await assert.rejects(db(r.pool, rawAuthorizer({ profile: 'accounts', values: { organization: ids.organizationA, accounts } }))
        .transaction({ profile: 'accounts', principal: {} }, async () => 1), code('CONTEXT_RESOLUTION_INVALID'));
    }
    assert.equal(getters, 0); assert.equal(r.acquired(), 0);
  });
});

test('CTX scope snapshots arrays before work await, preserves order, freezes only own snapshots', async () => {
  const config = definition(), raw = [ids.accountB, ids.accountA];
  const resolution: { profile: string; values: { organization: string; accounts: string[] } } = { profile: 'accounts', values: { organization: ids.organizationA, accounts: raw } };
  const entered = Promise.withResolvers<void>(), resume = Promise.withResolvers<void>();
  const scope = new ContextScope(config, rawAuthorizer(resolution));
  const pending = scope.execute({ profile: 'accounts', principal: {} }, async (metadata, settings) => {
    entered.resolve(); await resume.promise;
    assert.deepEqual(metadata.values.accounts, [ids.accountB, ids.accountA]);
    assert.equal(settings.find(item => item.settingKey === 'app.account_scope')?.value, `{${ids.accountB},${ids.accountA}}`);
    assert.ok(Object.isFrozen(metadata)); assert.ok(Object.isFrozen(metadata.values)); assert.ok(Object.isFrozen(metadata.values.accounts));
    return metadata.values.organization;
  });
  void pending.then(() => entered.resolve(), () => entered.resolve());
  try { await entered.promise; raw.reverse(); raw.push(ids.accountA); resolution.values.organization = ids.organizationB; }
  finally { resume.resolve(); }
  assert.equal(await pending, ids.organizationA); assert.equal(Object.isFrozen(raw), false);
});

test('CTX optional empty serializes literal{}; canonical source and closed descendant frame', async () => {
  const scope = new ContextScope(definition(), rawAuthorizer({ profile: 'optional_allow', values: { subject: ids.subjectA, accounts: [] } }));
  const start = Promise.withResolvers<void>(); let descendant: Promise<unknown> | undefined;
  await scope.execute({ profile: 'optional_allow', principal: {} }, async (metadata, settings) => {
    assert.deepEqual(Object.keys(metadata).sort(), ['profile', 'values']);
    assert.equal(settings.find(item => item.settingKey === 'app.account_scope')?.value, '{}');
    await assert.rejects(scope.execute({ profile: 'optional_allow', principal: {} }, async () => 1), code('TENANT_TRANSACTION_REENTRY'));
    descendant = start.promise.then(() => scope.execute({ profile: 'optional_allow', principal: {} }, async () => 1));
    void descendant.catch(() => {});
  });
  start.resolve(); assert.ok(descendant); await assert.rejects(descendant, code('TENANT_SCOPE_CLOSED'));
});

test('CTX null-prototype own maps are positive, traps and nonenumerable config remain private', () => {
  const d = Object.assign(Object.create(null) as Record<string, unknown>, { subject: { settingKey: 'app.user_id', type: 'uuid' } });
  const p = Object.assign(Object.create(null) as Record<string, unknown>, { identity: { allowed: ['subject'], required: ['subject'], empty: {} } });
  assert.doesNotThrow(() => capture({ dimensions: d, profiles: p }));
  configInvalid(new Proxy({}, { getPrototypeOf() { throw new Error('CANARY_CAPTURE'); } }));
  const hidden = { dimensions: d, profiles: p }; Object.defineProperty(hidden, 'profiles', { enumerable: false }); configInvalid(hidden);
});

test('CTX private runtime/inventory coherence uses static required profiles, never JSON as runtime authority', () => {
  const root = import.meta.url.endsWith('.ts') ? './fixtures/' : '../../tests/fixtures/';
  const source = readFileSync(new URL(`${root}doctor-context-inventory.json`, import.meta.url), 'utf8');
  const parsed = parseInventoryV2Json(source); assert.ok(parsed.ok);
  const profiles = { 'context_fixture.organization_text': 'text', 'context_fixture.organizations': 'organization',
    'context_fixture.identities': 'identity', 'context_fixture.accounts': 'accounts_subject', 'context_fixture.children': 'accounts_subject' } as const;
  assert.doesNotThrow(() => assertContextInventoryCoherence(fixtureContext, parsed.inventory, profiles));
  assert.throws(() => assertContextInventoryCoherence(fixtureContext, parsed.inventory, { ...profiles, 'context_fixture.accounts': 'accounts' }), /CONTEXT_INVENTORY_INCOHERENT/);
  assert.throws(() => assertContextInventoryCoherence(fixtureContext, parsed.inventory, { ...profiles, 'context_fixture.accounts': 'optional_allow' }), /CONTEXT_INVENTORY_INCOHERENT/);
  assert.throws(() => assertContextInventoryCoherence(fixtureContext, parsed.inventory, {}), /CONTEXT_INVENTORY_INCOHERENT/);
  const changed = parseInventoryV2Json(source.replace('app.user_id', 'app.other_user')); assert.ok(changed.ok);
  assert.throws(() => assertContextInventoryCoherence(fixtureContext, changed.inventory, profiles), /CONTEXT_INVENTORY_INCOHERENT/);
});

test('CTX membership fixture rejects Cartesian cross-org grants and cloned principal before acquire', async () => {
  await beforeAcquire(async r => {
    const authority = new ContextFixtureAuthorizer();
    const database = createContextDatabase({ pool: r.pool, context: fixtureContext, relations: contextRelations, authorizer: authority });
    for (const candidates of [{ organization: ids.organizationB, accounts: [ids.accountA] },
      { organization: ids.organizationA, accounts: [ids.accountB] }, { profile: 'identity' }]) {
      await assert.rejects(database.transaction({ profile: 'accounts_subject', principal: authority.principalA, candidates }, async () => 1), code('CONTEXT_ACCESS_DENIED'));
    }
    await assert.rejects(database.transaction({ profile: 'identity', principal: { ...authority.principalA } }, async () => 1), code('CONTEXT_ACCESS_DENIED'));
    assert.equal(r.acquired(), 0);
  });
});

test('CTX request/config/method captured once across pending authorization without freezing opaque inputs', async () => {
  const input = { dimensions: { subject: { settingKey: 'app.user_id', type: 'uuid' as const } },
    profiles: { identity: { allowed: ['subject'], required: ['subject'], empty: {} } } };
  const entered = Promise.withResolvers<void>(), resume = Promise.withResolvers<void>();
  const principal = {}, candidates = { claim: 'opaque' };
  const request: { profile: 'identity' | 'organization'; principal: object; candidates: { claim: string } } = { profile: 'identity', principal, candidates };
  const authority = { authorize: async (received: { readonly principal: unknown; readonly candidates?: unknown }) => {
    assert.equal(received.principal, principal); assert.equal(received.candidates, candidates); entered.resolve(); await resume.promise;
    return { profile: 'identity' as const, values: { subject: ids.subjectA } };
  } };
  const scope = new ContextScope(capture(input), authority);
  const pending = scope.execute(request, async (metadata, settings) => {
    assert.equal(metadata.profile, 'identity'); assert.equal(metadata.values.subject, ids.subjectA);
    assert.deepEqual(settings, [{ settingKey: 'app.user_id', value: ids.subjectA }]);
  });
  void pending.then(() => entered.resolve(), () => entered.resolve());
  try {
    await entered.promise; request.profile = 'organization'; request.principal = {}; request.candidates = { claim: 'replacement' };
    input.dimensions.subject.settingKey = 'app.changed'; input.profiles.identity.allowed.push('other');
    authority.authorize = async () => { throw new Error('MUTATED_METHOD_MUST_NOT_RUN'); };
  } finally { resume.resolve(); }
  await pending;
  assert.equal(Object.isFrozen(principal), false); assert.equal(Object.isFrozen(candidates), false); assert.equal(Object.isFrozen(authority), false);
});

test('CTX host helper rejects structural/remote targets, config bags and extra args before effects', async () => {
  let effects = 0;
  const fake = { async preflight() { effects++; }, async endpoint() { effects++; return { host: 'foreign.invalid' }; } };
  for (const args of [[fake, 'serial', async () => {}], [fake, { max: 1 }, async () => {}], [fake, 'serial', async () => {}, { sql: 'SELECT CANARY_SQL' }]]) {
    await assert.rejects(async () => Reflect.apply(executeContextFixture, undefined, args));
  }
  assert.equal(effects, 0);
  const role = { session: 'fixture_app', current: 'fixture_app', pid: 1, super: false, bypass: false, createdb: false, createrole: false,
    replication: false, memberships: 0, owns: false, dbcreate: false, temporary: false, tables: 5, grants: true, schema: true };
  assert.doesNotThrow(() => verifyContextRuntimeRole([role]));
  for (const changes of [{ super: true }, { bypass: true }, { owns: true }, { memberships: 1 }, { tables: 4 }, { grants: false }, { schema: false }, { temporary: true }, { pid: 0 }, { pid: -1 }]) {
    assert.throws(() => verifyContextRuntimeRole([{ ...role, ...changes }]));
  }
});
