// Private test infrastructure. Never imported by src or exported from the package.
// Companion PgBouncer lifecycle. Reuses only the Docker/Command contract from
// postgres-harness.ts; never imports PostgresFixture's private methods and
// never calls a PostgresFixture instance directly (see Story025 ownership rules).
import { createHash, randomBytes } from 'node:crypto';
import type { Command, CommandResult, Docker } from './postgres-harness.js';

const OWNER = 'rls-drizzle-private-pooler-005';
const OWNER_KEY = 'dev.rls-drizzle.pooler-owner';
const RUN_KEY = 'dev.rls-drizzle.pooler-run';
const ID = /^[a-f0-9]{64}$/;

export class PoolerError extends Error {
  constructor(readonly code: string) { super(code); this.name = 'PoolerError'; }
}
export function poolerSafeCode(error: unknown): string {
  const allowed = new Set(`PRIVATE_FAILURE INVALID_RESPONSE INVALID_ID IMAGE_ID_NOT_PINNED UNEXPECTED_POOLER_IMAGE
DOCKER_COMMAND_FAILED UNKNOWN_NETWORK NETWORK_MISMATCH FOREIGN_NETWORK_MEMBER PG_NETWORK_MEMBER_MISSING
UNKNOWN_CONTAINER CONTAINER_MISMATCH CONTAINER_NOT_RUNNING OWNERSHIP_MISMATCH READINESS_DEADLINE UNSAFE_ENDPOINT
CANCELLED COMMAND_DEADLINE ALREADY_ACQUIRED NOT_ACQUIRED CONTAINER_RESIDUAL AMBIGUOUS_RESOURCE ASCII_UNSAFE_CONFIG
CONSOLE_FAILURE UNSUPPORTED_ARGUMENT VARIANT_ALREADY_SET UNSAFE_CONSOLE_COMMAND UNSAFE_MOUNT`.split(/\s+/));
  return error instanceof PoolerError && allowed.has(error.code) ? error.code : 'PRIVATE_FAILURE';
}
function check(value: unknown, code: string): asserts value { if (!value) throw new PoolerError(code); }
type ObjectValue = Record<string, unknown>;
function object(value: unknown): ObjectValue {
  check(typeof value === 'object' && value !== null && !Array.isArray(value), 'INVALID_RESPONSE');
  return value as ObjectValue;
}
function array(value: unknown): unknown[] { check(Array.isArray(value), 'INVALID_RESPONSE'); return value; }
function json(text: string): unknown {
  try { return JSON.parse(text) as unknown; } catch { throw new PoolerError('INVALID_RESPONSE'); }
}
function one(text: string): ObjectValue {
  const values = array(json(text)); check(values.length === 1, 'INVALID_RESPONSE'); return object(values[0]);
}
function id(text: string): string { const value = text.trim(); check(ID.test(value), 'INVALID_ID'); return value; }
function secret(): string { return randomBytes(24).toString('hex'); }

/** Seleção documental fechada, docs/planning/pgbouncer-source-selection.json.
 * `imageId` NÃO é fornecido aqui: é desconhecido até o primeiro pull/inspect
 * autorizado (ADR0016/story025 §Fontes). Preflight falha fechado sem ele.
 */
export const PGBOUNCER_PIN = Object.freeze({
  tag: 'edoburu/pgbouncer:v1.26.1-p0',
  repository: 'edoburu/pgbouncer',
  indexDigest: 'sha256:488422e38cff912895d0d65d8963fcd306e6ac589a724398b6eb8e294e94d624',
  platformManifestDigest: 'sha256:3e89f38939cf42bb3639563e758a0d6f8a06f674bae790bf50c6415bf54d14ed',
  platform: 'linux/arm64',
  user: 'postgres',
  uid: 70,
  gid: 70,
  entrypoint: Object.freeze(['/entrypoint.sh']),
  cmd: Object.freeze(['/usr/bin/pgbouncer', '/etc/pgbouncer/pgbouncer.ini']),
});

export type PoolMode = 'session' | 'transaction';
export type SessionVariant = 'S-BASE' | 'S-REUSE1';
export interface PoolerIniValues {
  readonly poolMode: PoolMode;
  readonly defaultPoolSize: number; readonly minPoolSize: number; readonly reservePoolSize: number;
  readonly maxClientConn: number; readonly maxDbConnections: number; readonly maxUserConnections: number;
  readonly maxPreparedStatements: number; readonly userPoolSize: number;
}
const SESSION_BASE: PoolerIniValues = Object.freeze({ poolMode: 'session', defaultPoolSize: 2, minPoolSize: 0,
  reservePoolSize: 0, maxClientConn: 8, maxDbConnections: 2, maxUserConnections: 2, maxPreparedStatements: 2, userPoolSize: 2 });
const SESSION_REUSE1: PoolerIniValues = Object.freeze({ ...SESSION_BASE,
  defaultPoolSize: 1, maxDbConnections: 1, maxUserConnections: 1, userPoolSize: 1 });
export const SESSION_VARIANTS: Readonly<Record<SessionVariant, PoolerIniValues>> = Object.freeze({
  'S-BASE': SESSION_BASE, 'S-REUSE1': SESSION_REUSE1,
});
export type TransactionVariant = 'T-BASE' | 'T-CAP0';
const TRANSACTION_BASE: PoolerIniValues = Object.freeze({ poolMode: 'transaction', defaultPoolSize: 2, minPoolSize: 0,
  reservePoolSize: 0, maxClientConn: 8, maxDbConnections: 2, maxUserConnections: 2, maxPreparedStatements: 2, userPoolSize: 2 });
// Story026 §2: counterproof-only variant. Never a positive prepared-support claim.
const TRANSACTION_CAP0: PoolerIniValues = Object.freeze({ ...TRANSACTION_BASE, maxPreparedStatements: 0 });
export const TRANSACTION_VARIANTS: Readonly<Record<TransactionVariant, PoolerIniValues>> = Object.freeze({
  'T-BASE': TRANSACTION_BASE, 'T-CAP0': TRANSACTION_CAP0,
});
export type PoolVariant = SessionVariant | TransactionVariant;
const POOLER_VARIANTS: Readonly<Record<PoolVariant, PoolerIniValues>> = Object.freeze({ ...SESSION_VARIANTS, ...TRANSACTION_VARIANTS });

/** Pure data generator. Templates são dados de teste gerados aqui, nunca
 * arquivos externos novos (desenho §2/7).
 */
export function renderPgbouncerIni(values: PoolerIniValues, dbAlias: string, pgHostAlias: string, authFilePath: string, adminUser: string): string {
  return `[databases]
${dbAlias} = host=${pgHostAlias} port=5432 dbname=fixture

[pgbouncer]
listen_addr = 0.0.0.0
listen_port = 6432
auth_type = scram-sha-256
auth_file = ${authFilePath}
admin_users = ${adminUser}
stats_users =
pool_mode = ${values.poolMode}
default_pool_size = ${values.defaultPoolSize}
min_pool_size = ${values.minPoolSize}
reserve_pool_size = ${values.reservePoolSize}
reserve_pool_timeout = 5
max_client_conn = ${values.maxClientConn}
max_db_connections = ${values.maxDbConnections}
max_user_connections = ${values.maxUserConnections}
max_prepared_statements = ${values.maxPreparedStatements}
server_round_robin = 0
server_reset_query = DISCARD ALL
server_reset_query_always = 0
server_lifetime = 3600
server_idle_timeout = 600
server_connect_timeout = 5
server_login_retry = 1
query_wait_timeout = 10
query_timeout = 0
client_idle_timeout = 0
idle_transaction_timeout = 15
max_packet_size = 1048576
track_extra_parameters =
ignore_startup_parameters =
client_tls_sslmode = disable
server_tls_sslmode = disable
log_connections = 0
log_disconnections = 0
log_pooler_errors = 0
`;
}
/** SCRAM aceita o plaintext documentado no auth_file para autenticar o
 * upstream (desenho §2); nunca persistido fora deste gerador em memória.
 */
export function renderUserlist(entries: readonly { readonly user: string; readonly password: string }[]): string {
  return `${entries.map(entry => `"${entry.user}" "${entry.password}"`).join('\n')}\n`;
}
export function configHash(ini: string, userlist: string): string {
  return createHash('sha256').update(`${ini}\u0000${userlist}`, 'utf8').digest('hex');
}

function asciiSafe(buffer: Buffer): void {
  for (const byte of buffer) check(byte <= 0x7f, 'ASCII_UNSAFE_CONFIG');
}
function tarHeader(name: string, size: number, mode: number, uid: number, gid: number): Buffer {
  check(name.length > 0 && name.length <= 99 && !name.includes('/'), 'UNSUPPORTED_ARGUMENT');
  const header = Buffer.alloc(512);
  header.write(name, 0, 'ascii');
  header.write(mode.toString(8).padStart(7, '0'), 100, 'ascii');
  header.write(uid.toString(8).padStart(7, '0'), 108, 'ascii');
  header.write(gid.toString(8).padStart(7, '0'), 116, 'ascii');
  header.write(size.toString(8).padStart(11, '0'), 124, 'ascii');
  header.write('00000000000', 136, 'ascii');
  header.fill(0x20, 148, 156);
  header[156] = 0x30; // '0': regular file
  header.write('ustar', 257, 'ascii'); header.write('00', 263, 'ascii');
  let checksum = 0; for (const byte of header) checksum += byte;
  header.write(`${checksum.toString(8).padStart(6, '0')}\0 `, 148, 'ascii');
  return header;
}
/** Minimal self-contained USTAR writer for `docker cp -` stdin, no new
 * dependency. Entries must be pure ASCII (ini/userlist content and generated
 * identifiers only); fails closed otherwise rather than risk silent mangling
 * through the shared Docker/Command string-stdin contract.
 */
export function buildConfigArchive(entries: readonly { readonly name: string; readonly content: string; readonly mode: number }[]): Buffer {
  check(entries.length > 0 && entries.length <= 8, 'UNSUPPORTED_ARGUMENT');
  const parts: Buffer[] = [];
  for (const entry of entries) {
    const data = Buffer.from(entry.content, 'utf8');
    asciiSafe(data);
    parts.push(tarHeader(entry.name, data.length, entry.mode, PGBOUNCER_PIN.uid, PGBOUNCER_PIN.gid));
    parts.push(data);
    const pad = (512 - (data.length % 512)) % 512;
    if (pad) parts.push(Buffer.alloc(pad));
  }
  parts.push(Buffer.alloc(1024));
  const archive = Buffer.concat(parts);
  asciiSafe(archive);
  return archive;
}

export interface PoolerSnapshot { readonly network: string; readonly pgContainer: string; }
export interface PoolerEndpoint {
  readonly host: '127.0.0.1'; readonly port: number; readonly database: string;
  readonly user: string; readonly password: string;
}
export interface PoolerEvidence {
  run: string;
  variant: PoolVariant;
  configHash: string;
  image: { tag: string; id: string; repoDigests: string[]; platform: string };
  container: string;
  pgHostAlias: string;
  endpoint: { host: '127.0.0.1'; port: number } | undefined;
  version: string;
  cleanup: { containerAbsent: boolean };
}
export interface PoolerOptions {
  readonly readinessMs?: number;
  /** Local image id confirmed by a prior authorized pull/inspect. Required:
   * preflight fails closed (IMAGE_ID_NOT_PINNED) without it, never a guess. */
  readonly imageId: string;
}
const CONSOLE_COMMANDS = Object.freeze(['SHOW VERSION;', 'SHOW CONFIG;', 'SHOW DATABASES;', 'SHOW USERS;', 'SHOW POOLS;'] as const);
export type ConsoleCommand = typeof CONSOLE_COMMANDS[number] | `RECONNECT ${string};`;

export class PoolerFixture {
  private readonly token = secret();
  private readonly containerName = `rls005-pb-c-${this.token}`;
  private readonly dbAlias = `x02_${this.token.slice(0, 16)}`;
  private readonly adminUser = `pbctl_${this.token.slice(0, 12)}`;
  private readonly adminPassword = secret();
  private containerId: string | undefined;
  private containerIntended = false;
  // Docker only lists a container as a network member after `container start`,
  // never at `container create --network`, even though create already binds
  // the network mode. Track this explicitly instead of inferring membership
  // from containerId's mere existence (that inference raced FOREIGN_NETWORK_MEMBER
  // against the pre-start inspect in acquire()). Once started, membership
  // persists even if the container later stops (until removed/disconnected).
  private started = false;
  private port: number | undefined;
  private pgHostAlias: string | undefined;
  private acquired = false;
  readonly evidence: PoolerEvidence;
  private readonly readinessMs: number;

  constructor(private readonly docker: Docker, private readonly signal: AbortSignal,
    private readonly snapshot: PoolerSnapshot, private readonly appPassword: string,
    private readonly variant: PoolVariant, private readonly options: PoolerOptions) {
    check(ID.test(snapshot.network) && ID.test(snapshot.pgContainer), 'INVALID_ID');
    check(typeof appPassword === 'string' && appPassword.length > 0, 'UNSUPPORTED_ARGUMENT');
    check(Object.hasOwn(POOLER_VARIANTS, variant), 'UNSUPPORTED_ARGUMENT');
    check(typeof options.imageId === 'string' && /^sha256:[a-f0-9]{64}$/.test(options.imageId), 'IMAGE_ID_NOT_PINNED');
    this.readinessMs = options.readinessMs ?? 45_000;
    check(Number.isSafeInteger(this.readinessMs) && this.readinessMs > 0 && this.readinessMs <= 120_000, 'INVALID_ID');
    this.evidence = {
      run: this.token, variant, configHash: '',
      image: { tag: PGBOUNCER_PIN.tag, id: '', repoDigests: [], platform: '' },
      container: '', pgHostAlias: '', endpoint: undefined, version: '',
      cleanup: { containerAbsent: false },
    };
  }
  get cancelled(): boolean { return this.signal.aborted; }

  private labels(value: unknown): void {
    const labels = object(value);
    check(labels[OWNER_KEY] === OWNER && labels[RUN_KEY] === this.token, 'OWNERSHIP_MISMATCH');
  }
  private async command(phase: string, args: readonly string[], cleanup = false, input?: string, timeoutMs?: number): Promise<CommandResult> {
    const result = await this.docker.call({ phase, args, ...(input === undefined ? {} : { input }),
      ...(cleanup ? {} : { signal: this.signal }), timeoutMs: timeoutMs ?? (cleanup ? 20_000 : 10_000) } satisfies Command);
    check(result.exit === 0, 'DOCKER_COMMAND_FAILED');
    return result;
  }
  private async text(phase: string, args: readonly string[], cleanup = false, input?: string, timeoutMs?: number): Promise<string> {
    return (await this.command(phase, args, cleanup, input, timeoutMs)).stdout;
  }

  /** Verifica identidade da imagem candidata contra o pin fechado. Não compara
   * manifest digest com image.Id (ADR0016: identidades distintas). */
  async preflight(): Promise<void> {
    const image = one(await this.text('pb-image-inspect', ['image', 'inspect', PGBOUNCER_PIN.tag]));
    check(image.Id === this.options.imageId, 'UNEXPECTED_POOLER_IMAGE');
    check(image.Os === 'linux' && (image.Architecture === 'arm64' || image.Architecture === 'amd64'), 'UNEXPECTED_POOLER_IMAGE');
    const config = object(image.Config);
    check(config.User === PGBOUNCER_PIN.user, 'UNEXPECTED_POOLER_IMAGE');
    check(JSON.stringify(array(config.Entrypoint)) === JSON.stringify(PGBOUNCER_PIN.entrypoint), 'UNEXPECTED_POOLER_IMAGE');
    check(JSON.stringify(array(config.Cmd)) === JSON.stringify(PGBOUNCER_PIN.cmd), 'UNEXPECTED_POOLER_IMAGE');
    const repoDigests = image.RepoDigests === null ? [] : array(image.RepoDigests);
    check(repoDigests.every(value => typeof value === 'string' && new RegExp(`^${PGBOUNCER_PIN.repository}@sha256:[a-f0-9]{64}$`).test(value)), 'UNEXPECTED_POOLER_IMAGE');
    this.evidence.image = { tag: PGBOUNCER_PIN.tag, id: this.options.imageId,
      repoDigests: [...(repoDigests as string[])], platform: `linux/${image.Architecture}` };
  }

  /** Correlaciona a rede owned do PG por inspect (membership único) antes de
   * criar o companion; nunca cria/segunda-rede no PG. */
  private async verifyPgNetwork(expectPoolerMember: boolean, cleanup = false): Promise<string> {
    const net = one(await this.text('pb-network-inspect', ['network', 'inspect', this.snapshot.network], cleanup));
    check(net.Id === this.snapshot.network, 'NETWORK_MISMATCH');
    const containers = object(net.Containers);
    check(Object.hasOwn(containers, this.snapshot.pgContainer), 'PG_NETWORK_MEMBER_MISSING');
    const expectedCount = expectPoolerMember ? 2 : 1;
    check(Object.keys(containers).length === expectedCount, 'FOREIGN_NETWORK_MEMBER');
    if (expectPoolerMember) check(this.containerId !== undefined && Object.hasOwn(containers, this.containerId), 'FOREIGN_NETWORK_MEMBER');
    const alias = object(containers[this.snapshot.pgContainer]).Name;
    check(typeof alias === 'string' && alias.length > 0, 'PG_NETWORK_MEMBER_MISSING');
    return alias;
  }
  private async verifyContainer(running: boolean, cleanup = false): Promise<void> {
    check(this.containerId, 'UNKNOWN_CONTAINER');
    await this.verifyPgNetwork(this.started, cleanup);
    const container = one(await this.text('pb-container-inspect', ['container', 'inspect', this.containerId], cleanup));
    const config = object(container.Config);
    this.labels(config.Labels);
    check(container.Id === this.containerId && container.Name === `/${this.containerName}` && container.Image === this.options.imageId, 'CONTAINER_MISMATCH');
    const host = object(container.HostConfig);
    check(host.NetworkMode === this.snapshot.network && host.Privileged === false, 'CONTAINER_MISMATCH');
    check(array(host.Binds ?? []).length === 0 && array(host.Mounts ?? []).length === 0 && host.VolumesFrom === null, 'UNSAFE_MOUNT');
    const bindings = object(host.PortBindings);
    check(Object.keys(bindings).length === 1, 'UNSAFE_ENDPOINT');
    const requested = array(bindings['6432/tcp']);
    check(requested.length === 1 && object(requested[0]).HostIp === '127.0.0.1', 'UNSAFE_ENDPOINT');
    if (running) check(object(container.State).Running === true, 'CONTAINER_NOT_RUNNING');
    if (object(container.State).Running === true) {
      const published = array(object(object(container.NetworkSettings).Ports)['6432/tcp']);
      check(published.length === 1, 'UNSAFE_ENDPOINT');
      const binding = object(published[0]);
      check(binding.HostIp === '127.0.0.1' && typeof binding.HostPort === 'string' && /^[0-9]{1,5}$/.test(binding.HostPort), 'UNSAFE_ENDPOINT');
      const port = Number(binding.HostPort);
      check(port > 0 && port <= 65535 && (this.port === undefined || this.port === port), 'UNSAFE_ENDPOINT');
      this.port = port;
      this.evidence.endpoint = { host: '127.0.0.1', port };
    }
  }

  async acquire(): Promise<void> {
    check(!this.acquired, 'ALREADY_ACQUIRED'); this.acquired = true;
    const pgHostAlias = await this.verifyPgNetwork(false);
    this.pgHostAlias = pgHostAlias;
    this.evidence.pgHostAlias = pgHostAlias;
    const values = POOLER_VARIANTS[this.variant];
    const authFilePath = '/etc/pgbouncer/userlist.txt';
    const ini = renderPgbouncerIni(values, this.dbAlias, pgHostAlias, authFilePath, this.adminUser);
    const userlist = renderUserlist([{ user: 'fixture_app', password: this.appPassword }, { user: this.adminUser, password: this.adminPassword }]);
    this.evidence.configHash = configHash(ini, userlist);
    this.containerIntended = true;
    this.containerId = id(await this.text('pb-container-create', ['container', 'create', '--pull=never',
      '--name', this.containerName, '--label', `${OWNER_KEY}=${OWNER}`, '--label', `${RUN_KEY}=${this.token}`,
      '--network', this.snapshot.network, '--publish', '127.0.0.1::6432/tcp', PGBOUNCER_PIN.tag]));
    this.evidence.container = this.containerId;
    await this.verifyContainer(false);
    const archive = buildConfigArchive([
      { name: 'pgbouncer.ini', content: ini, mode: 0o600 },
      { name: 'userlist.txt', content: userlist, mode: 0o600 },
    ]);
    await this.command('pb-config-copy', ['cp', '-', `${this.containerId}:/etc/pgbouncer`], false, archive.toString('ascii'));
    await this.command('pb-start', ['container', 'start', this.containerId]);
    this.started = true;
    await this.verifyContainer(true);
  }

  private async console(sql: ConsoleCommand, timeoutMs?: number): Promise<string> {
    check((CONSOLE_COMMANDS as readonly string[]).includes(sql) || /^RECONNECT x02_[0-9a-f]{16};$/.test(sql), 'UNSAFE_CONSOLE_COMMAND');
    await this.verifyContainer(true);
    check(this.containerId, 'UNKNOWN_CONTAINER');
    return this.text('pb-console', ['exec', '--interactive', '--env', `PGPASSWORD=${this.adminPassword}`,
      '--env', 'PGCONNECT_TIMEOUT=2', this.containerId, 'psql', '-X', '-w', '-qAt', '--set=ON_ERROR_STOP=1',
      '-h', '127.0.0.1', '-p', '6432', '-U', this.adminUser, '-d', 'pgbouncer'], false, sql, timeoutMs);
  }
  async ready(): Promise<void> {
    const end = performance.now() + this.readinessMs;
    while (performance.now() < end) {
      check(!this.signal.aborted, 'CANCELLED');
      try {
        const version = (await this.console('SHOW VERSION;', Math.max(1, Math.min(10_000, Math.ceil(end - performance.now()))))).trim();
        check(version.includes('1.26.1'), 'UNEXPECTED_POOLER_IMAGE');
        this.evidence.version = version;
        return;
      } catch (error) {
        if (!['DOCKER_COMMAND_FAILED', 'COMMAND_DEADLINE'].includes(poolerSafeCode(error))) throw error;
      }
      await new Promise(resolve => setTimeout(resolve, Math.min(100, Math.max(1, end - performance.now()))));
    }
    throw new PoolerError('READINESS_DEADLINE');
  }
  async showConfig(): Promise<string> { return this.console('SHOW CONFIG;'); }
  async showDatabases(): Promise<string> { return this.console('SHOW DATABASES;'); }
  async showUsers(): Promise<string> { return this.console('SHOW USERS;'); }
  async showPools(): Promise<string> { return this.console('SHOW POOLS;'); }
  async reconnect(): Promise<void> { await this.console(`RECONNECT ${this.dbAlias};` as ConsoleCommand); }
  async endpoint(): Promise<PoolerEndpoint> {
    await this.verifyContainer(true);
    check(this.port, 'UNSAFE_ENDPOINT');
    return { host: '127.0.0.1', port: this.port, database: this.dbAlias, user: 'fixture_app', password: this.appPassword };
  }
  /** Control identity through the app's own alias (not the admin console db).
   * Story025 §PB-S-PREFLIGHT: the control user is bouncer-local only and must
   * never resolve as a real backend role — connecting here must fail. */
  async controlEndpoint(): Promise<PoolerEndpoint> {
    await this.verifyContainer(true);
    check(this.port, 'UNSAFE_ENDPOINT');
    return { host: '127.0.0.1', port: this.port, database: this.dbAlias, user: this.adminUser, password: this.adminPassword };
  }
  /** The admin console db itself (`pgbouncer`), as the non-admin app user.
   * Story025 §PB-S-PREFLIGHT: proves the app identity cannot reach admin. */
  async adminDatabaseEndpoint(): Promise<PoolerEndpoint> {
    await this.verifyContainer(true);
    check(this.port, 'UNSAFE_ENDPOINT');
    return { host: '127.0.0.1', port: this.port, database: 'pgbouncer', user: 'fixture_app', password: this.appPassword };
  }

  private async listed(value: string): Promise<string[]> {
    const output = await this.text('pb-cleanup-list', ['container', 'ls', '--all', '--no-trunc',
      '--filter', `id=${value}`, '--format', '{{.ID}}'], true);
    const values = output.trim() === '' ? [] : output.trim().split('\n').map(id);
    check(values.length <= 1 && values.every(item => item === value), 'AMBIGUOUS_RESOURCE');
    return values;
  }
  /** Só remove o companion; a rede/container PG permanecem responsabilidade do
   * chamador (PostgresFixture.cleanup), executada depois de provar ausência. */
  async cleanup(): Promise<void> {
    if (!this.containerId && this.containerIntended) {
      this.containerId = (await this.text('pb-cleanup-list', ['container', 'ls', '--all', '--no-trunc',
        '--filter', `name=${this.containerName}`, '--filter', `label=${RUN_KEY}=${this.token}`, '--format', '{{.ID}}'], true)).trim().split('\n').filter(Boolean)[0];
      this.evidence.container = this.containerId ?? '';
    }
    if (this.containerId && (await this.listed(this.containerId)).length) {
      await this.verifyContainer(false, true);
      await this.command('pb-container-remove', ['container', 'rm', '--force', this.containerId], true, undefined, 20_000);
      check((await this.listed(this.containerId)).length === 0, 'CONTAINER_RESIDUAL');
    }
    this.evidence.cleanup.containerAbsent = true;
  }
}
