import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseInventoryJson, type InventoryErrorCode } from '../src/cli/inventory.js';
import { formatCliOutput } from '../src/cli/output.js';

// These references are parser inputs, not IDs of supported catalog profiles.
function tenant(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { schema: 'app', name: 'documents', scope: 'tenant', tenantColumn: 'tenant_id',
    tenantColumnType: 'text', requireNotNull: true, forceRls: true,
    policyProfile: 'unrecognized-reference', ...overrides };
}

function shared(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { schema: 'common', name: 'countries', scope: 'shared',
    justification: 'Public country codes, reviewed by the operator.', ...overrides };
}

function inventory(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { version: 1, settingKey: 'app.tenant_id', tenantIdType: 'text',
    runtimeRole: 'app_runtime', schemas: ['app', 'common'], emptyIntent: false,
    tables: [tenant(), shared()], ...overrides };
}

function reject(value: unknown, code: InventoryErrorCode): void {
  assert.deepEqual(parseInventoryJson(JSON.stringify(value)), { ok: false, code });
}

test('v1 copies explicit multi-schema physical tables, without recognizing a policy', () => {
  const value = inventory();
  const result = parseInventoryJson(JSON.stringify(value));
  assert.ok(result.ok);
  assert.deepEqual(result.inventory, value);
  assert.equal(result.inventory.tables[0]?.scope, 'tenant');
  assert.equal(result.inventory.tables[1]?.scope, 'shared');
  assert.equal(Object.hasOwn(result, 'policySupported'), false);
  assert.equal(Object.isFrozen(result.inventory), true);
  assert.equal(Object.isFrozen(result.inventory.schemas), true);
  assert.equal(Object.isFrozen(result.inventory.tables), true);
  for (const table of result.inventory.tables) assert.equal(Object.isFrozen(table), true);
  assert.equal(Reflect.set(result.inventory, 'runtimeRole', 'changed'), false);
  assert.equal(result.inventory.runtimeRole, 'app_runtime');
});

test('empty inventory requires explicit intent, not missing data or zero schemas', () => {
  const empty = inventory({ tables: [], emptyIntent: true });
  const result = parseInventoryJson(JSON.stringify(empty));
  assert.ok(result.ok);
  assert.deepEqual(result.inventory.tables, []);
  reject(inventory({ tables: [] }), 'INVENTORY_EMPTY_INTENT_INVALID');
  reject(inventory({ emptyIntent: true }), 'INVENTORY_EMPTY_INTENT_INVALID');
  for (const value of [null, 0, 'true']) {
    reject(inventory({ tables: [], emptyIntent: value }), 'INVENTORY_EMPTY_INTENT_INVALID');
  }
  reject(inventory({ tables: [], emptyIntent: true, schemas: [] }), 'INVENTORY_SCHEMAS_INVALID');
});

test('JSON rejects omitted input, executable config, malformed syntax and non-object roots', () => {
  for (const source of ['', ' ', '{', '{"version":1,}', 'export default {}', '\uFEFF{}']) {
    assert.deepEqual(parseInventoryJson(source), { ok: false, code: 'INVENTORY_JSON_INVALID' });
  }
  for (const value of [null, [], true, 1, 'config.ts']) reject(value, 'INVENTORY_FIELDS_INVALID');
  const config = { toString: () => assert.fail('must not execute coercion/config') };
  assert.deepEqual(parseInventoryJson(config as unknown as string), {
    ok: false, code: 'INVENTORY_JSON_INVALID',
  });
});

test('every root field is required; unknown fields never get stripped into a valid inventory', () => {
  for (const key of Object.keys(inventory())) {
    const value = inventory();
    delete value[key];
    reject(value, 'INVENTORY_FIELDS_INVALID');
  }
  for (const key of ['extra', 'databaseUrl', 'schema', '__proto__', 'constructor']) {
    const value = { ...inventory(), [key]: 'not permitted' };
    reject(value, 'INVENTORY_FIELDS_INVALID');
  }
  for (const version of [0, 2, '1', null, true]) {
    reject(inventory({ version }), 'INVENTORY_VERSION_UNSUPPORTED');
  }
});

test('duplicate JSON members are ambiguous even when last values agree or keys are escaped', () => {
  const json = JSON.stringify(inventory());
  for (const source of [json.replace('"version":1', '"version":1,"version":1'),
    json.replace('"version":1', '"version":2,"vers\\u0069on":1'),
    json.replace('"scope":"tenant"', '"scope":"shared","scope":"tenant"'),
    json.replace('"name":"documents"', '"name":"documents","na\\u006de":"documents"')]) {
    assert.deepEqual(parseInventoryJson(source), { ok: false, code: 'INVENTORY_DUPLICATE_FIELD' });
  }
  const source = inventory({ tables: [shared({ justification: 'Text { "name": [ ] }, escaped \\" quotes' })] });
  assert.ok(parseInventoryJson(JSON.stringify(source)).ok, 'strings are not structural tokens');
});

test('settingKey and canonical tenant type are strict, with no normalization or inference', () => {
  for (const settingKey of ['', 'tenant_id', 'app.tenant.id', 'App.tenant_id', 'app.TENANT_ID',
    ' app.tenant_id', 'app.tenant_id\n', 'app.tenant_id; RESET ALL', 'app."tenant_id"', null]) {
    reject(inventory({ settingKey }), 'INVENTORY_SETTING_INVALID');
  }
  for (const tenantIdType of ['UUID', 'citext', 'domain', '', null, 1]) {
    reject(inventory({ tenantIdType }), 'INVENTORY_TYPE_INVALID');
  }
  const uuid = inventory({ tenantIdType: 'uuid', tables: [tenant({ tenantColumnType: 'uuid' })] });
  assert.ok(parseInventoryJson(JSON.stringify(uuid)).ok);
  reject(inventory({ tables: [tenant({ tenantColumnType: 'uuid' })] }), 'INVENTORY_COLUMN_TYPE_CONFLICT');
  reject(inventory({ tenantIdType: 'uuid' }), 'INVENTORY_COLUMN_TYPE_CONFLICT');
});

test('physical identifiers reject empty, controls and overlong names without truncation', () => {
  const invalid = ['', 'name\0tail', 'name\n', 'name\r', 'name\u2028', 'name\u2029', 'a'.repeat(64), null];
  for (const value of invalid) {
    reject(inventory({ runtimeRole: value }), 'INVENTORY_IDENTIFIER_INVALID');
    reject(inventory({ schemas: [value] }), 'INVENTORY_IDENTIFIER_INVALID');
    for (const field of ['schema', 'name', 'tenantColumn']) {
      reject(inventory({ tables: [tenant({ [field]: value })] }), 'INVENTORY_IDENTIFIER_INVALID');
    }
  }
  assert.ok(parseInventoryJson(JSON.stringify(inventory({ runtimeRole: 'a'.repeat(63) }))).ok);
  assert.ok(parseInventoryJson(JSON.stringify(inventory({ tables: [tenant({ name: '_table_2' })] }))).ok);
});

test('schema universe is nonempty, unique and explicit; table identity is a pair', () => {
  for (const schemas of [[], ['app', 'app'], null, 'app', {}]) {
    reject(inventory({ schemas }), 'INVENTORY_SCHEMAS_INVALID');
  }
  reject(inventory({ tables: [tenant({ schema: 'undeclared' })] }), 'INVENTORY_SCHEMA_UNDECLARED');
  reject(inventory({ tables: [tenant(), tenant()] }), 'INVENTORY_TABLE_DUPLICATE');
  reject(inventory({ tables: [tenant(), shared({ schema: 'app', name: 'documents' })] }),
    'INVENTORY_TABLE_DUPLICATE');
  const distinct = inventory({ tables: [tenant(), tenant({ schema: 'common' })] });
  assert.ok(parseInventoryJson(JSON.stringify(distinct)).ok);
});

test('tenant entries require all fields and reject shared fields, coercion and unknown types', () => {
  for (const key of Object.keys(tenant()).filter(key => key !== 'scope')) {
    const value = tenant();
    delete value[key];
    reject(inventory({ tables: [value] }), 'INVENTORY_FIELDS_INVALID');
  }
  for (const tables of [null, {}, 'documents', [null], [[]], [{ scope: 'unknown' }], [{}]]) {
    reject(inventory({ tables }), 'INVENTORY_TABLE_INVALID');
  }
  for (const field of ['requireNotNull', 'forceRls']) {
    for (const value of ['true', 1, null]) {
      reject(inventory({ tables: [tenant({ [field]: value })] }), 'INVENTORY_TABLE_INVALID');
    }
  }
  for (const tenantColumnType of ['int', 'TEXT', 'domain', null]) {
    reject(inventory({ tables: [tenant({ tenantColumnType })] }), 'INVENTORY_TYPE_INVALID');
  }
  for (const field of ['justification', 'sql', 'policy', 'other']) {
    reject(inventory({ tables: [tenant({ [field]: 'untrusted' })] }), 'INVENTORY_FIELDS_INVALID');
  }
  for (const policyProfile of ['', 'Custom', ' profile', 'profile\n', 'a.b', 'x'.repeat(64), null, {}]) {
    reject(inventory({ tables: [tenant({ policyProfile })] }), 'INVENTORY_POLICY_REFERENCE_INVALID');
  }
  // Explicit false describes an expectation; it is not an isolation approval.
  assert.ok(parseInventoryJson(JSON.stringify(inventory({ tables: [tenant({ forceRls: false,
    requireNotNull: false })] }))).ok);
});

test('shared entries require explicit justification and refuse contradictory tenant properties', () => {
  for (const key of Object.keys(shared()).filter(key => key !== 'scope')) {
    const value = shared();
    delete value[key];
    reject(inventory({ tables: [value] }), 'INVENTORY_FIELDS_INVALID');
  }
  for (const justification of ['', ' ', '\n', ' reason', 'reason ', 'reason\0tail', 'line\nbreak', null, 42]) {
    reject(inventory({ tables: [shared({ justification })] }), 'INVENTORY_JUSTIFICATION_INVALID');
  }
  for (const key of ['tenantColumn', 'tenantColumnType', 'forceRls', 'requireNotNull', 'policyProfile']) {
    reject(inventory({ tables: [shared({ [key]: 'not allowed' })] }), 'INVENTORY_FIELDS_INVALID');
  }
});

test('parser errors contain codes only, never JSON fragments, private values or nested errors', () => {
  const canaries = ['postgresql://login:canary-password@host/db', 'canary-tenant', 'canary-principal',
    'SELECT canary-sql WHERE id = $1', 'canary-params', 'canary-nested-error'];
  for (const secret of canaries) {
    for (const source of [`{"${secret}":`, JSON.stringify(inventory({ [secret]: {
      message: secret, cause: { password: secret, params: [secret] },
    } })), JSON.stringify(inventory({ runtimeRole: `"${secret}"\0` }))]) {
      const result = parseInventoryJson(source);
      assert.equal(result.ok, false);
      const serialized = JSON.stringify(result);
      for (const canary of canaries) assert.equal(serialized.includes(canary), false);
    }
  }
});

test('013-FOCAL-01 accepts exact physical names from all three closed fixture schemas', () => {
  for (const fixture of [
    { schema: 'Fixture Text', type: 'text', column: 'tenant_id', names: ['parents', 'children'] },
    { schema: 'Fixture Override', type: 'text', column: 'tenant_id', names: ['parents', 'children'] },
    { schema: 'Fixture UUID', type: 'uuid', column: 'Tenant ID', names: ['Parent Records', 'Child Records'] },
  ] as const) {
    const value = inventory({ schemas: [fixture.schema], tenantIdType: fixture.type,
      tables: fixture.names.map(name => tenant({ schema: fixture.schema, name,
        tenantColumn: fixture.column, tenantColumnType: fixture.type })) });
    const result = parseInventoryJson(JSON.stringify(value));
    assert.ok(result.ok);
    assert.deepEqual(result.inventory, value, 'case and internal spaces must remain exact');
  }
});

test('physical punctuation, quote characters and edge spaces remain literal data, not SQL syntax', () => {
  for (const name of ['a.b', 'a,b', '"Quoted"', 'a"b', 'Mixed Case', ' name ', ' ',
    'x;DROP TABLE y', 'é', '0name']) {
    const value = inventory({ runtimeRole: name, schemas: [name],
      tables: [tenant({ schema: name, name, tenantColumn: name })] });
    const result = parseInventoryJson(JSON.stringify(value));
    assert.ok(result.ok);
    assert.deepEqual(result.inventory, value, 'no quote stripping, trim, case folding or dot splitting');
  }
});

test('physical identifier limit is 63 UTF-8 bytes, not characters or UTF-16 code units', () => {
  for (const name of ['a'.repeat(63), `${'é'.repeat(31)}a`, `${'🙂'.repeat(15)}abc`]) {
    const value = inventory({ runtimeRole: name, schemas: [name],
      tables: [tenant({ schema: name, name, tenantColumn: name })] });
    const result = parseInventoryJson(JSON.stringify(value));
    assert.ok(result.ok);
    assert.deepEqual(result.inventory, value);
  }
  for (const name of ['a'.repeat(64), 'é'.repeat(32), '🙂'.repeat(16), `${'é'.repeat(31)}ab`]) {
    reject(inventory({ runtimeRole: name }), 'INVENTORY_IDENTIFIER_INVALID');
    reject(inventory({ schemas: [name] }), 'INVENTORY_IDENTIFIER_INVALID');
    for (const field of ['schema', 'name', 'tenantColumn']) {
      reject(inventory({ tables: [tenant({ [field]: name })] }), 'INVENTORY_IDENTIFIER_INVALID');
    }
  }
});

test('physical identity stays exact for case, Unicode normalization and dotted or comma pairs', () => {
  const tables = [tenant({ schema: 'a.b', name: 'c,d' }), tenant({ schema: 'a', name: 'b.c,d' }),
    tenant({ schema: 'Case', name: 'same' }), tenant({ schema: 'case', name: 'same' }),
    tenant({ schema: 'Case', name: 'Name' }), tenant({ schema: 'Case', name: 'name' }),
    tenant({ schema: 'Case', name: '\u00e9' }), tenant({ schema: 'Case', name: 'e\u0301' }),
    tenant({ schema: 'Case', name: ' Name ' })];
  const value = inventory({ schemas: ['a.b', 'a', 'Case', 'case'], tables });
  const result = parseInventoryJson(JSON.stringify(value));
  assert.ok(result.ok);
  assert.deepEqual(result.inventory, value);
  reject(inventory({ ...value, tables: [...tables, { ...tables[0] }] }), 'INVENTORY_TABLE_DUPLICATE');
  reject(inventory({ schemas: ['Case', 'Case'] }), 'INVENTORY_SCHEMAS_INVALID');
  reject(inventory({ schemas: ['Case'], tables: [tenant({ schema: 'case' })] }), 'INVENTORY_SCHEMA_UNDECLARED');
});

test('physical names reject Unicode controls and malformed UTF-16 while GUC/profile grammars stay separate', () => {
  for (const name of ['A\0B', 'A\tB', 'A\nB', 'A\u007fB', 'A\u0085B', 'A\u009fB',
    'A\u2028B', 'A\u2029B', '\ud800', '\udfff', 'A\ud800B']) {
    reject(inventory({ runtimeRole: name }), 'INVENTORY_IDENTIFIER_INVALID');
    reject(inventory({ schemas: [name] }), 'INVENTORY_IDENTIFIER_INVALID');
    for (const field of ['schema', 'name', 'tenantColumn']) {
      reject(inventory({ tables: [tenant({ [field]: name })] }), 'INVENTORY_IDENTIFIER_INVALID');
    }
  }
  for (const settingKey of ['Fixture Text', 'App.tenant_id', 'app.tenant id', 'app.tenant,id', 'app."tenant_id"']) {
    reject(inventory({ settingKey }), 'INVENTORY_SETTING_INVALID');
  }
  for (const policyProfile of ['Fixture UUID', 'Profile', 'profile.name', 'profile,name', '"profile"']) {
    reject(inventory({ tables: [tenant({ policyProfile })] }), 'INVENTORY_POLICY_REFERENCE_INVALID');
  }
});

test('valid private physical names still do not appear in formatted stdout or stderr', () => {
  const canaries = ['postgresql://login:canary-password@host/db', 'canary-tenant', 'canary-principal',
    'SELECT canary-sql WHERE id = $1', 'canary-params', '"canary-nested-error"'];
  for (const name of canaries) {
    const parsed = parseInventoryJson(JSON.stringify(inventory({ runtimeRole: name,
      tables: [tenant({ name, tenantColumn: name })] })));
    assert.ok(parsed.ok);
    for (const json of [true, false]) {
      const output = formatCliOutput({ command: 'inventory', status: 'conformant', json,
        scope: { schemas: parsed.inventory.schemas.length, tables: parsed.inventory.tables.length },
        checksExecuted: ['inventory-v1'], findings: [], limitations: [] });
      assert.equal(output.exitCode, 0);
      for (const secret of canaries) {
        assert.equal(output.stdout.includes(secret), false);
        assert.equal(output.stderr.includes(secret), false);
      }
    }
  }
});

test('LINT-013-01 justification still rejects every C0/DEL and keeps printable neighbors', () => {
  for (const code of [...Array.from({ length: 32 }, (_, index) => index), 127]) {
    reject(inventory({ tables: [shared({ justification: `before${String.fromCharCode(code)}after` })] }),
      'INVENTORY_JUSTIFICATION_INVALID');
  }
  for (const code of [32, 33, 126, 128]) {
    const value = inventory({ tables: [shared({ justification: `before${String.fromCharCode(code)}after` })] });
    const result = parseInventoryJson(JSON.stringify(value));
    assert.ok(result.ok);
    assert.deepEqual(result.inventory, value);
  }
});
