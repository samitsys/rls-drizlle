// Explicit Docker lane, NOT a node:test entrypoint (reuses postgres-harness
// for the RLS proof; the gRPC server/client themselves run over real TCP
// loopback, no broker container needed). Lane source: Story039 §Allowlist.
// Proves withTenantAuthorization (src/transport/grpc.ts) over a REAL
// @grpc/grpc-js Server + Client (no fakes) + real PostgreSQL+RLS
// (createTenantDatabase).
import assert from 'node:assert/strict';
import path from 'node:path';
import pg from 'pg';
import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import {
  HarnessError, localDocker, PostgresFixture, RLS_PROFILES, RLS_TENANTS, rlsBaseline, safeCode, signalScope,
} from './support/postgres-harness.js';
import { tenantMetadata, withTenantAuthorization } from '../src/transport/grpc.js';
import { createTenantDatabase } from '../src/drizzle/index.js';
import { sqlTestSchema } from './support/sql-test-schema.js';
import type { TenantAuthorizer, TenantResolution } from '../src/contracts.js';

const profile = RLS_PROFILES.find(candidate => candidate.name === 'text');
if (!profile) throw new HarnessError('UNSUPPORTED_ARGUMENT');

interface ProbeRequest { value: string }
interface ProbeResponse { rows: number }
type ProbeClient = grpc.Client & {
  call(request: ProbeRequest, metadata: grpc.Metadata, callback: (error: grpc.ServiceError | null, response?: ProbeResponse) => void): grpc.ClientUnaryCall;
  call(request: ProbeRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: (error: grpc.ServiceError | null, response?: ProbeResponse) => void): grpc.ClientUnaryCall;
};
type ProbeClientCtor = new (address: string, creds: grpc.ChannelCredentials) => ProbeClient;

function bounded<T>(pending: Promise<T>, label: string, ms = 10_000): Promise<T> {
  return Promise.race([pending, new Promise<never>((_resolve, reject) => {
    setTimeout(() => reject(new Error(`Fixture deadline: ${label}`)), ms);
  })]);
}

function loadProbeService(): { service: grpc.ServiceDefinition; ClientCtor: ProbeClientCtor } {
  const protoPath = path.join(process.cwd(), 'tests/support/grpc-fixture.proto');
  const packageDefinition = protoLoader.loadSync(protoPath, { keepCase: false, longs: Number, enums: String, defaults: true, oneofs: true });
  const proto = grpc.loadPackageDefinition(packageDefinition) as unknown as {
    tenancyProbe: { TenantProbe: { service: grpc.ServiceDefinition } & ProbeClientCtor };
  };
  return { service: proto.tenancyProbe.TenantProbe.service, ClientCtor: proto.tenancyProbe.TenantProbe };
}

async function startServer(service: grpc.ServiceDefinition,
  handler: (request: ProbeRequest, resolution: TenantResolution, call: grpc.ServerUnaryCall<ProbeRequest, ProbeResponse>) => Promise<ProbeResponse>,
  authorizer: TenantAuthorizer): Promise<{ server: grpc.Server; port: number }> {
  const server = new grpc.Server();
  server.addService(service, { call: withTenantAuthorization(authorizer, handler) } as unknown as grpc.UntypedServiceImplementation);
  const port = await new Promise<number>((resolve, reject) => {
    server.bindAsync('127.0.0.1:0', grpc.ServerCredentials.createInsecure(), (error, boundPort) => {
      if (error) reject(error); else resolve(boundPort);
    });
  });
  return { server, port };
}

function callUnary(client: ProbeClient, request: ProbeRequest, metadata: grpc.Metadata, options?: grpc.CallOptions): Promise<ProbeResponse> {
  return new Promise((resolve, reject) => {
    const cb = (error: grpc.ServiceError | null, response?: ProbeResponse) => { if (error) reject(error); else resolve(response!); };
    if (options) client.call(request, metadata, options, cb); else client.call(request, metadata, cb);
  });
}

async function runAC1AC2AC3(client: ProbeClient): Promise<{ missing: number; denied: number; concurrentOk: boolean; revokedDenied: number }> {
  let missing = -1;
  try { await bounded(callUnary(client, { value: 'x' }, new grpc.Metadata()), 'ac1'); }
  catch (error) { missing = (error as grpc.ServiceError).code; }

  let denied = -1;
  try { await bounded(callUnary(client, { value: 'x' }, tenantMetadata({ tenantId: 'denied', principal: {} })), 'ac2'); }
  catch (error) { denied = (error as grpc.ServiceError).code; }

  // AC3a: concurrent calls, different tenants, each resolution must match its own call (no cross-talk).
  const [a, b] = await Promise.all([
    bounded(callUnary(client, { value: 'A' }, tenantMetadata({ tenantId: 'A', principal: {} })), 'ac3-a'),
    bounded(callUnary(client, { value: 'B' }, tenantMetadata({ tenantId: 'B', principal: {} })), 'ac3-b'),
  ]);
  const concurrentOk = a.rows === 1 && b.rows === 1;

  // AC3b: a principal revoked between two sequential calls denies the second (fresh authorize per call, not cached).
  await bounded(callUnary(client, { value: 'x' }, tenantMetadata({ tenantId: 'revoke-me', principal: {} })), 'ac3-revoke-first');
  let revokedDenied = -1;
  try { await bounded(callUnary(client, { value: 'x' }, tenantMetadata({ tenantId: 'revoke-me', principal: {} })), 'ac3-revoke-second'); }
  catch (error) { revokedDenied = (error as grpc.ServiceError).code; }

  return { missing, denied, concurrentOk, revokedDenied };
}

async function runCancel(client: ProbeClient): Promise<{ code: number }> {
  let code = -1;
  try {
    await bounded(callUnary(client, { value: 'slow' }, tenantMetadata({ tenantId: 'A', principal: {} }), { deadline: Date.now() + 100 }), 'cancel', 5_000);
  } catch (error) { code = (error as grpc.ServiceError).code; }
  return { code };
}

async function main(): Promise<void> {
  const scope = signalScope();
  let local: Awaited<ReturnType<typeof localDocker>> | undefined;
  let pg_: PostgresFixture | undefined;
  let server: grpc.Server | undefined;
  let client: ProbeClient | undefined;
  let pool: pg.Pool | undefined;
  try {
    local = await localDocker();
    pg_ = new PostgresFixture(local.docker, scope.signal);
    await pg_.preflight(); await pg_.acquire(); await pg_.ready(); await pg_.setupRls();
    const pgEndpoint = await pg_.endpoint();
    const baseline = rlsBaseline(pg_.evidence.run);

    pool = new pg.Pool({ host: pgEndpoint.host, port: pgEndpoint.port, database: pgEndpoint.database,
      user: pgEndpoint.user, password: pgEndpoint.password, ssl: false, max: 2, connectionTimeoutMillis: 10_000 });
    const { relations, parents } = sqlTestSchema(profile!);
    const [a] = RLS_TENANTS.text;
    const expected = baseline.filter(row => row[0] === 'text' && row[1].startsWith('parent:') && row[2] === a).length;

    let revoked = false;
    const authorizer: TenantAuthorizer = { authorize: async access => {
      if (access.tenantId === 'denied') return null;
      if (access.tenantId === 'revoke-me') { const result = revoked ? null : { tenantId: access.tenantId }; revoked = true; return result; }
      return { tenantId: access.tenantId };
    } };
    const db = createTenantDatabase({ pool, relations, authorizer: { authorize: async access => ({ tenantId: access.tenantId }) }, tenantIdType: 'text', settingKey: profile!.key });
    const handler = async (request: ProbeRequest, resolution: TenantResolution): Promise<ProbeResponse> => {
      if (request.value === 'slow') { await new Promise(resolve => setTimeout(resolve, 2_000)); return { rows: 0 }; }
      const rows = await db.transaction({ tenantId: resolution.tenantId, principal: {} }, async tx => tx.db.select({ id: parents.id }).from(parents));
      return { rows: rows.length };
    };

    const { service, ClientCtor } = loadProbeService();
    const bound = await startServer(service, handler, authorizer);
    server = bound.server;
    client = new ClientCtor(`127.0.0.1:${bound.port}`, grpc.credentials.createInsecure());

    const ac1ac2ac3 = await runAC1AC2AC3(client);
    const cancel = await runCancel(client);
    const rlsResponse = await bounded(callUnary(client, { value: 'rls' }, tenantMetadata({ tenantId: a, principal: {} })), 'ac4');
    assert.equal(rlsResponse.rows, expected);

    client.close();
    await pool.end();
    await new Promise<void>((resolve, reject) => server!.tryShutdown(error => error ? reject(error) : resolve()));
    await pg_.cleanup();
    if (scope.signal.aborted) throw new HarnessError('CANCELLED');
    process.stdout.write(`${JSON.stringify({ schemaVersion: 1,
      claim: 'private-grpc-unary-transport-adapter-only-no-product-services', node: process.version,
      results: { ac1: ac1ac2ac3.missing, ac2: ac1ac2ac3.denied, ac3Concurrent: ac1ac2ac3.concurrentOk, ac3Revoked: ac1ac2ac3.revokedDenied, cancel: cancel.code, ac4Rows: rlsResponse.rows } })}\n`);
  } catch (error) {
    const code = error instanceof HarnessError ? safeCode(error) : 'PRIVATE_FAILURE';
    try { client?.close(); } catch { /* preserved in primary error above */ }
    try { server?.forceShutdown(); } catch { /* preserved in primary error above */ }
    try { await pool?.end(); } catch { /* preserved in primary error above */ }
    try { await pg_?.cleanup(); } catch { /* preserved in primary error above */ }
    process.stderr.write(`${JSON.stringify({ ok: false, code, message: error instanceof Error ? error.message : String(error) })}\n`);
    process.exitCode = 1;
  } finally {
    if (local) await local.dispose();
    scope.dispose();
  }
}

await main();
