// Explicit Docker lane, NOT a node:test entrypoint. Lane source: Story034 §Allowlist.
// Proves real PostgreSQL view/materialized-view security semantics against
// RLS, per the official CREATE VIEW documentation (postgresql.org/docs/
// current/sql-createview.html, §Notes): by default a view over an RLS table
// applies the VIEW OWNER's policies, not the invoking user's; security_invoker
// inverts that. Reuses the three new doctor fixture cases added this story
// (view, view-security-invoker, materialized-view) — each view is owned by
// the admin role, never by fixture_app, which lacks CREATE on the schema.
import assert from 'node:assert/strict';
import pg from 'pg';
import { DrizzleQueryError, defineRelations } from 'drizzle-orm';
import { integer, pgSchema, text } from 'drizzle-orm/pg-core';
import {
  HarnessError, localDocker, PostgresFixture, RLS_TENANTS, safeCode, signalScope,
} from './support/postgres-harness.js';
import type { LocalDocker } from './support/postgres-harness.js';
import { createTenantDatabase } from '../src/drizzle/index.js';
import type { TenantAuthorizer } from '../src/contracts.js';

const allow: TenantAuthorizer = { authorize: async request => ({ tenantId: request.tenantId }) };
const [a] = RLS_TENANTS.text;
const schema = pgSchema('Fixture Text');
const viewColumns = { id: integer('id'), tenantId: text('tenant_id'), value: text('value') };

async function withCase(local: LocalDocker, signal: AbortSignal,
  kind: 'view' | 'view-security-invoker' | 'materialized-view'): Promise<PostgresFixture> {
  const pg_ = new PostgresFixture(local.docker, signal);
  await pg_.preflight(); await pg_.acquire(); await pg_.ready(); await pg_.setupRls();
  await pg_.configureDoctorCase(kind);
  return pg_;
}

async function runViewInvoker(local: LocalDocker, signal: AbortSignal): Promise<{ ok: true; ownTenantRows: number }> {
  const fixture = await withCase(local, signal, 'view-security-invoker');
  const endpoint = await fixture.endpoint();
  const pool = new pg.Pool({ host: endpoint.host, port: endpoint.port, database: endpoint.database,
    user: endpoint.user, password: endpoint.password, ssl: false, max: 1, connectionTimeoutMillis: 10_000 });
  try {
    const view = schema.view('doctor_view_invoker', viewColumns).existing();
    const relations = defineRelations({ view }, () => ({}));
    const db = createTenantDatabase({ pool, relations, authorizer: allow, tenantIdType: 'text', settingKey: 'app.tenant_id' });
    // AC1: security_invoker=true — the view must use fixture_app's own RLS
    // policies, not the admin owner's absence of RLS (admin owns the base
    // table too, so without security_invoker it would see every tenant).
    let ownTenantRows = 0;
    await db.transaction({ tenantId: a, principal: {} }, async tx => {
      const rows = await tx.db.select().from(view);
      assert.ok(rows.every(row => row.tenantId === a));
      ownTenantRows = rows.length;
    });
    return { ok: true, ownTenantRows };
  } finally { await pool.end(); await fixture.cleanup(); }
}

async function runViewDefinerCounterproof(local: LocalDocker, signal: AbortSignal): Promise<{ sawOtherTenant: boolean; totalRows: number }> {
  const fixture = await withCase(local, signal, 'view');
  const endpoint = await fixture.endpoint();
  const pool = new pg.Pool({ host: endpoint.host, port: endpoint.port, database: endpoint.database,
    user: endpoint.user, password: endpoint.password, ssl: false, max: 1, connectionTimeoutMillis: 10_000 });
  try {
    const view = schema.view('doctor_view', { id: integer('id') }).existing();
    const relations = defineRelations({ view }, () => ({}));
    const db = createTenantDatabase({ pool, relations, authorizer: allow, tenantIdType: 'text', settingKey: 'app.tenant_id' });
    // AC2 counterproof: WITHOUT security_invoker, the view's base-table RLS
    // policy is evaluated as the view OWNER (admin), who also owns the base
    // table and is therefore exempt from RLS by Postgres default (no FORCE
    // ROW LEVEL SECURITY on the base table) — so every tenant's rows are
    // expected to be visible here, through NO fault of the lib: this is
    // documented Postgres view-ownership behavior, not a bypass the library
    // introduced or failed to prevent. Never claim this is "protected".
    let sawOtherTenant = false;
    let totalRows = 0;
    await db.transaction({ tenantId: a, principal: {} }, async tx => {
      const rows = await tx.db.select().from(view);
      totalRows = rows.length;
      sawOtherTenant = totalRows > 1; // baseline has 3 text tenants' parents (A/B/C), 1 row each
    });
    return { sawOtherTenant, totalRows };
  } finally { await pool.end(); await fixture.cleanup(); }
}

async function runMaterializedView(local: LocalDocker, signal: AbortSignal): Promise<{ selectOk: boolean; refreshDeniedCode: string | undefined }> {
  const fixture = await withCase(local, signal, 'materialized-view');
  const endpoint = await fixture.endpoint();
  const pool = new pg.Pool({ host: endpoint.host, port: endpoint.port, database: endpoint.database,
    user: endpoint.user, password: endpoint.password, ssl: false, max: 1, connectionTimeoutMillis: 10_000 });
  try {
    const matView = schema.materializedView('doctor_matview', viewColumns).existing();
    const relations = defineRelations({ matView }, () => ({}));
    const db = createTenantDatabase({ pool, relations, authorizer: allow, tenantIdType: 'text', settingKey: 'app.tenant_id' });
    let selectOk = false;
    await db.transaction({ tenantId: a, principal: {} }, async tx => {
      const rows = await tx.db.select().from(matView);
      selectOk = rows.length >= 0; // SELECT works regardless of ownership
    });
    // AC3: REFRESH MATERIALIZED VIEW requires ownership in PostgreSQL — the
    // application role (fixture_app) deliberately has no CREATE/ownership on
    // RLS objects (security model), so refresh must be denied. This is not a
    // lib gap: refresh is an administrative maintenance operation, never
    // tenant-scoped, and should not be reachable by the app role. A failure
    // inside a managed transaction aborts it (same as any Postgres error
    // mid-transaction, see story032); run it in its own transaction and
    // assert the whole thing rejects, rather than swallowing it in-place.
    let refreshDeniedCode: string | undefined;
    await assert.rejects(db.transaction({ tenantId: a, principal: {} }, async tx => {
      await tx.db.refreshMaterializedView(matView);
    }), (error: unknown) => {
      const native = error instanceof DrizzleQueryError ? error.cause : error;
      refreshDeniedCode = typeof native === 'object' && native !== null && 'code' in native && typeof (native as { code: unknown }).code === 'string'
        ? (native as { code: string }).code : undefined;
      return true;
    });
    assert.equal(refreshDeniedCode, '42501');
    return { selectOk, refreshDeniedCode };
  } finally { await pool.end(); await fixture.cleanup(); }
}

async function main(): Promise<void> {
  const scope = signalScope();
  let local: LocalDocker | undefined;
  try {
    local = await localDocker();
    const invoker = await runViewInvoker(local, scope.signal);
    const definer = await runViewDefinerCounterproof(local, scope.signal);
    const matview = await runMaterializedView(local, scope.signal);
    if (scope.signal.aborted) throw new HarnessError('CANCELLED');
    process.stdout.write(`${JSON.stringify({ schemaVersion: 1,
      claim: 'private-view-security-semantics-only-no-generic-view-support', node: process.version,
      results: { invoker, definer, matview } })}\n`);
  } catch (error) {
    const code = error instanceof HarnessError ? safeCode(error) : 'PRIVATE_FAILURE';
    process.stderr.write(`${JSON.stringify({ ok: false, code })}\n`);
    process.exitCode = 1;
  } finally {
    if (local) await local.dispose();
    scope.dispose();
  }
}

await main();
