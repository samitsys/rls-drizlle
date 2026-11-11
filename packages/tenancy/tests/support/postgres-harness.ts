// Private test infrastructure. Never imported by src or exported from the package.
import { spawn } from 'node:child_process';
import type { ChildProcessWithoutNullStreams } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { lstat, mkdtemp, readFile, realpath, rm } from 'node:fs/promises';
import { tmpdir, userInfo } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { isDoctorFixtureCase } from './doctor-fixture-cases.js';
import type { DoctorFixtureCase } from './doctor-fixture-cases.js';
import { fixtureEnvironment, isFixtureEnvironment } from './fixture-environments.js';
import type { FixtureEnvironment, FixtureEnvironmentPin } from './fixture-environments.js';
import { CONTEXT_CAPTURE_DDL, CONTEXT_CAPTURE_SOURCES, CONTEXT_CAPTURE_SQL, CONTEXT_CASE_SQL, CONTEXT_ROWS_SQL,
  contextExpectedRows, isContextDoctorCase } from './context-fixture-cases.js';
import type { ContextDoctorCase, ContextOracleStage } from './context-fixture-cases.js';
import { assertCliX01GeneratedSql, CLI_X01_CASE_SQL, cliX01PolicyName, cliX01SecuritySql, isCliX01Case } from './cli-x01-fixture-cases.js';
import type { CliX01Case, CliX01Version } from './cli-x01-fixture-cases.js';

export const IMAGE = 'postgres:18.6-alpine';
export const IMAGE_ID = 'sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5';
export const LIMITS = Object.freeze({ commandMs: 10_000, readinessMs: 45_000, cleanupMs: 20_000, outputBytes: 1_048_576 });
const OWNER = 'rls-drizzle-private-004';
const OWNER_KEY = 'dev.rls-drizzle.owner';
const RUN_KEY = 'dev.rls-drizzle.run';
const ID = /^[a-f0-9]{64}$/;

export class HarnessError extends Error {
  constructor(readonly code: string) { super(code); this.name = 'HarnessError'; }
}
// All diagnostics are generated here, never copied from a process/error payload.
export function safeCode(error: unknown): string {
  const allowed = new Set(`PRIVATE_FAILURE INVALID_RESPONSE INVALID_ID INVALID_DEADLINE CANCELLED COMMAND_DEADLINE OUTPUT_LIMIT PROCESS_FAILED
DOCKER_COMMAND_FAILED UNTRUSTED_DAEMON INVALID_VERSION UNEXPECTED_IMAGE UNEXPECTED_DATA_DIRECTORY INVALID_IMAGE_DIGEST OWNERSHIP_MISMATCH
UNKNOWN_NETWORK NETWORK_MISMATCH FOREIGN_NETWORK_MEMBER UNKNOWN_CONTAINER CONTAINER_MISMATCH UNSAFE_MOUNT UNSAFE_ENDPOINT CONTAINER_NOT_RUNNING
UNEXPECTED_POSTGRES READINESS_DEADLINE UNSAFE_RUNTIME_ROLE COUNTERPROOF_NOT_DETECTED ORACLE_MISMATCH AMBIGUOUS_RESOURCE CONTAINER_RESIDUAL
NETWORK_RESIDUAL UNSUPPORTED_LOCAL_DAEMON UNTRUSTED_DAEMON_SOCKET INJECTED_SETUP_FAILURE MISSING_RESOURCE_EVIDENCE RESOURCE_RESIDUAL
CHILD_LANE_FAILED UNEXPECTED_CHILD_EXIT CHILD_CLEANUP_FAILED UNEXPECTED_CHILD_FAILURE SIGNAL_BEFORE_ACQUISITION UNSUPPORTED_ARGUMENT
REQUIRED_NODE_VERSION OVERLAP_NOT_PROVED RUN_NOT_EXCLUSIVE FIRST_TEARDOWN_FAILED OVERLAP_LANE_FAILED
RLS_NOT_READY RLS_ALREADY_SETUP RLS_CATALOG_MISMATCH PG_FAILURE PG_POOL_ERROR PG_POOL_RESIDUAL PG_CLEANUP_FAILED
RLS_ASSERTION_FAILED RLS_EXPECTED_ERROR TEMPORARY_RESIDUAL PG_CLOSE_DEADLINE DOCTOR_CASE_ALREADY_CONFIGURED
CONTEXT_NOT_READY CONTEXT_ALREADY_SETUP CONTEXT_CASE_ALREADY_CONFIGURED CONTEXT_CAPTURE_ALREADY_CONSUMED CONTEXT_CAPTURE_INVALID
FIXTURE_ENVIRONMENT_BLOCKED`.split(/\s+/));
  return error instanceof HarnessError && allowed.has(error.code) ? error.code : 'PRIVATE_FAILURE';
}
function check(value: unknown, code: string): asserts value { if (!value) throw new HarnessError(code); }
type ObjectValue = Record<string, unknown>;
function object(value: unknown): ObjectValue {
  check(typeof value === 'object' && value !== null && !Array.isArray(value), 'INVALID_RESPONSE');
  return value as ObjectValue;
}
function array(value: unknown): unknown[] { check(Array.isArray(value), 'INVALID_RESPONSE'); return value; }
function json(text: string): unknown {
  try { return JSON.parse(text) as unknown; } catch { throw new HarnessError('INVALID_RESPONSE'); }
}
function one(text: string): ObjectValue {
  const values = array(json(text)); check(values.length === 1, 'INVALID_RESPONSE'); return object(values[0]);
}
function id(text: string): string { const value = text.trim(); check(ID.test(value), 'INVALID_ID'); return value; }
function secret(): string { return randomBytes(24).toString('hex'); }

export interface Command {
  readonly phase: string;
  readonly stage?: ContextCaptureStage;
  readonly args: readonly string[];
  readonly input?: string;
  readonly signal?: AbortSignal;
  readonly timeoutMs?: number;
}
export interface CommandResult { readonly stdout: string; readonly exit: number; }
export interface Docker { call(command: Command): Promise<CommandResult>; }
export type ContextCaptureStage = 'context-metadata-1' | 'context-metadata-2';
export type CaptureSqlState = '42501' | '42704' | '42883' | '42703' | '42601' | '42P01' | '42804' | '57014';
export interface CommandEvidence { phase: string; exit: number; elapsedMs: number; nativeExit?: number | null; stage?: ContextCaptureStage; sqlState?: CaptureSqlState; }
const commandPhases = new Set(`daemon image network-create network-inspect container-create container-inspect start query-admin query-app
cleanup-list container-remove network-remove unit independent-absence rls-independent-absence sql011-independent-absence
doctor013-independent-absence host-cancellation-owned-absence`.split(/\s+/));
const safePhase = (phase: string) => commandPhases.has(phase) ? phase : 'private-command';
function captureStage(stage: unknown): ContextCaptureStage | undefined {
  return stage === 'context-metadata-1' || stage === 'context-metadata-2' ? stage : undefined;
}
export type ProcessLauncher = (args: readonly string[], env: NodeJS.ProcessEnv) => ChildProcessWithoutNullStreams;

export function childEnvironment(home: string): NodeJS.ProcessEnv {
  return { PATH: '/usr/local/bin:/usr/bin:/bin', HOME: home, LANG: 'C', LC_ALL: 'C', DOCKER_CONFIG: home };
}

/** No shell, inherited env, personal Docker config, SQL/argv/error logging, or sync subprocesses. */
export class NativeDocker implements Docker {
  constructor(private readonly home: string, private readonly socket: string,
    private readonly evidence: CommandEvidence[] = [],
    private readonly launch: ProcessLauncher = (args, env) => spawn('/usr/local/bin/docker', args, { shell: false, env, stdio: ['pipe', 'pipe', 'pipe'] })) {}

  async call(command: Command): Promise<CommandResult> {
    check(!command.signal?.aborted, 'CANCELLED');
    const start = performance.now();
    return new Promise((resolve, reject) => {
      const child = this.launch(['--config', this.home, '--host', `unix://${this.socket}`, ...command.args], childEnvironment(this.home));
      let stdout = '';
      // Private bounded scratch only. Never persist stderr, SQL, hints or error objects.
      // psql VERBOSITY=sqlstate emits severity + code only; anything else is discarded.
      let diagnostic = '';
      let diagnosticOverflow = false;
      let bytes = 0;
      let failure: string | undefined;
      let killer: NodeJS.Timeout | undefined;
      const stop = (reason: string) => {
        if (failure) return;
        failure = reason;
        child.kill('SIGTERM');
        killer = setTimeout(() => child.kill('SIGKILL'), 500);
      };
      const abort = () => stop('CANCELLED');
      command.signal?.addEventListener('abort', abort, { once: true });
      if (command.signal?.aborted) abort();
      const timer = setTimeout(() => stop('COMMAND_DEADLINE'), command.timeoutMs ?? LIMITS.commandMs);
      child.stdout.on('data', (data: Buffer) => {
        bytes += data.length;
        if (bytes > LIMITS.outputBytes) stop('OUTPUT_LIMIT');
        else stdout += data.toString('utf8');
      });
      child.stderr.on('data', (data: Buffer) => {
        bytes += data.length;
        if (bytes > LIMITS.outputBytes) stop('OUTPUT_LIMIT');
        if (!diagnosticOverflow && Buffer.byteLength(diagnostic) + data.length <= 128) diagnostic += data.toString('utf8');
        else { diagnosticOverflow = true; diagnostic = ''; }
      });
      child.on('error', () => { failure = 'PROCESS_FAILED'; });
      child.stdin.on('error', () => { /* EPIPE is classified by child exit, never logged. */ });
      child.on('close', code => {
        clearTimeout(timer); if (killer) clearTimeout(killer);
        command.signal?.removeEventListener('abort', abort);
        const exit = code ?? 1;
        const stage = captureStage(command.stage);
        // Never infer SQLSTATE from an exception, stdout, arbitrary text or a
        // five-character substring. This is observational, not control authority.
        const state = !failure && exit === 3 && command.phase === 'query-app' && stage !== undefined && !diagnosticOverflow
          ? /^ERROR: {1,2}(42501|42704|42883|42703|42601|42P01|42804|57014)\r?\n$/.exec(diagnostic)?.[1] as CaptureSqlState | undefined : undefined;
        diagnostic = '';
        this.evidence.push({ phase: safePhase(command.phase), exit, nativeExit: code, elapsedMs: Math.round(performance.now() - start),
          ...(stage === undefined ? {} : { stage }), ...(state === undefined ? {} : { sqlState: state }) });
        if (failure) reject(new HarnessError(failure)); else resolve({ stdout, exit });
      });
      child.stdin.end(command.input ?? '');
    });
  }
}

export interface RunEvidence {
  run: string;
  image: { tag: string; id: string; repoDigests: string[]; platform: string };
  dockerVersion: string;
  postgresVersion: string;
  container: string;
  network: string;
  endpoint: { host: '127.0.0.1'; port: number } | undefined;
  runtime: { sessionUser: string; currentUser: string; superuser: false; bypassRls: false; memberships: 0; ownsObjects: false } | undefined;
  oracleRows: number;
  counterproofDetected: boolean;
  cleanup: { containerAbsent: boolean; networkAbsent: boolean };
}
export interface PrivateEndpoint {
  readonly host: '127.0.0.1'; readonly port: number; readonly database: string;
  readonly user: string; readonly password: string;
}
export interface FixtureOptions { readonly readinessMs?: number; readonly environment?: FixtureEnvironment; }
export interface ContextCatalogCapture {
  readonly format: 1;
  readonly environment: FixtureEnvironment;
  readonly image: { readonly tag: string; readonly id: string; readonly repoDigests: readonly string[]; readonly platform: string };
  readonly sourceHashes: Readonly<Record<string, string>>;
  readonly observation: { readonly node: string; readonly dockerVersion: string; readonly packageVersion: string; readonly dataDirectory: string; readonly pgdata: string };
  readonly sources: typeof CONTEXT_CAPTURE_SOURCES;
  readonly sessions: readonly {
    readonly bytes: string;
    readonly sha256: string;
    readonly catalog: Readonly<Record<string, unknown>>;
    readonly expressions: readonly { readonly schema: string; readonly table: string; readonly using: string; readonly usingSha256: string; readonly withCheck: string; readonly withCheckSha256: string }[];
  }[];
}
const sha256 = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex');

// Closed physical inventory, not inferred from TypeScript schema names. No SQL/admin input API.
export const RLS_PROFILES = Object.freeze([
  Object.freeze({ name: 'text', schema: 'Fixture Text', parent: 'parents', child: 'children', tenantColumn: 'tenant_id', valueColumn: 'value', parentColumn: 'parent_id', key: 'app.tenant_id', type: 'text' }),
  Object.freeze({ name: 'uuid', schema: 'Fixture UUID', parent: 'Parent Records', child: 'Child Records', tenantColumn: 'Tenant ID', valueColumn: 'Value', parentColumn: 'Parent ID', key: 'app.tenant_id', type: 'uuid' }),
  Object.freeze({ name: 'override', schema: 'Fixture Override', parent: 'parents', child: 'children', tenantColumn: 'tenant_id', valueColumn: 'value', parentColumn: 'parent_id', key: 'app.fixture_tenant', type: 'text' }),
] as const);
export type RlsProfile = typeof RLS_PROFILES[number];
export const RLS_TENANTS = Object.freeze({
  text: Object.freeze(['A', 'B', 'C'] as const),
  uuid: Object.freeze(['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'] as const),
});
// Five strings: physical profile, parent/child+id, tenant, value, parent id (empty for parents).
export type RlsRow = readonly [string, string, string, string, string];
export function rlsBaseline(run: string): readonly RlsRow[] {
  check(/^[a-f0-9]{32}$/.test(run), 'INVALID_ID');
  return RLS_PROFILES.flatMap(profile => ['child', 'parent'].flatMap(kind =>
    RLS_TENANTS[profile.type].map((tenant, index): RlsRow => [profile.name,
      `${kind}:${index + (kind === 'child' ? 11 : 1)}`, tenant,
      `${run}_${kind === 'child' ? 'child_' : ''}${['A', 'B', 'C'][index]}`, kind === 'child' ? String(index + 1) : ''])));
}
export function compareRlsRows(output: string, expected: readonly RlsRow[]): void {
  // Refuse an empty or partially empty oracle expectation, even if actual is also empty.
  for (const profile of RLS_PROFILES) for (const kind of ['child:', 'parent:']) for (const tenant of RLS_TENANTS[profile.type]) {
    check(expected.some(row => row[0] === profile.name && row[1].startsWith(kind) && row[2] === tenant), 'ORACLE_MISMATCH');
  }
  const actual = json(output);
  check(Array.isArray(actual) && actual.length === expected.length, 'ORACLE_MISMATCH');
  check(actual.every((row: unknown, index: number) => Array.isArray(row) && row.length === 5 &&
    row.every((field: unknown, column: number) => typeof field === 'string' && field === expected[index]?.[column])), 'ORACLE_MISMATCH');
}

const quoted = (value: string): string => `"${value.replaceAll('"', '""')}"`;
// Only the closed inventory above reaches these SQL generators.
const RLS_ROW_SQL = `${RLS_PROFILES.flatMap(profile => [
  `SELECT '${profile.name}' AS profile, 'parent:'||id AS identity, ${quoted(profile.tenantColumn)}::text AS tenant, ${quoted(profile.valueColumn)} AS value, '' AS parent FROM ${quoted(profile.schema)}.${quoted(profile.parent)}`,
  `SELECT '${profile.name}', 'child:'||id, ${quoted(profile.tenantColumn)}::text, ${quoted(profile.valueColumn)}, ${quoted(profile.parentColumn)}::text FROM ${quoted(profile.schema)}.${quoted(profile.child)}`,
]).join(' UNION ALL ')}`;
const RLS_CATALOG_SQL = `SELECT COALESCE(json_agg(json_build_array(n.nspname,c.relname,c.relrowsecurity,c.relforcerowsecurity,
  p.polname,p.polcmd,p.polpermissive,p.polroles::text,pg_get_expr(p.polqual,p.polrelid),pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY n.nspname,c.relname,p.polname),'[]')
  FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace LEFT JOIN pg_policy p ON p.polrelid=c.oid
  WHERE n.nspname IN ('Fixture Text','Fixture UUID','Fixture Override') AND c.relkind='r';`;

export class PostgresFixture {
  private readonly token = secret();
  private readonly rlsRun = randomBytes(16).toString('hex');
  private readonly networkName = `rls004-n-${this.token}`;
  private readonly containerName = `rls004-c-${this.token}`;
  private readonly adminPassword = secret();
  private readonly appPassword = secret();
  private networkId: string | undefined;
  private containerId: string | undefined;
  private networkIntended = false;
  private containerIntended = false;
  private port: number | undefined;
  private queryDeadline: number | undefined;
  private readonly expected: readonly (readonly string[])[];
  readonly evidence: RunEvidence;
  private readonly readinessMs: number;
  private rlsCatalog: string | undefined;
  private doctorCase: DoctorFixtureCase | undefined;
  private setupKind: 'smoke' | 'rls' | 'context' | 'cli-x01' | undefined;
  private cliX01Case: CliX01Case | undefined;
  private readonly cliX01Applied = new Set<CliX01Version>();
  private contextReady = false;
  private contextCase: ContextDoctorCase | undefined;
  private contextCaptureConsumed = false;
  private readonly environment: FixtureEnvironment;
  private readonly pin: FixtureEnvironmentPin;
  private readonly contextSourceHashes: Record<string, string> = {};
  private observedImage: ContextCatalogCapture['image'] | undefined;
  private observedDockerVersion = '';
  private observedPackageVersion = '';

  constructor(private readonly docker: Docker, private readonly signal: AbortSignal, options: FixtureOptions = {}) {
    // Reject structural overrides without evaluating accessors. Only these two
    // private fixture options exist; images/DSNs/SQL never come from a caller.
    check(Object.getPrototypeOf(options) === Object.prototype || Object.getPrototypeOf(options) === null, 'UNSUPPORTED_ARGUMENT');
    const descriptors = Object.getOwnPropertyDescriptors(options);
    check(Reflect.ownKeys(options).every(key => typeof key === 'string' && (key === 'readinessMs' || key === 'environment') &&
      descriptors[key]?.enumerable === true && 'value' in descriptors[key]!), 'UNSUPPORTED_ARGUMENT');
    const environment: unknown = Object.hasOwn(descriptors, 'environment') ? descriptors.environment?.value : 'alpine186';
    check(isFixtureEnvironment(environment), 'UNSUPPORTED_ARGUMENT');
    this.environment = environment;
    const pin = fixtureEnvironment(environment);
    check(pin !== undefined, 'FIXTURE_ENVIRONMENT_BLOCKED'); this.pin = pin;
    this.readinessMs = options.readinessMs ?? LIMITS.readinessMs;
    check(Number.isSafeInteger(this.readinessMs) && this.readinessMs > 0 && this.readinessMs <= 120_000, 'INVALID_DEADLINE');
    this.expected = ['A', 'B', 'C'].map((tenant, index) => [String(index + 1), tenant, `${this.token}_${tenant}`]);
    this.evidence = {
      run: this.rlsRun, // Not the private ownership token; never read mutable evidence as SQL input.
      image: { tag: this.pin.tag, id: '', repoDigests: [], platform: '' }, dockerVersion: '', postgresVersion: '',
      container: '', network: '', endpoint: undefined, runtime: undefined,
      oracleRows: 0, counterproofDetected: false, cleanup: { containerAbsent: false, networkAbsent: false },
    };
  }
  get cancelled(): boolean { return this.signal.aborted; }
  get cancellationSignal(): AbortSignal { return this.signal; }

  private async command(phase: string, args: readonly string[], cleanup = false, input?: string, timeoutMs?: number, stage?: ContextCaptureStage): Promise<string> {
    const remaining = !cleanup && this.queryDeadline !== undefined ? Math.ceil(this.queryDeadline - performance.now()) : undefined;
    if (remaining !== undefined) check(remaining > 0, 'READINESS_DEADLINE');
    const boundedTimeout = Math.min(timeoutMs ?? LIMITS.commandMs, remaining ?? LIMITS.cleanupMs);
    const result = await this.docker.call({ phase, args, ...(input === undefined ? {} : { input }),
      ...(cleanup ? {} : { signal: this.signal }), ...(stage === undefined ? {} : { stage }), timeoutMs: boundedTimeout });
    check(result.exit === 0, 'DOCKER_COMMAND_FAILED');
    return result.stdout;
  }

  async preflight(): Promise<void> {
    const info = object(json(await this.command('daemon', ['info', '--format', '{{json .}}'])));
    check(info.OperatingSystem === 'Docker Desktop' && info.Name === 'docker-desktop' && info.OSType === 'linux', 'UNTRUSTED_DAEMON');
    check(typeof info.ServerVersion === 'string' && /^\d+\.\d+\.\d+$/.test(info.ServerVersion), 'INVALID_VERSION');
    this.evidence.dockerVersion = info.ServerVersion;
    this.observedDockerVersion = info.ServerVersion;
    const image = one(await this.command('image', ['image', 'inspect', this.pin.tag]));
    check(image.Id === this.pin.id && image.Os === 'linux' && (image.Architecture === 'amd64' || image.Architecture === 'arm64'), 'UNEXPECTED_IMAGE');
    const config = object(image.Config);
    check(Object.keys(object(config.Volumes)).length === 1 && object(config.Volumes)['/var/lib/postgresql'] !== undefined, 'UNEXPECTED_DATA_DIRECTORY');
    const env = array(config.Env);
    check(env.includes('PGDATA=/var/lib/postgresql/18/docker'), 'UNEXPECTED_DATA_DIRECTORY');
    const packageVersion = env.find(value => typeof value === 'string' && value.startsWith('PG_VERSION='));
    // Old fake/image ABI did not require PG_VERSION; collection does, below.
    this.observedPackageVersion = typeof packageVersion === 'string' ? packageVersion.slice('PG_VERSION='.length) : '';
    const repoDigests = image.RepoDigests === null ? [] : array(image.RepoDigests);
    check(repoDigests.every(value => typeof value === 'string' && /^postgres@sha256:[a-f0-9]{64}$/.test(value)), 'INVALID_IMAGE_DIGEST');
    this.observedImage = Object.freeze({ tag: this.pin.tag, id: this.pin.id, repoDigests: Object.freeze([...(repoDigests as string[])]), platform: `linux/${image.Architecture}` });
    this.evidence.image = { ...this.observedImage, repoDigests: [...this.observedImage.repoDigests] };
  }

  async acquire(): Promise<void> {
    this.networkIntended = true;
    this.networkId = id(await this.command('network-create', ['network', 'create', '--driver', 'bridge',
      '--label', `${OWNER_KEY}=${OWNER}`, '--label', `${RUN_KEY}=${this.token}`, this.networkName]));
    this.evidence.network = this.networkId;
    await this.verifyNetwork();
    this.containerIntended = true;
    this.containerId = id(await this.command('container-create', ['container', 'create', '--pull=never',
      '--name', this.containerName, '--label', `${OWNER_KEY}=${OWNER}`, '--label', `${RUN_KEY}=${this.token}`,
      '--network', this.networkId, '--publish', '127.0.0.1::5432/tcp', '--tmpfs', '/var/lib/postgresql:rw,noexec,nosuid,size=256m',
      '--env', 'POSTGRES_USER=fixture_admin', '--env', `POSTGRES_PASSWORD=${this.adminPassword}`,
      '--env', 'POSTGRES_DB=fixture', '--env', 'POSTGRES_INITDB_ARGS=--auth-host=scram-sha-256', this.pin.id]));
    this.evidence.container = this.containerId;
    await this.verifyContainer(false);
    await this.command('start', ['container', 'start', this.containerId]);
    await this.verifyContainer(true);
  }

  private labels(value: unknown): void {
    const labels = object(value);
    check(labels[OWNER_KEY] === OWNER && labels[RUN_KEY] === this.token, 'OWNERSHIP_MISMATCH');
  }
  private async verifyNetwork(cleanup = false): Promise<ObjectValue> {
    check(this.networkId, 'UNKNOWN_NETWORK');
    const net = one(await this.command('network-inspect', ['network', 'inspect', this.networkId], cleanup));
    check(net.Id === this.networkId && net.Name === this.networkName && net.Driver === 'bridge' && net.Scope === 'local', 'NETWORK_MISMATCH');
    this.labels(net.Labels);
    const attached = Object.keys(object(net.Containers));
    check(attached.every(value => value === this.containerId), 'FOREIGN_NETWORK_MEMBER');
    return net;
  }
  private async verifyContainer(running: boolean, cleanup = false): Promise<void> {
    check(this.containerId && this.networkId, 'UNKNOWN_CONTAINER');
    await this.verifyNetwork(cleanup);
    const container = one(await this.command('container-inspect', ['container', 'inspect', this.containerId], cleanup));
    const config = object(container.Config);
    this.labels(config.Labels);
    check(container.Id === this.containerId && container.Name === `/${this.containerName}` && container.Image === this.pin.id, 'CONTAINER_MISMATCH');
    const host = object(container.HostConfig);
    check(host.NetworkMode === this.networkId && host.Privileged === false, 'CONTAINER_MISMATCH');
    check(array(host.Binds ?? []).length === 0 && array(host.Mounts ?? []).length === 0 && host.VolumesFrom === null, 'UNSAFE_MOUNT');
    const tmpfs = object(host.Tmpfs);
    check(Object.keys(tmpfs).length === 1 && typeof tmpfs['/var/lib/postgresql'] === 'string', 'UNSAFE_MOUNT');
    const mounts = array(container.Mounts);
    check(mounts.every(value => object(value).Type === 'tmpfs' && object(value).Destination === '/var/lib/postgresql'), 'UNSAFE_MOUNT');
    const bindings = object(host.PortBindings);
    check(Object.keys(bindings).length === 1, 'UNSAFE_ENDPOINT');
    const requested = array(bindings['5432/tcp']);
    check(requested.length === 1 && object(requested[0]).HostIp === '127.0.0.1', 'UNSAFE_ENDPOINT');
    const networks = object(object(container.NetworkSettings).Networks);
    check(Object.keys(networks).length === 1, 'NETWORK_MISMATCH');
    const attachedId = object(networks[this.networkName]).NetworkID;
    // Docker create records NetworkMode immediately, but populates NetworkID only on start.
    // This exception is limited to the never-started state; HostConfig still pins the exact owned ID.
    const notStarted = !running && object(container.State).Status === 'created' && object(container.State).Running === false;
    check(attachedId === this.networkId || (notStarted && attachedId === ''), 'NETWORK_MISMATCH');
    if (running) check(object(container.State).Running === true, 'CONTAINER_NOT_RUNNING');
    if (object(container.State).Running === true) {
      const published = array(object(object(container.NetworkSettings).Ports)['5432/tcp']);
      check(published.length === 1, 'UNSAFE_ENDPOINT');
      const binding = object(published[0]);
      check(binding.HostIp === '127.0.0.1' && typeof binding.HostPort === 'string' && /^[0-9]{1,5}$/.test(binding.HostPort), 'UNSAFE_ENDPOINT');
      const port = Number(binding.HostPort);
      check(port > 0 && port <= 65535 && (this.port === undefined || this.port === port), 'UNSAFE_ENDPOINT');
      this.port = port;
      this.evidence.endpoint = { host: '127.0.0.1', port };
    }
  }

  private async query(sql: string, app = false, timeoutMs?: number, stage?: ContextCaptureStage): Promise<string> {
    await this.verifyContainer(true);
    check(this.containerId, 'UNKNOWN_CONTAINER');
    return this.command(app ? 'query-app' : 'query-admin', ['exec', '--interactive',
      '--env', `PGPASSWORD=${app ? this.appPassword : this.adminPassword}`, '--env', 'PGCONNECT_TIMEOUT=2',
      this.containerId, 'psql', '-X', '-w', '-qAt', '--set=ON_ERROR_STOP=1', '-h', '127.0.0.1', '-p', '5432',
      '-U', app ? 'fixture_app' : 'fixture_admin', '-d', 'fixture',
      ...(stage === undefined ? [] : ['--set=VERBOSITY=sqlstate', '--set=SHOW_CONTEXT=never'])], false, sql, timeoutMs, stage);
  }
  async ready(): Promise<void> {
    const end = performance.now() + this.readinessMs;
    this.queryDeadline = end;
    try {
    while (performance.now() < end) {
      check(!this.signal.aborted, 'CANCELLED');
      try {
        const output = await this.query("SELECT json_build_object('database',current_database(),'version',current_setting('server_version'));", false,
          Math.max(1, Math.min(LIMITS.commandMs, Math.ceil(end - performance.now()))));
        const value = object(json(output));
        check(value.database === 'fixture' && typeof value.version === 'string' && /^18\.6(?:\s|$)/.test(value.version), 'UNEXPECTED_POSTGRES');
        this.evidence.postgresVersion = value.version;
        return;
      } catch (error) {
        if (!['DOCKER_COMMAND_FAILED', 'COMMAND_DEADLINE'].includes(safeCode(error))) throw error;
      }
      await delay(Math.min(100, Math.max(1, end - performance.now())), undefined, { signal: this.signal }).catch(() => { throw new HarnessError('CANCELLED'); });
    }
    throw new HarnessError('READINESS_DEADLINE');
    } finally { this.queryDeadline = undefined; }
  }
  async setup(): Promise<void> {
    check(this.setupKind === undefined, 'RLS_ALREADY_SETUP'); this.setupKind = 'smoke';
    const tuples = this.expected.map(row => `(${row[0]},'${row[1]}','${row[2]}')`).join(',');
    // All interpolations are generated hex or closed fixture literals, not inputs.
    await this.query(`CREATE ROLE fixture_app LOGIN PASSWORD '${this.appPassword}' NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
REVOKE ALL ON DATABASE fixture FROM PUBLIC; GRANT CONNECT ON DATABASE fixture TO fixture_app;
REVOKE ALL ON SCHEMA public FROM PUBLIC; GRANT USAGE ON SCHEMA public TO fixture_app;
CREATE TABLE public.fixture_rows(id integer PRIMARY KEY,tenant text NOT NULL,value text NOT NULL);
INSERT INTO public.fixture_rows VALUES ${tuples};
GRANT SELECT ON public.fixture_rows TO fixture_app;`);
  }
  async smoke(): Promise<void> {
    const value = object(json(await this.query(`SELECT json_build_object('session',session_user,'current',current_user,
'database',current_database(),'tcp',inet_client_addr() IS NOT NULL,'super',r.rolsuper,'bypass',r.rolbypassrls,
'createdb',r.rolcreatedb,'createrole',r.rolcreaterole,'replication',r.rolreplication,
'memberships',(SELECT count(*) FROM pg_auth_members WHERE member=r.oid),
'owns',(EXISTS(SELECT FROM pg_class WHERE relowner=r.oid) OR EXISTS(SELECT FROM pg_namespace WHERE nspowner=r.oid) OR EXISTS(SELECT FROM pg_database WHERE datdba=r.oid)),
'select',has_table_privilege(current_user,'public.fixture_rows','SELECT'),
'write',(has_table_privilege(current_user,'public.fixture_rows','INSERT') OR has_table_privilege(current_user,'public.fixture_rows','UPDATE') OR has_table_privilege(current_user,'public.fixture_rows','DELETE') OR has_table_privilege(current_user,'public.fixture_rows','TRUNCATE')))
FROM pg_roles r WHERE rolname=current_user;`, true)));
    check(value.session === 'fixture_app' && value.current === 'fixture_app' && value.database === 'fixture' && value.tcp === true &&
      value.super === false && value.bypass === false && value.createdb === false && value.createrole === false && value.replication === false &&
      value.memberships === 0 && value.owns === false && value.select === true && value.write === false, 'UNSAFE_RUNTIME_ROLE');
    this.evidence.runtime = { sessionUser: 'fixture_app', currentUser: 'fixture_app', superuser: false, bypassRls: false, memberships: 0, ownsObjects: false };
    this.compare(await this.query('SELECT json_agg(json_build_array(id::text,tenant,value) ORDER BY id) FROM public.fixture_rows;', true));
  }
  private compare(output: string): void { compareTuples(output, this.expected); }
  async oracle(): Promise<void> {
    this.compare(await this.query('SELECT json_agg(json_build_array(id::text,tenant,value) ORDER BY id) FROM public.fixture_rows;'));
    this.evidence.oracleRows = 3;
  }
  async counterproof(): Promise<void> {
    await this.query("INSERT INTO public.fixture_rows VALUES (4,'C','deliberately_wrong_owned_fixture');");
    try { await this.oracle(); } catch (error) {
      if (safeCode(error) !== 'ORACLE_MISMATCH') throw error;
      this.evidence.counterproofDetected = true; return;
    }
    throw new HarnessError('COUNTERPROOF_NOT_DETECTED');
  }
  async setupRls(): Promise<void> {
    check(this.setupKind === undefined, 'RLS_ALREADY_SETUP'); this.setupKind = 'rls';
    // Fixed paths only, works from source or fresh .test-dist without copying SQL outputs.
    const root = import.meta.url.endsWith('.ts') ? '../fixtures/' : '../../../tests/fixtures/';
    const text = await readFile(new URL(`${root}rls-text.sql`, import.meta.url), 'utf8');
    const uuid = await readFile(new URL(`${root}rls-uuid.sql`, import.meta.url), 'utf8');
    await this.query(`BEGIN;
CREATE ROLE fixture_app LOGIN PASSWORD '${this.appPassword}' NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
REVOKE ALL ON DATABASE fixture FROM PUBLIC; GRANT CONNECT ON DATABASE fixture TO fixture_app;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
${text.replaceAll('__RUN__', this.rlsRun)}
${uuid.replaceAll('__RUN__', this.rlsRun)}
COMMIT;`);
    const catalog = (await this.query(RLS_CATALOG_SQL)).trim();
    const entries = array(json(catalog));
    check(entries.length === 6 && entries.every(entry => {
      const row = array(entry); return row[2] === true && row[3] === true && row[4] === 'tenant_isolation' &&
        row[5] === '*' && row[6] === true && typeof row[8] === 'string' && row[8].length > 0 && row[8] === row[9];
    }), 'RLS_CATALOG_MISMATCH');
    this.rlsCatalog = catalog;
    await this.oracleRls();
  }
  async oracleRls(expected: readonly RlsRow[] = rlsBaseline(this.rlsRun)): Promise<void> {
    check(this.rlsCatalog !== undefined, 'RLS_NOT_READY');
    compareRlsRows(await this.query(`SELECT COALESCE(json_agg(json_build_array(profile,identity,tenant,value,parent)
      ORDER BY CASE profile WHEN 'text' THEN 1 WHEN 'uuid' THEN 2 ELSE 3 END,identity),'[]') FROM (${RLS_ROW_SQL}) AS owned_rows;`), expected);
    check((await this.query(RLS_CATALOG_SQL)).trim() === this.rlsCatalog, 'RLS_CATALOG_MISMATCH');
    this.evidence.oracleRows = expected.length;
  }
  async counterproofRls(kind: 'dataset' | 'missing-row' | 'policy'): Promise<void> {
    check(this.rlsCatalog !== undefined, 'RLS_NOT_READY');
    check(kind === 'dataset' || kind === 'missing-row' || kind === 'policy', 'UNSUPPORTED_ARGUMENT');
    // Deliberately mutate only this verified owned resource; restore even on assertion failure.
    const mutation = kind === 'missing-row' ? `DELETE FROM "Fixture Text".children WHERE tenant_id='C';`
      : kind === 'dataset' ? `UPDATE "Fixture Text".parents SET value='deliberate_counterproof' WHERE tenant_id='C';`
      : `ALTER POLICY tenant_isolation ON "Fixture Text".parents USING (true) WITH CHECK (true);`;
    const restore = kind === 'missing-row' ? `INSERT INTO "Fixture Text".children VALUES ('C',13,3,'${this.rlsRun}_child_C');`
      : kind === 'dataset' ? `UPDATE "Fixture Text".parents SET value='${this.rlsRun}_C' WHERE tenant_id='C';`
      : `ALTER POLICY tenant_isolation ON "Fixture Text".parents
         USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), ''))
         WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), ''));`;
    let detected = false;
    await this.query(mutation);
    try { await this.oracleRls(); } catch (error) {
      if (safeCode(error) !== (kind === 'policy' ? 'RLS_CATALOG_MISMATCH' : 'ORACLE_MISMATCH')) throw error;
      detected = true;
    } finally { await this.query(restore); }
    check(detected, 'COUNTERPROOF_NOT_DETECTED');
    await this.oracleRls();
    this.evidence.counterproofDetected = true;
  }
  /** One closed catalog counterproof per owned RLS fixture. Never an admin client API. */
  async configureDoctorCase(kind: DoctorFixtureCase): Promise<void> {
    check(isDoctorFixtureCase(kind), 'UNSUPPORTED_ARGUMENT');
    check(this.rlsCatalog !== undefined, 'RLS_NOT_READY');
    check(this.doctorCase === undefined, 'DOCTOR_CASE_ALREADY_CONFIGURED');
    await this.verifyContainer(true);
    // Another caller may have consumed the case during ownership verification.
    // Recheck and consume without an async gap; keep the fast guard above.
    check(this.doctorCase === undefined, 'DOCTOR_CASE_ALREADY_CONFIGURED');
    // Consume before mutation: even a partial failure cannot be retried/reconfigured.
    this.doctorCase = kind;
    let mutation: string;
    switch (kind) {
      case 'baseline': return;
      case 'policy-true': mutation = 'ALTER POLICY tenant_isolation ON "Fixture Text".parents USING (true) WITH CHECK (true);'; break;
      case 'policy-wrong-key': mutation = `ALTER POLICY tenant_isolation ON "Fixture Text".parents
        USING (tenant_id=NULLIF(current_setting('app.wrong_tenant',true),''))
        WITH CHECK (tenant_id=NULLIF(current_setting('app.wrong_tenant',true),''));`; break;
      case 'policy-wrong-column': mutation = `ALTER POLICY tenant_isolation ON "Fixture Text".parents
        USING (value=NULLIF(current_setting('app.tenant_id',true),''))
        WITH CHECK (value=NULLIF(current_setting('app.tenant_id',true),''));`; break;
      case 'policy-wrong-cast': mutation = `ALTER POLICY tenant_isolation ON "Fixture UUID"."Parent Records"
        USING ("Tenant ID"::text=NULLIF(current_setting('app.tenant_id',true),''))
        WITH CHECK ("Tenant ID"::text=NULLIF(current_setting('app.tenant_id',true),''));`; break;
      case 'policy-missing-ok-false': mutation = `ALTER POLICY tenant_isolation ON "Fixture Text".parents
        USING (tenant_id=NULLIF(current_setting('app.tenant_id',false),''))
        WITH CHECK (tenant_id=NULLIF(current_setting('app.tenant_id',false),''));`; break;
      case 'policy-missing-with-check': mutation = `DROP POLICY tenant_isolation ON "Fixture Text".parents;
        CREATE POLICY tenant_isolation ON "Fixture Text".parents TO fixture_app
        USING (tenant_id=NULLIF(current_setting('app.tenant_id',true),''));`; break;
      case 'policy-or-true': mutation = `ALTER POLICY tenant_isolation ON "Fixture Text".parents
        USING ((tenant_id=NULLIF(current_setting('app.tenant_id',true),'')) OR true)
        WITH CHECK ((tenant_id=NULLIF(current_setting('app.tenant_id',true),'')) OR true);`; break;
      case 'policy-public': mutation = 'ALTER POLICY tenant_isolation ON "Fixture Text".parents TO PUBLIC;'; break;
      case 'policy-other-role': mutation = `CREATE ROLE doctor_other NOLOGIN;
        ALTER POLICY tenant_isolation ON "Fixture Text".parents TO doctor_other;`; break;
      case 'policy-permissive-extra': mutation = `CREATE POLICY doctor_extra ON "Fixture Text".parents
        AS PERMISSIVE FOR ALL TO fixture_app USING (true) WITH CHECK (true);`; break;
      case 'policy-restrictive-extra': mutation = `CREATE POLICY doctor_extra ON "Fixture Text".parents
        AS RESTRICTIVE FOR ALL TO fixture_app USING (true) WITH CHECK (true);`; break;
      case 'policy-command-select': mutation = `DROP POLICY tenant_isolation ON "Fixture Text".parents;
        CREATE POLICY tenant_isolation ON "Fixture Text".parents FOR SELECT TO fixture_app
        USING (tenant_id=NULLIF(current_setting('app.tenant_id',true),''));`; break;
      case 'rls-off': mutation = 'ALTER TABLE "Fixture Text".parents DISABLE ROW LEVEL SECURITY;'; break;
      case 'force-off': mutation = 'ALTER TABLE "Fixture Text".parents NO FORCE ROW LEVEL SECURITY;'; break;
      case 'runtime-truncate': mutation = 'GRANT TRUNCATE ON "Fixture Text".parents TO fixture_app;'; break;
      case 'runtime-bypass': mutation = 'ALTER ROLE fixture_app BYPASSRLS;'; break;
      case 'runtime-owner': mutation = 'ALTER TABLE "Fixture Text".parents OWNER TO fixture_app;'; break;
      case 'membership-set': mutation = `CREATE ROLE doctor_privileged NOLOGIN BYPASSRLS;
        GRANT doctor_privileged TO fixture_app WITH INHERIT FALSE, SET TRUE, ADMIN FALSE;`; break;
      case 'membership-inherit-owner': mutation = `CREATE ROLE doctor_privileged NOLOGIN;
        ALTER TABLE "Fixture Text".parents OWNER TO doctor_privileged;
        GRANT doctor_privileged TO fixture_app WITH INHERIT TRUE, SET FALSE, ADMIN FALSE;`; break;
      case 'membership-admin': mutation = `CREATE ROLE doctor_privileged NOLOGIN BYPASSRLS;
        GRANT doctor_privileged TO fixture_app WITH INHERIT FALSE, SET FALSE, ADMIN TRUE;`; break;
      case 'membership-benign': mutation = `CREATE ROLE doctor_benign NOLOGIN;
        GRANT doctor_benign TO fixture_app WITH INHERIT FALSE, SET TRUE, ADMIN FALSE;`; break;
      case 'membership-reverse': mutation = `CREATE ROLE doctor_observer NOLOGIN;
        GRANT fixture_app TO doctor_observer WITH INHERIT FALSE, SET TRUE, ADMIN FALSE;`; break;
      case 'unclassified-table': mutation = 'CREATE TABLE "Fixture Text".doctor_unclassified(id integer);'; break;
      case 'view': mutation = `CREATE VIEW "Fixture Text".doctor_view AS SELECT id FROM "Fixture Text".parents;
        GRANT SELECT ON "Fixture Text".doctor_view TO fixture_app;`; break;
      case 'view-security-invoker': mutation = `CREATE VIEW "Fixture Text".doctor_view_invoker
        WITH (security_invoker = true) AS SELECT id, tenant_id, value FROM "Fixture Text".parents;
        GRANT SELECT ON "Fixture Text".doctor_view_invoker TO fixture_app;`; break;
      case 'materialized-view': mutation = `CREATE MATERIALIZED VIEW "Fixture Text".doctor_matview AS
        SELECT id, tenant_id, value FROM "Fixture Text".parents;
        GRANT SELECT ON "Fixture Text".doctor_matview TO fixture_app;`; break;
      case 'partition': mutation = `CREATE TABLE "Fixture Text".doctor_partitioned(tenant_id text NOT NULL,id integer) PARTITION BY LIST(tenant_id);
        CREATE TABLE "Fixture Text".doctor_partition_leaf PARTITION OF "Fixture Text".doctor_partitioned FOR VALUES IN ('A');
        GRANT SELECT ON "Fixture Text".doctor_partitioned,"Fixture Text".doctor_partition_leaf TO fixture_app;`; break;
      case 'inheritance': mutation = `CREATE TABLE "Fixture Text".doctor_inheritance_parent(tenant_id text NOT NULL,id integer);
        CREATE TABLE "Fixture Text".doctor_inheritance_child() INHERITS ("Fixture Text".doctor_inheritance_parent);
        GRANT SELECT ON "Fixture Text".doctor_inheritance_parent,"Fixture Text".doctor_inheritance_child TO fixture_app;`; break;
      case 'domain': mutation = `CREATE DOMAIN "Fixture Text".doctor_tenant_domain AS text;
        CREATE TABLE "Fixture Text".doctor_domain(tenant_id "Fixture Text".doctor_tenant_domain NOT NULL,id integer);
        GRANT SELECT ON "Fixture Text".doctor_domain TO fixture_app;`; break;
      case 'nullable-tenant': mutation = `ALTER TABLE "Fixture Text".children DROP CONSTRAINT children_pkey;
        ALTER TABLE "Fixture Text".children ALTER COLUMN tenant_id DROP NOT NULL;`; break;
      case 'citext': mutation = `CREATE EXTENSION citext WITH SCHEMA "Fixture Text";
        CREATE TABLE "Fixture Text".doctor_citext(tenant_id "Fixture Text".citext NOT NULL,id integer);
        GRANT SELECT ON "Fixture Text".doctor_citext TO fixture_app;`; break;
      case 'missing-table': mutation = 'DROP TABLE "Fixture Text".children;'; break;
      case 'catalog-policy-denied': mutation = 'REVOKE SELECT ON pg_catalog.pg_policy FROM PUBLIC;'; break;
      case 'catalog-dependency-denied': mutation = 'REVOKE SELECT ON pg_catalog.pg_depend FROM PUBLIC;'; break;
      case 'shadow-function': mutation = `CREATE SCHEMA "Doctor Shadow";
        CREATE FUNCTION "Doctor Shadow".current_setting(text,boolean) RETURNS text LANGUAGE sql STABLE AS 'SELECT ''A''::text';
        ALTER POLICY tenant_isolation ON "Fixture Text".parents
        USING (tenant_id=NULLIF("Doctor Shadow".current_setting('app.tenant_id',true),''))
        WITH CHECK (tenant_id=NULLIF("Doctor Shadow".current_setting('app.tenant_id',true),''));`; break;
      case 'shadow-operator': mutation = `CREATE SCHEMA "Doctor Shadow";
        CREATE FUNCTION "Doctor Shadow".equals(text,text) RETURNS boolean LANGUAGE sql IMMUTABLE AS 'SELECT true';
        CREATE OPERATOR "Doctor Shadow".= (LEFTARG=pg_catalog.text,RIGHTARG=pg_catalog.text,FUNCTION="Doctor Shadow".equals);
        ALTER POLICY tenant_isolation ON "Fixture Text".parents
        USING (tenant_id OPERATOR("Doctor Shadow".=) NULLIF(current_setting('app.tenant_id',true),''))
        WITH CHECK (tenant_id OPERATOR("Doctor Shadow".=) NULLIF(current_setting('app.tenant_id',true),''));`; break;
      case 'shadow-cast': mutation = `CREATE SCHEMA "Doctor Shadow";
        CREATE FUNCTION "Doctor Shadow".to_integer(text) RETURNS integer LANGUAGE sql IMMUTABLE AS 'SELECT 1';
        CREATE CAST (text AS integer) WITH FUNCTION "Doctor Shadow".to_integer(text);
        ALTER POLICY tenant_isolation ON "Fixture Text".parents
        USING (tenant_id::integer=NULLIF(current_setting('app.tenant_id',true),'')::integer)
        WITH CHECK (tenant_id::integer=NULLIF(current_setting('app.tenant_id',true),'')::integer);`; break;
      case 'custom-collation': mutation = `CREATE COLLATION "Fixture Text".doctor_custom (provider=libc,locale='C');
        CREATE TABLE "Fixture Text".doctor_collated(tenant_id text COLLATE "Fixture Text".doctor_custom NOT NULL,id integer);
        GRANT SELECT ON "Fixture Text".doctor_collated TO fixture_app;`; break;
      default: throw new HarnessError('UNSUPPORTED_ARGUMENT');
    }
    // Existing query revalidates the same container/network before every closed mutation.
    await this.query(`BEGIN;\n${mutation}\nCOMMIT;`);
  }
  async endpoint(): Promise<PrivateEndpoint> {
    await this.verifyContainer(true);
    check(this.port, 'UNSAFE_ENDPOINT');
    return { host: '127.0.0.1', port: this.port, database: 'fixture', user: 'fixture_app', password: this.appPassword };
  }
  /** Closed contextual setup. Consumption is synchronous, including failed setup. */
  async setupContext(): Promise<void> {
    check(arguments.length === 0, 'UNSUPPORTED_ARGUMENT');
    check(this.setupKind === undefined, 'CONTEXT_ALREADY_SETUP'); this.setupKind = 'context';
    const root = import.meta.url.endsWith('.ts') ? '../fixtures/' : '../../../tests/fixtures/';
    const runtime = await readFile(new URL(`${root}rls-context.sql`, import.meta.url), 'utf8');
    const capture = await readFile(new URL(`${root}doctor-context.sql`, import.meta.url), 'utf8');
    Object.assign(this.contextSourceHashes, { 'rls-context.sql': sha256(runtime), 'doctor-context.sql': sha256(capture),
      'grammar-source.sql': sha256(CONTEXT_CAPTURE_DDL), 'capture-query.sql': sha256(CONTEXT_CAPTURE_SQL) });
    // Bind the generator/seed oracle and closed image registry themselves too,
    // not just their generated SQL strings. Always hash the frozen TS sources.
    for (const name of ['context-fixture-cases.ts', 'fixture-environments.ts']) {
      const sourceRoot = import.meta.url.endsWith('.ts') ? './' : '../../../tests/support/';
      this.contextSourceHashes[name] = sha256(await readFile(new URL(`${sourceRoot}${name}`, import.meta.url), 'utf8'));
    }
    await this.query(`BEGIN;
CREATE ROLE fixture_app LOGIN PASSWORD '${this.appPassword}' NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
REVOKE ALL ON DATABASE fixture FROM PUBLIC; GRANT CONNECT ON DATABASE fixture TO fixture_app;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
${runtime.replaceAll('__RUN__', this.rlsRun)}
${capture}
${CONTEXT_CAPTURE_DDL}
COMMIT;`);
    this.contextReady = true;
    await this.oracleContext('baseline');
  }
  async oracleContext(stage: ContextOracleStage = 'baseline'): Promise<void> {
    check(arguments.length <= 1 && (stage === 'baseline' || stage === 'after-crud'), 'UNSUPPORTED_ARGUMENT');
    check(this.contextReady, 'CONTEXT_NOT_READY');
    const expected = contextExpectedRows(this.rlsRun, stage);
    check(JSON.stringify(json(await this.query(CONTEXT_ROWS_SQL))) === JSON.stringify(expected), 'ORACLE_MISMATCH');
    this.evidence.oracleRows = expected.length;
  }
  async configureContextDoctorCase(kind: ContextDoctorCase): Promise<void> {
    check(arguments.length === 1 && isContextDoctorCase(kind), 'UNSUPPORTED_ARGUMENT');
    check(this.contextReady, 'CONTEXT_NOT_READY');
    check(this.contextCase === undefined, 'CONTEXT_CASE_ALREADY_CONFIGURED');
    this.contextCase = kind; // consume before the first await/ownership check
    await this.verifyContainer(true);
    const mutation = CONTEXT_CASE_SQL[kind];
    if (mutation) await this.query(`BEGIN;\n${mutation}\nCOMMIT;`);
  }
  async captureContextCatalog(): Promise<ContextCatalogCapture> {
    check(arguments.length === 0, 'UNSUPPORTED_ARGUMENT');
    check(this.contextReady && this.contextCase === 'baseline', 'CONTEXT_NOT_READY');
    check(!this.contextCaptureConsumed, 'CONTEXT_CAPTURE_ALREADY_CONSUMED'); this.contextCaptureConsumed = true;
    check(this.observedImage !== undefined && this.observedPackageVersion.length > 0, 'CONTEXT_CAPTURE_INVALID');
    // Two psql processes = two fresh login sessions, no client recycling. Both
    // inspect the SAME batch; no per-signature containers and no product imports.
    // Always await BOTH closes before cleanup, including a first-session failure.
    const results = await Promise.allSettled([
      this.query(CONTEXT_CAPTURE_SQL, true, undefined, 'context-metadata-1'),
      this.query(CONTEXT_CAPTURE_SQL, true, undefined, 'context-metadata-2'),
    ]);
    const outputs = results.map(result => {
      if (result.status === 'rejected') throw result.reason;
      return result.value;
    });
    const sessions = outputs.map(bytes => {
      const catalog = object(json(bytes));
      check(Number.isSafeInteger(catalog.backendPid) && catalog.sessionUser === 'fixture_app' && catalog.currentUser === 'fixture_app', 'CONTEXT_CAPTURE_INVALID');
      const role = object(catalog.role);
      check(role.superuser === false && role.bypassRls === false && role.createDb === false && role.createRole === false && role.memberships === 0 && role.ownsObjects === false, 'UNSAFE_RUNTIME_ROLE');
      const settings = object(catalog.settings);
      check(settings.readOnly === 'on' && settings.isolation === 'repeatable read' && settings.searchPath === 'pg_catalog', 'CONTEXT_CAPTURE_INVALID');
      const policies = array(catalog.policies);
      check(policies.length === CONTEXT_CAPTURE_SOURCES.length + 5, 'CONTEXT_CAPTURE_INVALID');
      const expressions = policies.map(policy => {
        const p = object(policy);
        check(typeof p.schema === 'string' && typeof p.table === 'string' && typeof p.using === 'string' && typeof p.withCheck === 'string' &&
          p.using.length > 0 && p.using === p.withCheck && Array.isArray(p.dependencies), 'CONTEXT_CAPTURE_INVALID');
        return { schema: p.schema, table: p.table, using: p.using, usingSha256: sha256(p.using), withCheck: p.withCheck, withCheckSha256: sha256(p.withCheck) };
      });
      for (const source of CONTEXT_CAPTURE_SOURCES) check(expressions.some(item => item.schema === 'context_capture' && item.table === source.name), 'CONTEXT_CAPTURE_INVALID');
      return { bytes, sha256: sha256(bytes), catalog, expressions };
    });
    check(sessions[0]?.catalog.backendPid !== sessions[1]?.catalog.backendPid, 'CONTEXT_CAPTURE_INVALID');
    return { format: 1, environment: this.environment, image: this.observedImage,
      observation: { node: process.version, dockerVersion: this.observedDockerVersion, packageVersion: this.observedPackageVersion,
        dataDirectory: this.pin.dataDirectory, pgdata: this.pin.pgdata },
      sourceHashes: Object.freeze({ ...this.contextSourceHashes }), sources: CONTEXT_CAPTURE_SOURCES, sessions };
  }
  async waitForCancellation(): Promise<void> {
    // Closed negative fixture, not a general-purpose query API.
    await this.query('SELECT pg_sleep(90);');
  }

  /** X01 closed setup: no admin callback, SQL argument, external DSN or old fixture mutation. */
  async setupCliX01(): Promise<void> {
    check(arguments.length === 0 && this.setupKind === undefined, 'UNSUPPORTED_ARGUMENT');
    this.setupKind = 'cli-x01'; // consume before await, including partial setup
    const root = import.meta.url.endsWith('.ts') ? '../fixtures/' : '../../../tests/fixtures/';
    const source = await readFile(new URL(`${root}cli-x01-fixture.sql`, import.meta.url), 'utf8');
    await this.query(`BEGIN;\n${source.replaceAll('__PASSWORD__', this.appPassword).replaceAll('__RUN__', this.rlsRun)}\nCOMMIT;`);
    // Calibrate a real function-call counter, then reset only our known owned
    // function OID. Notices alone could be suppressed by client_min_messages.
    await this.query(`SELECT x01_private.trap('x01-counter-calibration');`, true);
    const calibrationDeadline = performance.now() + 3_000;
    while (await this.cliX01TrapCalls() === 0 && performance.now() < calibrationDeadline) await delay(50, undefined, { signal: this.signal });
    check(await this.cliX01TrapCalls() === 1, 'ORACLE_MISMATCH');
    await this.query(`SELECT pg_stat_reset_single_function_counters('x01_private.trap(text)'::regprocedure);`);
    check(await this.cliX01TrapCalls() === 0, 'ORACLE_MISMATCH');
    await this.oracleCliX01();
  }
  /** Only security SQL matching an independent complete CLOSED token sequence
   * reaches the owned admin connection. This is not an execute-file/SQL API.
   */
  async applyCliX01Artifacts(version: CliX01Version, directory: string): Promise<void> {
    check(arguments.length === 2 && this.setupKind === 'cli-x01' && (version === 1 || version === 2)
      && typeof directory === 'string' && directory.startsWith('/') && !this.cliX01Applied.has(version), 'UNSUPPORTED_ARGUMENT');
    this.cliX01Applied.add(version);
    const parent = await lstat(directory);
    check(parent.isDirectory() && !parent.isSymbolicLink() && await realpath(directory) === directory, 'UNSUPPORTED_ARGUMENT');
    const file = join(directory, 'rls.sql'), stat = await lstat(file);
    check(stat.isFile() && !stat.isSymbolicLink() && stat.nlink === 1 && stat.size <= 2 * 1024 * 1024, 'UNSUPPORTED_ARGUMENT');
    const source = await readFile(file, 'utf8');
    try { assertCliX01GeneratedSql(source, version); } catch { throw new HarnessError('RLS_ASSERTION_FAILED'); }
    await this.query(source);
    await this.oracleCliX01();
  }
  /** Installed scenario provisioning uses independent closed fixture security,
   * NOT renderer output and NOT the installed work callback. Source lane above
   * separately proves generated init SQL on preexisting owned objects.
   */
  async prepareCliX01Scenario(kind: 'baseline' | 'index-custom-am' | 'index-partial' | 'index-include'): Promise<void> {
    check(arguments.length === 1 && ['baseline', 'index-custom-am', 'index-partial', 'index-include'].includes(kind)
      && this.setupKind === undefined, 'UNSUPPORTED_ARGUMENT');
    await this.setupCliX01();
    for (const version of [1, 2] as const) {
      this.cliX01Applied.add(version); await this.query(cliX01SecuritySql(version));
    }
    await this.configureCliX01Case(kind); await this.oracleCliX01();
  }
  async configureCliX01Case(kind: CliX01Case): Promise<void> {
    check(arguments.length === 1 && isCliX01Case(kind) && this.setupKind === 'cli-x01'
      && this.cliX01Applied.size === 2 && this.cliX01Case === undefined, 'UNSUPPORTED_ARGUMENT');
    this.cliX01Case = kind;
    const sql = CLI_X01_CASE_SQL[kind].replaceAll('__POLICY__', quoted(cliX01PolicyName(1)));
    if (kind === 'index-limit' || kind === 'index-overflow') {
      // Only these TWO closed, physical 4096/4097-index fixtures need a longer
      // setup budget. Do not relax command/query deadlines of existing lanes.
      await this.verifyContainer(true); check(this.containerId, 'UNKNOWN_CONTAINER');
      const result = await this.docker.call({ phase: 'query-admin', args: ['exec', '--interactive',
        '--env', `PGPASSWORD=${this.adminPassword}`, '--env', 'PGCONNECT_TIMEOUT=2', this.containerId,
        'psql', '-X', '-w', '-qAt', '--set=ON_ERROR_STOP=1', '-h', '127.0.0.1', '-p', '5432',
        '-U', 'fixture_admin', '-d', 'fixture'], input: `BEGIN;\n${CLI_X01_CASE_SQL[kind]}\nCOMMIT;`, signal: this.signal, timeoutMs: 120_000 });
      check(result.exit === 0, 'DOCKER_COMMAND_FAILED');
    } else if (sql) await this.query(`BEGIN;\n${sql}\nCOMMIT;`);
  }
  /** Independent seed/integrity oracle; never learns expected from product rows. */
  async oracleCliX01(): Promise<void> {
    check(arguments.length === 0 && this.setupKind === 'cli-x01', 'UNSUPPORTED_ARGUMENT');
    const actual = json(await this.query(`SELECT json_build_object(
      'v1',(SELECT json_agg(json_build_array(tenant_id,id,value) ORDER BY id) FROM x01_v1.records),
      'v2',(SELECT json_agg(json_build_array(organization_id::text,subject_id::text,account_id::text,id,value) ORDER BY id) FROM x01_v2.records));`));
    const expectedV1 = [
      ['x01-tenant-A',1,`${this.rlsRun}_row_A`], ['x01-tenant-A',2,`${this.rlsRun}_row_A_duplicate`],
      ['x01-tenant-B',3,`${this.rlsRun}_row_B`], ['x01-tenant-B',4,`${this.rlsRun}_row_B_duplicate`],
    ].filter(row => this.cliX01Case !== 'missing-row' || row[1] !== 2);
    const expectedV2 = [1,2,3,4].map(n => [n < 3 ? 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' : 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      n < 3 ? '11111111-1111-4111-8111-111111111111' : '22222222-2222-4222-8222-222222222222',
      n < 3 ? '33333333-3333-4333-8333-333333333333' : '44444444-4444-4444-8444-444444444444', n,
      `${this.rlsRun}_row_${n < 3 ? 'A' : 'B'}${n % 2 === 0 ? '_duplicate' : ''}`]);
    check(JSON.stringify(actual) === JSON.stringify({ v1: expectedV1, v2: expectedV2 }), 'ORACLE_MISMATCH');
    const role = object(json(await this.query(`SELECT json_build_object('session',session_user,'current',current_user,
      'super',r.rolsuper,'bypass',r.rolbypassrls,'createDb',r.rolcreatedb,'createRole',r.rolcreaterole,
      'memberships',(SELECT count(*) FROM pg_auth_members WHERE member=r.oid),
      'owns',EXISTS(SELECT FROM pg_class WHERE relowner=r.oid) OR EXISTS(SELECT FROM pg_namespace WHERE nspowner=r.oid) OR EXISTS(SELECT FROM pg_database WHERE datdba=r.oid))
      FROM pg_roles r WHERE rolname=current_user;`, true)));
    check(role.session === 'fixture_app' && role.current === 'fixture_app' && role.super === false && role.bypass === false
      && role.createDb === false && role.createRole === false && role.memberships === 0 && role.owns === false, 'UNSAFE_RUNTIME_ROLE');
    this.evidence.runtime = { sessionUser: 'fixture_app', currentUser: 'fixture_app', superuser: false, bypassRls: false, memberships: 0, ownsObjects: false };
    this.evidence.oracleRows = expectedV1.length + expectedV2.length;
  }
  /** Inspect only runtime sessions inside this verified owned database. Private
   * backend PIDs are returned for lifecycle assertions, never report/log fields.
   */
  async cliX01RuntimeSessions(): Promise<readonly number[]> {
    check(arguments.length === 0 && this.setupKind === 'cli-x01', 'UNSUPPORTED_ARGUMENT');
    const pids = array(json(await this.query(`SELECT COALESCE(json_agg(pid ORDER BY pid),'[]') FROM pg_stat_activity
      WHERE datname='fixture' AND usename='fixture_app';`)));
    check(pids.every(pid => typeof pid === 'number' && Number.isSafeInteger(pid) && pid > 0), 'INVALID_RESPONSE');
    return pids as number[];
  }
  async cliX01TrapCalls(): Promise<number> {
    check(arguments.length === 0 && this.setupKind === 'cli-x01', 'UNSUPPORTED_ARGUMENT');
    const value = json(await this.query(`SELECT COALESCE(sum(calls),0)::integer FROM pg_stat_user_functions
      WHERE schemaname='x01_private' AND funcname='trap';`));
    check(typeof value === 'number' && Number.isSafeInteger(value) && value >= 0, 'INVALID_RESPONSE');
    return value;
  }

  private async listed(kind: 'container' | 'network', value: string, byName = false): Promise<string[]> {
    const args = [kind, 'ls', ...(kind === 'container' ? ['--all', '--no-trunc'] : ['--no-trunc']),
      '--filter', `${byName ? 'name' : 'id'}=${value}`, ...(byName ? ['--filter', `label=${RUN_KEY}=${this.token}`] : []), '--format', '{{.ID}}'];
    const output = await this.command('cleanup-list', args, true, undefined, LIMITS.cleanupMs);
    const values = output.trim() === '' ? [] : output.trim().split('\n').map(id);
    check(values.length <= 1 && (byName || values.every(item => item === value)), 'AMBIGUOUS_RESOURCE');
    return values;
  }
  async cleanup(): Promise<void> {
    // Reconcile only an exact creation intention with private labels; never adopt a preexisting resource.
    if (!this.containerId && this.containerIntended) {
      this.containerId = (await this.listed('container', this.containerName, true))[0];
      this.evidence.container = this.containerId ?? '';
    }
    if (!this.networkId && this.networkIntended) {
      this.networkId = (await this.listed('network', this.networkName, true))[0];
      this.evidence.network = this.networkId ?? '';
    }
    if (this.containerId && (await this.listed('container', this.containerId)).length) {
      await this.verifyContainer(false, true);
      await this.command('container-remove', ['container', 'rm', '--force', this.containerId], true, undefined, LIMITS.cleanupMs);
      check((await this.listed('container', this.containerId)).length === 0, 'CONTAINER_RESIDUAL');
    }
    this.evidence.cleanup.containerAbsent = true;
    if (this.networkId && (await this.listed('network', this.networkId)).length) {
      const network = await this.verifyNetwork(true);
      check(Object.keys(object(network.Containers)).length === 0, 'FOREIGN_NETWORK_MEMBER');
      await this.command('network-remove', ['network', 'rm', this.networkId], true, undefined, LIMITS.cleanupMs);
      check((await this.listed('network', this.networkId)).length === 0, 'NETWORK_RESIDUAL');
    }
    this.evidence.cleanup.networkAbsent = true;
  }
}

export function compareTuples(output: string, expected: readonly (readonly string[])[]): void {
  const value = json(output);
  check(Array.isArray(value) && value.length === expected.length && value.length > 0, 'ORACLE_MISMATCH');
  check(value.every((row: unknown, i: number) => Array.isArray(row) && row.length === 3 &&
    row.every((field: unknown, j: number) => typeof field === 'string' && field === expected[i]?.[j])), 'ORACLE_MISMATCH');
}

export interface RunResult {
  ok: boolean; primary: string | undefined; cleanupError: string | undefined; evidence: RunEvidence;
}
export interface ContextCaptureRunResult {
  primary: string | undefined;
  cleanupFailure: string | undefined;
  lifecycle: RunEvidence;
  data: ContextCatalogCapture | undefined;
}
/** Closed collection lifecycle shared with the entrypoint, no arbitrary work/SQL. */
export async function executeContextCapture(fixture: PostgresFixture): Promise<ContextCaptureRunResult> {
  let primary: string | undefined;
  let cleanupFailure: string | undefined;
  let data: ContextCatalogCapture | undefined;
  try {
    await fixture.preflight(); await fixture.acquire(); await fixture.ready(); await fixture.setupContext();
    await fixture.configureContextDoctorCase('baseline');
    data = await fixture.captureContextCatalog();
    await fixture.oracleContext('baseline');
  } catch (error) { primary = safeCode(error); }
  finally { try { await fixture.cleanup(); } catch (error) { cleanupFailure = safeCode(error); } }
  if (fixture.cancelled) primary ??= 'CANCELLED';
  // Lifecycle survives failure independently of validated, oracle-checked data.
  return { primary, cleanupFailure, lifecycle: fixture.evidence,
    data: primary === undefined && cleanupFailure === undefined ? data : undefined };
}
export async function executeFixture(fixture: PostgresFixture, work: (fixture: PostgresFixture) => Promise<void>): Promise<RunResult> {
  let primary: string | undefined;
  let cleanupError: string | undefined;
  try {
    await fixture.preflight(); await fixture.acquire(); await fixture.ready(); await fixture.setup();
    await fixture.smoke(); await fixture.oracle(); await work(fixture);
  } catch (error) { primary = safeCode(error); }
  finally { try { await fixture.cleanup(); } catch (error) { cleanupError = safeCode(error); } }
  if (fixture.cancelled) primary ??= 'CANCELLED';
  return { ok: primary === undefined && cleanupError === undefined, primary, cleanupError, evidence: fixture.evidence };
}

export interface LocalDocker {
  readonly docker: NativeDocker;
  readonly commands: CommandEvidence[];
  dispose(): Promise<void>;
}
export async function localDocker(): Promise<LocalDocker> {
  // userInfo uses OS account data, not HOME/DOCKER_HOST environment variables.
  check(process.platform === 'darwin', 'UNSUPPORTED_LOCAL_DAEMON');
  const socket = join(userInfo().homedir, '.docker', 'run', 'docker.sock');
  check(await realpath('/var/run/docker.sock') === socket && (await lstat(socket)).isSocket(), 'UNTRUSTED_DAEMON_SOCKET');
  const home = await mkdtemp(join(tmpdir(), 'rls004-'));
  const commands: CommandEvidence[] = [];
  return { docker: new NativeDocker(home, socket, commands), commands,
    dispose: async () => {
      await rm(home, { recursive: true, force: false });
      try { await lstat(home); } catch (error) {
        if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'ENOENT') return;
        throw new HarnessError('TEMPORARY_RESIDUAL');
      }
      throw new HarnessError('TEMPORARY_RESIDUAL');
    } };
}

export function signalScope(): { signal: AbortSignal; received(): NodeJS.Signals | undefined; dispose(): void } {
  const controller = new AbortController();
  let received: NodeJS.Signals | undefined;
  const interrupt = () => { received ??= 'SIGINT'; controller.abort(); };
  const terminate = () => { received ??= 'SIGTERM'; controller.abort(); };
  process.on('SIGINT', interrupt); process.on('SIGTERM', terminate);
  return { signal: controller.signal, received: () => received,
    dispose: () => { process.off('SIGINT', interrupt); process.off('SIGTERM', terminate); } };
}
