import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseInventoryDocumentJson, parseInventoryV2Json } from '../src/cli/inventory-v2.js';
import { parseInventoryJson } from '../src/cli/inventory.js';

type Mutable = Record<string, unknown>;
function object(value: unknown): Mutable {
  assert.ok(typeof value === 'object' && value !== null && !Array.isArray(value)); return value as Mutable;
}
function base() {
  return { version: 2, dimensions: { subject: { settingKey: 'app.user_id', type: 'uuid' } } as Mutable,
    runtimeRole: 'fixture_app', schemas: ['context_fixture'], emptyIntent: false,
    tables: [{ schema: 'context_fixture', name: 'identities', scope: 'protected',
      bindings: { subject: { dimension: 'subject', column: 'user_id', columnType: 'uuid', requireNotNull: true } } as Mutable,
      forceRls: true, policy: { profile: 'pg18-context-v2', command: 'all', mode: 'permissive', roles: ['fixture_app'],
        using: { op: 'eq', binding: 'subject' } as Mutable, withCheck: { op: 'eq', binding: 'subject' } as Mutable } }],
  };
}
function accepted(value: unknown) {
  const parsed = parseInventoryV2Json(JSON.stringify(value)); assert.equal(parsed.ok, true); return parsed;
}
function denied(value: unknown) {
  const parsed = parseInventoryV2Json(JSON.stringify(value)); assert.equal(parsed.ok, false); return parsed;
}

test('V2 parses owned fixture JSON, identity stays protected; V1 never guesses V2', () => {
  const root = import.meta.url.endsWith('.ts') ? './fixtures/' : '../../tests/fixtures/';
  const source = readFileSync(new URL(`${root}doctor-context-inventory.json`, import.meta.url), 'utf8');
  const parsed = parseInventoryDocumentJson(source); assert.equal(parsed.ok, true);
  if (!parsed.ok) assert.fail('fixture inventory');
  assert.equal(parsed.inventory.version, 2);
  const identity = parsed.inventory.tables.find(table => table.name === 'identities');
  assert.equal(identity?.scope, 'protected');
  assert.equal(parseInventoryJson(source).ok, false);
  assert.equal(parseInventoryV2Json(JSON.stringify({ ...base(), version: 1 })).ok, false);
});

test('V2 exact required fields and no root legacy/SQL/extensibility fields', () => {
  for (const field of Object.keys(base())) {
    const input: Mutable = { ...base() }; delete input[field]; denied(input);
  }
  for (const field of ['settingKey', 'tenantIdType', 'sql', 'profiles', 'plugin', '__proto__']) denied({ ...base(), [field]: 'CANARY' });
  for (const field of ['schema', 'name', 'scope', 'bindings', 'forceRls', 'policy']) {
    const input = base(); delete (input.tables[0] as Mutable)[field]; denied(input);
  }
  for (const value of [0, 1, 3, '2', null]) denied({ ...base(), version: value });
});

test('V2 duplicate aliases detected at root, dimensions, bindings, policy and AST', () => {
  const source = JSON.stringify(base());
  for (const malformed of [
    source.replace('"version":2', '"version":2,"version":2'),
    source.replace('"version":2', '"version":2,"\\u0076ersion":2'),
    source.replace('"type":"uuid"', '"type":"uuid","type":"uuid"'),
    source.replace('"column":"user_id"', '"column":"user_id","\\u0063olumn":"user_id"'),
    source.replace('"op":"eq"', '"op":"eq","op":"eq"'),
    source.replace('"command":"all"', '"command":"all","command":"all"'),
  ]) assert.equal(parseInventoryV2Json(malformed).ok, false);
});

test('V2 binding refs, type compatibility, duplicates and field shapes are strict', () => {
  for (const changes of [
    { dimension: 'unknown' }, { columnType: 'text' }, { columnType: 'uuid[]' }, { requireNotNull: null },
    { extra: true }, { column: 'user_id\n' }, { column: '' }, { column: 'x'.repeat(64) },
  ]) {
    const input = base(); input.tables[0]!.bindings.subject = { ...object(input.tables[0]!.bindings.subject), ...changes }; denied(input);
  }
  for (const change of ['duplicate-column', 'duplicate-dimension']) {
    const input = base();
    input.dimensions.other = { settingKey: 'app.other', type: 'uuid' };
    input.tables[0]!.bindings.other = { dimension: change === 'duplicate-dimension' ? 'subject' : 'other',
      column: change === 'duplicate-column' ? 'user_id' : 'other_id', columnType: 'uuid', requireNotNull: true };
    input.tables[0]!.policy.using = input.tables[0]!.policy.withCheck = { op: 'allOf', terms: [{ op: 'eq', binding: 'subject' }, { op: 'eq', binding: 'other' }] };
    denied(input);
  }
  const scalarMember = base(); scalarMember.tables[0]!.policy.using = { op: 'memberOf', binding: 'subject' }; denied(scalarMember);
  const arrayEq = base(); arrayEq.dimensions.subject = { settingKey: 'app.user_id', type: 'uuid[]' }; denied(arrayEq);
});

test('V2 exactly one occurrence of each binding per clause; no nested allOf/OR/SQL', () => {
  for (const predicate of [
    { op: 'eq', binding: 'unknown' }, { op: 'eq', binding: 'subject', sql: 'true' },
    { op: 'or', terms: [] }, { op: 'allOf', terms: [] }, { op: 'allOf', terms: [{ op: 'eq', binding: 'subject' }] },
    { op: 'allOf', terms: [{ op: 'eq', binding: 'subject' }, { op: 'eq', binding: 'subject' }] },
    { op: 'allOf', terms: [{ op: 'allOf', terms: [{ op: 'eq', binding: 'subject' }, { op: 'eq', binding: 'subject' }] }, { op: 'eq', binding: 'subject' }] },
  ]) {
    const input = base(); input.tables[0]!.policy.using = predicate; denied(input);
  }
  for (const changes of [{ command: 'select' }, { mode: 'restrictive' }, { roles: ['PUBLIC'] }, { roles: ['fixture_app', 'other'] },
    { profile: 'pg18-rls-v1' }, { using: null }, { withCheck: undefined }, { callback: 'not-executable' }]) {
    const input = base(); Object.assign(input.tables[0]!.policy, changes); denied(input);
  }
});

function manyBindings(count: number) {
  const input = base(), bindings: Mutable = {}, dimensions: Mutable = {}, terms: Mutable[] = [];
  for (let n = 0; n < count; n++) {
    dimensions[`d${n}`] = { settingKey: `app.d${n}`, type: 'uuid' };
    bindings[`b${n}`] = { dimension: `d${n}`, column: `ctx_${n}`, columnType: 'uuid', requireNotNull: true };
    terms.push({ op: 'eq', binding: `b${n}` });
  }
  input.dimensions = dimensions; input.tables[0]!.bindings = bindings;
  input.tables[0]!.policy.using = { op: 'allOf', terms }; input.tables[0]!.policy.withCheck = { op: 'allOf', terms: [...terms] };
  return input;
}
test('V2 budgets dimensions/bindings/leaves16, schemas64, tables1024 and +1', () => {
  for (const count of [2, 3, 4, 16]) accepted(manyBindings(count)); denied(manyBindings(17));
  const leaves = manyBindings(16); object(leaves.tables[0]!.policy.using).terms = Array.from({ length: 17 }, (_, n) => ({ op: 'eq', binding: `b${n % 16}` })); denied(leaves);
  const schemas = base(); schemas.schemas = ['context_fixture', ...Array.from({ length: 63 }, (_, n) => `s${n}`)]; accepted(schemas);
  schemas.schemas.push('one_too_many'); denied(schemas);
  const tables = base(); tables.tables = Array.from({ length: 1024 }, (_, n) => ({ ...base().tables[0]!, name: `table_${n}` })); accepted(tables);
  tables.tables.push({ ...base().tables[0]!, name: 'table_1024' }); denied(tables);
});

test('V2 document2MiB, physical identifier63 UTF8, shared justification1024 and +1', () => {
  const source = JSON.stringify(base());
  const atLimit = source + ' '.repeat(2 * 1024 * 1024 - Buffer.byteLength(source));
  assert.equal(parseInventoryV2Json(atLimit).ok, true); assert.equal(parseInventoryV2Json(atLimit + ' ').ok, false);
  const names = base(); names.tables[0]!.name = 'x'.repeat(63); accepted(names); names.tables[0]!.name += 'x'; denied(names);
  names.tables[0]!.name = 'é'.repeat(31) + 'x'; accepted(names); names.tables[0]!.name += 'x'; denied(names);
  const shared = { ...base(), tables: [{ schema: 'context_fixture', name: 'public_lookup', scope: 'shared', justification: 'é'.repeat(512) }] };
  accepted(shared); shared.tables[0]!.justification += 'x'; denied(shared);
  denied({ ...base(), tables: [{ schema: 'context_fixture', name: 'shared', scope: 'shared', justification: 'known', bindings: {} }] });
});

test('V2 omitted/extra fields in dimensions/bindings/AST and explicit false flags preserved', () => {
  for (const node of ['dimension', 'binding', 'policy', 'using'] as const) {
    const input = base();
    const target: Mutable = node === 'dimension' ? object(input.dimensions.subject) : node === 'binding' ? object(input.tables[0]!.bindings.subject)
      : node === 'policy' ? input.tables[0]!.policy : input.tables[0]!.policy.using;
    for (const name of Object.keys(target)) {
      const broken = structuredClone(input);
      const selected = node === 'dimension' ? object(broken.dimensions.subject) : node === 'binding' ? object(broken.tables[0]!.bindings.subject)
        : node === 'policy' ? object(broken.tables[0]!.policy) : broken.tables[0]!.policy.using;
      delete selected[name]; denied(broken);
    }
    target.extra = null; denied(input);
  }
  const input = base(); input.tables[0]!.forceRls = false; object(input.tables[0]!.bindings.subject).requireNotNull = false;
  const result = accepted(input); if (!result.ok) assert.fail('explicit false is valid');
  const table = result.inventory.tables[0]; assert.ok(table?.scope === 'protected');
  assert.equal(table.forceRls, false); assert.equal(table.bindings.subject?.requireNotNull, false);
});

test('V2 logical48/GUC63 at boundary and +1; unknown/duplicate schemas/tables/types rejected', () => {
  const input = base(), name = 'd'.repeat(48); input.dimensions = { [name]: { settingKey: `app.${'a'.repeat(59)}`, type: 'uuid' } };
  object(input.tables[0]!.bindings.subject).dimension = name; accepted(input);
  object(input.dimensions[name]).settingKey = `app.${'a'.repeat(60)}`; denied(input);
  const tooLong = base(); tooLong.dimensions = { ['d'.repeat(49)]: { settingKey: 'app.user_id', type: 'uuid' } }; denied(tooLong);
  for (const type of ['number', 'UUID', 'uuid[][]', null]) { const invalid = base(); object(invalid.dimensions.subject).type = type; denied(invalid); }
  const duplicated = base(); duplicated.dimensions.other = { settingKey: 'app.user_id', type: 'uuid' }; denied(duplicated);
  const schema = base(); schema.schemas.push('context_fixture'); denied(schema);
  const undeclared = base(); undeclared.tables[0]!.schema = 'undeclared'; denied(undeclared);
  const table = base(); table.tables.push({ ...table.tables[0]! }); denied(table);
});
