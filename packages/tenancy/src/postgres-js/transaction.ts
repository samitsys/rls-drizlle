import type { AnyRelations } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { TenancyError } from '../errors.js';
import type { PostgresJsTransaction, PostgresJsTransactionOptions } from './contracts.js';
import { addReason, lifecycleReason } from './errors.js';
import type { Ownership } from './ownership.js';

export type NativeTransaction<R extends AnyRelations> = Parameters<Parameters<PostgresJsDatabase<R>['transaction']>[0]>[0];
type Failure = Readonly<{ reason: unknown }>;
interface Frame {
  state: 'starting' | 'active' | 'draining' | 'closed';
  readonly parent: Frame | undefined;
  child: Frame | undefined;
  settled: Promise<void> | undefined;
  callback: Promise<unknown> | undefined;
  abort: Failure | undefined;
  primary: Failure | undefined;
  completed: boolean;
}

function observe<T>(promise: Promise<T>): Promise<T> {
  void promise.then(() => undefined, () => undefined);
  return promise;
}

/** Public native transaction lifecycle only: never issues BEGIN/COMMIT/ROLLBACK. */
export async function executeTransaction<R extends AnyRelations, M extends object, T>(
  db: PostgresJsDatabase<R>, owner: Ownership, token: object,
  metadata: M, setup: (tx: NativeTransaction<R>) => Promise<void>,
  work: (tx: PostgresJsTransaction<R, M>, metadata: M) => Promise<T>,
  options: PostgresJsTransactionOptions | undefined,
): Promise<T> {
  const reasons: unknown[] = [];
  let sequence = 0;
  const root = frame(undefined);

  function frame(parent: Frame | undefined): Frame {
    return { state: 'starting', parent, child: undefined, settled: undefined, callback: undefined, abort: undefined, primary: undefined, completed: false };
  }
  function taint(reason: unknown): void { addReason(reasons, reason); owner.quarantine(token); }
  function healthy(): void {
    if (reasons.length > 0) throw reasons[0];
    owner.assertActive(token);
  }
  function guard(current: Frame): void {
    if (current.state !== 'active') throw new TenancyError('TENANT_SCOPE_CLOSED');
    owner.assertActive(token);
    if (current.child !== undefined) {
      const reason = new TenancyError('TENANT_TRANSACTION_BUSY');
      taint(reason);
      throw reason;
    }
    if (current.abort !== undefined) throw current.abort.reason;
    for (let parent = current.parent; parent !== undefined; parent = parent.parent) {
      if (parent.state !== 'active') throw new TenancyError('TENANT_SCOPE_CLOSED');
    }
    healthy();
  }
  async function drain(current: Frame): Promise<void> {
    current.state = 'draining';
    if (current.child !== undefined) {
      taint(new TenancyError('TENANT_TRANSACTION_INCOMPLETE'));
      await current.child.settled;
    }
    current.state = 'closed';
  }
  function view(native: NativeTransaction<R>, current: Frame): PostgresJsTransaction<R, M> {
    return Object.freeze({
      get db() { guard(current); return native; },
      transaction<U>(callback: (tx: PostgresJsTransaction<R, M>, metadata: M) => Promise<U>, ...extra: readonly unknown[]): Promise<U> {
        try {
          guard(current);
          if (typeof callback !== 'function' || extra.length !== 0) throw new TenancyError('TENANT_CONFIG_INVALID');
          if (!Number.isSafeInteger(sequence) || sequence >= Number.MAX_SAFE_INTEGER) {
            const reason = new TenancyError('TENANT_TRANSACTION_LIMIT'); taint(reason); throw reason;
          }
          sequence++;
          const child = frame(current);
          current.child = child; // Before the native transaction's first await.
          const running = executeChild(native, child, callback);
          child.settled = running.then(() => undefined, () => undefined);
          return running;
        } catch (reason) { return observe(Promise.reject<U>(reason)); }
      },
      rollback(...extra: readonly unknown[]): never {
        guard(current);
        if (extra.length !== 0) throw new TenancyError('TENANT_CONFIG_INVALID');
        current.abort = { reason: new TenancyError('TENANT_TRANSACTION_ROLLBACK') };
        throw current.abort.reason;
      },
    });
  }
  async function callback<U>(native: NativeTransaction<R>, current: Frame,
    run: (tx: PostgresJsTransaction<R, M>, metadata: M) => Promise<U>, rootSetup: boolean): Promise<U> {
    try {
      healthy();
      if (rootSetup) {
        if (options !== undefined) await native.setTransaction(options);
        await setup(native);
      }
      healthy();
      current.state = 'active';
      const value = await run(view(native, current), metadata);
      if (current.abort !== undefined) throw current.abort.reason;
      await drain(current);
      healthy();
      current.completed = true;
      return value;
    } catch (reason) {
      current.primary = { reason: current.parent === undefined && reasons.length > 0
        && reason instanceof TenancyError && reason.code === 'TENANT_SCOPE_CLOSED' ? reasons[0] : reason };
      if (current.parent === undefined) taint(reason);
      throw reason;
    } finally {
      if (current.state !== 'closed') await drain(current);
    }
  }
  async function executeChild<U>(native: NativeTransaction<R>, child: Frame,
    run: (tx: PostgresJsTransaction<R, M>, metadata: M) => Promise<U>): Promise<U> {
    try {
      const value = await native.transaction(tx => {
        const pending = Promise.resolve().then(() => callback(tx, child, run, false));
        child.callback = observe(pending);
        return pending;
      });
      if (child.primary !== undefined) { taint(child.primary.reason); throw child.primary.reason; }
      if (child.callback === undefined || !child.completed) {
        const reason = new TenancyError('TENANT_TRANSACTION_INCOMPLETE'); taint(reason); throw reason;
      }
      return value;
    } catch (reason) {
      // Recovery is only accepted when native settlement preserves the callback reason.
      if (child.primary === undefined || !Object.is(child.primary.reason, reason)) {
        if (child.primary !== undefined) taint(child.primary.reason);
        taint(reason);
      }
      throw child.primary === undefined ? reason : child.primary.reason;
    } finally {
      if (child.callback !== undefined) await child.callback.then(() => undefined, () => undefined);
      if (child.state !== 'closed') await drain(child);
      if (child.parent?.child === child) child.parent.child = undefined;
    }
  }

  let result: Readonly<{ value: T }> | undefined;
  try {
    try {
      const value = await db.transaction(native => {
        const pending = Promise.resolve().then(() => callback(native, root, work, true));
        root.callback = observe(pending); // Synchronous registration, before driver observes settlement.
        return pending;
      });
      result = { value };
    } catch (reason) { taint(reason); }
    // Sql.begin can reject on lease.closed while arbitrary callback JS is still pending.
    if (root.callback !== undefined) await root.callback.then(() => undefined, reason => { taint(reason); });
    if (root.state !== 'closed') await drain(root);
    if (root.primary !== undefined) {
      const primary = root.primary.reason;
      const rest = reasons.filter(reason => !Object.is(reason, primary));
      reasons.splice(0, reasons.length, primary, ...rest);
    }
    if (reasons.length === 0 && result !== undefined && root.callback !== undefined && root.completed) {
      owner.success(token);
      return result.value;
    }
    if (reasons.length === 0) taint(new TenancyError('TENANT_TRANSACTION_INCOMPLETE'));
    for (const reason of await owner.cleanup(token)) addReason(reasons, reason);
    throw lifecycleReason(reasons);
  } finally {
    // Closed frames retain no native transaction or callback in the claim/tombstone.
    root.callback = undefined;
    root.primary = undefined;
  }
}
