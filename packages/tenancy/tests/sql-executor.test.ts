// Staged TestAuthor011: generic control-flow proofs, never native SQL/RLS evidence.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withTenantLease } from '../src/drizzle/lease.js';
import type { LeaseControl } from '../src/drizzle/lease.js';
import type { ObservedTransactionErrors } from '../src/drizzle/lease.js';

interface ClientSentinel { readonly label: 'client-sentinel'; }
interface TxSentinel { readonly label: 'tx-sentinel'; }
const client: ClientSentinel = { label: 'client-sentinel' };
const tx: TxSentinel = { label: 'tx-sentinel' };

function rig(options: {
  acquireFailure?: { readonly reason: unknown };
  transactionFailure?: { readonly reason: unknown };
  afterCallbackFailure?: { readonly reason: unknown };
  releaseFailure?: { readonly reason: unknown; readonly synchronous: boolean };
} = {}) {
  const events: string[] = [];
  const releases: { client: ClientSentinel; discard: boolean }[] = [];
  const control: LeaseControl<ClientSentinel, TxSentinel> = {
    acquire: async () => {
      events.push('acquire');
      if (options.acquireFailure) throw options.acquireFailure.reason;
      return client;
    },
    transaction: async (received, work) => {
      assert.equal(received, client); events.push('transaction');
      if (options.transactionFailure) throw options.transactionFailure.reason;
      try {
        const value = await work(tx);
        events.push('commit');
        if (options.afterCallbackFailure) throw options.afterCallbackFailure.reason;
        return value;
      } catch (error) {
        events.push('transaction-rejected');
        if (options.afterCallbackFailure) throw options.afterCallbackFailure.reason;
        // A generic control cannot invent a TResult to swallow a callback error.
        // The separate L12 case below uses a genuinely generic divergent control.
        throw error;
      }
    },
    release: (received, discard) => {
      releases.push({ client: received, discard }); events.push('release');
      if (options.releaseFailure) {
        if (options.releaseFailure.synchronous) throw options.releaseFailure.reason;
        return Promise.reject(options.releaseFailure.reason);
      }
    },
  };
  return { control, events, releases };
}

async function rejection(operation: Promise<unknown>): Promise<{ readonly reason: unknown }> {
  try { await operation; } catch (reason) { return { reason }; }
  assert.fail('Expected rejection, including undefined/null reasons');
}
function discarded(releases: { client: ClientSentinel; discard: boolean }[]): void {
  assert.deepEqual(releases, [{ client, discard: true }]);
}

test('L01 acquire rejection: original reason and no release/setup/work', async () => {
  for (const reason of [new Error('acquire'), undefined, null, 'primitive']) {
    const r = rig({ acquireFailure: { reason } });
    const failure = await rejection(withTenantLease(r.control,
      async () => assert.fail('setup'), async () => assert.fail('work')));
    assert.ok(Object.is(failure.reason, reason));
    assert.deepEqual(r.events, ['acquire']); assert.deepEqual(r.releases, []);
  }
});

test('L02 simulated construction/BEGIN failure: discard once before callback', async () => {
  for (const reason of [new Error('construct'), new Error('begin')]) {
    const r = rig({ transactionFailure: { reason } });
    assert.equal((await rejection(withTenantLease(r.control,
      async () => assert.fail('setup'), async () => assert.fail('work')))).reason, reason);
    discarded(r.releases);
  }
});

test('L03 setup is awaited; native-looking mocks are not used', async () => {
  const r = rig(), entered = Promise.withResolvers<void>(), resume = Promise.withResolvers<void>();
  const expected = { count: 7 };
  const pending = withTenantLease(r.control, async received => {
    assert.equal(received, tx); r.events.push('setup'); entered.resolve();
    await resume.promise; r.events.push('setup-resolved');
  }, async received => {
    assert.equal(received, tx); r.events.push('work'); return expected;
  });
  await entered.promise;
  assert.deepEqual(r.events, ['acquire', 'transaction', 'setup']);
  assert.deepEqual(r.releases, []);
  resume.resolve(); assert.equal(await pending, expected);
  assert.deepEqual(r.events, ['acquire', 'transaction', 'setup', 'setup-resolved', 'work', 'commit', 'release']);
  assert.deepEqual(r.releases, [{ client, discard: false }]);
});

test('L04 setup failure prevents work and preserves throw values', async () => {
  for (const reason of [new Error('setup'), undefined, null, false, 0, NaN]) {
    const r = rig();
    const failure = await rejection(withTenantLease(r.control,
      async () => { throw reason; }, async () => assert.fail('work')));
    assert.ok(Object.is(failure.reason, reason)); discarded(r.releases);
  }
});

test('L05 work failure identity is not duplicated by transaction rethrow', async () => {
  for (const reason of [new Error('work'), undefined, null, 'work', -0, NaN,
    new AggregateError([new Error('nested')], 'opaque-external')]) {
    const r = rig();
    const failure = await rejection(withTenantLease(r.control, async () => undefined, async () => { throw reason; }));
    assert.ok(Object.is(failure.reason, reason)); discarded(r.releases);
  }
});

test('L06 primary then distinct observable transaction failure then cleanup', async () => {
  for (const primary of [new Error('work'), undefined, null, 'primary']) {
    for (const synchronous of [true, false]) {
      const secondary = new Error('observable-transaction'), cleanup = new Error('cleanup');
      const r = rig({ afterCallbackFailure: { reason: secondary }, releaseFailure: { reason: cleanup, synchronous } });
      const reason = (await rejection(withTenantLease(r.control,
        async () => undefined, async () => { throw primary; }))).reason;
      assert.ok(reason instanceof AggregateError);
      assert.equal(reason.errors.length, 3);
      assert.ok(Object.is(reason.errors[0], primary));
      assert.equal(reason.errors[1], secondary); assert.equal(reason.errors[2], cleanup);
      discarded(r.releases);
    }
  }
});

test('L07 setup primary is retained if transaction exposes a distinct secondary', async () => {
  const primary = new Error('setup'), secondary = new Error('transaction');
  const r = rig({ afterCallbackFailure: { reason: secondary } });
  const reason = (await rejection(withTenantLease(r.control,
    async () => { throw primary; }, async () => assert.fail('work')))).reason;
  assert.ok(reason instanceof AggregateError); assert.deepEqual(reason.errors, [primary, secondary]);
  discarded(r.releases);
});

test('L08 simulated commit/connection rejection: discard, no retry/rollback claim', async () => {
  const reason = new Error('commit-indeterminate'), r = rig({ afterCallbackFailure: { reason } });
  let works = 0;
  assert.equal((await rejection(withTenantLease(r.control, async () => undefined, async () => ++works))).reason, reason);
  assert.equal(works, 1); assert.equal(r.events.filter(e => e === 'transaction').length, 1);
  discarded(r.releases);
});

test('L09 confirmed success plus release failure does not retry or claim rollback', async () => {
  for (const synchronous of [true, false]) {
    for (const reason of [new Error('cleanup'), undefined, null]) {
      const r = rig({ releaseFailure: { reason, synchronous } });
      assert.equal((await rejection(withTenantLease(r.control, async () => undefined, async () => 42))).reason, reason);
      assert.deepEqual(r.releases, [{ client, discard: false }]);
    }
  }
});

test('L10 duplicate cleanup reason deduplicates by Object.is, not Error text', async () => {
  const shared = new Error('same'), r = rig({ releaseFailure: { reason: shared, synchronous: true } });
  assert.equal((await rejection(withTenantLease(r.control, async () => undefined, async () => { throw shared; }))).reason, shared);
  discarded(r.releases);
  const one = new Error('equal text'), two = new Error('equal text');
  const distinct = rig({ releaseFailure: { reason: two, synchronous: false } });
  const reason = (await rejection(withTenantLease(distinct.control, async () => undefined, async () => { throw one; }))).reason;
  assert.ok(reason instanceof AggregateError); assert.deepEqual(reason.errors, [one, two]);
});

test('L11 release is awaited before resolving TResult', async () => {
  const r = rig(), entered = Promise.withResolvers<void>(), resume = Promise.withResolvers<void>();
  const control: LeaseControl<ClientSentinel, TxSentinel> = { ...r.control, release: async (received, discard) => {
    await r.control.release(received, discard); entered.resolve(); await resume.promise;
  } };
  let settled = false;
  const pending = withTenantLease(control, async () => undefined, async () => 13).then(value => { settled = true; return value; });
  await entered.promise; assert.equal(settled, false); resume.resolve(); assert.equal(await pending, 13);
  assert.deepEqual(r.releases, [{ client, discard: false }]);
});

test('L12 divergent control swallows first callback failure: no false success', async () => {
  const r = rig(), primary = new Error('first-work');
  let workCalls = 0;
  // This control obtains TResult honestly from a second invocation; it never
  // forges TResult. It is an adversarial generic seam, not a Drizzle simulation.
  const control: LeaseControl<ClientSentinel, TxSentinel> = { ...r.control,
    transaction: async (_received, callback) => {
      try { return await callback(tx); } catch { return callback(tx); }
    },
  };
  const reason = (await rejection(withTenantLease(control, async () => undefined, async () => {
    if (++workCalls === 1) throw primary;
    return 123;
  }))).reason;
  assert.equal(reason, primary); discarded(r.releases);
});

test('L13 external AggregateError remains an opaque primary, never flattened', async () => {
  const primary = new AggregateError([new Error('inner')], 'outer');
  const cleanup = new Error('cleanup'), r = rig({ releaseFailure: { reason: cleanup, synchronous: false } });
  const reason = (await rejection(withTenantLease(r.control, async () => undefined, async () => { throw primary; }))).reason;
  assert.ok(reason instanceof AggregateError); assert.deepEqual(reason.errors, [primary, cleanup]);
  assert.equal(primary.errors.length, 1);
});

test('L14 Object.is distinguishes signed zero and retains NaN only once', async () => {
  const r = rig({ releaseFailure: { reason: -0, synchronous: true } });
  const reason = (await rejection(withTenantLease(r.control, async () => undefined, async () => { throw 0; }))).reason;
  assert.ok(reason instanceof AggregateError); assert.equal(reason.errors.length, 2);
  assert.ok(Object.is(reason.errors[0], 0)); assert.ok(Object.is(reason.errors[1], -0));
  const same = rig({ releaseFailure: { reason: NaN, synchronous: true } });
  assert.ok(Object.is((await rejection(withTenantLease(same.control, async () => undefined, async () => { throw NaN; }))).reason, NaN));
});

// No native rollback-secondary test is disguised as this sentinel suite.
// NATIVE-AC3-ROLLBACK is SPECIFIED/BLOCKED in the staged evidence, not skip/todo.

// O-cases are private helper/control contraproofs ONLY, never pg/Drizzle/RLS proof.
function observedControl(r: ReturnType<typeof rig>, reasons: unknown[], cleanupReasons: unknown[] = []): LeaseControl<ClientSentinel, TxSentinel> {
  return { ...r.control, observedErrors: () => ({
    seen: reasons.length > 0, reasons: [...reasons], cleanupReasons: [...cleanupReasons],
  }) };
}
function orderedReasons(actual: unknown, expected: readonly unknown[]): void {
  assert.ok(actual instanceof AggregateError); assert.equal(actual.errors.length, expected.length);
  for (const [index, reason] of expected.entries()) assert.ok(Object.is(actual.errors[index], reason));
}

test('O01 helper control: observed undefined/null before transaction prevents all work', async () => {
  for (const reason of [undefined, null, false, 0, -0, NaN]) {
    const r = rig(), reasons = [reason];
    const failure = await rejection(withTenantLease(observedControl(r, reasons),
      async () => assert.fail('setup'), async () => assert.fail('work')));
    assert.ok(Object.is(failure.reason, reason));
    assert.deepEqual(r.events, ['acquire', 'release']); discarded(r.releases);
  }
});

test('O02 helper control: event after acquire but before setup prevents setup/work', async () => {
  const r = rig(), reason = new Error('before-setup'), reasons: unknown[] = [];
  const control: LeaseControl<ClientSentinel, TxSentinel> = { ...observedControl(r, reasons),
    transaction: async (_client, run) => { reasons.push(reason); return run(tx); },
  };
  assert.equal((await rejection(withTenantLease(control,
    async () => assert.fail('setup'), async () => assert.fail('work')))).reason, reason);
  discarded(r.releases);
});

test('O03 helper control: event during awaited setup blocks work', async () => {
  const r = rig(), reason = new Error('during-setup'), reasons: unknown[] = [];
  const entered = Promise.withResolvers<void>(), resume = Promise.withResolvers<void>();
  let works = 0;
  const failure = rejection(withTenantLease(observedControl(r, reasons), async () => {
    entered.resolve(); await resume.promise;
  }, async () => { works++; }));
  await entered.promise; reasons.push(reason); assert.equal(works, 0); assert.deepEqual(r.releases, []);
  resume.resolve(); assert.equal((await failure).reason, reason); assert.equal(works, 0); discarded(r.releases);
});

test('O04 helper control: setup primary precedes observed events without duplicates', async () => {
  const r = rig(), primary = new Error('setup'), observer = new Error('observer'), reasons: unknown[] = [];
  const failure = await rejection(withTenantLease(observedControl(r, reasons), async () => {
    reasons.push(observer, primary, observer, undefined, null); throw primary;
  }, async () => assert.fail('work')));
  orderedReasons(failure.reason, [primary, observer, undefined, null]); discarded(r.releases);
});

test('O05 helper control: pending work is not cancelled or released by an event', async () => {
  const r = rig(), reason = new Error('during-work'), reasons: unknown[] = [];
  const entered = Promise.withResolvers<void>(), resume = Promise.withResolvers<void>();
  let workSettled = false, releaseBeforeSettlement = false;
  const control: LeaseControl<ClientSentinel, TxSentinel> = { ...observedControl(r, reasons),
    release: async (received, discard) => {
      releaseBeforeSettlement ||= !workSettled; await r.control.release(received, discard);
    },
  };
  const failure = rejection(withTenantLease(control, async () => undefined, async () => {
    try { entered.resolve(); await resume.promise; return 17; } finally { workSettled = true; }
  }));
  await entered.promise; reasons.push(reason);
  assert.equal(workSettled, false); assert.deepEqual(r.releases, []);
  resume.resolve(); assert.equal((await failure).reason, reason);
  assert.equal(workSettled, true); assert.equal(releaseBeforeSettlement, false);
  assert.equal(r.events.includes('commit'), false); discarded(r.releases);
});

test('O06 helper control: nominal callback result cannot cross simulated commit unhealthy', async () => {
  const r = rig(), reason = new Error('before-simulated-commit'), reasons: unknown[] = [];
  let commits = 0;
  const control: LeaseControl<ClientSentinel, TxSentinel> = { ...observedControl(r, reasons),
    transaction: async (_client, run) => { const result = await run(tx); commits++; return result; },
  };
  assert.equal((await rejection(withTenantLease(control, async () => undefined, async () => {
    reasons.push(reason); return { count: 8 };
  }))).reason, reason);
  assert.equal(commits, 0); discarded(r.releases);
});

test('O07 helper control: resolving transaction with a late observer fault still rejects', async () => {
  const r = rig(), reason = new Error('settlement'), reasons: unknown[] = [];
  const control: LeaseControl<ClientSentinel, TxSentinel> = { ...observedControl(r, reasons),
    transaction: async (_client, run) => { const result = await run(tx); reasons.push(reason); return result; },
  };
  assert.equal((await rejection(withTenantLease(control, async () => undefined, async () => 3))).reason, reason);
  discarded(r.releases);
});

test('O08 helper control: early transaction rejection still drains its pending callback', async () => {
  const r = rig(), event = new Error('event'), transactionError = new Error('transaction'), reasons: unknown[] = [];
  const entered = Promise.withResolvers<void>(), resume = Promise.withResolvers<void>(), transactionExited = Promise.withResolvers<void>();
  let workSettled = false, releaseBeforeSettlement = false;
  const control: LeaseControl<ClientSentinel, TxSentinel> = { ...observedControl(r, reasons),
    transaction: async (_client, run) => {
      const running = run(tx);
      void running.then(() => undefined, () => undefined); // local observation, not a global rejection handler
      await entered.promise; reasons.push(event); transactionExited.resolve(); throw transactionError;
    },
    release: async (received, discard) => {
      releaseBeforeSettlement ||= !workSettled; await r.control.release(received, discard);
    },
  };
  const failure = rejection(withTenantLease(control, async () => undefined, async () => {
    try { entered.resolve(); await resume.promise; return 1; } finally { workSettled = true; }
  }));
  await transactionExited.promise; assert.equal(workSettled, false); assert.deepEqual(r.releases, []);
  resume.resolve(); orderedReasons((await failure).reason, [event, transactionError]);
  assert.equal(releaseBeforeSettlement, false); assert.equal(workSettled, true); discarded(r.releases);
});

test('O09 helper control: primary transaction observer release cleanup order and Object.is', async () => {
  const primary = new Error('work'), transaction = new Error('transaction'), observer = new Error('observer');
  const late = new Error('late-observer'), release = new Error('release'), close = new Error('close');
  const r = rig({ afterCallbackFailure: { reason: transaction } }), reasons: unknown[] = [], cleanup: unknown[] = [];
  const control: LeaseControl<ClientSentinel, TxSentinel> = { ...observedControl(r, reasons, cleanup),
    release: async (received, discard) => {
      await r.control.release(received, discard); reasons.push(late);
      cleanup.push(transaction, release, close, close); throw release;
    },
  };
  const failure = await rejection(withTenantLease(control, async () => undefined, async () => {
    reasons.push(primary, observer, transaction, undefined, null, -0, 0, NaN, NaN, observer); throw primary;
  }));
  orderedReasons(failure.reason, [primary, observer, transaction, undefined, null, -0, 0, NaN, late, release, close]);
  discarded(r.releases);
});

test('O10 helper control: final observer/cleanup reads reject after normal release once', async () => {
  for (const asCleanup of [false, true]) {
    for (const reason of [undefined, null, new Error('during-release')]) {
      const r = rig(), reasons: unknown[] = [], cleanup: unknown[] = [];
      const control: LeaseControl<ClientSentinel, TxSentinel> = { ...observedControl(r, reasons, cleanup),
        release: async (received, discard) => {
          await r.control.release(received, discard); (asCleanup ? cleanup : reasons).push(reason);
        },
      };
      assert.ok(Object.is((await rejection(withTenantLease(control, async () => undefined, async () => 11))).reason, reason));
      assert.deepEqual(r.releases, [{ client, discard: false }]);
    }
  }
});

test('O11 helper control: healthy getter preserves generic result and external AggregateError opaque', async () => {
  const r = rig(), reasons: unknown[] = [], cleanup: unknown[] = [];
  const expected = { value: { count: 9 } };
  assert.equal(await withTenantLease(observedControl(r, reasons, cleanup), async () => undefined, async () => expected), expected);
  assert.deepEqual(r.releases, [{ client, discard: false }]);
  const opaque = new AggregateError([new Error('nested')], 'external'), next = rig();
  const failure = await rejection(withTenantLease(observedControl(next, [opaque, opaque], [opaque]),
    async () => assert.fail('setup'), async () => assert.fail('work')));
  assert.equal(failure.reason, opaque); assert.equal(opaque.errors.length, 1); discarded(next.releases);
});

test('O12 helper control: settled callback cannot release a still-pending transaction', async () => {
  const r = rig(), afterCallback = Promise.withResolvers<void>(), settleTransaction = Promise.withResolvers<void>();
  const expected = { count: 12 };
  let workSettled = false, transactionSettled = false, unitSettled = false, releaseCalls = 0;
  let transactionObserved: Promise<void> = Promise.resolve();
  const control: LeaseControl<ClientSentinel, TxSentinel> = { ...observedControl(r, []),
    transaction: (_client, run) => {
      const running = (async () => {
        try {
          const value = await run(tx);
          afterCallback.resolve();
          await settleTransaction.promise;
          return value;
        } finally { afterCallback.resolve(); } // Wake inspection even if the callback rejects.
      })();
      // Registered before the helper awaits running: this observes its real settlement.
      transactionObserved = running.then(
        () => { transactionSettled = true; },
        () => { transactionSettled = true; },
      );
      return running;
    },
    release: async (received, discard) => {
      releaseCalls++;
      assert.equal(workSettled, true);
      assert.equal(transactionSettled, true);
      await r.control.release(received, discard);
    },
  };
  const unitObserved = withTenantLease(control, async () => undefined, async () => {
    try { return expected; } finally { workSettled = true; }
  }).then(value => {
    unitSettled = true; afterCallback.resolve();
    return { ok: true, value, reason: undefined };
  }, (reason: unknown) => {
    unitSettled = true; afterCallback.resolve();
    return { ok: false, value: undefined, reason };
  });
  try {
    await afterCallback.promise;
    assert.equal(workSettled, true);
    assert.equal(transactionSettled, false);
    assert.equal(releaseCalls, 0); assert.deepEqual(r.releases, []);
    assert.equal(unitSettled, false);
    settleTransaction.resolve();
    const outcome = await unitObserved;
    assert.equal(outcome.ok, true); assert.equal(outcome.value, expected);
    assert.equal(transactionSettled, true); assert.equal(workSettled, true);
    assert.equal(releaseCalls, 1);
    assert.deepEqual(r.releases, [{ client, discard: false }]);
  } finally {
    settleTransaction.resolve();
    await unitObserved;
    await transactionObserved;
  }
});

// New pg-owned collector controls. Generic port evidence, never vendor/SQL proof.
function transactionSnapshot(callbackReasons: readonly unknown[], sqlReasons: readonly unknown[]): ObservedTransactionErrors {
  return { tainted: callbackReasons.length + sqlReasons.length > 0, callbackReasons: [...callbackReasons], sqlReasons: [...sqlReasons] };
}
test('PGC01 collector preserves P/R/E/L/C identity/order only after cleanup', async () => {
  const r = rig(), P = new Error('P'), R = new Error('R'), E = new Error('E'), L = new Error('L'), C = new Error('C');
  const callbacks: unknown[] = [], sql: unknown[] = [], events: unknown[] = [], cleanup: unknown[] = [];
  let released = false;
  const control: LeaseControl<ClientSentinel, TxSentinel> = { ...observedControl(r, events, cleanup),
    transactionErrors: () => transactionSnapshot(callbacks, sql),
    transaction: async (_client, run) => { try { return await run(tx); } catch { sql.push(R); throw R; } },
    release: async (received, discard) => { await r.control.release(received, discard); released = true; cleanup.push(C); throw L; },
  };
  const failure = await rejection(withTenantLease(control, async () => undefined, async () => {
    callbacks.push(P); events.push(E); throw P;
  }));
  assert.equal(released, true); orderedReasons(failure.reason, [P, R, E, L, C]);
  assert.ok(failure.reason instanceof AggregateError);
  assert.equal(failure.reason.message, 'Tenant transaction lifecycle failed.'); discarded(r.releases);
});
test('PGC02 promoted child and root Q remain distinct; Object.is includes falsy and opaque aggregates', async () => {
  for (const P of [undefined, null, false, 0, -0, NaN, new AggregateError([new Error('opaque')], 'external')]) {
    const r = rig(), Q = new Error('Q'), R = new Error('same'), R2 = new Error('same');
    const callbacks: unknown[] = [], sql: unknown[] = [];
    const control: LeaseControl<ClientSentinel, TxSentinel> = { ...r.control,
      transactionErrors: () => transactionSnapshot(callbacks, sql),
      transaction: async (_client, run) => { try { return await run(tx); } catch { throw R; } },
    };
    const failure = await rejection(withTenantLease(control, async () => undefined, async () => {
      callbacks.push(P, P); sql.push(R, R2, R); throw Q;
    }));
    orderedReasons(failure.reason, [Q, P, R, R2]); discarded(r.releases);
    if (P instanceof AggregateError) assert.equal(P.errors.length, 1);
  }
});
test('PGC03 root falsy presence is not lost to SQL secondary', async () => {
  for (const P of [undefined, null, false, 0, -0, NaN]) {
    const r = rig(), R = new Error('R'), callbacks: unknown[] = [], sql: unknown[] = [];
    const control: LeaseControl<ClientSentinel, TxSentinel> = { ...r.control,
      transactionErrors: () => transactionSnapshot(callbacks, sql),
      transaction: async (_client, run) => { try { return await run(tx); } catch { sql.push(R); throw R; } },
    };
    orderedReasons((await rejection(withTenantLease(control, async () => undefined, async () => {
      callbacks.push(P); throw P;
    }))).reason, [P, R]); discarded(r.releases);
  }
});
test('PGC04 fallback rejection already in client/cleanup channel keeps that category', async () => {
  for (const fallback of ['client', 'cleanup']) {
    const r = rig(), R = new Error('R'), E = new Error('E'), C = new Error('C');
    const sql: unknown[] = [], events: unknown[] = [], cleanup: unknown[] = [];
    const control: LeaseControl<ClientSentinel, TxSentinel> = { ...observedControl(r, events, cleanup),
      transactionErrors: () => transactionSnapshot([], sql),
      transaction: async (_client, run) => {
        await run(tx); sql.push(R); events.push(E); cleanup.push(C); throw fallback === 'client' ? E : C;
      },
    };
    orderedReasons((await rejection(withTenantLease(control, async () => undefined, async () => 3))).reason, [R, E, C]);
    discarded(r.releases);
  }
});
test('PGC05 readers are independent when either throws; no work or lost reader cause', async () => {
  for (const broken of ['transaction', 'observer']) {
    const r = rig(), T = new Error('reader'), R = new Error('transaction'), E = new Error('observer');
    let observedReads = 0, transactionReads = 0;
    const control: LeaseControl<ClientSentinel, TxSentinel> = { ...r.control,
      observedErrors: () => { observedReads++; if (broken === 'observer') throw T;
        return { seen: true, reasons: [E], cleanupReasons: [] }; },
      transactionErrors: () => { transactionReads++; if (broken === 'transaction') throw T;
        return transactionSnapshot([], [R]); },
    };
    const failure = await rejection(withTenantLease(control, async () => assert.fail('setup'), async () => assert.fail('work')));
    orderedReasons(failure.reason, broken === 'observer' ? [R, T] : [E, T]);
    assert.ok(observedReads > 0); assert.ok(transactionReads > 0); discarded(r.releases);
  }
});
test('PGC06 malformed transaction snapshot is a fault and does not skip observer reader', async () => {
  const r = rig(), E = new Error('observer'); let reads = 0, malformedPending = true;
  const malformed = { tainted: false, callbackReasons: [], sqlReasons: [] };
  Object.defineProperty(malformed, 'tainted', { value: 'invalid-js-snapshot' });
  const control: LeaseControl<ClientSentinel, TxSentinel> = { ...r.control,
    transactionErrors: () => {
      if (malformedPending) { malformedPending = false; return malformed; }
      return transactionSnapshot([], []);
    },
    observedErrors: () => { reads++; return { seen: true, reasons: [E], cleanupReasons: [] }; },
  };
  const failure = await rejection(withTenantLease(control, async () => assert.fail('setup'), async () => assert.fail('work')));
  assert.ok(failure.reason instanceof AggregateError); assert.equal(failure.reason.errors.length, 2);
  assert.equal(failure.reason.errors[0], E); assert.ok(failure.reason.errors[1] instanceof Error);
  assert.ok(reads > 0); assert.equal(malformedPending, false); discarded(r.releases);
});
test('PGC07 shared third health guard refuses commit after nominal work', async () => {
  const r = rig(), E = new Error('before-commit'), events: unknown[] = []; let commits = 0;
  const control: LeaseControl<ClientSentinel, TxSentinel> = { ...observedControl(r, events),
    transaction: async (_client, run, assertHealthy) => {
      assert.equal(typeof assertHealthy, 'function'); const value = await run(tx);
      events.push(E); assertHealthy(); commits++; return value;
    },
  };
  assert.equal((await rejection(withTenantLease(control, async () => undefined, async () => 11))).reason, E);
  assert.equal(commits, 0); discarded(r.releases);
});
test('PGC08 post-release SQL/client/cleanup collection precedes the single final aggregate', async () => {
  const r = rig(), R = new Error('late-sql'), E = new Error('late-client'), C = new Error('late-cleanup');
  const sql: unknown[] = [], events: unknown[] = [], cleanup: unknown[] = [];
  const control: LeaseControl<ClientSentinel, TxSentinel> = { ...observedControl(r, events, cleanup),
    transactionErrors: () => transactionSnapshot([], sql),
    release: async (received, discard) => { await r.control.release(received, discard); sql.push(R); events.push(E); cleanup.push(C); },
  };
  orderedReasons((await rejection(withTenantLease(control, async () => undefined, async () => 9))).reason, [R, E, C]);
  assert.deepEqual(r.releases, [{ client, discard: false }]);
});
test('PGC09 malformed observer snapshot does not skip transaction reader', async () => {
  const r = rig(), R = new Error('transaction'); let reads = 0, malformedPending = true;
  const malformed = { seen: false, reasons: [], cleanupReasons: [] };
  Object.defineProperty(malformed, 'reasons', { value: 'invalid-js-array' });
  const control: LeaseControl<ClientSentinel, TxSentinel> = { ...r.control,
    observedErrors: () => {
      if (malformedPending) { malformedPending = false; return malformed; }
      return { seen: false, reasons: [], cleanupReasons: [] };
    },
    transactionErrors: () => { reads++; return transactionSnapshot([], [R]); },
  };
  const failure = await rejection(withTenantLease(control, async () => assert.fail('setup'), async () => assert.fail('work')));
  assert.ok(failure.reason instanceof AggregateError); assert.equal(failure.reason.errors.length, 2);
  assert.equal(failure.reason.errors[0], R); assert.ok(failure.reason.errors[1] instanceof Error);
  assert.ok(reads > 0); assert.equal(malformedPending, false); discarded(r.releases);
});
