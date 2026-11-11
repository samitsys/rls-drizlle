// Explicit Docker lane, NOT a node:test entrypoint. Lane source: Story038 §Allowlist.
// Proves withTenantAuthorization (src/transport/nats.ts) over a REAL NATS
// JetStream broker (single-node, nats-harness.ts, new this story) + real
// PostgreSQL+RLS (createTenantDatabase). No fake producer/consumer.
//
// `@nats-io/transport-node`/`@nats-io/jetstream`/`@nats-io/nats-core` are
// loaded via dynamic import with a WIDENED (non-literal) specifier on
// purpose: any static `import` from these packages pulls a real TS2420 in
// their own `.d.ts` into this project's checked program (confirmed, see
// src/transport/nats.ts). This test proves the real client's runtime
// behavior, not its types — the adapter boundary (`TenantJetStreamMessage`)
// is what stays strongly typed.
import assert from 'node:assert/strict';
import pg from 'pg';
import {
  HarnessError, localDocker as localDockerPg, PostgresFixture, RLS_PROFILES, RLS_TENANTS, rlsBaseline, safeCode, signalScope as signalScopePg,
} from './support/postgres-harness.js';
import { localDocker as localDockerNats, NatsFixture } from './support/nats-harness.js';
import { tenantPublishHeaders, withTenantAuthorization } from '../src/transport/nats.js';
import type { TenantJetStreamMessage } from '../src/transport/nats.js';
import { TenantTransportError } from '../src/transport/dispatch.js';
import { createTenantDatabase } from '../src/drizzle/index.js';
import { sqlTestSchema } from './support/sql-test-schema.js';
import type { TenantAuthorizer } from '../src/contracts.js';

const profile = RLS_PROFILES.find(candidate => candidate.name === 'text');
if (!profile) throw new HarnessError('UNSUPPORTED_ARGUMENT');

const TRANSPORT_NODE: string = '@nats-io/transport-node';
const JETSTREAM: string = '@nats-io/jetstream';
const NATS_CORE: string = '@nats-io/nats-core';

async function loadNats(): Promise<{ connect: any; jetstream: any; jetstreamManager: any; headers: any }> {
  const [transport, js, core] = await Promise.all([import(TRANSPORT_NODE), import(JETSTREAM), import(NATS_CORE)]);
  return { connect: transport.connect, jetstream: js.jetstream, jetstreamManager: js.jetstreamManager, headers: core.headers };
}

function bounded<T>(pending: Promise<T>, label: string, ms = 15_000): Promise<T> {
  return Promise.race([pending, new Promise<never>((_resolve, reject) => {
    setTimeout(() => reject(new Error(`Fixture deadline: ${label}`)), ms);
  })]);
}

async function runAC1AC2(nats: Awaited<ReturnType<typeof loadNats>>): Promise<{ missing: string; denied: string }> {
  const denyAll: TenantAuthorizer = { authorize: async () => null };
  const missingMsg = { headers: undefined, data: new Uint8Array(), ack() {}, nak() {} } as TenantJetStreamMessage;
  let missing = 'NONE';
  try { await withTenantAuthorization(denyAll, async () => { assert.fail('must not run'); })(missingMsg); }
  catch (error) { missing = error instanceof TenantTransportError ? error.code : 'UNEXPECTED'; }

  const deniedHeaders = nats.headers();
  tenantPublishHeaders({ tenantId: 'A', principal: {} }, deniedHeaders);
  const deniedMsg = { headers: deniedHeaders, data: new Uint8Array(), ack() {}, nak() {} } as TenantJetStreamMessage;
  let denied = 'NONE';
  try { await withTenantAuthorization(denyAll, async () => { assert.fail('must not run'); })(deniedMsg); }
  catch (error) { denied = error instanceof TenantTransportError ? error.code : 'UNEXPECTED'; }

  return { missing, denied };
}

async function runAC3Redelivery(nats: Awaited<ReturnType<typeof loadNats>>, servers: readonly string[]):
  Promise<{ firstAttemptRan: boolean; secondAttemptDenied: boolean; processorCallCount: number }> {
  const nc = await nats.connect({ servers: [...servers] });
  const streamName = `tenant-redelivery-${Date.now()}`;
  const subject = `${streamName}.probe`;
  const jsm = await nats.jetstreamManager(nc);
  await jsm.streams.add({ name: streamName, subjects: [subject], storage: 'memory', retention: 'limits' });
  const consumerName = 'c1';
  await jsm.consumers.add(streamName, { durable_name: consumerName, ack_policy: 'explicit', ack_wait: 1_000_000_000, filter_subject: subject });

  let authorizeCalls = 0;
  let processorCallCount = 0;
  let firstAttemptRan = false;
  let secondAttemptDenied = false;
  const authorizer: TenantAuthorizer = { authorize: async access => {
    authorizeCalls++;
    return authorizeCalls === 1 ? { tenantId: access.tenantId } : null;
  } };
  const wrapped = withTenantAuthorization<TenantJetStreamMessage, void>(authorizer, async () => {
    processorCallCount++;
    if (processorCallCount === 1) { firstAttemptRan = true; throw new Error('transient-failure-forces-real-jetstream-redelivery'); }
    assert.fail('processor must not run a second time: denial must short-circuit before this point');
  });

  const js = nats.jetstream(nc);
  await js.publish(subject, new TextEncoder().encode('payload'), { headers: tenantPublishHeaders({ tenantId: 'A', principal: {} }, nats.headers()) });

  const consumer = await js.consumers.get(streamName, consumerName);
  const iter = await consumer.consume();
  try {
    for await (const msg of iter) {
      try { await wrapped(msg as TenantJetStreamMessage); }
      catch (error) {
        if (error instanceof TenantTransportError) { secondAttemptDenied = true; break; }
        // Expected on the first delivery: a deliberate transient failure,
        // left unacked on purpose so JetStream redelivers it for real.
        if (error instanceof Error && error.message === 'transient-failure-forces-real-jetstream-redelivery') continue;
        throw error;
      }
    }
  } finally { await iter.close(); }

  await consumer.delete();
  await jsm.streams.delete(streamName);
  await nc.drain();
  return { firstAttemptRan, secondAttemptDenied, processorCallCount };
}

async function runAC4Rls(nats: Awaited<ReturnType<typeof loadNats>>, servers: readonly string[],
  pgEndpoint: { host: string; port: number; database: string; user: string; password: string },
  baseline: readonly (readonly [string, string, string, string, string])[]): Promise<{ ok: true; rows: number }> {
  const nc = await nats.connect({ servers: [...servers] });
  const streamName = `tenant-rls-${Date.now()}`;
  const subject = `${streamName}.probe`;
  const jsm = await nats.jetstreamManager(nc);
  await jsm.streams.add({ name: streamName, subjects: [subject], storage: 'memory', retention: 'limits' });
  const consumerName = 'c1';
  await jsm.consumers.add(streamName, { durable_name: consumerName, ack_policy: 'explicit', ack_wait: 5_000_000_000, filter_subject: subject });

  const pool = new pg.Pool({ host: pgEndpoint.host, port: pgEndpoint.port, database: pgEndpoint.database,
    user: pgEndpoint.user, password: pgEndpoint.password, ssl: false, max: 1, connectionTimeoutMillis: 10_000 });
  const { relations, parents } = sqlTestSchema(profile!);
  const allow: TenantAuthorizer = { authorize: async access => ({ tenantId: access.tenantId }) };
  const db = createTenantDatabase({ pool, relations, authorizer: allow, tenantIdType: 'text', settingKey: profile!.key });
  const [a] = RLS_TENANTS.text;
  const expected = baseline.filter(row => row[0] === 'text' && row[1].startsWith('parent:') && row[2] === a).length;

  const js = nats.jetstream(nc);
  await js.publish(subject, new TextEncoder().encode('rls-probe'), { headers: tenantPublishHeaders({ tenantId: a, principal: {} }, nats.headers()) });

  const consumer = await js.consumers.get(streamName, consumerName);
  const iter = await consumer.consume();
  let rows: number | undefined;
  try {
    for await (const msg of iter) {
      await withTenantAuthorization<TenantJetStreamMessage, void>(allow, async (_data, resolution) => {
        rows = (await db.transaction({ tenantId: resolution.tenantId, principal: {} }, async tx => tx.db.select({ id: parents.id }).from(parents))).length;
      })(msg as TenantJetStreamMessage);
      break;
    }
  } finally { await iter.close(); }

  await consumer.delete();
  await jsm.streams.delete(streamName);
  await nc.drain();
  await pool.end();
  assert.equal(rows, expected);
  return { ok: true, rows: rows! };
}

async function main(): Promise<void> {
  const pgScope = signalScopePg();
  let localPg: Awaited<ReturnType<typeof localDockerPg>> | undefined;
  let localNats: Awaited<ReturnType<typeof localDockerNats>> | undefined;
  let pg_: PostgresFixture | undefined;
  let natsFixture: NatsFixture | undefined;
  try {
    localPg = await localDockerPg();
    localNats = await localDockerNats();
    pg_ = new PostgresFixture(localPg.docker, pgScope.signal);
    await pg_.preflight(); await pg_.acquire(); await pg_.ready(); await pg_.setupRls();
    natsFixture = new NatsFixture(localNats.docker, pgScope.signal);
    await natsFixture.preflight(); await natsFixture.acquire(); await natsFixture.ready();
    const pgEndpoint = await pg_.endpoint();
    const natsEndpoint = await natsFixture.endpoint();
    const baseline = rlsBaseline(pg_.evidence.run);
    const nats = await loadNats();

    const ac1ac2 = await runAC1AC2(nats);
    const ac3 = await bounded(runAC3Redelivery(nats, natsEndpoint.servers), 'jetstream redelivery');
    const ac4 = await bounded(runAC4Rls(nats, natsEndpoint.servers, pgEndpoint, baseline), 'jetstream RLS message processed');

    await natsFixture.cleanup();
    await pg_.cleanup();
    if (pgScope.signal.aborted) throw new HarnessError('CANCELLED');
    process.stdout.write(`${JSON.stringify({ schemaVersion: 1,
      claim: 'private-nats-jetstream-transport-adapter-only-no-product-streams', node: process.version,
      results: { ac1ac2, ac3, ac4 } })}\n`);
  } catch (error) {
    const code = error instanceof HarnessError ? safeCode(error) : 'PRIVATE_FAILURE';
    try { await natsFixture?.cleanup(); } catch { /* preserved in primary error above */ }
    try { await pg_?.cleanup(); } catch { /* preserved in primary error above */ }
    process.stderr.write(`${JSON.stringify({ ok: false, code, message: error instanceof Error ? error.message : String(error) })}\n`);
    process.exitCode = 1;
  } finally {
    if (localNats) await localNats.dispose();
    if (localPg) await localPg.dispose();
    pgScope.dispose();
  }
}

await main();
