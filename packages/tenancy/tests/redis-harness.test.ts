import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  executeFixture, HarnessError, IMAGE_ID, RedisFixture, safeCode,
} from './support/redis-harness.js';
import type { Command, CommandResult, Docker } from './support/redis-harness.js';

const NID = 'a'.repeat(64);
const CID = 'b'.repeat(64);
const canaries = ['CANARY_PRINCIPAL', 'CANARY_TOKEN', 'CANARY_PASSWORD', 'redis://CANARY_URL'];

class FakeDocker implements Docker {
  readonly calls: Command[] = [];
  network: Record<string, unknown> | undefined;
  container: Record<string, unknown> | undefined;
  store = new Map<string, string>();
  fault: string | undefined;
  corrupt: ((kind: string, value: Record<string, unknown>) => Record<string, unknown>) | undefined;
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
        Config: { Volumes: { '/data': {} }, Env: ['REDIS_VERSION=8.2.11'] } }]); break;
      case 'network-create':
        this.network = { Id: NID, Name: args.at(-1), Driver: 'bridge', Scope: 'local', Labels: this.labels(args), Containers: {} };
        stdout = NID; break;
      case 'container-create': {
        const name = this.option(args, '--name');
        const networkName = this.network!.Name as string;
        this.container = { Id: CID, Name: `/${name}`, Image: IMAGE_ID, Config: { Labels: this.labels(args) },
          HostConfig: { NetworkMode: NID, Privileged: false, Binds: null, Mounts: [], VolumesFrom: null,
            Tmpfs: { '/data': 'rw,noexec,nosuid,size=64m' }, PortBindings: { '6379/tcp': [{ HostIp: '127.0.0.1', HostPort: '' }] } },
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
        settings.Ports = { '6379/tcp': [{ HostIp: '127.0.0.1', HostPort: '55123' }] };
        this.network!.Containers = { [CID]: {} }; break;
      }
      case 'redis-admin': case 'redis-app': {
        const cmd = args.slice(args.indexOf('--no-auth-warning') + 1);
        const verb = cmd[0]?.toUpperCase();
        if (verb === 'PING') stdout = 'PONG';
        else if (verb === 'INFO') stdout = 'redis_version:8.2.11\r\nother:value\r\n';
        else if (verb === 'SET') { this.store.set(cmd[1]!, cmd[2] ?? ''); stdout = 'OK'; }
        else if (verb === 'GET') stdout = this.store.get(cmd[1]!) ?? '';
        else if (verb === 'DEBUG') return { stdout: '', exit: 0 }; // sleep: resolved immediately in fakes
        break;
      }
      case 'cleanup-list': {
        const kind = args[0] as 'container' | 'network';
        const resource = kind === 'container' ? this.container : this.network;
        const nameFilter = args.find(value => value.startsWith('name='))?.slice('name='.length);
        const idFilter = args.find(value => value.startsWith('id='))?.slice('id='.length);
        if (nameFilter !== undefined) {
          const expectedName = kind === 'container' ? `/${nameFilter}` : nameFilter;
          stdout = resource && resource.Name === expectedName ? (resource.Id as string) : '';
        } else if (idFilter !== undefined) {
          stdout = resource && resource.Id === idFilter ? idFilter : '';
        }
        break;
      }
      case 'container-remove': this.container = undefined; if (this.network) this.network.Containers = {}; stdout = ''; break;
      case 'network-remove': this.network = undefined; stdout = ''; break;
      default: break;
    }
    return { stdout, exit: 0 };
  }
}

function fixture(docker: Docker = new FakeDocker(), signal: AbortSignal = new AbortController().signal): RedisFixture {
  return new RedisFixture(docker, signal);
}

test('020 happy path: preflight, acquire, ready, setup, oracle, counterproof, cleanup', async () => {
  const docker = new FakeDocker();
  const f = fixture(docker);
  const result = await executeFixture(f, async instance => { await instance.counterproof(); });
  assert.equal(result.ok, true);
  assert.equal(result.primary, undefined);
  assert.equal(result.cleanupError, undefined);
  assert.equal(result.evidence.oracleChecked, true);
  assert.equal(result.evidence.counterproofDetected, true);
  assert.equal(result.evidence.cleanup.containerAbsent, true);
  assert.equal(result.evidence.cleanup.networkAbsent, true);
  assert.equal(result.evidence.redisVersion, '8.2.11');
  assert.ok(/^[a-f0-9]{64}$/.test(result.evidence.container));
  assert.ok(/^[a-f0-9]{64}$/.test(result.evidence.network));
});

test('020 endpoint reflects the created container only', async () => {
  const docker = new FakeDocker();
  const f = fixture(docker);
  await f.preflight(); await f.acquire(); await f.ready(); await f.setup();
  const endpoint = await f.endpoint();
  assert.equal(endpoint.host, '127.0.0.1');
  assert.equal(endpoint.port, 55123);
  assert.ok(endpoint.password.length > 0);
  await f.cleanup();
});

test('020 rejects foreign network label (ownership mismatch)', async () => {
  const docker = new FakeDocker();
  const spoofed = { ...docker, call: (command: Command) => {
    const result = docker.call(command);
    if (command.phase === 'network-inspect') return result.then(r => {
      const parsed = JSON.parse(r.stdout) as Record<string, unknown>[];
      (parsed[0] as Record<string, unknown>).Labels = { 'dev.rls-drizzle.owner-020': 'someone-else', 'dev.rls-drizzle.run-020': 'x' };
      return { stdout: JSON.stringify(parsed), exit: 0 };
    });
    return result;
  } } as Docker;
  const f2 = new RedisFixture(spoofed, new AbortController().signal);
  await f2.preflight();
  await assert.rejects(() => f2.acquire(), error => safeCode(error) === 'OWNERSHIP_MISMATCH');
});

test('020 rejects unexpected image digest', async () => {
  const docker = new FakeDocker();
  const original = docker.call.bind(docker);
  docker.call = command => command.phase === 'image'
    ? original(command).then(() => ({ stdout: JSON.stringify([{ Id: 'sha256:' + 'f'.repeat(64), Os: 'linux', Architecture: 'arm64',
        RepoDigests: [], Config: { Volumes: { '/data': {} }, Env: ['REDIS_VERSION=8.2.11'] } }]), exit: 0 }))
    : original(command);
  const f = fixture(docker);
  await assert.rejects(() => f.preflight(), error => safeCode(error) === 'UNEXPECTED_IMAGE');
});

test('020 rejects a host bind mount (unsafe mount)', async () => {
  const docker = new FakeDocker();
  docker.corrupt = (kind, value) => {
    if (kind === 'container') (value.HostConfig as Record<string, unknown>).Binds = ['/host/path:/data'];
    return value;
  };
  const f = fixture(docker);
  await f.preflight();
  await assert.rejects(() => f.acquire(), error => safeCode(error) === 'UNSAFE_MOUNT');
});

test('020 rejects a non-loopback published port', async () => {
  const docker = new FakeDocker();
  docker.corrupt = (kind, value) => {
    if (kind === 'container') (value.HostConfig as Record<string, unknown>).PortBindings = { '6379/tcp': [{ HostIp: '0.0.0.0', HostPort: '' }] };
    return value;
  };
  const f = fixture(docker);
  await f.preflight();
  await assert.rejects(() => f.acquire(), error => safeCode(error) === 'UNSAFE_ENDPOINT');
});

test('020 oracle detects a mismatched value without being vacuously true', async () => {
  const docker = new FakeDocker();
  const f = fixture(docker);
  await f.preflight(); await f.acquire(); await f.ready(); await f.setup();
  await f.oracle(); // baseline passes
  docker.store.clear(); // simulate drift without the fixture's own mutation path
  await assert.rejects(() => f.oracle(), error => safeCode(error) === 'ORACLE_MISMATCH');
  await f.cleanup();
});

test('020 counterproof throws if the mismatch is somehow not detected', async () => {
  const docker = new FakeDocker();
  const originalSet = docker.store.set.bind(docker.store);
  let calls = 0;
  // The second SET is the deliberate mutation inside counterproof(); swallow it
  // (no-op) so the oracle keeps matching, simulating a harness that fails to
  // actually mutate the owned resource.
  docker.store.set = (key, value) => { calls++; return calls === 2 ? docker.store : originalSet(key, value); };
  const f = fixture(docker);
  await f.preflight(); await f.acquire(); await f.ready(); await f.setup();
  await assert.rejects(() => f.counterproof(), error => safeCode(error) === 'COUNTERPROOF_NOT_DETECTED');
  await f.cleanup();
});

test('020 cleanup is idempotent after resources are already removed', async () => {
  const docker = new FakeDocker();
  const f = fixture(docker);
  await f.preflight(); await f.acquire(); await f.ready(); await f.setup();
  await f.cleanup();
  await f.cleanup(); // second call finds nothing to remove; must not throw
  assert.equal(f.evidence.cleanup.containerAbsent, true);
  assert.equal(f.evidence.cleanup.networkAbsent, true);
});

test('020 secrets never appear in retained command evidence', async () => {
  const docker = new FakeDocker();
  const f = fixture(docker);
  const result = await executeFixture(f, async instance => { await instance.counterproof(); });
  const serialized = JSON.stringify(result.evidence);
  for (const canary of canaries) assert.ok(!serialized.includes(canary), `evidence must not contain ${canary}`);
});

test('020 cancellation before acquisition surfaces as CANCELLED, not a false success', async () => {
  const controller = new AbortController();
  controller.abort();
  const docker = new FakeDocker();
  const f = new RedisFixture(docker, controller.signal);
  const result = await executeFixture(f, async () => {});
  assert.equal(result.ok, false);
  assert.equal(result.primary, 'CANCELLED');
});

test('020 unsupported fixture options are rejected', () => {
  const docker = new FakeDocker();
  assert.throws(() => new RedisFixture(docker, new AbortController().signal, { readinessMs: -1 } as never),
    error => safeCode(error) === 'INVALID_DEADLINE');
  assert.throws(() => new RedisFixture(docker, new AbortController().signal, { extra: true } as never),
    error => safeCode(error) === 'UNSUPPORTED_ARGUMENT');
});
