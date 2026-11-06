import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TenantScope } from '../src/context/tenant-scope.js';
import type { TenantAccessRequest, TenantAuthorizer } from '../src/contracts.js';
import { TenancyError, type TenancyErrorCode } from '../src/errors.js';
import * as entrypoint from '../src/index.js';

const access = (tenantId = 'A'): TenantAccessRequest => ({ tenantId, principal: { subject: 'actor' } });
const allow: TenantAuthorizer['authorize'] = async request => ({ tenantId: request.tenantId });
const scopeWith = (authorize: TenantAuthorizer['authorize'] = allow) => new TenantScope({
  authorizer: { authorize }, tenantIdType: 'text',
});
function hasCode(code: TenancyErrorCode) {
  return (error: unknown): boolean => {
    assert.ok(error instanceof TenancyError);
    assert.equal(error.code, code);
    return true;
  };
}

test('invalid configuration fails at construction', () => {
  for (const options of [undefined, null, {}, { authorizer: {} },
    { authorizer: { authorize: 42 }, tenantIdType: 'text' },
    { authorizer: { authorize: allow }, tenantIdType: 'other' }]) {
    assert.throws(() => new TenantScope(options as ConstructorParameters<typeof TenantScope>[0]),
      hasCode('TENANT_CONFIG_INVALID'));
  }
});

test('invalid access never reaches authorizer or work', async t => {
  for (const [label, input] of [
    ['missing', undefined], ['null', null], ['array', []], ['string', 'A'],
    ['no id', { principal: {} }], ['no principal', { tenantId: 'A' }],
    ['null principal', { tenantId: 'A', principal: null }],
    ...['', ' A', 'A ', '\t', 'A\0B'].map(id => [`id ${JSON.stringify(id)}`, { tenantId: id, principal: {} }]),
    ['numeric id', { tenantId: 42, principal: {} }],
  ] as const) {
    await t.test(String(label), async () => {
      let authorizations = 0, works = 0;
      const scope = scopeWith(async request => { authorizations++; return { tenantId: request.tenantId }; });
      await assert.rejects(scope.execute(input as TenantAccessRequest, async () => { works++; }),
        hasCode('TENANT_ACCESS_REQUIRED'));
      assert.equal(authorizations, 0); assert.equal(works, 0);
    });
  }
});

test('invalid work is rejected before authorization', async () => {
  let calls = 0;
  const scope = scopeWith(async () => { calls++; return { tenantId: 'A' }; });
  await assert.rejects(scope.execute(access(), undefined as unknown as () => Promise<void>),
    hasCode('TENANT_CONFIG_INVALID'));
  assert.equal(calls, 0);
});

test('authorization is awaited exactly once before work', async () => {
  const gate = Promise.withResolvers<void>();
  const events: string[] = [];
  const scope = scopeWith(async () => {
    events.push('authorize'); await gate.promise; events.push('authorized');
    return { tenantId: 'canonical' };
  });
  const operation = scope.execute(access('candidate'), async tenant => {
    events.push('work'); return { tenant: tenant.tenantId, count: 7 };
  });
  assert.deepEqual(events, ['authorize']);
  gate.resolve();
  assert.deepEqual(await operation, { tenant: 'canonical', count: 7 });
  assert.deepEqual(events, ['authorize', 'authorized', 'work']);
});

test('denial prevents work without falling back to candidate', async () => {
  let works = 0;
  const scope = scopeWith(async () => null);
  await assert.rejects(scope.execute(access('private-candidate'), async () => { works++; }),
    hasCode('TENANT_ACCESS_DENIED'));
  assert.equal(works, 0);
});

test('application membership denial is respected', async () => {
  const scope = scopeWith(async request => request.tenantId === 'A' ? { tenantId: 'A' } : null);
  await assert.rejects(scope.execute(access('B'), async () => assert.fail('unauthorized work')),
    hasCode('TENANT_ACCESS_DENIED'));
  assert.equal(await scope.execute(access('A'), async tenant => tenant.tenantId), 'A');
});

test('authorizer throw and rejection preserve identity and never start work', async () => {
  for (const synchronous of [true, false]) {
    const original = new Error('external authorization failure');
    const authorize: TenantAuthorizer['authorize'] = synchronous
      ? () => { throw original; } : async () => { throw original; };
    const scope = scopeWith(authorize);
    await assert.rejects(scope.execute(access(), async () => assert.fail('work ran')), error => error === original);
  }
});

test('legacy text preserves original no-byte-ceiling validation after contextual budgets', async () => {
  const long = 'x'.repeat(8193);
  assert.equal(await scopeWith().execute(access(long), async canonical => canonical.tenantId), long);
});

test('invalid resolution never reaches work', async t => {
  for (const value of [undefined, true, 'A', [], {}, { tenantId: 42 },
    ...['', ' A', 'A ', '\n', 'A\0B'].map(tenantId => ({ tenantId }))]) {
    await t.test(JSON.stringify(value) ?? 'undefined', async () => {
      const scope = scopeWith(async () => value as Awaited<ReturnType<TenantAuthorizer['authorize']>>);
      await assert.rejects(scope.execute(access(), async () => assert.fail('work ran')),
        hasCode('TENANT_RESOLUTION_INVALID'));
    });
  }
});

test('snapshot captures candidate before await without freezing caller objects', async () => {
  const gate = Promise.withResolvers<void>();
  const principal = { subject: 'actor' };
  const input = { tenantId: 'candidate-A', principal };
  let seen: TenantAccessRequest | undefined;
  const scope = scopeWith(async request => {
    seen = request; await gate.promise;
    return { tenantId: request.tenantId === 'candidate-A' ? 'canonical-A' : 'wrong' };
  });
  const operation = scope.execute(input, async tenant => tenant.tenantId);
  input.tenantId = 'candidate-B';
  input.principal = { subject: 'replacement' };
  assert.equal(Object.isFrozen(input), false); assert.equal(Object.isFrozen(principal), false);
  assert.notEqual(seen, input); assert.equal(seen?.principal, principal);
  assert.equal(Object.isFrozen(seen), true);
  gate.resolve(); assert.equal(await operation, 'canonical-A');
});

test('resolution tenantId getter is read exactly once', async () => {
  let reads = 0;
  const resolution = { get tenantId() { reads++; return reads === 1 ? 'canonical-A' : 'wrong'; } };
  const scope = scopeWith(async () => resolution);
  assert.equal(await scope.execute(access(), async tenant => tenant.tenantId), 'canonical-A');
  assert.equal(reads, 1);
  assert.equal(Object.isFrozen(resolution), false);
});

test('resolution is copied and metadata is runtime immutable', async () => {
  const resolution = { tenantId: 'canonical-A' };
  const scope = scopeWith(async () => resolution);
  await scope.execute(access('candidate'), async tenant => {
    assert.notEqual(tenant, resolution); assert.equal(Object.isFrozen(resolution), false);
    resolution.tenantId = 'B';
    assert.equal(tenant.tenantId, 'canonical-A');
    assert.equal(Reflect.set(tenant, 'tenantId', 'B'), false);
    assert.equal(Object.isFrozen(tenant), true);
    assert.equal(tenant.tenantId, 'canonical-A');
  });
});

test('TEXT identity is preserved, including case and internal whitespace', async () => {
  const value = 'Acme North-Á';
  assert.equal(await scopeWith(async () => ({ tenantId: value }))
    .execute(access(), async tenant => tenant.tenantId), value);
});

test('UUID accepts canonical values without imposing a UUID version', async () => {
  for (const tenantId of ['01234567-89ab-cdef-0123-456789abcdef', '00000000-0000-0000-0000-000000000000']) {
    const scope = new TenantScope({ tenantIdType: 'uuid', authorizer: { authorize: async () => ({ tenantId }) } });
    assert.equal(await scope.execute(access('textual-candidate'), async tenant => tenant.tenantId), tenantId);
  }
});

test('UUID rejects noncanonical or malformed authorized identity', async t => {
  for (const tenantId of ['01234567-89AB-CDEF-0123-456789ABCDEF',
    '0123456789abcdef0123456789abcdef', '{01234567-89ab-cdef-0123-456789abcdef}', 'tenant-A']) {
    await t.test(tenantId, async () => {
      const scope = new TenantScope({ tenantIdType: 'uuid', authorizer: { authorize: async () => ({ tenantId }) } });
      await assert.rejects(scope.execute(access(), async () => assert.fail('work ran')),
        hasCode('TENANT_RESOLUTION_INVALID'));
    });
  }
});

test('authorizer this binding and configuration snapshot are retained', async () => {
  const authorizer = {
    id: 'A',
    async authorize(): ReturnType<TenantAuthorizer['authorize']> { return { tenantId: this.id }; },
  };
  const options = { tenantIdType: 'text' as const, authorizer };
  const scope = new TenantScope(options);
  authorizer.authorize = async () => { throw new Error('replaced method must not run'); };
  assert.equal(Object.isFrozen(options), false);
  assert.equal(await scope.execute(access(), async tenant => tenant.tenantId), 'A');
});

test('reentry during authorizing is rejected before second authorization', async () => {
  let calls = 0;
  const scope = scopeWith(async () => {
    calls++;
    await assert.rejects(scope.execute(access('B'), async () => assert.fail('nested work')),
      hasCode('TENANT_TRANSACTION_REENTRY'));
    return { tenantId: 'A' };
  });
  assert.equal(await scope.execute(access(), async tenant => tenant.tenantId), 'A');
  assert.equal(calls, 1);
});

test('authorizing guard precedes invalid access after await for same and other tenants', async () => {
  const entered = Promise.withResolvers<void>(), resume = Promise.withResolvers<void>();
  let calls = 0;
  const scope = scopeWith(async () => {
    calls++; entered.resolve(); await resume.promise;
    for (const request of [access('A'), access('B'), null, { tenantId: '' }]) {
      await assert.rejects(scope.execute(request as TenantAccessRequest, async () => assert.fail('nested work')),
        hasCode('TENANT_TRANSACTION_REENTRY'));
    }
    return { tenantId: 'A' };
  });
  const operation = scope.execute(access(), async tenant => tenant.tenantId);
  await entered.promise; resume.resolve(); assert.equal(await operation, 'A');
  assert.equal(calls, 1);
});

test('reentry during work rejects both same and different tenants', async () => {
  let calls = 0;
  const scope = scopeWith(async request => { calls++; return { tenantId: request.tenantId }; });
  await scope.execute(access(), async tenant => {
    await Promise.resolve();
    for (const id of ['A', 'B']) {
      await assert.rejects(scope.execute(access(id), async () => assert.fail('nested work')),
        hasCode('TENANT_TRANSACTION_REENTRY'));
    }
    assert.equal(tenant.tenantId, 'A');
  });
  assert.equal(calls, 1);
});

test('work result and original error are preserved; next ingress succeeds', async () => {
  const scope = scopeWith();
  const expected = { nested: { count: 3 } };
  assert.equal(await scope.execute(access(), async () => expected), expected);
  const original = new Error('application failure');
  await assert.rejects(scope.execute(access(), async () => { throw original; }), error => error === original);
  assert.equal(await scope.execute(access('B'), async tenant => tenant.tenantId), 'B');
});

test('synchronous work throw preserves original error and restores the caller', async () => {
  const scope = scopeWith(), original = new Error('synchronous work failure');
  await assert.rejects(scope.execute(access(), () => { throw original; }), error => error === original);
  assert.equal(await scope.execute(access('B'), async tenant => tenant.tenantId), 'B');
});

test('independent ingresses proceed after denial or authorization error', async () => {
  let calls = 0;
  const scope = scopeWith(async () => {
    calls++;
    if (calls === 1) return null;
    if (calls === 2) throw new Error('external failure');
    return { tenantId: 'A' };
  });
  await assert.rejects(scope.execute(access(), async () => undefined), hasCode('TENANT_ACCESS_DENIED'));
  await assert.rejects(scope.execute(access(), async () => undefined), /external failure/);
  assert.equal(await scope.execute(access(), async tenant => tenant.tenantId), 'A');
});

test('descendants from authorizing inherit closed state after success, denial or failure', async t => {
  for (const outcome of ['success', 'denied', 'error', 'invalid'] as const) {
    await t.test(outcome, async () => {
      const gate = Promise.withResolvers<void>();
      let calls = 0, late: Promise<unknown> = Promise.resolve();
      const scope = scopeWith(async () => {
        calls++;
        if (calls > 1) return { tenantId: 'fresh-caller' };
        late = gate.promise.then(() => scope.execute(access('B'), async () => assert.fail('late work')))
          .catch((error: unknown) => error);
        if (outcome === 'denied') return null;
        if (outcome === 'error') throw new Error('authorizer error');
        if (outcome === 'invalid') return { tenantId: '' };
        return { tenantId: 'A' };
      });
      const operation = scope.execute(access(), async () => undefined);
      if (outcome === 'success') await operation;
      else await assert.rejects(operation);
      gate.resolve(); hasCode('TENANT_SCOPE_CLOSED')(await late);
      assert.equal(calls, 1);
      assert.equal(await scope.execute(access(), async tenant => tenant.tenantId), 'fresh-caller');
      assert.equal(calls, 2);
    });
  }
});

test('descendants from work are rejected after success or rejection', async t => {
  for (const fail of [false, true]) {
    await t.test(fail ? 'rejected work' : 'successful work', async () => {
      const gate = Promise.withResolvers<void>();
      let late: Promise<unknown> = Promise.resolve();
      const scope = scopeWith();
      const operation = scope.execute(access(), async () => {
        late = gate.promise.then(() => scope.execute(access('B'), async () => assert.fail('late work')))
          .catch((error: unknown) => error);
        if (fail) throw new Error('work error');
      });
      if (fail) await assert.rejects(operation); else await operation;
      gate.resolve(); hasCode('TENANT_SCOPE_CLOSED')(await late);
    });
  }
});

test('parallel A/B work overlaps without sharing identity or closing another frame', async () => {
  const enteredA = Promise.withResolvers<void>(), enteredB = Promise.withResolvers<void>();
  const releaseB = Promise.withResolvers<void>();
  let authorizations = 0;
  const scope = scopeWith(async request => { authorizations++; return { tenantId: request.tenantId }; });
  const first = scope.execute(access('A'), async tenant => {
    enteredA.resolve(); await enteredB.promise;
    assert.equal(tenant.tenantId, 'A'); throw new Error('only A fails');
  });
  const firstRejected = assert.rejects(first, /only A fails/);
  const second = scope.execute(access('B'), async tenant => {
    enteredB.resolve(); await enteredA.promise; await releaseB.promise;
    assert.equal(tenant.tenantId, 'B');
    await assert.rejects(scope.execute(access('B'), async () => assert.fail('nested B work')),
      hasCode('TENANT_TRANSACTION_REENTRY'));
    assert.equal(authorizations, 2);
    return tenant.tenantId;
  });
  await firstRejected; releaseB.resolve(); assert.equal(await second, 'B');
});

test('sequential A/B/A ingresses each authorize afresh', async () => {
  const seen: string[] = [];
  const scope = scopeWith(async request => { seen.push(request.tenantId); return { tenantId: request.tenantId }; });
  for (const id of ['A', 'B', 'A']) assert.equal(await scope.execute(access(id), async tenant => tenant.tenantId), id);
  assert.deepEqual(seen, ['A', 'B', 'A']);
});

test('separate instances remain independent even when nested', async () => {
  const a = scopeWith(async () => ({ tenantId: 'A' }));
  const b = scopeWith(async () => ({ tenantId: 'B' }));
  await a.execute(access(), async tenantA => {
    assert.equal(await b.execute(access(), async tenantB => tenantB.tenantId), 'B');
    assert.equal(tenantA.tenantId, 'A');
    await assert.rejects(a.execute(access(), async () => undefined), hasCode('TENANT_TRANSACTION_REENTRY'));
  });
});

test('own errors do not carry private tenant or principal data', async () => {
  const secret = 'synthetic-private-canary';
  const scope = scopeWith(async () => null);
  await assert.rejects(scope.execute({ tenantId: secret, principal: { token: secret } }, async () => undefined), error => {
    assert.ok(error instanceof TenancyError);
    assert.equal(`${error.message}\n${JSON.stringify(error)}`.includes(secret), false);
    assert.equal(Object.hasOwn(error, 'cause'), false);
    return true;
  });
});

test('all own error codes keep canaries out of properties and automatic logs', async t => {
  const secret = 'synthetic-all-codes-canary';
  const errors: TenancyError[] = [], logs: unknown[][] = [];
  for (const method of ['log', 'info', 'debug', 'warn', 'error'] as const) {
    t.mock.method(console, method, (...values: unknown[]) => { logs.push(values); });
  }
  const capture = (code: TenancyErrorCode) => (error: unknown): boolean => {
    hasCode(code)(error); errors.push(error as TenancyError); return true;
  };
  try {
    const invalidOptions = { authorizer: { authorize: allow }, tenantIdType: secret };
    assert.throws(() => new TenantScope(invalidOptions as unknown as ConstructorParameters<typeof TenantScope>[0]),
      capture('TENANT_CONFIG_INVALID'));
    await assert.rejects(scopeWith().execute({ tenantId: ` ${secret}`, principal: { token: secret } }, async () => undefined),
      capture('TENANT_ACCESS_REQUIRED'));
    await assert.rejects(scopeWith(async () => null).execute(access(secret), async () => undefined),
      capture('TENANT_ACCESS_DENIED'));
    await assert.rejects(scopeWith(async () => ({ tenantId: `${secret}\0` })).execute(access(secret), async () => undefined),
      capture('TENANT_RESOLUTION_INVALID'));
    const gate = Promise.withResolvers<void>();
    let late: Promise<unknown> = Promise.resolve();
    const scope = scopeWith();
    await scope.execute({ tenantId: secret, principal: { token: secret } }, async () => {
      await assert.rejects(scope.execute(access(secret), async () => undefined), capture('TENANT_TRANSACTION_REENTRY'));
      late = gate.promise.then(() => scope.execute(access(secret), async () => undefined)).catch((error: unknown) => error);
    });
    gate.resolve(); capture('TENANT_SCOPE_CLOSED')(await late);
    assert.equal(new Set(errors.map(error => error.code)).size, 6);
    for (const error of errors) {
      assert.equal(`${error.message}\n${error.stack}\n${JSON.stringify(error)}`.includes(secret), false);
      assert.equal(Object.hasOwn(error, 'cause'), false);
    }
    assert.deepEqual(logs, []);
  } finally { t.mock.restoreAll(); }
});

test('external error details are preserved, not falsely sanitized', async () => {
  const original = new Error('synthetic-external-canary');
  await assert.rejects(scopeWith(async () => { throw original; }).execute(access(), async () => undefined), error => {
    assert.equal(error, original);
    assert.equal((error as Error).message, 'synthetic-external-canary');
    return true;
  });
});

test('consumer entrypoint exports definition/errors only, no storage/run/bypass/DB executor', () => {
  assert.deepEqual(Object.keys(entrypoint).sort(), ['TenancyError', 'defineRlsContext']);
  assert.deepEqual(Object.getOwnPropertyNames(TenantScope.prototype).sort(), ['constructor', 'execute']);
});
