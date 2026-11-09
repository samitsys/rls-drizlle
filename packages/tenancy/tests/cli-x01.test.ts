import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import crypto, { createHash } from 'node:crypto';
import type { BinaryToTextEncoding } from 'node:crypto';
import { constants } from 'node:fs';
import fs, { chmod, link, lstat, mkdir, mkdtemp, readFile, readdir, readlink, realpath,
  rm, symlink, writeFile } from 'node:fs/promises';
import { syncBuiltinESMExports } from 'node:module';
import { Socket } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { mock, test } from 'node:test';
import type { TestContext } from 'node:test';
import { parseCliArgv } from '../src/cli/argv.js';
import { runCli as sourceRunCli } from '../src/cli/index.js';

// Independent black-box oracle: no artifact renderer, session, catalog or matcher
// import. SQL fixtures are handwritten from design019 §4, never captured from init.
// Connected semantics and post-auth cancellation belong to cli-x01.integration.
type Output = Awaited<ReturnType<typeof sourceRunCli>>;
type Command = 'init' | 'check' | 'probe' | 'indexes' | 'batch';
type JsonObject = Record<string, unknown>;
const commands: readonly Command[] = ['init', 'check', 'probe', 'indexes', 'batch'];
const artifacts = ['rls.sql', 'rls.manifest.json'] as const;
const rootKeys = ['schemaVersion', 'command', 'status', 'scope', 'checksExecuted',
  'findings', 'limitations', 'summary', 'details'];
const findingCodes = ['ARGV_INVALID', 'INVENTORY_INVALID', 'CATALOG_DRIFT', 'EXECUTION_FAILED',
  'EVIDENCE_INSUFFICIENT', 'SURFACE_UNSUPPORTED', 'CANCELLED', 'ARTIFACT_MISMATCH',
  'DESTINATION_CONFLICT', 'PROBE_LEAK', 'PROBE_ORACLE_MISMATCH', 'CONTEXT_PREEXISTING',
  'ACK_INVALID', 'DEADLINE_EXCEEDED', 'CLEANUP_FAILED', 'PARTIAL_WRITE'];
const checkCodes = ['inventory-v1', 'inventory-v2', 'catalog-roles', 'catalog-tables',
  'catalog-policies', 'catalog-grants', 'artifact-plan', 'artifact-write', 'artifact-check',
  'probe-preflight', 'probe-missing', 'probe-a', 'probe-b', 'probe-missing-after',
  'catalog-indexes', 'batch-dispatch'];
const limitationCodes = ['INVENTORY_ONLY', 'DECLARED_SCHEMAS_ONLY', 'CATALOG_ONLY',
  'NO_ISOLATION_PROOF', 'POLICY_RECOGNITION_PENDING', 'INCOMPLETE_EXECUTION',
  'OFFLINE_ARTIFACTS_ONLY', 'KNOWN_ROWS_READ_ONLY', 'OPERATOR_AUTH_NOT_VERIFIED',
  'INDEX_ADVISORY_ONLY', 'NO_CONCURRENT_ADMIN_CHANGES', 'NON_ATOMIC_FILE_PAIR'];

async function runCli(...args: Parameters<typeof sourceRunCli>): Promise<Output> {
  // Every case in this file is offline/prevalidated. Guard the actual Node socket
  // boundary, not a fake pg client. A caught connection attempt still fails here.
  let attempts = 0;
  const guard = mock.method(Socket.prototype, 'connect', () => {
    attempts++; throw new Error('X01_UNIT_NETWORK_FORBIDDEN');
  });
  try { return await sourceRunCli(...args); }
  finally { guard.mock.restore(); assert.equal(attempts, 0, 'zero TCP/IPC connect attempts'); }
}

async function noSelectedEnvLookup<T>(action: () => Promise<T>): Promise<T> {
  const original = process.env, reads: string[] = [];
  process.env = new Proxy(original, { get(target, key) {
    if (typeof key === 'string' && key.startsWith('X01_')) reads.push(key);
    return Reflect.get(target, key) as unknown;
  } });
  try { return await action(); }
  finally { process.env = original; assert.deepEqual(reads, [], 'invalid document precedes credential lookup'); }
}

async function fsMocks<T>(t: TestContext, install: () => void, action: () => Promise<T>): Promise<T> {
  // Public Node26 builtins only. Propagate changed CJS/default properties to ESM
  // named bindings; restore both in finally. No product fault flag/private import.
  try { install(); syncBuiltinESMExports(); return await action(); }
  finally { t.mock.restoreAll(); syncBuiltinESMExports(); }
}

function object(value: unknown): JsonObject {
  assert.ok(typeof value === 'object' && value !== null && !Array.isArray(value));
  return value as JsonObject;
}
function array(value: unknown): unknown[] { assert.ok(Array.isArray(value)); return value; }
function keys(value: JsonObject, expected: readonly string[]): void {
  assert.deepEqual(Object.keys(value).sort(), [...expected].sort());
}
function integer(value: unknown, limit = Number.MAX_SAFE_INTEGER): void {
  assert.ok(typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value < limit);
}
function codes(value: unknown, allowed: readonly string[]): void {
  for (const code of array(value)) assert.ok(typeof code === 'string' && allowed.includes(code));
}
function findings(value: unknown, tables: number): void {
  for (const item of array(value)) {
    const finding = object(item);
    assert.ok(typeof finding.code === 'string' && findingCodes.includes(finding.code));
    assert.ok(Object.keys(finding).every(key => ['code', 'tableIndex', 'caseIndex', 'targetIndex'].includes(key)));
    if ('tableIndex' in finding) integer(finding.tableIndex, tables);
    if ('caseIndex' in finding) integer(finding.caseIndex, 16);
    if ('targetIndex' in finding) integer(finding.targetIndex, 16);
  }
}
function report(output: Output, command: Command, exit: number): JsonObject {
  assert.equal(output.exitCode, exit);
  assert.equal(output.stdout.endsWith('\n'), true);
  assert.equal(output.stdout.split('\n').length, 2, 'single JSON object plus LF');
  const value = object(JSON.parse(output.stdout) as unknown);
  keys(value, rootKeys);
  assert.equal(value.schemaVersion, 3);
  assert.equal(value.command, command);
  const status = ['conformant', 'findings', 'usage-error', 'execution-error',
    'unsupported', 'cancelled', 'partial'][exit];
  if (exit === 4) assert.ok(value.status === 'unsupported' || value.status === 'inconclusive');
  else assert.equal(value.status, status);
  if (exit === 6) assert.ok(command === 'init' || command === 'batch');
  const scope = object(value.scope); keys(scope, ['schemas', 'tables']);
  integer(scope.schemas); integer(scope.tables);
  codes(value.checksExecuted, checkCodes); codes(value.limitations, limitationCodes);
  findings(value.findings, scope.tables as number);
  assert.equal(typeof value.summary, 'string');
  assert.equal(output.stderr.length === 0, exit === 0);
  if (exit !== 0) assert.match(output.stderr, /^[a-z-]+: [A-Z_, 0-9]+\n$/);
  const details = object(value.details);
  if (command === 'init') {
    keys(details, ['mode', 'files', 'cleanup']);
    assert.ok(details.mode === 'dry-run' || details.mode === 'write');
    assert.ok(details.cleanup === 'complete' || details.cleanup === 'failed');
    const files = array(details.files);
    assert.equal(files.length, 2);
    for (const [index, item] of files.entries()) {
      const file = object(item); keys(file, ['artifact', 'state']);
      assert.equal(file.artifact, index === 0 ? 'sql' : 'manifest');
      assert.ok(['planned', 'unchanged', 'written', 'failed', 'not-attempted'].includes(String(file.state)));
    }
  } else if (command === 'check') {
    keys(details, ['artifacts']);
    const files = array(details.artifacts);
    assert.ok(files.length === 0 || files.length === 2);
    for (const [index, item] of files.entries()) {
      const file = object(item); keys(file, ['artifact', 'state']);
      assert.equal(file.artifact, index === 0 ? 'sql' : 'manifest');
      assert.ok(['match', 'missing', 'mismatch'].includes(String(file.state)));
    }
  } else if (command === 'probe') {
    keys(details, ['cases']);
    for (const item of array(details.cases)) {
      const entry = object(item); keys(entry, ['caseIndex', 'tableIndex', 'status', 'checksExecuted', 'findings']);
      integer(entry.caseIndex, 16); integer(entry.tableIndex, scope.tables as number);
      codes(entry.checksExecuted, checkCodes); findings(entry.findings, scope.tables as number);
      assert.ok(['conformant', 'findings', 'usage-error', 'execution-error', 'unsupported',
        'inconclusive', 'cancelled'].includes(String(entry.status)));
    }
  } else if (command === 'indexes') {
    keys(details, ['observations', 'recommendations']);
    for (const item of array(details.observations)) {
      const entry = object(item);
      keys(entry, ['tableIndex', 'bindingIndex', 'indexOrdinal', 'valid', 'ready', 'live',
        'method', 'leading', 'partial', 'expression']);
      integer(entry.tableIndex, scope.tables as number); integer(entry.bindingIndex, 16);
      integer(entry.indexOrdinal, 4096);
      for (const key of ['valid', 'ready', 'live', 'leading', 'partial', 'expression']) assert.equal(typeof entry[key], 'boolean');
      assert.ok(entry.method === 'btree' || entry.method === 'other');
    }
    for (const item of array(details.recommendations)) {
      const entry = object(item); keys(entry, ['tableIndex', 'bindingIndex', 'code']);
      integer(entry.tableIndex, scope.tables as number); integer(entry.bindingIndex, 16);
      assert.equal(entry.code, 'REVIEW_LEADING_INDEX');
    }
  } else {
    keys(details, ['targets', 'stopReason', 'cleanup']);
    assert.ok(['none', 'deadline', 'cancelled'].includes(String(details.stopReason)));
    assert.ok(details.cleanup === 'complete' || details.cleanup === 'failed');
    for (const [index, item] of array(details.targets).entries()) {
      const target = object(item); keys(target, ['targetIndex', 'command', 'state', 'exitCode', 'report']);
      assert.equal(target.targetIndex, index);
      assert.ok(['doctor', 'probe', 'indexes'].includes(String(target.command)));
      assert.ok(['completed', 'interrupted', 'not-started'].includes(String(target.state)));
      if (target.state === 'not-started') { assert.equal(target.exitCode, null); assert.equal(target.report, null); }
      else { integer(target.exitCode, 6); object(target.report); }
    }
    for (const item of array(value.findings)) {
      assert.ok(Object.keys(object(item)).every(key => key === 'code' || key === 'targetIndex'));
    }
  }
  return value;
}
function privateOutput(output: Output, secrets: readonly string[]): void {
  for (const secret of secrets) {
    assert.equal(output.stdout.includes(secret), false, 'stdout must not disclose input');
    assert.equal(output.stderr.includes(secret), false, 'stderr must not disclose input');
  }
}
function fixture(name: string): URL {
  const base = import.meta.url.endsWith('.ts') ? './fixtures/' : '../../tests/fixtures/';
  return new URL(`${base}cli-x01-${name}`, import.meta.url);
}
async function jsonFixture(name: string): Promise<JsonObject> {
  return object(JSON.parse(await readFile(fixture(name), 'utf8')) as unknown);
}
function canonical(value: unknown): string {
  // Independent serializer, not imported from the product. Array order is intent.
  const sorted = (item: unknown): unknown => {
    if (Array.isArray(item)) return item.map(sorted);
    if (typeof item !== 'object' || item === null) return item;
    return Object.fromEntries(Object.keys(item).sort().map(key => [key, sorted(Reflect.get(item, key) as unknown)]));
  };
  return `${JSON.stringify(sorted(value), null, 2)}\n`;
}
function sha(value: string | Buffer): string { return createHash('sha256').update(value).digest('hex'); }
async function sandbox<T>(action: (root: string) => Promise<T>): Promise<T> {
  // realpath removes macOS /var -> /private/var alias before testing ancestors.
  const root = await mkdtemp(join(await realpath(tmpdir()), 'tenancy-x01-unit-'));
  try { return await action(root); }
  finally {
    await rm(root, { recursive: true, force: true });
    await assert.rejects(lstat(root), { code: 'ENOENT' });
  }
}
async function put(root: string, name: string, value: unknown): Promise<string> {
  const path = join(root, name);
  await writeFile(path, `${JSON.stringify(value)}\n`, { mode: 0o600 });
  return path;
}
async function setup(root: string, version = 1): Promise<{ inventory: string; out: string }> {
  const inventory = await put(root, 'inventory.json', await jsonFixture(`inventory-v${version}.json`));
  const out = join(root, 'out'); await mkdir(out, { mode: 0o700 });
  return { inventory, out };
}
function init(inventory: string, out: string, ...flags: string[]): string[] {
  return ['init', '--inventory', inventory, '--out-dir', out, ...flags, '--json'];
}
function check(inventory: string, out: string): string[] {
  return ['check', '--inventory', inventory, '--artifacts-dir', out, '--json'];
}
async function snapshot(root: string): Promise<unknown> {
  const stat = await lstat(root, { bigint: true });
  const metadata = { mode: String(stat.mode), inode: String(stat.ino), nlink: String(stat.nlink),
    size: String(stat.size), mtime: String(stat.mtimeNs), ctime: String(stat.ctimeNs) };
  if (stat.isSymbolicLink()) return { ...metadata, link: await readlink(root) };
  if (stat.isDirectory()) {
    const entries: unknown[] = [];
    for (const name of (await readdir(root)).sort()) entries.push([name, await snapshot(join(root, name))]);
    return { ...metadata, entries };
  }
  return stat.isFile() ? { ...metadata, bytes: (await readFile(root)).toString('hex') } : metadata;
}
async function environment<T>(values: Readonly<Record<string, string | undefined>>, action: () => Promise<T>): Promise<T> {
  const saved = Object.fromEntries(Object.keys(values).map(key => [key, process.env[key]]));
  try {
    for (const [key, value] of Object.entries(values)) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
    return await action();
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
}
function noConnectedChecks(value: JsonObject): void {
  assert.ok(array(value.checksExecuted).every(code => typeof code === 'string'
    && !code.startsWith('catalog-') && !code.startsWith('probe-')));
}
function firstTable(value: JsonObject): JsonObject { return object(array(value.tables)[0]); }
function firstCase(value: JsonObject): JsonObject { return object(array(value.cases)[0]); }
function files(value: JsonObject): unknown[] { return array(object(value.details).files).map(item => object(item).state); }

test('X01 AC1/2 exact new argv, order-free flags, explicit consent and textual help', async () => {
  const valid: Record<Command, string[]> = {
    init: ['--inventory', 'intent.json', '--out-dir', 'output', '--dry-run', '--overwrite'],
    check: ['--inventory', 'intent.json', '--artifacts-dir', 'output'],
    probe: ['--inventory', 'intent.json', '--probe-plan', 'private.json', '--connection-env', 'X01_TARGET_A'],
    indexes: ['--inventory', 'intent.json', '--connection-env', 'X01_TARGET_A'],
    batch: ['--batch', 'batch.json'],
  };
  for (const command of commands) {
    for (const argv of [[command, ...valid[command], '--json'], ['--json', ...valid[command], command]]) {
      const before = [...argv], parsed = parseCliArgv(argv);
      assert.ok(parsed.ok && parsed.kind === 'command');
      assert.equal(parsed.args.command, command); assert.equal(parsed.args.json, true);
      assert.deepEqual(argv, before);
    }
    for (const argv of [['help', command], [command, '--help'], [command, '--json', '--help']]) {
      const output = await runCli(argv);
      assert.equal(output.exitCode, 0); assert.equal(output.stderr, '');
      assert.match(output.stdout, /^Usage:\n/); assert.ok(output.stdout.includes(command));
      assert.throws(() => JSON.parse(output.stdout));
    }
    for (const flag of ['--json', '--help', ...valid[command].filter(value => value.startsWith('--'))]) {
      const takesValue = !['--json', '--help', '--dry-run', '--overwrite'].includes(flag);
      const parsed = parseCliArgv([command, flag, ...(takesValue ? ['same'] : []),
        flag, ...(takesValue ? ['same'] : []), '--help']);
      assert.equal(parsed.ok, false, `${command} ${flag} duplicate remains invalid with help`);
    }
  }
  const help = await runCli(['help']);
  for (const command of [...commands, 'inventory', 'doctor']) assert.ok(help.stdout.includes(command));
  for (const command of ['inventory', 'doctor']) {
    const help = await runCli([command, '--help']);
    assert.equal(help.stdout, `Usage:\n${command === 'inventory'
      ? '  inventory --inventory PATH [--json]' : '  doctor --inventory PATH --connection-env NAME [--json]'}\n  help [inventory|doctor]\n  --help\n\nFlags are strict and may appear before or after the command. No DSN in argv.\nNAME selects an environment variable explicitly; no DATABASE_URL fallback or .env loading.\nInventory validation recognizes no catalog policy. Doctor is read-only catalog inspection.\nConformance is limited to declared checks, not proof of tenant isolation.\n`);
  }
});

test('X01 AC2 cross-command flags, extras, controls, assignment and DSNs cannot hide behind help', async () => {
  const allowed: Record<Command, readonly string[]> = {
    init: ['--inventory', '--out-dir', '--dry-run', '--overwrite'],
    check: ['--inventory', '--artifacts-dir'],
    probe: ['--inventory', '--probe-plan', '--connection-env'],
    indexes: ['--inventory', '--connection-env'], batch: ['--batch'],
  };
  for (const command of commands) {
    for (const flag of ['--inventory', '--out-dir', '--dry-run', '--overwrite', '--artifacts-dir',
      '--probe-plan', '--connection-env', '--batch', '--unknown', '--json=true', '--out-dir=output', '-h', '--']) {
      if (!allowed[command].includes(flag)) assert.equal(parseCliArgv([command, flag, '--help']).ok, false);
    }
    for (const argv of [[command, 'extra', '--help'], [command, command, '--help'],
      [command, '--inventory', '--json'], [command, '--connection-env', '$X01_TARGET_A', '--help']]) {
      assert.equal(parseCliArgv(argv).ok, false);
    }
    for (const secret of ['postgresql://synthetic:CANARY_PASSWORD@invalid/db', 'password=CANARY_PASSWORD',
      'host=invalid user=CANARY_USER', 'mysql://CANARY_PASSWORD@invalid/db']) {
      const output = await runCli([command, '--help', secret, '--json']);
      report(output, command, 2); privateOutput(output, [secret, 'CANARY_PASSWORD', 'CANARY_USER']);
    }
    for (const code of [...Array.from({ length: 32 }, (_, index) => index), 127]) {
      assert.equal(parseCliArgv([command, '--inventory', `before${String.fromCharCode(code)}after`, '--help']).ok, false);
    }
  }
  const old = object(JSON.parse((await runCli(['unknown', '--json'])).stdout) as unknown);
  assert.equal(old.schemaVersion, 1); assert.equal(old.command, null);
});

test('X01 AC1 old inventory schemas1/2 remain exact and offline', async () => sandbox(async root => {
  for (const version of [1, 2]) {
    const inventory = await put(root, `inventory-${version}.json`, await jsonFixture(`inventory-v${version}.json`));
    const output = await runCli(['inventory', '--inventory', inventory, '--json']);
    assert.equal(output.exitCode, 0); assert.equal(output.stderr, '');
    assert.deepEqual(JSON.parse(output.stdout) as unknown, { schemaVersion: version, command: 'inventory',
      status: 'conformant', scope: { schemas: 1, tables: version === 1 ? 2 : 1 },
      checksExecuted: [`inventory-v${version}`], findings: [], limitations: ['DECLARED_SCHEMAS_ONLY',
        'NO_ISOLATION_PROOF', 'INVENTORY_ONLY', 'POLICY_RECOGNITION_PENDING'],
      summary: 'Declared checks conform; this is not proof of tenant isolation.' });
  }
}));

test('X01 AC2 malformed/duplicate/escaped/unknown inventory and UTF-8/2MiB limits never publish', async () => sandbox(async root => {
  const { inventory, out } = await setup(root);
  const source = JSON.stringify(await jsonFixture('inventory-v1.json'));
  const invalid: (string | Buffer)[] = ['', '{}', 'null', '[]', 'export default {}', '\uFEFF{}',
    source.replace('"version":1', '"version":1,"vers\\u0069on":1'),
    source.replace('"scope":"tenant"', '"scope":"shared","scope":"tenant"'),
    source.replace('"version":1', '"version":3'), source.replace('"version":1', '"__proto__":{},"version":1'),
    source.replace('"version":1', '"callback":"CANARY_CALLBACK","version":1'),
    Buffer.from([0xc3, 0x28]), `${source}${' '.repeat(2 * 1024 * 1024)}`];
  for (const value of invalid) {
    await writeFile(inventory, value);
    const before = await snapshot(out);
    for (const argv of [init(inventory, out), check(inventory, out)]) {
      const output = await runCli(argv); noConnectedChecks(report(output, argv[0] as Command, 2));
      privateOutput(output, ['CANARY_CALLBACK', inventory, out]);
      assert.deepEqual(await snapshot(out), before);
    }
  }
}));

for (const version of [1, 2]) {
  test(`X01 AC3/5 V${version} independent golden SQL and canonical manifest, no inferred hashes`, async () => sandbox(async root => {
    const { inventory, out } = await setup(root, version);
    const output = await runCli(init(inventory, out)), value = report(output, 'init', 0);
    assert.deepEqual(files(value), ['written', 'written']);
    assert.equal(object(value.details).cleanup, 'complete');
    assert.ok(array(value.limitations).includes('OFFLINE_ARTIFACTS_ONLY'));
    assert.ok(array(value.limitations).includes('NON_ATOMIC_FILE_PAIR'));
    noConnectedChecks(value);
    privateOutput(output, [inventory, out, 'CREATE POLICY', 'cli_x01_runtime', 'shared_reference']);
    const sql = await readFile(join(out, artifacts[0]));
    assert.deepEqual(sql, await readFile(fixture(`v${version}.sql`)), 'handwritten oracle, not a product roundtrip');
    const intention = await jsonFixture(`inventory-v${version}.json`);
    const expected = { version: 1, profile: 'x01-security-v1', inventoryVersion: version,
      inventory: intention, inventorySha256: sha(canonical(intention)),
      sql: { file: 'rls.sql', sha256: sha(sql) }, defaults: 'none', grants: 'protected-crud' };
    assert.equal(await readFile(join(out, artifacts[1]), 'utf8'), canonical(expected));
    assert.deepEqual((await readdir(out)).sort(), [...artifacts].sort(), 'no staging residue');
    for (const name of artifacts) {
      const stat = await lstat(join(out, name));
      assert.equal(stat.isFile(), true); assert.equal(stat.nlink, 1);
      if (process.platform !== 'win32') assert.equal(stat.mode & 0o777, 0o600);
    }
    const before = await snapshot(out);
    const checked = report(await runCli(check(inventory, out)), 'check', 0);
    assert.deepEqual(array(object(checked.details).artifacts).map(item => object(item).state), ['match', 'match']);
    assert.deepEqual(await snapshot(out), before);
    // Independent determinism: a second directory and reversed object key insertion
    // order must yield the exact same bytes, including embedded canonical intent.
    const reordered = object(JSON.parse(canonical(intention)) as unknown);
    const reorderedPath = await put(root, 'reordered.json', reordered), second = join(root, 'second');
    await mkdir(second); report(await runCli(init(reorderedPath, second)), 'init', 0);
    for (const name of artifacts) assert.deepEqual(await readFile(join(second, name)), await readFile(join(out, name)));
  }));

  test(`X01 AC3/4 V${version} preview planned/unchanged never creates staging or touches metadata`, async () => sandbox(async root => {
    const { inventory, out } = await setup(root, version), before = await snapshot(root);
    const preview = report(await runCli(init(inventory, out, '--dry-run')), 'init', 0);
    assert.equal(object(preview.details).mode, 'dry-run'); assert.deepEqual(files(preview), ['planned', 'planned']);
    assert.deepEqual(await snapshot(root), before);
    report(await runCli(init(inventory, out)), 'init', 0);
    const written = await snapshot(root);
    assert.deepEqual(files(report(await runCli(init(inventory, out, '--overwrite', '--dry-run')), 'init', 0)),
      ['unchanged', 'unchanged']);
    assert.deepEqual(await snapshot(root), written);
    assert.deepEqual(files(report(await runCli(init(inventory, out, '--overwrite')), 'init', 0)), ['unchanged', 'unchanged']);
    assert.deepEqual(await snapshot(root), written);
  }));
}

test('X01 AC3 quoted names, UTF-8 63-byte boundary, UUID cast and explicit force/not-null intent', async () => sandbox(async root => {
  const { inventory, out } = await setup(root), value = await jsonFixture('inventory-v1.json');
  const schema = `${'é'.repeat(30)}x"x`, name = 'Items "quoted"', role = 'Runtime "quoted"';
  assert.equal(Buffer.byteLength(schema), 63);
  value.schemas = [schema]; value.runtimeRole = role; value.tenantIdType = 'uuid';
  value.tables = [{ ...firstTable(value), schema, name, tenantColumn: 'Tenant ID', tenantColumnType: 'uuid',
    forceRls: false, requireNotNull: false }];
  await put(root, 'inventory.json', value);
  report(await runCli(init(inventory, out)), 'init', 0);
  const sql = await readFile(join(out, artifacts[0]), 'utf8');
  assert.ok(sql.includes(`"${schema.replaceAll('"', '""')}"."Items ""quoted"""`));
  assert.ok(sql.includes('TO "Runtime ""quoted"""'));
  assert.ok(sql.includes('"Tenant ID" OPERATOR(pg_catalog.=)'));
  assert.ok(sql.includes('::pg_catalog.uuid'));
  assert.equal(sql.includes('FORCE ROW LEVEL SECURITY'), false); assert.equal(sql.includes('SET NOT NULL'), false);
  assert.ok(sql.includes(`"rls_x01_${sha(canonical([schema, name])).slice(0, 24)}"`));
  // Policy digest uses canonical JSON bytes, including the specified final LF.
  const tooLong = { ...value, runtimeRole: `${'é'.repeat(31)}xx` };
  await put(root, 'too-long.json', tooLong);
  report(await runCli(init(join(root, 'too-long.json'), out, '--overwrite')), 'init', 2);
}));

test('X01 AC3 unsupported slots/custom/allOf4 and shared-only/empty intent remain4 without writes', async () => sandbox(async root => {
  const { inventory, out } = await setup(root);
  const v1 = await jsonFixture('inventory-v1.json'), v2 = await jsonFixture('inventory-v2.json');
  const four = structuredClone(v2), table = firstTable(four);
  object(four.dimensions).fourth = { settingKey: 'app.extra_id', type: 'uuid' };
  object(table.bindings).fourth = { dimension: 'fourth', column: 'extra_id', columnType: 'uuid', requireNotNull: true };
  for (const clause of ['using', 'withCheck']) {
    array(object(object(table.policy)[clause]).terms).push({ op: 'eq', binding: 'fourth' });
  }
  const reordered = structuredClone(v2);
  array(object(object(firstTable(reordered).policy).withCheck).terms).reverse();
  const unsupported = [
    { ...v1, tables: [{ ...firstTable(v1), policyProfile: 'custom-function-profile' }] },
    { ...v1, settingKey: 'app.unobserved_slot' },
    { ...v1, tables: [{ ...firstTable(v1), tenantColumn: 'unobserved_column' }] },
    { ...v2, tables: [{ ...firstTable(v2), bindings: { ...object(firstTable(v2).bindings),
      subject: { ...object(object(firstTable(v2).bindings).subject), column: 'unrecognized-hyphen' } } }] },
    four, reordered,
    { ...v1, tables: [array(v1.tables)[1]] }, { ...v1, tables: [], emptyIntent: true },
  ];
  for (const value of unsupported) {
    await put(root, 'inventory.json', value); const before = await snapshot(out);
    noConnectedChecks(report(await runCli(init(inventory, out)), 'init', 4));
    assert.deepEqual(await snapshot(out), before);
  }
}));

test('X01 AC4 default refuses the entire pair if either existing file is identical or different', async () => sandbox(async root => {
  const { inventory, out } = await setup(root);
  for (const name of artifacts) {
    for (const contents of ['USER_OWNED_CONTENT', '']) {
      await writeFile(join(out, name), contents, { mode: 0o600 }); const before = await snapshot(out);
      for (const flags of [[], ['--dry-run']]) {
        const output = await runCli(init(inventory, out, ...flags));
        const value = report(output, 'init', 2);
        assert.ok(array(value.findings).some(item => object(item).code === 'DESTINATION_CONFLICT'));
        assert.deepEqual(await snapshot(out), before);
      }
      await rm(join(out, name));
    }
  }
  report(await runCli(init(inventory, out)), 'init', 0); const before = await snapshot(out);
  report(await runCli(init(inventory, out)), 'init', 2); assert.deepEqual(await snapshot(out), before);
}));

test('X01 AC4 overwrite is explicit, replacement not in-place, and never sweeps user temporary files', async () => sandbox(async root => {
  const { inventory, out } = await setup(root);
  await writeFile(join(out, artifacts[0]), 'USER_SQL', { mode: 0o600 });
  await writeFile(join(out, artifacts[1]), 'USER_MANIFEST', { mode: 0o600 });
  const ownedByUser = join(out, '.x01-user-staging'); await mkdir(ownedByUser);
  await writeFile(join(ownedByUser, 'KEEP'), 'USER_TEMP_CONTENT');
  const original = await Promise.all(artifacts.map(name => lstat(join(out, name))));
  const userBefore = await snapshot(ownedByUser);
  const previewBefore = await snapshot(out);
  assert.deepEqual(files(report(await runCli(init(inventory, out, '--overwrite', '--dry-run')), 'init', 0)), ['planned', 'planned']);
  assert.deepEqual(await snapshot(out), previewBefore);
  report(await runCli(init(inventory, out, '--overwrite')), 'init', 0);
  for (const [index, name] of artifacts.entries()) assert.notEqual((await lstat(join(out, name))).ino, original[index]?.ino);
  assert.deepEqual(await snapshot(ownedByUser), userBefore);
  assert.deepEqual((await readdir(out)).sort(), [...artifacts, '.x01-user-staging'].sort());
  report(await runCli(check(inventory, out)), 'check', 0);
}));

test('X01 AC4 absent output directory is not created, including dry-run', async () => sandbox(async root => {
  const { inventory } = await setup(root), absent = join(root, 'missing', 'child'), before = await snapshot(root);
  for (const flags of [[], ['--dry-run'], ['--overwrite', '--dry-run']]) {
    const output = await runCli(init(inventory, absent, ...flags));
    assert.notEqual(output.exitCode, 0); assert.notEqual(output.exitCode, 6);
    report(output, 'init', output.exitCode);
    assert.deepEqual(await snapshot(root), before);
  }
}));

test('X01 AC4 symlink destinations/ancestors, hardlinks, directories and input collision preserve user data',
  { skip: process.platform === 'win32' }, async () => sandbox(async root => {
    const { inventory, out } = await setup(root), victim = join(root, 'victim');
    await writeFile(victim, 'USER_VICTIM');
    for (const name of artifacts) {
      for (const kind of ['symlink', 'hardlink', 'directory']) {
        const path = join(out, name);
        if (kind === 'symlink') await symlink(victim, path);
        else if (kind === 'hardlink') await link(victim, path); else await mkdir(path);
        const before = await snapshot(root);
        for (const flags of [[], ['--overwrite'], ['--overwrite', '--dry-run']]) {
          const output = await runCli(init(inventory, out, ...flags));
          assert.notEqual(output.exitCode, 0); assert.notEqual(output.exitCode, 6);
          report(output, 'init', output.exitCode); assert.deepEqual(await snapshot(root), before);
        }
        await rm(path, { recursive: kind === 'directory' });
      }
    }
    const alias = join(root, 'alias'); await symlink(root, alias);
    for (const destination of [join(alias, 'out'), join(root, 'out-link')]) {
      if (destination.endsWith('out-link')) await symlink(out, destination);
      const before = await snapshot(root), output = await runCli(init(inventory, destination, '--overwrite'));
      assert.notEqual(output.exitCode, 0); report(output, 'init', output.exitCode);
      assert.deepEqual(await snapshot(root), before);
    }
    for (const name of artifacts) {
      const path = join(out, name); await writeFile(path, await readFile(inventory));
      const before = await snapshot(root), output = await runCli(init(path, out, '--overwrite'));
      assert.notEqual(output.exitCode, 0); assert.notEqual(output.exitCode, 6);
      report(output, 'init', output.exitCode); assert.deepEqual(await snapshot(root), before);
      await rm(path);
      await link(inventory, path); const linkedBefore = await snapshot(root);
      const linkedOutput = await runCli(init(inventory, out, '--overwrite'));
      assert.notEqual(linkedOutput.exitCode, 0); assert.deepEqual(await snapshot(root), linkedBefore); await rm(path);
    }
    assert.equal(await readFile(victim, 'utf8'), 'USER_VICTIM');
  }));

test('X01 AC2/4 FIFO inputs and destinations are rejected without blocking or opening a writer',
  { skip: process.platform === 'win32', timeout: 5000 }, async () => sandbox(async root => {
    const { inventory, out } = await setup(root), fifo = join(root, 'input.fifo');
    execFileSync('/usr/bin/mkfifo', [fifo], { cwd: root, timeout: 1000, stdio: 'ignore' });
    const invalidInput = await runCli(init(fifo, out)); report(invalidInput, 'init', 2);
    assert.deepEqual(await readdir(out), []);
    for (const name of artifacts) {
      const path = join(out, name);
      execFileSync('/usr/bin/mkfifo', [path], { cwd: root, timeout: 1000, stdio: 'ignore' });
      for (const flags of [[], ['--overwrite'], ['--dry-run']]) {
        const output = await runCli(init(inventory, out, ...flags)); assert.notEqual(output.exitCode, 0);
        report(output, 'init', output.exitCode); assert.equal((await lstat(path)).isFIFO(), true);
        assert.deepEqual(await readdir(out), [name]);
      }
      await rm(path);
    }
  }));

test('X01 AC5 check independently rejects altered SQL even with a recomputed declared hash', async () => sandbox(async root => {
  const { inventory, out } = await setup(root); report(await runCli(init(inventory, out)), 'init', 0);
  const path = join(out, artifacts[0]), manifestPath = join(out, artifacts[1]);
  const sql = await readFile(path, 'utf8'), manifest = object(JSON.parse(await readFile(manifestPath, 'utf8')) as unknown);
  const tampered = sql.replace('ENABLE ROW LEVEL SECURITY', 'DISABLE ROW LEVEL SECURITY');
  assert.notEqual(tampered, sql); await writeFile(path, tampered);
  object(manifest.sql).sha256 = sha(tampered); await writeFile(manifestPath, canonical(manifest));
  const before = await snapshot(out), output = await runCli(check(inventory, out));
  const value = report(output, 'check', 1);
  assert.ok(array(value.findings).some(item => object(item).code === 'ARTIFACT_MISMATCH'));
  assert.ok(array(object(value.details).artifacts).some(item => object(item).artifact === 'sql' && object(item).state === 'mismatch'));
  assert.deepEqual(await snapshot(out), before); noConnectedChecks(value);
}));

test('X01 AC5 external intent wins over a self-consistent artifact pair from another intention', async () => sandbox(async root => {
  const { inventory, out } = await setup(root), other = await jsonFixture('inventory-v1.json');
  firstTable(other).forceRls = false;
  const otherPath = await put(root, 'other.json', other);
  report(await runCli(init(otherPath, out)), 'init', 0);
  report(await runCli(check(otherPath, out)), 'check', 0);
  report(await runCli(check(inventory, out)), 'check', 1);
  assert.equal(parseCliArgv(['check', '--artifacts-dir', out, '--json']).ok, false);
}));

test('X01 AC5 missing/trailer/CRLF/manifest metadata changes never normalize into a match', async () => sandbox(async root => {
  const { inventory, out } = await setup(root); report(await runCli(init(inventory, out)), 'init', 0);
  const originals = await Promise.all(artifacts.map(name => readFile(join(out, name), 'utf8')));
  for (const [index, name] of artifacts.entries()) {
    const original = originals[index]; assert.ok(typeof original === 'string');
    for (const changed of [null, `${original}\n`, `${original}-- EXTRA_CANARY\n`, original.replaceAll('\n', '\r\n')]) {
      const path = join(out, name);
      if (changed === null) await rm(path); else await writeFile(path, changed);
      const output = await runCli(check(inventory, out));
      // A trailing SQL comment/CRLF/whitespace is byte mismatch1. An invalid JSON
      // trailer is input2, not a successful comparison or SQL normalization.
      report(output, 'check', index === 1 && changed?.includes('-- EXTRA_CANARY') ? 2 : 1);
      privateOutput(output, ['EXTRA_CANARY']); await writeFile(path, original);
    }
  }
  const manifestPath = join(out, artifacts[1]);
  const manifest = object(JSON.parse(await readFile(manifestPath, 'utf8')) as unknown);
  for (const mutation of [{ ...manifest, defaults: 'tenant' }, { ...manifest, extra: true },
    { ...manifest, inventoryVersion: 2 }]) {
    await writeFile(manifestPath, canonical(mutation)); report(await runCli(check(inventory, out)), 'check', 2);
  }
  await writeFile(manifestPath, canonical({ ...manifest, profile: 'unknown-security-profile' }));
  report(await runCli(check(inventory, out)), 'check', 4);
  await writeFile(manifestPath, canonical(manifest).replace('"version": 1', '"version": 1,"vers\\u0069on": 1'));
  report(await runCli(check(inventory, out)), 'check', 2);
}));

test('X01 AC5 check does not follow artifact links or execute/analyze unrelated files',
  { skip: process.platform === 'win32' }, async () => sandbox(async root => {
    const { inventory, out } = await setup(root); report(await runCli(init(inventory, out)), 'init', 0);
    const extra = join(out, 'unexamined.sql'); await writeFile(extra, 'SELECT CANARY_DO_NOT_EXECUTE;');
    report(await runCli(check(inventory, out)), 'check', 0);
    for (const name of artifacts) {
      const path = join(out, name), original = await readFile(path), victim = join(root, `victim-${name}`);
      await writeFile(victim, original); await rm(path); await symlink(victim, path);
      const before = await snapshot(root), output = await runCli(check(inventory, out));
      assert.notEqual(output.exitCode, 0); report(output, 'check', output.exitCode);
      assert.deepEqual(await snapshot(root), before); await rm(path); await writeFile(path, original, { mode: 0o600 });
    }
    assert.equal(await readFile(extra, 'utf8'), 'SELECT CANARY_DO_NOT_EXECUTE;');
  }));

async function probeInput(root: string, version = 1): Promise<{ inventory: string; plan: string; argv: string[] }> {
  const { inventory } = await setup(root, version);
  const plan = await put(root, 'private-probe.json', await jsonFixture(`probe-v${version}.json`));
  await chmod(plan, 0o600);
  return { inventory, plan, argv: ['probe', '--inventory', inventory, '--probe-plan', plan,
    '--connection-env', 'X01_UNSET_TARGET', '--json'] };
}

test('X01 AC6 probe invalid shape/context/tuples/limits rejects before any catalog check', async () => sandbox(async root => {
  const { plan, argv } = await probeInput(root), valid = await jsonFixture('probe-v1.json'), item = firstCase(valid);
  const cases: unknown[] = [null, [], {}, { ...valid, version: 2 }, { ...valid, extra: 'CANARY_EXTRA' },
    { ...valid, cases: [] }, { ...valid, cases: Array.from({ length: 17 }, () => item) },
    ...[
      { ...item, extra: true }, { ...item, tableIndex: -1 }, { ...item, tableIndex: 0.5 },
      { ...item, tableIndex: 1 }, { ...item, tableIndex: 2 }, { ...item, contextA: {} },
      { ...item, contextA: { tenant: '' } }, { ...item, contextA: { tenant: 'é'.repeat(129) } },
      { ...item, contextA: { tenant: 'A', extra: 'CANARY_CONTEXT' } },
      { ...item, contextA: { tenant: null } }, { ...item, contextA: { tenant: ['A'] } },
      { ...item, expectedA: 'A' }, { ...item, expectedA: [[null]] }, { ...item, expectedA: [['A', 'B']] },
      { ...item, expectedA: [[['A']]] }, { ...item, expectedA: [[1]] },
      { ...item, expectedA: [['é'.repeat(129)]] }, { ...item, expectedA: Array.from({ length: 101 }, () => ['A']) },
    ].map(entry => ({ ...valid, cases: [entry] })), { ...valid, cases: [item, item] }];
  for (const value of cases) {
    await put(root, 'private-probe.json', value); const before = await snapshot(root);
    const output = await noSelectedEnvLookup(() => runCli(argv)); noConnectedChecks(report(output, 'probe', 2));
    privateOutput(output, ['CANARY_EXTRA', 'CANARY_CONTEXT', plan]); assert.deepEqual(await snapshot(root), before);
  }
  const source = JSON.stringify(valid);
  for (const bad of [source.replace('"version":1', '"version":1,"vers\\u0069on":1'),
    source.replace('"tenant":"synthetic-scope-A"', '"tenant":"A","ten\\u0061nt":"synthetic-scope-A"'),
    `${source}${' '.repeat(2 * 1024 * 1024)}`]) {
    await writeFile(plan, bad); noConnectedChecks(report(await runCli(argv), 'probe', 2));
  }
}));

test('X01 AC6 canonical A=B is usage2, including UUID case and UUID-array permutation', async () => sandbox(async root => {
  const { argv } = await probeInput(root, 2), valid = await jsonFixture('probe-v2.json');
  const item = firstCase(valid), a = object(item.contextA);
  a.accounts = ['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'];
  item.contextB = { ...a, organization: String(a.organization).toUpperCase(), accounts: [...array(a.accounts)].reverse() };
  await put(root, 'private-probe.json', valid);
  noConnectedChecks(report(await runCli(argv), 'probe', 2));
  for (const accounts of [[], ['not-uuid'], ['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA'],
    Array.from({ length: 101 }, () => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')]) {
    const next = await jsonFixture('probe-v2.json'); object(firstCase(next).contextA).accounts = accounts;
    await put(root, 'private-probe.json', next); noConnectedChecks(report(await runCli(argv), 'probe', 2));
  }
  const v1 = await jsonFixture('inventory-v1.json'); v1.tenantIdType = 'uuid';
  v1.tables = [{ ...firstTable(v1), tenantColumn: 'Tenant ID', tenantColumnType: 'uuid' }];
  await put(root, 'inventory.json', v1);
  const plan1 = await jsonFixture('probe-v1.json');
  firstCase(plan1).contextA = { tenant: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' };
  firstCase(plan1).contextB = { tenant: 'AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA' };
  firstCase(plan1).expectedA = [['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa']];
  firstCase(plan1).expectedB = [['bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb']];
  await put(root, 'private-probe.json', plan1); noConnectedChecks(report(await runCli(argv), 'probe', 2));
}));

test('X01 AC6 empty/non-disjoint oracle is inconclusive4 before credentials or protected reads', async () => sandbox(async root => {
  const { argv } = await probeInput(root);
  await environment({ X01_UNSET_TARGET: undefined }, async () => {
    for (const expected of [[], [['synthetic-scope-B']], [['synthetic-scope-A'], ['synthetic-scope-B']]]) {
      const value = await jsonFixture('probe-v1.json'); firstCase(value).expectedA = expected;
      await put(root, 'private-probe.json', value); const output = await runCli(argv), reportValue = report(output, 'probe', 4);
      assert.equal(reportValue.status, 'inconclusive'); noConnectedChecks(reportValue);
      privateOutput(output, ['synthetic-scope-A', 'synthetic-scope-B', 'X01_UNSET_TARGET']);
    }
  });
}));

test('X01 AC6 private ProbePlan permissions/hardlinks/symlinks are mandatory on POSIX',
  { skip: process.platform === 'win32' }, async () => sandbox(async root => {
    const { plan, argv } = await probeInput(root);
    for (const mode of [0o604, 0o640, 0o660, 0o666, 0o700 | 0o010]) {
      await chmod(plan, mode); const output = await runCli(argv);
      noConnectedChecks(report(output, 'probe', 2)); assert.equal((await lstat(plan)).mode & 0o777, mode);
    }
    await chmod(plan, 0o600);
    const second = join(root, 'second-link'); await link(plan, second);
    noConnectedChecks(report(await runCli(argv), 'probe', 2)); await rm(second);
    const copy = join(root, 'real-plan'); await writeFile(copy, await readFile(plan), { mode: 0o600 });
    await rm(plan); await symlink(copy, plan); noConnectedChecks(report(await runCli(argv), 'probe', 2));
  }));

test('X01 AC2/6 valid TEXT differs by case and duplicate tuples remain valid input, no implicit ENV fallback', async () => sandbox(async root => {
  const { argv } = await probeInput(root), value = await jsonFixture('probe-v1.json');
  firstCase(value).contextA = { tenant: 'CaseSensitive' }; firstCase(value).contextB = { tenant: 'casesensitive' };
  firstCase(value).expectedA = [['CaseSensitive'], ['CaseSensitive']];
  firstCase(value).expectedB = [['casesensitive'], ['casesensitive']];
  await put(root, 'private-probe.json', value);
  await put(root, '.env', { X01_UNSET_TARGET: 'CANARY_DOTENV_MUST_NOT_LOAD' });
  await environment({ X01_UNSET_TARGET: undefined, PGHOST: 'CANARY_PGHOST', DATABASE_URL: 'CANARY_DATABASE_URL' }, async () => {
    const output = await runCli(argv), value = report(output, 'probe', 2);
    assert.equal(array(value.findings).some(item => object(item).code === 'ARGV_INVALID'), true,
      'shape/oracle accepted; only explicitly selected absent ENV fails');
    privateOutput(output, ['CANARY_PGHOST', 'CANARY_DATABASE_URL', 'CANARY_DOTENV_MUST_NOT_LOAD', 'CaseSensitive', 'casesensitive']);
    noConnectedChecks(value);
  });
}));

async function batchInput(root: string): Promise<{ path: string; value: JsonObject }> {
  for (const version of [1, 2]) await put(root, `cli-x01-inventory-v${version}.json`, await jsonFixture(`inventory-v${version}.json`));
  const value = await jsonFixture('batch.json');
  return { path: await put(root, 'batch.json', value), value };
}
async function invalidBatch(path: string): Promise<JsonObject> {
  const output = await runCli(['batch', '--batch', path, '--json']), value = report(output, 'batch', 2);
  assert.deepEqual(object(value.details).targets, []); noConnectedChecks(value); return value;
}

test('X01 AC7 closed batch schema, integer budgets, duplicate identities and forbidden commands', async () => sandbox(async root => {
  const { path, value } = await batchInput(root), target = object(array(value.targets)[0]);
  const bad = [null, [], {}, { ...value, version: 2 }, { ...value, extra: 'CANARY_BATCH' },
    ...[0, 5, 1.5, '2', null].map(concurrency => ({ ...value, concurrency })),
    ...[999, 120001, 30000.1, '30000', null].map(deadlineMs => ({ ...value, deadlineMs })),
    { ...value, targets: [] }, { ...value, targets: Array.from({ length: 17 }, () => target) },
    ...['init', 'check', 'batch', 'unknown'].map(command => ({ ...value, targets: [{ ...target, command }] })),
    ...['connectionUri', 'sql', 'callback', 'targetAlias', 'probePlanPath'].map(key => ({ ...value,
      targets: [{ ...target, [key]: 'CANARY_FORBIDDEN' }] })),
    { ...value, targets: [{ ...target, command: 'probe' }] },
    { ...value, targets: [target, { ...target, inventoryPath: `./${String(target.inventoryPath)}` }] },
    { ...value, targets: [{ ...target, connectionEnv: 'A=B' }] },
    { ...value, targets: [{ ...target, connectionEnv: 'postgresql://CANARY_PASSWORD@invalid/db' }] }];
  for (const input of bad) {
    await put(root, 'batch.json', input); const before = await snapshot(root);
    await invalidBatch(path); assert.deepEqual(await snapshot(root), before);
  }
  const source = JSON.stringify(value);
  for (const text of [source.replace('"version":1', '"version":1,"vers\\u0069on":1'),
    source.replace('"command":"doctor"', '"command":"doctor","comm\\u0061nd":"doctor"'),
    `${source}${' '.repeat(2 * 1024 * 1024)}`]) {
    await writeFile(path, text); await invalidBatch(path);
  }
}));

test('X01 AC7 every referenced document and selected URI prevalidates before first target', async () => sandbox(async root => {
  const { path, value } = await batchInput(root), targets = array(value.targets);
  // No URI here can legitimately connect; validation of later documents must not
  // leave a first target result, and report contains zero targets (global2).
  await environment({ X01_TARGET_A: 'not-a-uri', X01_TARGET_B: 'not-a-uri' }, async () => {
    for (const mutation of [
      { ...object(targets[1]), inventoryPath: 'absent.json' },
      { ...object(targets[1]), inventoryPath: 'malformed.json' },
      { ...object(targets[1]), command: 'probe', probePlanPath: 'absent-private.json' },
      { ...object(targets[1]), connectionEnv: 'X01_ABSENT_URI' },
    ]) {
      await put(root, 'malformed.json', { version: 3 });
      await put(root, 'batch.json', { ...value, targets: [targets[0], mutation] }); await invalidBatch(path);
    }
    await put(root, 'batch.json', value);
    for (const uri of ['postgresql://', 'mysql://invalid/db', 'postgresql://invalid/db?options=CANARY_SQL',
      'postgresql://invalid/db?sslmode=disable&sslmode=require', 'host=invalid password=CANARY_PASSWORD']) {
      await environment({ X01_TARGET_B: uri }, async () => {
        const output = await runCli(['batch', '--batch', path, '--json']);
        report(output, 'batch', 2); assert.deepEqual(object(object(JSON.parse(output.stdout) as unknown).details).targets, []);
        privateOutput(output, [uri, 'CANARY_SQL', 'CANARY_PASSWORD', 'X01_TARGET_A', 'X01_TARGET_B']);
      });
    }
  });
}));

test('X01 AC7 valid boundary target counts/concurrency/deadlines reach explicit ENV selection', async () => sandbox(async root => {
  const { path, value } = await batchInput(root), target = object(array(value.targets)[0]);
  for (const count of [1, 16]) for (const concurrency of [1, 4]) for (const deadlineMs of [1000, 120000]) {
    const targets = Array.from({ length: count }, (_, index) => ({ ...target, connectionEnv: `X01_BOUNDARY_${index}` }));
    await put(root, 'batch.json', { ...value, concurrency, deadlineMs, targets });
    await environment(Object.fromEntries(targets.map(entry => [entry.connectionEnv, undefined])), async () => {
      const result = await invalidBatch(path);
      assert.ok(array(result.findings).some(item => object(item).code === 'ARGV_INVALID'), 'valid budget reaches missing ENV, not schema failure');
    });
  }
}));

test('X01 AC9 pre-aborted offline/connected commands are5, never partial6 and never publish', async () => sandbox(async root => {
  const { inventory, out } = await setup(root), plan = await put(root, 'private-probe.json', await jsonFixture('probe-v1.json'));
  const batch = await batchInput(root), signal = AbortSignal.abort(new Error('CANARY_ABORT_CAUSE'));
  const inputs: [Command, string[]][] = [
    ['init', init(inventory, out)], ['check', check(inventory, out)],
    ['probe', ['probe', '--inventory', inventory, '--probe-plan', plan, '--connection-env', 'X01_UNSET_TARGET', '--json']],
    ['indexes', ['indexes', '--inventory', inventory, '--connection-env', 'X01_UNSET_TARGET', '--json']],
    ['batch', ['batch', '--batch', batch.path, '--json']],
  ];
  const before = await snapshot(root);
  for (const [command, argv] of inputs) {
    const output = await runCli(argv, signal), value = report(output, command, 5);
    privateOutput(output, ['CANARY_ABORT_CAUSE', inventory, out, plan]);
    noConnectedChecks(value); assert.deepEqual(await snapshot(root), before);
    if (command === 'init') assert.deepEqual(files(value), ['not-attempted', 'not-attempted']);
  }
}));

test('X01 AC8/9 indexes invalid URI stays sanitized schema3, advisory never emits executable SQL', async () => sandbox(async root => {
  const { inventory } = await setup(root), argv = ['indexes', '--inventory', inventory, '--connection-env', 'X01_INDEX_URI', '--json'];
  await environment({ X01_INDEX_URI: 'postgresql://invalid/db?options=CANARY_INDEX_SQL' }, async () => {
    const output = await runCli(argv), value = report(output, 'indexes', 2);
    assert.deepEqual(object(value.details), { observations: [], recommendations: [] }); noConnectedChecks(value);
    privateOutput(output, ['CANARY_INDEX_SQL', 'X01_INDEX_URI', inventory, 'CREATE INDEX', 'cli_x01']);
    const text = await runCli(argv.filter(flag => flag !== '--json'));
    assert.equal(text.exitCode, 2); assert.match(text.stdout, /^indexes: usage-error\n/);
    privateOutput(text, ['CANARY_INDEX_SQL', 'X01_INDEX_URI', inventory, 'CREATE INDEX', 'cli_x01']);
  });
}));

test('X01 AC3 preview invokes zero mkdir/staging/write/chmod/utimes primitives, not just equal bytes', async t => sandbox(async root => {
  const { inventory, out } = await setup(root), mutations: string[] = [], originalOpen = fs.open;
  const before = await snapshot(root);
  await fsMocks(t, () => {
    for (const name of ['mkdir', 'mkdtemp', 'writeFile', 'appendFile', 'chmod', 'chown', 'utimes',
      'truncate', 'copyFile', 'link', 'rename', 'unlink', 'rm', 'rmdir', 'symlink'] as const) {
      t.mock.method(fs, name, () => { mutations.push(name); throw new Error('CANARY_PREVIEW_MUTATION'); });
    }
    t.mock.method(fs, 'open', async (...args: Parameters<typeof fs.open>) => {
      const flags = args[1];
      if (typeof flags === 'number' ? (flags & (constants.O_WRONLY | constants.O_RDWR | constants.O_CREAT | constants.O_TRUNC)) !== 0
        : typeof flags === 'string' && flags !== 'r' && flags !== 'rs') {
        mutations.push('open-write'); throw new Error('CANARY_PREVIEW_MUTATION');
      }
      const handle = await originalOpen(...args);
      for (const name of ['write', 'writeFile', 'appendFile', 'chmod', 'chown', 'utimes', 'truncate', 'writev'] as const) {
        t.mock.method(handle, name, () => { mutations.push(`handle-${name}`); throw new Error('CANARY_PREVIEW_MUTATION'); });
      }
      return handle;
    });
  }, async () => {
    const output = await runCli(init(inventory, out, '--dry-run'));
    assert.deepEqual(files(report(output, 'init', 0)), ['planned', 'planned']);
    privateOutput(output, ['CANARY_PREVIEW_MUTATION']);
  });
  assert.deepEqual(mutations, []); assert.deepEqual(await snapshot(root), before);
}));

for (const publication of [0, 1]) {
  test(`X01 AC4 filesystem publication fault after ${publication} writes reports ${publication === 0 ? 3 : 6} honestly`, async t => sandbox(async root => {
    const { inventory, out } = await setup(root), originalLink = fs.link;
    const userTemp = join(out, '.user-temporary'); await mkdir(userTemp);
    await writeFile(join(userTemp, 'KEEP'), 'USER_TEMP_CONTENT');
    const userBefore = await snapshot(userTemp); let publications = 0, faults = 0;
    const output = await fsMocks(t, () => {
      t.mock.method(fs, 'link', async (...args: Parameters<typeof fs.link>) => {
        if (publications === publication) {
          faults++;
          throw new AggregateError([new Error('CANARY_NESTED_PASSWORD')], 'CANARY_SQL_PARAMETERS', {
            cause: { tenant: 'CANARY_CONTEXT', principal: 'CANARY_PRINCIPAL' },
          });
        }
        await originalLink(...args); publications++;
      });
    }, () => runCli(init(inventory, out)));
    assert.equal(faults, 1, 'fault must actually reach the native FS boundary');
    const value = report(output, 'init', publication === 0 ? 3 : 6);
    assert.equal(object(value.details).cleanup, 'complete');
    assert.deepEqual(files(value), publication === 0 ? ['failed', 'not-attempted'] : ['written', 'failed']);
    assert.deepEqual((await readdir(out)).sort(), publication === 0
      ? ['.user-temporary'] : ['.user-temporary', artifacts[0]].sort());
    if (publication === 1) assert.deepEqual(await readFile(join(out, artifacts[0])), await readFile(fixture('v1.sql')));
    assert.deepEqual(await snapshot(userTemp), userBefore);
    privateOutput(output, ['CANARY_NESTED_PASSWORD', 'CANARY_SQL_PARAMETERS', 'CANARY_CONTEXT', 'CANARY_PRINCIPAL', out]);
  }));
}

test('X01 AC4 overwrite second-promotion failure preserves first published replacement and old manifest', async t => sandbox(async root => {
  const { inventory, out } = await setup(root), originalRename = fs.rename;
  await writeFile(join(out, artifacts[0]), 'USER_OLD_SQL', { mode: 0o600 });
  await writeFile(join(out, artifacts[1]), 'USER_OLD_MANIFEST', { mode: 0o600 });
  let publications = 0, faults = 0;
  const output = await fsMocks(t, () => {
    t.mock.method(fs, 'rename', async (...args: Parameters<typeof fs.rename>) => {
      if (publications === 1) { faults++; throw new Error('CANARY_RENAME_FAILURE'); }
      await originalRename(...args); publications++;
    });
  }, () => runCli(init(inventory, out, '--overwrite')));
  assert.equal(faults, 1); const value = report(output, 'init', 6);
  assert.deepEqual(files(value), ['written', 'failed']);
  assert.deepEqual(await readFile(join(out, artifacts[0])), await readFile(fixture('v1.sql')));
  assert.equal(await readFile(join(out, artifacts[1]), 'utf8'), 'USER_OLD_MANIFEST');
  assert.deepEqual((await readdir(out)).sort(), [...artifacts].sort());
  privateOutput(output, ['USER_OLD_SQL', 'USER_OLD_MANIFEST', 'CANARY_RENAME_FAILURE']);
}));

for (const phase of ['init-write', 'check-read'] as const) {
  test(`X01 AC4/5 ${phase} close failure is operational3 even if native close really closed the handle`, async t => sandbox(async root => {
    const { inventory, out } = await setup(root), originalOpen = fs.open;
    if (phase === 'check-read') report(await runCli(init(inventory, out)), 'init', 0);
    const before = await snapshot(out); let faults = 0;
    const output = await fsMocks(t, () => {
      t.mock.method(fs, 'open', async (...args: Parameters<typeof fs.open>) => {
        const handle = await originalOpen(...args), path = String(args[0]);
        if (path.startsWith(`${out}/`) && faults === 0) {
          const originalClose = handle.close.bind(handle);
          t.mock.method(handle, 'close', async () => {
            await originalClose(); faults++;
            throw new AggregateError([new Error('CANARY_CLOSE_SECRET')], 'CANARY_CLOSE_ERROR');
          });
        }
        return handle;
      });
    }, () => runCli(phase === 'init-write' ? init(inventory, out) : check(inventory, out)));
    assert.ok(faults > 0, 'a real owned FileHandle.close must have been exercised');
    report(output, phase === 'init-write' ? 'init' : 'check', 3);
    if (phase === 'check-read') assert.deepEqual(await snapshot(out), before);
    else assert.deepEqual(await readdir(out), [], 'staging removed; attempted writes may change directory timestamps');
    privateOutput(output, ['CANARY_CLOSE_SECRET', 'CANARY_CLOSE_ERROR', inventory, out]);
  }));
}

for (const afterPublication of [1, 2]) {
  test(`X01 AC4/9 abort after ${afterPublication} publications keeps written states and correct6/5 precedence`, async t => sandbox(async root => {
    const { inventory, out } = await setup(root), originalLink = fs.link, controller = new AbortController();
    let publications = 0;
    const output = await fsMocks(t, () => {
      t.mock.method(fs, 'link', async (...args: Parameters<typeof fs.link>) => {
        await originalLink(...args); publications++;
        if (publications === afterPublication) controller.abort(new Error('CANARY_ABORT_AFTER_WRITE'));
      });
    }, () => runCli(init(inventory, out), controller.signal));
    assert.equal(publications, afterPublication);
    const value = report(output, 'init', afterPublication === 1 ? 6 : 5);
    assert.deepEqual(files(value), afterPublication === 1 ? ['written', 'not-attempted'] : ['written', 'written']);
    assert.equal(object(value.details).cleanup, 'complete');
    assert.deepEqual((await readdir(out)).sort(), (afterPublication === 1 ? [artifacts[0]] : [...artifacts]).sort());
    assert.deepEqual(await readFile(join(out, artifacts[0])), await readFile(fixture('v1.sql')));
    privateOutput(output, ['CANARY_ABORT_AFTER_WRITE']);
  }));
}

test('X01 AC4/9 cleanup failure after both publications is6 with residual honesty, not false0 or rollback', async t => sandbox(async root => {
  const { inventory, out } = await setup(root), originalLink = fs.link;
  const originalRm = fs.rm, originalRmdir = fs.rmdir, originalUnlink = fs.unlink;
  let publications = 0;
  const blockedPaths = new Set<string>();
  const block = (path: unknown): void => {
    const name = String(path);
    if (publications === 2 && name.startsWith(`${out}/`) && !artifacts.some(file => name === join(out, file))) {
      blockedPaths.add(name); throw new Error('CANARY_CLEANUP_SECRET');
    }
  };
  const output = await fsMocks(t, () => {
    t.mock.method(fs, 'link', async (...args: Parameters<typeof fs.link>) => { await originalLink(...args); publications++; });
    t.mock.method(fs, 'rm', async (...args: Parameters<typeof fs.rm>) => { block(args[0]); await originalRm(...args); });
    t.mock.method(fs, 'rmdir', async (...args: Parameters<typeof fs.rmdir>) => { block(args[0]); await originalRmdir(...args); });
    t.mock.method(fs, 'unlink', async (...args: Parameters<typeof fs.unlink>) => { block(args[0]); await originalUnlink(...args); });
  }, () => runCli(init(inventory, out)));
  assert.equal(publications, 2); assert.ok(blockedPaths.size > 0, 'real staging cleanup boundary intercepted');
  const value = report(output, 'init', 6);
  assert.equal(object(value.details).cleanup, 'failed'); assert.deepEqual(files(value), ['written', 'written']);
  assert.ok(array(value.findings).some(item => object(item).code === 'CLEANUP_FAILED'));
  assert.deepEqual(await readFile(join(out, artifacts[0])), await readFile(fixture('v1.sql')));
  assert.ok((await readdir(out)).some(name => !artifacts.some(file => name === file)), 'residue deliberately remains, and is reported');
  privateOutput(output, ['CANARY_CLEANUP_SECRET', ...blockedPaths]);
  // sandbox finally owns this complete directory and explicitly verifies removal;
  // the product was never allowed to remove its already-published final outputs.
}));

test('X01 AC2/7 aggregate referenced bytes above16MiB fail globally with zero targets', async () => sandbox(async root => {
  const { value, path } = await batchInput(root), input = JSON.stringify(await jsonFixture('inventory-v1.json'));
  // Nine individually valid2MiB JSON documents, no per-file violation to mask the
  // aggregate limit. Separate physical paths prevent cache/dedup shortcuts.
  const padded = input.padEnd(2 * 1024 * 1024, ' '), targets: JsonObject[] = [];
  for (let index = 0; index < 9; index++) {
    const name = `large-${index}.json`; await writeFile(join(root, name), padded, { mode: 0o600 });
    targets.push({ command: 'doctor', inventoryPath: name, connectionEnv: `X01_LARGE_${index}` });
  }
  await put(root, 'batch.json', { ...value, targets });
  await noSelectedEnvLookup(() => invalidBatch(path));
  assert.deepEqual((await readdir(root)).filter(name => name.endsWith('.sql')), []);
}));

test('X01 AC3/4 native staging is0700, exclusive nofollow files0600, and SQL publishes first',
  { skip: process.platform === 'win32' }, async t => sandbox(async root => {
    const { inventory, out } = await setup(root), originalOpen = fs.open, originalLink = fs.link;
    const opened: string[] = [], published: string[] = [];
    const output = await fsMocks(t, () => {
      t.mock.method(fs, 'open', async (...args: Parameters<typeof fs.open>) => {
        const handle = await originalOpen(...args), path = String(args[0]);
        if (path.startsWith(`${out}/`)) {
          try {
            assert.notEqual(dirname(path), out, 'all writes start in a private staging child');
            assert.equal((await lstat(dirname(path))).mode & 0o777, 0o700);
            assert.equal((await handle.stat()).mode & 0o777, 0o600);
            assert.ok(typeof args[1] === 'number');
            assert.equal(args[1] & constants.O_EXCL, constants.O_EXCL);
            assert.equal(args[1] & constants.O_NOFOLLOW, constants.O_NOFOLLOW);
            opened.push(path);
          } catch (error: unknown) { await handle.close(); throw error; }
        }
        return handle;
      });
      t.mock.method(fs, 'link', async (...args: Parameters<typeof fs.link>) => {
        published.push(String(args[1])); await originalLink(...args);
      });
    }, () => runCli(init(inventory, out)));
    report(output, 'init', 0); assert.equal(opened.length, 2);
    assert.deepEqual(published, artifacts.map(name => join(out, name)));
    assert.deepEqual((await readdir(out)).sort(), [...artifacts].sort());
  }));

test('X01 AC3 SQL byte budget is validated in RAM before staging/publication', async () => sandbox(async root => {
  const { inventory, out } = await setup(root), value = await jsonFixture('inventory-v1.json'), table = firstTable(value);
  value.tables = Array.from({ length: 7000 }, (_, index) => ({ ...table, name: `records_${index}` }));
  const source = JSON.stringify(value); assert.ok(Buffer.byteLength(source) < 2 * 1024 * 1024);
  await writeFile(inventory, source); const before = await snapshot(root);
  for (const flags of [[], ['--dry-run']]) {
    const result = report(await runCli(init(inventory, out, ...flags)), 'init', 4);
    assert.equal(array(result.checksExecuted).includes('artifact-write'), false);
    assert.deepEqual(await snapshot(root), before);
  }
}));

test('X01 AC2 omitted required plan members and duplicate table identities are never inferred', async () => sandbox(async root => {
  const { argv, plan, inventory } = await probeInput(root), probe = await jsonFixture('probe-v1.json');
  const caseValue = firstCase(probe);
  for (const key of Object.keys(probe)) {
    const value = { ...probe }; delete value[key]; await put(root, 'private-probe.json', value);
    await noSelectedEnvLookup(async () => { report(await runCli(argv), 'probe', 2); });
  }
  for (const key of Object.keys(caseValue)) {
    const value = { ...caseValue }; delete value[key]; await put(root, 'private-probe.json', { ...probe, cases: [value] });
    await noSelectedEnvLookup(async () => { report(await runCli(argv), 'probe', 2); });
  }
  const batch = await batchInput(root);
  for (const key of Object.keys(batch.value)) {
    const value = { ...batch.value }; delete value[key]; await put(root, 'batch.json', value);
    await noSelectedEnvLookup(() => invalidBatch(batch.path));
  }
  const target = object(array(batch.value.targets)[0]);
  for (const key of Object.keys(target)) {
    const value = { ...target }; delete value[key]; await put(root, 'batch.json', { ...batch.value, targets: [value] });
    await noSelectedEnvLookup(() => invalidBatch(batch.path));
  }
  const intent = await jsonFixture('inventory-v1.json'), table = firstTable(intent);
  await put(root, 'inventory.json', { ...intent, tables: [table, table] });
  const out = join(root, 'out'), before = await snapshot(out);
  report(await runCli(init(inventory, out)), 'init', 2); assert.deepEqual(await snapshot(out), before);
  assert.equal((await lstat(plan)).mode & 0o077, 0);
}));

test('X01 AC3 policy-name digest collision refuses both artifacts without a numeric fallback', async t => sandbox(async root => {
  const { inventory, out } = await setup(root), intent = await jsonFixture('inventory-v1.json'), table = firstTable(intent);
  intent.tables = [table, { ...table, name: 'another_physical_table' }];
  await put(root, 'inventory.json', intent); const before = await snapshot(root), originalHash = crypto.createHash;
  let digests = 0;
  function collisionDigest(): Buffer;
  function collisionDigest(encoding: BinaryToTextEncoding): string;
  function collisionDigest(encoding?: BinaryToTextEncoding): Buffer | string {
    digests++; return encoding === undefined ? Buffer.alloc(32) : '0'.repeat(64);
  }
  const output = await fsMocks(t, () => {
    t.mock.method(crypto, 'createHash', (...args: Parameters<typeof crypto.createHash>) => {
      const hash = originalHash(...args); t.mock.method(hash, 'digest', collisionDigest); return hash;
    });
  }, () => runCli(init(inventory, out)));
  assert.ok(digests >= 2, 'two real public Hash.digest calls intercepted, no fake product renderer');
  report(output, 'init', 4); assert.deepEqual(await snapshot(root), before);
}));

test('X01 AC2 malformed inventory precedes selected ENV lookup in both new connected commands', async () => sandbox(async root => {
  const { inventory, plan } = await probeInput(root); await writeFile(inventory, '{"version":99}');
  for (const command of ['probe', 'indexes'] as const) {
    const argv = [command, '--inventory', inventory, '--connection-env', 'X01_MUST_NOT_LOOK_UP',
      ...(command === 'probe' ? ['--probe-plan', plan] : []), '--json'];
    const before = await snapshot(root);
    const output = await noSelectedEnvLookup(() => runCli(argv)); noConnectedChecks(report(output, command, 2));
    assert.deepEqual(await snapshot(root), before);
  }
}));

test('X01 AC6 UUID tuple grammar and canonical oracle overlap are checked independently of context inequality', async () => sandbox(async root => {
  const { argv } = await probeInput(root, 2), valid = await jsonFixture('probe-v2.json');
  for (const tuple of [
    ['not-a-uuid', 'synthetic-user-A', '11111111-1111-4111-8111-111111111111'],
    ['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'synthetic-user-A', 'not-a-uuid'],
    ['synthetic-user-A', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111'],
  ]) {
    const value = structuredClone(valid); firstCase(value).expectedA = [tuple];
    await put(root, 'private-probe.json', value);
    await noSelectedEnvLookup(async () => { noConnectedChecks(report(await runCli(argv), 'probe', 2)); });
  }
  const value = structuredClone(valid), tuple = array(array(firstCase(value).expectedA)[0]);
  firstCase(value).expectedA = [[String(tuple[0]).toUpperCase(), tuple[1], tuple[2]]];
  firstCase(value).expectedB = [tuple]; await put(root, 'private-probe.json', value);
  const output = await noSelectedEnvLookup(() => runCli(argv)); report(output, 'probe', 4);
  privateOutput(output, [String(tuple[0]), String(tuple[1]), String(tuple[2]), sha(canonical(value))]);
}));

test('X01 AC6 sixteen distinct cases and100 tuple multiplicities are valid; TEXT256 bytes is inclusive', async () => sandbox(async root => {
  const { argv } = await probeInput(root), inventory = await jsonFixture('inventory-v1.json'), table = firstTable(inventory);
  inventory.tables = Array.from({ length: 16 }, (_, tableIndex) => ({ ...table, name: `records_${tableIndex}` }));
  await put(root, 'inventory.json', inventory);
  const a = 'é'.repeat(128), b = 'è'.repeat(128);
  assert.equal(Buffer.byteLength(a), 256); assert.equal(Buffer.byteLength(b), 256);
  await put(root, 'private-probe.json', { version: 1, cases: Array.from({ length: 16 }, (_, tableIndex) => ({
    tableIndex, contextA: { tenant: a }, contextB: { tenant: b },
    expectedA: Array.from({ length: 100 }, () => [a]), expectedB: Array.from({ length: 100 }, () => [b]),
  })) });
  await environment({ X01_UNSET_TARGET: undefined }, async () => {
    const value = report(await runCli(argv), 'probe', 2);
    assert.ok(array(value.findings).some(item => object(item).code === 'ARGV_INVALID'),
      'valid maximum plan reaches absent explicitly selected credential, rather than shape rejection');
    noConnectedChecks(value);
  });
}));
