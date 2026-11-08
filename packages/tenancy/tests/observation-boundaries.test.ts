// B5 test doubles only. No instrumentation is installed in production.
// Promise settlement is observed; foreign thenables/streams are not promised here.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setImmediate as turn } from 'node:timers/promises';
import { TenancyError } from '../src/index.js';
import { createTenantRuntime } from '../src/context/index.js';

interface Event {
  readonly operation: 'public.context.run';
  readonly outcome: 'success' | 'failure';
  readonly durationMs: number;
  readonly code?: 'TENANT_ACCESS_DENIED' | 'TENANT_SCOPE_CLOSED';
}
interface Observer {
  readonly start: () => void | Promise<void>;
  readonly end: (event: Event) => void | Promise<void>;
  readonly logger: () => void | Promise<void>;
}
function contained(effect: () => void | Promise<void>, logger: () => void | Promise<void>): void {
  const log = () => {
    try { const result = logger(); if (result instanceof Promise) void result.catch(() => {}); } catch { /* best effort test logger */ }
  };
  try { const result = effect(); if (result instanceof Promise) void result.catch(log); } catch { log(); }
}
/** Retains the concrete call signature and returns its original result/Promise. */
export function observeCall<This, Args extends unknown[], Result>(
  work: (this: This, ...args: Args) => Result, observer: Observer, enabled = true,
): (this: This, ...args: Args) => Result {
  if (!enabled) return work;
  return function (this: This, ...args: Args): Result {
    const start = performance.now(); let ended = false;
    const finish = (outcome: Event['outcome'], reason?: unknown) => {
      if (ended) return; ended = true;
      // No arbitrary error getter/label, raw reason, principal, SQL or parameters.
      const code: unknown = reason instanceof TenancyError ? Object.getOwnPropertyDescriptor(reason, 'code')?.value : undefined;
      const event: Event = Object.freeze({ operation: 'public.context.run', outcome, durationMs: Math.max(0, performance.now() - start),
        ...(code === 'TENANT_ACCESS_DENIED' || code === 'TENANT_SCOPE_CLOSED' ? { code } : {}) });
      contained(() => observer.end(event), observer.logger);
    };
    contained(observer.start, observer.logger);
    let result: Result;
    try { result = work.apply(this, args); }
    catch (reason) { finish('failure', reason); throw reason; }
    if (result instanceof Promise) {
      // Side observer only; never return this chained Promise instead of result.
      void result.then(() => finish('success'), reason => finish('failure', reason)).catch(() => {});
    } else finish('success');
    return result;
  };
}
const quiet = (): Observer => ({ start: () => {}, end: () => {}, logger: () => {} });

test('022 observation boundaries: this/arguments and original sync return preserved, disabled has no observer', () => {
  const receiver = { count: 0 }, input = { secret: 'not-observable' }, events: Event[] = []; let starts = 0;
  function work(this: typeof receiver, value: typeof input, amount: number) { assert.equal(this, receiver); assert.equal(value, input); this.count += amount; return input; }
  const observer: Observer = { start: () => { starts++; }, end: event => { events.push(event); }, logger: () => assert.fail('logger not needed') };
  const wrapped = observeCall(work, observer);
  assert.equal(wrapped.call(receiver, input, 2), input); assert.equal(receiver.count, 2); assert.equal(starts, 1);
  assert.equal(events.length, 1); assert.equal(events[0]!.outcome, 'success');
  assert.deepEqual(Object.keys(events[0]!).sort(), ['durationMs', 'operation', 'outcome']);
  assert.equal(JSON.stringify(events).includes('not-observable'), false);
  const disabled = observeCall(work, observer, false); assert.equal(disabled, work);
  assert.equal(disabled.call(receiver, input, 1), input); assert.equal(starts, 1); assert.equal(events.length, 1);
  for (const value of [undefined, null, false, 0, '']) assert.equal(observeCall(() => value, quiet())(), value);
});
test('022 observation boundaries: same Promise returned, start/end once; success and reject identity preserved', async () => {
  for (const reject of [false, true]) {
    const deferred = Promise.withResolvers<object>(), result = {}, reason = { private: 'not-a-label' };
    const events: Event[] = []; let starts = 0;
    const wrapped = observeCall(() => deferred.promise, { start: () => { starts++; }, end: event => { events.push(event); }, logger: () => {} });
    const returned = wrapped(); assert.equal(returned, deferred.promise); assert.equal(starts, 1); assert.equal(events.length, 0);
    if (reject) deferred.reject(reason); else deferred.resolve(result);
    await returned.then(value => { assert.equal(reject, false); assert.equal(value, result); }, value => { assert.equal(reject, true); assert.equal(value, reason); });
    await turn(); assert.equal(events.length, 1); assert.equal(events[0]!.outcome, reject ? 'failure' : 'success');
    assert.equal(JSON.stringify(events).includes('not-a-label'), false);
  }
});
test('022 observation boundaries: synchronous throws stay synchronous including undefined/falsy, observer failures cannot mask primary', async () => {
  for (const reason of [undefined, null, false, 0, '', new Error('PRIMARY')]) {
    let caught = false, ends = 0;
    const wrapped = observeCall(() => { throw reason; }, {
      start: () => { throw new Error('START'); }, end: () => { ends++; throw new Error('END'); }, logger: () => { throw new Error('LOGGER'); },
    });
    try { wrapped(); } catch (value) { caught = true; assert.equal(value, reason); }
    assert.equal(caught, true); assert.equal(ends, 1);
    const rejected = Promise.reject(reason);
    const asyncWrapped = observeCall(() => rejected, { start: () => Promise.reject('START'), end: () => Promise.reject('END'), logger: () => Promise.reject('LOGGER') });
    assert.equal(asyncWrapped(), rejected);
    let seen = false; await rejected.catch(value => { seen = true; assert.equal(value, reason); }); assert.equal(seen, true);
  }
  await turn();
});
test('022 observation boundaries: rejected start/end/logger are handled, allowlisted codes only and no payload leakage', async () => {
  const unhandled: unknown[] = [], listener = (reason: unknown) => { unhandled.push(reason); };
  process.on('unhandledRejection', listener);
  try {
    let ends = 0;
    const original = Promise.resolve({ principal: 'PRIVATE', sql: 'PRIVATE' });
    const call = observeCall(() => original, { start: () => Promise.reject('START'), end: () => { ends++; return Promise.reject('END'); }, logger: () => Promise.reject('LOGGER') });
    assert.equal(call(), original); await original; await turn(); await turn();
    assert.equal(ends, 1); assert.deepEqual(unhandled, []);
    const events: Event[] = [];
    const invoke = observeCall(() => { throw new TenancyError('TENANT_ACCESS_DENIED'); }, { ...quiet(), end: event => { events.push(event); } });
    assert.throws(invoke, error => error instanceof TenancyError && error.code === 'TENANT_ACCESS_DENIED');
    assert.equal(events[0]!.code, 'TENANT_ACCESS_DENIED');
    assert.deepEqual(Object.keys(events[0]!).sort(), ['code', 'durationMs', 'operation', 'outcome']);
  } finally { process.off('unhandledRejection', listener); }
});
test('022 observation boundaries: frozen accessor runtime supports method proxy without replacing run Promise', async () => {
  const runtime = createTenantRuntime({ tenantIdType: 'text', authorizer: { authorize: async () => ({ tenantId: 'canonical' }) } });
  const events: Event[] = [], observer: Observer = { ...quiet(), end: event => { events.push(event); } };
  let returnedByRun: Promise<unknown> | undefined;
  const wrapped: typeof runtime.run = (access, work) => {
    const pending = runtime.run(access, work); returnedByRun = pending; return pending;
  };
  const observed = observeCall(wrapped, observer);
  const proxy = new Proxy(runtime, { get(target, key, receiver): unknown { return key === 'run' ? observed : Reflect.get(target, key, receiver); } });
  assert.equal(proxy.run, proxy.run); assert.equal(Object.isFrozen(proxy), true);
  const pending = proxy.run({ tenantId: 'candidate', principal: {} }, async metadata => metadata.tenantId);
  assert.equal(pending, returnedByRun); assert.equal(await pending, 'canonical'); await turn();
  assert.equal(events.length, 1); assert.equal(events[0]!.outcome, 'success');
});
