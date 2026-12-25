// Explicit integration entrypoint, NOT an automatically discovered *.test.ts.
// Phase2: closed Data cases wired; execution awaits BOTH host-fix and Prod freezes.
// Never import CLI internals: exercise the emitted ESM entrypoint in real children.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstat, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import type { Pool } from 'pg';
import { HarnessError, localDocker, PostgresFixture, signalScope } from './support/postgres-harness.js';
import type { Docker, LocalDocker, PrivateEndpoint } from './support/postgres-harness.js';
import { DOCTOR_FIXTURE_CASES } from './support/doctor-fixture-cases.js';
import type { DoctorFixtureCase } from './support/doctor-fixture-cases.js';
// Consume the documented existing host contract, NOT its current WIP implementation.
// Do not compile/import/run this file until the remediating owner delivers its freeze.
import { executeRlsFixture } from './support/rls-fixture.js';
import { executeContextFixture } from './support/context-fixture.js';
import { CONTEXT_DOCTOR_CASES, CONTEXT_IDS } from './support/context-fixture-cases.js';
import type { ContextDoctorCase } from './support/context-fixture-cases.js';

const cliPath = fileURLToPath(new URL('../src/cli/main.js', import.meta.url));
// Preserve the packages/tenancy/{tests,.test-dist/tests} topology in the snapshot.
const inventoryPath = fileURLToPath(new URL('../../tests/fixtures/doctor-inventory.json', import.meta.url));
const childDeadlineMs = 10_000;
const maximumOutputBytes = 1_048_576;
const runnerArgs = process.argv.slice(2);
const offlineOnly = runnerArgs.length === 1 && runnerArgs[0] === '--offline-only';
const connectedOnly = runnerArgs.length === 1 && runnerArgs[0] === '--connected-only';
if (runnerArgs.length > 0 && !offlineOnly && !connectedOnly) throw new Error('DOCTOR013_RUNNER_ARGS_INVALID');
const canaries = [
  'doctor013-password-canary',
  'doctor013-tenant-canary',
  'doctor013-principal-canary',
  'SELECT doctor013_sql_canary WHERE id = $1',
  'doctor013-params-canary',
  'doctor013-nested-error-canary',
  'postgresql://doctor013-principal-canary:doctor013-password-canary@invalid.invalid/private',
] as const;

interface ProcessResult {
  readonly pid: number | undefined;
  readonly code: number | null;
  readonly signal: NodeJS.Signals | null;
  readonly stdout: string;
  readonly stderr: string;
  readonly deadlineHit: boolean;
  readonly outputLimitHit: boolean;
  readonly privateTokens: readonly string[];
}

interface JsonReport {
  readonly schemaVersion: number;
  readonly command: unknown;
  readonly status: string;
  readonly scope: { readonly schemas: number; readonly tables: number };
  readonly checksExecuted: readonly string[];
  readonly findings: readonly { readonly code: string; readonly tableIndex?: number }[];
  readonly limitations: readonly string[];
  readonly summary: string;
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertNoCanaries(result: ProcessResult): void {
  for (const canary of [...canaries, ...result.privateTokens]) {
    // Boolean assertions do not echo the captured secret on failure.
    assert.equal(result.stdout.includes(canary), false, 'CLI_STDOUT_SECRET_LEAK');
    assert.equal(result.stderr.includes(canary), false, 'CLI_STDERR_SECRET_LEAK');
  }
}

function assertExited(result: ProcessResult, code: number): void {
  assertNoCanaries(result);
  assert.equal(result.deadlineHit, false, 'CLI_CHILD_DEADLINE');
  assert.equal(result.outputLimitHit, false, 'CLI_CHILD_OUTPUT_LIMIT');
  assert.equal(result.signal, null, 'CLI_DIED_BY_SIGNAL');
  assert.equal(result.code, code, 'CLI_EXIT_MISMATCH');
  assert.notEqual(result.code, 6, 'READONLY_CLI_MUST_NOT_EMIT_PARTIAL');
}

function assertJsonReport(result: ProcessResult, status: string | readonly string[], code: number, schemaVersion: 1 | 2 = 1): JsonReport {
  assertExited(result, code);
  assert.ok(result.stdout.endsWith('\n'), 'CLI_JSON_NEWLINE_REQUIRED');
  assert.equal(result.stdout.split('\n').length, 2, 'CLI_EXPECTS_ONE_JSON_LINE');
  let parsed: unknown;
  try {
    parsed = JSON.parse(result.stdout);
  } catch {
    assert.fail('CLI_STDOUT_NOT_JSON');
  }
  assert.ok(object(parsed), 'CLI_JSON_OBJECT_REQUIRED');
  assert.deepEqual(Object.keys(parsed).sort(), ['schemaVersion', 'command', 'status', 'scope',
    'checksExecuted', 'findings', 'limitations', 'summary'].sort());
  assert.equal(parsed.schemaVersion, schemaVersion);
  assert.ok(typeof parsed.status === 'string'
    && (typeof status === 'string' ? parsed.status === status : status.includes(parsed.status)), 'CLI_STATUS_MISMATCH');
  assert.ok(parsed.command === null || parsed.command === 'inventory' || parsed.command === 'doctor');
  assert.ok(object(parsed.scope));
  assert.deepEqual(Object.keys(parsed.scope).sort(), ['schemas', 'tables']);
  for (const value of [parsed.scope.schemas, parsed.scope.tables]) {
    assert.ok(typeof value === 'number' && Number.isSafeInteger(value) && value >= 0);
  }
  assert.ok(Array.isArray(parsed.checksExecuted));
  for (const check of parsed.checksExecuted) {
    assert.ok([schemaVersion === 1 ? 'inventory-v1' : 'inventory-v2', 'catalog-roles', 'catalog-tables', 'catalog-policies', 'catalog-grants'].includes(check));
  }
  assert.ok(Array.isArray(parsed.findings));
  for (const finding of parsed.findings) {
    assert.ok(object(finding));
    assert.ok(Object.keys(finding).every(key => key === 'code' || key === 'tableIndex'));
    assert.ok(['ARGV_INVALID', 'INVENTORY_INVALID', 'CATALOG_DRIFT', 'EXECUTION_FAILED',
      'EVIDENCE_INSUFFICIENT', 'SURFACE_UNSUPPORTED', 'CANCELLED'].includes(String(finding.code)));
    if (Object.hasOwn(finding, 'tableIndex')) {
      assert.ok(typeof finding.tableIndex === 'number' && Number.isSafeInteger(finding.tableIndex)
        && finding.tableIndex >= 0 && finding.tableIndex < Number(parsed.scope.tables));
    }
  }
  assert.ok(Array.isArray(parsed.limitations));
  for (const limitation of parsed.limitations) {
    assert.ok(['INVENTORY_ONLY', 'DECLARED_SCHEMAS_ONLY', 'CATALOG_ONLY', 'NO_ISOLATION_PROOF',
      'POLICY_RECOGNITION_PENDING', 'INCOMPLETE_EXECUTION'].includes(limitation));
  }
  assert.ok(parsed.limitations.includes('DECLARED_SCHEMAS_ONLY'));
  assert.ok(parsed.limitations.includes('NO_ISOLATION_PROOF'));
  assert.equal(typeof parsed.summary, 'string');
  assert.equal(result.stderr.length > 0, code !== 0, 'CLI_DIAGNOSTIC_STREAM_MISMATCH');
  if (code !== 0) {
    assert.match(result.stderr, /^(?:findings|usage-error|execution-error|inconclusive|unsupported|cancelled): [A-Z_, ]+\n$/);
  }
  // Cast only after validating the external JSON shape; no production API import.
  return parsed as unknown as JsonReport;
}

interface OwnedResources { children: number; observers: number; }
interface OwnedCli {
  readonly endpoint: PrivateEndpoint;
  readonly signal: AbortSignal;
  readonly resources: OwnedResources;
  /** Finite authentication negative, same owned target/user; never an admin DSN. */
  readonly authentication?: 'wrong-password';
}

/** No inherited DB, HOME, NODE_OPTIONS, preload or driver environment. */
async function runCli(argv: readonly string[], cwd: string, owned?: OwnedCli): Promise<ProcessResult> {
  const privateTokens: string[] = [];
  const runtimeEnv: NodeJS.ProcessEnv = {};
  if (owned) {
    assert.equal(owned.signal.aborted, false, 'DOCTOR013_CANCELLED_BEFORE_CHILD');
    const endpoint = owned.endpoint;
    assert.equal(endpoint.host, '127.0.0.1');
    assert.equal(endpoint.database, 'fixture');
    assert.equal(endpoint.user, 'fixture_app');
    const url = new URL('postgresql://127.0.0.1');
    url.port = String(endpoint.port);
    url.username = endpoint.user;
    url.password = owned.authentication === 'wrong-password' ? 'doctor013-password-canary' : endpoint.password;
    url.pathname = `/${endpoint.database}`;
    // Explicit local plaintext consent required by the FINAL product URI contract.
    url.searchParams.set('sslmode', 'disable');
    runtimeEnv.OWNED_FIXTURE_PG = url.toString();
    privateTokens.push(url.toString(), endpoint.password, encodeURIComponent(endpoint.password));
  }
  const child = spawn(process.execPath, [cliPath, ...argv], {
    cwd,
    env: {
      LANG: 'C', LC_ALL: 'C', TZ: 'UTC',
      // Deliberately malformed values: no address is a connection target here.
      // With accidental env fallback these must not become a successful result.
      DATABASE_URL: 'postgresql://%doctor013-password-canary',
      DOCTOR013_TENANT_CANARY: 'doctor013-tenant-canary',
      DOCTOR013_PRINCIPAL_CANARY: 'doctor013-principal-canary',
      DOCTOR013_UNUSABLE: 'postgresql://%doctor013-nested-error-canary',
      ...runtimeEnv,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: false,
  });
  if (owned) owned.resources.children++;
  const abort = (): void => { child.kill('SIGTERM'); };
  owned?.signal.addEventListener('abort', abort, { once: true });
  if (owned?.signal.aborted) abort();
  let stdout = '';
  let stderr = '';
  let bytes = 0;
  let deadlineHit = false;
  let outputLimitHit = false;
  let launchFailed = false;
  const timer = setTimeout(() => {
    deadlineHit = true;
    child.kill('SIGKILL');
  }, childDeadlineMs);
  const capture = (chunk: Buffer, stream: 'stdout' | 'stderr'): void => {
    bytes += chunk.length;
    if (bytes > maximumOutputBytes) {
      outputLimitHit = true;
      child.kill('SIGKILL');
      return;
    }
    if (stream === 'stdout') stdout += chunk.toString('utf8');
    else stderr += chunk.toString('utf8');
  };
  child.stdout.on('data', (chunk: Buffer) => capture(chunk, 'stdout'));
  child.stderr.on('data', (chunk: Buffer) => capture(chunk, 'stderr'));
  child.on('error', () => { launchFailed = true; });
  const result = await new Promise<ProcessResult>(resolve => {
    // close, not exit: await process termination AND pipe closure before teardown.
    child.once('close', (code, signal) => {
      clearTimeout(timer);
      owned?.signal.removeEventListener('abort', abort);
      if (owned) owned.resources.children--;
      resolve({ pid: child.pid, code, signal, stdout, stderr, deadlineHit, outputLimitHit, privateTokens });
    });
  });
  assert.equal(launchFailed, false, 'CLI_CHILD_SPAWN_FAILED');
  return result;
}

function childEvidence(result: ProcessResult): { pid: number | undefined; exit: number | null; stdoutSha256: string; stderrSha256: string } {
  assertNoCanaries(result);
  return { pid: result.pid, exit: result.code,
    stdoutSha256: createHash('sha256').update(result.stdout).digest('hex'),
    stderrSha256: createHash('sha256').update(result.stderr).digest('hex') };
}

if (!connectedOnly) test(`013 external CLI baseline${offlineOnly ? ': SCOPED_OFFLINE_ONLY_FULL_DOCTOR_PENDING' : ''}`, async t => {
  await assertExecutionHandoffs();
  assert.ok(Number(process.versions.node.split('.')[0]) >= 26, 'DOCTOR013_RUNTIME_TARGET_REQUIRED');
  const root = await mkdtemp(join(tmpdir(), 'doctor013-blackbox-'));
  let primaryError: unknown;
  let primaryFailed = false;
  try {
    const source = await readFile(inventoryPath, 'utf8');
    const baseline: unknown = JSON.parse(source);
    assert.ok(object(baseline));
    assert.ok(Array.isArray(baseline.tables));
    const baselineTables: readonly unknown[] = baseline.tables;
    assert.equal(baseline.tables.length, 2);
    assert.equal(baseline.settingKey, 'app.tenant_id');
    assert.equal(baseline.runtimeRole, 'fixture_app');
    const firstTable: unknown = baseline.tables[0];
    assert.ok(object(firstTable));
    for (const table of baseline.tables) {
      assert.ok(object(table));
      assert.equal(table.policyProfile, 'pg18-rls-v1');
    }
    const validPath = join(root, 'inventory with spaces.json');
    await writeFile(validPath, source);
    await t.test('V2 external inventory has schema2, identity protected and no binding/SQL disclosure', async () => {
      const contextPath = fileURLToPath(new URL('../../tests/fixtures/doctor-context-inventory.json', import.meta.url));
      const contextSource = await readFile(contextPath, 'utf8'), target = join(root, 'context-v2.json');
      await writeFile(target, contextSource);
      const result = await runCli(['inventory', '--inventory', target, '--json'], root);
      assertExited(result, 0);
      const report: unknown = JSON.parse(result.stdout); assert.ok(object(report));
      assert.equal(report.schemaVersion, 2); assert.deepEqual(report.checksExecuted, ['inventory-v2']);
      assert.deepEqual(report.scope, { schemas: 1, tables: 5 });
      for (const privateName of ['app.account_scope', 'app.user_id', 'organization_id', 'subject_id', 'bindings', 'memberOf']) assert.equal(result.stdout.includes(privateName), false);
      // A malformed V2 is NOT a valid inventory, therefore its usage report
      // remains schema1 and no contextual check is claimed.
      await writeFile(target, contextSource.replace('"version": 2', '"version": 999'));
      const invalid = await runCli(['inventory', '--inventory', target, '--json'], root);
      assertJsonReport(invalid, 'usage-error', 2);
    });
    // Executable-looking configs must never be imported by CLI file discovery.
    const marker = join(root, 'config-executed');
    const executableConfig = `import {writeFileSync} from 'node:fs'; writeFileSync(${JSON.stringify(marker)}, 'unexpected'); throw new Error('doctor013-nested-error-canary');`;
    await writeFile(join(root, 'drizzle.config.ts'), executableConfig);
    await writeFile(join(root, 'drizzle.config.mjs'), executableConfig);
    await writeFile(join(root, '.env'), 'DATABASE_URL=doctor013-password-canary\n');

    const helpCases = [
      ['--help'], ['help'], ['--json', '--help'], ['help', '--json'],
      ['help', 'inventory'], ['help', 'doctor'], ['inventory', '--json', '--help'],
      ['doctor', '--json', '--help'],
      ['doctor', '--inventory', 'not-opened.json', '--connection-env', 'DOCTOR013_UNUSABLE', '--json', '--help'],
    ];
    for (const [index, argv] of helpCases.entries()) {
      await t.test(`help variant ${index}: text/exit0 without inventory access`, async () => {
        const result = await runCli(argv, root);
        assertExited(result, 0);
        assert.equal(result.stderr, '');
        assert.ok(result.stdout.startsWith('Usage:\n'));
        assert.ok(result.stdout.includes('--inventory PATH'));
        assert.throws(() => JSON.parse(result.stdout));
      });
    }

    await t.test('emitted CLI preserves the future Node shebang', async () => {
      assert.ok((await readFile(cliPath, 'utf8')).startsWith('#!/usr/bin/env node\n'));
    });

    for (const argv of [
      ['inventory', '--inventory', validPath, '--json'],
      ['--json', '--inventory', validPath, 'inventory'],
    ]) {
      await t.test('inventory validates syntax only and emits the external JSON v1 snapshot', async () => {
        const report = assertJsonReport(await runCli(argv, root), 'conformant', 0);
        assert.equal(report.command, 'inventory');
        assert.deepEqual(report.scope, { schemas: 1, tables: 2 });
        assert.deepEqual(report.checksExecuted, ['inventory-v1']);
        assert.deepEqual(report.findings, []);
        assert.deepEqual([...report.limitations].sort(), ['DECLARED_SCHEMAS_ONLY', 'INVENTORY_ONLY',
          'NO_ISOLATION_PROOF', 'POLICY_RECOGNITION_PENDING'].sort());
        assert.equal(report.summary, 'Declared checks conform; this is not proof of tenant isolation.');
      });
    }
    await t.test('inventory without --json emits text without a JSON/log prefix', async () => {
      const result = await runCli(['inventory', '--inventory', validPath], root);
      assertExited(result, 0);
      assert.equal(result.stderr, '');
      assert.ok(result.stdout.startsWith('inventory: conformant\n'));
      assert.throws(() => JSON.parse(result.stdout));
    });

    for (const command of ['init', 'check'] as const) {
      await t.test(`${command} missing input: recognized X01 schema3 before connected work`, async () => {
        const result = await runCli([command, '--json'], root);
        assertExited(result, 2);
        assert.equal(result.stdout.split('\n').length, 2, 'CLI_EXPECTS_ONE_JSON_LINE');
        const report: unknown = JSON.parse(result.stdout);
        assert.ok(object(report));
        assert.deepEqual(Object.keys(report).sort(), ['schemaVersion', 'command', 'status', 'scope',
          'checksExecuted', 'findings', 'limitations', 'summary', 'details'].sort());
        assert.equal(report.schemaVersion, 3); assert.equal(report.command, command);
        assert.equal(report.status, 'usage-error'); assert.deepEqual(report.scope, { schemas: 0, tables: 0 });
        assert.deepEqual(report.checksExecuted, []); assert.deepEqual(report.findings, [{ code: 'ARGV_INVALID' }]);
        assert.ok(Array.isArray(report.limitations) && report.limitations.includes('INCOMPLETE_EXECUTION'));
        assert.equal(typeof report.summary, 'string');
        assert.deepEqual(report.details, command === 'check' ? { artifacts: [] } : { mode: 'write', files: [
          { artifact: 'sql', state: 'not-attempted' }, { artifact: 'manifest', state: 'not-attempted' },
        ], cleanup: 'complete' });
      });
    }
    const invalidArgv = [
      [], ['unknown'], ['inventory', 'doctor'], ['doctor', 'doctor'],
      ['help', 'help'], ['inventory', 'positional.json'], ['inventory'],
      ['doctor', '--inventory', validPath],
      ['doctor', '--connection-env', 'DOCTOR013_UNUSABLE'],
      ['inventory', '--inventory', validPath, '--connection-env', 'DOCTOR013_UNUSABLE'],
      ['doctor', '--inventory'], ['doctor', '--connection-env'],
      ['doctor', '--inventory', '--help'], ['doctor', '--connection-env', 'NAME=value'],
      ['doctor', '--inventory', validPath, '--connection-env', '$DATABASE_URL'],
      ['inventory', '--inventory', validPath, '--json', '--json'],
      ['inventory', '--inventory', validPath, '--inventory', validPath],
      ['doctor', '--inventory', validPath, '--connection-env', 'SAME', '--connection-env', 'SAME'],
      ['--help', '--help'], ['--help', '--unknown'],
      ...['--unknown', '--json=true', '--dry-run=false', '--connection', '--url',
        '--inventory=i.json', '-h', '--', '--batch', '--fix'].map(flag => ['doctor', flag, '--help']),
      [canaries[6]], ['--help', canaries[6]], ['doctor', '--inventory', canaries[6]],
      ['doctor', '--connection-env', canaries[6]], ['--url', canaries[6]],
      ['doctor', '--inventory', 'password=doctor013-password-canary'],
    ];
    for (const [index, argv] of invalidArgv.entries()) {
      await t.test(`invalid argv ${index}: usage-error before connected work`, async () => {
        const report = assertJsonReport(await runCli([...argv, '--json'], root), 'usage-error', 2);
        assert.deepEqual(report.checksExecuted, []);
        assert.deepEqual(report.findings, [{ code: 'ARGV_INVALID' }]);
        assert.ok(report.limitations.includes('INCOMPLETE_EXECUTION'));
      });
    }

    const invalidInventories = [
      '{', 'null', '[]', '{}', JSON.stringify({ ...baseline, version: 2 }),
      JSON.stringify({ ...baseline, unknown: canaries.join(' ') }),
      JSON.stringify({ ...baseline, tables: [] }),
      JSON.stringify({ ...baseline, tables: [...baseline.tables, baseline.tables[0]] }),
      JSON.stringify({ ...baseline, tables: [{ ...firstTable, tenantColumn: undefined }] }),
      JSON.stringify({ ...baseline, tables: [{ ...firstTable, tenantColumnType: 'uuid' }] }),
      JSON.stringify({ ...baseline, tables: [{ ...firstTable, schema: 'Undeclared Schema' }] }),
      JSON.stringify({ ...baseline, tables: [{ ...firstTable, forceRls: 'true' }] }),
      JSON.stringify({ ...baseline, schemas: ['Fixture Text', 'Fixture Text'] }),
      JSON.stringify({ ...baseline, settingKey: 'app.tenant_id; SELECT doctor013_sql_canary' }),
      `{"version":1,${source.trim().slice(1)}`,
      JSON.stringify({ ...baseline, error: { message: canaries[5], cause: {
        dsn: canaries[6], password: canaries[0], tenant: canaries[1], principal: canaries[2],
        sql: canaries[3], params: [canaries[4]], nested: { detail: canaries[5] },
      } } }),
      executableConfig,
    ];
    for (const [index, content] of invalidInventories.entries()) {
      const path = join(root, `invalid-${index}.json`);
      await writeFile(path, content);
      for (const command of ['inventory', 'doctor']) {
        await t.test(`invalid inventory ${index}/${command}: sanitized usage-error`, async () => {
          const argv = [command, '--inventory', path, '--json'];
          if (command === 'doctor') argv.push('--connection-env', 'DOCTOR013_UNUSABLE');
          const report = assertJsonReport(await runCli(argv, root), 'usage-error', 2);
          assert.equal(report.command, command);
          assert.ok(!report.checksExecuted.some(check => check.startsWith('catalog-')));
          assert.deepEqual(report.findings, [{ code: 'INVENTORY_INVALID' }]);
        });
      }
    }

    await t.test('empty inventory requires explicit intent; no catalog claim', async () => {
      const path = join(root, 'empty.json');
      await writeFile(path, JSON.stringify({ ...baseline, tables: [], emptyIntent: true }));
      const report = assertJsonReport(await runCli(['inventory', '--inventory', path, '--json'], root), 'conformant', 0);
      assert.deepEqual(report.scope, { schemas: 1, tables: 0 });
      assert.deepEqual(report.checksExecuted, ['inventory-v1']);
      assert.ok(report.limitations.includes('INVENTORY_ONLY'));
    });
    await t.test('multi-schema quoted physical names stay distinct without SQL splitting', async () => {
      const path = join(root, 'multischema.json');
      await writeFile(path, JSON.stringify({ ...baseline,
        schemas: ['Fixture Text', 'Quoted.Schema "one"'],
        tables: [...baselineTables, { schema: 'Quoted.Schema "one"', name: 'Table.with "quotes"',
          scope: 'shared', justification: 'Synthetic shared fixture; no tenant isolation claim.' }],
      }));
      const report = assertJsonReport(await runCli(['inventory', '--inventory', path, '--json'], root), 'conformant', 0);
      assert.deepEqual(report.scope, { schemas: 2, tables: 3 });
      assert.deepEqual(report.checksExecuted, ['inventory-v1']);
    });
    await t.test('valid inventory output minimizes physical identity and never echoes its contents', async () => {
      const path = join(root, 'identity-canaries.json');
      await writeFile(path, JSON.stringify({ ...baseline,
        runtimeRole: canaries[2], schemas: [canaries[1]],
        tables: [{ schema: canaries[1], name: canaries[4], scope: 'tenant',
          tenantColumn: canaries[0], tenantColumnType: 'text', requireNotNull: true,
          forceRls: true, policyProfile: 'pg18-rls-v1' }],
      }));
      const report = assertJsonReport(await runCli(['inventory', '--inventory', path, '--json'], root), 'conformant', 0);
      assert.deepEqual(report.scope, { schemas: 1, tables: 1 });
      assert.deepEqual(report.checksExecuted, ['inventory-v1']);
    });
    await t.test('text usage-error is sanitized just like JSON', async () => {
      const result = await runCli(['doctor', '--inventory', canaries[6]], root);
      assertExited(result, 2);
      assert.ok(result.stdout.startsWith('cli: usage-error\n') || result.stdout.startsWith('doctor: usage-error\n'));
      assert.equal(result.stderr, 'usage-error: ARGV_INVALID\n');
      assert.throws(() => JSON.parse(result.stdout));
    });
    for (const [index, content] of [Buffer.from([0xc3, 0x28]), Buffer.alloc(2 * 1024 * 1024 + 1, 32)].entries()) {
      await t.test(`bounded file negative ${index}: usage-error without any connection input`, async () => {
        const path = join(root, `bounded-${index}.json`);
        await writeFile(path, content);
        const report = assertJsonReport(await runCli(['doctor', '--inventory', path,
          '--connection-env', 'DOCTOR013_UNUSABLE', '--json'], root), 'usage-error', 2);
        assert.deepEqual(report.findings, [{ code: 'INVENTORY_INVALID' }]);
        assert.deepEqual(report.checksExecuted, []);
      });
    }
    const directoryPath = join(root, 'not-a-file');
    await mkdir(directoryPath);
    const symlinkPath = join(root, 'inventory-link.json');
    await symlink(validPath, symlinkPath);
    for (const [index, path] of [join(root, 'missing.json'), directoryPath, symlinkPath].entries()) {
      await t.test(`file-kind negative ${index}: sanitized usage-error`, async () => {
        const report = assertJsonReport(await runCli(['inventory', '--inventory', path, '--json'], root), 'usage-error', 2);
        assert.deepEqual(report.findings, [{ code: 'INVENTORY_INVALID' }]);
        assert.deepEqual(report.checksExecuted, []);
      });
    }
    for (const [index, envName] of ['DOCTOR013_NOT_SET', 'DOCTOR013_UNUSABLE'].entries()) {
      await t.test(`connection selection negative ${index}: no valid DSN supplied`, async () => {
        const report = assertJsonReport(await runCli(['doctor', '--inventory', validPath,
          '--connection-env', envName, '--json'], root), 'usage-error', 2);
        assert.deepEqual(report.findings, [{ code: 'ARGV_INVALID' }]);
        assert.ok(!report.checksExecuted.some(check => check.startsWith('catalog-')));
      });
    }
    await t.test('no config was executed', async () => {
      await assert.rejects(lstat(marker), { code: 'ENOENT' });
    });
  } catch (error) {
    primaryError = error;
    primaryFailed = true;
  }
  try {
    // Exact mkdtemp-owned directory only; no shared output cleanup.
    await rm(root, { recursive: true, force: false });
    await assert.rejects(lstat(root), { code: 'ENOENT' });
  } catch (cleanupError) {
    if (primaryFailed) {
      throw new AggregateError([primaryError, cleanupError], 'DOCTOR013_PRIMARY_AND_CLEANUP_FAILED');
    }
    throw cleanupError;
  }
  if (primaryFailed) throw primaryError;
  if (offlineOnly) t.diagnostic('SCOPED_OFFLINE_ONLY_FULL_DOCTOR_PENDING: no PG cases, authentication3, signals5 or product query trace executed');
});

// Execution interlock, not an automatic approval of arbitrary new source bytes.
// Coordinator supplies these digests ONLY after the two real frozen handoffs and
// the native clean focal compilation. Reject the known-vulnerable host explicitly.
async function assertExecutionHandoffs(): Promise<void> {
  const main = process.env.DOCTOR013_PROD_MAIN_SHA256 ?? '';
  assert.match(main, /^[a-f0-9]{64}$/, 'DOCTOR013_PROD_HANDOFF_REQUIRED');
  const mainActual = createHash('sha256').update(await readFile(new URL('../../src/cli/main.ts', import.meta.url))).digest('hex');
  assert.equal(mainActual, main, 'DOCTOR013_PROD_HANDOFF_SOURCE_CHANGED');
  if (offlineOnly) return; // Explicit scoped mode: no host execution/DB approval implied.
  const host = process.env.DOCTOR013_HOST_FIX_SHA256 ?? '';
  assert.match(host, /^[a-f0-9]{64}$/, 'DOCTOR013_HOST_FIX_HANDOFF_REQUIRED');
  assert.notEqual(host, '9fbb9ee6d0a62c6e1654c98e3d1257108de4543230a80c33307b9e2fa9432a9c', 'SEC010_HOST_01_BLOCKED');
  for (const [relative, expected] of [
    ['../../tests/support/rls-fixture.ts', host], ['../../src/cli/main.ts', main],
  ] as const) {
    const actual = createHash('sha256').update(await readFile(new URL(relative, import.meta.url))).digest('hex');
    assert.equal(actual, expected, 'DOCTOR013_HANDOFF_SOURCE_CHANGED');
  }
}

type ProfileName = 'text' | 'uuid' | 'override';
type ExpectedOutcome = 'conformant' | 'findings' | 'unrecognized';
interface ClosedCaseExpectation {
  readonly profile: ProfileName;
  readonly outcome: ExpectedOutcome;
  readonly reason: string;
  readonly unsupportedAlongsideFinding?: boolean;
}

// Independent contract expectations: never populate this from doctor output,
// DOCTOR_FIXTURE_CASES order, a received SQL string or a runtime baseline oracle.
const CLOSED_EXPECTATIONS = {
  baseline: { profile: 'text', outcome: 'conformant', reason: 'closed baseline; positive requires independent capture and entire counterproof matrix' },
  'policy-true': { profile: 'text', outcome: 'unrecognized', reason: 'custom expression outside equality template' },
  'policy-wrong-key': { profile: 'text', outcome: 'unrecognized', reason: 'key differs from explicit inventory' },
  'policy-wrong-column': { profile: 'text', outcome: 'unrecognized', reason: 'value is not the declared tenant column' },
  'policy-wrong-cast': { profile: 'uuid', outcome: 'unrecognized', reason: 'casts tenant column to text instead of GUC to uuid' },
  'policy-missing-ok-false': { profile: 'text', outcome: 'unrecognized', reason: 'missing_ok=false is outside the observed template' },
  'policy-missing-with-check': { profile: 'text', outcome: 'findings', reason: 'required explicit WITH CHECK is absent' },
  'policy-or-true': { profile: 'text', outcome: 'unrecognized', reason: 'OR true is not the approved equality expression' },
  'policy-public': { profile: 'text', outcome: 'findings', reason: 'PUBLIC differs from exact runtime policy role' },
  'policy-other-role': { profile: 'text', outcome: 'findings', reason: 'policy targets doctor_other instead of runtime' },
  'policy-permissive-extra': { profile: 'text', outcome: 'findings', reason: 'extra applicable permissive policy' },
  'policy-restrictive-extra': { profile: 'text', outcome: 'unrecognized', reason: 'extra restrictive policy cannot be silently ignored' },
  'policy-command-select': { profile: 'text', outcome: 'findings', reason: 'single FOR SELECT differs from ALL and has no required WITH CHECK' },
  'rls-off': { profile: 'text', outcome: 'findings', reason: 'ENABLE RLS required' },
  'force-off': { profile: 'text', outcome: 'findings', reason: 'FORCE RLS required' },
  'runtime-truncate': { profile: 'text', outcome: 'findings', reason: 'TRUNCATE privilege is outside RLS, inspect without executing' },
  'runtime-bypass': { profile: 'text', outcome: 'findings', reason: 'runtime has direct BYPASSRLS' },
  'runtime-owner': { profile: 'text', outcome: 'findings', reason: 'runtime owns table even with FORCE' },
  'membership-set': { profile: 'text', outcome: 'findings', reason: 'runtime may SET to a BYPASSRLS role' },
  'membership-inherit-owner': { profile: 'text', outcome: 'findings', reason: 'runtime inherits owner capability, SET is false' },
  'membership-admin': { profile: 'text', outcome: 'findings', reason: 'admin_option over a dangerous role, not inherited BYPASS' },
  'membership-benign': { profile: 'text', outcome: 'unrecognized', reason: 'direct membership is outside the initial no-membership subset' },
  'membership-reverse': { profile: 'text', outcome: 'conformant', reason: 'observer receives runtime membership; runtime receives no membership' },
  'unclassified-table': { profile: 'text', outcome: 'findings', reason: 'new regular table omitted from declared universe' },
  view: { profile: 'text', outcome: 'unrecognized', reason: 'explicit shared view is outside regular-relation subset' },
  'view-security-invoker': { profile: 'text', outcome: 'unrecognized', reason: 'security_invoker view is still outside regular-relation subset' },
  'materialized-view': { profile: 'text', outcome: 'unrecognized', reason: 'materialized view is still outside regular-relation subset' },
  partition: { profile: 'text', outcome: 'unrecognized', reason: 'both partition relations explicitly classified shared, not unclassified drift' },
  inheritance: { profile: 'text', outcome: 'unrecognized', reason: 'both inheritance relations explicitly classified shared' },
  domain: { profile: 'text', outcome: 'findings', reason: 'tenant domain unsupported AND newly declared tenant table lacks RLS/policy', unsupportedAlongsideFinding: true },
  citext: { profile: 'text', outcome: 'findings', reason: 'tenant citext unsupported AND newly declared tenant table lacks RLS/policy', unsupportedAlongsideFinding: true },
  'nullable-tenant': { profile: 'text', outcome: 'findings', reason: 'children tenant NOT NULL required; PK dropped only by fixture mutation' },
  'missing-table': { profile: 'text', outcome: 'findings', reason: 'declared children table absent from complete catalog' },
  'catalog-policy-denied': { profile: 'text', outcome: 'unrecognized', reason: 'classified permission denial, not proof of zero policies' },
  'catalog-dependency-denied': { profile: 'text', outcome: 'unrecognized', reason: 'required dependency evidence inaccessible' },
  'shadow-function': { profile: 'text', outcome: 'unrecognized', reason: 'custom function identity must not match built-in template' },
  'shadow-operator': { profile: 'text', outcome: 'unrecognized', reason: 'custom operator identity must not match built-in template' },
  'shadow-cast': { profile: 'text', outcome: 'unrecognized', reason: 'custom text-to-integer cast, not a redefinition of pinned text-to-uuid' },
  'custom-collation': { profile: 'text', outcome: 'findings', reason: 'custom collation unsupported AND newly declared tenant table lacks RLS/policy', unsupportedAlongsideFinding: true },
} as const satisfies Readonly<Record<DoctorFixtureCase, ClosedCaseExpectation>>;

// Defined before any actual query. Strings/bytes from Data's two-session PG18.6
// observation, independently bound to the physical contract of the SQL fixtures.
// They are test expectations, NOT proof that production has recognized anything.
const EXPECTED_PROFILES = {
  text: { schema: 'Fixture Text', parent: 'parents', child: 'children', column: 'tenant_id', type: 'text', typeOid: 25, key: 'app.tenant_id',
    expression: "(tenant_id = NULLIF(current_setting('app.tenant_id'::text, true), ''::text))",
    sha256: '8e9a1a7cccb1d69e391c81b3ab20946efc7be73c1032090f7b8de5da74ab13b9' },
  uuid: { schema: 'Fixture UUID', parent: 'Parent Records', child: 'Child Records', column: 'Tenant ID', type: 'uuid', typeOid: 2950, key: 'app.tenant_id',
    expression: '("Tenant ID" = (NULLIF(current_setting(\'app.tenant_id\'::text, true), \'\'::text))::uuid)',
    sha256: 'bacc7080d19564babcad8416e4f05a3f6eb61364bcccb0f3d94c3a75af1f16ec' },
  override: { schema: 'Fixture Override', parent: 'parents', child: 'children', column: 'tenant_id', type: 'text', typeOid: 25, key: 'app.fixture_tenant',
    expression: "(tenant_id = NULLIF(current_setting('app.fixture_tenant'::text, true), ''::text))",
    sha256: 'a781345e76fa0847e4dc68c89489b8222f14876e82191092b29367db8c33c5de' },
} as const;

function inventoryFor(kind: DoctorFixtureCase, profileName: ProfileName, policyProfile = 'pg18-rls-v1'): unknown {
  const profile = EXPECTED_PROFILES[profileName];
  const tenant = (name: string) => ({ schema: profile.schema, name, scope: 'tenant', tenantColumn: profile.column,
    tenantColumnType: profile.type, requireNotNull: true, forceRls: true, policyProfile });
  const shared = (name: string) => ({ schema: profile.schema, name, scope: 'shared',
    justification: 'Explicit synthetic object classification for closed doctor counterproof; no isolation claim.' });
  const extras: unknown[] = [];
  if (kind === 'view') extras.push(shared('doctor_view'));
  if (kind === 'partition') extras.push(shared('doctor_partitioned'), shared('doctor_partition_leaf'));
  if (kind === 'inheritance') extras.push(shared('doctor_inheritance_parent'), shared('doctor_inheritance_child'));
  if (kind === 'domain') extras.push(tenant('doctor_domain'));
  if (kind === 'citext') extras.push(tenant('doctor_citext'));
  if (kind === 'custom-collation') extras.push(tenant('doctor_collated'));
  return { version: 1, settingKey: profile.key, tenantIdType: profile.type, runtimeRole: 'fixture_app',
    schemas: [profile.schema], emptyIntent: false, tables: [tenant(profile.parent), tenant(profile.child), ...extras] };
}

// Own observation allowlist only. This does NOT intercept or prove the product's
// SQL history. B18/B20/B21 remain blocked without a safe complete observation API.
const OBSERVATION_SQL = {
  identity: `SELECT pg_catalog.current_setting('server_version_num') AS version,
    pg_catalog.version() AS build, pg_catalog.current_setting('max_identifier_length') AS identifier_length,
    pg_catalog.current_setting('search_path') AS search_path, pg_catalog.current_setting('transaction_read_only') AS read_only,
    session_user, current_user, pg_catalog.pg_backend_pid() AS pid, r.oid AS runtime_oid,
    r.rolsuper,r.rolbypassrls,r.rolcreatedb,r.rolcreaterole,r.rolreplication,d.encoding,d.datcollate,d.datctype
    FROM pg_catalog.pg_roles r CROSS JOIN pg_catalog.pg_database d
    WHERE r.rolname=current_user AND d.datname=pg_catalog.current_database()`,
  columns: `SELECT n.nspname,c.relname,c.oid AS relation_oid,c.relkind,c.relpersistence,c.relispartition,
    c.relrowsecurity,c.relforcerowsecurity,a.attname,a.attnum,a.attnotnull,a.atttypid,t.typtype,tn.nspname AS type_schema,
    a.attcollation,co.collname,cn.nspname AS collation_schema,co.collprovider,co.collisdeterministic
    FROM pg_catalog.pg_attribute a JOIN pg_catalog.pg_class c ON c.oid=a.attrelid
    JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace JOIN pg_catalog.pg_type t ON t.oid=a.atttypid
    JOIN pg_catalog.pg_namespace tn ON tn.oid=t.typnamespace LEFT JOIN pg_catalog.pg_collation co ON co.oid=a.attcollation
    LEFT JOIN pg_catalog.pg_namespace cn ON cn.oid=co.collnamespace
    WHERE n.nspname=ANY($1::text[]) AND a.attnum>0 AND NOT a.attisdropped ORDER BY n.nspname,c.relname,a.attnum`,
  policies: `SELECT n.nspname,c.relname,c.oid AS relation_oid,p.polname,p.polcmd,p.polpermissive,p.polroles,
    pg_catalog.pg_get_expr(p.polqual,p.polrelid,false) AS using_expr,
    pg_catalog.pg_get_expr(p.polwithcheck,p.polrelid,false) AS check_expr
    FROM pg_catalog.pg_policy p JOIN pg_catalog.pg_class c ON c.oid=p.polrelid JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname=ANY($1::text[]) ORDER BY n.nspname,c.relname,p.polname`,
  dependencies: `SELECT n.nspname,c.relname,d.refclassid,d.refobjid,d.refobjsubid,d.deptype
    FROM pg_catalog.pg_depend d JOIN pg_catalog.pg_policy p ON p.oid=d.objid
    JOIN pg_catalog.pg_class c ON c.oid=p.polrelid JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
    WHERE d.classid='pg_catalog.pg_policy'::pg_catalog.regclass AND n.nspname=ANY($1::text[])
    ORDER BY n.nspname,c.relname,d.refclassid,d.refobjid,d.refobjsubid,d.deptype`,
  functions: `SELECT p.oid,n.nspname,p.proname,pg_catalog.pg_get_function_identity_arguments(p.oid) AS arguments,p.prorettype
    FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
    WHERE p.oid IN (67,2956,3294) ORDER BY p.oid`,
  operators: `SELECT o.oid,n.nspname,o.oprname,o.oprleft,o.oprright,o.oprcode::pg_catalog.oid AS function_oid
    FROM pg_catalog.pg_operator o JOIN pg_catalog.pg_namespace n ON n.oid=o.oprnamespace
    WHERE o.oid IN (98,2972) ORDER BY o.oid`,
} as const;

interface BaselineObservation {
  readonly identity: Record<string, unknown>;
  readonly columns: readonly Record<string, unknown>[];
  readonly policies: readonly Record<string, unknown>[];
  readonly dependencies: readonly Record<string, unknown>[];
  readonly functions: readonly Record<string, unknown>[];
  readonly operators: readonly Record<string, unknown>[];
}

async function observeBaseline(endpoint: PrivateEndpoint, signal: AbortSignal, resources: OwnedResources): Promise<BaselineObservation> {
  const client = new pg.Client({ ...endpoint, ssl: false, options: '-c search_path=pg_catalog', application_name: 'doctor013-observer',
    connectionTimeoutMillis: 2_000, statement_timeout: 3_000, query_timeout: 4_000, keepAlive: false });
  resources.observers++;
  let endPromise: Promise<void> | undefined;
  let endObserved = false;
  client.on('error', () => { /* no raw external error logging */ });
  client.once('end', () => { endObserved = true; });
  const end = (): Promise<void> => { endPromise ??= client.end(); return endPromise; };
  const abort = (): void => { void end().catch(() => { /* finally records failure */ }); };
  signal.addEventListener('abort', abort, { once: true });
  let observation: BaselineObservation | undefined;
  let failed = false;
  try {
    assert.equal(signal.aborted, false);
    await client.connect();
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    await client.query('SET LOCAL search_path = pg_catalog');
    const schemas = ['Fixture Text', 'Fixture UUID', 'Fixture Override'];
    const identity = await client.query<Record<string, unknown>>(OBSERVATION_SQL.identity);
    assert.equal(identity.rows.length, 1);
    const first = identity.rows[0];
    assert.ok(first);
    observation = {
      identity: first,
      columns: (await client.query<Record<string, unknown>>(OBSERVATION_SQL.columns, [schemas])).rows,
      policies: (await client.query<Record<string, unknown>>(OBSERVATION_SQL.policies, [schemas])).rows,
      dependencies: (await client.query<Record<string, unknown>>(OBSERVATION_SQL.dependencies, [schemas])).rows,
      functions: (await client.query<Record<string, unknown>>(OBSERVATION_SQL.functions)).rows,
      operators: (await client.query<Record<string, unknown>>(OBSERVATION_SQL.operators)).rows,
    };
    await client.query('ROLLBACK');
  } catch {
    failed = true;
  }
  signal.removeEventListener('abort', abort);
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([end(), new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('DOCTOR013_OBSERVER_END_DEADLINE')), 6_000);
    })]);
    assert.ok(endObserved, 'DOCTOR013_OBSERVER_END_UNCONFIRMED');
    resources.observers--;
  } catch {
    // Counter deliberately stays nonzero; Docker guard must not remove its DB.
    throw new Error(failed ? 'DOCTOR013_OBSERVER_AND_END_FAILED' : 'DOCTOR013_OBSERVER_END_FAILED');
  } finally {
    if (timer) clearTimeout(timer);
  }
  if (failed || !observation) throw new Error('DOCTOR013_OBSERVATION_FAILED');
  return observation;
}

function assertBaselineObservation(value: BaselineObservation): void {
  const identity = value.identity;
  assert.equal(identity.version, '180006');
  assert.equal(identity.build, 'PostgreSQL 18.6 on aarch64-unknown-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit');
  assert.equal(identity.identifier_length, '63');
  assert.equal(identity.search_path, 'pg_catalog');
  assert.equal(identity.read_only, 'on');
  assert.equal(identity.session_user, 'fixture_app');
  assert.equal(identity.current_user, 'fixture_app');
  assert.equal(identity.encoding, 6);
  assert.equal(identity.datcollate, 'en_US.utf8');
  assert.equal(identity.datctype, 'en_US.utf8');
  for (const attribute of ['rolsuper', 'rolbypassrls', 'rolcreatedb', 'rolcreaterole', 'rolreplication']) assert.equal(identity[attribute], false);
  assert.deepEqual(value.functions, [
    { oid: 67, nspname: 'pg_catalog', proname: 'texteq', arguments: 'text, text', prorettype: 16 },
    { oid: 2956, nspname: 'pg_catalog', proname: 'uuid_eq', arguments: 'uuid, uuid', prorettype: 16 },
    { oid: 3294, nspname: 'pg_catalog', proname: 'current_setting', arguments: 'text, boolean', prorettype: 25 },
  ]);
  assert.deepEqual(value.operators, [
    { oid: 98, nspname: 'pg_catalog', oprname: '=', oprleft: 25, oprright: 25, function_oid: 67 },
    { oid: 2972, nspname: 'pg_catalog', oprname: '=', oprleft: 2950, oprright: 2950, function_oid: 2956 },
  ]);
  assert.equal(value.policies.length, 6);
  assert.equal(value.dependencies.length, 18);
  for (const profile of Object.values(EXPECTED_PROFILES)) for (const name of [profile.parent, profile.child]) {
    const columns = value.columns.filter(row => row.nspname === profile.schema && row.relname === name && row.attname === profile.column);
    assert.equal(columns.length, 1);
    const column = columns[0];
    assert.ok(column);
    assert.equal(column.attnum, 1);
    assert.equal(column.attnotnull, true);
    assert.equal(column.atttypid, profile.typeOid);
    assert.equal(column.type_schema, 'pg_catalog');
    assert.equal(column.typtype, 'b');
    assert.equal(column.relkind, 'r');
    assert.equal(column.relpersistence, 'p');
    assert.equal(column.relispartition, false);
    assert.equal(column.relrowsecurity, true);
    assert.equal(column.relforcerowsecurity, true);
    if (profile.type === 'text') {
      assert.equal(column.attcollation, 100);
      assert.equal(column.collname, 'default');
      assert.equal(column.collation_schema, 'pg_catalog');
      assert.equal(column.collprovider, 'd');
      assert.equal(column.collisdeterministic, true);
    } else assert.equal(column.attcollation, 0);
    const policies = value.policies.filter(row => row.nspname === profile.schema && row.relname === name);
    assert.equal(policies.length, 1);
    const policy = policies[0];
    assert.ok(policy);
    assert.equal(policy.polcmd, '*');
    assert.equal(policy.polpermissive, true);
    assert.deepEqual(policy.polroles, [identity.runtime_oid]);
    for (const expression of [policy.using_expr, policy.check_expr]) {
      assert.equal(expression, profile.expression);
      assert.equal(createHash('sha256').update(String(expression)).digest('hex'), profile.sha256);
    }
    const dependencies = value.dependencies.filter(row => row.nspname === profile.schema && row.relname === name);
    // Pinned built-ins are NOT expected as pg_depend AST edges. PG18.6 observed:
    // one automatic relation edge plus two normal tenant-column edges (USING/CHECK).
    assert.deepEqual(dependencies.map(row => [row.refclassid, row.refobjid, row.refobjsubid, row.deptype]), [
      [1259, column.relation_oid, 0, 'a'], [1259, column.relation_oid, 1, 'n'], [1259, column.relation_oid, 1, 'n'],
    ]);
  }
}

async function assertOwnedAbsent(local: LocalDocker, container: string, network: string): Promise<void> {
  for (const [kind, id] of [['container', container], ['network', network]] as const) {
    assert.match(id, /^[a-f0-9]{64}$/, 'DOCTOR013_OWNED_RESOURCE_ID_REQUIRED');
    const response = await local.docker.call({ phase: 'doctor013-independent-absence', args: [kind, 'ls', '--no-trunc',
      ...(kind === 'container' ? ['--all'] : []), '--filter', `id=${id}`, '--format', '{{.ID}}'] });
    assert.equal(response.exit, 0);
    assert.equal(response.stdout.trim(), '', 'DOCTOR013_RESOURCE_RESIDUAL');
  }
}

if (!offlineOnly) test('013 connected closed cases: execution requires host-fix/Prod handoffs; never skip missing prerequisites', async t => {
  await assertExecutionHandoffs();
  assert.ok(Number(process.versions.node.split('.')[0]) >= 26);
  assert.equal(DOCTOR_FIXTURE_CASES.length, 39);
  assert.deepEqual([...DOCTOR_FIXTURE_CASES].sort(), Object.keys(CLOSED_EXPECTATIONS).sort());
  let stopReason: string | undefined;
  for (const kind of DOCTOR_FIXTURE_CASES) {
    const expected: ClosedCaseExpectation = CLOSED_EXPECTATIONS[kind];
    await t.test(`closed case ${kind}: ${expected.outcome}`, async st => {
      const scope = signalScope();
      let local: LocalDocker | undefined;
      let root: string | undefined;
      let primary: unknown;
      let primaryFailed = false;
      const cleanupErrors: Error[] = [];
      try {
        local = await localDocker();
        root = await mkdtemp(join(tmpdir(), 'doctor013-case-'));
        const resources: OwnedResources = { children: 0, observers: 0 };
        let runtimePool: Pool | undefined;
        let hostEndObserved = false;
        const native = local.docker;
        const guarded: Docker = { call: command => {
          if (command.phase === 'container-remove' || command.phase === 'network-remove') {
            if (resources.children !== 0 || resources.observers !== 0
              || (runtimePool && (!hostEndObserved || runtimePool.totalCount !== 0 || runtimePool.waitingCount !== 0))) {
              throw new HarnessError('PG_POOL_RESIDUAL');
            }
          }
          return native.call(command);
        } };
        const fixture = new PostgresFixture(guarded, scope.signal);
        const cwd = root;
        const result = await executeRlsFixture(fixture, async ({ pool, fixture: ownedFixture, signal }) => {
          runtimePool = pool;
          await ownedFixture.configureDoctorCase(kind);
          const endpoint = await ownedFixture.endpoint();
          if (kind === 'baseline') {
            const first = await observeBaseline(endpoint, signal, resources);
            const second = await observeBaseline(endpoint, signal, resources);
            assertBaselineObservation(first);
            assertBaselineObservation(second);
            assert.notEqual(first.identity.pid, second.identity.pid, 'DOCTOR013_INDEPENDENT_SESSIONS_REQUIRED');
            const withoutPid = (observation: BaselineObservation) => ({ ...observation, identity: { ...observation.identity, pid: null } });
            assert.deepEqual(withoutPid(first), withoutPid(second));
            st.diagnostic(JSON.stringify({ kind: 'independent-baseline-capture-not-product-conformance', sessions: [first, second] }));
          }
          const profiles: readonly ProfileName[] = kind === 'baseline' ? ['text', 'uuid', 'override'] : [expected.profile];
          for (const profile of profiles) {
            const path = join(cwd, `${profile}.json`);
            const inventory = inventoryFor(kind, profile);
            await writeFile(path, JSON.stringify(inventory));
            if (kind === 'baseline' && profile === 'text') {
              // Static JSON fixture is independently authored, not regenerated by doctor.
              const staticInventory: unknown = JSON.parse(await readFile(inventoryPath, 'utf8'));
              assert.deepEqual(inventory, staticInventory);
            }
            const child = await runCli(['doctor', '--inventory', path, '--connection-env', 'OWNED_FIXTURE_PG', '--json'], cwd,
              { endpoint, signal, resources });
            assertNoCanaries(child);
            if (expected.outcome !== 'conformant' && child.code === 0) stopReason = 'HIGH_UNSAFE_CONFORMANT_NEGATIVE';
            // Diagnose only bounded public state, never captured streams or raw errors.
            st.diagnostic(JSON.stringify({ case: kind, profile, expected: expected.outcome, actualExit: child.code,
              child: childEvidence(child) }));
            const exit = expected.outcome === 'conformant' ? 0 : expected.outcome === 'findings' ? 1 : 4;
            const report = assertJsonReport(child, expected.outcome === 'unrecognized' ? ['unsupported', 'inconclusive'] : expected.outcome, exit);
            st.diagnostic(JSON.stringify({ case: kind, profile, validatedStatus: report.status, checks: report.checksExecuted,
              findings: report.findings, limitations: report.limitations }));
            assert.equal(report.command, 'doctor');
            assert.ok(report.limitations.includes('CATALOG_ONLY'));
            if (expected.outcome === 'conformant') {
              assert.deepEqual([...report.checksExecuted].sort(), ['inventory-v1', 'catalog-roles', 'catalog-tables', 'catalog-policies', 'catalog-grants'].sort());
              assert.deepEqual(report.findings, []);
              assert.equal(report.limitations.includes('POLICY_RECOGNITION_PENDING'), false);
              assert.equal(report.limitations.includes('INCOMPLETE_EXECUTION'), false);
            } else if (expected.outcome === 'findings') {
              assert.ok(report.findings.some(finding => finding.code === 'CATALOG_DRIFT'), 'DOCTOR013_CONCRETE_FINDING_REQUIRED');
              if (expected.unsupportedAlongsideFinding) {
                assert.ok(report.findings.some(finding => finding.code === 'SURFACE_UNSUPPORTED'
                  || finding.code === 'EVIDENCE_INSUFFICIENT'), 'DOCTOR013_UNSUPPORTED_MUST_NOT_DISAPPEAR_BEHIND_FINDING');
              }
            } else {
              assert.ok(report.findings.some(finding => finding.code === 'SURFACE_UNSUPPORTED'
                || finding.code === 'EVIDENCE_INSUFFICIENT'), 'DOCTOR013_NONCONCLUSIVE_REASON_REQUIRED');
              assert.ok(report.limitations.includes('INCOMPLETE_EXECUTION'));
            }
          }
          if (kind === 'baseline') {
            const path = join(cwd, 'text.json');
            // Same verified owned endpoint/user. Only the supplied password is
            // deliberately incorrect; no extra DB capability or target is created.
            const failedLogin = await runCli(['doctor', '--inventory', path, '--connection-env', 'OWNED_FIXTURE_PG', '--json'], cwd,
              { endpoint, signal, resources, authentication: 'wrong-password' });
            const failure = assertJsonReport(failedLogin, 'execution-error', 3);
            st.diagnostic(JSON.stringify({ case: kind, invocation: 'wrong-password', child: childEvidence(failedLogin), validatedStatus: failure.status }));
            assert.ok(failure.findings.some(finding => finding.code === 'EXECUTION_FAILED'));
            assert.ok(failure.limitations.includes('INCOMPLETE_EXECUTION'));
            assert.equal(failure.checksExecuted.some(check => check.startsWith('catalog-')), false);
            const unknownProfilePath = join(cwd, 'unknown-profile.json');
            await writeFile(unknownProfilePath, JSON.stringify(inventoryFor('baseline', 'text', 'unobserved-profile')));
            const unknownProfileChild = await runCli(['doctor', '--inventory', unknownProfilePath,
              '--connection-env', 'OWNED_FIXTURE_PG', '--json'], cwd, { endpoint, signal, resources });
            const unsupported = assertJsonReport(unknownProfileChild, ['unsupported', 'inconclusive'], 4);
            st.diagnostic(JSON.stringify({ case: kind, invocation: 'unknown-profile', child: childEvidence(unknownProfileChild), validatedStatus: unsupported.status }));
            assert.ok(unsupported.findings.some(finding => finding.code === 'SURFACE_UNSUPPORTED'
              || finding.code === 'EVIDENCE_INSUFFICIENT'));
          }
          assert.equal(resources.children, 0);
          assert.equal(resources.observers, 0);
        }, { observe: event => { if (event.phase === 'end') hostEndObserved = true; } });
        st.diagnostic(JSON.stringify({ case: kind, primary: result.primary ?? null, poolCleanupError: result.poolCleanupError ?? null,
          cleanupError: result.cleanupError ?? null, container: result.evidence.container, network: result.evidence.network,
          runId: result.evidence.run, imageId: result.evidence.image.id, postgresVersion: result.evidence.postgresVersion,
          runtimeBeforeMutation: result.evidence.runtime, hostEndObserved, workResources: resources,
          hostLifecycle: result.host.lifecycle, poolEnded: result.host.poolEnded, cleanup: result.evidence.cleanup }));
        if (result.primary && ['UNTRUSTED_DAEMON', 'UNEXPECTED_IMAGE', 'UNSUPPORTED_LOCAL_DAEMON',
          'UNTRUSTED_DAEMON_SOCKET', 'UNEXPECTED_POSTGRES'].includes(result.primary)) stopReason = 'INFRASTRUCTURE_BLOCKED';
        await assertOwnedAbsent(local, result.evidence.container, result.evidence.network);
        assert.equal(result.host.poolEnded, true);
        assert.equal(result.host.leasesAfterClose, 0);
        const closed = result.host.lifecycle.findIndex(event => event.phase === 'pool-close-confirmed');
        const teardown = result.host.lifecycle.findIndex(event => event.phase === 'docker-cleanup-start');
        assert.ok(closed >= 0 && teardown > closed, 'DOCTOR013_POOL_MUST_CLOSE_BEFORE_DOCKER');
        assert.equal(result.evidence.cleanup.containerAbsent, true);
        assert.equal(result.evidence.cleanup.networkAbsent, true);
        assert.equal(result.ok, true, 'DOCTOR013_CASE_OR_CLEANUP_FAILED');
      } catch (error) {
        primary = error;
        primaryFailed = true;
      }
      // Preserve the main failure and both independent cleanup failures.
      if (root) {
        try { await rm(root, { recursive: true, force: false }); await assert.rejects(lstat(root), { code: 'ENOENT' }); }
        catch { cleanupErrors.push(new Error('DOCTOR013_CASE_TMP_CLEANUP_FAILED')); }
      }
      if (local) {
        try { await local.dispose(); } catch { cleanupErrors.push(new Error('DOCTOR013_DOCKER_TMP_CLEANUP_FAILED')); }
      }
      scope.dispose();
      if (scope.received()) stopReason ??= 'RUN_CANCELLED';
      if (cleanupErrors.length > 0) throw new AggregateError(primaryFailed ? [primary, ...cleanupErrors] : cleanupErrors, 'DOCTOR013_CASE_CLEANUP_FAILED');
      if (primaryFailed) throw primary;
    });
    // Fail closed only AFTER awaited work/client/pool/Docker cleanup and evidence.
    // Remaining cases are not silently skipped or counted as executed.
    if (stopReason) throw new Error(`DOCTOR013_STOP_${stopReason}`);
  }
  t.diagnostic('SCOPED_PG_CONTRACT_ONLY_NOT_PACK_HTTP_EXECUTOR: signals5/complete query trace require a closed observation seam');
});

// Independent expectations for the twelve existing CLOSED context mutations.
// A finding diagnoses metadata drift, not data leakage; an unknown expression
// remains unsupported/inconclusive, never an automatic unsafe-SQL assertion.
const CONTEXT_EXPECTATIONS = {
  baseline: { status: 'conformant', exit: 0 },
  'wrong-key': { status: 'unrecognized', exit: 4 },
  'wrong-column': { status: 'unrecognized', exit: 4 },
  'or-true': { status: 'unrecognized', exit: 4 },
  'missing-check': { status: 'findings', exit: 1 },
  'extra-permissive': { status: 'findings', exit: 1 },
  'rls-off': { status: 'findings', exit: 1 },
  'force-off': { status: 'findings', exit: 1 },
  'runtime-truncate': { status: 'findings', exit: 1 },
  'metadata-denied': { status: 'unrecognized', exit: 4 },
  'shadow-function': { status: 'unrecognized', exit: 4 },
  // This mutation ALSO adds an unclassified regular table. Finding precedence
  // is exit1; do not force exit4 merely because its collation is custom.
  'custom-collation': { status: 'findings', exit: 1 },
} as const satisfies Readonly<Record<ContextDoctorCase, { readonly status: string; readonly exit: number }>>;

function contextInventoryForDoctor(): unknown {
  const eq = (binding: string) => ({ op: 'eq', binding });
  const terms = [eq('organization'), eq('subject'), { op: 'memberOf', binding: 'accounts' }];
  const protectedTable = (name: string, bindings: unknown, predicate: unknown) => ({ schema: 'context_fixture', name,
    scope: 'protected', forceRls: true, bindings, policy: { profile: 'pg18-context-v2', command: 'all', mode: 'permissive',
      roles: ['fixture_app'], using: predicate, withCheck: predicate } });
  const bind = (dimension: string, column: string, columnType: string) => ({ dimension, column, columnType, requireNotNull: true });
  return { version: 2, dimensions: {
    organization: { settingKey: 'app.tenant_id', type: 'uuid' }, subject: { settingKey: 'app.user_id', type: 'uuid' },
    accounts: { settingKey: 'app.account_scope', type: 'uuid[]' }, organization_text: { settingKey: 'app.organization_text', type: 'text' },
  }, runtimeRole: 'fixture_app', schemas: ['context_fixture'], emptyIntent: false, tables: [
    protectedTable('organization_text', { organization: bind('organization_text', 'organization_id', 'text') }, eq('organization')),
    protectedTable('organizations', { organization: bind('organization', 'organization_id', 'uuid') }, eq('organization')),
    // Principal-only is protected; no fabricated tenant binding or shared scope.
    protectedTable('identities', { subject: bind('subject', 'user_id', 'uuid') }, eq('subject')),
    ...['accounts', 'children'].map(name => protectedTable(name, {
      organization: bind('organization', 'organization_id', 'uuid'), subject: bind('subject', 'subject_id', 'uuid'),
      accounts: bind('accounts', 'account_id', 'uuid'),
    }, { op: 'allOf', terms })),
  ] };
}

if (!offlineOnly) test('016 connected V2: two exact lanes, five protected tables and twelve closed counterproofs', async t => {
  await assertExecutionHandoffs();
  assert.ok(Number(process.versions.node.split('.')[0]) >= 26);
  assert.deepEqual([...CONTEXT_DOCTOR_CASES].sort(), Object.keys(CONTEXT_EXPECTATIONS).sort());
  const fixedInventory = contextInventoryForDoctor();
  const staticPath = new URL('../../tests/fixtures/doctor-context-inventory.json', import.meta.url);
  assert.deepEqual(JSON.parse(await readFile(staticPath, 'utf8')) as unknown, fixedInventory);
  let stopReason: string | undefined;
  for (const environment of ['alpine186', 'debian186'] as const) for (const kind of CONTEXT_DOCTOR_CASES) {
    await t.test(`V2 ${environment}/${kind}`, async st => {
      const scope = signalScope(), resources: OwnedResources = { children: 0, observers: 0 };
      let local: LocalDocker | undefined, root: string | undefined, primary: unknown;
      let primaryFailed = false;
      const cleanupErrors: Error[] = [];
      try {
        local = await localDocker(); root = await mkdtemp(join(tmpdir(), 'doctor016-context-'));
        const native = local.docker;
        const guarded: Docker = { call: command => {
          if (command.phase === 'container-remove' || command.phase === 'network-remove') {
            if (resources.children !== 0 || resources.observers !== 0) throw new HarnessError('PG_POOL_RESIDUAL');
          }
          return native.call(command);
        } };
        const fixture = new PostgresFixture(guarded, scope.signal, { environment });
        const cwd = root;
        const result = await executeContextFixture(fixture, 'serial', async ({ fixture: ownedFixture, signal }) => {
          // executeContextFixture has set up, checked the independent ten-row seed
          // and verified its least-privilege runtime pool BEFORE any mutation.
          await ownedFixture.configureContextDoctorCase(kind);
          const endpoint = await ownedFixture.endpoint(), path = join(cwd, 'context-v2.json');
          await writeFile(path, JSON.stringify(fixedInventory));
          const child = await runCli(['doctor', '--inventory', path, '--connection-env', 'OWNED_FIXTURE_PG', '--json'], cwd,
            { endpoint, signal, resources });
          // Values never need to be sent to doctor. Assert absence anyway, along
          // with the real generated password/DSN and existing principal/SQL canaries.
          for (const value of [...Object.values(CONTEXT_IDS), 'org_A', 'org_B', 'app.account_scope', 'app.user_id',
            'organization_id', 'subject_id', 'memberOf', 'bindings', 'context_shadow', 'pg_get_expr']) {
            assert.equal(child.stdout.includes(value), false, 'DOCTOR016_PRIVATE_STDOUT');
            assert.equal(child.stderr.includes(value), false, 'DOCTOR016_PRIVATE_STDERR');
          }
          const expected = CONTEXT_EXPECTATIONS[kind];
          if (expected.exit !== 0 && child.code === 0) stopReason = 'HIGH_CONFORMANT_COUNTERPROOF';
          st.diagnostic(JSON.stringify({ environment, case: kind, expected: expected.status, child: childEvidence(child) }));
          const report = assertJsonReport(child, expected.status === 'unrecognized' ? ['unsupported', 'inconclusive'] : expected.status, expected.exit, 2);
          st.diagnostic(JSON.stringify({ environment, case: kind, schemaVersion: report.schemaVersion, scope: report.scope,
            validatedStatus: report.status, checks: report.checksExecuted, findings: report.findings, limitations: report.limitations }));
          assert.equal(report.command, 'doctor'); assert.deepEqual(report.scope, { schemas: 1, tables: 5 });
          assert.ok(report.checksExecuted.includes('inventory-v2')); assert.equal(report.checksExecuted.includes('inventory-v1'), false);
          assert.ok(report.limitations.includes('CATALOG_ONLY')); assert.ok(report.limitations.includes('NO_ISOLATION_PROOF'));
          if (kind === 'baseline') {
            assert.deepEqual([...report.checksExecuted].sort(), ['inventory-v2', 'catalog-roles', 'catalog-tables', 'catalog-policies', 'catalog-grants'].sort());
            assert.deepEqual(report.findings, []); assert.equal(report.limitations.includes('POLICY_RECOGNITION_PENDING'), false);
            assert.equal(report.limitations.includes('INCOMPLETE_EXECUTION'), false);
            // Same resource, explicit wrong-password negative; no second target
            // or schema per protected table and no mutation reset/replay.
            const failedLogin = await runCli(['doctor', '--inventory', path, '--connection-env', 'OWNED_FIXTURE_PG', '--json'], cwd,
              { endpoint, signal, resources, authentication: 'wrong-password' });
            const failure = assertJsonReport(failedLogin, 'execution-error', 3, 2);
            assert.ok(failure.findings.some(finding => finding.code === 'EXECUTION_FAILED'));
            st.diagnostic(JSON.stringify({ environment, case: kind, invocation: 'wrong-password', child: childEvidence(failedLogin) }));
          } else if (expected.status === 'findings') {
            assert.ok(report.findings.some(finding => finding.code === 'CATALOG_DRIFT'));
          } else {
            assert.ok(report.findings.some(finding => finding.code === 'SURFACE_UNSUPPORTED' || finding.code === 'EVIDENCE_INSUFFICIENT'));
            assert.ok(report.limitations.includes('INCOMPLETE_EXECUTION'));
          }
          assert.equal(resources.children, 0); assert.equal(resources.observers, 0);
        });
        st.diagnostic(JSON.stringify({ environment, case: kind, primary: result.primary ?? null,
          poolCleanupError: result.poolCleanupError ?? null, cleanupError: result.cleanupError ?? null,
          container: result.evidence.container, network: result.evidence.network, runId: result.evidence.run,
          imageId: result.evidence.image.id, host: result.host, cleanup: result.evidence.cleanup }));
        if (result.primary && ['UNTRUSTED_DAEMON', 'UNEXPECTED_IMAGE', 'UNSUPPORTED_LOCAL_DAEMON',
          'UNTRUSTED_DAEMON_SOCKET', 'UNEXPECTED_POSTGRES'].includes(result.primary)) stopReason = 'INFRASTRUCTURE_BLOCKED';
        if (result.poolCleanupError || result.cleanupError) stopReason ??= 'CLEANUP_UNCONFIRMED';
        // Only exact IDs actually acquired by this invocation are queried. No
        // global target/filter or cleanup of guessed/unknown ownership.
        if (result.evidence.container && result.evidence.network) await assertOwnedAbsent(local, result.evidence.container, result.evidence.network);
        assert.equal(result.host.ended, true); assert.equal(result.host.created, result.host.removed);
        assert.equal(result.host.acquired, result.host.released); assert.equal(result.evidence.oracleRows, 10);
        assert.equal(result.evidence.cleanup.containerAbsent, true); assert.equal(result.evidence.cleanup.networkAbsent, true);
        assert.equal(result.ok, true, 'DOCTOR016_CASE_OR_CLEANUP_FAILED');
      } catch (error) { primary = error; primaryFailed = true; }
      if (root) {
        try { await rm(root, { recursive: true, force: false }); await assert.rejects(lstat(root), { code: 'ENOENT' }); }
        catch { cleanupErrors.push(new Error('DOCTOR016_TMP_CLEANUP_FAILED')); }
      }
      if (local) {
        try { await local.dispose(); } catch { cleanupErrors.push(new Error('DOCTOR016_DOCKER_TMP_CLEANUP_FAILED')); }
      }
      scope.dispose();
      if (scope.received()) stopReason ??= 'RUN_CANCELLED';
      if (cleanupErrors.length) throw new AggregateError(primaryFailed ? [primary, ...cleanupErrors] : cleanupErrors, 'DOCTOR016_CLEANUP_FAILED');
      if (primaryFailed) throw primary;
    });
    if (stopReason) throw new Error(`DOCTOR016_STOP_${stopReason}`);
  }
  t.diagnostic('V2_CATALOG_CONTRACT_ONLY: no product-query trace/custom-function execution proof without a closed observation seam');
});
