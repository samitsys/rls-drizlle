// Private test infrastructure. Never imported by src or exported from the package.
// X03-04 Kafka: disposable single-node KRaft (combined mode, no Zookeeper) harness,
// same ownership/cleanup pattern as redis-harness.ts (story027), test infra only.
import { spawn } from 'node:child_process';
import type { ChildProcessWithoutNullStreams } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { lstat, mkdtemp, realpath, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir, userInfo } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

export const IMAGE = 'apache/kafka:4.3.1';
export const IMAGE_ID = 'sha256:77e3df9054047a88b520d0cc46e16696d3b22022e1d580aeccd2632df6532837';
export const LIMITS = Object.freeze({ commandMs: 15_000, readinessMs: 40_000, cleanupMs: 20_000, outputBytes: 1_048_576 });
const OWNER = 'rls-drizzle-private-037';
const OWNER_KEY = 'dev.rls-drizzle.owner-037';
const RUN_KEY = 'dev.rls-drizzle.run-037';
const ID = /^[a-f0-9]{64}$/;

export class HarnessError extends Error {
  constructor(readonly code: string) { super(code); this.name = 'HarnessError'; }
}
export function safeCode(error: unknown): string {
  const allowed = new Set(`PRIVATE_FAILURE INVALID_RESPONSE INVALID_ID INVALID_DEADLINE CANCELLED COMMAND_DEADLINE OUTPUT_LIMIT PROCESS_FAILED
DOCKER_COMMAND_FAILED UNTRUSTED_DAEMON INVALID_VERSION UNEXPECTED_IMAGE INVALID_IMAGE_DIGEST OWNERSHIP_MISMATCH
UNKNOWN_NETWORK NETWORK_MISMATCH FOREIGN_NETWORK_MEMBER UNKNOWN_CONTAINER CONTAINER_MISMATCH UNSAFE_ENDPOINT CONTAINER_NOT_RUNNING
UNEXPECTED_KAFKA READINESS_DEADLINE AMBIGUOUS_RESOURCE CONTAINER_RESIDUAL
NETWORK_RESIDUAL UNSUPPORTED_LOCAL_DAEMON UNTRUSTED_DAEMON_SOCKET MISSING_RESOURCE_EVIDENCE RESOURCE_RESIDUAL
UNSUPPORTED_ARGUMENT REQUIRED_NODE_VERSION TEMPORARY_RESIDUAL NO_FREE_PORT`.split(/\s+/));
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
kafka-topics cleanup-list container-remove network-remove independent-absence`.split(/\s+/));
const safePhase = (phase: string) => commandPhases.has(phase) ? phase : 'private-command';
export type ProcessLauncher = (args: readonly string[], env: NodeJS.ProcessEnv) => ChildProcessWithoutNullStreams;

export function childEnvironment(home: string): NodeJS.ProcessEnv {
  return { PATH: '/usr/local/bin:/usr/bin:/bin', HOME: home, LANG: 'C', LC_ALL: 'C', DOCKER_CONFIG: home };
}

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
  container: string;
  network: string;
  endpoint: { host: '127.0.0.1'; port: number } | undefined;
  cleanup: { containerAbsent: boolean; networkAbsent: boolean };
}
export interface PrivateEndpoint {
  readonly brokers: readonly string[];
}

/** One free host port, probed then released immediately — Kafka's advertised
 * listener must be known before the container starts (unlike a simple
 * single-port publish), so the port cannot be discovered only afterward.
 * Known limitation: a narrow race window exists between this close() and the
 * subsequent `docker run --publish` binding that port — another process on
 * this host could claim it first. Accepted for a disposable test fixture
 * (loopback-only; Docker fails loudly with EADDRINUSE on a lost race, it
 * does not silently corrupt state); not acceptable for a production
 * allocator. Upgrade path if this proves flaky: retry allocation on
 * EADDRINUSE from `container start`. */
async function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.on('error', () => reject(new HarnessError('NO_FREE_PORT')));
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      server.close(() => {
        if (typeof address === 'object' && address !== null) resolve(address.port);
        else reject(new HarnessError('NO_FREE_PORT'));
      });
    });
  });
}

export class KafkaFixture {
  private readonly token = secret();
  private readonly networkName = `rls037-n-${this.token}`;
  private readonly containerName = `rls037-c-${this.token}`;
  private networkId: string | undefined;
  private containerId: string | undefined;
  private networkIntended = false;
  private containerIntended = false;
  private port: number | undefined;
  private queryDeadline: number | undefined;
  readonly evidence: RunEvidence;
  private readonly readinessMs: number;

  constructor(private readonly docker: Docker, private readonly signal: AbortSignal, options: { readinessMs?: number } = {}) {
    this.readinessMs = options.readinessMs ?? LIMITS.readinessMs;
    check(Number.isSafeInteger(this.readinessMs) && this.readinessMs > 0 && this.readinessMs <= 60_000, 'INVALID_DEADLINE');
    this.evidence = {
      run: this.token.slice(0, 32),
      image: { tag: IMAGE, id: '', repoDigests: [], platform: '' }, dockerVersion: '',
      container: '', network: '', endpoint: undefined,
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
    const image = one(await this.command('image', ['image', 'inspect', IMAGE]));
    check(image.Id === IMAGE_ID && image.Os === 'linux' && (image.Architecture === 'amd64' || image.Architecture === 'arm64'), 'UNEXPECTED_IMAGE');
    const repoDigests = image.RepoDigests === null ? [] : array(image.RepoDigests);
    check(repoDigests.every(value => typeof value === 'string' && /^apache\/kafka@sha256:[a-f0-9]{64}$/.test(value)), 'INVALID_IMAGE_DIGEST');
    this.evidence.image = { tag: IMAGE, id: IMAGE_ID, repoDigests: [...(repoDigests as string[])], platform: `linux/${image.Architecture}` };
  }

  async acquire(): Promise<void> {
    this.networkIntended = true;
    this.networkId = id(await this.command('network-create', ['network', 'create', '--driver', 'bridge',
      '--label', `${OWNER_KEY}=${OWNER}`, '--label', `${RUN_KEY}=${this.token}`, this.networkName]));
    this.evidence.network = this.networkId;
    await this.verifyNetwork();
    this.port = await freePort();
    this.containerIntended = true;
    // Combined KRaft mode (single node, no Zookeeper): broker+controller in one
    // process. Advertised listener must resolve from the HOST (Node test
    // runs outside Docker), hence `localhost:<freePort>` chosen before create.
    this.containerId = id(await this.command('container-create', ['container', 'create', '--pull=never',
      '--name', this.containerName, '--label', `${OWNER_KEY}=${OWNER}`, '--label', `${RUN_KEY}=${this.token}`,
      '--network', this.networkId, '--publish', `127.0.0.1:${this.port}:9092/tcp`,
      '--env', 'KAFKA_NODE_ID=1', '--env', 'KAFKA_PROCESS_ROLES=broker,controller',
      '--env', 'KAFKA_LISTENERS=PLAINTEXT://:19092,CONTROLLER://:9093,PLAINTEXT_HOST://:9092',
      '--env', `KAFKA_ADVERTISED_LISTENERS=PLAINTEXT://localhost:19092,PLAINTEXT_HOST://127.0.0.1:${this.port}`,
      '--env', 'KAFKA_CONTROLLER_LISTENER_NAMES=CONTROLLER',
      '--env', 'KAFKA_LISTENER_SECURITY_PROTOCOL_MAP=CONTROLLER:PLAINTEXT,PLAINTEXT:PLAINTEXT,PLAINTEXT_HOST:PLAINTEXT',
      '--env', 'KAFKA_INTER_BROKER_LISTENER_NAME=PLAINTEXT',
      '--env', 'KAFKA_CONTROLLER_QUORUM_VOTERS=1@localhost:9093',
      '--env', 'KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR=1', '--env', 'KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR=1',
      '--env', 'KAFKA_TRANSACTION_STATE_LOG_MIN_ISR=1', '--env', 'KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS=0',
      '--tmpfs', '/tmp/kraft-combined-logs:rw,size=256m',
      IMAGE_ID]));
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
    // No host bind-mounts (the real supply-chain risk): the image declares
    // its own anonymous Docker-managed volumes (data dirs that would be lost
    // on restart anyway, since this fixture is disposable), never a path
    // from this host's filesystem.
    check(array(host.Binds ?? []).length === 0 && host.VolumesFrom === null, 'UNSAFE_MOUNT');
    const tmpfs = object(host.Tmpfs);
    check(Object.keys(tmpfs).length === 1 && typeof tmpfs['/tmp/kraft-combined-logs'] === 'string', 'UNSAFE_MOUNT');
    const anonymousVolumeDestinations = new Set(['/etc/kafka/secrets', '/mnt/shared/config', '/var/lib/kafka/data']);
    const mounts = array(container.Mounts);
    check(mounts.every(value => {
      const mount = object(value);
      if (mount.Type === 'tmpfs') return mount.Destination === '/tmp/kraft-combined-logs';
      return mount.Type === 'volume' && typeof mount.Destination === 'string' && anonymousVolumeDestinations.has(mount.Destination);
    }), 'UNSAFE_MOUNT');
    const bindings = object(host.PortBindings);
    check(Object.keys(bindings).length === 1, 'UNSAFE_ENDPOINT');
    const requested = array(bindings['9092/tcp']);
    check(requested.length === 1 && object(requested[0]).HostIp === '127.0.0.1' && object(requested[0]).HostPort === String(this.port), 'UNSAFE_ENDPOINT');
    const networks = object(object(container.NetworkSettings).Networks);
    check(Object.keys(networks).length === 1, 'NETWORK_MISMATCH');
    const attachedId = object(networks[this.networkName]).NetworkID;
    const notStarted = !running && object(container.State).Status === 'created' && object(container.State).Running === false;
    check(attachedId === this.networkId || (notStarted && attachedId === ''), 'NETWORK_MISMATCH');
    if (running) check(object(container.State).Running === true, 'CONTAINER_NOT_RUNNING');
    if (object(container.State).Running === true) {
      const published = array(object(object(container.NetworkSettings).Ports)['9092/tcp']);
      check(published.length === 1, 'UNSAFE_ENDPOINT');
      const binding = object(published[0]);
      check(binding.HostIp === '127.0.0.1' && binding.HostPort === String(this.port), 'UNSAFE_ENDPOINT');
      this.evidence.endpoint = { host: '127.0.0.1', port: this.port! };
    }
  }

  private async kafkaTopics(args: readonly string[], timeoutMs?: number): Promise<string> {
    check(this.containerId, 'UNKNOWN_CONTAINER');
    return this.command('kafka-topics', ['exec', this.containerId, '/opt/kafka/bin/kafka-topics.sh',
      '--bootstrap-server', 'localhost:19092', ...args], false, undefined, timeoutMs);
  }
  async ready(): Promise<void> {
    const end = performance.now() + this.readinessMs;
    this.queryDeadline = end;
    try {
      while (performance.now() < end) {
        check(!this.signal.aborted, 'CANCELLED');
        try {
          await this.kafkaTopics(['--list'], Math.max(1, Math.min(LIMITS.commandMs, Math.ceil(end - performance.now()))));
          return;
        } catch (error) {
          if (!['DOCKER_COMMAND_FAILED', 'COMMAND_DEADLINE'].includes(safeCode(error))) throw error;
        }
        await delay(Math.min(500, Math.max(1, end - performance.now())), undefined, { signal: this.signal }).catch(() => { throw new HarnessError('CANCELLED'); });
      }
      throw new HarnessError('READINESS_DEADLINE');
    } finally { this.queryDeadline = undefined; }
  }
  async endpoint(): Promise<PrivateEndpoint> {
    await this.verifyContainer(true);
    check(this.port, 'UNSAFE_ENDPOINT');
    return { brokers: [`127.0.0.1:${this.port}`] };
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

export interface LocalDocker {
  readonly docker: NativeDocker;
  readonly commands: CommandEvidence[];
  dispose(): Promise<void>;
}
export async function localDocker(): Promise<LocalDocker> {
  check(process.platform === 'darwin', 'UNSUPPORTED_LOCAL_DAEMON');
  const socket = join(userInfo().homedir, '.docker', 'run', 'docker.sock');
  check(await realpath('/var/run/docker.sock') === socket && (await lstat(socket)).isSocket(), 'UNTRUSTED_DAEMON_SOCKET');
  const home = await mkdtemp(join(tmpdir(), 'rls037-'));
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
