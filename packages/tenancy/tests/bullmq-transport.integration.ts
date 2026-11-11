// Explicit Docker lane, NOT a node:test entrypoint. Lane source: Story035 §Allowlist.
// Proves withTenantAuthorization (src/transport/bullmq.ts) over a REAL
// BullMQ Worker/Queue + real Redis (harness027) + real PostgreSQL+RLS
// (createTenantDatabase). No fake queue/job — real bullmq classes.
import assert from 'node:assert/strict';
import pg from 'pg';
import { Queue, Worker } from 'bullmq';
import type { Job } from 'bullmq';
import {
  HarnessError, localDocker as localDockerPg, PostgresFixture, RLS_PROFILES, RLS_TENANTS, rlsBaseline, safeCode, signalScope as signalScopePg,
} from './support/postgres-harness.js';
import { localDocker as localDockerRedis, RedisFixture } from './support/redis-harness.js';
import { tenantJobData, withTenantAuthorization } from '../src/transport/bullmq.js';
import type { TenantJobData } from '../src/transport/bullmq.js';
import { TenantTransportError } from '../src/transport/dispatch.js';
import { createTenantDatabase } from '../src/drizzle/index.js';
import { sqlTestSchema } from './support/sql-test-schema.js';
import type { TenantAuthorizer } from '../src/contracts.js';

const profile = RLS_PROFILES.find(candidate => candidate.name === 'text');
if (!profile) throw new HarnessError('UNSUPPORTED_ARGUMENT');

function bounded<T>(pending: Promise<T>, label: string, ms = 10_000): Promise<T> {
  return Promise.race([pending, new Promise<never>((_resolve, reject) => {
    setTimeout(() => reject(new Error(`Fixture deadline: ${label}`)), ms);
  })]);
}

async function runAC1AC2(): Promise<{ missing: string; denied: string }> {
  // AC1: no context extracted at all (undefined access).
  const denyAll: TenantAuthorizer = { authorize: async () => null };
  const missingJob = { data: { access: undefined, payload: 'p' } } as unknown as Job<TenantJobData<string>>;
  let missing = 'NONE';
  try { await withTenantAuthorization(denyAll, async () => { assert.fail('must not run'); })(missingJob); }
  catch (error) { missing = error instanceof TenantTransportError ? error.code : 'UNEXPECTED'; }

  // AC2: context present, authorizer denies.
  const deniedJob = { data: tenantJobData({ tenantId: 'A', principal: {} }, 'p') } as unknown as Job<TenantJobData<string>>;
  let denied = 'NONE';
  try { await withTenantAuthorization(denyAll, async () => { assert.fail('must not run'); })(deniedJob); }
  catch (error) { denied = error instanceof TenantTransportError ? error.code : 'UNEXPECTED'; }

  return { missing, denied };
}

async function runAC3Retry(redisEndpoint: { host: string; port: number; password: string }): Promise<{ firstAttemptRan: boolean; secondAttemptDenied: boolean; processorCallCount: number }> {
  const connection = { host: redisEndpoint.host, port: redisEndpoint.port, password: redisEndpoint.password, maxRetriesPerRequest: null as null };
  const queueName = `tenant-retry-${Date.now()}`;
  let authorizeCalls = 0;
  let processorCallCount = 0;
  let firstAttemptRan = false;
  const authorizer: TenantAuthorizer = { authorize: async access => {
    authorizeCalls++;
    return authorizeCalls === 1 ? { tenantId: access.tenantId } : null; // revoked starting on the 2nd attempt
  } };
  const queue = new Queue<TenantJobData<string>>(queueName, { connection });
  const processed = Promise.withResolvers<void>();
  const observedErrors: string[] = [];
  const worker = new Worker<TenantJobData<string>>(queueName, withTenantAuthorization(authorizer, async _payload => {
    processorCallCount++;
    if (processorCallCount === 1) { firstAttemptRan = true; throw new Error('transient-failure-forces-real-bullmq-retry'); }
    assert.fail('processor must not run a second time: denial must short-circuit before this point');
  }), { connection });
  worker.on('failed', (_job, error) => { observedErrors.push(error.message); if (observedErrors.length === 2) processed.resolve(); });
  try {
    await queue.add('job', tenantJobData({ tenantId: 'A', principal: {} }, 'payload'),
      { attempts: 2, backoff: { type: 'fixed', delay: 10 } });
    await bounded(processed.promise, 'bullmq retry processed', 15_000);
  } finally {
    await worker.close();
    await queue.obliterate({ force: true });
    await queue.close();
  }
  const secondAttemptDenied = observedErrors.length === 2
    && observedErrors[1]!.includes('Tenant authorization was denied or revoked for this delivery');
  return { firstAttemptRan, secondAttemptDenied, processorCallCount };
}

async function runAC4Rls(redisEndpoint: { host: string; port: number; password: string },
  pgEndpoint: { host: string; port: number; database: string; user: string; password: string },
  baseline: readonly (readonly [string, string, string, string, string])[]): Promise<{ ok: true; rows: number }> {
  const connection = { host: redisEndpoint.host, port: redisEndpoint.port, password: redisEndpoint.password, maxRetriesPerRequest: null as null };
  const queueName = `tenant-rls-${Date.now()}`;
  const pool = new pg.Pool({ host: pgEndpoint.host, port: pgEndpoint.port, database: pgEndpoint.database,
    user: pgEndpoint.user, password: pgEndpoint.password, ssl: false, max: 1, connectionTimeoutMillis: 10_000 });
  const { relations, parents } = sqlTestSchema(profile!);
  const allow: TenantAuthorizer = { authorize: async access => ({ tenantId: access.tenantId }) };
  const db = createTenantDatabase({ pool, relations, authorizer: allow, tenantIdType: 'text', settingKey: profile!.key });
  const [a] = RLS_TENANTS.text;
  const expected = baseline.filter(row => row[0] === 'text' && row[1].startsWith('parent:') && row[2] === a).length;
  const queue = new Queue<TenantJobData<null>>(queueName, { connection });
  const processed = Promise.withResolvers<number>();
  const worker = new Worker<TenantJobData<null>>(queueName, withTenantAuthorization(allow, async (_payload, resolution) => {
    const rows = await db.transaction({ tenantId: resolution.tenantId, principal: {} }, async tx => tx.db.select({ id: parents.id }).from(parents));
    processed.resolve(rows.length);
  }), { connection });
  try {
    await queue.add('job', tenantJobData({ tenantId: a, principal: {} }, null));
    const rows = await bounded(processed.promise, 'bullmq RLS job processed', 15_000);
    assert.equal(rows, expected);
    return { ok: true, rows };
  } finally {
    await worker.close();
    await queue.obliterate({ force: true });
    await queue.close();
    await pool.end();
  }
}

async function main(): Promise<void> {
  const pgScope = signalScopePg();
  let localPg: Awaited<ReturnType<typeof localDockerPg>> | undefined;
  let localRedis: Awaited<ReturnType<typeof localDockerRedis>> | undefined;
  let pg_: PostgresFixture | undefined;
  let redis: RedisFixture | undefined;
  try {
    localPg = await localDockerPg();
    localRedis = await localDockerRedis();
    pg_ = new PostgresFixture(localPg.docker, pgScope.signal);
    await pg_.preflight(); await pg_.acquire(); await pg_.ready(); await pg_.setupRls();
    redis = new RedisFixture(localRedis.docker, pgScope.signal);
    await redis.preflight(); await redis.acquire(); await redis.ready(); await redis.setup();
    const pgEndpoint = await pg_.endpoint();
    const redisEndpoint = await redis.endpoint();
    const baseline = rlsBaseline(pg_.evidence.run);

    const ac1ac2 = await runAC1AC2();
    const ac3 = await runAC3Retry(redisEndpoint);
    const ac4 = await runAC4Rls(redisEndpoint, pgEndpoint, baseline);

    await redis.cleanup();
    await pg_.cleanup();
    if (pgScope.signal.aborted) throw new HarnessError('CANCELLED');
    process.stdout.write(`${JSON.stringify({ schemaVersion: 1,
      claim: 'private-bullmq-transport-adapter-only-no-product-queues', node: process.version,
      results: { ac1ac2, ac3, ac4 } })}\n`);
  } catch (error) {
    const code = error instanceof HarnessError ? safeCode(error) : 'PRIVATE_FAILURE';
    try { await redis?.cleanup(); } catch { /* preserved in primary error above */ }
    try { await pg_?.cleanup(); } catch { /* preserved in primary error above */ }
    process.stderr.write(`${JSON.stringify({ ok: false, code, message: error instanceof Error ? error.message : String(error) })}\n`);
    process.exitCode = 1;
  } finally {
    if (localRedis) await localRedis.dispose();
    if (localPg) await localPg.dispose();
    pgScope.dispose();
  }
}

await main();
