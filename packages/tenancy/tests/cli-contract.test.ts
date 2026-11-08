import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseCliArgv, type ArgvErrorCode } from '../src/cli/argv.js';
import { formatCliHelp, formatCliOutput, type CliCheck, type CliFindingCode,
  type CliLimitation, type CliReportInput, type CliStatus } from '../src/cli/output.js';

function reject(argv: readonly string[], code: ArgvErrorCode): void {
  assert.deepEqual(parseCliArgv(argv), { ok: false, code, json: argv.includes('--json') });
}

function report(status: CliStatus, overrides: Partial<CliReportInput> = {}): CliReportInput {
  return { command: 'doctor', status, json: true, scope: { schemas: 2, tables: 3 },
    checksExecuted: ['inventory-v1'], findings: status === 'findings' ? [{ code: 'CATALOG_DRIFT' }] : [],
    limitations: [], ...overrides };
}

test('V2 report version/checks exact, V1 default unchanged, no binding/value/SQL leakage', () => {
  const statuses = [['conformant', 0], ['findings', 1], ['usage-error', 2], ['execution-error', 3], ['unsupported', 4], ['inconclusive', 4], ['cancelled', 5]] as const;
  for (const [status, exit] of statuses) {
    const input = Object.assign(report(status, { reportVersion: 2, checksExecuted: ['inventory-v2'] }), {
      bindings: { CANARY_BINDING: { column: 'CANARY_COLUMN' } }, principal: 'CANARY_PRINCIPAL', accounts: ['CANARY_ACCOUNT'],
      sql: 'SELECT CANARY_SQL', dsn: 'postgres://CANARY_DSN',
    });
    const output = formatCliOutput(input), json: unknown = JSON.parse(output.stdout);
    assert.ok(typeof json === 'object' && json !== null && 'schemaVersion' in json && 'checksExecuted' in json);
    assert.equal(json.schemaVersion, 2); assert.deepEqual(json.checksExecuted, ['inventory-v2']); assert.equal(output.exitCode, exit);
    assert.equal(output.stdout.includes('CANARY'), false); assert.equal(output.stderr.includes('CANARY'), false);
  }
  const old: unknown = JSON.parse(formatCliOutput(report('conformant')).stdout);
  assert.ok(typeof old === 'object' && old !== null && 'schemaVersion' in old); assert.equal(old.schemaVersion, 1);
  for (const changes of [{ reportVersion: 1 as const, checksExecuted: ['inventory-v2' as const] },
    { reportVersion: 2 as const, checksExecuted: ['inventory-v1' as const] },
    { reportVersion: 2 as const, checksExecuted: ['inventory-v2' as const, 'inventory-v1' as const] },
    { reportVersion: 2 as const, checksExecuted: [] }]) {
    assert.throws(() => formatCliOutput(report('inconclusive', changes)), /CLI_OUTPUT_INVALID/);
  }
});

test('argv returns explicit paths/env names, never their resolved values', () => {
  const argv = ['doctor', '--inventory', 'inventory.json', '--connection-env', 'APP_RUNTIME', '--json'];
  assert.deepEqual(parseCliArgv(argv), { ok: true, kind: 'command', args: {
    command: 'doctor', inventoryPath: 'inventory.json', connectionEnv: 'APP_RUNTIME', json: true,
  } });
  assert.deepEqual(argv, ['doctor', '--inventory', 'inventory.json', '--connection-env', 'APP_RUNTIME', '--json']);
  assert.deepEqual(parseCliArgv(['--json', '--inventory', './with spaces.json', 'inventory']), {
    ok: true, kind: 'command', args: { command: 'inventory', inventoryPath: './with spaces.json', json: true },
  });
  assert.deepEqual(parseCliArgv(['doctor', '--inventory', 'i.json', '--connection-env', 'DATABASE_URL']), {
    ok: true, kind: 'command', args: {
      command: 'doctor', inventoryPath: 'i.json', connectionEnv: 'DATABASE_URL', json: false,
    },
  });
});

test('help is textual exit0, including --json --help and help without an inventory', () => {
  for (const argv of [['--help'], ['--json', '--help'], ['help'], ['help', '--json'],
    ['help', 'doctor'], ['doctor', '--json', '--help'], ['inventory', '--help']]) {
    const parsed = parseCliArgv(argv);
    assert.ok(parsed.ok);
    assert.equal(parsed.kind, 'help');
    if (parsed.kind !== 'help') assert.fail('expected help');
    const output = formatCliHelp(parsed.command);
    assert.equal(output.exitCode, 0);
    assert.equal(output.stderr, '');
    assert.ok(output.stdout.startsWith('Usage:\n'));
    assert.ok(output.stdout.includes('--inventory PATH'));
    assert.throws(() => JSON.parse(output.stdout));
    if (parsed.command === 'inventory') assert.equal(output.stdout.includes('  doctor --inventory'), false);
    if (parsed.command === 'doctor') assert.equal(output.stdout.includes('  inventory --inventory'), false);
  }
});

test('missing input, command ambiguity and unsupported commands fail offline', () => {
  for (const argv of [[], ['unknown'], ['inventory', 'doctor'],
    ['doctor', 'doctor'], ['help', 'help'], ['inventory', 'i.json'], ['doctor', '--inventory', 'i', 'extra']]) {
    reject(argv, 'ARGV_COMMAND_INVALID');
  }
  reject(['inventory'], 'ARGV_INVENTORY_REQUIRED');
  reject(['init'], 'ARGV_INVENTORY_REQUIRED');
  reject(['check'], 'ARGV_INVENTORY_REQUIRED');
  reject(['doctor', '--connection-env', 'APP_RUNTIME'], 'ARGV_INVENTORY_REQUIRED');
  reject(['doctor', '--inventory', 'i'], 'ARGV_CONNECTION_ENV_REQUIRED');
  reject(['inventory', '--inventory', 'i', '--connection-env', 'APP_RUNTIME'], 'ARGV_CONNECTION_ENV_FORBIDDEN');
  reject(['--connection-env', 'APP_RUNTIME', '--help'], 'ARGV_CONNECTION_ENV_FORBIDDEN');
});

test('unknown flags and duplicate flags are rejected even with --help or identical values', () => {
  for (const flag of ['--unknown', '--json=true', '--dry-run=false', '--connection', '--url',
    '--inventory=i.json', '-h', '--', '--fix']) {
    reject(['doctor', flag, '--help'], 'ARGV_FLAG_UNKNOWN');
  }
  for (const flag of ['--json', '--help']) {
    reject(['inventory', flag, flag], 'ARGV_FLAG_DUPLICATE');
  }
  for (const flag of ['--inventory', '--connection-env']) {
    reject(['doctor', flag, 'same', flag, 'same'], 'ARGV_FLAG_DUPLICATE');
  }
});

test('X01 recognition does not permit new command flags on legacy commands, even with help', () => {
  for (const command of ['inventory', 'doctor']) {
    for (const flag of ['--batch', '--out-dir', '--artifacts-dir', '--probe-plan', '--dry-run', '--overwrite']) {
      const values = flag === '--dry-run' || flag === '--overwrite' ? [] : ['explicit-path'];
      assert.equal(parseCliArgv([command, flag, ...values, '--help']).ok, false);
    }
  }
});

test('flag values are strict; env selection has no URL, assignment, interpolation or fallback syntax', () => {
  for (const flag of ['--inventory', '--connection-env']) {
    for (const argv of [['doctor', flag], ['doctor', flag, '--json']]) reject(argv, 'ARGV_VALUE_INVALID');
    for (const value of ['', ' name', 'name ', 'name\0tail', 'line\nbreak', '-name']) {
      reject(['doctor', flag, value], 'ARGV_VALUE_INVALID');
    }
  }
  for (const value of ['1NAME', 'NAME=value', '$NAME', '${NAME}', 'A.B', 'A-B', 'é']) {
    reject(['doctor', '--connection-env', value], 'ARGV_VALUE_INVALID');
  }
});

test('DSNs/URLs and libpq credential strings are refused in any argv position before help', () => {
  for (const secret of ['postgresql://login:password@host/db', 'postgres://login@host/db',
    'POSTGRESQL://host/db', 'mysql://user:secret@host/db',
    'host=host user=actor password=canary', 'password=canary', 'dbname=private']) {
    for (const argv of [[secret], ['--help', secret], ['doctor', '--inventory', secret],
      ['doctor', '--connection-env', secret], ['--json', '--url', secret]]) {
      reject(argv, 'ARGV_DSN_FORBIDDEN');
      assert.equal(JSON.stringify(parseCliArgv(argv)).includes(secret), false);
    }
  }
});

test('all read-only statuses map to exact exits; partial/exit6 is not a supported output', () => {
  const cases = [ ['conformant', 0], ['findings', 1], ['usage-error', 2], ['execution-error', 3],
    ['inconclusive', 4], ['unsupported', 4], ['cancelled', 5] ] as const;
  for (const [status, exit] of cases) {
    for (const json of [true, false]) {
      const output = formatCliOutput(report(status, { json }));
      assert.equal(output.exitCode, exit);
      assert.notEqual(output.exitCode, 6);
      assert.equal(output.stderr.length > 0, exit !== 0);
      if (json) {
        const parsed: unknown = JSON.parse(output.stdout);
        assert.ok(typeof parsed === 'object' && parsed !== null);
        assert.deepEqual(Object.keys(parsed).sort(), ['schemaVersion', 'command', 'status', 'scope',
          'checksExecuted', 'findings', 'limitations', 'summary'].sort());
        assert.equal(Reflect.get(parsed, 'schemaVersion'), 1);
        assert.equal(Reflect.get(parsed, 'status'), status);
        assert.equal(output.stdout.split('\n').length, 2, 'exactly one JSON line, no log prefixes');
        assert.ok(output.stdout.includes('NO_ISOLATION_PROOF'));
        if (status === 'cancelled') {
          assert.ok(output.stdout.includes('INCOMPLETE_EXECUTION'));
          assert.equal(output.stdout.includes('conformant'), false);
          assert.equal(output.stdout.includes('completed'), false);
        }
      } else assert.ok(output.stdout.startsWith(`doctor: ${status}\n`));
    }
  }
  for (const status of ['partial', 'completed', '__proto__', 'toString', 'private-secret']) {
    assert.throws(() => formatCliOutput(report(status as CliStatus)), { message: 'CLI_OUTPUT_INVALID' });
  }
});

test('inventory output limits conformance to syntax; object identity is an index, not names', () => {
  const output = formatCliOutput(report('conformant', { command: 'inventory' }));
  assert.ok(output.stdout.includes('INVENTORY_ONLY'));
  assert.ok(output.stdout.includes('POLICY_RECOGNITION_PENDING'));
  assert.ok(output.stdout.includes('DECLARED_SCHEMAS_ONLY'));
  assert.ok(output.stdout.includes('not proof of tenant isolation'));
  const finding = formatCliOutput(report('findings', { findings: [{ code: 'CATALOG_DRIFT', tableIndex: 2 }] }));
  assert.ok(finding.stdout.includes('"findings":[{"code":"CATALOG_DRIFT","tableIndex":2}]'));
  assert.equal(finding.stderr, 'findings: CATALOG_DRIFT\n');
});

test('usage-error can omit an unrecognized command without fabricating a doctor result', () => {
  const input = report('usage-error', { command: null, scope: { schemas: 0, tables: 0 },
    checksExecuted: [], findings: [{ code: 'ARGV_INVALID' }] });
  const output = formatCliOutput(input);
  assert.equal(output.exitCode, 2);
  assert.ok(output.stdout.includes('"command":null'));
  assert.equal(output.stdout.includes('CATALOG_ONLY'), false);
  assert.ok(formatCliOutput({ ...input, json: false }).stdout.startsWith('cli: usage-error\n'));
});

test('formatter projects only allowlisted metadata, ignoring canaries and nested error serializers', () => {
  const canaries = ['postgresql://canary-user:canary-password@host/db', 'canary-tenant',
    'canary-principal', 'SELECT canary-sql WHERE id = $1', 'canary-params', 'canary-nested-error'];
  const error = new AggregateError([new Error(canaries.join(' '))], canaries.join(' '), {
    cause: { password: canaries[0], tenant: canaries[1], principal: canaries[2],
      sql: canaries[3], params: [canaries[4]], error: { message: canaries[5] } },
  });
  Object.defineProperty(error, 'toJSON', { value: () => assert.fail('must not serialize raw errors') });
  for (const status of ['usage-error', 'execution-error', 'cancelled', 'inconclusive'] as const) {
    for (const json of [true, false]) {
      const input = { ...report(status, { json }), error, cause: error, dsn: canaries[0],
        scope: { schemas: 2, tables: 3, runtimeRole: canaries[2], tenant: canaries[1] },
        findings: [{ code: 'EXECUTION_FAILED' as const, tableIndex: 0, message: canaries.join(' '),
          error, object: { schema: canaries[1], name: canaries[2] } }] };
      const output = formatCliOutput(input);
      for (const secret of canaries) {
        assert.equal(output.stdout.includes(secret), false);
        assert.equal(output.stderr.includes(secret), false);
      }
      assert.equal(output.stdout.includes('"error"'), false);
      assert.equal(output.stdout.includes('runtimeRole'), false);
      assert.equal(output.stdout.includes('"object"'), false);
    }
  }
});

test('untrusted output codes and invalid counts cannot introduce private strings or exit6', () => {
  const secret = 'postgresql://canary-secret@host/db';
  const cases: CliReportInput[] = [
    report(secret as CliStatus),
    report('execution-error', { findings: [{ code: secret as CliFindingCode }] }),
    report('execution-error', { limitations: [secret as CliLimitation] }),
    report('execution-error', { checksExecuted: [secret as CliCheck] }),
    ...[-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1].flatMap(value => [
      report('execution-error', { scope: { schemas: value, tables: 1 } }),
      report('execution-error', { scope: { schemas: 1, tables: value } }),
      report('execution-error', { findings: [{ code: 'EXECUTION_FAILED', tableIndex: value }] }),
    ]),
    report('findings', { findings: [{ code: 'CATALOG_DRIFT', tableIndex: 3 }] }),
    report('conformant', { checksExecuted: [] }),
    report('conformant', { findings: [{ code: 'CATALOG_DRIFT' }] }),
    report('findings', { findings: [] }),
    report('conformant', { command: null }),
  ];
  for (const input of cases) {
    assert.throws(() => formatCliOutput(input), error => {
      assert.ok(error instanceof TypeError);
      assert.equal(error.message, 'CLI_OUTPUT_INVALID');
      assert.equal(error.message.includes(secret), false);
      return true;
    });
  }
});

test('LINT-013-01 argv still rejects every C0/DEL and keeps printable path neighbors', () => {
  for (const code of [...Array.from({ length: 32 }, (_, index) => index), 127]) {
    for (const flag of ['--inventory', '--connection-env']) {
      reject(['doctor', flag, `before${String.fromCharCode(code)}after`], 'ARGV_VALUE_INVALID');
    }
  }
  for (const code of [32, 33, 126, 128]) {
    const inventoryPath = `before${String.fromCharCode(code)}after`;
    assert.deepEqual(parseCliArgv(['inventory', '--inventory', inventoryPath]), {
      ok: true, kind: 'command', args: { command: 'inventory', inventoryPath, json: false },
    });
  }
});
