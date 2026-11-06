import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { childEnvironment, compareRlsRows, rlsBaseline, RLS_PROFILES, RLS_TENANTS, safeCode } from './support/postgres-harness.js';
import { verifyRuntimeRole } from './support/rls-fixture.js';

test('non-vacuous RLS oracle compares every physical profile/row/value, not filtered SELECT/counts', () => {
  const baseline = rlsBaseline('a'.repeat(32));
  assert.equal(baseline.length, 18);
  compareRlsRows(JSON.stringify(baseline), baseline);
  for (const output of ['[]', 'null', '18', '[', JSON.stringify(baseline.slice(1)),
    JSON.stringify([...baseline, baseline[0]]), JSON.stringify([...baseline].reverse()),
    JSON.stringify(baseline.map((row, index) => index === 0 ? [...row.slice(0, 3), 'wrong', row[4]] : row))]) {
    assert.throws(() => compareRlsRows(output, baseline));
  }
  assert.throws(() => compareRlsRows('[]', []));
  const incomplete = baseline.filter(row => row[0] !== 'uuid');
  assert.throws(() => compareRlsRows(JSON.stringify(incomplete), incomplete));
  assert.throws(() => rlsBaseline('CANARY_PRIVATE_SQL'));
  assert.notDeepEqual(baseline, rlsBaseline('b'.repeat(32)));
});

const role = { session: 'fixture_app', current: 'fixture_app', database: 'fixture', tcp: true,
  super: false, bypass: false, createdb: false, createrole: false, replication: false, memberships: 0,
  owns: false, dbcreate: false, temporary: false, schemas: true, tables: 6, grants: true };
test('host login proof rejects role escalation, recovery memberships, DDL/TRUNCATE grants and empty catalogs', () => {
  verifyRuntimeRole([role]);
  assert.throws(() => verifyRuntimeRole([]));
  assert.throws(() => verifyRuntimeRole([role, role]));
  for (const key of Object.keys(role)) {
    const mutated = { ...role, [key]: key === 'tables' ? 0 : key === 'memberships' ? 1 : 'CANARY_PRIVATE_ROLE' };
    assert.throws(() => verifyRuntimeRole([mutated]), error => safeCode(error) === 'UNSAFE_RUNTIME_ROLE');
  }
});

test('physical inventory is immutable; UUID tenants distinct and override key explicit', () => {
  assert.equal(Object.isFrozen(RLS_PROFILES), true);
  assert.ok(RLS_PROFILES.every(Object.isFrozen));
  assert.equal(new Set(RLS_TENANTS.uuid).size, 3);
  assert.ok(RLS_TENANTS.uuid.every(value => /^[a-f0-9-]{36}$/.test(value)));
  assert.equal(RLS_PROFILES.find(profile => profile.name === 'override')?.key, 'app.fixture_tenant');
  assert.equal(RLS_PROFILES.find(profile => profile.name === 'uuid')?.tenantColumn, 'Tenant ID');
});

test('host observes leases without assuming their release ownership', async () => {
  const root = import.meta.url.endsWith('.ts') ? './support/' : '../../tests/support/';
  const source = await readFile(new URL(`${root}rls-fixture.ts`, import.meta.url), 'utf8');
  assert.doesNotMatch(source, /\bclient\.release\s*\(/);
  assert.doesNotMatch(source, /uncaughtException|unhandledRejection/);
  assert.match(source, /if \(signal\.aborted\) throw new HarnessError\('CANCELLED'\);\s+if \(primary\)/);
});

test('base harness remains independent of pg/Drizzle/Nest and has no public arbitrary admin SQL API', async () => {
  const root = import.meta.url.endsWith('.ts') ? './support/' : '../../tests/support/';
  const source = await readFile(new URL(`${root}postgres-harness.ts`, import.meta.url), 'utf8');
  assert.ok(!/from ['"](?:pg|drizzle-orm|@nestjs)/.test(source));
  assert.match(source, /private async query\(/);
  assert.ok(!/async (?:setupRls|oracleRls|counterproofRls)\([^)]*(?:sql|endpoint|password):/.test(source));
});

test('explicit RLS runner rejects external-target argv before Docker without leaking canaries', async () => {
  const cli = fileURLToPath(new URL('./rls-fixtures.integration.js', import.meta.url));
  const result = await new Promise<{ exit: number | null; output: string }>((resolve, reject) => {
    const child = spawn(process.execPath, [cli, '--url=postgres://CANARY_DSN:CANARY_PASSWORD@foreign'], {
      shell: false, env: childEnvironment('/nonexistent-rls010-unit-home'), stdio: ['pipe', 'pipe', 'pipe'],
    });
    let output = '';
    child.stdout.on('data', (data: Buffer) => { output += data.toString(); });
    child.stderr.on('data', (data: Buffer) => { output += data.toString(); });
    child.on('error', reject);
    child.on('close', exit => resolve({ exit, output }));
  });
  assert.equal(result.exit, 1);
  const report = JSON.parse(result.output) as { primary: string; commands: unknown[] };
  assert.equal(report.primary, 'UNSUPPORTED_ARGUMENT'); assert.deepEqual(report.commands, []);
  assert.ok(!/CANARY_DSN|CANARY_PASSWORD/.test(result.output));
});
