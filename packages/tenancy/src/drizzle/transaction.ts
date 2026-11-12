import { AsyncLocalStorage } from 'node:async_hooks';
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
  /** Present only when the control wires `enterContext` (ContextDatabase only). */
  withContext?<TResult>(
    request: unknown, work: (tx: ManagedTransaction<TDb, TMetadata>, metadata: TMetadata) => Promise<TResult>,
  ): Promise<TResult>;
  /** Present only when the control wires `rawQuery` (ContextDatabase only). See `runRawQuery`. */
  query?<TRow>(text: string, params?: readonly unknown[]): Promise<{ readonly rows: readonly TRow[]; readonly rowCount: number | null }>;
  rollback(): never;
}

/**
 * Opaque child-context switch: `enterContext` re-authorizes/escalation-checks
 * a different profile on the SAME connection/savepoint and returns the new
 * metadata plus apply/restore GUC callbacks. `scope` is fully opaque here —
 * transaction.ts only threads it through frames, never inspects it; the
 * control (executor.ts) is the sole producer/consumer of its real shape.
 */
export interface ManagedTransactionControl<TDb, TMetadata extends object = Readonly<TenantMetadata>> {
  readonly db: TDb;
  readonly metadata: TMetadata;
  readonly command: (command: TransactionCommand) => Promise<void>;
  readonly assertHealthy: () => void;
  readonly rootScope?: unknown;
  readonly enterContext?: (request: unknown, parent: { readonly metadata: TMetadata; readonly scope: unknown }) => Promise<{
    readonly metadata: TMetadata;
    readonly scope: unknown;
    readonly apply: () => Promise<void>;
    readonly restore: () => Promise<void>;
  }>;
  /** Runs `text`/`params` on the SAME physical connection/transaction as `db`, no savepoint. See `runRawQuery`. */
  readonly rawQuery?: <TRow>(text: string, params: readonly unknown[]) => Promise<{ readonly rows: readonly TRow[]; readonly rowCount: number | null }>;
}

/**
 * Transaction/session control commands `query()` must never reach: each one
 * mutates state the manager (`issue`/`phase`/savepoint sequence) already owns
 * by itself, invisibly to this engine. Matched against the FIRST keyword only
 * (see `scanStatementBoundary`) — `START`/`PREPARE` cover `START TRANSACTION`/
 * `PREPARE TRANSACTION`; `END`/`ABORT` are the Postgres synonyms for
 * `COMMIT`/`ROLLBACK`.
 */
const BLOCKED_QUERY_COMMANDS = new Set([
  'BEGIN', 'START', 'COMMIT', 'END', 'ROLLBACK', 'ABORT',
  'SAVEPOINT', 'RELEASE', 'SET', 'RESET', 'DISCARD', 'PREPARE',
]);

/**
 * Statement-boundary scanner, NOT a SQL parser: walks `text` skipping
 * single-quoted strings (`''` escape), double-quoted identifiers (`""`
 * escape), dollar-quoted strings (`$tag$...$tag$`), and `--`/`/* *\/`
 * comments, to find (a) the first bare keyword and (b) whether more than one
 * statement is present. This is necessary, not sufficient, defense: it
 * catches the direct surface of `query()`, not SQL run indirectly by a
 * function it calls (see `runRawQuery` and docs/security.md "query() trust
 * boundary" for what it does NOT cover).
 */
function scanStatementBoundary(text: string): { readonly command: string; readonly multipleStatements: boolean } {
  let i = 0;
  const n = text.length;
  let command = '';
  let semicolons = 0;
  let contentAfterSemicolon = false;
  while (i < n) {
    const ch = text[i]!;
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') { i++; continue; }
    if (ch === '-' && text[i + 1] === '-') {
      i += 2;
      while (i < n && text[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && text[i + 1] === '*') {
      i += 2;
      while (i < n && !(text[i] === '*' && text[i + 1] === '/')) i++;
      i += 2;
      continue;
    }
    if (ch === ';') { semicolons++; contentAfterSemicolon = false; i++; continue; }
    if (semicolons > 0) contentAfterSemicolon = true;
    if (ch === "'") {
      i++;
      while (i < n) {
        if (text[i] === "'" && text[i + 1] === "'") { i += 2; continue; }
        if (text[i] === "'") { i++; break; }
        i++;
      }
      continue;
    }
    if (ch === '"') {
      i++;
      while (i < n) {
        if (text[i] === '"' && text[i + 1] === '"') { i += 2; continue; }
        if (text[i] === '"') { i++; break; }
        i++;
      }
      continue;
    }
    if (ch === '$') {
      const match = /^\$[A-Za-z0-9_]*\$/.exec(text.slice(i));
      if (match) {
        const tag = match[0];
        const end = text.indexOf(tag, i + tag.length);
        i = end === -1 ? n : end + tag.length;
        continue;
      }
    }
    if (command === '' && /[A-Za-z]/.test(ch)) {
      let j = i;
      while (j < n && /[A-Za-z]/.test(text[j]!)) j++;
      command = text.slice(i, j).toUpperCase();
      i = j;
      continue;
    }
    i++;
  }
  return { command, multipleStatements: semicolons > 1 || (semicolons === 1 && contentAfterSemicolon) };
}

/** Local, pre-send check only — `text` is already known to be a string. See `scanStatementBoundary` for coverage/limits. */
function guardQueryText(text: string): void {
  const { command, multipleStatements } = scanStatementBoundary(text);
  if (multipleStatements || BLOCKED_QUERY_COMMANDS.has(command)) throw new TenancyError('CONTEXT_QUERY_COMMAND_REJECTED');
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

interface Frame<TMetadata extends object> {
  state: 'starting' | 'active' | 'draining' | 'closed';
  readonly parent: Frame<TMetadata> | undefined;
  child: Frame<TMetadata> | undefined;
  settled: Promise<void> | undefined;
  abort: Failure | undefined;
  metadata: TMetadata;
  scope: unknown;
  /** FIFO of deferred spawn attempts waiting for `child` to settle. Never concurrent SQL: each starts only once the previous child is fully drained. */
  readonly queue: (() => void)[];
}

interface ContextSwitch { readonly request: unknown; }

/** Maps each handed-out handle to a resolver of the frame whose work is running
 * in the CALLER's async context (same runner). Used by the ALS auto-join so a
 * nested `db.transaction()` always targets the deepest frame, never an ancestor
 * whose direct child is the very caller (that would self-deadlock). */
const currentResolvers = new WeakMap<object, () => object | undefined>();

/** The handle of the frame currently executing in this async context, for the
 * runner that produced `handle`; `handle` itself when called outside any frame. */
export function currentContext<T extends object>(handle: T): T {
  return (currentResolvers.get(handle)?.() as T | undefined) ?? handle;
}

/** Private, single-use lifecycle. No ORM/driver knowledge or intermediate aggregates. */
export function createManagedTransaction<TDb, TMetadata extends object = Readonly<TenantMetadata>>(
  control: ManagedTransactionControl<TDb, TMetadata>,
): ManagedTransactionRunner<TDb, TMetadata> {
  const callbackReasons: unknown[] = [];
  const sqlReasons: unknown[] = [];
  const stack: Frame<TMetadata>[] = [];
  let phase: Phase = 'created';
  let sequence = 0;
  // Which frame's work is running in the current async context (per runner).
  const executing = new AsyncLocalStorage<Frame<TMetadata>>();
  const handles = new WeakMap<Frame<TMetadata>, ManagedTransaction<TDb, TMetadata>>();
  const resolveCurrent = (): object | undefined => {
    const frame = executing.getStore();
    return frame === undefined ? undefined : context(frame);
  };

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

  /** Shared minimal checks: does NOT decide who currently owns the connection. */
  function guardTerminal(frame: Frame<TMetadata>): void {
    if (frame.state !== 'active') throw new TenancyError('TENANT_SCOPE_CLOSED');
    if (frame.abort !== undefined) throw frame.abort.reason;
    for (let ancestor = frame.parent; ancestor !== undefined; ancestor = ancestor.parent) {
      if (ancestor.state !== 'active') {
        healthy(); // Prefer the already conserved INCOMPLETE/taint cause.
        throw new TenancyError('TENANT_SCOPE_CLOSED');
      }
    }
    healthy();
  }
  /** True exactly when nothing BEYOND frame's own direct child (incl. its cleanup window) holds the connection. */
  function ownsConnection(frame: Frame<TMetadata>): boolean {
    return stack.at(-1) === frame || stack.at(-1) === frame.child;
  }
  /** `.db` / `.rollback()`: BUSY whenever anything else (even frame's own child) currently holds the connection. */
  function guard(frame: Frame<TMetadata>): void {
    guardTerminal(frame);
    if (frame.child !== undefined || stack.at(-1) !== frame) {
      const reason = new TenancyError('TENANT_TRANSACTION_BUSY');
      callbackReasons.push(reason);
      throw reason;
    }
  }
  /** `.transaction()` / `.withContext()`: BUSY only for a genuinely stale frame (some OTHER descendant holds the connection); a direct child in flight queues instead (checked by the caller). */
  function guardSpawn(frame: Frame<TMetadata>): void {
    guardTerminal(frame);
    if (!ownsConnection(frame)) {
      const reason = new TenancyError('TENANT_TRANSACTION_BUSY');
      callbackReasons.push(reason);
      throw reason;
    }
  }

  /**
   * Spawn while `frame` already has a direct child in flight:
   * - legacy (no `enterContext`): BUSY, exactly as before Story048;
   * - the caller runs inside that child's own subtree: BUSY, because queueing
   *   behind the child it is part of could never start (self-deadlock);
   * - otherwise (a concurrent sibling started from `frame`'s own work): queue.
   */
  function mustRejectQueued(frame: Frame<TMetadata>): boolean {
    if (control.enterContext === undefined) return true;
    for (let caller = executing.getStore(); caller !== undefined; caller = caller.parent) {
      if (caller === frame) return false;
      if (caller.parent === frame) return true; // caller is frame.child or below it
    }
    return false;
  }
  function busy(): never {
    const reason = new TenancyError('TENANT_TRANSACTION_BUSY');
    callbackReasons.push(reason);
    throw reason;
  }

  async function issue(command: TransactionCommand): Promise<void> {
    try { await control.command(command); }
    catch (reason) { sqlReasons.push(reason); throw reason; }
  }

  function frameFor(parent: Frame<TMetadata> | undefined): Frame<TMetadata> {
    return {
      state: 'starting', parent, child: undefined, settled: undefined, abort: undefined,
      metadata: parent !== undefined ? parent.metadata : control.metadata,
      scope: parent !== undefined ? parent.scope : control.rootScope,
      queue: [],
    };
  }

  function drainQueue(frame: Frame<TMetadata>): void {
    const next = frame.queue.shift();
    if (next !== undefined) next();
  }

  async function drain(frame: Frame<TMetadata>): Promise<void> {
    frame.state = 'draining';
    const child = frame.child;
    if (child !== undefined) {
      callbackReasons.push(new TenancyError('TENANT_TRANSACTION_INCOMPLETE'));
      // This observer resolves only after the child's own transitive drain and
      // SQL. `frame.state` is already 'draining' by the time its finally runs
      // drainQueue(frame): every spawn queued behind this child is rejected
      // TENANT_SCOPE_CLOSED (never started) and the cascade empties the queue
      // before this await settles. A frame can never have a non-empty queue
      // without an active child (enqueue only happens while one is active).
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

  function spawnChild<TResult>(
    frame: Frame<TMetadata>,
    work: (tx: ManagedTransaction<TDb, TMetadata>, tenant: TMetadata) => Promise<TResult>,
    contextSwitch: ContextSwitch | undefined,
  ): Promise<TResult> {
    let childSequence: number;
    try { childSequence = nextSavepointSequence(sequence); }
    catch (reason) { callbackReasons.push(reason); throw reason; }
    sequence = childSequence;
    const child = frameFor(frame);
    // Reserve synchronously, before executeChild's first await/command.
    frame.child = child;
    stack.push(child);
    const running = executeChild(child, childSequence, work, contextSwitch);
    child.settled = running.then(() => undefined, () => undefined);
    return running;
  }

  function enqueueSpawn<TResult>(frame: Frame<TMetadata>, start: () => Promise<TResult>): Promise<TResult> {
    const { promise, resolve, reject } = Promise.withResolvers<TResult>();
    frame.queue.push(() => {
      try {
        guardTerminal(frame);
        start().then(resolve, reject);
      } catch (reason) {
        reject(reason);
        // This attempt never set frame.child; advance to the next waiter ourselves.
        drainQueue(frame);
      }
    });
    return promise;
  }

  /**
   * `query()`'s connection reservation: reuses the exact `frame.child`/`stack`
   * ownership that `spawnChild` uses for savepoint children (so `guard`/
   * `guardSpawn`/`mustRejectQueued`/FIFO queueing all apply unchanged), but
   * issues no SAVEPOINT/RELEASE and runs no user `work()` — the reserved
   * frame is a placeholder, never passed to `executing.run`. Split into a
   * synchronous reservation plus an async body (same shape as `spawnChild`/
   * `executeChild`) so `reservation.settled` is assigned BEFORE the first
   * await: a `drain()` racing against this reservation always awaits it,
   * never treats it as already closed (CQ17).
   */
  function runRawQuery<TRow>(
    frame: Frame<TMetadata>, text: string, params: readonly unknown[],
  ): Promise<{ readonly rows: readonly TRow[]; readonly rowCount: number | null }> {
    const reservation = frameFor(frame);
    frame.child = reservation;
    stack.push(reservation);
    const running = executeRawQuery<TRow>(frame, reservation, text, params);
    reservation.settled = running.then(() => undefined, () => undefined);
    return running;
  }

  async function executeRawQuery<TRow>(
    frame: Frame<TMetadata>, reservation: Frame<TMetadata>, text: string, params: readonly unknown[],
  ): Promise<{ readonly rows: readonly TRow[]; readonly rowCount: number | null }> {
    try {
      healthy();
      return await control.rawQuery!<TRow>(text, params);
    } catch (reason) {
      sqlReasons.push(reason);
      throw reason;
    } finally {
      reservation.state = 'closed';
      stack.pop();
      if (frame.child === reservation) {
        frame.child = undefined;
        drainQueue(frame);
      }
    }
  }

  function context(frame: Frame<TMetadata>): ManagedTransaction<TDb, TMetadata> {
    const existing = handles.get(frame);
    if (existing !== undefined) return existing;
    const handle: ManagedTransaction<TDb, TMetadata> = Object.freeze({
      get db(): TDb { guard(frame); return control.db; },
      transaction<TResult>(
        work: (tx: ManagedTransaction<TDb, TMetadata>, tenant: TMetadata) => Promise<TResult>,
        ...extra: readonly unknown[]
      ): Promise<TResult> {
        try {
          guardSpawn(frame);
          if (typeof work !== 'function' || extra.length !== 0) {
            throw new TenancyError('TENANT_CONFIG_INVALID');
          }
          if (frame.child !== undefined) {
            if (mustRejectQueued(frame)) busy();
            return observed(enqueueSpawn(frame, () => spawnChild(frame, work, undefined)));
          }
          return spawnChild(frame, work, undefined);
        } catch (reason) {
          return observed(Promise.reject<TResult>(reason));
        }
      },
      ...(control.enterContext === undefined ? {} : {
        withContext<TResult>(
          request: unknown,
          work: (tx: ManagedTransaction<TDb, TMetadata>, metadata: TMetadata) => Promise<TResult>,
        ): Promise<TResult> {
          try {
            guardSpawn(frame);
            if (typeof work !== 'function') throw new TenancyError('CONTEXT_CONFIG_INVALID');
            const switchRequest: ContextSwitch = { request };
            if (frame.child !== undefined) {
              if (mustRejectQueued(frame)) busy();
              return observed(enqueueSpawn(frame, () => spawnChild(frame, work, switchRequest)));
            }
            return spawnChild(frame, work, switchRequest);
          } catch (reason) {
            return observed(Promise.reject<TResult>(reason));
          }
        },
      }),
      ...(control.rawQuery === undefined ? {} : {
        query<TRow>(
          text: string, params?: readonly unknown[], ...extra: readonly unknown[]
        ): Promise<{ readonly rows: readonly TRow[]; readonly rowCount: number | null }> {
          try {
            guardSpawn(frame);
            if (typeof text !== 'string' || (params !== undefined && !Array.isArray(params)) || extra.length !== 0) {
              throw new TenancyError('CONTEXT_CONFIG_INVALID');
            }
            guardQueryText(text);
            const bound = params === undefined ? [] : params;
            if (frame.child !== undefined) {
              if (mustRejectQueued(frame)) busy();
              return observed(enqueueSpawn(frame, () => runRawQuery<TRow>(frame, text, bound)));
            }
            return runRawQuery<TRow>(frame, text, bound);
          } catch (reason) {
            return observed(Promise.reject(reason));
          }
        },
      }),
      rollback(...extra: readonly unknown[]): never {
        guard(frame);
        if (extra.length !== 0) throw new TenancyError('TENANT_CONFIG_INVALID');
        const abort = { reason: new TenancyError('TENANT_TRANSACTION_ROLLBACK') };
        frame.abort = abort;
        if (frame.parent === undefined) callbackReasons.push(abort.reason);
        throw abort.reason;
      },
    });
    handles.set(frame, handle);
    currentResolvers.set(handle, resolveCurrent);
    return handle;
  }

  async function executeChild<TResult>(
    frame: Frame<TMetadata>,
    childSequence: number,
    work: (tx: ManagedTransaction<TDb, TMetadata>, tenant: TMetadata) => Promise<TResult>,
    contextSwitch: ContextSwitch | undefined,
  ): Promise<TResult> {
    let confirmed = false;
    let primary: Failure | undefined;
    let outcome: Outcome<TResult>;
    let applied: { readonly apply: () => Promise<void>; readonly restore: () => Promise<void> } | undefined;
    try {
      try {
        healthy();
        if (contextSwitch !== undefined) {
          const enter = control.enterContext!;
          const parent = frame.parent!;
          // A denial/escalation here never touches SQL: no savepoint is opened for it.
          const entered = await enter(contextSwitch.request, { metadata: parent.metadata, scope: parent.scope });
          frame.metadata = entered.metadata;
          frame.scope = entered.scope;
          applied = { apply: entered.apply, restore: entered.restore };
        }
        await issue({ kind: 'savepoint', sequence: childSequence });
        confirmed = true;
        healthy();
        if (applied !== undefined) {
          try { await applied.apply(); }
          catch (reason) { sqlReasons.push(reason); throw reason; }
        }
        frame.state = 'active';
        try {
          const value = await executing.run(frame, () => work(context(frame), frame.metadata));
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
      if (outcome.ok && applied !== undefined) {
        // RELEASE SAVEPOINT does not undo a local set_config; only an explicit
        // restore on the success path prevents the child context from leaking
        // into the rest of the parent transaction. ROLLBACK TO already undoes
        // it on the failure path below, so restore() is success-only.
        try { await applied.restore(); }
        catch (reason) { sqlReasons.push(reason); outcome = { ok: false, reason }; }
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
      if (parent !== undefined && parent.child === frame) {
        parent.child = undefined;
        drainQueue(parent);
      }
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
          const value = await executing.run(root, () => work(context(root)));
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
