// Explicit Docker lane, NOT a node:test entrypoint.
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  childEnvironment, executeFixture, HarnessError, LIMITS, localDocker, PostgresFixture, safeCode, signalScope,
} from './support/postgres-harness.js';
import type { Docker, LocalDocker, PrivateEndpoint, RunResult } from './support/postgres-harness.js';

function assert(value: unknown, code: string): asserts value { if (!value) throw new HarnessError(code); }
function deferred(): { promise: Promise<void>; resolve(): void } {
  let resolve!: () => void;
  const promise = new Promise<void>(done => { resolve = done; });
  return { promise, resolve };
}
async function absent(local: LocalDocker, result: RunResult): Promise<void> {
  for (const [kind, id] of [['container', result.evidence.container], ['network', result.evidence.network]] as const) {
    assert(/^[a-f0-9]{64}$/.test(id), 'MISSING_RESOURCE_EVIDENCE');
    const response = await local.docker.call({ phase: 'independent-absence', args: [kind, 'ls', '--no-trunc',
      ...(kind === 'container' ? ['--all'] : []), '--filter', `id=${id}`, '--format', '{{.ID}}'] });
    assert(response.exit === 0 && response.stdout.trim() === '', 'RESOURCE_RESIDUAL');
  }
}

async function child(mode: string): Promise<void> {
  const scope = signalScope();
  let local: LocalDocker | undefined;
  try {
    assert(Number(process.versions.node.split('.')[0]) >= 26, 'REQUIRED_NODE_VERSION');
    local = await localDocker();
    const native = local.docker;
    const docker: Docker = {
      call: command => {
        if (mode === '--setup-failure-child' && command.input?.startsWith('CREATE ROLE')) throw new HarnessError('INJECTED_SETUP_FAILURE');
        const pending = native.call(command);
        if (command.input === 'SELECT pg_sleep(90);') {
          // NativeDocker has already spawned this exec child; notify the parent only now.
          process.send?.({ event: 'acquired', container: fixture.evidence.container, network: fixture.evidence.network });
        }
        return pending;
      },
    };
    const fixture = new PostgresFixture(docker, scope.signal);
    const result = await executeFixture(fixture, async () => {
      await fixture.waitForCancellation();
    });
    process.send?.({ event: 'result', result, commands: local.commands });
    process.exitCode = scope.received() === 'SIGINT' ? 130 : scope.received() === 'SIGTERM' ? 143 : result.ok ? 0 : 1;
  } catch (error) {
    process.send?.({ event: 'failure', code: safeCode(error) });
    process.exitCode = 1;
  } finally {
    if (local) await local.dispose();
    scope.dispose();
    process.disconnect?.();
  }
}

async function subprocess(local: LocalDocker, mode: string, parentSignal: AbortSignal, reports: object[], signal?: 'SIGINT' | 'SIGTERM'): Promise<object> {
  return new Promise((resolve, reject) => {
    const child = fork(fileURLToPath(import.meta.url), [mode], {
      env: childEnvironment('/nonexistent-rls004-child-home'), execArgv: [], silent: true,
    });
    let result: RunResult | undefined;
    let commands: unknown;
    let acquired = false;
    let resources: { container: string; network: string } | undefined;
    let outputBytes = 0;
    let failure = false;
    const abort = () => { failure = true; child.kill('SIGTERM'); };
    parentSignal.addEventListener('abort', abort, { once: true });
    if (parentSignal.aborted) abort();
    const deadline = setTimeout(() => {
      failure = true;
      // SIGTERM still allows the fixture's finally; never SIGKILL a DB-owning run here.
      child.kill('SIGTERM');
    }, 120_000);
    for (const stream of [child.stdout, child.stderr]) stream?.on('data', (data: Buffer) => {
      outputBytes += data.length;
      if (outputBytes > LIMITS.outputBytes) abort();
    });
    child.on('error', () => { failure = true; });
    child.on('message', (message: unknown) => {
      if (typeof message !== 'object' || message === null) { failure = true; return; }
      const event = message as { event?: unknown; result?: RunResult; commands?: unknown; container?: string; network?: string };
      if (event.event === 'acquired') {
        acquired = true;
        if (/^[a-f0-9]{64}$/.test(event.container ?? '') && /^[a-f0-9]{64}$/.test(event.network ?? '')) {
          resources = { container: event.container!, network: event.network! };
        } else failure = true;
        if (signal) child.kill(signal);
      } else if (event.event === 'result') { result = event.result; commands = event.commands; }
      else { failure = true; }
    });
    child.on('close', (exit, terminationSignal) => {
      clearTimeout(deadline);
      parentSignal.removeEventListener('abort', abort);
      reports.push({ mode, exit, terminationSignal, outputBytes, result, resources, commands });
      void (async () => {
        assert(!failure && result && outputBytes === 0 && terminationSignal === null, 'CHILD_LANE_FAILED');
        assert(exit === (signal === 'SIGINT' ? 130 : signal === 'SIGTERM' ? 143 : 1), 'UNEXPECTED_CHILD_EXIT');
        assert(!result.ok && !result.cleanupError && result.evidence.cleanup.containerAbsent && result.evidence.cleanup.networkAbsent, 'CHILD_CLEANUP_FAILED');
        assert(result.primary === (signal ? 'CANCELLED' : 'INJECTED_SETUP_FAILURE'), 'UNEXPECTED_CHILD_FAILURE');
        assert(!signal || acquired, 'SIGNAL_BEFORE_ACQUISITION');
        await absent(local, result);
        resolve({ mode, exit, signalAfterAcquisition: signal ?? null, result, commands, independentAbsence: true });
      })().catch(() => reject(new HarnessError('CHILD_LANE_FAILED')));
    });
  });
}

async function main(): Promise<void> {
  const scope = signalScope();
  let local: LocalDocker | undefined;
  let results: RunResult[] = [];
  const negativeReports: object[] = [];
  try {
    assert(process.argv.length === 2, 'UNSUPPORTED_ARGUMENT');
    assert(Number(process.versions.node.split('.')[0]) >= 26, 'REQUIRED_NODE_VERSION');
    local = await localDocker();
    const a = new PostgresFixture(local.docker, scope.signal);
    const b = new PostgresFixture(local.docker, scope.signal);
    const barrier = deferred();
    const aDone = deferred();
    let aEndpoint: PrivateEndpoint | undefined;
    let bEndpoint: PrivateEndpoint | undefined;
    let arrivals = 0;
    const arrive = () => { if (++arrivals === 2) barrier.resolve(); };
    const aRun = executeFixture(a, async fixture => {
      aEndpoint = await fixture.endpoint(); arrive(); await barrier.promise;
      assert(arrivals === 2 && bEndpoint, 'OVERLAP_NOT_PROVED');
      assert(aEndpoint.port !== bEndpoint.port && aEndpoint.password !== bEndpoint.password, 'RUN_NOT_EXCLUSIVE');
      await fixture.counterproof();
    }).finally(() => { barrier.resolve(); aDone.resolve(); });
    const bRun = executeFixture(b, async fixture => {
      bEndpoint = await fixture.endpoint(); arrive(); await barrier.promise;
      assert(arrivals === 2 && aEndpoint, 'OVERLAP_NOT_PROVED');
      await aDone.promise;
      assert(a.evidence.cleanup.containerAbsent && a.evidence.cleanup.networkAbsent, 'FIRST_TEARDOWN_FAILED');
      await fixture.oracle();
    }).finally(() => barrier.resolve());
    const runs = await Promise.all([aRun, bRun]);
    results = runs;
    assert(runs.every(run => run.ok) && a.evidence.container !== b.evidence.container && a.evidence.network !== b.evidence.network, 'OVERLAP_LANE_FAILED');
    for (const result of runs) await absent(local, result);
    const negatives = [];
    for (const [mode, signal] of [['--setup-failure-child', undefined], ['--sigint-child', 'SIGINT'], ['--sigterm-child', 'SIGTERM']] as const) {
      assert(!scope.signal.aborted, 'CANCELLED');
      negatives.push(await subprocess(local, mode, scope.signal, negativeReports, signal));
    }
    assert(!scope.signal.aborted, 'CANCELLED');
    process.stdout.write(`${JSON.stringify({ schemaVersion: 1, claim: 'private-harness-only-not-product-rls', node: process.version,
      limits: LIMITS, overlap: { barrierArrivals: arrivals, secondOracleAfterFirstTeardown: true }, runs, negatives, commands: local.commands })}\n`);
  } catch (error) {
    process.stderr.write(`${JSON.stringify({ ok: false, code: safeCode(error), runs: results, negatives: negativeReports, commands: local?.commands ?? [] })}\n`);
    process.exitCode = scope.received() === 'SIGINT' ? 130 : scope.received() === 'SIGTERM' ? 143 : 1;
  } finally {
    if (local) await local.dispose();
    scope.dispose();
  }
}

const mode = process.argv[2];
if (process.argv.length === 3 && ['--setup-failure-child', '--sigint-child', '--sigterm-child'].includes(mode ?? '')) await child(mode!);
else await main();
