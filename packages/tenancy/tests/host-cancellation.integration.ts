// Explicit private child lane, invoked only by a supervisor after pg-only compilation.
// Never discovered by node:test; no external target, driver patch or automatic Docker run.
import { setImmediate as nextTurn } from 'node:timers/promises';
import type { Pool, PoolClient } from 'pg';
import { HarnessError, localDocker, PostgresFixture, safeCode, signalScope } from './support/postgres-harness.js';
import type { Docker, LocalDocker } from './support/postgres-harness.js';
import { executeRlsFixture } from './support/rls-fixture.js';
import type { RlsRunResult, RlsWork } from './support/rls-fixture.js';

const NODE = process.version;
const CASE_MS = 120_000;
const DRAIN_MS = 30_000;
const NOTICE_MS = 10_000;
const NOTICE = 'HOST_CANCELLATION_QUERY_ACTIVE';
// A server NOTICE proves statement execution; pg_sleep is work, never an ordering sleep.
// The fixture's statement/query deadlines may finish the query; instantaneous cancel is not required.
const ACTIVE_SQL = `DO $host_cancel$ BEGIN
  RAISE NOTICE '${NOTICE}';
  PERFORM pg_catalog.pg_sleep(30);
END $host_cancel$;`;
const OBSERVER_CANARY = 'CANARY_PASSWORD postgres://CANARY_DSN SELECT CANARY_PRIVATE_SQL CANARY_TOKEN';
const FORBIDDEN = /CANARY_(?:PASSWORD|DSN|PRIVATE_SQL|TOKEN)|postgres(?:ql)?:\/\//i;
const MODES = [
  'role-first-acquire-abort', 'managed-query-abort', 'explicit-client-abort',
  'pending-query-work-returned', 'observer-acquire-throws', 'observer-release-throws',
  'observer-end-throws', 'managed-query-sigint', 'managed-query-sigterm',
  'work-and-cleanup-failure', 'two-argument-control',
] as const;
type Mode = typeof MODES[number];
type Phase = 'acquire' | 'release' | 'end';
type FailureCode = 'CASE_DEADLINE' | 'NOTICE_DEADLINE' | 'DRAIN_DEADLINE' | 'CASE_ASSERTION'
  | 'ASYNC_FAILURE' | 'HELPER_REJECTED' | 'CLEANUP_UNCONFIRMED' | 'FIXTURE_CLEANUP_FAILED'
  | 'TEMPORARY_CLEANUP_FAILED' | 'REPORT_REDACTION_FAILED' | 'INVALID_INVOCATION';
class RegressionError extends Error {
  constructor(readonly code: FailureCode) { super(code); }
}
function check(value: unknown): asserts value { if (!value) throw new RegressionError('CASE_ASSERTION'); }
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(done => { resolve = done; });
  return { promise, resolve };
}
async function bounded<T>(promise: Promise<T>, milliseconds: number, code: FailureCode, expire: () => void): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const deadline = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => { expire(); reject(new RegressionError(code)); }, milliseconds);
  });
  try { return await Promise.race([promise, deadline]); }
  finally { if (timer) clearTimeout(timer); }
}
function code(error: unknown): string {
  return error instanceof RegressionError ? error.code : safeCode(error);
}
function helperCodes(result: RlsRunResult) {
  // Only the base harness's closed error vocabulary reaches the report.
  const sanitize = (value: string | undefined) => value === undefined ? null
    : value === 'HOST_OBSERVER_FAILED' ? value : safeCode(new HarnessError(value));
  return { primary: sanitize(result.primary), poolCleanupError: sanitize(result.poolCleanupError), cleanupError: sanitize(result.cleanupError) };
}

interface QueryOutcome { failed: boolean; sqlState: string | null; }
interface QueryWatch {
  readonly started: Promise<void>;
  readonly outcome: Promise<QueryOutcome>;
  readonly pending: Promise<unknown>;
}
interface WorkObservation {
  workCalls: number;
  notice: boolean;
  noticeBeforeSettlement: boolean;
  workReturnedWithPendingQuery: boolean;
  ownerReleaseAttempts: number;
  ownerReleaseSuccesses: number;
  acquires: number;
  releases: number;
  invalidLeaseEvents: number;
}

/** Public pg events observe notice/lease balance; they never release/patch a client.
 * The helper observer below is separate and accepts ONLY { phase }.
 */
function watchWorkPool(pool: Pool, observed: WorkObservation, onActive: () => void) {
  const leases = new Map<PoolClient, boolean>();
  const noticed = new Set<PoolClient>();
  const started = deferred<void>();
  let settled = false;
  let activeObserved = false;
  const notice = (message: unknown) => {
    if (typeof message !== 'object' || message === null || !('message' in message) || message.message !== NOTICE || activeObserved) return;
    activeObserved = true;
    observed.notice = true;
    observed.noticeBeforeSettlement = !settled;
    started.resolve();
    onActive();
  };
  const acquire = (client: PoolClient) => {
    if (leases.get(client) === true) observed.invalidLeaseEvents++;
    leases.set(client, true); observed.acquires++;
    if (!noticed.has(client)) { noticed.add(client); client.on('notice', notice); }
  };
  const release = (_error: unknown, client: PoolClient) => {
    if (leases.get(client) !== true) observed.invalidLeaseEvents++;
    leases.set(client, false); observed.releases++;
  };
  pool.on('acquire', acquire); pool.on('release', release);
  return {
    query(operation: () => Promise<unknown>): QueryWatch {
      const pending = operation();
      // Attach immediately, including the deliberate missing-await negative. Never create
      // a stray unhandled rejection merely because the test violates the work contract.
      const outcome = pending.then(() => {
        settled = true; return { failed: false, sqlState: null };
      }, (error: unknown) => {
        settled = true;
        const sqlState = typeof error === 'object' && error !== null && 'code' in error
          && typeof error.code === 'string' && /^[A-Z0-9]{5}$/.test(error.code) ? error.code : 'NON_SQLSTATE';
        return { failed: true, sqlState };
      });
      return { pending, outcome, started: started.promise };
    },
    activeLeases: () => [...leases.values()].filter(Boolean).length,
    dispose() {
      pool.off('acquire', acquire); pool.off('release', release);
      for (const client of noticed) client.off('notice', notice);
    },
  };
}

interface CaseReport {
  mode: Mode;
  ok: boolean;
  expectedHelperFailure: boolean;
  failures: string[];
  phases: Phase[];
  asyncUncaught: number;
  asyncUnhandled: number;
  observerThrows: number;
  work: WorkObservation;
  helper: ReturnType<typeof helperCodes> | null;
  poolEnded: boolean;
  host: RlsRunResult['host'] | null;
  sqlState: string | null;
  cleanup: { containerAbsent: boolean; networkAbsent: boolean; temporaryAbsent: boolean };
  resources: { container: string; network: string };
}

async function verifyAbsent(local: LocalDocker, result: RlsRunResult): Promise<void> {
  for (const [kind, id] of [['container', result.evidence.container], ['network', result.evidence.network]] as const) {
    check(/^[a-f0-9]{64}$/.test(id));
    const response = await local.docker.call({ phase: 'host-cancellation-owned-absence', args: [
      kind, 'ls', '--no-trunc', ...(kind === 'container' ? ['--all'] : []), '--filter', `id=${id}`, '--format', '{{.ID}}',
    ] });
    check(response.exit === 0 && response.stdout.trim() === '');
  }
}
function assertClose(result: RlsRunResult, cleanupFailure: boolean): void {
  check(result.host.poolEnded && result.host.leasesAfterClose === 0);
  check(result.poolCleanupError === undefined);
  if (!cleanupFailure) check(result.cleanupError === undefined);
  const events = result.host.lifecycle;
  const closed = events.findIndex(event => event.phase === 'pool-close-confirmed');
  const cleanup = events.findIndex(event => event.phase === 'docker-cleanup-start');
  check(closed >= 0 && cleanup > closed);
  check(events[closed]?.clients === 0 && events[closed]?.leases === 0);
  if (!cleanupFailure) check(result.evidence.cleanup.containerAbsent && result.evidence.cleanup.networkAbsent);
}

/** Parent receives only IDs issued by this fresh fixture, before any host Pool.
 * It registers/verifies ownership before acknowledging; no credentials cross IPC.
 */
async function registerOwned(fixture: PostgresFixture): Promise<void> {
  const registered = deferred<void>();
  const acknowledge = (message: unknown) => {
    if (typeof message === 'object' && message !== null && 'event' in message && message.event === 'resources-registered') registered.resolve();
  };
  process.on('message', acknowledge);
  try {
    process.send?.({ event: 'resources', container: fixture.evidence.container, network: fixture.evidence.network });
    await bounded(registered.promise, NOTICE_MS, 'NOTICE_DEADLINE', () => {});
  } finally { process.off('message', acknowledge); }
}

async function runCase(mode: Mode): Promise<CaseReport> {
  const expectedFailure = mode !== 'two-argument-control';
  const observerCase = mode.startsWith('observer-');
  const cleanupFailure = mode === 'work-and-cleanup-failure';
  const report: CaseReport = {
    mode, ok: false, expectedHelperFailure: expectedFailure, failures: [], phases: [],
    asyncUncaught: 0, asyncUnhandled: 0, observerThrows: 0,
    work: { workCalls: 0, notice: false, noticeBeforeSettlement: false, workReturnedWithPendingQuery: false,
      ownerReleaseAttempts: 0, ownerReleaseSuccesses: 0, acquires: 0, releases: 0, invalidLeaseEvents: 0 },
    helper: null, poolEnded: false, host: null, sqlState: null,
    cleanup: { containerAbsent: false, networkAbsent: false, temporaryAbsent: false },
    resources: { container: '', network: '' },
  };
  const controller = new AbortController();
  const scope = signalScope();
  const signal = AbortSignal.any([controller.signal, scope.signal]);
  let local: LocalDocker | undefined;
  let fixture: PostgresFixture | undefined;
  let result: RlsRunResult | undefined;
  let running: Promise<RlsRunResult> | undefined;
  // A box makes asynchronous callback updates explicit to both callers and TypeScript.
  const workState: { watch: ReturnType<typeof watchWorkPool> | undefined; query: QueryWatch | undefined } = {
    watch: undefined, query: undefined,
  };
  let endObserved = false;
  let endBeforeDocker = false;
  const monitor = (_error: Error, origin: 'uncaughtException' | 'unhandledRejection') => {
    if (origin === 'unhandledRejection') report.asyncUnhandled++;
    else report.asyncUncaught++;
    process.send?.({ event: 'async-failure', origin });
  };
  // Monitor never intercepts fatal delivery. Parent uses --unhandled-rejections=strict,
  // captures the native exit, awaits process close and cleans only registered owned IDs.
  process.on('uncaughtExceptionMonitor', monitor);
  try {
    local = await localDocker();
    const nativeDocker = local.docker;
    let cleanupInjected = false;
    const transport: Docker = { call: command => {
      if (cleanupFailure && !cleanupInjected && command.phase === 'container-remove') {
        cleanupInjected = true;
        return Promise.reject(new HarnessError('DOCKER_COMMAND_FAILED'));
      }
      return nativeDocker.call(command);
    } };
    class RegisteredFixture extends PostgresFixture {
      override async acquire(): Promise<void> { await super.acquire(); await registerOwned(this); }
    }
    const ownedFixture = new RegisteredFixture(transport, signal);
    fixture = ownedFixture;
    const observe = (event: { readonly phase: Phase }) => {
      if (!Object.isFrozen(event) || Reflect.ownKeys(event).length !== 1 || !Object.hasOwn(event, 'phase')
        || !['acquire', 'release', 'end'].includes(event.phase)) {
        throw new RegressionError('CASE_ASSERTION');
      }
      report.phases.push(event.phase);
      if (event.phase === 'end') {
        endObserved = true;
        endBeforeDocker = !ownedFixture.evidence.cleanup.containerAbsent && !ownedFixture.evidence.cleanup.networkAbsent;
      }
      if (mode === 'role-first-acquire-abort' && event.phase === 'acquire') controller.abort();
      const throwsAt = mode === 'observer-acquire-throws' ? 'acquire'
        : mode === 'observer-release-throws' ? 'release'
          : mode === 'observer-end-throws' ? 'end' : undefined;
      if (event.phase === throwsAt && report.observerThrows === 0) {
        report.observerThrows++;
        throw new Error(OBSERVER_CANARY);
      }
    };
    const work = async ({ pool }: RlsWork): Promise<void> => {
      report.work.workCalls++;
      check(!signal.aborted);
      if (mode === 'role-first-acquire-abort') throw new RegressionError('CASE_ASSERTION');
      if (mode === 'two-argument-control') { await pool.query('SELECT 1'); return; }
      if (cleanupFailure) throw new HarnessError('RLS_ASSERTION_FAILED');
      if (mode.startsWith('observer-')) return;
      const activate = () => {
        if (mode === 'managed-query-sigint' || mode === 'managed-query-sigterm') process.send?.({ event: 'query-active', mode });
        else if (mode !== 'pending-query-work-returned') controller.abort();
      };
      const watch = watchWorkPool(pool, report.work, activate);
      workState.watch = watch;
      if (mode === 'explicit-client-abort') {
        const client = await pool.connect();
        try {
          const query = watch.query(() => client.query(ACTIVE_SQL));
          workState.query = query;
          await bounded(query.started, NOTICE_MS, 'NOTICE_DEADLINE', () => controller.abort());
          await query.pending;
        } finally {
          report.work.ownerReleaseAttempts++;
          client.release(true); // The caller owns exactly this lease, even on abort.
          report.work.ownerReleaseSuccesses++;
        }
      } else {
        const query = watch.query(() => pool.query(ACTIVE_SQL));
        workState.query = query;
        await bounded(query.started, NOTICE_MS, 'NOTICE_DEADLINE', () => controller.abort());
        if (mode === 'pending-query-work-returned') {
          report.work.workReturnedWithPendingQuery = true;
          return; // Deliberate contract violation: helper must fail AND close the pool.
        }
        await query.pending; // Pool alone owns release; the test never releases it.
      }
    };
    running = mode === 'two-argument-control'
      ? executeRlsFixture(ownedFixture, work)
      : executeRlsFixture(ownedFixture, work, { observe });
    // Preserve the original running Promise for bounded drain after any deadline.
    result = await bounded(running, CASE_MS, 'CASE_DEADLINE', () => controller.abort());
    if (workState.query) {
      const outcome = await bounded(workState.query.outcome, DRAIN_MS, 'DRAIN_DEADLINE', () => controller.abort());
      report.sqlState = outcome.sqlState;
      check(outcome.failed && outcome.sqlState === '57014');
    }
    await nextTurn(); await nextTurn();
    check(report.asyncUncaught === 0 && report.asyncUnhandled === 0);
    check(result.ok === !expectedFailure);
    assertClose(result, cleanupFailure);
    if (mode !== 'two-argument-control') {
      check(report.phases.filter(phase => phase === 'end').length === 1 && endBeforeDocker);
      check(report.phases.filter(phase => phase === 'acquire').length === report.phases.filter(phase => phase === 'release').length);
    }
    if (mode === 'role-first-acquire-abort') {
      check(report.work.workCalls === 0 && result.primary === 'CANCELLED');
      check(report.phases.filter(phase => phase === 'acquire').length === 1);
    } else if (cleanupFailure) {
      check(cleanupInjected && result.primary === 'RLS_ASSERTION_FAILED' && result.cleanupError === 'DOCKER_COMMAND_FAILED');
    } else if (!observerCase && mode !== 'two-argument-control') {
      check(report.work.notice && report.work.noticeBeforeSettlement);
      check(report.work.acquires === 1 && report.work.releases === 1 && report.work.invalidLeaseEvents === 0);
      check(workState.watch?.activeLeases() === 0);
      if (mode === 'pending-query-work-returned') {
          check(report.work.workReturnedWithPendingQuery && result.primary === 'PG_POOL_RESIDUAL');
      } else check(result.primary === 'CANCELLED');
      if (mode === 'explicit-client-abort') check(report.work.ownerReleaseAttempts === 1 && report.work.ownerReleaseSuccesses === 1);
      if (mode === 'managed-query-sigint') check(scope.received() === 'SIGINT');
      if (mode === 'managed-query-sigterm') check(scope.received() === 'SIGTERM');
    } else if (observerCase) {
      check(report.observerThrows === 1);
      check(result.primary === 'HOST_OBSERVER_FAILED');
    }
    if (!cleanupFailure) await verifyAbsent(local, result);
  } catch (error) {
    report.failures.push(code(error));
    controller.abort();
    if (running && result === undefined) {
      try { result = await bounded(running, DRAIN_MS, 'DRAIN_DEADLINE', () => controller.abort()); }
      catch (drainError) { report.failures.push(code(drainError)); }
    }
  } finally {
    if (workState.query) {
      try { await bounded(workState.query.outcome, DRAIN_MS, 'DRAIN_DEADLINE', () => controller.abort()); }
      catch (error) { report.failures.push(code(error)); }
    }
    workState.watch?.dispose();
    if (result) {
      report.helper = helperCodes(result); report.poolEnded = result.host.poolEnded;
      report.host = result.host;
      report.cleanup.containerAbsent = result.evidence.cleanup.containerAbsent;
      report.cleanup.networkAbsent = result.evidence.cleanup.networkAbsent;
    }
    if (fixture) {
      report.resources = { container: fixture.evidence.container, network: fixture.evidence.network };
      // Never remove Docker while pool close is uncertain. This is NOT a general
      // orphan collector; no adoption, private token access or broad cleanup.
      if (endObserved || result?.host.poolEnded || (result?.evidence.cleanup.containerAbsent && result.evidence.cleanup.networkAbsent)) {
        try {
          await fixture.cleanup();
          if (local && result) await verifyAbsent(local, result);
          report.cleanup.containerAbsent = fixture.evidence.cleanup.containerAbsent;
          report.cleanup.networkAbsent = fixture.evidence.cleanup.networkAbsent;
        } catch { report.failures.push('FIXTURE_CLEANUP_FAILED'); }
      } else report.failures.push('CLEANUP_UNCONFIRMED');
    }
    if (local) {
      try { await local.dispose(); report.cleanup.temporaryAbsent = true; }
      catch { report.failures.push('TEMPORARY_CLEANUP_FAILED'); }
    }
    await nextTurn(); await nextTurn();
    if (report.asyncUncaught || report.asyncUnhandled) report.failures.push('ASYNC_FAILURE');
    process.off('uncaughtExceptionMonitor', monitor);
    scope.dispose();
  }
  report.ok = report.failures.length === 0 && report.cleanup.containerAbsent && report.cleanup.networkAbsent && report.cleanup.temporaryAbsent;
  return report;
}

async function main(): Promise<void> {
  const cases: CaseReport[] = [];
  let failure: string | undefined;
  try {
    // Explicit handoff acknowledgement, NOT proof that the implementation is fixed.
    // No npm script or auto-discovered suite invokes this lane.
    const mode = process.argv[3];
    if (process.version !== NODE || process.argv.length !== 4 || process.argv[2] !== '--fixed-helper-frozen'
      || !process.send || !MODES.some(value => value === mode)) {
      throw new RegressionError('INVALID_INVOCATION');
    }
    const selected = MODES.find(value => value === mode);
    if (selected === undefined) throw new RegressionError('INVALID_INVOCATION');
    cases.push(await runCase(selected));
  } catch (error) { failure = code(error); }
  const ok = failure === undefined && cases.length === 1 && cases.every(result => result.ok);
  const output = JSON.stringify({ scope: 'private-host-cancellation-regressions-not-executor-G4-G5', node: process.version,
    ok, failure, expectedCases: 1, executedCases: cases.length, cases });
  if (FORBIDDEN.test(output)) {
    process.stderr.write('{"ok":false,"failure":"REPORT_REDACTION_FAILED"}\n');
    process.exitCode = 1;
  } else {
    process.send?.({ event: 'case-result', report: JSON.parse(output) as unknown });
    if (!ok) process.exitCode = 1;
  }
}

await main();
process.disconnect?.();
