import assert from 'node:assert/strict';
import { test } from 'node:test';
import { InventoryCleanupError, readInventoryAndClose } from '../src/cli/inventory-cleanup.js';

// Private callback outcomes only: no node:fs/driver monkey-patch and no claim of
// native FileHandle.close fault reproduction. Production acquisition stays outside.
test('inventory cleanup returns exact successful text after one close', async () => {
  const events: string[] = [];
  const text = await readInventoryAndClose(async () => { events.push('read'); return '\ufeff{"x":1}\n'; },
    async () => { events.push('close'); });
  assert.equal(text, '\ufeff{"x":1}\n');
  assert.deepEqual(events, ['read', 'close']);
});

test('inventory cleanup preserves primary Error identity when close succeeds', async () => {
  const primary = new Error('PRIVATE_PRIMARY');
  let closeCalls = 0;
  await assert.rejects(readInventoryAndClose(async () => { throw primary; }, async () => { closeCalls++; }), error => {
    assert.strictEqual(error, primary);
    return true;
  });
  assert.equal(closeCalls, 1);
});

test('inventory cleanup close-only failure is typed and preserves cleanup identity', async () => {
  const cleanup = new Error('PRIVATE_CLOSE');
  let closeCalls = 0;
  await assert.rejects(readInventoryAndClose(async () => 'text', async () => { closeCalls++; throw cleanup; }), error => {
    assert.ok(error instanceof InventoryCleanupError);
    assert.equal(error.message, 'INVENTORY_FILE_CLEANUP_FAILED');
    assert.deepEqual(error.primaryFailure, { failed: false });
    assert.strictEqual(error.cleanupReason, cleanup);
    return true;
  });
  assert.equal(closeCalls, 1);
});

test('inventory cleanup preserves both Error identities, without replacing the primary', async () => {
  const primary = new Error('PRIVATE_PRIMARY');
  const cleanup = new Error('PRIVATE_CLOSE');
  let closeCalls = 0;
  await assert.rejects(readInventoryAndClose(async () => { throw primary; }, async () => { closeCalls++; throw cleanup; }), error => {
    assert.ok(error instanceof InventoryCleanupError);
    assert.ok(error.primaryFailure.failed);
    assert.strictEqual(error.primaryFailure.reason, primary);
    assert.strictEqual(error.cleanupReason, cleanup);
    return true;
  });
  assert.equal(closeCalls, 1);
});

test('inventory cleanup catches synchronous callback failures and closes only once', async () => {
  const primary = new Error('PRIVATE_PRIMARY');
  const cleanup = new Error('PRIVATE_CLOSE');
  let closeCalls = 0;
  await assert.rejects(readInventoryAndClose(() => { throw primary; }, () => { closeCalls++; throw cleanup; }), error => {
    assert.ok(error instanceof InventoryCleanupError);
    assert.ok(error.primaryFailure.failed);
    assert.strictEqual(error.primaryFailure.reason, primary);
    assert.strictEqual(error.cleanupReason, cleanup);
    return true;
  });
  assert.equal(closeCalls, 1);
});

const primitives: readonly unknown[] = [undefined, null, false, 0, '', 'primitive', 1n, Symbol('PRIVATE_REASON')];
for (const [index, primary] of primitives.entries()) {
  test(`inventory primary primitive ${index} remains a rejection after successful close`, async () => {
    let closeCalls = 0;
    // Observe a tagged result rather than using undefined/null as a sentinel.
    const outcome = await readInventoryAndClose(async () => { throw primary; }, async () => { closeCalls++; })
      .then(value => ({ ok: true, value }), (reason: unknown) => ({ ok: false, reason }));
    assert.deepEqual(outcome, { ok: false, reason: primary });
    assert.equal(closeCalls, 1);
  });
}
for (const [index, cleanup] of primitives.entries()) {
  test(`inventory cleanup primitive ${index} is a typed failure, not successful cleanup`, async () => {
    let closeCalls = 0;
    await assert.rejects(readInventoryAndClose(async () => 'text', async () => { closeCalls++; throw cleanup; }), error => {
      assert.ok(error instanceof InventoryCleanupError);
      assert.deepEqual(error.primaryFailure, { failed: false });
      assert.strictEqual(error.cleanupReason, cleanup);
      return true;
    });
    assert.equal(closeCalls, 1);
  });
}
for (const primary of [undefined, null]) for (const cleanup of [undefined, null]) {
  test(`inventory dual ${String(primary)}/${String(cleanup)} failures retain both explicit states`, async () => {
    let closeCalls = 0;
    await assert.rejects(readInventoryAndClose(async () => { throw primary; }, async () => { closeCalls++; throw cleanup; }), error => {
      assert.ok(error instanceof InventoryCleanupError);
      assert.ok(error.primaryFailure.failed);
      assert.strictEqual(error.primaryFailure.reason, primary);
      assert.strictEqual(error.cleanupReason, cleanup);
      return true;
    });
    assert.equal(closeCalls, 1);
  });
}

test('inventory cleanup awaits read then close, and cannot settle before close', async () => {
  const read = Promise.withResolvers<string>();
  const close = Promise.withResolvers<void>();
  const events: string[] = [];
  let settled = false;
  const pending = readInventoryAndClose(() => { events.push('read'); return read.promise; },
    () => { events.push('close'); return close.promise; }).then(text => { settled = true; return text; });
  assert.deepEqual(events, ['read']);
  read.resolve('text');
  await Promise.resolve();
  assert.deepEqual(events, ['read', 'close']);
  assert.equal(settled, false);
  close.resolve();
  assert.equal(await pending, 'text');
  assert.deepEqual(events, ['read', 'close']);
});

test('inventory cleanup awaits close after deferred read rejection and retains both failures', async () => {
  const read = Promise.withResolvers<string>();
  const close = Promise.withResolvers<void>();
  const primary = new Error('PRIVATE_PRIMARY');
  const cleanup = new Error('PRIVATE_CLOSE');
  let closeCalls = 0;
  const pending = readInventoryAndClose(() => read.promise, () => { closeCalls++; return close.promise; });
  const rejected = assert.rejects(pending, error => {
    assert.ok(error instanceof InventoryCleanupError);
    assert.ok(error.primaryFailure.failed);
    assert.strictEqual(error.primaryFailure.reason, primary);
    assert.strictEqual(error.cleanupReason, cleanup);
    return true;
  });
  read.reject(primary);
  await Promise.resolve();
  assert.equal(closeCalls, 1);
  close.reject(cleanup);
  await rejected;
  assert.equal(closeCalls, 1);
});

test('inventory cleanup failure remains typed when the primary is cancellation', async () => {
  const controller = new AbortController();
  const primary = new Error('CLI_CANCELLED');
  const cleanup = new Error('PRIVATE_CLOSE');
  let closeCalls = 0;
  await assert.rejects(readInventoryAndClose(async () => { controller.abort(); throw primary; },
    async () => { closeCalls++; throw cleanup; }), error => {
    assert.equal(controller.signal.aborted, true);
    assert.ok(error instanceof InventoryCleanupError);
    assert.ok(error.primaryFailure.failed);
    assert.strictEqual(error.primaryFailure.reason, primary);
    assert.strictEqual(error.cleanupReason, cleanup);
    return true;
  });
  assert.equal(closeCalls, 1);
});

test('inventory cancellation alone preserves primary identity after one successful close', async () => {
  const controller = new AbortController();
  const primary = new Error('CLI_CANCELLED');
  let closeCalls = 0;
  await assert.rejects(readInventoryAndClose(async () => { controller.abort(); throw primary; },
    async () => { closeCalls++; }), error => {
    assert.equal(controller.signal.aborted, true);
    assert.strictEqual(error, primary);
    return true;
  });
  assert.equal(closeCalls, 1);
});

test('inventory cleanup never converts or serializes private reasons', async () => {
  const reason = {
    toString: (): never => assert.fail('private reason must not be converted'),
    toJSON: (): never => assert.fail('private reason must not be serialized'),
  };
  await assert.rejects(readInventoryAndClose(async () => { throw reason; }, async () => { throw reason; }), error => {
    assert.ok(error instanceof InventoryCleanupError);
    assert.equal(error.message, 'INVENTORY_FILE_CLEANUP_FAILED');
    assert.ok(error.primaryFailure.failed);
    assert.strictEqual(error.primaryFailure.reason, reason);
    assert.strictEqual(error.cleanupReason, reason);
    return true;
  });
});
