// Explicit Docker lane, NOT a node:test entrypoint. Lane source: Story026 §Allowlist.
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import pgLib from 'pg';
import {
  childEnvironment, HarnessError, LIMITS, localDocker, PostgresFixture, RLS_PROFILES, rlsBaseline, safeCode, signalScope,
} from './support/postgres-harness.js';
import type { Docker, LocalDocker, RlsRow } from './support/postgres-harness.js';
import { PGBOUNCER_PIN, PoolerFixture, poolerSafeCode } from './support/pgbouncer-fixture.js';
import { runCap0Case, runTransactionCase, TRANSACTION_CASE_IDS } from './support/pgbouncer-cases.js';
import type { TransactionCaseId } from './support/pgbouncer-cases.js';
import { buildPoolerReport } from './support/pgbouncer-report.js';
import type { PoolerCaseEvidence } from './support/pgbouncer-report.js';

function assert(value: unknown, code: string): asserts value { if (!value) throw new HarnessError(code); }
function check(value: unknown, code: string): asserts value { if (!value) throw new HarnessError(code); }

// Story026 §ACs: AUTH/ROLE-CRUD/ABA/RAW-MISSING/ROLLBACK/OVERLAP/LEASE have
// text/uuid/override variants; every other row runs text only. PB-T-CAP0 runs
// against its own dedicated T-CAP0 companion, never the shared T-BASE loop.
const VARIANT_CASES = new Set<TransactionCaseId>(['PB-T-AUTH', 'PB-T-ROLE-CRUD', 'PB-T-ABA', 'PB-T-RAW-MISSING', 'PB-T-ROLLBACK', 'PB-T-OVERLAP', 'PB-T-LEASE']);
const SHARED_CASE_IDS = (TRANSACTION_CASE_IDS as readonly TransactionCaseId[]).filter(caseId => caseId !== 'PB-T-CAP0');

async function runAllCases(pooler: PoolerFixture, baseline: readonly RlsRow[]): Promise<PoolerCaseEvidence[]> {
  const poolerEndpoint = await pooler.endpoint();
  const textProfile = RLS_PROFILES.find(candidate => candidate.name === 'text');
  assert(textProfile, 'UNSUPPORTED_ARGUMENT');
  const cases: PoolerCaseEvidence[] = [];
  for (const caseId of SHARED_CASE_IDS) {
    for (const profile of VARIANT_CASES.has(caseId) ? RLS_PROFILES : [textProfile]) {
      cases.push(await runTransactionCase(caseId, {
        endpoint: poolerEndpoint, profile, baseline,
        showConfig: () => pooler.showConfig(), showDatabases: () => pooler.showDatabases(),
        showUsers: () => pooler.showUsers(), showPools: () => pooler.showPools(),
        controlEndpoint: () => pooler.controlEndpoint(), adminDatabaseEndpoint: () => pooler.adminDatabaseEndpoint(),
        reconnect: () => pooler.reconnect(), actionDeadlineMs: 10_000,
      }));
    }
  }
  return cases;
}

interface ChildResult {
  readonly primary: string | undefined;
  readonly cleanupError: string | undefined;
  readonly pgContainer: string | undefined;
  readonly pgNetwork: string | undefined;
  readonly poolerContainer: string | undefined;
}

/** Story026 §PB-T-CLEANUP: same fork/signal pattern as
 * pgbouncer-session.integration.ts (own file, never shared — story026
 * §Allowlist forbids editing 025's integration file). */
async function child(mode: string): Promise<void> {
  const scope = signalScope();
  let local: LocalDocker | undefined;
  let pg: PostgresFixture | undefined;
  let pooler: PoolerFixture | undefined;
  let primary: string | undefined;
  let cleanupError: string | undefined;
  try {
    const imageId = process.env.X02_PGBOUNCER_IMAGE_ID;
    assert(typeof imageId === 'string' && /^sha256:[a-f0-9]{64}$/.test(imageId), 'UNEXPECTED_IMAGE');
    local = await localDocker();
    const native = local.docker;
    const docker: Docker = {
      call: command => {
        if (mode === '--pbt-setup-failure-child' && command.phase === 'pb-console' && command.input?.trim() === 'SHOW VERSION;') {
          throw new HarnessError('INJECTED_SETUP_FAILURE');
        }
        return native.call(command);
      },
    };
    pg = new PostgresFixture(docker, scope.signal);
    await pg.preflight(); await pg.acquire(); await pg.ready(); await pg.setupRls();
    const endpoint = await pg.endpoint();
    const snapshot = { network: pg.evidence.network, pgContainer: pg.evidence.container };
    pooler = new PoolerFixture(docker, scope.signal, snapshot, endpoint.password, 'T-BASE', { imageId });
    await pooler.preflight(); await pooler.acquire(); await pooler.ready();
    process.send?.({ event: 'acquired', pgContainer: pg.evidence.container, pgNetwork: pg.evidence.network, poolerContainer: pooler.evidence.container });
    // Hold a real in-flight query open: a bare Promise/abort-listener keeps
    // nothing alive for Node's idle detection and gets force-killed on
    // SIGINT/SIGTERM regardless of the registered handler (discovered while
    // building story025's matrix; see its ADR/story notes).
    const poolerEndpoint = await pooler.endpoint();
    const waiter = new pgLib.Client({ host: poolerEndpoint.host, port: poolerEndpoint.port, database: poolerEndpoint.database,
      user: poolerEndpoint.user, password: poolerEndpoint.password, ssl: false, connectionTimeoutMillis: 10_000 });
    await waiter.connect();
    const sleeping = waiter.query('SELECT pg_sleep(90)').catch(() => undefined);
    await new Promise<void>(resolve => {
      if (scope.signal.aborted) { resolve(); return; }
      scope.signal.addEventListener('abort', () => resolve(), { once: true });
    });
    await waiter.end().catch(() => undefined);
    await sleeping;
    check(scope.signal.aborted, 'CANCELLED');
  } catch (error) {
    primary = error instanceof HarnessError ? safeCode(error) : poolerSafeCode(error);
  } finally {
    try { await pooler?.cleanup(); } catch (error) { cleanupError ??= error instanceof HarnessError ? safeCode(error) : poolerSafeCode(error); }
    try { await pg?.cleanup(); } catch (error) { cleanupError ??= safeCode(error); }
  }
  if (scope.received()) primary ??= 'CANCELLED';
  const result: ChildResult = { primary, cleanupError,
    pgContainer: pg?.evidence.container, pgNetwork: pg?.evidence.network, poolerContainer: pooler?.evidence.container };
  process.send?.({ event: 'result', result });
  process.exitCode = scope.received() === 'SIGINT' ? 130 : scope.received() === 'SIGTERM' ? 143
    : primary === undefined && cleanupError === undefined ? 0 : 1;
  if (local) await local.dispose();
  scope.dispose();
  process.disconnect?.();
}

async function independentAbsence(local: LocalDocker, container: string, network: string, poolerContainer: string): Promise<void> {
  for (const [kind, id] of [['container', container], ['network', network], ['container', poolerContainer]] as const) {
    assert(/^[a-f0-9]{64}$/.test(id), 'MISSING_RESOURCE_EVIDENCE');
    const response = await local.docker.call({ phase: 'independent-absence', args: [kind, 'ls', '--no-trunc',
      ...(kind === 'container' ? ['--all'] : []), '--filter', `id=${id}`, '--format', '{{.ID}}'] });
    assert(response.exit === 0 && response.stdout.trim() === '', 'RESOURCE_RESIDUAL');
  }
}

async function subprocess(local: LocalDocker, mode: string, imageId: string, parentSignal: AbortSignal,
  reports: object[], signal?: 'SIGINT' | 'SIGTERM'): Promise<object> {
  return new Promise((resolve, reject) => {
    const proc = fork(fileURLToPath(import.meta.url), [mode], {
      env: { ...childEnvironment('/nonexistent-rls006-child-home'), X02_PGBOUNCER_IMAGE_ID: imageId }, execArgv: [], silent: true,
    });
    let result: ChildResult | undefined;
    let acquired = false;
    let resources: { pgContainer: string; pgNetwork: string; poolerContainer: string } | undefined;
    let outputBytes = 0;
    let failure = false;
    const abort = () => { failure = true; proc.kill('SIGTERM'); };
    parentSignal.addEventListener('abort', abort, { once: true });
    if (parentSignal.aborted) abort();
    const deadline = setTimeout(() => { failure = true; proc.kill('SIGTERM'); }, 120_000);
    for (const stream of [proc.stdout, proc.stderr]) stream?.on('data', (data: Buffer) => {
      outputBytes += data.length;
      if (outputBytes > LIMITS.outputBytes) abort();
    });
    proc.on('error', () => { failure = true; });
    proc.on('message', (message: unknown) => {
      if (typeof message !== 'object' || message === null) { failure = true; return; }
      const event = message as { event?: unknown; result?: ChildResult; pgContainer?: string; pgNetwork?: string; poolerContainer?: string };
      if (event.event === 'acquired') {
        acquired = true;
        const ids = [event.pgContainer, event.pgNetwork, event.poolerContainer];
        if (ids.every(value => /^[a-f0-9]{64}$/.test(value ?? ''))) {
          resources = { pgContainer: event.pgContainer!, pgNetwork: event.pgNetwork!, poolerContainer: event.poolerContainer! };
        } else failure = true;
        if (signal) proc.kill(signal);
      } else if (event.event === 'result') { result = event.result; }
      else { failure = true; }
    });
    proc.on('close', (exit, terminationSignal) => {
      clearTimeout(deadline);
      parentSignal.removeEventListener('abort', abort);
      reports.push({ mode, exit, terminationSignal, outputBytes, result, resources });
      void (async () => {
        assert(!failure && result && outputBytes === 0 && terminationSignal === null, 'CHILD_LANE_FAILED');
        assert(exit === (signal === 'SIGINT' ? 130 : signal === 'SIGTERM' ? 143 : 1), 'UNEXPECTED_CHILD_EXIT');
        assert(result.cleanupError === undefined, 'CHILD_CLEANUP_FAILED');
        assert(result.primary === (signal ? 'CANCELLED' : 'INJECTED_SETUP_FAILURE'), 'UNEXPECTED_CHILD_FAILURE');
        assert(!signal || acquired, 'SIGNAL_BEFORE_ACQUISITION');
        assert(typeof result.pgContainer === 'string' && typeof result.pgNetwork === 'string' && typeof result.poolerContainer === 'string', 'MISSING_RESOURCE_EVIDENCE');
        await independentAbsence(local, result.pgContainer, result.pgNetwork, result.poolerContainer);
        resolve({ mode, exit, signalAfterAcquisition: signal ?? null, acquiredBeforeFault: acquired, independentAbsence: true });
      })().catch(() => reject(new HarnessError('CHILD_LANE_FAILED')));
    });
  });
}

async function main(): Promise<void> {
  const scope = signalScope();
  let local: LocalDocker | undefined;
  let pg: PostgresFixture | undefined;
  let pooler: PoolerFixture | undefined;
  let cap0Pooler: PoolerFixture | undefined;
  const negativeReports: object[] = [];
  try {
    assert(process.argv.length === 2, 'UNSUPPORTED_ARGUMENT');
    assert(Number(process.versions.node.split('.')[0]) >= 26, 'REQUIRED_NODE_VERSION');
    const imageId = process.env.X02_PGBOUNCER_IMAGE_ID;
    assert(typeof imageId === 'string' && /^sha256:[a-f0-9]{64}$/.test(imageId), 'UNEXPECTED_IMAGE');
    local = await localDocker();
    pg = new PostgresFixture(local.docker, scope.signal);
    await pg.preflight(); await pg.acquire(); await pg.ready(); await pg.setupRls();
    for (const kind of ['dataset', 'missing-row', 'policy'] as const) await pg.counterproofRls(kind);
    const endpoint = await pg.endpoint();
    const snapshot = { network: pg.evidence.network, pgContainer: pg.evidence.container };
    pooler = new PoolerFixture(local.docker, scope.signal, snapshot, endpoint.password, 'T-BASE', { imageId });
    await pooler.preflight(); await pooler.acquire(); await pooler.ready();
    const baseline = rlsBaseline(pg.evidence.run);
    const cases = await runAllCases(pooler, baseline);
    await pooler.cleanup();

    // PB-T-CAP0: own dedicated companion (different INI/hash), acquired and
    // torn down independently of the shared T-BASE run above.
    cap0Pooler = new PoolerFixture(local.docker, scope.signal, snapshot, endpoint.password, 'T-CAP0', { imageId });
    await cap0Pooler.preflight(); await cap0Pooler.acquire(); await cap0Pooler.ready();
    const cap0Endpoint = await cap0Pooler.endpoint();
    cases.push(await runCap0Case(cap0Endpoint));
    await cap0Pooler.cleanup();

    await pg.oracleRls();
    await pg.cleanup();
    const report = buildPoolerReport({
      run: pg.evidence.run, poolMode: 'transaction', variant: 'T-BASE', configHash: pooler.evidence.configHash,
      pgImage: { tag: pg.evidence.image.tag, id: pg.evidence.image.id },
      poolerImage: { tag: pooler.evidence.image.tag, id: pooler.evidence.image.id,
        indexDigest: PGBOUNCER_PIN.indexDigest, platformManifestDigest: PGBOUNCER_PIN.platformManifestDigest },
    }, cases, { companionAbsent: pooler.evidence.cleanup.containerAbsent && cap0Pooler.evidence.cleanup.containerAbsent,
      pgAbsent: pg.evidence.cleanup.containerAbsent && pg.evidence.cleanup.networkAbsent },
    TRANSACTION_CASE_IDS);
    assert(!scope.signal.aborted, 'CANCELLED');
    const negatives = [];
    for (const [mode, signal] of [['--pbt-setup-failure-child', undefined], ['--pbt-sigint-child', 'SIGINT'], ['--pbt-sigterm-child', 'SIGTERM']] as const) {
      assert(!scope.signal.aborted, 'CANCELLED');
      negatives.push(await subprocess(local, mode, imageId, scope.signal, negativeReports, signal));
    }
    process.stdout.write(`${JSON.stringify({ schemaVersion: 1, claim: 'private-pgbouncer-transaction-only-not-general-pooler-support', node: process.version, report, negatives })}\n`);
  } catch (error) {
    const code = error instanceof HarnessError ? safeCode(error) : poolerSafeCode(error);
    try { await cap0Pooler?.cleanup(); } catch { /* preserved in primary error above */ }
    try { await pooler?.cleanup(); } catch { /* preserved in primary error above */ }
    try { await pg?.cleanup(); } catch { /* preserved in primary error above */ }
    process.stderr.write(`${JSON.stringify({ ok: false, code, negatives: negativeReports })}\n`);
    process.exitCode = scope.received() === 'SIGINT' ? 130 : scope.received() === 'SIGTERM' ? 143 : 1;
  } finally {
    if (local) await local.dispose();
    scope.dispose();
  }
}

const mode = process.argv[2];
if (process.argv.length === 3 && ['--pbt-setup-failure-child', '--pbt-sigint-child', '--pbt-sigterm-child'].includes(mode ?? '')) await child(mode!);
else await main();
