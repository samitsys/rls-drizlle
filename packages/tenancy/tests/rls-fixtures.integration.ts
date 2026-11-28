// Explicit real PostgreSQL lane. Never discovered as a node:test suite.
import { fork } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import type { Pool, PoolClient } from 'pg';
import {
  childEnvironment, HarnessError, LIMITS, localDocker, PostgresFixture, safeCode, signalScope,
} from './support/postgres-harness.js';
import type { Docker, LocalDocker } from './support/postgres-harness.js';
import { executeRlsFixture, HOST_LIMITS, rlsBaseline, RLS_PROFILES, RLS_TENANTS } from './support/rls-fixture.js';
import type { RlsProfile, RlsRow, RlsRunResult, RlsWork } from './support/rls-fixture.js';

const expectedErrors: { ordinal: number; expected: string; actual: string }[] = [];
function requireCase(value: unknown, code = 'RLS_ASSERTION_FAILED'): asserts value { if (!value) throw new HarnessError(code); }
const quote = (value: string): string => `"${value.replaceAll('"', '""')}"`;
const physical = (profile: RlsProfile, child = false) => `${quote(profile.schema)}.${quote(child ? profile.child : profile.parent)}`;
function barrier() {
  let resolve!: () => void;
  const promise = new Promise<void>(done => { resolve = done; });
  return { promise, resolve };
}
async function expectPg(work: () => Promise<unknown>, expected: string): Promise<void> {
  try { await work(); } catch (error) {
    const actual = typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string' && /^[A-Z0-9]{5}$/.test(error.code) ? error.code : 'NON_SQLSTATE';
    expectedErrors.push({ ordinal: expectedErrors.length + 1, expected, actual });
    requireCase(typeof error === 'object' && error !== null && 'code' in error && error.code === expected, 'RLS_EXPECTED_ERROR');
    return;
  }
  expectedErrors.push({ ordinal: expectedErrors.length + 1, expected, actual: 'NO_ERROR' });
  throw new HarnessError('RLS_EXPECTED_ERROR');
}
async function transaction<T>(pool: Pool, profile: RlsProfile, tenant: string, work: (client: PoolClient) => Promise<T>, commit = false): Promise<T> {
  const client = await pool.connect();
  let failed = false;
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_catalog.set_config($1,$2,true)', [profile.key, tenant]);
    const result = await work(client);
    await client.query(commit ? 'COMMIT' : 'ROLLBACK');
    return result;
  } catch (error) {
    failed = true;
    try { await client.query('ROLLBACK'); } catch { /* Fixture discards below; the primary still fails. */ }
    throw error;
  } finally { client.release(failed); }
}
function sorted(rows: readonly RlsRow[]): RlsRow[] {
  const index = new Map<string, number>(RLS_PROFILES.map((profile, i) => [profile.name, i]));
  return [...rows].sort((a, b) => (index.get(a[0])! - index.get(b[0])!) || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
}
interface CaseEvidence { profile: string; cases: string[]; }
async function semantics(context: RlsWork, reports: CaseEvidence[]): Promise<void> {
  const { fixture, pool } = context;
  const baseline = rlsBaseline(fixture.evidence.run);
  for (const profile of RLS_PROFILES) {
    const cases: string[] = [];
    reports.push({ profile: profile.name, cases });
    const table = physical(profile);
    const child = physical(profile, true);
    const tenant = quote(profile.tenantColumn);
    const value = quote(profile.valueColumn);
    const parent = quote(profile.parentColumn);
    const [a, b] = RLS_TENANTS[profile.type];
    const select = `SELECT id,${tenant}::text AS tenant,${value} AS value FROM ${table} ORDER BY id`;
    const childSelect = `SELECT id,${tenant}::text AS tenant,${value} AS value,${parent} AS parent FROM ${child} ORDER BY id`;
    requireCase((await pool.query(select)).rows.length === 0);
    cases.push('missing-setting-closed');
    for (const [i, identity] of RLS_TENANTS[profile.type].entries()) {
      await transaction(pool, profile, identity, async client => {
        const parents = await client.query<Record<string, unknown>>(select);
        const children = await client.query<Record<string, unknown>>(childSelect);
        requireCase(JSON.stringify(parents.rows) === JSON.stringify([{ id: i + 1, tenant: identity, value: `${fixture.evidence.run}_${['A', 'B', 'C'][i]}` }]));
        requireCase(JSON.stringify(children.rows) === JSON.stringify([{ id: i + 11, tenant: identity, value: `${fixture.evidence.run}_child_${['A', 'B', 'C'][i]}`, parent: i + 1 }]));
      });
    }
    cases.push('exact-ABC-parents-children');
    await transaction(pool, profile, '', async client => { requireCase((await client.query(select)).rows.length === 0); });
    if (profile.type === 'uuid') await expectPg(() => transaction(pool, profile, 'invalid-uuid', client => client.query(select)), '22P02');
    cases.push(profile.type === 'uuid' ? 'empty-closed-invalid-uuid-error' : 'empty-closed');

    await transaction(pool, profile, a, async client => {
      const insert = await client.query<Record<string, unknown>>(`INSERT INTO ${table} (${tenant},id,${value}) VALUES ($1,101,$2) RETURNING id`, [a, 'own_insert']);
      requireCase(insert.rows.length === 1 && insert.rows[0]?.id === 101);
      const update = await client.query<Record<string, unknown>>(`UPDATE ${table} SET ${value}=$1 WHERE id=101 RETURNING ${value} AS value`, ['own_update']);
      requireCase(update.rows.length === 1 && update.rows[0]?.value === 'own_update');
      const deleted = await client.query<Record<string, unknown>>(`DELETE FROM ${table} WHERE id=101 RETURNING id`);
      requireCase(deleted.rows.length === 1 && deleted.rows[0]?.id === 101);
      await client.query(`UPDATE ${table} SET ${value}='rolled_back' WHERE id=1`);
    });
    await fixture.oracleRls(baseline);
    cases.push('own-insert-update-delete-returning-rollback-oracle');

    await expectPg(() => transaction(pool, profile, a, client => client.query(`INSERT INTO ${table} (${tenant},id,${value}) VALUES ($1,102,'cross')`, [b])), '42501');
    // PG18 evaluates this RLS WITH CHECK before the NOT NULL violation: exact
    // observed SQLSTATE is 42501, not 23502. Both mechanisms remain installed.
    await expectPg(() => transaction(pool, profile, a, client => client.query(`INSERT INTO ${table} (id,${value}) VALUES (102,'missing')`)), '42501');
    await expectPg(() => pool.query(`INSERT INTO ${table} (${tenant},id,${value}) VALUES ($1,102,'no_context')`, [a]), '42501');
    await expectPg(() => transaction(pool, profile, a, client => client.query(`UPDATE ${table} SET ${tenant}=$1 WHERE id=1`, [b])), '42501');
    await transaction(pool, profile, a, async client => {
      requireCase((await client.query(`UPDATE ${table} SET ${value}='cross' WHERE id=2 RETURNING id`)).rows.length === 0);
      requireCase((await client.query(`DELETE FROM ${table} WHERE id=2 RETURNING id`)).rows.length === 0);
    });
    await fixture.oracleRls();
    cases.push('cross-missing-null-tenant-writes-denied-update-tenant-denied-cross-invisible');

    await expectPg(() => transaction(pool, profile, a, client => client.query(`INSERT INTO ${table} (${tenant},id,${value}) VALUES ($1,103,'bulk_own'),($2,104,'bulk_cross')`, [a, b])), '42501');
    await fixture.oracleRls();
    cases.push('mixed-bulk-atomic-oracle');
    await transaction(pool, profile, a, async client => {
      const upsert = await client.query<Record<string, unknown>>(`INSERT INTO ${table} (${tenant},id,${value}) VALUES ($1,1,'upsert_own')
        ON CONFLICT (${tenant},id) DO UPDATE SET ${value}=excluded.${value} RETURNING ${value} AS value`, [a]);
      requireCase(upsert.rows.length === 1 && upsert.rows[0]?.value === 'upsert_own');
    });
    await expectPg(() => transaction(pool, profile, a, client => client.query(`INSERT INTO ${table} (${tenant},id,${value}) VALUES ($1,2,'upsert_cross')
      ON CONFLICT (${tenant},id) DO UPDATE SET ${value}=excluded.${value}`, [b])), '42501');
    await expectPg(() => transaction(pool, profile, a, client => client.query(`INSERT INTO ${table} (${tenant},id,${value}) VALUES ($1,105,$2)`, [a, `${fixture.evidence.run}_A`])), '23505');
    await transaction(pool, profile, a, async client => {
      // Same value as invisible tenant B is legal because unique is tenant-scoped.
      await client.query(`INSERT INTO ${table} (${tenant},id,${value}) VALUES ($1,105,$2)`, [a, `${fixture.evidence.run}_B`]);
    });
    await expectPg(() => transaction(pool, profile, a, client => client.query(`INSERT INTO ${child} (${tenant},id,${parent},${value}) VALUES ($1,111,2,'cross_fk')`, [a])), '23503');
    await fixture.oracleRls();
    cases.push('own-upsert-cross-upsert-denied-tenant-unique-composite-fk-limit');

    await transaction(pool, profile, a, async client => {
      await client.query(`INSERT INTO ${table} (${tenant},id,${value}) VALUES ($1,101,'committed')`, [a]);
    }, true);
    await fixture.oracleRls(sorted([...baseline, [profile.name, 'parent:101', a, 'committed', '']]));
    await transaction(pool, profile, a, async client => {
      requireCase((await client.query(`DELETE FROM ${table} WHERE id=101 RETURNING id`)).rows.length === 1);
    }, true);
    await fixture.oracleRls();
    cases.push('commit-independent-exact-oracle-delete-restore');

    await transaction(pool, profile, a, async client => {
      // An explicitly trusted SQL caller can forge the GUC: this is not a SQL sandbox.
      await client.query('SELECT pg_catalog.set_config($1,$2,true)', [profile.key, b]);
      const forged = await client.query<Record<string, unknown>>(select);
      requireCase(forged.rows.length === 1 && forged.rows[0]?.tenant === b && forged.rows[0]?.id === 2);
    });
    requireCase((await pool.query(select)).rows.length === 0);
    await expectPg(() => pool.query(`TRUNCATE ${child}`), '42501');
    await expectPg(() => pool.query(`ALTER TABLE ${table} DISABLE ROW LEVEL SECURITY`), '42501');
    await expectPg(() => pool.query(`CREATE TABLE ${quote(profile.schema)}.forbidden(id int)`), '42501');
    cases.push('trusted-sql-guc-forgery-limit-local-reset-no-truncate-ddl');
    if (profile.name === 'override') {
      const defaultProfile = RLS_PROFILES[0];
      await transaction(pool, defaultProfile, a, async client => { requireCase((await client.query(select)).rows.length === 0); });
      cases.push('wrong-key-closed');
    }
  }
  await expectPg(() => pool.query('SET ROLE fixture_admin'), '42501');
  await expectPg(() => pool.query('CREATE TEMP TABLE forbidden(id int)'), '42501');
  for (const kind of ['dataset', 'missing-row', 'policy'] as const) await fixture.counterproofRls(kind);
  await fixture.oracleRls();
}

async function absent(local: LocalDocker, result: RlsRunResult): Promise<void> {
  for (const [kind, id] of [['container', result.evidence.container], ['network', result.evidence.network]] as const) {
    requireCase(/^[a-f0-9]{64}$/.test(id), 'MISSING_RESOURCE_EVIDENCE');
    const response = await local.docker.call({ phase: 'rls-independent-absence', args: [kind, 'ls', '--no-trunc',
      ...(kind === 'container' ? ['--all'] : []), '--filter', `id=${id}`, '--format', '{{.ID}}'] });
    requireCase(response.exit === 0 && response.stdout.trim() === '', 'RESOURCE_RESIDUAL');
  }
}
const modes = ['--setup-failure-child', '--work-failure-child', '--sigint-child', '--sigterm-child',
  '--role-acquire-abort-child', '--role-release-abort-child', '--pooled-abort-child', '--lease-abort-child', '--lease-acquire-abort-child',
  '--observer-acquire-child', '--observer-release-child', '--observer-end-child'] as const;
type ChildMode = typeof modes[number];
interface CancellationProbe { phases: string[]; workCalls: number; querySettled: boolean; queryCode: string | undefined; explicitReleases: number; }
async function child(mode: ChildMode): Promise<void> {
  const scope = signalScope();
  let local: LocalDocker | undefined;
  try {
    requireCase(Number(process.versions.node.split('.')[0]) >= 26, 'REQUIRED_NODE_VERSION');
    local = await localDocker();
    const native = local.docker;
    const docker: Docker = { call: command => {
      if (mode === '--setup-failure-child' && command.input?.startsWith('BEGIN;\nCREATE ROLE')) throw new HarnessError('INJECTED_SETUP_FAILURE');
      return native.call(command);
    } };
    const controller = new AbortController();
    const fixture = new PostgresFixture(docker, AbortSignal.any([scope.signal, controller.signal]));
    const probe: CancellationProbe = { phases: [], workCalls: 0, querySettled: false, queryCode: undefined, explicitReleases: 0 };
    const queryFailure = (error: unknown) => {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === '57014') probe.queryCode = error.code;
      throw error;
    };
    let acquisitions = 0;
    const observerMode = mode.startsWith('--observer-');
    const localAbort = mode.includes('-abort-child');
    const result = await executeRlsFixture(fixture, async ({ pool }) => {
      probe.workCalls++;
      if (mode === '--work-failure-child') throw new Error('CANARY_PASSWORD postgres://CANARY_DSN SELECT CANARY_PRIVATE_SQL');
      if (observerMode) return;
      if (mode === '--pooled-abort-child') {
        // Observer queues abort after Pool.query dispatch, not a wall-clock sleep.
        try { await pool.query('SELECT pg_sleep(90)').catch(queryFailure); }
        finally { probe.querySettled = true; }
        return;
      }
      const client = await pool.connect();
      try {
        if (mode === '--lease-acquire-abort-child') return;
        const pending = client.query('SELECT pg_sleep(90)');
        if (mode === '--lease-abort-child') controller.abort();
        else process.send?.({ event: 'acquired', container: fixture.evidence.container, network: fixture.evidence.network });
        try { await pending.catch(queryFailure); } finally { probe.querySettled = true; }
      } finally { client.release(true); probe.explicitReleases++; }
    }, { observe: event => {
      requireCase(Object.isFrozen(event) && Object.keys(event).join(',') === 'phase', 'OBSERVER_PAYLOAD');
      probe.phases.push(event.phase);
      if (event.phase === 'acquire') acquisitions++;
      if (event.phase === 'acquire' && acquisitions === 1) process.send?.({ event: 'owned', run: fixture.evidence.run,
        container: fixture.evidence.container, network: fixture.evidence.network });
      if (mode === `--observer-${event.phase}-child`) throw new Error('CANARY_OBSERVER_PRIVATE');
      if ((mode === '--role-acquire-abort-child' && event.phase === 'acquire' && acquisitions === 1) ||
        (mode === '--role-release-abort-child' && event.phase === 'release' && acquisitions === 1) ||
        (mode === '--lease-acquire-abort-child' && event.phase === 'acquire' && acquisitions === 2)) controller.abort();
      if (mode === '--pooled-abort-child' && event.phase === 'acquire' && acquisitions === 2) queueMicrotask(() => controller.abort());
    } });
    if (localAbort || observerMode) {
      requireCase(!result.ok && result.primary === (localAbort ? 'CANCELLED' : 'HOST_OBSERVER_FAILED'), 'CANCELLATION_PRIMARY');
      requireCase(result.host.poolEnded && !result.poolCleanupError && !result.cleanupError && result.host.leasesAfterClose === 0, 'CANCELLATION_CLEANUP');
      requireCase(probe.phases.at(-1) === 'end' && probe.phases.filter(phase => phase === 'end').length === 1, 'OBSERVER_END');
      requireCase(probe.phases.filter(phase => phase === 'acquire').length === probe.phases.filter(phase => phase === 'release').length, 'OBSERVER_BALANCE');
      const noWork = mode.startsWith('--role-') || (observerMode && mode !== '--observer-end-child');
      requireCase(probe.workCalls === (noWork ? 0 : 1), 'WORK_AFTER_ABORT');
      if (mode === '--lease-abort-child' || mode === '--pooled-abort-child') requireCase(probe.querySettled && probe.queryCode === '57014', 'QUERY_NOT_SETTLED');
      if (mode.startsWith('--lease-')) requireCase(probe.explicitReleases === 1, 'LEASE_NOT_RELEASED');
    }
    process.send?.({ event: 'result', result, probe, temporaryAbsent: false });
    await absent(local, result);
    await local.dispose(); local = undefined;
    process.send?.({ event: 'result', result, probe, temporaryAbsent: true });
    process.exitCode = scope.received() === 'SIGINT' ? 130 : scope.received() === 'SIGTERM' ? 143 : result.ok ? 0 : 1;
  } catch (error) {
    process.send?.({ event: 'failure', code: safeCode(error) }); process.exitCode = 1;
  } finally {
    if (local) { try { await local.dispose(); } catch (error) { process.send?.({ event: 'failure', code: safeCode(error) }); process.exitCode = 1; } }
    scope.dispose(); process.disconnect?.();
  }
}
interface ChildReport { mode: ChildMode; pid: number; exit: number | null; result: RlsRunResult; probe: CancellationProbe | undefined; temporaryAbsent: true; }
async function subprocess(local: LocalDocker, mode: ChildMode, signal: AbortSignal, attempts: object[]): Promise<ChildReport> {
  return new Promise((resolve, reject) => {
    const worker = fork(fileURLToPath(import.meta.url), [mode], { env: childEnvironment('/nonexistent-rls010-child-home'), execArgv: [], silent: true });
    let result: RlsRunResult | undefined;
    let probe: CancellationProbe | undefined;
    let owned: { run: string; container: string; network: string } | undefined;
    let temporaryAbsent = false;
    let failed = false;
    let acquired = false;
    let bytes = 0;
    const abort = () => { failed = true; worker.kill('SIGTERM'); };
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) abort();
    const deadline = setTimeout(abort, 120_000);
    for (const stream of [worker.stdout, worker.stderr]) stream?.on('data', (data: Buffer) => { bytes += data.length; if (bytes > LIMITS.outputBytes) abort(); });
    worker.on('error', () => { failed = true; });
    worker.on('message', (message: unknown) => {
      if (typeof message !== 'object' || message === null) { failed = true; return; }
      const event = message as { event?: unknown; result?: RlsRunResult; probe?: CancellationProbe; temporaryAbsent?: unknown; run?: unknown; container?: unknown; network?: unknown };
      if (event.event === 'acquired') {
        acquired = typeof event.container === 'string' && /^[a-f0-9]{64}$/.test(event.container) && typeof event.network === 'string' && /^[a-f0-9]{64}$/.test(event.network);
        if (!acquired) { abort(); return; }
        worker.kill(mode === '--sigint-child' ? 'SIGINT' : 'SIGTERM');
      } else if (event.event === 'owned') {
        if (typeof event.run !== 'string' || !/^[a-f0-9]{32}$/.test(event.run) || typeof event.container !== 'string' || !/^[a-f0-9]{64}$/.test(event.container) ||
          typeof event.network !== 'string' || !/^[a-f0-9]{64}$/.test(event.network)) { abort(); return; }
        owned = { run: event.run, container: event.container, network: event.network };
      } else if (event.event === 'result') { result = event.result; probe = event.probe; temporaryAbsent = event.temporaryAbsent === true; }
      else failed = true;
    });
    worker.on('close', (exit, terminationSignal) => {
      clearTimeout(deadline); signal.removeEventListener('abort', abort);
      attempts.push({ mode, pid: worker.pid, exit, terminationSignal, result, probe, owned, temporaryAbsent, failed, outputBytes: bytes });
      void (async () => {
        const expected = mode === '--sigint-child' ? 130 : mode === '--sigterm-child' ? 143 : 1;
        const expectedPrimary = mode === '--setup-failure-child' ? 'INJECTED_SETUP_FAILURE' : mode === '--work-failure-child' ? 'PRIVATE_FAILURE' : mode.startsWith('--observer-') ? 'HOST_OBSERVER_FAILED' : 'CANCELLED';
        requireCase(!failed && bytes === 0 && result && temporaryAbsent && terminationSignal === null, 'CHILD_LANE_FAILED');
        requireCase(exit === expected && !result.ok && result.primary === expectedPrimary, 'UNEXPECTED_CHILD_EXIT');
        requireCase(!result.cleanupError && !result.poolCleanupError && (mode === '--setup-failure-child' || result.host.poolEnded), 'CHILD_CLEANUP_FAILED');
        requireCase((mode !== '--sigint-child' && mode !== '--sigterm-child') || acquired, 'SIGNAL_BEFORE_ACQUISITION');
        await absent(local, result);
        const pid = worker.pid;
        requireCase(typeof pid === 'number', 'CHILD_LANE_FAILED');
        resolve({ mode, pid, exit, result, probe, temporaryAbsent: true });
      })().catch(() => reject(new HarnessError('CHILD_LANE_FAILED')));
    });
  });
}

async function main(): Promise<void> {
  const scope = signalScope();
  let local: LocalDocker | undefined;
  let primary: string | undefined;
  let temporaryError: string | undefined;
  const runs: RlsRunResult[] = [];
  const cases: CaseEvidence[] = [];
  const negatives: ChildReport[] = [];
  const negativeAttempts: object[] = [];
  const commands: object[] = [];
  let arrivals = 0;
  try {
    requireCase(process.argv.length === 2, 'UNSUPPORTED_ARGUMENT');
    requireCase(Number(process.versions.node.split('.')[0]) >= 26, 'REQUIRED_NODE_VERSION');
    local = await localDocker();
    const a = new PostgresFixture(local.docker, scope.signal);
    const b = new PostgresFixture(local.docker, scope.signal);
    const ready = barrier(); const aDone = barrier();
    const arrive = () => { if (++arrivals === 2) ready.resolve(); };
    const first = executeRlsFixture(a, async context => {
      arrive(); await ready.promise; requireCase(arrivals === 2, 'OVERLAP_NOT_PROVED');
      requireCase(a.evidence.endpoint?.port !== b.evidence.endpoint?.port && a.evidence.run !== b.evidence.run, 'RUN_NOT_EXCLUSIVE');
      await semantics(context, cases);
    }).then(result => { runs.push(result); return result; }).finally(() => { ready.resolve(); aDone.resolve(); });
    const second = executeRlsFixture(b, async ({ pool, fixture }) => {
      arrive(); await ready.promise; requireCase(arrivals === 2, 'OVERLAP_NOT_PROVED');
      await transaction(pool, RLS_PROFILES[0], 'A', async client => {
        const rows = await client.query<Record<string, unknown>>('SELECT value FROM "Fixture Text".parents');
        requireCase(rows.rows.length === 1 && rows.rows[0]?.value === `${b.evidence.run}_A`);
      });
      await aDone.promise;
      requireCase(a.evidence.cleanup.containerAbsent && a.evidence.cleanup.networkAbsent, 'FIRST_TEARDOWN_FAILED');
      await fixture.oracleRls();
    }).then(result => { runs.push(result); return result; }).finally(() => ready.resolve());
    const results = await Promise.all([first, second]);
    for (const result of results) await absent(local, result);
    requireCase(results.every(result => result.ok), 'OVERLAP_LANE_FAILED');
    for (const mode of modes) negatives.push(await subprocess(local, mode, scope.signal, negativeAttempts));
    requireCase(!scope.signal.aborted, 'CANCELLED');
    commands.push(...local.commands);
  } catch (error) { primary = safeCode(error); if (local) commands.push(...local.commands); }
  finally {
    if (local) { try { await local.dispose(); } catch (error) { temporaryError = safeCode(error); } }
    scope.dispose();
  }
  const require = createRequire(import.meta.url);
  let pgVersion: unknown;
  try { pgVersion = (require('pg/package.json') as { version?: unknown }).version; } catch { primary ??= 'PG_FAILURE'; }
  const report = { schemaVersion: 1, claim: 'private-rls-fixtures-only-not-executor-or-G4', node: process.version, pg: pgVersion,
    hostLimits: HOST_LIMITS,
    ok: primary === undefined && temporaryError === undefined, primary, temporaryError,
    temporaryAbsent: local !== undefined && temporaryError === undefined,
    overlap: { arrivals, secondOracleAfterFirstTeardown: runs.length === 2 && runs.every(result => result.ok) },
    oracle: { independentAdmin: true, fixedNonemptyExpected: true, counterproofs: ['dataset', 'missing-row', 'policy'], executed: primary === undefined },
    profiles: RLS_PROFILES, cases, expectedErrors, runs, negatives, negativeAttempts, commands };
  (report.ok ? process.stdout : process.stderr).write(`${JSON.stringify(report)}\n`);
  if (!report.ok) process.exitCode = scope.received() === 'SIGINT' ? 130 : scope.received() === 'SIGTERM' ? 143 : 1;
}

const mode = process.argv[2];
if (process.argv.length === 3 && modes.some(value => value === mode)) await child(mode as ChildMode);
else await main();
