import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  childEnvironment, compareTuples, executeContextCapture, executeFixture, HarnessError, IMAGE_ID, LIMITS, NativeDocker,
  PostgresFixture, safeCode, signalScope,
  rlsBaseline,
} from './support/postgres-harness.js';
import type { Command, CommandEvidence, CommandResult, Docker, ProcessLauncher } from './support/postgres-harness.js';
import { DOCTOR_FIXTURE_CASES, isDoctorFixtureCase } from './support/doctor-fixture-cases.js';
import { CONTEXT_CAPTURE_SOURCES, CONTEXT_CAPTURE_SQL, CONTEXT_DOCTOR_CASES, contextExpectedRows } from './support/context-fixture-cases.js';
import { fixtureEnvironment, isFixtureEnvironment } from './support/fixture-environments.js';

const NID = 'a'.repeat(64);
const CID = 'b'.repeat(64);
const canaries = ['CANARY_PRINCIPAL', 'CANARY_TOKEN', 'postgres://CANARY_URL', 'CANARY_PASSWORD', 'SELECT CANARY_PRIVATE_SQL'];
class FakeDocker implements Docker {
  readonly calls: Command[] = [];
  network: Record<string, unknown> | undefined;
  container: Record<string, unknown> | undefined;
  rows: string[][] = [];
  rlsRows: readonly (readonly string[])[] = [];
  contextRows: readonly (readonly string[])[] = [];
  contextPid = 900;
  policyMutated = false;
  fault: string | undefined;
  lostResponse: string | undefined;
  corrupt: ((kind: string, value: Record<string, unknown>) => Record<string, unknown>) | undefined;
  readonly admin = { session: 'fixture_app', current: 'fixture_app', database: 'fixture', tcp: true, super: false, bypass: false,
    createdb: false, createrole: false, replication: false, memberships: 0, owns: false, select: true, write: false };
  private option(args: readonly string[], key: string): string { return args[args.indexOf(key) + 1] ?? ''; }
  private labels(args: readonly string[]): Record<string, string> {
    return Object.fromEntries(args.flatMap((value, i) => value === '--label' ? [args[i + 1]!.split('=')] : []));
  }
  async call(command: Command): Promise<CommandResult> {
    this.calls.push(command);
    if (command.signal?.aborted) throw new HarnessError('CANCELLED');
    if (this.fault === command.phase) throw new Error(canaries.join(' '));
    const args = command.args;
    let stdout = '';
    switch (command.phase) {
      case 'daemon': stdout = JSON.stringify({ OperatingSystem: 'Docker Desktop', Name: 'docker-desktop', OSType: 'linux', ServerVersion: '29.6.1' }); break;
      case 'image': stdout = JSON.stringify([{ Id: IMAGE_ID, Os: 'linux', Architecture: 'arm64', RepoDigests: [],
        Config: { Volumes: { '/var/lib/postgresql': {} }, Env: ['PGDATA=/var/lib/postgresql/18/docker', 'PG_VERSION=18.6'] } }]); break;
      case 'network-create':
        this.network = { Id: NID, Name: args.at(-1), Driver: 'bridge', Scope: 'local', Labels: this.labels(args), Containers: {} };
        stdout = NID; break;
      case 'container-create': {
        const name = this.option(args, '--name');
        const networkName = this.network!.Name as string;
        this.container = { Id: CID, Name: `/${name}`, Image: IMAGE_ID, Config: { Labels: this.labels(args) },
          HostConfig: { NetworkMode: NID, Privileged: false, Binds: null, Mounts: [], VolumesFrom: null,
            Tmpfs: { '/var/lib/postgresql': 'rw,noexec,nosuid,size=256m' }, PortBindings: { '5432/tcp': [{ HostIp: '127.0.0.1', HostPort: '' }] } },
          Mounts: [], State: { Status: 'created', Running: false }, NetworkSettings: { Networks: { [networkName]: { NetworkID: '' } }, Ports: {} } };
        stdout = CID; break;
      }
      case 'network-inspect': {
        if (!this.network) return { stdout: '', exit: 1 };
        const copy = structuredClone(this.network);
        stdout = JSON.stringify([this.corrupt?.('network', copy) ?? copy]); break;
      }
      case 'container-inspect': {
        if (!this.container) return { stdout: '', exit: 1 };
        const copy = structuredClone(this.container);
        stdout = JSON.stringify([this.corrupt?.('container', copy) ?? copy]); break;
      }
      case 'start': {
        this.container!.State = { Status: 'running', Running: true };
        const settings = this.container!.NetworkSettings as Record<string, unknown>;
        settings.Networks = { [this.network!.Name as string]: { NetworkID: NID } };
        settings.Ports = { '5432/tcp': [{ HostIp: '127.0.0.1', HostPort: '49153' }] };
        this.network!.Containers = { [CID]: {} }; break;
      }
      case 'query-admin': case 'query-app': {
        const sql = command.input!;
        if (sql.includes("'backendPid',pg_backend_pid()")) stdout = JSON.stringify({
          backendPid: ++this.contextPid, sessionUser: 'fixture_app', currentUser: 'fixture_app',
          role: { superuser: false, bypassRls: false, createDb: false, createRole: false, memberships: 0, ownsObjects: false },
          settings: { readOnly: 'on', isolation: 'repeatable read', searchPath: 'pg_catalog' },
          policies: [...CONTEXT_CAPTURE_SOURCES.map(item => ({ schema: 'context_capture', table: item.name })),
            ...['accounts', 'children', 'identities', 'organization_text', 'organizations'].map(table => ({ schema: 'context_fixture', table }))]
            .map(item => ({ ...item, using: 'UNIT_ONLY_NOT_PG_EVIDENCE', withCheck: 'UNIT_ONLY_NOT_PG_EVIDENCE', dependencies: [] })),
        });
        else if (sql.includes('AS owned_context_rows')) stdout = JSON.stringify(this.contextRows);
        else if (sql.includes('CREATE SCHEMA context_fixture')) {
          const run = /'([a-f0-9]{32})_text_A'/.exec(sql)?.[1]; assert.ok(run);
          this.contextRows = contextExpectedRows(run, 'baseline');
        }
        else if (sql.includes('server_version')) stdout = JSON.stringify({ database: 'fixture', version: '18.6' });
        else if (sql.startsWith('BEGIN;\nCREATE ROLE fixture_app LOGIN PASSWORD')) {
          const run = /'([a-f0-9]{32})_A'/.exec(sql)?.[1];
          assert.ok(run); this.rlsRows = rlsBaseline(run);
        } else if (sql.includes('pg_get_expr')) {
          stdout = JSON.stringify(Array.from({ length: 6 }, (_, index) => ['schema', `table${index}`, true, true,
            'tenant_isolation', '*', true, '{123}', this.policyMutated ? 'true' : 'tenant=setting', this.policyMutated ? 'true' : 'tenant=setting']));
        } else if (sql.includes('FROM (SELECT') && sql.includes('owned_rows')) stdout = JSON.stringify(this.rlsRows);
        else if (sql.startsWith('UPDATE "Fixture Text"')) {
          const value = /SET value='([^']+)'/.exec(sql)?.[1];
          this.rlsRows = this.rlsRows.map(row => row[0] === 'text' && row[1] === 'parent:3' ? [...row.slice(0, 3), value!, row[4]!] : row);
        } else if (sql.startsWith('DELETE FROM "Fixture Text"')) {
          this.rlsRows = this.rlsRows.filter(row => row[0] !== 'text' || row[1] !== 'child:13');
        } else if (sql.startsWith('INSERT INTO "Fixture Text"')) {
          const run = /'([a-f0-9]{32})_child_C'/.exec(sql)?.[1]; assert.ok(run);
          this.rlsRows = rlsBaseline(run).map(row => this.rlsRows.find(existing => existing[0] === row[0] && existing[1] === row[1]) ?? row);
        } else if (sql.startsWith('ALTER POLICY')) this.policyMutated = sql.includes('USING (true)');
        else if (sql.startsWith('CREATE ROLE')) {
          this.rows = [...sql.matchAll(/\((\d),'([ABC])','([a-f0-9]{48}_[ABC])'\)/g)].map(match => [match[1]!, match[2]!, match[3]!]);
        } else if (sql.includes('session_user')) stdout = JSON.stringify(this.admin);
        else if (sql.startsWith('INSERT')) this.rows.push(['4', 'C', 'deliberately_wrong_owned_fixture']);
        else stdout = JSON.stringify(this.rows);
        break;
      }
      case 'cleanup-list': stdout = args[0] === 'container' ? this.container ? CID : '' : this.network ? NID : ''; break;
      case 'container-remove': this.container = undefined; if (this.network) this.network.Containers = {}; break;
      case 'network-remove': this.network = undefined; break;
      default: throw new Error('Unexpected fake phase');
    }
    if (this.lostResponse === command.phase) { this.lostResponse = undefined; throw new Error(canaries.join(' ')); }
    return { stdout, exit: 0 };
  }
}
function fixture(fake = new FakeDocker(), controller = new AbortController(), readinessMs?: number) {
  return { fake, controller, fixture: new PostgresFixture(fake, controller.signal, readinessMs === undefined ? {} : { readinessMs }) };
}
function mutations(calls: readonly Command[]): Command[] {
  return calls.filter(command => ['query-admin', 'query-app', 'container-remove', 'network-remove', 'network-create', 'container-create', 'start'].includes(command.phase));
}

test('private harness happy lifecycle, real-login argv, fixed image, independent nonempty oracle and deliberate counterproof', async () => {
  const value = fixture();
  const result = await executeFixture(value.fixture, async instance => {
    const endpoint = await instance.endpoint();
    assert.equal(endpoint.host, '127.0.0.1'); assert.equal(endpoint.port, 49153);
    assert.match(endpoint.password, /^[a-f0-9]{48}$/);
    await instance.counterproof();
  });
  assert.equal(result.ok, true);
  assert.equal(result.evidence.oracleRows, 3);
  assert.equal(result.evidence.counterproofDetected, true);
  assert.deepEqual(result.evidence.cleanup, { containerAbsent: true, networkAbsent: true });
  const create = value.fake.calls.find(call => call.phase === 'container-create')!;
  assert.equal(create.args.at(-1), IMAGE_ID); assert.ok(create.args.includes('--pull=never'));
  assert.ok(create.args.includes('127.0.0.1::5432/tcp'));
  const app = value.fake.calls.find(call => call.phase === 'query-app')!;
  assert.ok(app.args.includes('fixture_app')); assert.ok(app.args.includes('-X'));
  assert.ok(app.args.includes('127.0.0.1')); assert.ok(app.args.includes('--set=ON_ERROR_STOP=1'));
  assert.ok(!value.fake.calls.some(call => call.input?.includes('SET ROLE')));
  assert.ok(value.fake.calls.findIndex(call => call.phase === 'container-remove') < value.fake.calls.findIndex(call => call.phase === 'network-remove'));
  assert.equal(value.fake.network, undefined); assert.equal(value.fake.container, undefined);
  const count = value.fake.calls.length;
  await value.fixture.cleanup();
  assert.equal(mutations(value.fake.calls.slice(count)).length, 0);
});

const corruptions: [string, (kind: string, value: Record<string, unknown>) => void][] = [
  ['foreign ownership', (_kind, value) => { if (value.Config) (value.Config as Record<string, unknown>).Labels = {}; else value.Labels = {}; }],
  ['foreign container ID', (kind, value) => { if (kind === 'container') value.Id = 'c'.repeat(64); }],
  ['foreign image', (kind, value) => { if (kind === 'container') value.Image = `sha256:${'c'.repeat(64)}`; }],
  ['foreign network', (kind, value) => { if (kind === 'network') value.Name = 'foreign'; }],
  ['foreign network member', (kind, value) => { if (kind === 'network') value.Containers = { ['c'.repeat(64)]: {} }; }],
  ['bind mount', (kind, value) => { if (kind === 'container') value.Mounts = [{ Type: 'bind', Destination: '/private' }]; }],
  ['volume mount', (kind, value) => { if (kind === 'container') value.Mounts = [{ Type: 'volume', Destination: '/var/lib/postgresql' }]; }],
  ['non-loopback binding', (kind, value) => { if (kind === 'container') {
    const host = value.HostConfig as Record<string, unknown>; host.PortBindings = { '5432/tcp': [{ HostIp: '0.0.0.0' }] };
  } }],
  ['redirected endpoint', (kind, value) => { if (kind === 'container') {
    const settings = value.NetworkSettings as Record<string, unknown>; settings.Ports = { '5432/tcp': [{ HostIp: '127.0.0.1', HostPort: '5432' }] };
  } }],
];
for (const [name, corrupt] of corruptions) test(`refuses ${name} BEFORE query and removal: zero effects to refused target`, async () => {
  const value = fixture();
  await value.fixture.preflight(); await value.fixture.acquire();
  value.fake.corrupt = (kind, response) => { corrupt(kind, response); return response; };
  const count = value.fake.calls.length;
  await assert.rejects(value.fixture.smoke());
  await assert.rejects(value.fixture.endpoint());
  await assert.rejects(value.fixture.setupRls());
  await assert.rejects(value.fixture.cleanup());
  assert.equal(mutations(value.fake.calls.slice(count)).length, 0);
  value.fake.corrupt = undefined;
  await value.fixture.cleanup(); // Fake only; no foreign Docker resource is touched.
});

test('closed RLS extension preserves independent rows, catalog oracle and restores both owned counterproofs', async () => {
  const value = fixture();
  try {
    await value.fixture.preflight(); await value.fixture.acquire(); await value.fixture.ready();
    await assert.rejects(value.fixture.oracleRls(), error => safeCode(error) === 'RLS_NOT_READY');
    await value.fixture.setupRls();
    await assert.rejects(value.fixture.setupRls(), error => safeCode(error) === 'RLS_ALREADY_SETUP');
    await value.fixture.oracleRls();
    await value.fixture.counterproofRls('dataset'); await value.fixture.counterproofRls('missing-row'); await value.fixture.counterproofRls('policy');
    await value.fixture.oracleRls();
    const actualRun = value.fixture.evidence.run;
    value.fixture.evidence.run = 'CANARY_PRIVATE_SQL';
    const before = value.fake.calls.length;
    await value.fixture.counterproofRls('dataset');
    assert.ok(!value.fake.calls.slice(before).some(call => call.input?.includes('CANARY_PRIVATE_SQL')));
    value.fixture.evidence.run = actualRun;
    const setup = value.fake.calls.find(call => call.input?.startsWith('BEGIN;\nCREATE ROLE'))!;
    assert.ok(setup.input?.includes('FORCE ROW LEVEL SECURITY'));
    assert.ok(setup.input?.includes('app.fixture_tenant'));
    assert.ok(setup.input?.includes('"Tenant ID" uuid NOT NULL'));
    assert.ok(!setup.input?.includes('__RUN__'));
    assert.ok(!value.fake.calls.some(call => call.input?.includes('SET ROLE')));
    const runtime = await value.fixture.endpoint();
    assert.equal(runtime.user, 'fixture_app');
    assert.equal(Object.keys(runtime).some(key => /admin/i.test(key)), false);
    for (const canary of [runtime.password, ...canaries]) assert.ok(!JSON.stringify(value.fixture.evidence).includes(canary));
  } finally { await value.fixture.cleanup(); }
});

for (const phase of ['daemon', 'image', 'network-create', 'network-inspect', 'container-create', 'container-inspect', 'start', 'query-admin', 'query-app']) {
  test(`partial setup failure at ${phase} is non-success with safe error`, async () => {
    const value = fixture(); value.fake.fault = phase;
    const result = await executeFixture(value.fixture, async () => { assert.fail('work must not run'); });
    assert.equal(result.ok, false); assert.equal(result.primary, 'PRIVATE_FAILURE');
    if (phase === 'daemon' || phase === 'image') assert.equal(mutations(value.fake.calls).length, 0);
    for (const canary of canaries) assert.ok(!JSON.stringify(result).includes(canary));
    value.fake.fault = undefined;
    await value.fixture.cleanup();
    assert.equal(value.fake.container, undefined); assert.equal(value.fake.network, undefined);
  });
}
for (const phase of ['network-create', 'container-create']) test(`lost ${phase} reply reconciles exact OWNED intention only`, async () => {
  const value = fixture(); value.fake.lostResponse = phase;
  const result = await executeFixture(value.fixture, async () => { assert.fail(); });
  assert.equal(result.ok, false); assert.equal(result.cleanupError, undefined);
  assert.equal(value.fake.network, undefined); assert.equal(value.fake.container, undefined);
  const lists = value.fake.calls.filter(call => call.phase === 'cleanup-list');
  assert.ok(lists.some(call => call.args.some(arg => arg.startsWith('label=dev.rls-drizzle.run='))));
});

test('doctor cases are finite, immutable and reject unknown runtime inputs before SQL or inspection', async () => {
  assert.ok(Object.isFrozen(DOCTOR_FIXTURE_CASES));
  assert.equal(new Set(DOCTOR_FIXTURE_CASES).size, DOCTOR_FIXTURE_CASES.length);
  const value = fixture();
  for (const invalid of ['', ' baseline', 'BASELINE', 'SELECT CANARY_PRIVATE_SQL', '__proto__',
    null, undefined, 1, ['baseline'], { toString() { throw new Error('CANARY_PASSWORD'); } }]) {
    assert.equal(isDoctorFixtureCase(invalid), false);
    await assert.rejects(async () => { await Reflect.apply(value.fixture.configureDoctorCase, value.fixture, [invalid]); }, error => safeCode(error) === 'UNSUPPORTED_ARGUMENT');
  }
  await assert.rejects(value.fixture.configureDoctorCase('baseline'), error => safeCode(error) === 'RLS_NOT_READY');
  assert.equal(value.fake.calls.length, 0);
});

for (const kind of DOCTOR_FIXTURE_CASES) test(`closed doctor case ${kind}: one owned setup, no generic SQL input or reconfiguration`, async () => {
  const value = fixture();
  try {
    await value.fixture.preflight(); await value.fixture.acquire(); await value.fixture.ready(); await value.fixture.setupRls();
    const before = value.fake.calls.length;
    await value.fixture.configureDoctorCase(kind);
    const queries = value.fake.calls.slice(before).filter(call => call.phase.startsWith('query-'));
    assert.equal(queries.length, kind === 'baseline' ? 0 : 1);
    if (queries[0]) {
      assert.equal(queries[0].phase, 'query-admin');
      assert.ok(queries[0].input?.startsWith('BEGIN;\n'));
      assert.ok(queries[0].input?.endsWith('COMMIT;'));
      assert.ok(!queries[0].input?.includes('CANARY'));
    }
    const count = value.fake.calls.length;
    await assert.rejects(value.fixture.configureDoctorCase('baseline'), error => safeCode(error) === 'DOCTOR_CASE_ALREADY_CONFIGURED');
    assert.equal(value.fake.calls.length, count);
  } finally { await value.fixture.cleanup(); }
});

for (const kinds of [
  ['baseline', 'baseline'], ['baseline', 'policy-true'],
  ['policy-true', 'baseline'], ['policy-true', 'rls-off'],
] as const) test(`overlapping doctor cases ${kinds.join('/')}: exactly one configuration wins`, async () => {
  const value = fixture();
  try {
    await value.fixture.preflight(); await value.fixture.acquire(); await value.fixture.ready(); await value.fixture.setupRls();
    const before = value.fake.calls.length;
    // FakeDocker.call is async: both public calls reach the first ownership
    // inspection before either continuation can consume the case. No sleeps/seam.
    const pending = Promise.allSettled(kinds.map(kind => value.fixture.configureDoctorCase(kind)));
    assert.deepEqual(value.fake.calls.slice(before).map(call => call.phase), ['network-inspect', 'network-inspect']);
    const results = await pending;
    assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
    const rejected = results.filter(result => result.status === 'rejected');
    assert.equal(rejected.length, 1);
    assert.equal(safeCode(rejected[0]?.reason), 'DOCTOR_CASE_ALREADY_CONFIGURED');
    const winner = kinds[results.findIndex(result => result.status === 'fulfilled')];
    const queries = value.fake.calls.slice(before).filter(call => call.phase.startsWith('query-'));
    const expected = winner === 'baseline' ? [] : [{ phase: 'query-admin', input: winner === 'policy-true'
      ? 'BEGIN;\nALTER POLICY tenant_isolation ON "Fixture Text".parents USING (true) WITH CHECK (true);\nCOMMIT;'
      : 'BEGIN;\nALTER TABLE "Fixture Text".parents DISABLE ROW LEVEL SECURITY;\nCOMMIT;' }];
    assert.deepEqual(queries.map(call => ({ phase: call.phase, input: call.input })), expected);
  } finally {
    await value.fixture.cleanup();
    assert.equal(value.fake.container, undefined); assert.equal(value.fake.network, undefined);
  }
});

test('doctor case remains consumed after mutation failure and retry does not inspect or execute SQL', async () => {
  const value = fixture();
  try {
    await value.fixture.preflight(); await value.fixture.acquire(); await value.fixture.ready(); await value.fixture.setupRls();
    value.fake.fault = 'query-admin';
    await assert.rejects(value.fixture.configureDoctorCase('policy-true'), error => safeCode(error) === 'PRIVATE_FAILURE');
    value.fake.fault = undefined;
    const before = value.fake.calls.length;
    await assert.rejects(value.fixture.configureDoctorCase('baseline'), error => safeCode(error) === 'DOCTOR_CASE_ALREADY_CONFIGURED');
    assert.equal(value.fake.calls.length, before);
  } finally {
    value.fake.fault = undefined;
    await value.fixture.cleanup();
    assert.equal(value.fake.container, undefined); assert.equal(value.fake.network, undefined);
  }
});

test('doctor mutation revalidates ownership and refuses before SQL/remove on a forged inspector', async () => {
  const value = fixture();
  await value.fixture.preflight(); await value.fixture.acquire(); await value.fixture.ready(); await value.fixture.setupRls();
  value.fake.corrupt = (_kind, response) => ({ ...response, Labels: {}, Config: { Labels: {} } });
  const before = value.fake.calls.length;
  try {
    await assert.rejects(value.fixture.configureDoctorCase('policy-true'), error => safeCode(error) === 'OWNERSHIP_MISMATCH');
    await assert.rejects(value.fixture.cleanup());
    assert.equal(mutations(value.fake.calls.slice(before)).length, 0);
  } finally { value.fake.corrupt = undefined; await value.fixture.cleanup(); }
});
test('cleanup failure preserves primary and reports IDs, never reports success', async () => {
  const value = fixture();
  const result = await executeFixture(value.fixture, async () => {
    value.fake.fault = 'container-remove'; throw new Error(canaries.join(' '));
  });
  assert.equal(result.primary, 'PRIVATE_FAILURE'); assert.equal(result.cleanupError, 'PRIVATE_FAILURE');
  assert.equal(result.ok, false); assert.equal(result.evidence.container, CID);
  assert.equal(result.evidence.cleanup.containerAbsent, false);
  value.fake.fault = undefined; await value.fixture.cleanup();
});
test('readiness is an actual query with finite deadline, not process liveness', async () => {
  const value = fixture(new FakeDocker(), new AbortController(), 5);
  const original = value.fake.call.bind(value.fake);
  value.fake.call = command => command.phase === 'query-admin' ? Promise.resolve({ stdout: '', exit: 1 }) : original(command);
  const result = await executeFixture(value.fixture, async () => { assert.fail(); });
  assert.equal(result.primary, 'READINESS_DEADLINE'); assert.equal(result.cleanupError, undefined);
});
test('cancellation stops new phases, waits for cleanup, and cannot return success', async () => {
  const value = fixture();
  const result = await executeFixture(value.fixture, async instance => {
    value.controller.abort(); await instance.oracle();
  });
  assert.equal(result.primary, 'CANCELLED'); assert.equal(result.ok, false);
  assert.deepEqual(result.evidence.cleanup, { containerAbsent: true, networkAbsent: true });
});
test('cancellation while work returns normally still fails after awaited teardown', async () => {
  const value = fixture();
  const result = await executeFixture(value.fixture, async () => { value.controller.abort(); });
  assert.equal(result.primary, 'CANCELLED'); assert.equal(result.ok, false);
  assert.deepEqual(result.evidence.cleanup, { containerAbsent: true, networkAbsent: true });
});
test('lost creation response never adopts a candidate with foreign labels', async () => {
  const value = fixture(); value.fake.lostResponse = 'network-create';
  value.fake.corrupt = (_kind, response) => ({ ...response, Labels: {} });
  const result = await executeFixture(value.fixture, async () => { assert.fail(); });
  assert.equal(result.ok, false); assert.equal(result.cleanupError, 'OWNERSHIP_MISMATCH');
  assert.equal(value.fake.calls.filter(call => call.phase.endsWith('-remove') || call.phase.startsWith('query-')).length, 0);
});
test('runtime superuser/bypass/membership/ownership rejected even with successful SQL', async () => {
  for (const key of ['super', 'bypass', 'owns', 'memberships'] as const) {
    const value = fixture();
    Object.assign(value.fake.admin, { [key]: key === 'memberships' ? 1 : true });
    const result = await executeFixture(value.fixture, async () => { assert.fail(); });
    assert.equal(result.primary, 'UNSAFE_RUNTIME_ROLE'); assert.equal(result.cleanupError, undefined);
  }
});
test('oracle rejects empty, truncated, malformed, count-only, extra, reordered and wrong values', () => {
  const expected = [['1', 'A', 'private'], ['2', 'B', 'sentinel'], ['3', 'C', 'own']];
  compareTuples(JSON.stringify(expected), expected);
  for (const output of ['', '[]', 'null', '3', '[', JSON.stringify([...expected, expected[0]]),
    JSON.stringify([...expected].reverse()), JSON.stringify([['1', 'A', 'wrong'], ...expected.slice(1)])]) {
    assert.throws(() => compareTuples(output, expected));
  }
});
test('child environment is allowlisted, independent from PG/Docker/Node overrides and secrets', () => {
  const env = childEnvironment('/private-owned-home');
  assert.deepEqual(Object.keys(env).sort(), ['DOCKER_CONFIG', 'HOME', 'LANG', 'LC_ALL', 'PATH']);
  assert.equal(env.HOME, '/private-owned-home');
  assert.equal(env.DOCKER_HOST, undefined); assert.equal(env.PGPASSWORD, undefined); assert.equal(env.NODE_OPTIONS, undefined);
});
test('all untrusted error payloads, including forged HarnessError codes, are redacted', () => {
  for (const canary of canaries) {
    assert.equal(safeCode(new Error(canary)), 'PRIVATE_FAILURE');
    assert.equal(safeCode(new HarnessError(canary)), 'PRIVATE_FAILURE');
  }
});
const launch = (script: string): ProcessLauncher => (_args, env) => spawn(process.execPath, ['-e', script], { shell: false, env, stdio: ['pipe', 'pipe', 'pipe'] });
test('native asynchronous process caps stdout and discards private stderr/errors', async () => {
  const evidence: { phase: string; exit: number; elapsedMs: number }[] = [];
  const native = new NativeDocker('/owned', '/owned.sock', evidence, launch(`process.stderr.write(${JSON.stringify(canaries.join(' '))}); process.stdout.write('x'.repeat(${LIMITS.outputBytes + 1}));`));
  await assert.rejects(native.call({ phase: 'unit', args: [] }), error => safeCode(error) === 'OUTPUT_LIMIT');
  assert.equal(evidence.length, 1);
  for (const canary of canaries) assert.ok(!JSON.stringify(evidence).includes(canary));
});
test('native subprocess deadline and abort await close, including TERM-resistant child', async () => {
  for (const cancel of [false, true]) {
    const controller = new AbortController();
    const native = new NativeDocker('/owned', '/owned.sock', [], launch("process.on('SIGTERM',()=>{});setInterval(()=>{},1000);"));
    const pending = native.call({ phase: 'unit', args: [], timeoutMs: cancel ? 5000 : 30, signal: controller.signal });
    if (cancel) controller.abort();
    await assert.rejects(pending, error => safeCode(error) === (cancel ? 'CANCELLED' : 'COMMAND_DEADLINE'));
  }
});
test('TERM-resistant native child is killed and awaited after explicit startup barrier', async () => {
  const controller = new AbortController();
  let ready!: () => void;
  const barrier = new Promise<void>(resolve => { ready = resolve; });
  const launcher: ProcessLauncher = (_args, env) => {
    const child = spawn(process.execPath, ['-e', "process.on('SIGTERM',()=>{});process.stdout.write('ready');setInterval(()=>{},1000);"], { shell: false, env, stdio: ['pipe', 'pipe', 'pipe'] });
    child.stdout.once('data', ready); return child;
  };
  const native = new NativeDocker('/owned', '/owned.sock', [], launcher);
  const pending = native.call({ phase: 'unit', args: [], timeoutMs: 5000, signal: controller.signal });
  const rejected = assert.rejects(pending, error => safeCode(error) === 'CANCELLED');
  await barrier; controller.abort(); await rejected;
});
test('temporary signal handlers are removed and never claim SIGKILL support', () => {
  const initial = [process.listenerCount('SIGINT'), process.listenerCount('SIGTERM')];
  const scope = signalScope(); scope.dispose();
  assert.deepEqual([process.listenerCount('SIGINT'), process.listenerCount('SIGTERM')], initial);
});
test('CLI rejects external target argv before Docker and never echoes URL/password canaries', async () => {
  const cli = fileURLToPath(new URL('./postgres-harness.integration.js', import.meta.url));
  const result = await new Promise<{ exit: number | null; output: string }>((resolve, reject) => {
    const child = spawn(process.execPath, [cli, '--url=postgres://CANARY_URL:CANARY_PASSWORD@foreign'], {
      shell: false, env: childEnvironment('/nonexistent-owned-test-home'), stdio: ['pipe', 'pipe', 'pipe'],
    });
    let output = '';
    child.stdout.on('data', (data: Buffer) => { output += data.toString(); });
    child.stderr.on('data', (data: Buffer) => { output += data.toString(); });
    child.on('error', reject);
    child.on('close', exit => resolve({ exit, output }));
  });
  assert.equal(result.exit, 1);
  const report = JSON.parse(result.output) as { code: string; commands: unknown[] };
  assert.equal(report.code, 'UNSUPPORTED_ARGUMENT'); assert.deepEqual(report.commands, []);
  for (const canary of canaries) assert.ok(!result.output.includes(canary));
});

test('CTX harness environment ABI is closed and the old default pin is unchanged', () => {
  assert.equal(fixtureEnvironment('alpine186')?.id, IMAGE_ID);
  for (const invalid of ['postgres:18.6-alpine', 'remote', '', null, undefined, {}, ['alpine186']]) {
    assert.equal(isFixtureEnvironment(invalid), false); assert.equal(fixtureEnvironment(invalid), undefined);
  }
  let getters = 0;
  for (const options of [{ image: 'postgres:latest' }, { sql: 'SELECT CANARY' }, { dsn: 'postgres://CANARY_URL' },
    { environment: undefined }, { environment: 'remote' }, { readinessMs: 1, [Symbol('extra')]: true },
    { get environment() { getters++; return 'alpine186'; } }]) {
    assert.throws(() => Reflect.construct(PostgresFixture, [new FakeDocker(), new AbortController().signal, options]),
      error => safeCode(error) === 'UNSUPPORTED_ARGUMENT');
  }
  assert.equal(getters, 0);
  if (fixtureEnvironment('debian186') === undefined) assert.throws(() => new PostgresFixture(new FakeDocker(), new AbortController().signal, { environment: 'debian186' }),
    error => safeCode(error) === 'FIXTURE_ENVIRONMENT_BLOCKED');
});

test('CTX harness consumes setup before awaits, excludes all old setup modes and keeps oracle independent', async () => {
  const value = fixture();
  try {
    await value.fixture.preflight(); await value.fixture.acquire(); await value.fixture.ready();
    const setup = value.fixture.setupContext();
    await assert.rejects(value.fixture.setupContext(), error => safeCode(error) === 'CONTEXT_ALREADY_SETUP');
    await assert.rejects(value.fixture.setupRls(), error => safeCode(error) === 'RLS_ALREADY_SETUP');
    await assert.rejects(value.fixture.setup(), error => safeCode(error) === 'RLS_ALREADY_SETUP');
    await setup; await value.fixture.oracleContext('baseline');
    value.fixture.evidence.run = 'CANARY_PRIVATE_SQL';
    const before = value.fake.calls.length;
    await value.fixture.oracleContext('baseline');
    assert.equal(value.fake.calls.slice(before).some(call => call.input?.includes('CANARY_PRIVATE_SQL')), false);
    value.fake.contextRows = value.fake.contextRows.slice(1);
    await assert.rejects(value.fixture.oracleContext('baseline'), error => safeCode(error) === 'ORACLE_MISMATCH');
    assert.equal(Object.hasOwn(await value.fixture.endpoint(), 'admin'), false);
  } finally { await value.fixture.cleanup(); }
});

test('CTX setup remains consumed on failed ownership check before DDL', async () => {
  const value = fixture();
  await value.fixture.preflight(); await value.fixture.acquire(); await value.fixture.ready();
  value.fake.corrupt = (_kind, response) => ({ ...response, Labels: {}, Config: { Labels: {} } });
  const before = value.fake.calls.length;
  try {
    await assert.rejects(value.fixture.setupContext(), error => safeCode(error) === 'OWNERSHIP_MISMATCH');
    await assert.rejects(value.fixture.setupContext(), error => safeCode(error) === 'CONTEXT_ALREADY_SETUP');
    assert.equal(mutations(value.fake.calls.slice(before)).length, 0);
  } finally { value.fake.corrupt = undefined; await value.fixture.cleanup(); }
});

test('CTX closed cases reject arbitrary SQL/target/extra args before inspection; exactly one winner before awaits', async () => {
  const value = fixture();
  for (const args of [['SELECT CANARY_PRIVATE_SQL'], [{ caseId: 'baseline' }], ['baseline', 'extra'], [null]]) {
    await assert.rejects(async () => Reflect.apply(value.fixture.configureContextDoctorCase, value.fixture, args), error => safeCode(error) === 'UNSUPPORTED_ARGUMENT');
  }
  for (const method of [value.fixture.setupContext, value.fixture.captureContextCatalog]) {
    await assert.rejects(async () => Reflect.apply(method, value.fixture, ['SELECT CANARY_PRIVATE_SQL']), error => safeCode(error) === 'UNSUPPORTED_ARGUMENT');
  }
  await assert.rejects(async () => Reflect.apply(value.fixture.oracleContext, value.fixture, ['baseline', 'extra']), error => safeCode(error) === 'UNSUPPORTED_ARGUMENT');
  assert.equal(value.fake.calls.length, 0);
  assert.ok(Object.isFrozen(CONTEXT_DOCTOR_CASES));
  try {
    await value.fixture.preflight(); await value.fixture.acquire(); await value.fixture.ready(); await value.fixture.setupContext();
    const before = value.fake.calls.length;
    const results = await Promise.allSettled([value.fixture.configureContextDoctorCase('wrong-key'), value.fixture.configureContextDoctorCase('baseline')]);
    assert.equal(results[0]?.status, 'fulfilled'); assert.equal(results[1]?.status, 'rejected');
    assert.equal(value.fake.calls.slice(before).filter(call => call.phase === 'query-admin').length, 1);
    await assert.rejects(value.fixture.captureContextCatalog(), error => safeCode(error) === 'CONTEXT_NOT_READY');
  } finally { await value.fixture.cleanup(); }
});

test('CTX doctor mutation failure stays consumed with no second inspection or mutation', async () => {
  const value = fixture();
  try {
    await value.fixture.preflight(); await value.fixture.acquire(); await value.fixture.ready(); await value.fixture.setupContext();
    value.fake.fault = 'query-admin';
    await assert.rejects(value.fixture.configureContextDoctorCase('wrong-key'), error => safeCode(error) === 'PRIVATE_FAILURE');
    value.fake.fault = undefined;
    const before = value.fake.calls.length;
    await assert.rejects(value.fixture.configureContextDoctorCase('baseline'), error => safeCode(error) === 'CONTEXT_CASE_ALREADY_CONFIGURED');
    assert.equal(value.fake.calls.length, before);
  } finally { value.fake.fault = undefined; await value.fixture.cleanup(); }
});

test('CTX case ownership failure remains consumed and forbids mutation/removal of refused target', async () => {
  const value = fixture();
  await value.fixture.preflight(); await value.fixture.acquire(); await value.fixture.ready(); await value.fixture.setupContext();
  const before = value.fake.calls.length;
  value.fake.corrupt = (_kind, response) => ({ ...response, Labels: {}, Config: { Labels: {} } });
  try {
    await assert.rejects(value.fixture.configureContextDoctorCase('wrong-key'), error => safeCode(error) === 'OWNERSHIP_MISMATCH');
    await assert.rejects(value.fixture.configureContextDoctorCase('baseline'), error => safeCode(error) === 'CONTEXT_CASE_ALREADY_CONFIGURED');
    await assert.rejects(value.fixture.cleanup());
    assert.equal(mutations(value.fake.calls.slice(before)).length, 0);
  } finally { value.fake.corrupt = undefined; await value.fixture.cleanup(); }
});

test('CTX capture ABI returns raw bytes/hashes/two sessions and 39 signatures in one batch, not product goldens', async () => {
  const value = fixture();
  try {
    await value.fixture.preflight(); await value.fixture.acquire(); await value.fixture.ready(); await value.fixture.setupContext();
    await value.fixture.configureContextDoctorCase('baseline');
    // Evidence mutation cannot redirect image/capture metadata or SQL.
    value.fixture.evidence.image.id = 'CANARY_IMAGE';
    const captured = await value.fixture.captureContextCatalog();
    assert.equal(captured.image.id, IMAGE_ID); assert.equal(captured.sessions.length, 2);
    assert.notEqual(captured.sessions[0]?.catalog.backendPid, captured.sessions[1]?.catalog.backendPid);
    assert.equal(captured.sources.filter(item => item.name.startsWith('grammar_')).length, 39);
    for (const session of captured.sessions) {
      assert.match(session.sha256, /^[a-f0-9]{64}$/); assert.equal(typeof session.bytes, 'string');
      assert.equal(session.expressions.length, CONTEXT_CAPTURE_SOURCES.length + 5);
    }
    await assert.rejects(value.fixture.captureContextCatalog(), error => safeCode(error) === 'CONTEXT_CAPTURE_ALREADY_CONSUMED');
    assert.equal(value.fake.calls.filter(call => call.input?.includes("'backendPid',pg_backend_pid()")).length, 2);
    assert.equal(value.fake.calls.filter(call => call.phase === 'container-create').length, 1);
    for (const query of value.fake.calls.filter(call => call.input?.includes("'backendPid',pg_backend_pid()"))) {
      assert.equal(query.phase, 'query-app'); assert.ok(query.input?.includes('REPEATABLE READ READ ONLY'));
      assert.equal(query.input?.includes('SELECT * FROM context_fixture'), false);
    }
  } finally { await value.fixture.cleanup(); }
});

test('Q2-DATA-001: fixed PG18 locale catalog lookup, no missing-GUC fallback or privileged substitute', () => {
  for (const [key, column] of [['lcCollate', 'datcollate'], ['lcCtype', 'datctype']]) {
    assert.ok(CONTEXT_CAPTURE_SQL.includes(`'${key}',(SELECT ${column} FROM pg_database WHERE datname=current_database())`));
  }
  assert.doesNotMatch(CONTEXT_CAPTURE_SQL, /current_setting\('lc_(?:collate|ctype)'/);
  assert.ok(CONTEXT_CAPTURE_SQL.startsWith('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;\nSET LOCAL search_path=pg_catalog;'));
  assert.ok(CONTEXT_CAPTURE_SQL.endsWith('ROLLBACK;'));
  assert.ok(CONTEXT_CAPTURE_SQL.includes("n.nspname IN ('context_fixture','context_capture')"));
  assert.doesNotMatch(CONTEXT_CAPTURE_SQL, /SET ROLE|SECURITY DEFINER|GRANT |CREATE |SELECT \* FROM context_fixture/);
});

test('Q2-DATA-002: closed collector retains successful lifecycle and the positive two-session capture', async () => {
  const value = fixture();
  const result = await executeContextCapture(value.fixture);
  assert.equal(result.primary, undefined); assert.equal(result.cleanupFailure, undefined);
  assert.ok(result.data); assert.equal(result.data.sessions.length, 2);
  assert.equal(result.lifecycle.container, CID); assert.equal(result.lifecycle.network, NID);
  assert.deepEqual(result.lifecycle.cleanup, { containerAbsent: true, networkAbsent: true });
  assert.equal(value.fake.container, undefined); assert.equal(value.fake.network, undefined);
});

test('Q2-DATA-002: metadata native exit3 preserves IDs/cleanup but no partial capture or fabricated SQLSTATE', async () => {
  const value = fixture();
  const original = value.fake.call.bind(value.fake);
  const seen: Command[] = [];
  value.fake.call = command => {
    if (command.stage !== undefined) { seen.push(command); return Promise.resolve({ stdout: '', exit: 3 }); }
    return original(command);
  };
  const result = await executeContextCapture(value.fixture);
  assert.equal(result.primary, 'DOCKER_COMMAND_FAILED'); assert.equal(result.cleanupFailure, undefined);
  assert.equal(result.data, undefined);
  assert.equal(result.lifecycle.container, CID); assert.equal(result.lifecycle.network, NID);
  assert.deepEqual(result.lifecycle.cleanup, { containerAbsent: true, networkAbsent: true });
  assert.deepEqual(seen.map(command => command.stage), ['context-metadata-1', 'context-metadata-2']);
  for (const command of seen) {
    assert.equal(command.phase, 'query-app'); assert.equal(command.input, CONTEXT_CAPTURE_SQL);
    assert.ok(command.args.includes('fixture_app'));
    assert.ok(command.args.includes('--set=ON_ERROR_STOP=1'));
    assert.ok(command.args.includes('--set=VERBOSITY=sqlstate'));
    assert.ok(command.args.includes('--set=SHOW_CONTEXT=never'));
  }
  assert.equal(value.fake.container, undefined); assert.equal(value.fake.network, undefined);
});

test('Q2-DATA-002: both metadata sessions settle before failure cleanup; consumption prevents replay', async () => {
  const value = fixture();
  const original = value.fake.call.bind(value.fake);
  let release!: () => void;
  const secondClose = new Promise<void>(resolve => { release = resolve; });
  let entered!: () => void;
  const secondEntered = new Promise<void>(resolve => { entered = resolve; });
  value.fake.call = async command => {
    if (command.stage === 'context-metadata-1') return { stdout: '', exit: 3 };
    if (command.stage === 'context-metadata-2') { entered(); await secondClose; }
    return original(command);
  };
  const pending = executeContextCapture(value.fixture);
  try {
    await secondEntered;
    assert.equal(value.fake.calls.some(command => command.phase === 'container-remove'), false);
  } finally { release(); }
  const result = await pending;
  assert.equal(result.primary, 'DOCKER_COMMAND_FAILED'); assert.equal(result.data, undefined);
  assert.deepEqual(result.lifecycle.cleanup, { containerAbsent: true, networkAbsent: true });
  const before = value.fake.calls.length;
  await assert.rejects(value.fixture.captureContextCatalog(), error => safeCode(error) === 'CONTEXT_CAPTURE_ALREADY_CONSUMED');
  assert.equal(value.fake.calls.length, before);
  assert.equal(value.fake.container, undefined); assert.equal(value.fake.network, undefined);
});

test('Q2-DATA-002: collection failure preserves primary plus separate cleanup failure and exact IDs', async () => {
  const value = fixture();
  const original = value.fake.call.bind(value.fake);
  value.fake.call = command => {
    if (command.stage !== undefined) { value.fake.fault = 'container-remove'; throw new Error(canaries.join(' ')); }
    return original(command);
  };
  try {
    const result = await executeContextCapture(value.fixture);
    assert.equal(result.primary, 'PRIVATE_FAILURE'); assert.equal(result.cleanupFailure, 'PRIVATE_FAILURE');
    assert.equal(result.data, undefined); assert.equal(result.lifecycle.container, CID); assert.equal(result.lifecycle.network, NID);
    assert.deepEqual(result.lifecycle.cleanup, { containerAbsent: false, networkAbsent: false });
    for (const canary of canaries) assert.ok(!JSON.stringify(result).includes(canary));
  } finally { value.fake.fault = undefined; await value.fixture.cleanup(); }
  assert.equal(value.fake.container, undefined); assert.equal(value.fake.network, undefined);
});

test('Q2-DATA-002: partial acquisition lifecycle survives lost create response and owned reconciliation', async () => {
  const value = fixture(); value.fake.lostResponse = 'container-create';
  const result = await executeContextCapture(value.fixture);
  assert.equal(result.primary, 'PRIVATE_FAILURE'); assert.equal(result.cleanupFailure, undefined);
  assert.equal(result.data, undefined); assert.equal(result.lifecycle.container, CID); assert.equal(result.lifecycle.network, NID);
  assert.deepEqual(result.lifecycle.cleanup, { containerAbsent: true, networkAbsent: true });
  assert.equal(value.fake.container, undefined); assert.equal(value.fake.network, undefined);
});

for (const state of ['42501', '42704', '42883', '42703', '42601', '42P01', '42804', '57014']) {
  test(`Q2-DATA-002: native metadata diagnostic retains only allowlisted SQLSTATE ${state} and native exit`, async () => {
    const evidence: CommandEvidence[] = [];
    // Fragment across chunks to exercise streaming without exposing a raw stderr API.
    const script = `process.stderr.write('ERROR:  ');setImmediate(()=>{process.stderr.write('${state}\\n');process.exitCode=3;});`;
    const native = new NativeDocker('/owned', '/owned.sock', evidence, launch(script));
    const result = await native.call({ phase: 'query-app', stage: 'context-metadata-1', args: [] });
    assert.deepEqual(result, { stdout: '', exit: 3 });
    assert.equal(evidence.length, 1); assert.equal(evidence[0]?.exit, 3);
    assert.equal(evidence[0]?.stage, 'context-metadata-1'); assert.equal(evidence[0]?.sqlState, state);
    assert.equal(evidence[0]?.nativeExit, 3);
    assert.deepEqual(Object.keys(evidence[0]!).sort(), ['elapsedMs', 'exit', 'nativeExit', 'phase', 'sqlState', 'stage']);
  });
}

test('Q2-DATA-002: arbitrary stderr, canaries, unknown codes and code substrings never become diagnostics', async () => {
  for (const stderr of [canaries.join(' '), `ERROR:  42704 ${canaries.join(' ')}\n`, '42704', 'ERROR:  XXXXX\n',
    'ERROR:  23505\n', 'prefix ERROR:  42704\n', 'ERROR:  42704\nDETAIL: private\n', 'ERROR:  42704\nERROR:  42501\n',
    'ERROR:  42704\n' + 'x'.repeat(129)]) {
    const evidence: CommandEvidence[] = [];
    const native = new NativeDocker('/owned', '/owned.sock', evidence,
      launch(`process.stderr.write(${JSON.stringify(stderr)});process.exitCode=3;`));
    const result = await native.call({ phase: 'query-app', stage: 'context-metadata-2', args: [] });
    assert.equal(result.exit, 3); assert.equal(evidence[0]?.sqlState, undefined);
    for (const canary of canaries) assert.ok(!JSON.stringify({ result, evidence }).includes(canary));
  }
});

test('Q2-DATA-002: a code-looking diagnostic is not trusted outside metadata stage/psql exit3', async () => {
  for (const command of [
    { phase: 'query-app', args: [] },
    { phase: 'query-admin', stage: 'context-metadata-1' as const, args: [] },
    { phase: 'CANARY_PASSWORD', stage: 'context-metadata-1' as const, args: [] },
    { phase: 'query-app', stage: 'CANARY_TOKEN', args: [] },
  ]) {
    const evidence: CommandEvidence[] = [];
    const native = new NativeDocker('/owned', '/owned.sock', evidence, launch("process.stderr.write('ERROR:  42704\\n');process.exitCode=3;"));
    // Runtime misuse is exercised without widening the finite production stage type.
    await Reflect.apply(native.call, native, [command]);
    assert.equal(evidence[0]?.sqlState, undefined);
    for (const canary of canaries) assert.ok(!JSON.stringify(evidence).includes(canary));
  }
  for (const exit of [0, 1, 2]) {
    const evidence: CommandEvidence[] = [];
    const native = new NativeDocker('/owned', '/owned.sock', evidence, launch(`process.stderr.write('ERROR:  42704\\n');process.exitCode=${exit};`));
    await native.call({ phase: 'query-app', stage: 'context-metadata-1', args: [] });
    assert.equal(evidence[0]?.exit, exit); assert.equal(evidence[0]?.sqlState, undefined);
  }
});

test('Q2-DATA-002: arbitrary exception properties are never diagnostic authority', async () => {
  const value = fixture();
  const original = value.fake.call.bind(value.fake);
  let reads = 0;
  value.fake.call = command => {
    if (command.stage !== undefined) throw Object.defineProperties(new Error(canaries.join(' ')), {
      sqlState: { get() { reads++; throw new Error('CANARY_PASSWORD'); } },
      stage: { get() { reads++; throw new Error('CANARY_TOKEN'); } },
      stderr: { get() { reads++; throw new Error('CANARY_PRINCIPAL'); } },
    });
    return original(command);
  };
  const result = await executeContextCapture(value.fixture);
  assert.equal(result.primary, 'PRIVATE_FAILURE'); assert.equal(result.data, undefined); assert.equal(reads, 0);
  for (const canary of canaries) assert.ok(!JSON.stringify(result).includes(canary));
  assert.deepEqual(result.lifecycle.cleanup, { containerAbsent: true, networkAbsent: true });
  assert.equal(value.fake.container, undefined); assert.equal(value.fake.network, undefined);
});

test('Q2-DATA-002: valid metadata is not released when the subsequent independent oracle fails', async () => {
  const value = fixture();
  const original = value.fake.call.bind(value.fake);
  let metadata = false;
  value.fake.call = command => {
    if (command.stage !== undefined) metadata = true;
    if (metadata && command.input?.includes('AS owned_context_rows')) return Promise.resolve({ stdout: '[]', exit: 0 });
    return original(command);
  };
  const result = await executeContextCapture(value.fixture);
  assert.equal(result.primary, 'ORACLE_MISMATCH'); assert.equal(result.cleanupFailure, undefined); assert.equal(result.data, undefined);
  assert.equal(result.lifecycle.container, CID); assert.equal(result.lifecycle.network, NID);
  assert.deepEqual(result.lifecycle.cleanup, { containerAbsent: true, networkAbsent: true });
  assert.equal(value.fake.container, undefined); assert.equal(value.fake.network, undefined);
});

test('Q2-DATA-002: cleanup failure alone withholds captured data and never masks lifecycle uncertainty', async () => {
  const value = fixture();
  const original = value.fake.call.bind(value.fake);
  value.fake.call = command => {
    if (command.stage !== undefined) value.fake.fault = 'container-remove';
    return original(command);
  };
  try {
    const result = await executeContextCapture(value.fixture);
    assert.equal(result.primary, undefined); assert.equal(result.cleanupFailure, 'PRIVATE_FAILURE'); assert.equal(result.data, undefined);
    assert.equal(result.lifecycle.container, CID); assert.equal(result.lifecycle.network, NID);
    assert.deepEqual(result.lifecycle.cleanup, { containerAbsent: false, networkAbsent: false });
  } finally { value.fake.fault = undefined; await value.fixture.cleanup(); }
  assert.equal(value.fake.container, undefined); assert.equal(value.fake.network, undefined);
});

test('Q2-DATA-002: capture entrypoint rejects caller target before Docker and emits separate empty lifecycles', async () => {
  const cli = fileURLToPath(new URL('./context-capture.integration.js', import.meta.url));
  const result = await new Promise<{ exit: number | null; output: string }>((resolve, reject) => {
    const child = spawn(process.execPath, [cli, '--url=postgres://CANARY_URL:CANARY_PASSWORD@foreign'], {
      shell: false, env: childEnvironment('/nonexistent-owned-test-home'), stdio: ['pipe', 'pipe', 'pipe'],
    });
    let output = '';
    child.stdout.on('data', (data: Buffer) => { output += data.toString(); });
    child.stderr.on('data', (data: Buffer) => { output += data.toString(); });
    child.on('error', reject); child.on('close', exit => resolve({ exit, output }));
  });
  assert.equal(result.exit, 1);
  const report = JSON.parse(result.output) as { completed: boolean; primary: string; captures: unknown[]; lifecycles: unknown[]; commands: unknown[] };
  assert.equal(report.completed, false); assert.equal(report.primary, 'UNSUPPORTED_ARGUMENT');
  assert.deepEqual(report.captures, []); assert.deepEqual(report.lifecycles, []); assert.deepEqual(report.commands, []);
  for (const canary of canaries) assert.ok(!result.output.includes(canary));
});
