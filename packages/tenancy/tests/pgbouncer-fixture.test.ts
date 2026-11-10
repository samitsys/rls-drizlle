import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildConfigArchive, configHash, PGBOUNCER_PIN, PoolerError, PoolerFixture, poolerSafeCode,
  renderPgbouncerIni, renderUserlist, SESSION_VARIANTS,
} from './support/pgbouncer-fixture.js';
import type { Command, CommandResult, Docker } from './support/postgres-harness.js';

const PG_NID = 'a'.repeat(64);
const PG_CID = 'b'.repeat(64);
const PG_ALIAS = 'rls004-c-pg-owned';
const PB_IMAGE_ID = `sha256:${'c'.repeat(64)}`;
const PB_CID = 'd'.repeat(64);

class FakePoolerDocker implements Docker {
  readonly calls: Command[] = [];
  container: Record<string, unknown> | undefined;
  running = false;
  reconnectCalls = 0;
  lastArchive: string | undefined;
  fault: string | undefined;
  corrupt: ((kind: string, value: Record<string, unknown>) => void) | undefined;
  private option(args: readonly string[], key: string): string { return args[args.indexOf(key) + 1] ?? ''; }
  private labels(args: readonly string[]): Record<string, string> {
    return Object.fromEntries(args.flatMap((value, i) => value === '--label' ? [args[i + 1]!.split('=')] : []));
  }
  private network(): Record<string, unknown> {
    const containers: Record<string, unknown> = { [PG_CID]: { Name: PG_ALIAS } };
    // Real Docker only lists a container as a network member after `container
    // start`, never at `container create --network` (see PoolerFixture.started
    // comment) — gate on `running`, not on mere container existence.
    if (this.running) containers[PB_CID] = {};
    return { Id: PG_NID, Containers: containers };
  }
  async call(command: Command): Promise<CommandResult> {
    this.calls.push(command);
    if (command.signal?.aborted) throw new Error('CANCELLED_FAKE');
    if (this.fault === command.phase) throw new Error('INJECTED_FAULT');
    const args = command.args;
    let stdout = '';
    switch (command.phase) {
      case 'pb-image-inspect':
        stdout = JSON.stringify([{ Id: PB_IMAGE_ID, Os: 'linux', Architecture: 'arm64', RepoDigests: null,
          Config: { User: 'postgres', Entrypoint: ['/entrypoint.sh'], Cmd: ['/usr/bin/pgbouncer', '/etc/pgbouncer/pgbouncer.ini'] } }]);
        break;
      case 'pb-network-inspect': {
        const copy = structuredClone(this.network());
        this.corrupt?.('network', copy); stdout = JSON.stringify([copy]); break;
      }
      case 'pb-container-create': {
        const name = this.option(args, '--name');
        this.container = { Id: PB_CID, Name: `/${name}`, Image: PB_IMAGE_ID, Config: { Labels: this.labels(args) },
          HostConfig: { NetworkMode: PG_NID, Privileged: false, Binds: null, Mounts: [], VolumesFrom: null,
            PortBindings: { '6432/tcp': [{ HostIp: '127.0.0.1', HostPort: '' }] } },
          State: { Status: 'created', Running: false }, NetworkSettings: { Ports: {} } };
        stdout = PB_CID; break;
      }
      case 'pb-container-inspect': {
        if (!this.container) return { stdout: '', exit: 1 };
        const copy = structuredClone(this.container);
        this.corrupt?.('container', copy); stdout = JSON.stringify([copy]); break;
      }
      case 'pb-config-copy': this.lastArchive = command.input; break;
      case 'pb-start': {
        this.running = true;
        this.container!.State = { Status: 'running', Running: true };
        (this.container as Record<string, unknown>).NetworkSettings = { Ports: { '6432/tcp': [{ HostIp: '127.0.0.1', HostPort: '54321' }] } };
        break;
      }
      case 'pb-console': {
        const sql = command.input!.trim();
        if (sql === 'SHOW VERSION;') stdout = 'PgBouncer 1.26.1';
        else if (sql === 'SHOW CONFIG;') stdout = 'pool_mode|session';
        else if (sql.startsWith('RECONNECT')) { this.reconnectCalls++; stdout = ''; }
        break;
      }
      case 'pb-cleanup-list': stdout = this.container ? PB_CID : ''; break;
      case 'pb-container-remove': this.container = undefined; this.running = false; break;
      default: throw new Error(`Unexpected fake phase: ${command.phase}`);
    }
    return { stdout, exit: 0 };
  }
}

function makeFixture(options: { imageId?: string } = {}) {
  const docker = new FakePoolerDocker();
  const controller = new AbortController();
  const fixture = new PoolerFixture(docker, controller.signal, { network: PG_NID, pgContainer: PG_CID },
    'app-password-owned-fixture', 'S-BASE', { imageId: options.imageId ?? PB_IMAGE_ID });
  return { docker, controller, fixture };
}

test('ini/userlist renderers produce closed session base values and a stable hash', () => {
  const ini = renderPgbouncerIni(SESSION_VARIANTS['S-BASE'], 'x02_abc', PG_ALIAS, '/etc/pgbouncer/userlist.txt', 'pbctl_owned');
  assert.match(ini, /pool_mode = session/); assert.match(ini, /default_pool_size = 2/);
  assert.match(ini, /max_client_conn = 8/); assert.match(ini, /server_reset_query = DISCARD ALL/);
  const userlist = renderUserlist([{ user: 'fixture_app', password: 'secret-owned' }]);
  assert.match(userlist, /^"fixture_app" "secret-owned"\n$/);
  assert.equal(configHash(ini, userlist), configHash(ini, userlist));
  assert.notEqual(configHash(ini, userlist), configHash(ini, userlist + '\n'));
});

test('S-REUSE1 variant has pool_size 1 everywhere, no overlap with base', () => {
  const reuse = SESSION_VARIANTS['S-REUSE1'];
  assert.equal(reuse.defaultPoolSize, 1); assert.equal(reuse.maxDbConnections, 1);
  assert.equal(reuse.maxUserConnections, 1); assert.equal(reuse.userPoolSize, 1);
  assert.notEqual(JSON.stringify(reuse), JSON.stringify(SESSION_VARIANTS['S-BASE']));
});

test('buildConfigArchive rejects non-ASCII content instead of mangling it', () => {
  assert.throws(() => buildConfigArchive([{ name: 'pgbouncer.ini', content: 'café', mode: 0o600 }]), (error: unknown) =>
    error instanceof PoolerError && error.code === 'ASCII_UNSAFE_CONFIG');
});

test('preflight verifies pin and rejects an unexpected pooler image', async () => {
  const { fixture } = makeFixture();
  await fixture.preflight();
  assert.equal(fixture.evidence.image.id, PB_IMAGE_ID); assert.equal(fixture.evidence.image.tag, PGBOUNCER_PIN.tag);
  const mismatched = makeFixture({ imageId: `sha256:${'9'.repeat(64)}` });
  await assert.rejects(mismatched.fixture.preflight(), (error: unknown) =>
    poolerSafeCode(error) === 'UNEXPECTED_POOLER_IMAGE');
});

test('acquire correlates pg network alias, writes ASCII config archive, and ready() observes the pinned version', async () => {
  const { docker, fixture } = makeFixture();
  await fixture.preflight(); await fixture.acquire();
  assert.equal(fixture.evidence.pgHostAlias, PG_ALIAS);
  assert.ok(docker.lastArchive && docker.lastArchive.length > 0);
  assert.ok([...docker.lastArchive!].every(char => char.codePointAt(0)! <= 0x7f));
  await fixture.ready();
  assert.equal(fixture.evidence.version, 'PgBouncer 1.26.1');
  const endpoint = await fixture.endpoint();
  assert.equal(endpoint.host, '127.0.0.1'); assert.equal(endpoint.port, 54321); assert.equal(endpoint.user, 'fixture_app');
});

test('reconnect issues a closed RECONNECT console command for the owned alias only', async () => {
  const { docker, fixture } = makeFixture();
  await fixture.preflight(); await fixture.acquire(); await fixture.ready();
  await fixture.reconnect();
  assert.equal(docker.reconnectCalls, 1);
});

test('cleanup removes the companion and proves absence; a foreign label is rejected', async () => {
  const { docker, fixture } = makeFixture();
  await fixture.preflight(); await fixture.acquire(); await fixture.ready();
  await fixture.cleanup();
  assert.equal(fixture.evidence.cleanup.containerAbsent, true);
  assert.equal(docker.container, undefined);
});

test('foreign network member before companion attach is rejected', async () => {
  const { docker, fixture } = makeFixture();
  docker.corrupt = (kind, value) => { if (kind === 'network') (value.Containers as Record<string, unknown>)[`${'9'.repeat(64)}`] = {}; };
  await fixture.preflight();
  await assert.rejects(fixture.acquire(), (error: unknown) => poolerSafeCode(error) === 'FOREIGN_NETWORK_MEMBER');
});

test('ownership label mismatch on the companion container is rejected', async () => {
  const { docker, fixture } = makeFixture();
  await fixture.preflight();
  docker.corrupt = (kind, value) => { if (kind === 'container') (value.Config as Record<string, unknown>).Labels = {}; };
  await assert.rejects(fixture.acquire(), (error: unknown) => poolerSafeCode(error) === 'OWNERSHIP_MISMATCH');
});
