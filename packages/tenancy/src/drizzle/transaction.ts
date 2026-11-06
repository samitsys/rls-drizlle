import type { TenantMetadata } from '../contracts.js';
import { TenancyError } from '../errors.js';
import type { ObservedTransactionErrors } from './lease.js';

export type TransactionCommand =
  | { readonly kind: 'begin' | 'preflight' | 'set-tenant' | 'commit' | 'rollback' }
  | { readonly kind: 'savepoint' | 'rollback-to' | 'release-savepoint'; readonly sequence: number };

export interface ManagedTransaction<TDb, TMetadata extends object = Readonly<TenantMetadata>> {
  readonly db: TDb;
  transaction<TResult>(
    work: (tx: ManagedTransaction<TDb, TMetadata>, tenant: TMetadata) => Promise<TResult>,
  ): Promise<TResult>;
  rollback(): never;
}

export interface ManagedTransactionControl<TDb, TMetadata extends object = Readonly<TenantMetadata>> {
  readonly db: TDb;
  readonly metadata: TMetadata;
  readonly command: (command: TransactionCommand) => Promise<void>;
  readonly assertHealthy: () => void;
}

export interface ManagedTransactionRunner<TDb, TMetadata extends object = Readonly<TenantMetadata>> {
  run<TResult>(work: (tx: ManagedTransaction<TDb, TMetadata>) => Promise<TResult>): Promise<TResult>;
  observe(): ObservedTransactionErrors;
}

export function nextSavepointSequence(previous: number): number {
  if (!Number.isSafeInteger(previous) || previous < 0 || previous >= Number.MAX_SAFE_INTEGER) {
    throw new TenancyError('TENANT_TRANSACTION_LIMIT');
  }
  return previous + 1;
}

type Failure = { readonly reason: unknown };
type Outcome<T> = { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly reason: unknown };
type Phase = 'created' | 'beginning' | 'configuring' | 'working' | 'draining'
  | 'committing' | 'rolling-back' | 'settled';

interface Frame {
  state: 'starting' | 'active' | 'draining' | 'closed';
  readonly parent: Frame | undefined;
  child: Frame | undefined;
  settled: Promise<void> | undefined;
  abort: Failure | undefined;
}

/** Private, single-use lifecycle. No ORM/driver knowledge or intermediate aggregates. */
export function createManagedTransaction<TDb, TMetadata extends object = Readonly<TenantMetadata>>(
  control: ManagedTransactionControl<TDb, TMetadata>,
): ManagedTransactionRunner<TDb, TMetadata> {
  const callbackReasons: unknown[] = [];
  const sqlReasons: unknown[] = [];
  const stack: Frame[] = [];
  let phase: Phase = 'created';
  let sequence = 0;

  function observe(): ObservedTransactionErrors {
    return Object.freeze({
      tainted: callbackReasons.length > 0 || sqlReasons.length > 0,
      callbackReasons: Object.freeze([...callbackReasons]),
      sqlReasons: Object.freeze([...sqlReasons]),
    });
  }

  function healthy(): void {
    // The lease reader calls observe(), which is pure and never calls this guard.
    control.assertHealthy();
    if (callbackReasons.length > 0) throw callbackReasons[0];
    if (sqlReasons.length > 0) throw sqlReasons[0];
  }

  function guard(frame: Frame): void {
    if (frame.state !== 'active') throw new TenancyError('TENANT_SCOPE_CLOSED');
    if (stack.at(-1) !== frame || frame.child !== undefined) {
      const reason = new TenancyError('TENANT_TRANSACTION_BUSY');
      callbackReasons.push(reason);
      throw reason;
    }
    if (frame.abort !== undefined) throw frame.abort.reason;
    for (let ancestor = frame.parent; ancestor !== undefined; ancestor = ancestor.parent) {
      if (ancestor.state !== 'active') {
        healthy(); // Prefer the already conserved INCOMPLETE/taint cause.
        throw new TenancyError('TENANT_SCOPE_CLOSED');
      }
    }
    healthy();
  }

  async function issue(command: TransactionCommand): Promise<void> {
    try { await control.command(command); }
    catch (reason) { sqlReasons.push(reason); throw reason; }
  }

  function frameFor(parent: Frame | undefined): Frame {
    return { state: 'starting', parent, child: undefined, settled: undefined, abort: undefined };
  }

  async function drain(frame: Frame): Promise<void> {
    frame.state = 'draining';
    const child = frame.child;
    if (child !== undefined) {
      callbackReasons.push(new TenancyError('TENANT_TRANSACTION_INCOMPLETE'));
      // This observer resolves only after the child's own transitive drain and SQL.
      await child.settled;
    }
    frame.state = 'closed';
    stack.pop();
  }

  function observed<T>(promise: Promise<T>): Promise<T> {
    // Do not return the resolving observer in place of the actual rejected promise.
    void promise.then(() => undefined, () => undefined);
    return promise;
  }

  function context(frame: Frame): ManagedTransaction<TDb, TMetadata> {
    return Object.freeze({
      get db(): TDb { guard(frame); return control.db; },
      transaction<TResult>(
        work: (tx: ManagedTransaction<TDb, TMetadata>, tenant: TMetadata) => Promise<TResult>,
        ...extra: readonly unknown[]
      ): Promise<TResult> {
        try {
          guard(frame);
          if (typeof work !== 'function' || extra.length !== 0) {
            throw new TenancyError('TENANT_CONFIG_INVALID');
          }
          try { sequence = nextSavepointSequence(sequence); }
          catch (reason) { callbackReasons.push(reason); throw reason; }
          const child = frameFor(frame);
          // Reserve synchronously, before executeChild's first await/command.
          frame.child = child;
          stack.push(child);
          const running = executeChild(child, sequence, work);
          child.settled = running.then(() => undefined, () => undefined);
          return running;
        } catch (reason) {
          return observed(Promise.reject<TResult>(reason));
        }
      },
      rollback(...extra: readonly unknown[]): never {
        guard(frame);
        if (extra.length !== 0) throw new TenancyError('TENANT_CONFIG_INVALID');
        const abort = { reason: new TenancyError('TENANT_TRANSACTION_ROLLBACK') };
        frame.abort = abort;
        if (frame.parent === undefined) callbackReasons.push(abort.reason);
        throw abort.reason;
      },
    });
  }

  async function executeChild<TResult>(
    frame: Frame,
    childSequence: number,
    work: (tx: ManagedTransaction<TDb, TMetadata>, tenant: TMetadata) => Promise<TResult>,
  ): Promise<TResult> {
    let confirmed = false;
    let primary: Failure | undefined;
    let outcome: Outcome<TResult>;
    try {
      try {
        healthy();
        await issue({ kind: 'savepoint', sequence: childSequence });
        confirmed = true;
        healthy();
        frame.state = 'active';
        try {
          const value = await work(context(frame), control.metadata);
          if (frame.abort !== undefined) throw frame.abort.reason;
          outcome = { ok: true, value };
        } catch (reason) {
          primary = { reason };
          outcome = { ok: false, reason };
        }
      } catch (reason) {
        outcome = { ok: false, reason };
      } finally {
        await drain(frame);
      }

      if (outcome.ok) {
        try { healthy(); }
        catch (reason) { outcome = { ok: false, reason }; }
      }
      if (confirmed) {
        try {
          if (!outcome.ok) await issue({ kind: 'rollback-to', sequence: childSequence });
          // Never RELEASE after a rejected ROLLBACK TO (unknown savepoint state).
          await issue({ kind: 'release-savepoint', sequence: childSequence });
        } catch (reason) {
          if (primary !== undefined) callbackReasons.push(primary.reason);
          if (outcome.ok) outcome = { ok: false, reason };
        }
      }
      if (!outcome.ok) throw outcome.reason;
      return outcome.value;
    } finally {
      // Keep the reservation until recovery/RELEASE has settled, not just work.
      const parent = frame.parent;
      if (parent !== undefined && parent.child === frame) parent.child = undefined;
    }
  }

  return Object.freeze({
    observe,
    async run<TResult>(work: (tx: ManagedTransaction<TDb, TMetadata>) => Promise<TResult>): Promise<TResult> {
      if (phase !== 'created') throw new TenancyError('TENANT_SCOPE_CLOSED');
      phase = 'beginning';
      let beginAttempted = false;
      let commitAttempted = false;
      try {
        if (typeof work !== 'function') throw new TenancyError('TENANT_CONFIG_INVALID');
        healthy();
        beginAttempted = true;
        await issue({ kind: 'begin' });
        phase = 'configuring';
        healthy();
        await issue({ kind: 'preflight' });
        healthy();
        await issue({ kind: 'set-tenant' });
        healthy();
        const root = frameFor(undefined);
        root.state = 'active';
        stack.push(root);
        phase = 'working';
        let outcome: Outcome<TResult>;
        try {
          const value = await work(context(root));
          if (root.abort !== undefined) throw root.abort.reason;
          outcome = { ok: true, value };
        } catch (reason) {
          if (!callbackReasons.some(existing => Object.is(existing, reason))) callbackReasons.push(reason);
          outcome = { ok: false, reason };
        } finally {
          phase = 'draining';
          await drain(root);
        }
        if (!outcome.ok) throw outcome.reason;
        healthy(); // Immediately before COMMIT, after all managed work/SQL settled.
        phase = 'committing';
        commitAttempted = true;
        await issue({ kind: 'commit' });
        return outcome.value;
      } catch (reason) {
        if (beginAttempted && !commitAttempted) {
          phase = 'rolling-back';
          try { await issue({ kind: 'rollback' }); }
          catch { /* The actual secondary is already conserved by issue(). */ }
        }
        throw reason;
      } finally {
        phase = 'settled';
      }
    },
  });
}
