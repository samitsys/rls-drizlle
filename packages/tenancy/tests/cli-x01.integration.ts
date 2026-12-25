// Explicit PG/process lane, not an automatically discovered *.test.ts.
// AUTHORED for story019; execution belongs to independent QA after all freezes.
// Public CLI/bin only. No imports of product parsers/renderers/session seams.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import type { ChildProcessWithoutNullStreams } from 'node:child_process';
import { lstat, mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { HarnessError, localDocker, PostgresFixture, safeCode, signalScope } from './support/postgres-harness.js';
import type { Docker, LocalDocker, PrivateEndpoint } from './support/postgres-harness.js';
import { CLI_X01_CASES, CLI_X01_PRIVATE_CANARIES, cliX01Inventory, cliX01ProbePlan, openCliX01Wire } from './support/cli-x01-fixture-cases.js';
import type { CliX01Case, CliX01Version, CliX01Wire, CliX01WireMode } from './support/cli-x01-fixture-cases.js';

const cli = fileURLToPath(new URL('../src/cli/main.js', import.meta.url));
const pause = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));
const requireThat: (condition: unknown, code: string) => asserts condition = (condition, code) => { if (!condition) throw new Error(code); };
const object = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
type Report = Record<string, unknown> & { schemaVersion: number; command: string; status: string;
  checksExecuted: string[]; findings: Record<string, unknown>[]; limitations: string[]; details: Record<string, unknown> };
interface ChildResult { code: number | null; signal: NodeJS.Signals | null; stdout: string; stderr: string; deadline: boolean; overflow: boolean; }
interface Child { readonly process: ChildProcessWithoutNullStreams; readonly done: Promise<ChildResult>; }
interface Owned {
  readonly root: string; readonly fixture: PostgresFixture; readonly signal: AbortSignal;
  readonly children: Set<Child>; readonly wires: Set<CliX01Wire>; readonly secrets: Set<string>;
  readonly inventories: Readonly<Record<CliX01Version, string>>;
  readonly plans: Readonly<Record<CliX01Version, string>>;
}

function runtimeUri(endpoint: PrivateEndpoint): string {
  requireThat(endpoint.host === '127.0.0.1' && endpoint.database === 'fixture' && endpoint.user === 'fixture_app', 'X01_ENDPOINT_NOT_OWNED_RUNTIME');
  const uri = new URL('postgresql://127.0.0.1');
  uri.username = endpoint.user; uri.password = endpoint.password; uri.port = String(endpoint.port);
  uri.pathname = '/fixture'; uri.searchParams.set('sslmode', 'disable'); return uri.toString();
}
function sanitized(result: ChildResult, owned: Owned): void {
  for (const value of [...CLI_X01_PRIVATE_CANARIES, ...owned.secrets, owned.root]) {
    assert.equal(result.stdout.includes(value) || result.stderr.includes(value), false, 'X01_OUTPUT_SECRET_LEAK');
  }
  assert.equal(result.deadline, false, 'X01_CHILD_DEADLINE');
  assert.equal(result.overflow, false, 'X01_CHILD_OUTPUT_LIMIT');
  assert.equal(result.signal, null, 'X01_CHILD_NOT_GRACEFUL');
}
function jsonReport(result: ChildResult, owned: Owned, exit: number, command: string, schema: 1 | 2 | 3 = 3): Report {
  sanitized(result, owned); assert.equal(result.code, exit, 'X01_EXIT_MISMATCH');
  assert.equal(result.stdout.split('\n').length, 2, 'X01_SINGLE_JSON_LINE_REQUIRED');
  let value: unknown;
  try { value = JSON.parse(result.stdout) as unknown; } catch { throw new Error('X01_OUTPUT_NOT_JSON'); }
  requireThat(object(value), 'X01_REPORT_NOT_OBJECT');
  // Never assert raw objects: assertion diffs must not print unexpected secrets.
  const keys = ['schemaVersion', 'command', 'status', 'scope', 'checksExecuted', 'findings', 'limitations', 'summary', ...(schema === 3 ? ['details'] : [])];
  assert.equal(JSON.stringify(Object.keys(value).sort()) === JSON.stringify(keys.sort()), true, 'X01_REPORT_SHAPE');
  assert.equal(value.schemaVersion === schema && value.command === command, true, 'X01_REPORT_IDENTITY');
  assert.equal(typeof value.summary === 'string', true, 'X01_SUMMARY_REQUIRED');
  assert.equal(object(value.scope) && Object.keys(value.scope).sort().join(',') === 'schemas,tables', true, 'X01_SCOPE_SHAPE');
  assert.equal(Array.isArray(value.checksExecuted) && value.checksExecuted.every(item => typeof item === 'string'), true, 'X01_CHECKS_SHAPE');
  assert.equal(Array.isArray(value.limitations) && value.limitations.every(item => typeof item === 'string'), true, 'X01_LIMITATIONS_SHAPE');
  assert.equal(Array.isArray(value.findings) && value.findings.every(item => object(item) && typeof item.code === 'string'
    && Object.keys(item).every(key => ['code', 'tableIndex', 'caseIndex', 'targetIndex'].includes(key))), true, 'X01_FINDINGS_SHAPE');
  if (schema === 3) assert.equal(object(value.details), true, 'X01_DETAILS_REQUIRED');
  assert.equal(typeof value.status === 'string', true, 'X01_STATUS_REQUIRED');
  const statuses: Readonly<Record<number, readonly string[]>> = { 0: ['conformant'], 1: ['findings'], 2: ['usage-error'],
    3: ['execution-error'], 4: ['unsupported', 'inconclusive'], 5: ['cancelled'], 6: ['partial'] };
  assert.equal(statuses[exit]?.includes(String(value.status)), true, 'X01_STATUS_EXIT_MISMATCH');
  const checks = ['inventory-v1', 'inventory-v2', 'catalog-roles', 'catalog-tables', 'catalog-policies', 'catalog-grants',
    'artifact-plan', 'artifact-write', 'artifact-check', 'probe-preflight', 'probe-missing', 'probe-a', 'probe-b', 'probe-missing-after', 'catalog-indexes', 'batch-dispatch'];
  const codes = ['ARGV_INVALID', 'INVENTORY_INVALID', 'CATALOG_DRIFT', 'EXECUTION_FAILED', 'EVIDENCE_INSUFFICIENT', 'SURFACE_UNSUPPORTED', 'CANCELLED',
    'ARTIFACT_MISMATCH', 'DESTINATION_CONFLICT', 'PROBE_LEAK', 'PROBE_ORACLE_MISMATCH', 'CONTEXT_PREEXISTING', 'ACK_INVALID', 'DEADLINE_EXCEEDED', 'CLEANUP_FAILED', 'PARTIAL_WRITE'];
  assert.equal((value.checksExecuted as string[]).every(check => checks.includes(check)), true, 'X01_UNKNOWN_CHECK');
  assert.equal((value.findings as Record<string, unknown>[]).every(finding => codes.includes(String(finding.code))
    && Object.entries(finding).every(([key, index]) => key === 'code' || (Number.isSafeInteger(index) && Number(index) >= 0))), true, 'X01_UNKNOWN_FINDING_OR_INDEX');
  if (schema === 3) {
    const details = value.details as Record<string, unknown>;
    const variants: Readonly<Record<string, readonly string[]>> = { init: ['mode', 'files', 'cleanup'], check: ['artifacts'], probe: ['cases'],
      indexes: ['observations', 'recommendations'], batch: ['targets', 'stopReason', 'cleanup'] };
    assert.equal(JSON.stringify(Object.keys(details).sort()) === JSON.stringify([...(variants[command] ?? [])].sort()), true, 'X01_DETAILS_VARIANT');
  }
  if (exit === 0) assert.equal(value.status === 'conformant' && result.stderr === '', true, 'X01_SUCCESS_CONTRACT');
  else assert.equal(/^(?:findings|usage-error|execution-error|inconclusive|unsupported|cancelled|partial): [A-Z_, ]+\n$/.test(result.stderr), true, 'X01_STDERR_NOT_SANITIZED');
  return value as Report;
}
function hasFinding(report: Report, code: string): boolean { return report.findings.some(item => item.code === code); }
function noProtectedChecks(report: Report): void {
  const checks = ['probe-missing', 'probe-a', 'probe-b', 'probe-missing-after'];
  assert.equal(report.checksExecuted.some(value => checks.includes(value)), false, 'X01_UNEXECUTED_CHECK_CLAIMED');
  requireThat(Array.isArray(report.details.cases), 'X01_PROBE_CASES_REQUIRED');
  assert.equal(report.details.cases.every(value => object(value) && Array.isArray(value.checksExecuted)
    && !value.checksExecuted.some(check => typeof check === 'string' && checks.includes(check))), true, 'X01_UNEXECUTED_CASE_CHECK_CLAIMED');
}
function start(owned: Owned, argv: readonly string[], endpoints: readonly PrivateEndpoint[] = [], overrides: Readonly<Record<string, string>> = {}): Child {
  requireThat(!owned.signal.aborted, 'X01_ABORTED_BEFORE_CHILD');
  const env: NodeJS.ProcessEnv = { LANG: 'C', LC_ALL: 'C', TZ: 'UTC', DATABASE_URL: 'postgresql://%x01-private-password' };
  for (const [i, endpoint] of endpoints.entries()) {
    const uri = runtimeUri(endpoint); env[`X01_TARGET_${i}`] = uri;
    owned.secrets.add(uri); owned.secrets.add(endpoint.password); owned.secrets.add(encodeURIComponent(endpoint.password));
  }
  Object.assign(env, overrides);
  const child = spawn(process.execPath, [cli, ...argv], { cwd: owned.root, env, shell: false, stdio: ['pipe', 'pipe', 'pipe'] });
  child.stdin.end(); // No input/confirmation channel.
  let stdout = '', stderr = '', bytes = 0, deadline = false, overflow = false, launchFailed = false;
  const capture = (data: Buffer, stream: 'stdout' | 'stderr') => {
    bytes += data.length;
    if (bytes > 2 * 1024 * 1024) { overflow = true; child.kill('SIGKILL'); return; }
    if (stream === 'stdout') stdout += data.toString('utf8'); else stderr += data.toString('utf8');
  };
  child.stdout.on('data', (data: Buffer) => capture(data, 'stdout'));
  child.stderr.on('data', (data: Buffer) => capture(data, 'stderr'));
  child.on('error', () => { launchFailed = true; });
  child.stdin.on('error', () => { /* classified by close, no raw error logging */ });
  const abort = () => { child.kill('SIGTERM'); };
  owned.signal.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(() => { deadline = true; child.kill('SIGKILL'); }, 25_000);
  const tracked: Child = { process: child, done: new Promise<ChildResult>((resolve, reject) => {
    child.once('close', (code, signal) => {
      clearTimeout(timer); owned.signal.removeEventListener('abort', abort); owned.children.delete(tracked);
      if (launchFailed) reject(new Error('X01_CHILD_LAUNCH_FAILED'));
      else resolve({ code, signal, stdout, stderr, deadline, overflow });
    });
  }) };
  // Observe immediately even if assertions/observers fail before awaiting done.
  void tracked.done.catch(() => undefined); owned.children.add(tracked);
  if (owned.signal.aborted) abort(); return tracked;
}
async function run(owned: Owned, argv: readonly string[], endpoints: readonly PrivateEndpoint[] = [], overrides: Readonly<Record<string, string>> = {}): Promise<ChildResult> {
  return start(owned, argv, endpoints, overrides).done;
}
async function wireFor(owned: Owned, mode: CliX01WireMode = 'observe'): Promise<CliX01Wire> {
  const wire = await openCliX01Wire(await owned.fixture.endpoint(), mode); owned.wires.add(wire); return wire;
}
function probeArgs(owned: Owned, version: CliX01Version): string[] {
  return ['probe', '--inventory', owned.inventories[version], '--probe-plan', owned.plans[version], '--connection-env', 'X01_TARGET_0', '--json'];
}
async function assertDrained(owned: Owned, wire: CliX01Wire): Promise<void> {
  const end = performance.now() + 3_000;
  while (wire.sessions.some(session => !session.frontendClosed || !session.backendClosed) && performance.now() < end) await pause(5);
  assert.equal(wire.failure, false, 'X01_PROTOCOL_TRACE_FAILED');
  assert.equal(wire.sessions.every(session => session.frontendClosed && session.backendClosed), true, 'X01_SOCKET_RESIDUAL');
  assert.equal(wire.sessions.every(session => session.prohibitedActions === 0), true, 'X01_PRODUCT_MUTATION_OR_ROLE_CHANGE');
  assert.equal(wire.sessions.every(session => session.protectedReads === session.constrainedReads), true, 'X01_PROBE_SELECT_NOT_CONSTRAINED');
  const pids = await owned.fixture.cliX01RuntimeSessions();
  assert.equal(pids.length, 0, 'X01_RUNTIME_SESSION_RESIDUAL');
}
async function absent(local: LocalDocker, fixture: PostgresFixture): Promise<void> {
  for (const [kind, id] of [['container', fixture.evidence.container], ['network', fixture.evidence.network]] as const) {
    if (!id) continue; // No acquisition intention was realized.
    assert.equal(/^[a-f0-9]{64}$/.test(id), true, 'X01_UNKNOWN_OWNERSHIP_ID');
    const response = await local.docker.call({ phase: 'independent-absence', args: [kind, 'ls', '--no-trunc',
      ...(kind === 'container' ? ['--all'] : []), '--filter', `id=${id}`, '--format', '{{.ID}}'] });
    assert.equal(response.exit === 0 && response.stdout.trim() === '', true, 'X01_OWNED_RESOURCE_RESIDUAL');
  }
}
async function withFixture(kind: CliX01Case, work: (owned: Owned) => Promise<void>): Promise<void> {
  assert.ok(Number(process.versions.node.split('.')[0]) >= 26, 'X01_RUNTIME_TARGET_REQUIRED');
  const scope = signalScope();
  let local: LocalDocker | undefined, fixture: PostgresFixture | undefined, owned: Owned | undefined, root: string | undefined;
  let primary = false, primaryCode = 'X01_PRIVATE_FAILURE'; const cleanupFailures: string[] = [];
  try {
    local = await localDocker();
    root = await realpath(await mkdtemp(join(tmpdir(), 'cli-x01-owned-')));
    const children = new Set<Child>(), wires = new Set<CliX01Wire>();
    const native = local.docker;
    const guarded: Docker = { call: command => {
      if (command.phase === 'container-remove' || command.phase === 'network-remove') {
        if (children.size || [...wires].some(wire => wire.sessions.some(session => !session.frontendClosed || !session.backendClosed))) throw new HarnessError('PG_POOL_RESIDUAL');
      }
      return native.call(command);
    } };
    fixture = new PostgresFixture(guarded, scope.signal);
    owned = { root, fixture, signal: scope.signal, children, wires, secrets: new Set(),
      inventories: { 1: join(root, 'inventory-v1.json'), 2: join(root, 'inventory-v2.json') },
      plans: { 1: join(root, 'probe-v1.json'), 2: join(root, 'probe-v2.json') } };
    owned.secrets.add(fixture.evidence.run);
    for (const version of [1, 2] as const) {
      await writeFile(owned.inventories[version], JSON.stringify(cliX01Inventory(version)), { mode: 0o600 });
      await writeFile(owned.plans[version], JSON.stringify(cliX01ProbePlan(version)), { mode: 0o600 });
    }
    await fixture.preflight(); await fixture.acquire(); await fixture.ready(); await fixture.setupCliX01();
    // Only this harness applies generated SQL, after CLOSED independent validation.
    for (const version of [1, 2] as const) {
      const directory = join(root, `artifacts-v${version}`); await mkdir(directory, { mode: 0o700 });
      const generated = jsonReport(await run(owned, ['init', '--inventory', owned.inventories[version], '--out-dir', directory, '--json']), owned, 0, 'init');
      assert.equal(generated.checksExecuted.includes('artifact-write'), true, 'X01_INIT_WRITE_NOT_EXERCISED');
      await fixture.applyCliX01Artifacts(version, directory);
    }
    if (kind === 'setup-failure') {
      let failed = false;
      try { await fixture.configureCliX01Case(kind); } catch { failed = true; }
      assert.equal(failed, true, 'X01_SETUP_FAILURE_NOT_INJECTED');
    } else await fixture.configureCliX01Case(kind);
    await work(owned);
    await fixture.oracleCliX01();
  } catch (error) {
    // Never allow SQLSTATE/detail/cause/raw assertion values into node:test logs.
    primary = true;
    if (error instanceof HarnessError) primaryCode = safeCode(error);
    else if (error instanceof Error) primaryCode = /^X01_[A-Z_]+/.exec(error.message)?.[0] ?? 'X01_PRIVATE_FAILURE';
  } finally {
    if (owned) {
      const pending = [...owned.children];
      for (const child of pending) child.process.kill('SIGTERM');
      await Promise.allSettled(pending.map(child => child.done));
      if (owned.children.size) cleanupFailures.push('children');
      for (const wire of owned.wires) {
        try { await assertDrained(owned, wire); } catch { cleanupFailures.push('product-lifecycle'); }
        try { await wire.close(); } catch { cleanupFailures.push('wire'); }
      }
      if (fixture) {
        try { assert.equal((await fixture.cliX01RuntimeSessions()).length, 0, 'X01_SESSION_RESIDUAL'); }
        catch { cleanupFailures.push('sessions'); }
      }
    }
    if (fixture) {
      try { await fixture.cleanup(); } catch { cleanupFailures.push('fixture'); }
      if (local) { try { await absent(local, fixture); } catch { cleanupFailures.push('owned-absence'); } }
    }
    if (root) {
      try { await rm(root, { recursive: true, force: false }); await assert.rejects(lstat(root), { code: 'ENOENT' }); }
      catch { cleanupFailures.push('directory'); }
    }
    if (local) { try { await local.dispose(); } catch { cleanupFailures.push('docker-client'); } }
    scope.dispose();
  }
  if (primary || cleanupFailures.length) throw new Error(`X01_CASE_FAILED:${kind}:${primary ? primaryCode : 'cleanup'}:${cleanupFailures.join(',')}`);
}

test('019 PG18.6: independently provisioned init SQL, runtime identity and V1/V2 probes', async t => {
  await withFixture('baseline', async owned => {
    for (const version of [1, 2] as const) await t.test(`V${version}: same counts, distinct contents, duplicate multiplicities, missing before/after`, async () => {
      const wire = await wireFor(owned);
      const report = jsonReport(await run(owned, probeArgs(owned, version), [wire.endpoint]), owned, 0, 'probe');
      for (const check of ['probe-preflight', 'probe-missing', 'probe-a', 'probe-b', 'probe-missing-after']) assert.equal(report.checksExecuted.includes(check), true, 'X01_MISSING_POSITIVE_CHECK');
      for (const limitation of ['KNOWN_ROWS_READ_ONLY', 'OPERATOR_AUTH_NOT_VERIFIED', 'NO_CONCURRENT_ADMIN_CHANGES']) assert.equal(report.limitations.includes(limitation), true, 'X01_MISSING_PROBE_LIMITATION');
      assert.equal(wire.sessions.length, 1, 'X01_PROBE_SESSION_COUNT');
      const session = wire.sessions[0]!;
      assert.equal(session.authenticated && Number.isSafeInteger(session.backendPid), true, 'X01_NOT_AUTHENTICATED');
      assert.deepEqual(session.rowCounts, [0, 2, 2, 0], 'X01_REAL_ROWS_NOT_EXERCISED');
      assert.equal(session.readOnlyObserved && session.repeatableReadObserved && session.searchPathObserved, true, 'X01_REAL_TX_PREFLIGHT_NOT_OBSERVED');
      assert.equal(session.setters, version === 1 ? 2 : 6, 'X01_SETTER_COUNT');
      assert.equal(session.localSetters, session.setters, 'X01_SETTER_NOT_LOCAL');
      assert.equal(session.rollbackTo, 2, 'X01_SAVEPOINT_ROLLBACK_COUNT');
      assert.equal(session.rootRollbacks, 1, 'X01_ROOT_ROLLBACK_REQUIRED');
      assert.equal(session.notices, 0, 'X01_CUSTOM_FUNCTION_REACHED');
      assert.equal(session.events.at(-1), 'rollback-root', 'X01_ROOT_CLEANUP_ORDER');
      await assertDrained(owned, wire);
      for (const command of ['inventory', 'doctor']) {
        const argv = [command, '--inventory', owned.inventories[version], '--json'];
        if (command === 'doctor') argv.push('--connection-env', 'X01_TARGET_0');
        const before = wire.sessions.reduce((sum, item) => sum + item.protectedReads, 0);
        const legacy = jsonReport(await run(owned, argv, [wire.endpoint]), owned, 0, command, version);
        assert.equal(legacy.checksExecuted.some(check => check.startsWith('probe-')), false, 'X01_DOCTOR_BECAME_PROBE');
        assert.equal(wire.sessions.reduce((sum, item) => sum + item.protectedReads, 0), before, 'X01_LEGACY_DATA_READ');
      }
      await assertDrained(owned, wire);
    });
    await t.test('stale oracle and insufficient oracle cannot pass on count alone', async () => {
      const wire = await wireFor(owned);
      const plan = cliX01ProbePlan(1);
      const cases = plan.cases as Record<string, unknown>[];
      cases[0]!.expectedA = [['x01-tenant-A']]; // actual multiplicity 2
      await writeFile(owned.plans[1], JSON.stringify(plan), { mode: 0o600 });
      const mismatch = jsonReport(await run(owned, probeArgs(owned, 1), [wire.endpoint]), owned, 4, 'probe');
      assert.equal(hasFinding(mismatch, 'PROBE_ORACLE_MISMATCH'), true, 'X01_STALE_ORACLE_NOT_REPORTED');
      assert.equal(wire.sessions[0]!.protectedReads >= 2, true, 'X01_STALE_ORACLE_NOT_EXERCISED');
      for (const invalid of [[], [['x01-tenant-B'], ['x01-tenant-B']]]) {
        cases[0]!.expectedA = invalid;
        await writeFile(owned.plans[1], JSON.stringify(plan), { mode: 0o600 });
        const before = wire.sessions.reduce((sum, item) => sum + item.protectedReads, 0);
        const report = jsonReport(await run(owned, probeArgs(owned, 1), [wire.endpoint]), owned, 4, 'probe');
        noProtectedChecks(report);
        assert.equal(wire.sessions.reduce((sum, item) => sum + item.protectedReads, 0), before, 'X01_INSUFFICIENT_ORACLE_REACHED_DATA');
      }
      await writeFile(owned.plans[1], JSON.stringify(cliX01ProbePlan(1)), { mode: 0o600 });
      await assertDrained(owned, wire);
    });
    for (const [mode, exit, finding] of [
      ['ack-invalid', 3, 'ACK_INVALID'], ['setter-fail', 3, 'EXECUTION_FAILED'], ['rollback-fail', 3, 'EXECUTION_FAILED'], ['rollback-root-fail', 3, 'CLEANUP_FAILED'],
      ['drop-duplicate', 4, 'PROBE_ORACLE_MISMATCH'], ['cross-side', 1, 'PROBE_LEAK'], ['missing-after', 1, 'PROBE_LEAK'],
    ] as const) await t.test(`real PG + closed wire counterproof ${mode}; not physical policy conformance`, async () => {
      const wire = await wireFor(owned, mode);
      const report = jsonReport(await run(owned, probeArgs(owned, 1), [wire.endpoint]), owned, exit, 'probe');
      const session = wire.sessions[0]!;
      assert.equal(session.authenticated && session.faultApplied, true, 'X01_WIRE_FAULT_NOT_REACHED');
      assert.equal(hasFinding(report, finding), true, 'X01_WIRE_COUNTERPROOF_NOT_DETECTED');
      assert.equal(session.rootRollbacks, 1, 'X01_FAULT_MUST_ROOT_ROLLBACK');
      if (mode === 'ack-invalid' || mode === 'setter-fail') assert.equal(session.protectedReads, 1, 'X01_READ_AFTER_SETUP_FAILURE');
      if (mode === 'rollback-fail') assert.equal(session.protectedReads, 2, 'X01_READ_AFTER_ROLLBACK_FAILURE');
      if (mode === 'rollback-root-fail') assert.equal(session.protectedReads, 4, 'X01_CLEANUP_FAULT_NOT_AFTER_DATA_READS');
      await assertDrained(owned, wire);
    });
  });
});

const refusals: readonly CliX01Case[] = ['policy-function', 'extra-policy', 'dependency-denied', 'domain', 'generated', 'heap-am',
  'index-partial', 'index-expression', 'index-custom-am', 'index-custom-opclass'];
test('019 PG: pre-read guards refuse unknown/custom/planner surfaces without protected SELECT or trap execution', async t => {
  for (const kind of refusals) await t.test(kind, async () => {
    await withFixture(kind, async owned => {
      const wire = await wireFor(owned);
      const result = await run(owned, probeArgs(owned, 1), [wire.endpoint]);
      sanitized(result, owned);
      assert.equal(result.code === 1 || result.code === 4, true, 'X01_UNKNOWN_SURFACE_FALSE_PASS_OR_WRONG_ERROR');
      const report = jsonReport(result, owned, result.code!, 'probe');
      noProtectedChecks(report);
      assert.equal(wire.sessions.length, 1, 'X01_GUARD_NOT_CONNECTED');
      assert.equal(wire.sessions[0]!.protectedReads, 0, 'X01_UNKNOWN_SURFACE_PROTECTED_SELECT');
      assert.equal(wire.sessions[0]!.notices, 0, 'X01_UNKNOWN_SURFACE_EXECUTED_FUNCTION');
      if (kind === 'policy-function' || kind === 'dependency-denied') assert.equal(wire.sessions[0]!.deparses, 0, 'X01_GUARD_AFTER_UNSAFE_DEPARSE');
      await assertDrained(owned, wire);
      await pause(1100); // pg_stat_user_functions is cumulative, not current-query data.
      assert.equal(await owned.fixture.cliX01TrapCalls(), 0, 'X01_INDEPENDENT_FUNCTION_COUNTER_NONZERO');
    });
  });
  for (const [kind, version] of [['preexisting-text', 1], ['preexisting-array', 2]] as const) await t.test(kind, async () => {
    await withFixture(kind, async owned => {
      const wire = await wireFor(owned);
      const report = jsonReport(await run(owned, probeArgs(owned, version), [wire.endpoint]), owned, 4, 'probe');
      assert.equal(hasFinding(report, 'CONTEXT_PREEXISTING'), true, 'X01_PREEXISTING_CONTEXT_NOT_DETECTED');
      const session = wire.sessions[0]!;
      assert.equal(session.protectedReads === 0 && session.setters === 0, true, 'X01_PREEXISTING_CONTEXT_MUTATED_OR_READ');
      await assertDrained(owned, wire);
    });
  });
  await t.test('physical RLS-off leakage counterexample is caught before reads, not called probe conformance', async () => {
    await withFixture('rls-off', async owned => {
      const wire = await wireFor(owned);
      const report = jsonReport(await run(owned, probeArgs(owned, 1), [wire.endpoint]), owned, 1, 'probe');
      assert.equal(hasFinding(report, 'CATALOG_DRIFT'), true, 'X01_PHYSICAL_LEAK_COUNTERPROOF_NOT_DETECTED');
      assert.equal(wire.sessions[0]!.protectedReads, 0, 'X01_DRIFT_READ_DATA'); await assertDrained(owned, wire);
    });
  });
  await t.test('physical missing duplicate row invalidates stale oracle, not zero-evidence pass', async () => {
    await withFixture('missing-row', async owned => {
      const wire = await wireFor(owned);
      const report = jsonReport(await run(owned, probeArgs(owned, 1), [wire.endpoint]), owned, 4, 'probe');
      assert.equal(hasFinding(report, 'PROBE_ORACLE_MISMATCH'), true, 'X01_PHYSICAL_STALE_ORACLE_FALSE_PASS');
      assert.equal(wire.sessions[0]!.rowCounts[1], 1, 'X01_PHYSICAL_MISSING_ROW_NOT_EXERCISED'); await assertDrained(owned, wire);
    });
  });
});

type Observation = { tableIndex: number; bindingIndex: number; indexOrdinal: number; valid: boolean; ready: boolean; live: boolean; method: string; leading: boolean; partial: boolean; expression: boolean };
function observations(report: Report): Observation[] {
  const values = report.details.observations;
  requireThat(Array.isArray(values), 'X01_INDEX_OBSERVATIONS_REQUIRED');
  for (const value of values) requireThat(object(value) && Object.keys(value).sort().join(',') === 'bindingIndex,expression,indexOrdinal,leading,live,method,partial,ready,tableIndex,valid'
    && [value.valid, value.ready, value.live, value.leading, value.partial, value.expression].every(flag => typeof flag === 'boolean')
    && (value.method === 'btree' || value.method === 'other') && [value.tableIndex, value.bindingIndex, value.indexOrdinal].every(index => Number.isSafeInteger(index) && Number(index) >= 0), 'X01_INDEX_OBSERVATION_SHAPE');
  return values as Observation[];
}
test('019 PG: bounded index catalog advice, never DDL/performance/isolation claim', async t => {
  for (const kind of ['baseline', 'index-leading', 'index-include', 'index-partial', 'index-expression', 'index-custom-am', 'index-custom-opclass',
    'index-invalid', 'index-not-ready', 'index-not-live', 'index-limit', 'index-overflow'] as const) await t.test(kind, async () => {
    await withFixture(kind, async owned => {
      const wire = await wireFor(owned);
      const report = jsonReport(await run(owned, ['indexes', '--inventory', owned.inventories[1], '--connection-env', 'X01_TARGET_0', '--json'], [wire.endpoint]), owned, kind === 'index-overflow' ? 4 : 0, 'indexes');
      assert.equal(report.limitations.includes('INDEX_ADVISORY_ONLY'), true, 'X01_INDEX_ADVISORY_LIMITATION');
      const observed = observations(report);
      if (kind === 'index-overflow') assert.equal(observed.length === 0 && Array.isArray(report.details.recommendations) && report.details.recommendations.length === 0, true, 'X01_OVERFLOW_NOT_INCONCLUSIVE');
      else {
        assert.equal(observed.length, kind === 'baseline' ? 0 : kind === 'index-limit' ? 4096 : 1, 'X01_INDEX_COUNT');
        const first = observed[0];
        if (first) {
          assert.equal(first.tableIndex === 0 && first.bindingIndex === 0 && first.indexOrdinal === 0, true, 'X01_INDEX_POSITION');
          assert.equal(first.partial, kind === 'index-partial', 'X01_INDEX_PARTIAL_FLAG');
          assert.equal(first.expression, kind === 'index-expression', 'X01_INDEX_EXPRESSION_FLAG');
          if (kind === 'index-include') assert.equal(first.leading, false, 'X01_INCLUDE_MUST_NOT_COUNT_AS_LEADING');
          if (kind === 'index-invalid') assert.equal(first.valid, false, 'X01_INVALID_INDEX_FLAG');
          if (kind === 'index-not-ready') assert.equal(first.ready, false, 'X01_NOT_READY_INDEX_FLAG');
          if (kind === 'index-not-live') assert.equal(first.live, false, 'X01_NOT_LIVE_INDEX_FLAG');
          if (kind === 'index-custom-am') assert.equal(first.method, 'other', 'X01_CUSTOM_METHOD_MISCLASSIFIED');
        }
        const recommendations = report.details.recommendations;
        requireThat(Array.isArray(recommendations), 'X01_INDEX_RECOMMENDATIONS_REQUIRED');
        assert.equal(recommendations.length, kind === 'index-leading' || kind === 'index-limit' ? 0 : 1, 'X01_INDEX_ADVISORY_MISSING_OR_FALSE');
        if (recommendations.length) assert.equal(JSON.stringify(recommendations) === JSON.stringify([{ tableIndex: 0, bindingIndex: 0, code: 'REVIEW_LEADING_INDEX' }]), true, 'X01_RECOMMENDATION_NOT_CLOSED');
      }
      assert.equal(wire.sessions[0]!.protectedReads === 0 && wire.sessions[0]!.notices === 0 && wire.sessions[0]!.setters === 0, true, 'X01_INDEXES_EXECUTED_DATA_OR_FUNCTION');
      await assertDrained(owned, wire);
      // Catalog advice cannot change RLS status or execute CREATE INDEX.
      const doctor = jsonReport(await run(owned, ['doctor', '--inventory', owned.inventories[1], '--connection-env', 'X01_TARGET_0', '--json'], [wire.endpoint]), owned, 0, 'doctor', 1);
      assert.equal(doctor.status, 'conformant'); await assertDrained(owned, wire);
    });
  });
});

interface Target { command: 'doctor' | 'indexes' | 'probe'; inventoryPath: string; connectionEnv: string; probePlanPath?: string; }
async function batchFile(owned: Owned, targets: readonly Target[], concurrency = 2, deadlineMs = 10_000): Promise<string> {
  const file = join(owned.root, 'batch.json'); await writeFile(file, JSON.stringify({ version: 1, concurrency, deadlineMs, targets }), { mode: 0o600 }); return file;
}
function batchTargets(owned: Owned, commands: readonly ('doctor' | 'indexes' | 'probe')[]): Target[] {
  return commands.map((command, index) => ({ command, inventoryPath: owned.inventories[1], connectionEnv: `X01_TARGET_${index}`,
    ...(command === 'probe' ? { probePlanPath: owned.plans[1] } : {}) }));
}
function targetReports(report: Report): Record<string, unknown>[] {
  const targets = report.details.targets;
  requireThat(Array.isArray(targets), 'X01_BATCH_TARGETS_REQUIRED');
  for (const [i, target] of targets.entries()) requireThat(object(target) && Object.keys(target).sort().join(',') === 'command,exitCode,report,state,targetIndex'
    && target.targetIndex === i && ['completed', 'interrupted', 'not-started'].includes(String(target.state)), 'X01_BATCH_TARGET_SHAPE_OR_ORDER');
  for (const target of targets as Record<string, unknown>[]) {
    if (target.state === 'not-started') {
      assert.equal(target.exitCode === null && target.report === null, true, 'X01_UNSTARTED_RESULT_FABRICATED');
      continue;
    }
    requireThat(object(target.report), 'X01_NESTED_REPORT_REQUIRED');
    const nested = target.report;
    const fields = ['schemaVersion', 'command', 'status', 'scope', 'checksExecuted', 'findings', 'limitations', 'summary', ...(nested.schemaVersion === 3 ? ['details'] : [])];
    assert.equal(JSON.stringify(Object.keys(nested).sort()) === JSON.stringify(fields.sort()), true, 'X01_NESTED_REPORT_SHAPE');
    assert.equal(nested.command === target.command && (nested.schemaVersion === 1 || nested.schemaVersion === 2 || nested.schemaVersion === 3), true, 'X01_NESTED_REPORT_IDENTITY');
    const statuses: Readonly<Record<number, readonly string[]>> = { 0: ['conformant'], 1: ['findings'], 2: ['usage-error'],
      3: ['execution-error'], 4: ['unsupported', 'inconclusive'], 5: ['cancelled'] };
    assert.equal(Number.isSafeInteger(target.exitCode) && statuses[Number(target.exitCode)]?.includes(String(nested.status)), true, 'X01_NESTED_STATUS_EXIT_MISMATCH');
    assert.equal(Array.isArray(nested.checksExecuted) && Array.isArray(nested.findings) && Array.isArray(nested.limitations)
      && object(nested.scope) && typeof nested.summary === 'string', true, 'X01_NESTED_REPORT_COLLECTIONS');
  }
  return targets as Record<string, unknown>[];
}
test('019 PG/process: batch validation, independent clients, concurrency, FIFO, deadline and connected signals', async t => {
  await withFixture('baseline', async owned => {
    await t.test('all referenced documents and all URIs validate before first connection', async () => {
      const wire = await wireFor(owned);
      const targets = batchTargets(owned, ['doctor', 'probe']);
      const valid = { ...targets[1]! };
      for (const invalid of ['inventory', 'probe', 'uri'] as const) {
        targets[1] = { ...valid, ...(invalid === 'inventory' ? { inventoryPath: join(owned.root, 'absent.json') }
          : invalid === 'probe' ? { probePlanPath: join(owned.root, 'absent-private.json') } : {}) };
        const file = await batchFile(owned, targets);
        const result = await run(owned, ['batch', '--batch', file, '--json'], [wire.endpoint, wire.endpoint], invalid === 'uri' ? { X01_TARGET_1: 'postgresql://%x01-private-password' } : {});
        const report = jsonReport(result, owned, 2, 'batch');
        assert.equal(targetReports(report).length, 0, 'X01_INVALID_BATCH_HAS_EXECUTED_TARGETS');
        assert.equal(wire.sessions.length, 0, 'X01_BATCH_CONNECTED_BEFORE_FULL_VALIDATION');
      }
    });
    for (const concurrency of [1, 2, 4]) await t.test(`complete FIFO batch; configured concurrency ${concurrency}`, async () => {
      const wires: CliX01Wire[] = [];
      for (let i = 0; i < 8; i++) wires.push(await wireFor(owned, 'hold-authenticated'));
      const targets = batchTargets(owned, ['probe', 'doctor', 'indexes', 'probe', 'doctor', 'indexes', 'probe', 'doctor']);
      const file = await batchFile(owned, targets, concurrency);
      const child = start(owned, ['batch', '--batch', file, '--json'], wires.map(wire => wire.endpoint));
      await Promise.all(wires.slice(0, concurrency).map(wire => wire.waitAuthenticated(1)));
      assert.equal(wires.slice(concurrency).every(wire => wire.sessions.length === 0), true, 'X01_CONCURRENCY_EXCEEDED_BEFORE_RELEASE');
      for (let i = 0; i < wires.length; i++) {
        wires[i]!.releaseAuthenticated();
        const next = i + concurrency;
        if (next < wires.length) {
          await wires[next]!.waitAuthenticated(1);
          assert.equal(wires.slice(next + 1).every(wire => wire.sessions.length === 0), true, 'X01_FIFO_QUEUE_SKIPPED');
          const active = wires.reduce((sum, wire) => sum + wire.sessions.filter(session => !session.backendClosed).length, 0);
          assert.equal(active <= concurrency, true, 'X01_AGGREGATE_CONCURRENCY_EXCEEDED');
        }
      }
      const report = jsonReport(await child.done, owned, 0, 'batch');
      const results = targetReports(report);
      assert.equal(results.length, targets.length);
      assert.equal(results.every((target, i) => target.state === 'completed' && target.exitCode === 0 && target.command === targets[i]!.command && object(target.report)), true, 'X01_BATCH_COMPLETE_TARGET_CONTRACT');
      assert.equal(report.details.stopReason === 'none' && report.details.cleanup === 'complete', true, 'X01_BATCH_COMPLETE_LIFECYCLE');
      const pids = wires.flatMap(wire => wire.sessions.map(session => session.backendPid));
      assert.equal(pids.length === 8 && new Set(pids).size === 8 && pids.every(pid => Number.isSafeInteger(pid)), true, 'X01_BATCH_REUSED_CLIENT');
      for (const wire of wires) { assert.equal(wire.sessions.length, 1); await assertDrained(owned, wire); }
    });
    await t.test('FIFO and concurrency bound are measured with authenticated blocked clients, not inferred from output order', async () => {
      const wires: CliX01Wire[] = [];
      for (let i = 0; i < 6; i++) wires.push(await wireFor(owned, 'hold-authenticated'));
      const file = await batchFile(owned, batchTargets(owned, Array.from({ length: 6 }, () => 'doctor' as const)), 2, 1000);
      const child = start(owned, ['batch', '--batch', file, '--json'], wires.map(wire => wire.endpoint));
      await Promise.all(wires.slice(0, 2).map(wire => wire.waitAuthenticated(1)));
      assert.equal(wires.slice(2).every(wire => wire.sessions.length === 0), true, 'X01_BATCH_NOT_FIFO_OR_CONCURRENCY_EXCEEDED');
      const report = jsonReport(await child.done, owned, 3, 'batch');
      assert.equal(report.details.stopReason, 'deadline', 'X01_DEADLINE_NOT_REPORTED');
      const targets = targetReports(report);
      assert.equal(targets.slice(0, 2).every(target => target.state === 'interrupted'), true, 'X01_ACTIVE_TARGETS_NOT_INTERRUPTED');
      assert.equal(targets.slice(2).every(target => target.state === 'not-started' && target.exitCode === null && target.report === null), true, 'X01_QUEUED_TARGETS_INVENTED');
      assert.equal(wires.reduce((sum, wire) => sum + wire.sessions.length, 0), 2, 'X01_DEADLINE_STARTED_EXTRA_CLIENT');
      for (const wire of wires) await assertDrained(owned, wire);
    });
    await t.test('deadline subset alone emits6 and preserves a completed report', async () => {
      const first = await wireFor(owned), held = await wireFor(owned, 'hold-authenticated'), queued = await wireFor(owned);
      const file = await batchFile(owned, batchTargets(owned, ['doctor', 'doctor', 'indexes']), 1, 1000);
      const child = start(owned, ['batch', '--batch', file, '--json'], [first.endpoint, held.endpoint, queued.endpoint]);
      await held.waitAuthenticated(1);
      const report = jsonReport(await child.done, owned, 6, 'batch');
      const targets = targetReports(report);
      assert.equal(targets[0]!.state === 'completed' && targets[0]!.exitCode === 0 && object(targets[0]!.report), true, 'X01_COMPLETED_REPORT_LOST');
      assert.equal(targets[1]!.state === 'interrupted' && targets[2]!.state === 'not-started', true, 'X01_PARTIAL_STATES_WRONG');
      assert.equal(report.details.stopReason, 'deadline');
      assert.equal(queued.sessions.length, 0, 'X01_DEADLINE_STARTED_QUEUE');
      for (const wire of [first, held, queued]) await assertDrained(owned, wire);
    });
    await t.test('complete mixture retains finding1, operational3 and unsupported4, not partial6', async () => {
      const success = await wireFor(owned), unavailable = await wireFor(owned), unknown = await wireFor(owned), drift = await wireFor(owned);
      const targets = batchTargets(owned, ['doctor', 'doctor', 'probe', 'doctor']);
      const inventory = cliX01Inventory(1), tables = inventory.tables as Record<string, unknown>[];
      tables.push({ ...tables[0]!, name: 'missing_declared_table' });
      const driftPath = join(owned.root, 'declared-drift.json'); await writeFile(driftPath, JSON.stringify(inventory), { mode: 0o600 });
      targets[3] = { ...targets[3]!, inventoryPath: driftPath };
      const insufficient = cliX01ProbePlan(1); (insufficient.cases as Record<string, unknown>[])[0]!.expectedA = [];
      const privatePlan = join(owned.root, 'insufficient.json'); await writeFile(privatePlan, JSON.stringify(insufficient), { mode: 0o600 });
      targets[2] = { ...targets[2]!, probePlanPath: privatePlan };
      const file = await batchFile(owned, targets);
      const wrong = new URL(runtimeUri(unavailable.endpoint)); wrong.password = 'x01-private-password';
      const report = jsonReport(await run(owned, ['batch', '--batch', file, '--json'], [success.endpoint, unavailable.endpoint, unknown.endpoint, drift.endpoint], { X01_TARGET_1: wrong.toString() }), owned, 3, 'batch');
      const results = targetReports(report);
      assert.equal(results.map(target => target.exitCode).join(','), '0,3,4,1', 'X01_MIXED_RESULTS_LOST');
      assert.equal(results.every(target => target.state === 'completed') && report.details.stopReason === 'none', true, 'X01_COMPLETE_MIXTURE_IS_NOT_PARTIAL');
      for (const wire of [success, unavailable, unknown, drift]) await assertDrained(owned, wire);
      const findingAndUnsupported = [{ ...targets[3]!, connectionEnv: 'X01_TARGET_0' }, { ...targets[2]!, connectionEnv: 'X01_TARGET_1' }];
      const smaller = await batchFile(owned, findingAndUnsupported);
      const mixed = jsonReport(await run(owned, ['batch', '--batch', smaller, '--json'], [drift.endpoint, unknown.endpoint]), owned, 1, 'batch');
      assert.equal(targetReports(mixed).map(target => target.exitCode).join(','), '1,4', 'X01_FINDING_PRECEDENCE');
      assert.equal(mixed.details.stopReason, 'none', 'X01_MIXED_IS_NOT_PARTIAL');
      for (const wire of [drift, unknown]) await assertDrained(owned, wire);
    });
    await t.test('real root-rollback cleanup failure has precedence3 over completed success', async () => {
      const success = await wireFor(owned), broken = await wireFor(owned, 'rollback-root-fail');
      const file = await batchFile(owned, batchTargets(owned, ['doctor', 'probe']));
      const report = jsonReport(await run(owned, ['batch', '--batch', file, '--json'], [success.endpoint, broken.endpoint]), owned, 3, 'batch');
      assert.equal(broken.sessions[0]!.faultApplied, true, 'X01_CLEANUP_FAULT_NOT_REACHED');
      assert.equal(report.details.cleanup, 'failed', 'X01_BATCH_CLEANUP_FAILURE_HIDDEN');
      const targets = targetReports(report);
      assert.equal(targets[0]!.exitCode === 0 && targets[1]!.exitCode === 3, true, 'X01_CLEANUP_FAILURE_ERASED_TARGET_RESULTS');
      for (const wire of [success, broken]) await assertDrained(owned, wire);
    });
    for (const signal of ['SIGINT', 'SIGTERM'] as const) for (const command of ['probe', 'batch'] as const) await t.test(`${command} ${signal} AFTER real authentication drains sockets and sessions`, async () => {
      const completed = await wireFor(owned), held = await wireFor(owned, 'hold-authenticated'), queued = await wireFor(owned);
      const inventory = cliX01Inventory(1), tables = inventory.tables as Record<string, unknown>[];
      tables.push({ ...tables[0]!, name: 'missing_declared_table' });
      const driftPath = join(owned.root, 'cancel-drift.json'); await writeFile(driftPath, JSON.stringify(inventory), { mode: 0o600 });
      const targets = batchTargets(owned, ['doctor', 'doctor', 'indexes']); targets[0] = { ...targets[0]!, inventoryPath: driftPath };
      const argv = command === 'probe' ? probeArgs(owned, 1)
        : ['batch', '--batch', await batchFile(owned, targets, 1, 10_000), '--json'];
      const child = start(owned, argv, command === 'probe' ? [held.endpoint, queued.endpoint] : [completed.endpoint, held.endpoint, queued.endpoint]);
      await held.waitAuthenticated(1);
      assert.equal(held.sessions[0]!.authenticated && Number.isSafeInteger(held.sessions[0]!.backendPid), true, 'X01_SIGNAL_SENT_BEFORE_AUTH');
      assert.equal(child.process.kill(signal), true, 'X01_SIGNAL_NOT_DELIVERED');
      const report = jsonReport(await child.done, owned, 5, command);
      if (command === 'batch') {
        assert.equal(report.details.stopReason, 'cancelled');
        const targets = targetReports(report);
        assert.equal(targets[0]!.state === 'completed' && targets[0]!.exitCode === 1 && object(targets[0]!.report), true, 'X01_CANCEL_LOST_PRIOR_FINDING');
        assert.equal(targets[1]!.state === 'interrupted' && targets[2]!.state === 'not-started', true, 'X01_CANCELLED_TARGET_STATES');
      }
      assert.equal(queued.sessions.length, 0, 'X01_CANCEL_STARTED_QUEUED_TARGET');
      await assertDrained(owned, completed); await assertDrained(owned, held); await assertDrained(owned, queued);
    });
  });
});

test('019 owned setup failure still verifies teardown in this execution', async () => {
  assert.equal(CLI_X01_CASES.includes('setup-failure'), true);
  await withFixture('setup-failure', async owned => {
    assert.equal((await owned.fixture.cliX01RuntimeSessions()).length, 0, 'X01_SETUP_FAILURE_LEFT_SESSION');
    await owned.fixture.oracleCliX01();
  });
});
