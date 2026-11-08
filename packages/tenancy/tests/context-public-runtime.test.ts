import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Worker } from 'node:worker_threads';
import { defineRlsContext, TenancyError } from '../src/index.js';
import type { ContextAuthorizer, ContextMetadata, ContextResolution, TenantAuthorizer } from '../src/contracts.js';
import { createContextRuntime, createTenantRuntime } from '../src/context/index.js';
import type { ContextRuntime } from '../src/context/index.js';

const context = defineRlsContext({
  dimensions: { subject: { settingKey: 'app.user_id', type: 'uuid' }, organization: { settingKey: 'app.tenant_id', type: 'text' }, accounts: { settingKey: 'app.account_scope', type: 'uuid[]' } },
  profiles: {
    identity: { allowed: ['subject'], required: ['subject'], empty: {} },
    organization: { allowed: ['organization'], required: ['organization'], empty: {} },
    optional: { allowed: ['subject', 'accounts'], required: ['subject'], empty: { accounts: 'allow' } },
    required: { allowed: ['subject', 'accounts'], required: ['subject', 'accounts'], empty: { accounts: 'deny' } },
  },
});
type D = typeof context.dimensions;
type P = typeof context.profiles;
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';
const principal = { authenticatedInTest: true }, request = { profile: 'identity' as const, principal };
const code = (expected: string) => (reason: unknown) => reason instanceof TenancyError && reason.code === expected;
const allow: ContextAuthorizer<D, P> = { authorize: async () => ({ profile: 'identity', values: { subject: A } }) };
function jsRun(runtime: object, access: unknown, work: unknown): Promise<unknown> {
  const run: unknown = Reflect.get(runtime, 'run'); assert.ok(typeof run === 'function');
  const result: unknown = Reflect.apply(run, runtime, [access, work]); assert.ok(result instanceof Promise); return result;
}

test('022 public runtime: exact frozen accessor and awaited authorization, metadata only, opaque resources untouched', async () => {
  const entered = Promise.withResolvers<void>(), release = Promise.withResolvers<void>();
  let effects = 0, calls = 0;
  const candidates = { alias: 'candidate' };
  const authorizer: ContextAuthorizer<D, P> = {
    async authorize(access) {
      assert.equal(this, authorizer); assert.equal(access.principal, principal); assert.equal(access.candidates, candidates);
      calls++; entered.resolve(); await release.promise; return { profile: 'identity', values: { subject: A } };
    },
  };
  const runtime = createContextRuntime({ context, authorizer });
  assert.deepEqual(Object.keys(runtime), ['run']); assert.equal(Object.isFrozen(runtime), true);
  const descriptor = Object.getOwnPropertyDescriptor(runtime, 'run'); assert.ok(descriptor);
  assert.equal(descriptor.set, undefined); assert.equal('value' in descriptor, false); assert.equal(descriptor.configurable, false);
  assert.equal(runtime.run, runtime.run); assert.equal(Reflect.set(runtime, 'run', () => undefined), false);
  const result = runtime.run({ ...request, candidates }, async (...args) => {
    effects++; assert.equal(args.length, 1); const metadata = args[0];
    assert.deepEqual(Object.keys(metadata).sort(), ['profile', 'values']); assert.deepEqual(Object.keys(metadata.values), ['subject']);
    assert.equal(Object.isFrozen(metadata), true); assert.equal(Object.isFrozen(metadata.values), true); return metadata.values.subject;
  });
  await entered.promise; assert.equal(effects, 0); assert.equal(calls, 1); release.resolve(); assert.equal(await result, A);
  for (const resource of [principal, candidates, authorizer]) assert.equal(Object.isFrozen(resource), false);
  for (const key of ['current', 'settings', 'db', 'withoutTenant', 'close', 'principal', 'set']) assert.equal(Reflect.has(runtime, key), false);
});

test('022 public runtime: config captured synchronously, bound method/config/access snapshots cannot drift', async () => {
  const release = Promise.withResolvers<void>(); let captured: unknown;
  const definition = { dimensions: { subject: { settingKey: 'app.user_id', type: 'uuid' as const } }, profiles: { identity: { allowed: ['subject'] as const, required: ['subject'] as const, empty: {} } } };
  const authorizer = { async authorize(access: typeof request) { captured = access; await release.promise; return { profile: 'identity' as const, values: { subject: A } }; } };
  const options = { context: definition, authorizer }, runtime = createContextRuntime(options);
  const access = { ...request }, pending = runtime.run(access, async m => m.values.subject);
  access.principal = { authenticatedInTest: false }; definition.dimensions.subject.settingKey = 'app.changed';
  authorizer.authorize = async () => ({ profile: 'identity', values: { subject: B } });
  assert.equal((captured as typeof request).principal, principal); assert.equal(Object.isFrozen(captured), true);
  release.resolve(); assert.equal(await pending, A); assert.equal(await runtime.run(request, async m => m.values.subject), A);
});

test('022 public runtime: mutation after resolution does not change copied/frozen arrays; omitted differs from empty', async () => {
  const values = { subject: A, accounts: [A, B] }, resolution = { profile: 'optional' as const, values };
  const runtime = createContextRuntime({ context, authorizer: { authorize: async () => resolution } });
  await runtime.run({ profile: 'optional', principal }, async metadata => {
    values.subject = B; values.accounts.reverse(); values.accounts.push(A);
    assert.equal(metadata.values.subject, A); assert.deepEqual(metadata.values.accounts, [A, B]);
    assert.equal(Object.isFrozen(metadata.values.accounts), true);
  });
  for (const optional of [undefined, []]) {
    const runtime = createContextRuntime({ context, authorizer: { authorize: async () => ({ profile: 'optional', values: { subject: A, ...(optional === undefined ? {} : { accounts: optional }) } }) } });
    await runtime.run({ profile: 'optional', principal }, async metadata => { assert.equal(Object.hasOwn(metadata.values, 'accounts'), optional !== undefined); });
  }
});

test('022 public runtime: hostile config/access/resolution descriptors are refused without getter execution', async () => {
  let getters = 0;
  const factory = (input: unknown) => Reflect.apply(createContextRuntime, undefined, [input]);
  for (const input of [null, {}, { context, authorizer: allow, extra: true }, Object.assign(Object.create({}), { context, authorizer: allow }),
    { get context() { getters++; return context; }, authorizer: allow }, { context, get authorizer() { getters++; return allow; } },
    Object.defineProperty({ context, authorizer: allow }, 'hidden', { value: true }), { context, authorizer: allow, [Symbol('x')]: true }]) {
    assert.throws(() => factory(input), code('CONTEXT_CONFIG_INVALID'));
  }
  const runtime = createContextRuntime({ context, authorizer: allow }); let effects = 0;
  for (const access of [null, {}, { profile: 'unknown', principal }, { ...request, principal: undefined }, { ...request, extra: true },
    { profile: 'identity', get principal() { getters++; return principal; } }, Object.defineProperty({ ...request }, 'hidden', { value: 1 }),
    { ...request, [Symbol('x')]: 1 }, Object.assign(Object.create({}), request)]) {
    await assert.rejects(jsRun(runtime, access, async () => { effects++; }), code('CONTEXT_ACCESS_REQUIRED'));
  }
  for (const resolution of [{ profile: 'identity', get values() { getters++; return { subject: A }; } },
    { profile: 'identity', values: { get subject() { getters++; return A; } } }, { profile: 'identity', values: { subject: A }, extra: true },
    { profile: 'identity', values: { subject: A, [Symbol('x')]: 1 } }, new Proxy({}, { ownKeys() { throw new Error('PRIVATE_TRAP'); } })]) {
    const authorizer: ContextAuthorizer<D, P> = { authorize: async () => resolution as ContextResolution<D, P> };
    await assert.rejects(createContextRuntime({ context, authorizer }).run(request, async () => { effects++; }), code('CONTEXT_RESOLUTION_INVALID'));
  }
  assert.equal(getters, 0); assert.equal(effects, 0);
});

test('022 public runtime: denial/error/canonical validation preserves existing codes and effect0', async () => {
  const cases: readonly [unknown, string][] = [
    [null, 'CONTEXT_ACCESS_DENIED'], [undefined, 'CONTEXT_RESOLUTION_INVALID'],
    [{ profile: 'identity', values: {} }, 'CONTEXT_REQUIRED_MISSING'],
    [{ profile: 'identity', values: { subject: 'UPPERCASE-NOT-UUID' } }, 'CONTEXT_RESOLUTION_INVALID'],
    [{ profile: 'required', values: { subject: A, accounts: [] } }, 'CONTEXT_EMPTY_DENIED'],
    [{ profile: 'required', values: { subject: A, accounts: [A, A] } }, 'CONTEXT_RESOLUTION_INVALID'],
  ];
  let effects = 0;
  for (const [resolution, error] of cases) {
    const runtime = createContextRuntime({ context, authorizer: { authorize: async () => resolution as ContextResolution<D, P> | null } });
    const access = { profile: error === 'CONTEXT_EMPTY_DENIED' || (typeof resolution === 'object' && resolution !== null && Reflect.get(resolution, 'profile') === 'required') ? 'required' as const : 'identity' as const, principal };
    await assert.rejects(runtime.run(access, async () => { effects++; }), code(error));
  }
  const secret = new Error('PRIVATE_AUTHORIZER');
  const runtime = createContextRuntime({ context, authorizer: { authorize: async () => { throw secret; } } });
  await assert.rejects(runtime.run(request, async () => { effects++; }), reason => {
    assert.ok(code('CONTEXT_AUTHORIZATION_FAILED')(reason)); assert.notEqual(reason, secret); assert.equal(Reflect.has(reason as object, 'cause'), false); return true;
  });
  await assert.rejects(jsRun(createContextRuntime({ context, authorizer: allow }), request, null), code('CONTEXT_CONFIG_INVALID'));
  assert.equal(effects, 0);
});

test('022 public runtime: opaque falsy principals are not coerced; authorizer accessors are never evaluated', async () => {
  let getters = 0;
  for (const create of [createContextRuntime, createTenantRuntime]) {
    const authorizer = { get authorize() { getters++; return async () => null; } };
    const options = create === createContextRuntime ? { context, authorizer } : { tenantIdType: 'text', authorizer };
    assert.throws(() => Reflect.apply(create, undefined, [options]), code(create === createContextRuntime ? 'CONTEXT_CONFIG_INVALID' : 'TENANT_CONFIG_INVALID'));
  }
  assert.equal(getters, 0);
  for (const value of [false, 0, '']) {
    let authorizations = 0;
    const runtime = createContextRuntime({ context, authorizer: { async authorize(access) {
      authorizations++; assert.equal(access.principal, value); return null;
    } } });
    await assert.rejects(runtime.run({ profile: 'identity', principal: value }, async () => assert.fail('denied')), code('CONTEXT_ACCESS_DENIED'));
    assert.equal(authorizations, 1); // Core does not infer authorization from truthiness or shape.
  }
});

test('022 public runtime: same-instance authorizing/active reentry precedes invalid input; closed descendants cannot reopen', async () => {
  let calls = 0, effects = 0;
  let runtime: ContextRuntime<D, P>;
  const releaseLate = Promise.withResolvers<void>(); let late: Promise<unknown> | undefined;
  runtime = createContextRuntime({ context, authorizer: { async authorize() {
    calls++; await assert.rejects(jsRun(runtime, null, null), code('TENANT_TRANSACTION_REENTRY'));
    return { profile: 'identity', values: { subject: A } };
  } } });
  await runtime.run(request, async () => {
    effects++; await assert.rejects(runtime.run(request, async () => { effects++; }), code('TENANT_TRANSACTION_REENTRY'));
    await assert.rejects(jsRun(runtime, null, null), code('TENANT_TRANSACTION_REENTRY'));
    late = releaseLate.promise.then(() => jsRun(runtime, null, null)); void late.catch(() => {});
  });
  releaseLate.resolve(); assert.ok(late); await assert.rejects(late, code('TENANT_SCOPE_CLOSED'));
  assert.equal(calls, 1); assert.equal(effects, 1);
  assert.equal(await runtime.run(request, async () => 22), 22); assert.equal(calls, 2);
});

test('022 public runtime: callback throw/reject including falsy reasons is never converted to success; next ancestry works', async () => {
  const runtime = createContextRuntime({ context, authorizer: allow });
  for (const reason of [undefined, null, false, 0, '', new Error('WORK')]) for (const sync of [true, false]) {
    let caught = false, observed: unknown;
    const result = runtime.run(request, () => { if (sync) throw reason; return Promise.reject(reason); });
    assert.ok(result instanceof Promise);
    await result.then(() => assert.fail('unexpected success'), value => { caught = true; observed = value; });
    assert.equal(caught, true); assert.equal(observed, reason); assert.equal(await runtime.run(request, async () => 'again'), 'again');
  }
});

test('022 public runtime: concurrent A/B and independent runtimes have separate scopes, each reauthorizes', async () => {
  const both = Promise.withResolvers<void>(); let entered = 0, calls = 0;
  const runtime = createContextRuntime({ context, authorizer: { async authorize(access) {
    calls++; return { profile: 'organization', values: { organization: access.principal === principal ? 'A' : 'B' } };
  } } });
  const work = async (metadata: ContextMetadata<D, P, 'organization'>) => { if (++entered === 2) both.resolve(); await both.promise; return metadata.values.organization; };
  assert.deepEqual(await Promise.all([runtime.run({ profile: 'organization', principal }, work), runtime.run({ profile: 'organization', principal: {} }, work)]), ['A', 'B']);
  const other = createContextRuntime({ context, authorizer: { authorize: async () => { calls++; return { profile: 'organization', values: { organization: 'A' } }; } } });
  assert.equal(await runtime.run({ profile: 'organization', principal }, async outer => other.run({ profile: 'organization', principal }, async inner => { assert.equal(inner.values.organization, outer.values.organization); return 'independent'; })), 'independent');
  assert.equal(calls, 4);
});

test('022 tenant runtime: canonical getter exception once, denial, falsy errors, closed/reentry and exact config', async () => {
  let getters = 0, calls = 0;
  const authorizer: TenantAuthorizer = { async authorize() { calls++; return { get tenantId() { getters++; return 'canonical'; } }; } };
  const runtime = createTenantRuntime({ authorizer, tenantIdType: 'text' });
  assert.equal(runtime.run, runtime.run); assert.equal(Object.isFrozen(runtime), true);
  await runtime.run({ tenantId: 'alias', principal }, async metadata => {
    assert.deepEqual(metadata, { tenantId: 'canonical' }); assert.equal(Object.isFrozen(metadata), true);
    await assert.rejects(jsRun(runtime, null, null), code('TENANT_TRANSACTION_REENTRY'));
  });
  assert.equal(getters, 1); assert.equal(calls, 1);
  for (const reason of [undefined, false, new Error('LEGACY_AUTH')]) {
    let caught = false;
    const db = createTenantRuntime({ tenantIdType: 'text', authorizer: { authorize: async () => { throw reason; } } });
    await db.run({ tenantId: 'A', principal }, async () => assert.fail('denied')).then(() => assert.fail('unexpected'), value => { caught = true; assert.equal(value, reason); }); assert.equal(caught, true);
  }
  const denied = createTenantRuntime({ tenantIdType: 'text', authorizer: { authorize: async () => null } });
  await assert.rejects(denied.run({ tenantId: 'A', principal }, async () => assert.fail('denied')), code('TENANT_ACCESS_DENIED'));
  await assert.rejects(jsRun(runtime, { tenantId: 'A', principal: null }, async () => assert.fail('missing')), code('TENANT_ACCESS_REQUIRED'));
  await assert.rejects(jsRun(runtime, { tenantId: 'A', principal }, null), code('TENANT_CONFIG_INVALID'));
  for (const config of [{ authorizer, tenantIdType: 'other' }, { authorizer, tenantIdType: 'text', extra: true }, { get authorizer() { getters++; return authorizer; }, tenantIdType: 'text' }]) {
    assert.throws(() => Reflect.apply(createTenantRuntime, undefined, [config]), code('TENANT_CONFIG_INVALID'));
  }
  assert.equal(getters, 1);
  const release = Promise.withResolvers<void>(); let late: Promise<unknown> | undefined;
  await runtime.run({ tenantId: 'A', principal }, async () => { late = release.promise.then(() => jsRun(runtime, null, null)); void late.catch(() => {}); });
  release.resolve(); assert.ok(late); await assert.rejects(late, code('TENANT_SCOPE_CLOSED'));
  assert.equal(await runtime.run({ tenantId: 'A', principal }, async () => 1), 1);
});

test('022 public runtime: worker owns its own instance and exits without inheriting parent scope', async () => {
  const runtime = createTenantRuntime({ tenantIdType: 'text', authorizer: { authorize: async () => ({ tenantId: 'parent' }) } });
  await runtime.run({ tenantId: 'parent', principal }, async () => {
    const worker = new Worker(`const {parentPort}=require('node:worker_threads');
import(${JSON.stringify(new URL('../src/context/index.js', import.meta.url).href)}).then(async ({createTenantRuntime})=>{
 const runtime=createTenantRuntime({tenantIdType:'text',authorizer:{authorize:async()=>({tenantId:'worker'})}});
 parentPort.postMessage(await runtime.run({tenantId:'candidate',principal:{}},async m=>m.tenantId));
}).catch(e=>{throw e});`, { eval: true });
    try {
      const message = new Promise<unknown>((resolve, reject) => { worker.once('message', resolve); worker.once('error', reject); });
      assert.equal(await message, 'worker');
    } finally { await worker.terminate(); }
  });
});
