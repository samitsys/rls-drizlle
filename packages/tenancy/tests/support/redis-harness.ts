// Private test infrastructure. Never imported by src or exported from the package.
// ADR0018 decision 2 (P4-M8): disposable Redis harness, test infra only.
import { spawn } from 'node:child_process';
import type { ChildProcessWithoutNullStreams } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { lstat, mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir, userInfo } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

export const IMAGE = 'redis:8.2-alpine';
export const IMAGE_ID = 'sha256:fe9daae35cd4fd6ec22416aa4fe0cf6b3e36741e06ff45b9986253fe2a81c041';
export const LIMITS = Object.freeze({ commandMs: 10_000, readinessMs: 20_000, cleanupMs: 20_000, outputBytes: 1_048_576 });
const OWNER = 'rls-drizzle-private-020';
const OWNER_KEY = 'dev.rls-drizzle.owner-020';
const RUN_KEY = 'dev.rls-drizzle.run-020';
const ID = /^[a-f0-9]{64}$/;

export class HarnessError extends Error {
  constructor(readonly code: string) { super(code); this.name = 'HarnessError'; }
}
// All diagnostics are generated here, never copied from a process/error payload.
export function safeCode(error: unknown): string {
  const allowed = new Set(`PRIVATE_FAILURE INVALID_RESPONSE INVALID_ID INVALID_DEADLINE CANCELLED COMMAND_DEADLINE OUTPUT_LIMIT PROCESS_FAILED
DOCKER_COMMAND_FAILED UNTRUSTED_DAEMON INVALID_VERSION UNEXPECTED_IMAGE UNEXPECTED_DATA_DIRECTORY INVALID_IMAGE_DIGEST OWNERSHIP_MISMATCH
UNKNOWN_NETWORK NETWORK_MISMATCH FOREIGN_NETWORK_MEMBER UNKNOWN_CONTAINER CONTAINER_MISMATCH UNSAFE_MOUNT UNSAFE_ENDPOINT CONTAINER_NOT_RUNNING
UNEXPECTED_REDIS READINESS_DEADLINE COUNTERPROOF_NOT_DETECTED AMBIGUOUS_RESOURCE CONTAINER_RESIDUAL
NETWORK_RESIDUAL UNSUPPORTED_LOCAL_DAEMON UNTRUSTED_DAEMON_SOCKET INJECTED_SETUP_FAILURE MISSING_RESOURCE_EVIDENCE RESOURCE_RESIDUAL
CHILD_LANE_FAILED UNEXPECTED_CHILD_EXIT CHILD_CLEANUP_FAILED UNEXPECTED_CHILD_FAILURE SIGNAL_BEFORE_ACQUISITION UNSUPPORTED_ARGUMENT
REQUIRED_NODE_VERSION OVERLAP_NOT_PROVED RUN_NOT_EXCLUSIVE FIRST_TEARDOWN_FAILED OVERLAP_LANE_FAILED
REDIS_NOT_READY REDIS_ALREADY_SETUP TEMPORARY_RESIDUAL ORACLE_MISMATCH`.split(/\s+/));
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
  readonly args: readonly string[];
  readonly input?: string;
  readonly signal?: AbortSignal;
  readonly timeoutMs?: number;
}
export interface CommandResult { readonly stdout: string; readonly exit: number; }
export interface Docker { call(command: Command): Promise<CommandResult>; }
export interface CommandEvidence { phase: string; exit: number; elapsedMs: number; nativeExit?: number | null; }
const commandPhases = new Set(`daemon image network-create network-inspect container-create container-inspect start
redis-admin redis-app cleanup-list container-remove network-remove independent-absence`.split(/\s+/));
const safePhase = (phase: string) => commandPhases.has(phase) ? phase : 'private-command';
export type ProcessLauncher = (args: readonly string[], env: NodeJS.ProcessEnv) => ChildProcessWithoutNullStreams;

export function childEnvironment(home: string): NodeJS.ProcessEnv {
  return { PATH: '/usr/local/bin:/usr/bin:/bin', HOME: home, LANG: 'C', LC_ALL: 'C', DOCKER_CONFIG: home };
}

/** No shell, inherited env, personal Docker config, or sync subprocesses. Redis commands are never logged. */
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
      // stderr is never retained: Redis auth/commands must not leak into evidence.
      child.stderr.on('data', (data: Buffer) => {
        bytes += data.length;
        if (bytes > LIMITS.outputBytes) stop('OUTPUT_LIMIT');
      });
      child.on('error', () => { failure = 'PROCESS_FAILED'; });
      child.stdin.on('error', () => { /* EPIPE is classified by child exit, never logged. */ });
      child.on('close', code => {
        clearTimeout(timer); if (killer) clearTimeout(killer);
        command.signal?.removeEventListener('abort', abort);
        const exit = code ?? 1;
        this.evidence.push({ phase: safePhase(command.phase), exit, nativeExit: code, elapsedMs: Math.round(performance.now() - start) });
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
  redisVersion: string;
  container: string;
  network: string;
  endpoint: { host: '127.0.0.1'; port: number } | undefined;
  oracleChecked: boolean;
  counterproofDetected: boolean;
  cleanup: { containerAbsent: boolean; networkAbsent: boolean };
}
export interface PrivateEndpoint {
  readonly host: '127.0.0.1'; readonly port: number; readonly password: string;
}

export class RedisFixture {
  private readonly token = secret();
  private readonly containerPassword = secret();
  private readonly networkName = `rls020-n-${this.token}`;
  private readonly containerName = `rls020-c-${this.token}`;
  private readonly canaryKey = `rls020:${this.token}`;
  private readonly canaryValue = secret();
  private networkId: string | undefined;
  private containerId: string | undefined;
  private networkIntended = false;
  private containerIntended = false;
  private port: number | undefined;
  private queryDeadline: number | undefined;
  readonly evidence: RunEvidence;
  private readonly readinessMs: number;
  private setupDone = false;
  private observedImage: { readonly tag: string; readonly id: string; readonly repoDigests: readonly string[]; readonly platform: string } | undefined;
  private observedDockerVersion = '';
  private observedRedisVersion = '';

  constructor(private readonly docker: Docker, private readonly signal: AbortSignal, options: { readinessMs?: number } = {}) {
    check(Object.getPrototypeOf(options) === Object.prototype || Object.getPrototypeOf(options) === null, 'UNSUPPORTED_ARGUMENT');
    const descriptors = Object.getOwnPropertyDescriptors(options);
    check(Reflect.ownKeys(options).every(key => key === 'readinessMs' && descriptors[key as string]?.enumerable === true), 'UNSUPPORTED_ARGUMENT');
    this.readinessMs = options.readinessMs ?? LIMITS.readinessMs;
    check(Number.isSafeInteger(this.readinessMs) && this.readinessMs > 0 && this.readinessMs <= 60_000, 'INVALID_DEADLINE');
    this.evidence = {
      run: this.token.slice(0, 32), // Not the private ownership token verbatim; never read as command input.
      image: { tag: IMAGE, id: '', repoDigests: [], platform: '' }, dockerVersion: '', redisVersion: '',
      container: '', network: '', endpoint: undefined, oracleChecked: false, counterproofDetected: false,
      cleanup: { containerAbsent: false, networkAbsent: false },
    };
  }
  get cancelled(): boolean { return this.signal.aborted; }

  private async command(phase: string, args: readonly string[], cleanup = false, input?: string, timeoutMs?: number): Promise<string> {
    const remaining = !cleanup && this.queryDeadline !== undefined ? Math.ceil(this.queryDeadline - performance.now()) : undefined;
    if (remaining !== undefined) check(remaining > 0, 'READINESS_DEADLINE');
    const boundedTimeout = Math.min(timeoutMs ?? LIMITS.commandMs, remaining ?? LIMITS.cleanupMs);
    const result = await this.docker.call({ phase, args, ...(input === undefined ? {} : { input }),
      ...(cleanup ? {} : { signal: this.signal }), timeoutMs: boundedTimeout });
    check(result.exit === 0, 'DOCKER_COMMAND_FAILED');
    return result.stdout;
  }

  async preflight(): Promise<void> {
    const info = object(json(await this.command('daemon', ['info', '--format', '{{json .}}'])));
    check(info.OperatingSystem === 'Docker Desktop' && info.Name === 'docker-desktop' && info.OSType === 'linux', 'UNTRUSTED_DAEMON');
    check(typeof info.ServerVersion === 'string' && /^\d+\.\d+\.\d+$/.test(info.ServerVersion), 'INVALID_VERSION');
    this.evidence.dockerVersion = info.ServerVersion;
    this.observedDockerVersion = info.ServerVersion;
    const image = one(await this.command('image', ['image', 'inspect', IMAGE]));
    check(image.Id === IMAGE_ID && image.Os === 'linux' && (image.Architecture === 'amd64' || image.Architecture === 'arm64'), 'UNEXPECTED_IMAGE');
    const config = object(image.Config);
    check(Object.keys(object(config.Volumes)).length === 1 && object(config.Volumes)['/data'] !== undefined, 'UNEXPECTED_DATA_DIRECTORY');
    const env = array(config.Env);
    const redisVersion = env.find(value => typeof value === 'string' && value.startsWith('REDIS_VERSION='));
    this.observedRedisVersion = typeof redisVersion === 'string' ? redisVersion.slice('REDIS_VERSION='.length) : '';
    const repoDigests = image.RepoDigests === null ? [] : array(image.RepoDigests);
    check(repoDigests.every(value => typeof value === 'string' && /^redis@sha256:[a-f0-9]{64}$/.test(value)), 'INVALID_IMAGE_DIGEST');
    const observedImage = Object.freeze({ tag: IMAGE, id: IMAGE_ID, repoDigests: Object.freeze([...(repoDigests as string[])]), platform: `linux/${image.Architecture}` });
    this.observedImage = observedImage;
    this.evidence.image = { ...observedImage, repoDigests: [...observedImage.repoDigests] };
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
      '--network', this.networkId, '--publish', '127.0.0.1::6379/tcp', '--tmpfs', '/data:rw,noexec,nosuid,size=64m',
      IMAGE_ID, 'redis-server', '--requirepass', this.containerPassword, '--save', '', '--appendonly', 'no']));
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
    check(container.Id === this.containerId && container.Name === `/${this.containerName}` && container.Image === IMAGE_ID, 'CONTAINER_MISMATCH');
    const host = object(container.HostConfig);
    check(host.NetworkMode === this.networkId && host.Privileged === false, 'CONTAINER_MISMATCH');
    check(array(host.Binds ?? []).length === 0 && array(host.Mounts ?? []).length === 0 && host.VolumesFrom === null, 'UNSAFE_MOUNT');
    const tmpfs = object(host.Tmpfs);
    check(Object.keys(tmpfs).length === 1 && typeof tmpfs['/data'] === 'string', 'UNSAFE_MOUNT');
    const mounts = array(container.Mounts);
    check(mounts.every(value => object(value).Type === 'tmpfs' && object(value).Destination === '/data'), 'UNSAFE_MOUNT');
    const bindings = object(host.PortBindings);
    check(Object.keys(bindings).length === 1, 'UNSAFE_ENDPOINT');
    const requested = array(bindings['6379/tcp']);
    check(requested.length === 1 && object(requested[0]).HostIp === '127.0.0.1', 'UNSAFE_ENDPOINT');
    const networks = object(object(container.NetworkSettings).Networks);
    check(Object.keys(networks).length === 1, 'NETWORK_MISMATCH');
    const attachedId = object(networks[this.networkName]).NetworkID;
    const notStarted = !running && object(container.State).Status === 'created' && object(container.State).Running === false;
    check(attachedId === this.networkId || (notStarted && attachedId === ''), 'NETWORK_MISMATCH');
    if (running) check(object(container.State).Running === true, 'CONTAINER_NOT_RUNNING');
    if (object(container.State).Running === true) {
      const published = array(object(object(container.NetworkSettings).Ports)['6379/tcp']);
      check(published.length === 1, 'UNSAFE_ENDPOINT');
      const binding = object(published[0]);
      check(binding.HostIp === '127.0.0.1' && typeof binding.HostPort === 'string' && /^[0-9]{1,5}$/.test(binding.HostPort), 'UNSAFE_ENDPOINT');
      const port = Number(binding.HostPort);
      check(port > 0 && port <= 65535 && (this.port === undefined || this.port === port), 'UNSAFE_ENDPOINT');
      this.port = port;
      this.evidence.endpoint = { host: '127.0.0.1', port };
    }
  }

  private async redisCli(args: readonly string[], phase: 'redis-admin' | 'redis-app' = 'redis-admin', timeoutMs?: number): Promise<string> {
    await this.verifyContainer(true);
    check(this.containerId, 'UNKNOWN_CONTAINER');
    return this.command(phase, ['exec', '--interactive', this.containerId, 'redis-cli',
      '-h', '127.0.0.1', '-p', '6379', '-a', this.containerPassword, '--no-auth-warning', ...args], false, undefined, timeoutMs);
  }
  async ready(): Promise<void> {
    const end = performance.now() + this.readinessMs;
    this.queryDeadline = end;
    try {
      while (performance.now() < end) {
        check(!this.signal.aborted, 'CANCELLED');
        try {
          const output = (await this.redisCli(['PING'], 'redis-admin',
            Math.max(1, Math.min(LIMITS.commandMs, Math.ceil(end - performance.now()))))).trim();
          check(output === 'PONG', 'UNEXPECTED_REDIS');
          const infoOutput = await this.redisCli(['INFO', 'server']);
          const versionLine = infoOutput.split(/\r?\n/).find(line => line.startsWith('redis_version:'));
          check(typeof versionLine === 'string', 'UNEXPECTED_REDIS');
          this.evidence.redisVersion = versionLine.slice('redis_version:'.length).trim();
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
    check(!this.setupDone, 'REDIS_ALREADY_SETUP'); this.setupDone = true;
    const reply = (await this.redisCli(['SET', this.canaryKey, this.canaryValue], 'redis-app')).trim();
    check(reply === 'OK', 'UNEXPECTED_REDIS');
  }
  async oracle(): Promise<void> {
    const value = (await this.redisCli(['GET', this.canaryKey], 'redis-app')).trim();
    check(value === this.canaryValue, 'ORACLE_MISMATCH');
    this.evidence.oracleChecked = true;
  }
  async counterproof(): Promise<void> {
    await this.redisCli(['SET', this.canaryKey, 'deliberately_wrong_owned_canary'], 'redis-app');
    try { await this.oracle(); } catch (error) {
      if (safeCode(error) !== 'ORACLE_MISMATCH') throw error;
      this.evidence.counterproofDetected = true; return;
    }
    throw new HarnessError('COUNTERPROOF_NOT_DETECTED');
  }
  async endpoint(): Promise<PrivateEndpoint> {
    await this.verifyContainer(true);
    check(this.port, 'UNSAFE_ENDPOINT');
    return { host: '127.0.0.1', port: this.port, password: this.containerPassword };
  }
  /** Closed negative fixture, not a general-purpose command API. */
  async waitForCancellation(): Promise<void> {
    await this.redisCli(['DEBUG', 'SLEEP', '90'], 'redis-admin', 95_000);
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

export interface RunResult {
  ok: boolean; primary: string | undefined; cleanupError: string | undefined; evidence: RunEvidence;
}
export async function executeFixture(fixture: RedisFixture, work: (fixture: RedisFixture) => Promise<void>): Promise<RunResult> {
  let primary: string | undefined;
  let cleanupError: string | undefined;
  try {
    await fixture.preflight(); await fixture.acquire(); await fixture.ready(); await fixture.setup();
    await fixture.oracle(); await work(fixture);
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
  check(process.platform === 'darwin', 'UNSUPPORTED_LOCAL_DAEMON');
  const socket = join(userInfo().homedir, '.docker', 'run', 'docker.sock');
  check(await realpath('/var/run/docker.sock') === socket && (await lstat(socket)).isSocket(), 'UNTRUSTED_DAEMON_SOCKET');
  const home = await mkdtemp(join(tmpdir(), 'rls020-'));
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
