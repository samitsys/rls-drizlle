// Real generic pg-owned manager, closed command port; NOT a pg/Drizzle simulation.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createManagedTransaction, currentContext, nextSavepointSequence } from '../src/drizzle/transaction.js';
import type { ManagedTransaction, ManagedTransactionRunner, TransactionCommand } from '../src/drizzle/transaction.js';
import { withTenantLease } from '../src/drizzle/lease.js';
import type { LeaseControl } from '../src/drizzle/lease.js';
import { TenancyError } from '../src/errors.js';

interface QuerySentinel { readonly label: 'query-sentinel'; }
const db: QuerySentinel = { label: 'query-sentinel' };
const metadata = Object.freeze({ tenantId: 'canonical-test-tenant' });
type Outcome<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly reason: unknown };
function observe<T>(operation: Promise<T>): Promise<Outcome<T>> {
  return operation.then<Outcome<T>, Outcome<T>>(value => ({ ok: true, value }), (reason: unknown) => ({ ok: false, reason }));
}
function rejected<T>(outcome: Outcome<T>): unknown { assert.equal(outcome.ok, false); if (!outcome.ok) return outcome.reason; assert.fail('rejection'); }
function thrown(work: () => unknown): unknown { try { work(); } catch (reason) { return reason; } assert.fail('throw'); }
function ownCode(reason: unknown, expected: string): void { assert.ok(reason instanceof TenancyError); assert.equal(reason.code, expected); }
function identities(actual: readonly unknown[], expected: readonly unknown[]): void {
  assert.equal(actual.length, expected.length);
  for (const [index, reason] of expected.entries()) assert.ok(Object.is(actual[index], reason));
}
function fixture(failures: readonly { readonly kind: TransactionCommand['kind']; readonly reason: unknown }[] = []) {
  const commands: TransactionCommand[] = [];
  const runner = createManagedTransaction({ db, metadata, assertHealthy: () => undefined,
    command: async command => {
      commands.push(command);
      const failure = failures.find(item => item.kind === command.kind);
      if (failure !== undefined) throw failure.reason;
    } });
  const kinds = () => commands.map(command => command.kind);
  return { runner, commands, kinds };
}

test('CTX manager generic metadata uses the same root/savepoint/cleanup engine without tenant alias', async () => {
  const snapshot = Object.freeze({ profile: 'identity' as const, values: Object.freeze({ subject: 'canonical' }) });
  const commands: TransactionCommand[] = [];
  const runner = createManagedTransaction({ db, metadata: snapshot, assertHealthy: () => {}, command: async command => { commands.push(command); } });
  const childFailure = new Error('child');
  assert.equal(await runner.run(async tx => {
    await tx.transaction(async (child, actual) => {
      assert.equal(actual, snapshot); assert.equal(child.db, db); assert.equal(Object.hasOwn(actual, 'tenantId'), false);
      await child.transaction(async (_grandchild, nested) => { assert.equal(nested, snapshot); });
    });
    await assert.rejects(tx.transaction(async () => { throw childFailure; }), error => error === childFailure);
    return tx.transaction(async (_child, actual) => { assert.equal(actual, snapshot); return 'recovered'; });
  }), 'recovered');
  assert.deepEqual(commands.map(command => command.kind), ['begin', 'preflight', 'set-tenant',
    'savepoint', 'savepoint', 'release-savepoint', 'release-savepoint',
    'savepoint', 'rollback-to', 'release-savepoint', 'savepoint', 'release-savepoint', 'commit']);
  assert.deepEqual(runner.observe(), { tainted: false, callbackReasons: [], sqlReasons: [] });
});

test('CTX manager COMMIT failure remains uncertain: no rollback/retry and shared lease discard once', async () => {
  const primary = new Error('commit-uncertain'), cleanup = new Error('release');
  const snapshot = Object.freeze({ profile: 'accounts', values: Object.freeze({ accounts: Object.freeze(['a']) }) });
  const commands: TransactionCommand[] = []; let releases = 0, works = 0;
  const runner = createManagedTransaction({ db, metadata: snapshot, assertHealthy: () => {}, command: async command => {
    commands.push(command); if (command.kind === 'commit') throw primary;
  } });
  const control: LeaseControl<QuerySentinel, ManagedTransaction<QuerySentinel, typeof snapshot>> = {
    acquire: async () => db, transaction: (_client, work) => runner.run(work),
    release: (_client, discard) => { releases++; assert.equal(discard, true); throw cleanup; },
    transactionErrors: () => runner.observe(),
  };
  const failure = rejected(await observe(withTenantLease(control, async () => {}, async () => { works++; return 1; })));
  assert.ok(failure instanceof AggregateError); identities(failure.errors, [primary, cleanup]);
  assert.equal(releases, 1); assert.equal(works, 1);
  assert.deepEqual(commands.map(command => command.kind), ['begin', 'preflight', 'set-tenant', 'commit']);
});

test('M01 root lifecycle preserves TResult, query identity and a pure frozen observation', async () => {
  const r = fixture(), value = { count: 7 };
  assert.equal(Object.isFrozen(db), false);
  assert.equal(await r.runner.run(async tx => { assert.equal(tx.db, db); assert.ok(Object.isFrozen(tx)); return value; }), value);
  assert.deepEqual(r.kinds(), ['begin', 'preflight', 'set-tenant', 'commit']);
  assert.equal(Object.isFrozen(db), false);
  const a = r.runner.observe(), b = r.runner.observe();
  assert.notEqual(a, b); assert.notEqual(a.callbackReasons, b.callbackReasons); assert.notEqual(a.sqlReasons, b.sqlReasons);
  assert.ok(Object.isFrozen(a)); assert.ok(Object.isFrozen(a.callbackReasons)); assert.ok(Object.isFrozen(a.sqlReasons));
  assert.deepEqual(a, { tainted: false, callbackReasons: [], sqlReasons: [] });
  assert.deepEqual(r.kinds(), ['begin', 'preflight', 'set-tenant', 'commit']);
});
test('M02 BEGIN/preflight/setter failure prevents work and awaits root rollback, including falsy SQL', async () => {
  for (const kind of ['begin', 'preflight', 'set-tenant'] satisfies TransactionCommand['kind'][]) {
    for (const P of [undefined, null, false, new Error('setup')]) {
      const r = fixture([{ kind, reason: P }]); let works = 0;
      assert.ok(Object.is(rejected(await observe(r.runner.run(async () => { works++; }))), P));
      assert.equal(works, 0);
      const prefix = ['begin', 'preflight', 'set-tenant'];
      assert.deepEqual(r.kinds(), [...prefix.slice(0, prefix.indexOf(kind) + 1), 'rollback']);
      identities(r.runner.observe().sqlReasons, [P]); identities(r.runner.observe().callbackReasons, []);
      assert.equal(r.runner.observe().tainted, true);
    }
  }
});
test('M03 root P + rollback R remain separate and never aggregate inside manager', async () => {
  for (const P of [undefined, null, false, 0, -0, NaN, new AggregateError([new Error('opaque')], 'external')]) {
    const R = new Error('rollback'), r = fixture([{ kind: 'rollback', reason: R }]);
    assert.ok(Object.is(rejected(await observe(r.runner.run(async () => { throw P; }))), P));
    identities(r.runner.observe().callbackReasons, [P]); identities(r.runner.observe().sqlReasons, [R]);
    assert.deepEqual(r.kinds(), ['begin', 'preflight', 'set-tenant', 'rollback']);
    if (P instanceof AggregateError) assert.equal(P.errors.length, 1);
  }
});
test('M04 nested depth2+ is serial, metadata/query identity shared, names monotone', async () => {
  const r = fixture();
  const result = await r.runner.run(async root => {
    assert.equal(await root.transaction(async (child, tenant) => {
      assert.equal(tenant, metadata); assert.equal(child.db, db);
      return child.transaction(async (grandchild, canonical) => {
        assert.equal(canonical, metadata); assert.equal(grandchild.db, db); return 'deep';
      });
    }), 'deep');
    assert.equal(await root.transaction(async child => { assert.equal(child.db, db); return 'next'; }), 'next');
    return 12;
  });
  assert.equal(result, 12);
  assert.deepEqual(r.commands, [ { kind: 'begin' }, { kind: 'preflight' }, { kind: 'set-tenant' },
    { kind: 'savepoint', sequence: 1 }, { kind: 'savepoint', sequence: 2 },
    { kind: 'release-savepoint', sequence: 2 }, { kind: 'release-savepoint', sequence: 1 },
    { kind: 'savepoint', sequence: 3 }, { kind: 'release-savepoint', sequence: 3 }, { kind: 'commit' } ]);
});
test('M05 recovered child P rejects intact without globally tainting a healthy parent', async () => {
  const r = fixture(), P = new Error('child');
  assert.equal(await r.runner.run(async root => {
    assert.equal(rejected(await observe(root.transaction(async () => { throw P; }))), P);
    assert.equal(root.db, db); return 'parent-result';
  }), 'parent-result');
  assert.deepEqual(r.kinds(), ['begin', 'preflight', 'set-tenant', 'savepoint', 'rollback-to', 'release-savepoint', 'commit']);
  assert.deepEqual(r.runner.observe(), { tainted: false, callbackReasons: [], sqlReasons: [] });
});
test('M06 caught rollback in root remains an abort; stable error, no COMMIT', async () => {
  const r = fixture(); let abort: unknown;
  assert.equal(rejected(await observe(r.runner.run(async root => {
    abort = thrown(() => root.rollback()); ownCode(abort, 'TENANT_TRANSACTION_ROLLBACK');
    assert.equal(thrown(() => root.rollback()), abort);
    assert.equal(thrown(() => root.db), abort); return 'must-not-commit';
  }))), abort);
  identities(r.runner.observe().callbackReasons, [abort]);
  assert.deepEqual(r.kinds(), ['begin', 'preflight', 'set-tenant', 'rollback']);
});
test('M07 caught rollback inside child still rejects child; parent may recover after rollback-to/release', async () => {
  const r = fixture(); let abort: unknown;
  assert.equal(await r.runner.run(async root => {
    const outcome = await observe(root.transaction(async child => {
      abort = thrown(() => child.rollback()); ownCode(abort, 'TENANT_TRANSACTION_ROLLBACK');
      assert.equal(thrown(() => child.db), abort); return 9;
    }));
    assert.equal(rejected(outcome), abort); assert.equal(root.db, db); return 4;
  }), 4);
  assert.deepEqual(r.kinds(), ['begin', 'preflight', 'set-tenant', 'savepoint', 'rollback-to', 'release-savepoint', 'commit']);
  assert.equal(r.runner.observe().tainted, false);
});
test('M08 sibling reservation is synchronous, no queue; caught BUSY still blocks root commit', async () => {
  for (const phase of ['starting', 'active']) {
    const r = fixture(), entered = Promise.withResolvers<void>(), resume = Promise.withResolvers<void>();
    let busy: unknown, siblingWorks = 0;
    const operation = observe(r.runner.run(async root => {
      const first = observe(root.transaction(async () => { entered.resolve(); await resume.promise; return 1; }))
        .then(outcome => { entered.resolve(); return outcome; });
      try {
        if (phase === 'active') await entered.promise;
        // In starting mode there is NO await between the first and second call.
        const second = observe(root.transaction(async () => { siblingWorks++; return 2; }));
        busy = rejected(await second); ownCode(busy, 'TENANT_TRANSACTION_BUSY'); return 'nominal';
      } finally { resume.resolve(); await first; }
    }));
    try { assert.equal(rejected(await operation), busy); }
    finally { resume.resolve(); await operation; }
    assert.equal(siblingWorks, 0);
    const savepoints = r.commands.filter(command => command.kind === 'savepoint');
    if (phase === 'active') assert.equal(savepoints.length, 1);
    else assert.ok(savepoints.length <= 1); // A tainted starting frame may stop before issuing its SQL.
    for (const command of savepoints) { assert.ok('sequence' in command); assert.equal(command.sequence, 1); }
    assert.equal(r.kinds().includes('commit'), false); assert.equal(r.kinds().filter(kind => kind === 'rollback').length, 1);
  }
});
/** ContextDatabase-shaped engine (enterContext wired): the only one that queues siblings. */
function queueFixture() {
  const commands: TransactionCommand[] = [];
  const runner = createManagedTransaction({ db, metadata, assertHealthy: () => undefined,
    command: async command => { commands.push(command); },
    enterContext: async () => ({ metadata, scope: undefined, apply: async () => undefined, restore: async () => undefined }) });
  return { runner, commands, kinds: () => commands.map(command => command.kind) };
}
test('CTX09 ContextTransaction: sibling transaction() spawn queues behind an active child instead of BUSY, starts only once it settles', async () => {
  for (const phase of ['starting', 'active']) {
    const r = queueFixture(), entered = Promise.withResolvers<void>(), resume = Promise.withResolvers<void>();
    let siblingStarted = false;
    const result = await r.runner.run(async root => {
      const first = root.transaction(async () => { entered.resolve(); await resume.promise; return 1; });
      if (phase === 'active') await entered.promise;
      const second = root.transaction(async () => { siblingStarted = true; return 2; });
      // Synchronous proof, no timing guess: a queued spawn never issues its own
      // SAVEPOINT until the active child it is queued behind fully settles.
      assert.deepEqual(r.commands.filter(command => command.kind === 'savepoint'), [{ kind: 'savepoint', sequence: 1 }]);
      assert.equal(siblingStarted, false);
      resume.resolve();
      assert.equal(await first, 1);
      assert.equal(await second, 2);
      assert.equal(siblingStarted, true);
      return 'nominal';
    });
    assert.equal(result, 'nominal');
    const savepoints = r.commands.filter(command => command.kind === 'savepoint');
    assert.deepEqual(savepoints, [{ kind: 'savepoint', sequence: 1 }, { kind: 'savepoint', sequence: 2 }]);
    assert.equal(r.kinds().includes('commit'), true); assert.equal(r.kinds().includes('rollback'), false);
    assert.deepEqual(r.runner.observe(), { tainted: false, callbackReasons: [], sqlReasons: [] });
  }
});
test('CTX10 ContextTransaction: a fire-and-forget queued sibling, never started before the parent returns, is rejected CLOSED (not BUSY)', async () => {
  const r = queueFixture(), entered = Promise.withResolvers<void>(), resume = Promise.withResolvers<void>();
  let firstWorkDone = false, secondSettled: Outcome<number> | undefined;
  const operation = observe(r.runner.run(async root => {
    void observe(root.transaction(async () => { entered.resolve(); await resume.promise; firstWorkDone = true; return 1; }));
    await entered.promise; // first has started (savepoint issued), still pending on resume
    // Queued behind `first`; never awaited by this callback before it returns.
    void observe(root.transaction(async () => 2)).then(outcome => { secondSettled = outcome; });
    resume.resolve(); // unblocks first's own continuation, but on a LATER microtask
    return 'done'; // returns immediately: neither first nor the queued second is awaited here
  }));
  // Same as M10: a parent that returns with a still-pending child is INCOMPLETE,
  // regardless of whether that child's own work later completes.
  ownCode(rejected(await operation), 'TENANT_TRANSACTION_INCOMPLETE');
  assert.equal(firstWorkDone, true);
  assert.ok(secondSettled); ownCode(rejected(secondSettled), 'TENANT_SCOPE_CLOSED');
  assert.equal(r.runner.observe().tainted, true);
  assert.equal(r.kinds().includes('commit'), false); assert.equal(r.kinds().includes('rollback'), true);
});
test('M09 parent getter/rollback while child held are BUSY and taint even when caught', async () => {
  for (const action of ['getter', 'rollback']) {
    const r = fixture(), entered = Promise.withResolvers<void>(), resume = Promise.withResolvers<void>(); let busy: unknown;
    const result = observe(r.runner.run(async root => {
      const child = observe(root.transaction(async () => { entered.resolve(); await resume.promise; return 1; }))
        .then(outcome => { entered.resolve(); return outcome; });
      try { await entered.promise; busy = thrown(() => action === 'getter' ? root.db : root.rollback()); ownCode(busy, 'TENANT_TRANSACTION_BUSY'); }
      finally { resume.resolve(); await child; }
      return 8;
    }));
    try { assert.equal(rejected(await result), busy); }
    finally { resume.resolve(); await result; }
    assert.equal(r.kinds().includes('commit'), false); assert.equal(r.kinds().at(-1), 'rollback');
  }
});
test('M10 callback completes with child pending: INCOMPLETE, drain before root rollback and result', async () => {
  const entered = Promise.withResolvers<void>(), parentDone = Promise.withResolvers<void>(), resume = Promise.withResolvers<void>();
  const commands: TransactionCommand[] = [];
  let childDone = false, childWorkDone = false, rootDone = false;
  let childObserved: Promise<Outcome<number>> = Promise.resolve({ ok: true, value: 0 });
  const runner = createManagedTransaction({ db, metadata, assertHealthy: () => undefined,
    command: async command => { if (command.kind === 'rollback') assert.equal(childWorkDone, true); commands.push(command); } });
  const rootObserved = observe(runner.run(async root => {
    childObserved = observe(root.transaction(async () => {
      try { entered.resolve(); await resume.promise; return 3; } finally { childWorkDone = true; }
    }))
      .then(outcome => { childDone = true; entered.resolve(); return outcome; });
    await entered.promise; parentDone.resolve(); return 'parent-completed';
  })).then(outcome => { rootDone = true; parentDone.resolve(); return outcome; });
  try {
    await parentDone.promise; assert.equal(childDone, false); assert.equal(rootDone, false);
    assert.equal(commands.some(command => command.kind === 'rollback' || command.kind === 'commit'), false);
    resume.resolve(); ownCode(rejected(await rootObserved), 'TENANT_TRANSACTION_INCOMPLETE'); await childObserved;
    assert.equal(childDone, true); assert.equal(commands.at(-1)?.kind, 'rollback');
    assert.equal(commands.some(command => command.kind === 'commit'), false);
  } finally { resume.resolve(); await rootObserved; await childObserved; }
});
test('M11 retained root/child contexts are closed with zero new commands; retained view is not revocable', async () => {
  const r = fixture(); let retained: ManagedTransaction<QuerySentinel> | undefined, rootRef: ManagedTransaction<QuerySentinel> | undefined;
  const alias = await r.runner.run(async root => {
    rootRef = root;
    return root.transaction(async child => { retained = child; return child.db; });
  });
  const count = r.commands.length; assert.equal(alias, db); assert.ok(retained); assert.ok(rootRef);
  for (const context of [rootRef, retained]) {
    ownCode(thrown(() => context.db), 'TENANT_SCOPE_CLOSED');
    ownCode(thrown(() => context.rollback()), 'TENANT_SCOPE_CLOSED');
    ownCode(rejected(await observe(context.transaction(async () => assert.fail('retained work')))), 'TENANT_SCOPE_CLOSED');
  }
  assert.equal(r.commands.length, count);
});
test('M12 pure savepoint limit accepts safe predecessor and never wraps or coerces', () => {
  assert.equal(nextSavepointSequence(0), 1); assert.equal(nextSavepointSequence(1), 2);
  assert.equal(nextSavepointSequence(Number.MAX_SAFE_INTEGER - 1), Number.MAX_SAFE_INTEGER);
  for (const value of [-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER + 1]) {
    ownCode(thrown(() => nextSavepointSequence(value)), 'TENANT_TRANSACTION_LIMIT');
  }
});
test('M13 SAVEPOINT failure taints even caught: child work0, no rollback-to/release, one root rollback', async () => {
  const S = new Error('savepoint'), r = fixture([{ kind: 'savepoint', reason: S }]); let works = 0;
  assert.equal(rejected(await observe(r.runner.run(async root => {
    assert.equal(rejected(await observe(root.transaction(async () => { works++; }))), S); return 1;
  }))), S);
  assert.equal(works, 0); identities(r.runner.observe().sqlReasons, [S]);
  assert.deepEqual(r.kinds(), ['begin', 'preflight', 'set-tenant', 'savepoint', 'rollback']);
});
test('M14 child P / rollback-to R / root rollback Rroot: caught child cannot erase any cause', async () => {
  const P = new Error('P'), R = new Error('Rto'), Rroot = new Error('Rroot');
  const r = fixture([{ kind: 'rollback-to', reason: R }, { kind: 'rollback', reason: Rroot }]);
  assert.equal(rejected(await observe(r.runner.run(async root => {
    assert.equal(rejected(await observe(root.transaction(async () => { throw P; }))), P); return 'caught';
  }))), P);
  identities(r.runner.observe().callbackReasons, [P]); identities(r.runner.observe().sqlReasons, [R, Rroot]);
  assert.deepEqual(r.kinds(), ['begin', 'preflight', 'set-tenant', 'savepoint', 'rollback-to', 'rollback']);
});
test('M15 RELEASE failure with/without prior P persists after catch and refuses COMMIT', async () => {
  for (const prior of [false, true]) {
    const P = new Error('P'), S = new Error('release'), r = fixture([{ kind: 'release-savepoint', reason: S }]);
    const expected = prior ? P : S;
    assert.equal(rejected(await observe(r.runner.run(async root => {
      assert.equal(rejected(await observe(root.transaction(async () => { if (prior) throw P; return 5; }))), expected);
      return 'nominal';
    }))), expected);
    identities(r.runner.observe().callbackReasons, prior ? [P] : []); identities(r.runner.observe().sqlReasons, [S]);
    assert.deepEqual(r.kinds(), ['begin', 'preflight', 'set-tenant', 'savepoint',
      ...(prior ? ['rollback-to'] : []), 'release-savepoint', 'rollback']);
  }
});
test('M16 COMMIT rejection/adapter unconfirmed tag conserves K, no rollback or retry', async () => {
  for (const K of [new Error('commit-unknown'), new TenancyError('TENANT_TRANSACTION_COMMAND_UNCONFIRMED')]) {
    const r = fixture([{ kind: 'commit', reason: K }]);
    assert.equal(rejected(await observe(r.runner.run(async () => 99))), K);
    identities(r.runner.observe().sqlReasons, [K]); assert.equal(r.runner.observe().tainted, true);
    assert.deepEqual(r.kinds(), ['begin', 'preflight', 'set-tenant', 'commit']);
  }
  // This port test cannot prove a pg ACK tag. The real child has commit-tag-rollback.
});

test('M17 health immediately before commit fails closed and rolls back exactly once', async () => {
  const E = new Error('health'), commands: TransactionCommand[] = []; let unhealthy = false;
  const runner = createManagedTransaction({ db, metadata,
    assertHealthy: () => { if (unhealthy) throw E; }, command: async command => { commands.push(command); } });
  assert.equal(rejected(await observe(runner.run(async () => { unhealthy = true; return 1; }))), E);
  assert.deepEqual(commands.map(command => command.kind), ['begin', 'preflight', 'set-tenant', 'rollback']);
});
test('M18 observe is pure even when called from health; runner is single-use', async () => {
  let healthCalls = 0;
  const commands: TransactionCommand[] = [];
  const runner: ManagedTransactionRunner<QuerySentinel> = createManagedTransaction({ db, metadata,
    assertHealthy: () => {
      healthCalls++; assert.ok(healthCalls < 30, 'observe must not recurse into health');
      const snapshot = runner.observe(); assert.equal(snapshot.tainted, false);
    }, command: async command => { commands.push(command); } });
  assert.equal(await runner.run(async () => 4), 4); assert.ok(healthCalls > 0);
  const before = healthCalls; runner.observe(); runner.observe(); assert.equal(healthCalls, before);
  const count = commands.length;
  ownCode(rejected(await observe(runner.run(async () => assert.fail('second run')))), 'TENANT_SCOPE_CLOSED');
  assert.equal(commands.length, count);
});
test('M19 root failure drains child before terminal SQL, preserving root P', async () => {
  const P = new Error('root'), entered = Promise.withResolvers<void>(), parentDone = Promise.withResolvers<void>();
  const resume = Promise.withResolvers<void>(); let childSettled = false, childWorkSettled = false, rootSettled = false;
  let child: Promise<Outcome<number>> = Promise.resolve({ ok: true, value: 0 });
  const commands: TransactionCommand[] = [];
  const runner = createManagedTransaction({ db, metadata, assertHealthy: () => undefined,
    command: async command => { if (command.kind === 'rollback') assert.equal(childWorkSettled, true); commands.push(command); } });
  const root = observe(runner.run(async tx => {
    child = observe(tx.transaction(async () => {
      try { entered.resolve(); await resume.promise; return 2; } finally { childWorkSettled = true; }
    }))
      .then(outcome => { childSettled = true; entered.resolve(); return outcome; });
    await entered.promise; parentDone.resolve(); throw P;
  })).then(outcome => { rootSettled = true; parentDone.resolve(); return outcome; });
  try {
    await parentDone.promise; assert.equal(childSettled, false); assert.equal(rootSettled, false);
    assert.equal(commands.some(command => command.kind === 'rollback'), false);
    resume.resolve(); assert.equal(rejected(await root), P); await child; assert.equal(childSettled, true);
    assert.equal(commands.at(-1)?.kind, 'rollback'); assert.equal(commands.some(command => command.kind === 'commit'), false);
  } finally { resume.resolve(); await root; await child; }
});
test('M20 manager plus real lease collector produces one P/R/E/L/C aggregate after release', async () => {
  const P = new Error('P'), R = new Error('R'), E = new Error('E'), L = new Error('L'), C = new Error('C');
  const client = { label: 'lease-sentinel' }, events: unknown[] = [], cleanup: unknown[] = [];
  let runner: ManagedTransactionRunner<QuerySentinel> | undefined, releases = 0;
  const control: LeaseControl<typeof client, ManagedTransaction<QuerySentinel>> = {
    acquire: async () => client,
    transaction: async (_client, work, assertHealthy) => {
      runner = createManagedTransaction({ db, metadata, assertHealthy,
        command: async command => { if (command.kind === 'rollback') throw R; } });
      return runner.run(work);
    },
    transactionErrors: () => runner?.observe() ?? { tainted: false, callbackReasons: [], sqlReasons: [] },
    observedErrors: () => ({ seen: events.length > 0, reasons: [...events], cleanupReasons: [...cleanup] }),
    release: (_client, discard) => { releases++; assert.equal(discard, true); cleanup.push(C); throw L; },
  };
  const reason = rejected(await observe(withTenantLease(control, async () => undefined, async () => { events.push(E); throw P; })));
  assert.equal(releases, 1); assert.ok(reason instanceof AggregateError);
  assert.equal(reason.message, 'Tenant transaction lifecycle failed.'); identities(reason.errors, [P, R, E, L, C]);
});
test('M21 root Q precedes promoted opaque child P and rollback-to R after actual generic manager drain', async () => {
  const Q = new Error('root-Q'), P = new AggregateError([new Error('opaque')], 'child-P'), R = new Error('rollback-to');
  const client = { label: 'lease-sentinel' }, commands: TransactionCommand[] = [];
  let runner: ManagedTransactionRunner<QuerySentinel> | undefined, releases = 0;
  const control: LeaseControl<typeof client, ManagedTransaction<QuerySentinel>> = {
    acquire: async () => client,
    transaction: async (_client, work, assertHealthy) => {
      runner = createManagedTransaction({ db, metadata, assertHealthy,
        command: async command => { commands.push(command); if (command.kind === 'rollback-to') throw R; } });
      return runner.run(work);
    },
    transactionErrors: () => runner?.observe() ?? { tainted: false, callbackReasons: [], sqlReasons: [] },
    release: (_client, discard) => { releases++; assert.equal(discard, true); },
  };
  const reason = rejected(await observe(withTenantLease(control, async () => undefined, async root => {
    assert.equal(rejected(await observe(root.transaction(async () => { throw P; }))), P); throw Q;
  })));
  assert.ok(reason instanceof AggregateError); identities(reason.errors, [Q, P, R]);
  assert.equal(P.errors.length, 1); assert.equal(releases, 1);
  assert.deepEqual(commands.map(command => command.kind), ['begin', 'preflight', 'set-tenant', 'savepoint', 'rollback-to', 'rollback']);
});

// --- withContext (profile switch) — pure engine mechanics via a fake enterContext hook ---
interface FakeMetadata { readonly profile: string; }
function withContextFixture(
  enterContext: (request: unknown, parent: { readonly metadata: FakeMetadata; readonly scope: unknown }) =>
    Promise<{ readonly metadata: FakeMetadata; readonly scope: unknown; readonly apply: () => Promise<void>; readonly restore: () => Promise<void> }>,
) {
  const commands: TransactionCommand[] = [];
  const root: FakeMetadata = Object.freeze({ profile: 'root' });
  const runner = createManagedTransaction<QuerySentinel, FakeMetadata>({
    db, metadata: root, assertHealthy: () => undefined, rootScope: 'root-scope',
    command: async command => { commands.push(command); }, enterContext,
  });
  return { runner, commands, kinds: () => commands.map(command => command.kind) };
}

test('CTX01 withContext applies the child profile after SAVEPOINT, passes it to work, restores parent GUCs only on success before RELEASE', async () => {
  let applyCalls = 0, restoreCalls = 0;
  const child: FakeMetadata = Object.freeze({ profile: 'child' });
  const { runner, kinds } = withContextFixture(async (request, parent) => {
    assert.equal(parent.metadata.profile, 'root'); assert.equal(parent.scope, 'root-scope'); assert.deepEqual(request, { profile: 'child' });
    return { metadata: child, scope: 'child-scope', apply: async () => { applyCalls++; }, restore: async () => { restoreCalls++; } };
  });
  const result = await runner.run(async root => {
    assert.equal(applyCalls, 0);
    return root.withContext!({ profile: 'child' }, async (tx, metadata) => {
      assert.equal(metadata.profile, 'child'); assert.equal(applyCalls, 1); assert.equal(restoreCalls, 0);
      assert.equal(tx.db, db);
      return 'child-result';
    });
  });
  assert.equal(result, 'child-result');
  assert.equal(applyCalls, 1); assert.equal(restoreCalls, 1);
  assert.deepEqual(kinds(), ['begin', 'preflight', 'set-tenant', 'savepoint', 'release-savepoint', 'commit']);
});

test('CTX02 withContext failure (work throws) never calls restore(): ROLLBACK TO already undoes the child GUCs', async () => {
  let applyCalls = 0, restoreCalls = 0;
  const child: FakeMetadata = Object.freeze({ profile: 'child' });
  const { runner, kinds } = withContextFixture(async () =>
    ({ metadata: child, scope: undefined, apply: async () => { applyCalls++; }, restore: async () => { restoreCalls++; } }));
  const P = new Error('child-work-failed');
  const outcome = await observe(runner.run(async root => root.withContext!({ profile: 'child' }, async () => { throw P; })));
  assert.equal(rejected(outcome), P);
  assert.equal(applyCalls, 1); assert.equal(restoreCalls, 0);
  assert.deepEqual(kinds(), ['begin', 'preflight', 'set-tenant', 'savepoint', 'rollback-to', 'release-savepoint', 'rollback']);
});

test('CTX03 a denied/escalated child (enterContext rejects) never opens a SAVEPOINT and is recoverable, non-tainting', async () => {
  const denied = new TenancyError('CONTEXT_ESCALATION_DENIED');
  const { runner, kinds } = withContextFixture(async () => { throw denied; });
  const result = await runner.run(async root => {
    const outcome = await observe(root.withContext!({ profile: 'child' }, async () => assert.fail('must not run')));
    assert.equal(rejected(outcome), denied);
    return 'parent-recovered';
  });
  assert.equal(result, 'parent-recovered');
  assert.deepEqual(kinds(), ['begin', 'preflight', 'set-tenant', 'commit']); // no savepoint/rollback-to/release at all
  assert.deepEqual(runner.observe(), { tainted: false, callbackReasons: [], sqlReasons: [] });
});

test('CTX04 apply() failure after a successful SAVEPOINT still rolls back (via rollback-to), taints via sqlReasons', async () => {
  const applyFailure = new Error('set_config failed');
  const child: FakeMetadata = Object.freeze({ profile: 'child' });
  const { runner, kinds } = withContextFixture(async () =>
    ({ metadata: child, scope: undefined, apply: async () => { throw applyFailure; }, restore: async () => assert.fail('must not run') }));
  const outcome = await observe(runner.run(async root => root.withContext!({ profile: 'child' }, async () => assert.fail('must not run'))));
  assert.equal(rejected(outcome), applyFailure);
  identities(runner.observe().sqlReasons, [applyFailure]);
  assert.deepEqual(kinds(), ['begin', 'preflight', 'set-tenant', 'savepoint', 'rollback-to', 'release-savepoint', 'rollback']);
});

test('CTX05 a same-profile transaction() grandchild under an active withContext child inherits the CHILD\'s metadata, not the root\'s', async () => {
  const child: FakeMetadata = Object.freeze({ profile: 'child' });
  const { runner } = withContextFixture(async () =>
    ({ metadata: child, scope: undefined, apply: async () => undefined, restore: async () => undefined }));
  const result = await runner.run(async root => root.withContext!({ profile: 'child' }, async (tx, metadata) => {
    assert.equal(metadata.profile, 'child');
    return tx.transaction(async (_grandchild, inherited) => { assert.equal(inherited.profile, 'child'); return 'grandchild'; });
  }));
  assert.equal(result, 'grandchild');
});

test('CTX06 withContext is absent from the tx object when the control never wires enterContext', async () => {
  const r = fixture();
  await r.runner.run(async root => { assert.equal(Reflect.has(root, 'withContext'), false); });
});

function tick(): Promise<void> { return new Promise(resolve => setImmediate(resolve)); }

test('CTX07 load: N concurrent spawns (mix transaction()/withContext()) queue strictly FIFO under real interleaving, zero BUSY, sequence monotone', async () => {
  const N = 500;
  const child: FakeMetadata = Object.freeze({ profile: 'child' });
  let applyCalls = 0, restoreCalls = 0;
  const { runner, commands } = withContextFixture(async () =>
    ({ metadata: child, scope: undefined, apply: async () => { applyCalls++; await tick(); }, restore: async () => { restoreCalls++; } }));
  const startOrder: number[] = [];
  const settleOrder: number[] = [];
  const result = await runner.run(async root => {
    const operations: Promise<number>[] = [];
    for (let i = 0; i < N; i++) {
      // Fire all N "concurrently" (no await between spawns): every one past the
      // first must queue, never BUSY-reject, and each still only actually
      // starts once the previous one has fully settled (SAVEPOINT..RELEASE).
      const work = async (): Promise<number> => {
        startOrder.push(i);
        await tick(); await tick(); // real async interleaving opportunity while "active"
        settleOrder.push(i);
        return i;
      };
      operations.push(i % 2 === 0 ? root.transaction(work) : root.withContext!({ profile: 'child' }, work));
    }
    return Promise.all(operations);
  });
  const expected = Array.from({ length: N }, (_, i) => i);
  assert.deepEqual(result, expected);
  assert.deepEqual(startOrder, expected); // strict FIFO: item i starts only after i-1 fully settled
  assert.deepEqual(settleOrder, expected);
  const savepoints = commands.filter(command => command.kind === 'savepoint');
  assert.equal(savepoints.length, N);
  assert.deepEqual(savepoints.map(command => 'sequence' in command ? command.sequence : -1), expected.map(i => i + 1));
  assert.equal(applyCalls, N / 2); // only the withContext half switches context
  assert.equal(restoreCalls, N / 2);
  assert.equal(commands.filter(command => command.kind === 'release-savepoint').length, N);
  assert.equal(commands.some(command => command.kind === 'rollback-to'), false);
  assert.deepEqual(runner.observe(), { tainted: false, callbackReasons: [], sqlReasons: [] });
});

test('CTX08 load: failures interleaved among N queued spawns never corrupt sequencing or block the rest of the queue', async () => {
  const N = 300;
  const child: FakeMetadata = Object.freeze({ profile: 'child' });
  const { runner, commands } = withContextFixture(async () => ({ metadata: child, scope: undefined, apply: async () => undefined, restore: async () => undefined }));
  const startOrder: number[] = [];
  const outcomes = await runner.run(async root => {
    const operations: Promise<Outcome<number>>[] = [];
    for (let i = 0; i < N; i++) {
      const fails = i % 7 === 0; // ~43 failures interleaved among 300
      const work = async (): Promise<number> => { startOrder.push(i); await tick(); if (fails) throw new Error(`boom-${i}`); return i; };
      operations.push(observe(i % 2 === 0 ? root.transaction(work) : root.withContext!({ profile: 'child' }, work)));
    }
    return Promise.all(operations);
  });
  assert.deepEqual(startOrder, Array.from({ length: N }, (_, i) => i)); // a failing item never skips the line or blocks the next
  for (const [i, outcome] of outcomes.entries()) {
    if (i % 7 === 0) assert.equal(rejected(outcome) instanceof Error && (rejected(outcome) as Error).message, `boom-${i}`);
    else assert.equal(outcome.ok && outcome.value === i, true);
  }
  const savepoints = commands.filter(command => command.kind === 'savepoint');
  assert.equal(savepoints.length, N);
  assert.deepEqual(savepoints.map(command => 'sequence' in command ? command.sequence : -1), Array.from({ length: N }, (_, i) => i + 1));
  const failures = Array.from({ length: N }, (_, i) => i).filter(i => i % 7 === 0).length;
  assert.equal(commands.filter(command => command.kind === 'rollback-to').length, failures);
  assert.equal(commands.filter(command => command.kind === 'release-savepoint').length, N);
  // Individual child failures are recoverable (caught via observe()); the
  // runner itself must still be healthy and able to commit.
  assert.deepEqual(runner.observe(), { tainted: false, callbackReasons: [], sqlReasons: [] });
});

/** Resolves 'HANG' if `operation` does not settle soon: a deadlock is a test failure, never a stuck run. */
async function settleOrHang<T>(operation: Promise<T>, ms = 500): Promise<Outcome<T> | 'HANG'> {
  let timer: NodeJS.Timeout | undefined;
  const hang = new Promise<'HANG'>(resolve => { timer = setTimeout(() => resolve('HANG'), ms); });
  try { return await Promise.race([observe(operation), hang]); } finally { clearTimeout(timer); }
}

test('CTX11 a child calling its own parent (transaction/withContext) is BUSY at once, never queued behind itself (no deadlock)', async () => {
  for (const method of ['transaction', 'withContext'] as const) {
    const r = queueFixture();
    let inner: unknown;
    const outcome = await settleOrHang(r.runner.run(async root => {
      const call = (tx: ManagedTransaction<QuerySentinel, typeof metadata>, work: () => Promise<number>) =>
        method === 'transaction' ? tx.transaction(work) : tx.withContext!({}, work);
      return call(root, async () => {
        inner = rejected(await observe(call(root, async () => 2)));
        return 1;
      });
    }));
    assert.notEqual(outcome, 'HANG', `${method}: child->parent spawn deadlocked`);
    ownCode(inner, 'TENANT_TRANSACTION_BUSY');
    assert.equal(r.kinds().includes('commit'), false);
    assert.equal(r.commands.filter(command => command.kind === 'savepoint').length, 1);
  }
});

test('CTX12 currentContext resolves the deepest running frame, so an ALS join from a nested child targets it (no deadlock)', async () => {
  const r = queueFixture();
  const seen: string[] = [];
  const outcome = await settleOrHang(r.runner.run(async root => {
    assert.equal(currentContext(root), root); // root work: the root itself
    return root.transaction(async child => {
      assert.equal(currentContext(root), child); // inside the child: the child, not the root
      // Exactly what createContextDatabase does for a nested db.transaction():
      const joined = await currentContext(root).withContext!({}, async grandchild => {
        assert.equal(currentContext(root), grandchild); seen.push('grandchild'); return 3;
      });
      // A concurrent sibling from the child's own work still queues (not BUSY).
      const [a, b] = await Promise.all([child.transaction(async () => 'a'), child.withContext!({}, async () => 'b')]);
      seen.push(a, b);
      return joined;
    });
  }));
  assert.notEqual(outcome, 'HANG');
  assert.deepEqual(outcome, { ok: true, value: 3 });
  assert.deepEqual(seen, ['grandchild', 'a', 'b']);
  assert.deepEqual(r.runner.observe(), { tainted: false, callbackReasons: [], sqlReasons: [] });
  assert.equal(currentContext(Object.freeze({})) !== undefined, true); // unknown handle: returned as-is
});

test('CTX13 legacy engine (no enterContext): concurrent sibling is BUSY, child->parent is BUSY, nothing queues', async () => {
  const r = fixture();
  let inner: unknown;
  const outcome = await settleOrHang(r.runner.run(async root => root.transaction(async () => {
    inner = rejected(await observe(root.transaction(async () => 2)));
    return 1;
  })));
  assert.notEqual(outcome, 'HANG');
  ownCode(inner, 'TENANT_TRANSACTION_BUSY');
  assert.equal(r.kinds().includes('commit'), false);
});
