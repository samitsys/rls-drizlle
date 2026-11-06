export interface ObservedLeaseErrors {
  readonly seen: boolean;
  readonly reasons: readonly unknown[];
  readonly cleanupReasons: readonly unknown[];
}

export interface ObservedTransactionErrors {
  readonly tainted: boolean;
  readonly callbackReasons: readonly unknown[];
  readonly sqlReasons: readonly unknown[];
}

/** Private lifecycle seam. Not exported by a package barrel. */
export interface LeaseControl<TClient, TTx> {
  readonly acquire: () => Promise<TClient>;
  readonly transaction: <TResult>(
    client: TClient,
    work: (tx: TTx) => Promise<TResult>,
    assertHealthy: () => void,
  ) => Promise<TResult>;
  readonly release: (client: TClient, discard: boolean) => void | Promise<void>;
  readonly observedErrors?: (client: TClient) => ObservedLeaseErrors;
  readonly transactionErrors?: (client: TClient) => ObservedTransactionErrors;
}

type Outcome<T> = { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly reason: unknown };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function appendUnique(target: unknown[], reason: unknown): void {
  if (!target.some(existing => Object.is(existing, reason))) target.push(reason);
}

/** One collector after both lifetimes and cleanup; external reasons stay opaque. */
export async function withTenantLease<TClient, TTx, TResult>(
  control: LeaseControl<TClient, TTx>,
  setup: (tx: TTx) => Promise<void>,
  work: (tx: TTx) => Promise<TResult>,
): Promise<TResult> {
  const client = await control.acquire();
  const observedReasons: unknown[] = [];
  const observedCleanup: unknown[] = [];
  const callbackReasons: unknown[] = [];
  const sqlReasons: unknown[] = [];
  const observationFailures: unknown[] = [];
  let unhealthy = false;
  const invalidClient = new Error('Tenant lease error observation is invalid.');
  const invalidTransaction = new Error('Tenant transaction error observation is invalid.');
  function collect(): void {
    // Independent attempts: one broken reader must never hide the other channel.
    try {
      const read = control.transactionErrors;
      if (read !== undefined) {
        const observation: unknown = read(client);
        if (!isRecord(observation)) throw invalidTransaction;
        const { tainted, callbackReasons: callbacks, sqlReasons: commands } = observation;
        if (typeof tainted !== 'boolean' || !Array.isArray(callbacks) || !Array.isArray(commands)
          || tainted !== (callbacks.length > 0 || commands.length > 0)) {
          throw invalidTransaction;
        }
        for (const reason of callbacks) appendUnique(callbackReasons, reason);
        for (const reason of commands) appendUnique(sqlReasons, reason);
        unhealthy ||= tainted;
      }
    } catch (reason) {
      unhealthy = true;
      appendUnique(observationFailures, reason);
    }
    try {
      const read = control.observedErrors;
      if (read !== undefined) {
        const observation: unknown = read(client);
        if (!isRecord(observation)) throw invalidClient;
        const { seen, reasons, cleanupReasons } = observation;
        if (typeof seen !== 'boolean' || !Array.isArray(reasons) || !Array.isArray(cleanupReasons)
          || seen !== (reasons.length > 0)) {
          throw invalidClient;
        }
        for (const reason of reasons) appendUnique(observedReasons, reason);
        for (const reason of cleanupReasons) appendUnique(observedCleanup, reason);
        unhealthy ||= seen || cleanupReasons.length > 0;
      }
    } catch (reason) {
      // A failing collector is an observable fault, not evidence of good health.
      unhealthy = true;
      appendUnique(observationFailures, reason);
    }
  }
  function assertHealthy(): void {
    collect();
    if (!unhealthy) return;
    if (callbackReasons.length > 0) throw callbackReasons[0];
    if (sqlReasons.length > 0) throw sqlReasons[0];
    if (observedReasons.length > 0) throw observedReasons[0];
    if (observedCleanup.length > 0) throw observedCleanup[0];
    throw observationFailures[0];
  }
  // The wrapper, not its reason, represents presence: throw undefined is a fault.
  let primary: { readonly reason: unknown } | undefined;
  let callbackSettled: Promise<void> | undefined;
  let transaction: Outcome<TResult>;
  try {
    assertHealthy();
    const value = await control.transaction(client, tx => {
      const running = (async () => {
        try {
          assertHealthy();
          await setup(tx);
          assertHealthy();
          const result = await work(tx);
          assertHealthy(); // Refuse returning to COMMIT after any conserved fault.
          return result;
        } catch (reason) {
          primary = { reason };
          throw reason;
        }
      })();
      // Observe rejection immediately, but preserve it for the control caller.
      // Even an early control rejection must not release a still-running callback.
      callbackSettled = running.then(() => undefined, () => undefined);
      return running;
    }, assertHealthy);
    transaction = { ok: true, value };
  } catch (reason) {
    transaction = { ok: false, reason };
  }

  if (callbackSettled !== undefined) await callbackSettled;
  collect(); // Transaction/manager and callback have both settled, including drain.
  let cleanup: { readonly reason: unknown } | undefined;
  try {
    // A resolving control must not hide a primary captured inside its callback.
    await control.release(client, primary !== undefined || !transaction.ok || unhealthy);
  } catch (reason) {
    cleanup = { reason };
  }
  collect(); // Include events and detach/end faults observed during cleanup.

  const reasons: unknown[] = [];
  function append(reason: unknown): void {
    appendUnique(reasons, reason);
  }
  if (primary !== undefined) append(primary.reason);
  for (const reason of callbackReasons) append(reason);
  for (const reason of sqlReasons) append(reason);
  if (!transaction.ok) {
    const fallback = transaction.reason;
    // A control may rethrow a client/release/cleanup cause. Do not move it ahead
    // of its actual category just because its promise rejected with that value.
    const alreadyCaptured = [
      ...reasons, ...observedReasons, ...observedCleanup, ...observationFailures,
      ...(cleanup === undefined ? [] : [cleanup.reason]),
    ].some(reason => Object.is(reason, fallback));
    if (!alreadyCaptured) append(fallback);
  }
  for (const reason of observedReasons) append(reason);
  if (cleanup !== undefined) append(cleanup.reason);
  for (const reason of observedCleanup) append(reason);
  for (const reason of observationFailures) append(reason);
  if (reasons.length > 1) throw new AggregateError(reasons, 'Tenant transaction lifecycle failed.');
  if (reasons.length === 1) throw reasons[0];
  if (!transaction.ok) throw transaction.reason;
  return transaction.value;
}
