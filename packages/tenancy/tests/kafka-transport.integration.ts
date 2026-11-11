// Explicit Docker lane, NOT a node:test entrypoint. Lane source: Story037 §Allowlist.
// Proves withTenantAuthorization (src/transport/kafka.ts) over a REAL Kafka
// broker (single-node KRaft, kafka-harness.ts, new this story) + real
// PostgreSQL+RLS (createTenantDatabase). No fake producer/consumer.
import assert from 'node:assert/strict';
import pg from 'pg';
import { Kafka, logLevel } from 'kafkajs';
import type { EachMessagePayload } from 'kafkajs';
import {
  HarnessError, localDocker as localDockerPg, PostgresFixture, RLS_PROFILES, RLS_TENANTS, rlsBaseline, safeCode, signalScope as signalScopePg,
} from './support/postgres-harness.js';
import { KafkaFixture, localDocker as localDockerKafka } from './support/kafka-harness.js';
import { tenantProducerRecord, withTenantAuthorization } from '../src/transport/kafka.js';
import { TenantTransportError } from '../src/transport/dispatch.js';
import { createTenantDatabase } from '../src/drizzle/index.js';
import { sqlTestSchema } from './support/sql-test-schema.js';
import type { TenantAuthorizer } from '../src/contracts.js';

const profile = RLS_PROFILES.find(candidate => candidate.name === 'text');
if (!profile) throw new HarnessError('UNSUPPORTED_ARGUMENT');

function bounded<T>(pending: Promise<T>, label: string, ms = 15_000): Promise<T> {
  return Promise.race([pending, new Promise<never>((_resolve, reject) => {
    setTimeout(() => reject(new Error(`Fixture deadline: ${label}`)), ms);
  })]);
}

async function runAC1AC2(): Promise<{ missing: string; denied: string }> {
  const denyAll: TenantAuthorizer = { authorize: async () => null };
  const missingPayload = { message: { headers: {}, value: Buffer.from('p') } } as unknown as EachMessagePayload;
  let missing = 'NONE';
  try { await withTenantAuthorization(denyAll, async () => { assert.fail('must not run'); })(missingPayload); }
  catch (error) { missing = error instanceof TenantTransportError ? error.code : 'UNEXPECTED'; }

  const deniedPayload = { message: { headers: { 'x-tenant-access': JSON.stringify({ tenantId: 'A', principal: {} }) }, value: Buffer.from('p') } } as unknown as EachMessagePayload;
  let denied = 'NONE';
  try { await withTenantAuthorization(denyAll, async () => { assert.fail('must not run'); })(deniedPayload); }
  catch (error) { denied = error instanceof TenantTransportError ? error.code : 'UNEXPECTED'; }

  return { missing, denied };
}

async function runAC3Sequence(brokers: readonly string[]): Promise<{ firstOk: boolean; secondDenied: boolean }> {
  const topic = `tenant-retry-kafka-${Date.now()}`;
  const kafka = new Kafka({ clientId: 'rls-private-037', brokers: [...brokers], logLevel: logLevel.NOTHING });
  const admin = kafka.admin();
  await admin.connect();
  await admin.createTopics({ topics: [{ topic, numPartitions: 1 }] });
  await admin.disconnect();

  let authorizeCalls = 0;
  const authorizer: TenantAuthorizer = { authorize: async access => {
    authorizeCalls++;
    return authorizeCalls === 1 ? { tenantId: access.tenantId } : null;
  } };
  const producer = kafka.producer();
  const consumer = kafka.consumer({ groupId: `g-${Date.now()}` });
  const firstProcessed = Promise.withResolvers<void>();
  const secondRejected = Promise.withResolvers<void>();
  let firstOk = false;
  let secondDenied = false;
  const wrapped = withTenantAuthorization(authorizer, async value => {
    const text = value?.toString();
    if (text === 'first') { firstOk = true; firstProcessed.resolve(); }
    else assert.fail('processor must not run for the second (denied) message');
  });
  await consumer.connect();
  await consumer.subscribe({ topic, fromBeginning: true });
  await producer.connect();
  await consumer.run({ eachMessage: async payload => {
    try { await wrapped(payload); }
    catch (error) { if (error instanceof TenantTransportError) { secondDenied = true; secondRejected.resolve(); } else throw error; }
  } });
  try {
    await producer.send(tenantProducerRecord(topic, { tenantId: 'A', principal: {} }, 'first'));
    await bounded(firstProcessed.promise, 'kafka first message processed');
    await producer.send(tenantProducerRecord(topic, { tenantId: 'A', principal: {} }, 'second'));
    await bounded(secondRejected.promise, 'kafka second message denied');
  } finally {
    await consumer.disconnect();
    await producer.disconnect();
    const cleanupAdmin = kafka.admin();
    await cleanupAdmin.connect();
    await cleanupAdmin.deleteTopics({ topics: [topic] });
    await cleanupAdmin.disconnect();
  }
  return { firstOk, secondDenied };
}

async function runAC4Rls(brokers: readonly string[],
  pgEndpoint: { host: string; port: number; database: string; user: string; password: string },
  baseline: readonly (readonly [string, string, string, string, string])[]): Promise<{ ok: true; rows: number }> {
  const topic = `tenant-rls-kafka-${Date.now()}`;
  const kafka = new Kafka({ clientId: 'rls-private-037', brokers: [...brokers], logLevel: logLevel.NOTHING });
  const admin = kafka.admin();
  await admin.connect();
  await admin.createTopics({ topics: [{ topic, numPartitions: 1 }] });
  await admin.disconnect();

  const pool = new pg.Pool({ host: pgEndpoint.host, port: pgEndpoint.port, database: pgEndpoint.database,
    user: pgEndpoint.user, password: pgEndpoint.password, ssl: false, max: 1, connectionTimeoutMillis: 10_000 });
  const { relations, parents } = sqlTestSchema(profile!);
  const allow: TenantAuthorizer = { authorize: async access => ({ tenantId: access.tenantId }) };
  const db = createTenantDatabase({ pool, relations, authorizer: allow, tenantIdType: 'text', settingKey: profile!.key });
  const [a] = RLS_TENANTS.text;
  const expected = baseline.filter(row => row[0] === 'text' && row[1].startsWith('parent:') && row[2] === a).length;

  const producer = kafka.producer();
  const consumer = kafka.consumer({ groupId: `g-rls-${Date.now()}` });
  const processed = Promise.withResolvers<number>();
  await consumer.connect();
  await consumer.subscribe({ topic, fromBeginning: true });
  await producer.connect();
  await consumer.run({ eachMessage: withTenantAuthorization(allow, async (_value, resolution) => {
    const rows = await db.transaction({ tenantId: resolution.tenantId, principal: {} }, async tx => tx.db.select({ id: parents.id }).from(parents));
    processed.resolve(rows.length);
  }) });
  try {
    await producer.send(tenantProducerRecord(topic, { tenantId: a, principal: {} }, 'rls-probe'));
    const rows = await bounded(processed.promise, 'kafka RLS message processed');
    assert.equal(rows, expected);
    return { ok: true, rows };
  } finally {
    await consumer.disconnect();
    await producer.disconnect();
    const cleanupAdmin = kafka.admin();
    await cleanupAdmin.connect();
    await cleanupAdmin.deleteTopics({ topics: [topic] });
    await cleanupAdmin.disconnect();
    await pool.end();
  }
}

async function main(): Promise<void> {
  const pgScope = signalScopePg();
  let localPg: Awaited<ReturnType<typeof localDockerPg>> | undefined;
  let localKafka: Awaited<ReturnType<typeof localDockerKafka>> | undefined;
  let pg_: PostgresFixture | undefined;
  let kafkaFixture: KafkaFixture | undefined;
  try {
    localPg = await localDockerPg();
    localKafka = await localDockerKafka();
    pg_ = new PostgresFixture(localPg.docker, pgScope.signal);
    await pg_.preflight(); await pg_.acquire(); await pg_.ready(); await pg_.setupRls();
    kafkaFixture = new KafkaFixture(localKafka.docker, pgScope.signal);
    await kafkaFixture.preflight(); await kafkaFixture.acquire(); await kafkaFixture.ready();
    const pgEndpoint = await pg_.endpoint();
    const kafkaEndpoint = await kafkaFixture.endpoint();
    const baseline = rlsBaseline(pg_.evidence.run);

    const ac1ac2 = await runAC1AC2();
    const ac3 = await runAC3Sequence(kafkaEndpoint.brokers);
    const ac4 = await runAC4Rls(kafkaEndpoint.brokers, pgEndpoint, baseline);

    await kafkaFixture.cleanup();
    await pg_.cleanup();
    if (pgScope.signal.aborted) throw new HarnessError('CANCELLED');
    process.stdout.write(`${JSON.stringify({ schemaVersion: 1,
      claim: 'private-kafka-transport-adapter-only-no-product-topics', node: process.version,
      results: { ac1ac2, ac3, ac4 } })}\n`);
  } catch (error) {
    const code = error instanceof HarnessError ? safeCode(error) : 'PRIVATE_FAILURE';
    try { await kafkaFixture?.cleanup(); } catch { /* preserved in primary error above */ }
    try { await pg_?.cleanup(); } catch { /* preserved in primary error above */ }
    process.stderr.write(`${JSON.stringify({ ok: false, code, message: error instanceof Error ? error.message : String(error) })}\n`);
    process.exitCode = 1;
  } finally {
    if (localKafka) await localKafka.dispose();
    if (localPg) await localPg.dispose();
    pgScope.dispose();
  }
}

await main();
