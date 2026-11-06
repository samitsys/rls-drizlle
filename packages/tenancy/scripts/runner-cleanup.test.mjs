import assert from 'node:assert/strict';
import { test } from 'node:test';
import { captureOutcome, collectCleanupFailures, settleOutcome } from './runner-cleanup.mjs';

test('cleanup: fulfilled work retains value and attempts actions in order', async () => {
  const value = {};
  const events = [];
  const execution = await captureOutcome(() => value);
  const cleanup = await collectCleanupFailures([
    () => { events.push('children'); },
    () => Promise.resolve().then(() => { events.push('socket'); }),
  ]);
  assert.deepEqual(events, ['children', 'socket']);
  assert.deepEqual(cleanup, []);
  assert.equal(settleOutcome(execution, cleanup), value);
});

test('cleanup: fulfilled undefined is not a rejected undefined', async () => {
  const execution = await captureOutcome(() => undefined);
  assert.equal(execution.status, 'fulfilled');
  assert.equal(settleOutcome(execution, []), undefined);
});

test('cleanup: primary Error is rethrown intact after successful cleanup', async () => {
  const primary = new Error('primary');
  const execution = await captureOutcome(() => { throw primary; });
  const observed = await captureOutcome(() => settleOutcome(execution, []));
  assert.equal(observed.status, 'rejected');
  assert.equal(observed.reason, primary);
});

test('cleanup: cleanup-only rejection preserves its original identity', async () => {
  const failure = new Error('cleanup');
  const cleanup = await collectCleanupFailures([() => Promise.reject(failure)]);
  const execution = await captureOutcome(() => 42);
  const observed = await captureOutcome(() => settleOutcome(execution, cleanup));
  assert.equal(observed.status, 'rejected');
  assert.equal(observed.reason, failure);
});

test('cleanup: primary plus sync/async cleanup errors remain ordered', async () => {
  const primary = new Error('primary');
  const children = new Error('children');
  const socket = new Error('socket');
  const execution = await captureOutcome(() => Promise.reject(primary));
  const cleanup = await collectCleanupFailures([
    () => { throw children; },
    () => Promise.reject(socket),
  ]);
  const observed = await captureOutcome(() => settleOutcome(execution, cleanup));
  assert.equal(observed.status, 'rejected');
  assert.ok(observed.reason instanceof AggregateError);
  assert.deepEqual(observed.reason.errors, [primary, children, socket]);
  assert.equal(observed.reason.errors[0], primary);
  assert.equal(observed.reason.errors[1], children);
  assert.equal(observed.reason.errors[2], socket);
});

test('cleanup: repeated primary identity is not duplicated or wrapped', async () => {
  const primary = new Error('primary');
  const execution = await captureOutcome(() => Promise.reject(primary));
  const observed = await captureOutcome(() => settleOutcome(execution, [primary, primary]));
  assert.equal(observed.status, 'rejected');
  assert.equal(observed.reason, primary);
});

test('cleanup: cleanup-only aggregation deduplicates identities without flattening', async () => {
  const nested = new AggregateError([new Error('nested')], 'opaque');
  const last = new Error('last');
  const execution = await captureOutcome(() => undefined);
  const observed = await captureOutcome(() => settleOutcome(execution, [nested, nested, last]));
  assert.equal(observed.status, 'rejected');
  assert.ok(observed.reason instanceof AggregateError);
  assert.deepEqual(observed.reason.errors, [nested, last]);
  assert.equal(observed.reason.errors[0], nested);
  assert.equal(observed.reason.errors[1], last);
});

test('cleanup: restoration/ownership failure does not prevent later owned attempts', async () => {
  const events = [];
  const restore = new Error('restore');
  const cleanup = await collectCleanupFailures([
    () => { events.push('children'); },
    () => { events.push('restore'); throw restore; },
    () => { events.push('foreign-marker'); return Promise.reject(undefined); },
    () => { events.push('socket'); },
    () => { events.push('residual-check'); return Promise.reject(null); },
  ]);
  assert.deepEqual(events, ['children', 'restore', 'foreign-marker', 'socket', 'residual-check']);
  assert.deepEqual(cleanup, [restore, undefined, null]);
  assert.equal(cleanup[0], restore);
});

test('cleanup: successful emergency rescue never makes a primary failure green', async () => {
  const primary = new Error('owned PIDs remained before rescue');
  let live = true;
  const execution = await captureOutcome(() => Promise.reject(primary));
  const cleanup = await collectCleanupFailures([() => { live = false; }]);
  const observed = await captureOutcome(() => settleOutcome(execution, cleanup));
  assert.equal(live, false);
  assert.equal(observed.status, 'rejected');
  assert.equal(observed.reason, primary);
});

test('cleanup: outer cleanup retains the entire inner primary aggregate', async () => {
  const primary = new AggregateError([new Error('work'), new Error('inner cleanup')], 'inner');
  const outer = new Error('outer cleanup');
  const execution = await captureOutcome(() => Promise.reject(primary));
  const observed = await captureOutcome(() => settleOutcome(execution, [outer]));
  assert.equal(observed.status, 'rejected');
  assert.ok(observed.reason instanceof AggregateError);
  assert.deepEqual(observed.reason.errors, [primary, outer]);
  assert.equal(observed.reason.errors[0], primary);
  assert.equal(observed.reason.errors[1], outer);
});

test('cleanup: Object.is keeps zero and negative zero distinct', async () => {
  const execution = await captureOutcome(() => Promise.reject(0));
  const observed = await captureOutcome(() => settleOutcome(execution, [-0]));
  assert.equal(observed.status, 'rejected');
  assert.ok(observed.reason instanceof AggregateError);
  assert.equal(observed.reason.errors.length, 2);
  assert.ok(Object.is(observed.reason.errors[0], 0));
  assert.ok(Object.is(observed.reason.errors[1], -0));
});

test('cleanup: Object.is deduplicates NaN without turning it into success', async () => {
  const execution = await captureOutcome(() => Promise.reject(NaN));
  const observed = await captureOutcome(() => settleOutcome(execution, [NaN]));
  assert.equal(observed.status, 'rejected');
  assert.ok(Object.is(observed.reason, NaN));
});

for (const [label, reason] of [
  ['undefined', undefined], ['null', null], ['false', false], ['zero', 0],
  ['negative-zero', -0], ['empty-string', ''], ['NaN', NaN],
]) {
  test(`cleanup: rejected ${label} survives primary-only, cleanup-only and both`, async () => {
    const execution = await captureOutcome(() => Promise.reject(reason));
    assert.equal(execution.status, 'rejected');
    const primaryOnly = await captureOutcome(() => settleOutcome(execution, []));
    assert.equal(primaryOnly.status, 'rejected');
    assert.ok(Object.is(primaryOnly.reason, reason));
    const success = await captureOutcome(() => undefined);
    const cleanupOnly = await captureOutcome(() => settleOutcome(success, [reason]));
    assert.equal(cleanupOnly.status, 'rejected');
    assert.ok(Object.is(cleanupOnly.reason, reason));
    const later = new Error('later cleanup');
    const both = await captureOutcome(() => settleOutcome(execution, [later]));
    assert.equal(both.status, 'rejected');
    assert.ok(both.reason instanceof AggregateError);
    assert.equal(both.reason.errors.length, 2);
    assert.ok(Object.is(both.reason.errors[0], reason));
    assert.equal(both.reason.errors[1], later);
  });
}
