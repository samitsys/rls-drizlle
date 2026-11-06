// Offline replay of owned Q3 metadata/deparse. Not a runtime isolation proof.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { catalogPolicies } from '../src/cli/catalog.js';
import type { CatalogConnection, CatalogRow } from '../src/cli/catalog.js';
import { contextPolicyDeparseEligibility, recognizeContextPolicyProfile } from '../src/cli/context-policy-profile.js';
import type { ContextPolicyBinding, ContextPolicyDeparseInput, ContextPolicyProfileInput } from '../src/cli/context-policy-profile.js';
import type { InventoryPolicyLeaf, InventoryPolicyPredicate } from '../src/cli/inventory-v2.js';
import { parseInventoryV2Json } from '../src/cli/inventory-v2.js';
import type { CatalogPolicy } from '../src/cli/policy-profile.js';
import { recognizePolicyProfile } from '../src/cli/policy-profile.js';
import type { ContextPolicyCatalogIdentity } from '../src/cli/policy-identities.js';
import { renderPolicyIdentifier, renderPolicySettingLiteral, renderPolicyTemplate, instantiatePolicyDependencies } from '../src/cli/policy-template.js';
import type { PolicyTemplatePart } from '../src/cli/policy-template.js';

// Load the owned golden before registering any tests: every contextual negative
// below must be able to establish its positive precondition, including the older
// synthetic metadata tests that precede the replay helpers in this file.
const sha256 = (value: string | Uint8Array): string => createHash('sha256').update(value).digest('hex');
const captureBytes = await readFile(new URL('../../tests/fixtures/doctor-context-captures.json', import.meta.url));
assert.equal(captureBytes.byteLength, 1230950);
assert.equal(sha256(captureBytes), 'bf7b6ad3e6202865aef2ec4915a7df966948510f1b794f9c32a420c3b7c308b8');
const ownedCapture = captureRow(JSON.parse(captureBytes.toString('utf8')) as unknown);
assert.equal(ownedCapture.kind, 'context-capture-data'); assert.equal(ownedCapture.completed, true);
const capturedLanes = captureRows(ownedCapture.captures);
assert.deepEqual(capturedLanes.map(lane => captureRow(lane.data).environment), ['alpine186', 'debian186']);
const firstLane = capturedLanes[0]; assert.ok(firstLane);
const firstData = captureRow(firstLane.data), firstSession = captureRows(firstData.sessions)[0]; assert.ok(firstSession);
const firstCatalog = captureRow(firstSession.catalog);

function binding(changes: Partial<ContextPolicyBinding> = {}): ContextPolicyBinding {
  return { dimension: 'subject', column: 'user_id', columnType: 'uuid', requireNotNull: true,
    dimensionType: 'uuid', settingKey: 'app.user_id', columnNumber: 1, columnTypeOid: 2950,
    columnTypeNamespace: 'pg_catalog', columnTypeKind: 'b', collationOid: 0,
    collationNamespace: null, collationName: null, collationDeterministic: null, ...changes };
}
function input(changes: Partial<ContextPolicyDeparseInput> = {}): ContextPolicyDeparseInput {
  return { profile: 'pg18-context-v2', serverVersionNum: 180006, relationOid: 4242, runtimeRoleOid: 2,
    bindings: { subject: binding() }, using: { op: 'eq', binding: 'subject' }, withCheck: { op: 'eq', binding: 'subject' },
    policies: [{ oid: 6000, command: '*', permissive: true, roleOids: [2], usingPresent: true, checkPresent: true, dependencies: [] }], ...changes };
}
class CatalogWitness implements CatalogConnection {
  deparseCalls = 0;
  readonly metadata: CatalogRow[] = [{ oid: '6000', command: '*', permissive: true, roles: ['2'], using_present: true, check_present: true }];
  readonly dependencies: CatalogRow[] = [];
  async query(config: { text: string; values: unknown[] }): Promise<{ rows: CatalogRow[] }> {
    if (config.text.includes('pg_catalog.pg_get_expr(')) { this.deparseCalls++; assert.fail('deparse must not be called'); }
    if (config.text.includes('FROM pg_catalog.pg_policy')) return { rows: this.metadata };
    if (config.text.includes('FROM pg_catalog.pg_depend')) return { rows: this.dependencies };
    assert.fail('query outside closed metadata paths');
  }
}
test('CTX doctor missing identity: inconclusive and ZERO deparse, regardless of target expression', async () => {
  positiveBaseline();
  const gate = contextPolicyDeparseEligibility(input()); assert.equal(gate.status, 'inconclusive');
  assert.equal(gate.reason, 'POLICY_IDENTITIES_MISSING');
  const connection = new CatalogWitness(); const { policies: _policies, ...context } = input();
  const result = await catalogPolicies(connection, 4242, () => {}, context);
  assert.equal(connection.deparseCalls, 0); assert.equal(result.decision.status, 'inconclusive');
  const target = recognizeContextPolicyProfile({ ...context, policies: [{ oid: 6000, command: '*', permissive: true, roleOids: [2], dependencies: [],
    usingExpression: 'CANARY_NOT_OWNED_CAPTURE', checkExpression: 'CANARY_NOT_OWNED_CAPTURE' }] });
  assert.notEqual(target.status, 'recognized');
});

for (const className of ['pg_type', 'pg_proc', 'pg_operator', 'pg_collation', 'unknown']) test(`CTX ${className} custom/shadow dependency has zero deparse`, async () => {
  positiveBaseline();
  const witness = new CatalogWitness(); witness.dependencies.push({ class_name: className, oid: '9000', sub_id: 0,
    namespace: 'custom', name: 'custom_output', implementation_namespace: 'custom' });
  const { policies: _policies, ...metadata } = input(); const result = await catalogPolicies(witness, 4242, () => {}, metadata);
  assert.equal(witness.deparseCalls, 0); assert.equal(result.decision.status, 'unsupported');
});
for (const change of [{ check_present: false }, { command: 'r' }, { roles: ['0'] }]) test(`CTX policy drift ${JSON.stringify(change)} has zero deparse`, async () => {
  positiveBaseline();
  const witness = new CatalogWitness(); witness.metadata[0] = { ...witness.metadata[0], ...change };
  const { policies: _policies, ...metadata } = input(); const result = await catalogPolicies(witness, 4242, () => {}, metadata);
  assert.equal(witness.deparseCalls, 0); assert.equal(result.decision.status, 'finding');
});
test('CTX extra permissive policy is retained and diagnosed before deparse', async () => {
  positiveBaseline();
  const witness = new CatalogWitness(); witness.metadata.push({ ...witness.metadata[0], oid: '6001' });
  const { policies: _policies, ...metadata } = input(); const result = await catalogPolicies(witness, 4242, () => {}, metadata);
  assert.equal(witness.deparseCalls, 0); assert.deepEqual(result.decision, { status: 'finding', reason: 'POLICY_EXTRA_PERMISSIVE' });
  assert.equal(result.policyCount, 2);
});

const badBindings: readonly Partial<ContextPolicyBinding>[] = [
  { columnNumber: 0 }, { columnTypeOid: 9000 }, { columnTypeNamespace: 'shadow' }, { columnTypeKind: 'd' },
  { collationOid: 9000 }, { collationNamespace: 'custom' }, { collationDeterministic: false },
  { column: 'outside_supported_class' }, { settingKey: "app.user_id');SELECT 1--" },
  { dimensionType: 'uuid[]' },
];
for (const changes of badBindings) test(`CTX invalid binding metadata ${JSON.stringify(changes)} stops before deparse`, async () => {
  positiveBaseline();
  const connection = new CatalogWitness(), context = input({ bindings: { subject: binding(changes) } });
  const { policies: _policies, ...metadata } = context;
  const result = await catalogPolicies(connection, 4242, () => {}, metadata);
  assert.equal(connection.deparseCalls, 0); assert.notEqual(result.decision.status, 'recognized');
  assert.equal(contextPolicyDeparseEligibility(context).status, 'unsupported');
});
test('CTX unknown complete-looking build/type/cast evidence never authorizes a deparse', async () => {
  positiveBaseline();
  // Deliberately synthetic UNKNOWN identity, not a positive observation or a
  // copy of an actual target used as expected. Valid before and after D2.
  const identity: ContextPolicyCatalogIdentity = {
    serverBuild: 'UNOBSERVED_BUILD_CANARY', serverVersionNum: 180006, databaseCollation: 'unknown', databaseCtype: 'unknown',
    serverEncoding: 'UTF8', clientEncoding: 'UTF8', maxIdentifierLength: 63, databaseLocaleProvider: 'c',
    databaseLocale: null, databaseIcuRules: null, databaseCollationVersion: null,
    functions: [], operators: [], types: [], contextFunctions: [], casts: [],
  };
  for (const catalogIdentity of [identity, { ...identity, maxIdentifierLength: 64 }, { ...identity, serverVersionNum: 180007 }]) {
    const connection = new CatalogWitness(), { policies: _policies, ...metadata } = input({ catalogIdentity });
    const result = await catalogPolicies(connection, 4242, () => {}, metadata);
    assert.equal(connection.deparseCalls, 0); assert.ok(['unsupported', 'inconclusive'].includes(result.decision.status));
  }
});
test('CTX allOf4 is valid intention but unsupported matcher; no invented observation', () => {
  positiveBaseline();
  const bindings = Object.fromEntries(Array.from({ length: 4 }, (_, n) => [`b${n}`, binding({ dimension: `d${n}`, column: `ctx_${n}`, columnNumber: n + 1, settingKey: `app.d${n}` })]));
  const predicate = { op: 'allOf' as const, terms: Object.keys(bindings).map(name => ({ op: 'eq' as const, binding: name })) };
  assert.deepEqual(contextPolicyDeparseEligibility(input({ bindings, using: predicate, withCheck: predicate })),
    { status: 'unsupported', reason: 'POLICY_PREDICATE_UNSUPPORTED' });
});

test('CTX slot renderer independent encoding goldens, byte boundaries and adversarial syntax', () => {
  positiveBaseline();
  for (const [source, expected] of [['organization_id', 'organization_id'], ['select_id', 'select_id'], ['ctx_select', 'ctx_select'],
    ['Subject ID', '"Subject ID"'], ['Organization "ID', '"Organization ""ID"'], ['User ID ', '"User ID "']] as const) {
    assert.equal(renderPolicyIdentifier(source), expected);
  }
  assert.equal(renderPolicyIdentifier(`ctx_${'a'.repeat(59)}`), `ctx_${'a'.repeat(59)}`);
  assert.equal(renderPolicyIdentifier(`ctx_${'a'.repeat(60)}`), null);
  for (const value of ['user', 'select', 'schema.user_id', 'é_id', 'user_id\n', 'User; DROP', 'User\nID', '"user_id"', '\ud800']) assert.equal(renderPolicyIdentifier(value), null);
  assert.equal(renderPolicySettingLiteral('custom.subject'), "'custom.subject'");
  assert.equal(renderPolicySettingLiteral(`app.${'a'.repeat(59)}`), `'app.${'a'.repeat(59)}'`);
  for (const value of ['app.key\n', "app.key'", 'app.x\\y', 'app.key.extra', `app.${'a'.repeat(60)}`]) assert.equal(renderPolicySettingLiteral(value), null);
  // Synthetic trusted template tests slot substitution only, NOT pg_get_expr
  // goldens. The independent observed byte goldens are replayed below.
  const parts: readonly PolicyTemplatePart[] = ['(', { leaf: 0, slot: 'column' }, ' = ', { leaf: 0, slot: 'setting' }, ')'];
  assert.equal(renderPolicyTemplate(parts, [{ op: 'eq', binding: 'subject' }], { subject: binding({ column: 'Subject ID', settingKey: 'custom.subject' }) }), '("Subject ID" = \'custom.subject\')');
  assert.equal(renderPolicyTemplate(parts, [], {}), null);
});
test('CTX dependency instantiation preserves multiplicity/order and refuses missing binding, not inferred counts', () => {
  positiveBaseline();
  assert.deepEqual(instantiatePolicyDependencies([{ className: 'pg_class', binding: null }, { className: 'pg_class', binding: 0 }, { className: 'pg_class', binding: 0 }], 42, [7]), [
    { className: 'pg_class', objectOid: 42, subId: 0, namespace: null, name: null, implementationNamespace: null },
    { className: 'pg_class', objectOid: 42, subId: 7, namespace: null, name: null, implementationNamespace: null },
    { className: 'pg_class', objectOid: 42, subId: 7, namespace: null, name: null, implementationNamespace: null },
  ]);
  assert.equal(instantiatePolicyDependencies([{ className: 'pg_class', binding: 1 }], 42, [7]), null);
});

// This JSON is QA-owned stdout, never a product registry or a target supplied by
// an operator. No fixture generator/renderer is used to manufacture expected SQL.
type CaptureRow = Record<string, unknown>;
function captureRow(value: unknown): CaptureRow {
  assert.ok(typeof value === 'object' && value !== null && !Array.isArray(value));
  return value as CaptureRow;
}
function captureRows(value: unknown): CaptureRow[] { assert.ok(Array.isArray(value)); return value.map(captureRow); }
function captureText(value: unknown): string { assert.equal(typeof value, 'string'); return value as string; }
function captureNullableText(value: unknown): string | null { return value === null ? null : captureText(value); }
function captureBool(value: unknown): boolean { assert.equal(typeof value, 'boolean'); return value as boolean; }
function captureInt(value: unknown): number {
  // OIDs are JSON strings, attnums/backend PIDs are numbers. Reject coercions of
  // null/booleans/whitespace/floats instead of silently manufacturing catalog IDs.
  assert.ok(typeof value === 'number' || (typeof value === 'string' && /^(0|[1-9][0-9]*)$/.test(value)));
  const parsed = Number(value); assert.ok(Number.isSafeInteger(parsed) && parsed >= 0); return parsed;
}
function captureOne(values: readonly CaptureRow[]): CaptureRow { assert.equal(values.length, 1); const result = values[0]; assert.ok(result); return result; }
function capturedIdentity(catalog: CaptureRow): ContextPolicyCatalogIdentity {
  const settings = captureRow(catalog.settings), database = captureRow(catalog.database);
  assert.equal(settings.encoding, 'UTF8');
  const functions = captureRows(catalog.functions), types = captureRows(catalog.types);
  // These argument labels are the closed four built-ins, validated against the
  // captured OID argument vectors, NOT SQL generated from the target expression.
  const legacyArguments: Readonly<Record<number, readonly [string, string]>> = {
    67: ['25 25', 'text, text'], 2077: ['25', 'text'], 2956: ['2950 2950', 'uuid, uuid'], 3294: ['25 16', 'text, boolean'],
  };
  const functionOid = (name: unknown): number => captureInt(captureOne(functions.filter(fn => fn.name === captureText(name))).oid);
  // Project the independent Q3 rows through the declared SQL selection, not the
  // registry contents or a trial recognition result. pg_catalog is namespace11
  // in this capture (also checked for its types/operators). Other collations
  // remain in catalog.collations and its five-row provenance witness below.
  const collations = captureRows(catalog.collations)
    .filter(collation => captureInt(collation.collnamespace) === 11 && captureText(collation.collname) === 'default')
    .map(collation => ({ oid: captureInt(collation.oid), namespace: 'pg_catalog', name: captureText(collation.collname),
      provider: captureText(collation.collprovider), encoding: collation.collencoding === -1 ? -1 : captureInt(collation.collencoding),
      deterministic: captureBool(collation.collisdeterministic), locale: captureNullableText(collation.colllocale),
      collate: captureNullableText(collation.collcollate), ctype: captureNullableText(collation.collctype),
      rules: captureNullableText(collation.collicurules), version: captureNullableText(collation.collversion) }));
  assert.equal(collations.length, 1, 'CAPTURE_DEFAULT_COLLATION_CARDINALITY');
  assert.deepEqual(collations, [{ oid: 100, namespace: 'pg_catalog', name: 'default', provider: 'd', encoding: -1,
    deterministic: true, locale: null, collate: null, ctype: null, rules: null, version: null }]);
  return {
    serverBuild: captureText(settings.version), serverVersionNum: captureInt(settings.serverVersionNum),
    // Q3 has server encoding, not a separately queried client_encoding field.
    // UTF8 here is the controlled replay client's setting, NOT a claimed extra
    // observation. Connected doctor must obtain/validate its own actual value.
    serverEncoding: captureText(settings.encoding), clientEncoding: 'UTF8',
    maxIdentifierLength: captureInt(settings.maxIdentifierLength), databaseCollation: captureText(settings.lcCollate),
    databaseCtype: captureText(settings.lcCtype), databaseLocaleProvider: captureText(database.datlocprovider),
    databaseLocale: captureNullableText(database.datlocale), databaseIcuRules: captureNullableText(database.daticurules),
    databaseCollationVersion: captureNullableText(database.datcollversion),
    functions: functions.filter(fn => Object.hasOwn(legacyArguments, captureInt(fn.oid))).map(fn => {
      const args = legacyArguments[captureInt(fn.oid)]; assert.ok(args); assert.equal(fn.argTypes, args[0]);
      return { oid: captureInt(fn.oid), namespace: captureText(fn.namespace), name: captureText(fn.name), arguments: args[1], returnTypeOid: captureInt(fn.returnType) };
    }),
    operators: captureRows(catalog.operators).filter(op => [98, 2972].includes(captureInt(op.oid))).map(op => {
      assert.equal(captureInt(op.oprnamespace), 11);
      return { oid: captureInt(op.oid), namespace: 'pg_catalog', name: captureText(op.oprname),
        leftTypeOid: captureInt(op.oprleft), rightTypeOid: captureInt(op.oprright), implementationOid: functionOid(op.oprcode) };
    }),
    // bool binary functions were observed as regproc names only. The explicit
    // D2 optional name fields preserve those bytes without guessing OIDs.
    types: types.filter(type => ['bool', 'text', 'uuid', '_uuid'].includes(captureText(type.typname))).map(type => {
      assert.equal(captureInt(type.typnamespace), 11);
      return { oid: captureInt(type.oid), namespace: 'pg_catalog', name: captureText(type.typname), kind: captureText(type.typtype),
        elementTypeOid: captureInt(type.typelem), arrayTypeOid: captureInt(type.typarray), baseTypeOid: captureInt(type.typbasetype),
        inputFunctionOid: functionOid(type.typinput), outputFunctionOid: functionOid(type.typoutput),
        ...(type.typname === 'bool'
          ? { receiveFunctionName: captureText(type.typreceive), sendFunctionName: captureText(type.typsend) }
          : { receiveFunctionOid: functionOid(type.typreceive), sendFunctionOid: functionOid(type.typsend) }), collationOid: captureInt(type.typcollation) };
    }),
    contextFunctions: functions.map(fn => ({ oid: captureInt(fn.oid), namespace: captureText(fn.namespace), name: captureText(fn.name),
      argumentTypeOids: captureText(fn.argTypes).split(' ').map(captureInt), returnTypeOid: captureInt(fn.returnType),
      // Q3 observes prolang OID, not lanname. Preserve the observation; do not
      // infer language names or introduce absent quote_literal/format_type rows.
      language: String(captureInt(fn.language)), source: captureText(fn.source), kind: captureText(fn.kind),
      volatility: captureText(fn.volatility), strict: captureBool(fn.strict), securityDefiner: captureBool(fn.securityDefiner) })),
    casts: captureRows(catalog.casts).map(cast => ({ oid: captureInt(cast.oid), sourceTypeOid: captureInt(cast.castsource),
      targetTypeOid: captureInt(cast.casttarget), functionOid: captureInt(cast.castfunc), context: captureText(cast.castcontext), method: captureText(cast.castmethod) })),
    collations,
  };
}

function capturedInput(catalog: CaptureRow, source: CaptureRow, schema = 'context_capture'): ContextPolicyProfileInput {
  const policy = captureOne(captureRows(catalog.policies).filter(policy => policy.schema === schema && policy.table === source.name));
  const columns = captureRows(policy.columns), bindings: Record<string, ContextPolicyBinding> = {}, terms: InventoryPolicyLeaf[] = [];
  const sources = captureRows(source.columns);
  assert.equal(source.signature, sources.map(column => column.kind).join('+'));
  for (const [index, sourceColumn] of sources.entries()) {
    const column = captureOne(columns.filter(column => column.name === sourceColumn.name));
    const kind = captureText(sourceColumn.kind); assert.ok(['text', 'uuid', 'member'].includes(kind));
    const scalar = kind === 'text' ? 'text' : 'uuid';
    const type = captureOne(captureRows(catalog.types).filter(type => captureInt(type.oid) === captureInt(column.typeOid)));
    assert.equal(type.typname, scalar); assert.equal(captureInt(type.typnamespace), 11); assert.equal(column.notNull, true);
    const collationOid = captureInt(column.collationOid);
    const collation = collationOid === 0 ? undefined : captureOne(captureRows(catalog.collations).filter(co => captureInt(co.oid) === collationOid));
    if (collation) assert.equal(captureInt(collation.collnamespace), 11);
    const name = `b${index}`;
    bindings[name] = { dimension: `d${index}`, column: captureText(column.name), columnType: scalar, requireNotNull: captureBool(column.notNull),
      dimensionType: kind === 'member' ? 'uuid[]' : scalar, settingKey: captureText(sourceColumn.key),
      columnNumber: captureInt(column.attnum), columnTypeOid: captureInt(column.typeOid), columnTypeNamespace: 'pg_catalog', columnTypeKind: captureText(type.typtype),
      collationOid, collationNamespace: collation ? 'pg_catalog' : null, collationName: collation ? captureText(collation.collname) : null,
      collationDeterministic: collation ? captureBool(collation.collisdeterministic) : null };
    terms.push({ op: kind === 'member' ? 'memberOf' : 'eq', binding: name });
  }
  const first = terms[0]; assert.ok(first);
  const predicate: InventoryPolicyPredicate = terms.length === 1 ? first : { op: 'allOf', terms };
  assert.equal(policy.rls, true); assert.equal(policy.force, true);
  const roles = policy.roles; assert.ok(Array.isArray(roles)); assert.equal(roles.length, 1);
  // All references are actual captured OIDs, with duplicates retained. Resolving
  // class IDs via the captured catalogClasses avoids guessed class labels.
  const dependencies = captureRows(policy.dependencies).map(dep => {
    assert.equal(captureInt(dep.classId), 3256); assert.equal(captureInt(dep.objectId), captureInt(policy.oid));
    assert.equal(captureInt(dep.objectSubId), 0); assert.ok(['a', 'n'].includes(captureText(dep.type)));
    const className = captureText(captureOne(captureRows(catalog.catalogClasses).filter(cls => captureInt(cls.oid) === captureInt(dep.refClassId))).name);
    assert.equal(className, 'pg_class');
    return { className, objectOid: captureInt(dep.refObjectId), subId: captureInt(dep.refObjectSubId), namespace: null, name: null, implementationNamespace: null };
  });
  return { profile: 'pg18-context-v2', serverVersionNum: captureInt(captureRow(catalog.settings).serverVersionNum),
    relationOid: captureInt(policy.relationOid), runtimeRoleOid: captureInt(roles[0]), bindings, using: predicate, withCheck: predicate,
    catalogIdentity: capturedIdentity(catalog), policies: [{ oid: captureInt(policy.oid), command: captureText(policy.command),
      permissive: captureBool(policy.permissive), roleOids: roles.map(captureInt), dependencies,
      usingExpression: captureText(policy.using), checkExpression: captureText(policy.withCheck) }] };
}

function deparseInput(value: ContextPolicyProfileInput): ContextPolicyDeparseInput {
  return { ...value, policies: value.policies.map(policy => ({ ...policy,
    usingPresent: policy.usingExpression !== null && policy.usingExpression.length > 0,
    checkPresent: policy.checkExpression !== null && policy.checkExpression.length > 0 })) };
}
class CapturedCatalog implements CatalogConnection {
  readonly calls: { text: string; values: unknown[] }[] = [];
  constructor(readonly value: ContextPolicyProfileInput) {}
  async query(config: { text: string; values: unknown[] }): Promise<{ rows: CatalogRow[] }> {
    this.calls.push({ text: config.text, values: [...config.values] });
    const policy = this.value.policies[0]; assert.ok(policy);
    if (config.text.includes('pg_catalog.pg_get_expr(')) {
      assert.deepEqual(config.values, [this.value.relationOid, policy.oid]);
      return { rows: [{ oid: String(policy.oid), using_expression: policy.usingExpression, check_expression: policy.checkExpression }] };
    }
    if (config.text.includes('FROM pg_catalog.pg_policy')) {
      assert.deepEqual(config.values, [this.value.relationOid]);
      return { rows: deparseInput(this.value).policies.map(meta => ({ oid: String(meta.oid), command: meta.command, permissive: meta.permissive,
        roles: meta.roleOids.map(String), using_present: meta.usingPresent, check_present: meta.checkPresent })) };
    }
    if (config.text.includes('FROM pg_catalog.pg_depend')) {
      assert.equal(config.values.length, 1);
      const owner = this.value.policies.find(candidate => candidate.oid === config.values[0]); assert.ok(owner);
      return { rows: owner.dependencies.map(dep => ({ class_name: dep.className, oid: String(dep.objectOid), sub_id: dep.subId,
        namespace: dep.namespace, name: dep.name, implementation_namespace: dep.implementationNamespace })) };
    }
    assert.fail('CAPTURE_REPLAY_QUERY_OUTSIDE_CLOSED_BOUNDARY');
  }
  get deparseCalls(): number { return this.calls.filter(call => call.text.includes('pg_catalog.pg_get_expr(')).length; }
}

// Runtime source intentions are fixed from rls-context.sql, never inferred by
// parsing USING or consulting the product renderer. Non-binding id/value columns
// in those five tables are intentionally not added to the context predicate.
const runtimeSources: readonly CaptureRow[] = [
  { name: 'organization_text', signature: 'text', columns: [{ name: 'organization_id', kind: 'text', key: 'app.organization_text' }] },
  { name: 'organizations', signature: 'uuid', columns: [{ name: 'organization_id', kind: 'uuid', key: 'app.tenant_id' }] },
  { name: 'identities', signature: 'uuid', columns: [{ name: 'user_id', kind: 'uuid', key: 'app.user_id' }] },
  ...['accounts', 'children'].map(name => ({ name, signature: 'uuid+uuid+member', columns: [
    { name: 'organization_id', kind: 'uuid', key: 'app.tenant_id' }, { name: 'subject_id', kind: 'uuid', key: 'app.user_id' },
    { name: 'account_id', kind: 'member', key: 'app.account_scope' },
  ] })),
];
for (const lane of capturedLanes) {
  const data = captureRow(lane.data), sessions = captureRows(data.sessions), sources = captureRows(data.sources);
  assert.equal(sessions.length, 2); assert.equal(sources.length, 43);
  for (const [sessionIndex, session] of sessions.entries()) {
    const catalog = captureRow(session.catalog);
    const allSources = [...sources.map(source => ({ source, schema: 'context_capture' })),
      ...runtimeSources.map(source => ({ source, schema: 'context_fixture' }))];
    for (const { source, schema } of allSources) test(`CTX Q3 ${String(data.environment)}/${sessionIndex}/${schema}/${String(source.name)}: real bytes, metadata and multiset`, async () => {
      assert.equal(sha256(captureText(session.bytes)), session.sha256);
      assert.deepEqual(JSON.parse(captureText(session.bytes)) as unknown, catalog);
      const expected = captureOne(captureRows(session.expressions).filter(expr => expr.schema === schema && expr.table === source.name));
      const value = capturedInput(catalog, source, schema), policy = value.policies[0]; assert.ok(policy);
      assert.equal(policy.usingExpression, expected.using); assert.equal(policy.checkExpression, expected.withCheck);
      assert.equal(sha256(captureText(expected.using)), expected.usingSha256);
      assert.equal(sha256(captureText(expected.withCheck)), expected.withCheckSha256);
      assert.deepEqual(contextPolicyDeparseEligibility(deparseInput(value)), { status: 'eligible', reason: 'POLICY_DEPARSE_ELIGIBLE' });
      const before = structuredClone(value);
      assert.deepEqual(recognizeContextPolicyProfile(value), { status: 'recognized', reason: 'POLICY_RECOGNIZED' });
      const witness = new CapturedCatalog(value), { policies: _policies, ...context } = value;
      const result = await catalogPolicies(witness, value.relationOid, () => {}, context);
      assert.deepEqual(result.decision, { status: 'recognized', reason: 'POLICY_RECOGNIZED' });
      assert.equal(witness.deparseCalls, 1); assert.equal(result.policyCount, 1);
      assert.deepEqual(value, before, 'CAPTURE_INPUT_MUST_NOT_BE_MUTATED');
      if (source.name === 'organization_text' || source.name === 'organization_uuid') {
        const physical = value.bindings.b0; assert.ok(physical);
        assert.deepEqual(recognizePolicyProfile({ profile: 'pg18-rls-v1', serverVersionNum: value.serverVersionNum,
          relationOid: value.relationOid, runtimeRoleOid: value.runtimeRoleOid, tenantColumn: physical.column,
          tenantColumnNumber: physical.columnNumber, tenantColumnType: physical.columnType, settingKey: physical.settingKey,
          collationOid: physical.collationOid, policies: value.policies,
          ...(value.catalogIdentity ? { catalogIdentity: value.catalogIdentity } : {}) }),
        { status: 'recognized', reason: 'POLICY_RECOGNIZED' }, 'V1_ORGANIZATION_CAPTURE_MUST_RECOGNIZE');
      }
    });
  }
  test(`CTX Q3 ${String(data.environment)}: repeatability, complete signatures, keyword and quoting witnesses`, () => {
    const first = sessions[0], second = sessions[1]; assert.ok(first && second);
    const a = captureRow(first.catalog), b = captureRow(second.catalog);
    for (const catalog of [a, b]) {
      assert.equal(captureRows(catalog.collations).length, 5);
      assert.deepEqual(captureRows(catalog.collations).map(collation => captureInt(collation.oid)), [100, 950, 951, 962, 963]);
      assert.equal(capturedIdentity(catalog).collations?.length, 1);
      assert.equal(catalog.sessionUser, 'fixture_app'); assert.equal(catalog.currentUser, 'fixture_app');
      assert.deepEqual(catalog.role, { superuser: false, bypassRls: false, createDb: false, createRole: false, memberships: 0, ownsObjects: false });
      const settings = captureRow(catalog.settings);
      assert.equal(settings.serverVersionNum, '180006'); assert.equal(settings.maxIdentifierLength, '63');
      assert.equal(settings.searchPath, 'pg_catalog'); assert.equal(settings.readOnly, 'on'); assert.equal(settings.isolation, 'repeatable read');
      assert.equal(settings.lcCollate, 'en_US.utf8'); assert.equal(settings.lcCtype, 'en_US.utf8');
      assert.equal(captureRow(data.image).platform, 'linux/arm64');
    }
    assert.notEqual(a.backendPid, b.backendPid); assert.notEqual(a.backendStart, b.backendStart);
    const { backendPid: _pidA, backendStart: _startA, ...stableA } = a;
    const { backendPid: _pidB, backendStart: _startB, ...stableB } = b;
    assert.deepEqual(stableA, stableB); assert.deepEqual(first.expressions, second.expressions);
    const kinds = ['text', 'uuid', 'member'];
    const signatures = [...kinds, ...kinds.flatMap(x => kinds.map(y => `${x}+${y}`)), ...kinds.flatMap(x => kinds.flatMap(y => kinds.map(z => `${x}+${y}+${z}`)))];
    assert.deepEqual(sources.filter(source => captureText(source.name).startsWith('grammar_')).map(source => source.signature), signatures);
    assert.equal(captureRows(a.functions).length, 23); assert.equal(captureRows(a.types).length, 7);
    assert.equal(captureRows(a.operators).length, 3); assert.equal(captureRows(a.casts).length, 18);
    assert.equal(captureRows(a.policies).length, 48); assert.equal(captureRows(a.keywords).length, 494); assert.equal(captureRows(a.quotes).length, 14);
    const histogram: Record<string, number> = {};
    for (const policy of captureRows(a.policies)) {
      const count = String(captureRows(policy.dependencies).length); histogram[count] = (histogram[count] ?? 0) + 1;
    }
    assert.deepEqual(histogram, { '3': 9, '5': 9, '7': 30 });
    for (const keyword of captureRows(a.keywords)) {
      const word = captureText(keyword.word);
      assert.equal(/^(?:[a-z][a-z0-9_]*_id|ctx_[a-z0-9_]+)$/.test(word), false);
    }
    for (const quote of captureRows(a.quotes)) assert.equal(renderPolicyIdentifier(captureText(quote.name)), quote.quoted);
    assert.deepEqual(captureRow(captureRow(lane.lifecycle).cleanup), { containerAbsent: true, networkAbsent: true });
  });
}

function observedValue(name = 'grammar_17'): ContextPolicyProfileInput {
  return capturedInput(firstCatalog, captureOne(captureRows(firstData.sources).filter(source => source.name === name)));
}
function positiveBaseline(): ContextPolicyProfileInput {
  const baseline = observedValue();
  assert.deepEqual(contextPolicyDeparseEligibility(deparseInput(baseline)),
    { status: 'eligible', reason: 'POLICY_DEPARSE_ELIGIBLE' }, 'POSITIVE_BASELINE_PRECONDITION_ELIGIBILITY');
  assert.deepEqual(recognizeContextPolicyProfile(baseline),
    { status: 'recognized', reason: 'POLICY_RECOGNIZED' }, 'POSITIVE_BASELINE_PRECONDITION_RECOGNITION');
  return baseline;
}
type MutateObserved = (value: ContextPolicyProfileInput) => ContextPolicyProfileInput;
const changePolicy = (value: ContextPolicyProfileInput, changes: Partial<CatalogPolicy>): ContextPolicyProfileInput => {
  const original = value.policies[0]; assert.ok(original); return { ...value, policies: [{ ...original, ...changes }] };
};
const guardMutations: readonly (readonly [string, MutateObserved])[] = [
  ['unresolved relation', value => ({ ...value, relationOid: 0 })],
  ['unresolved attribute', value => ({ ...value, bindings: { ...value.bindings, b0: { ...value.bindings.b0!, columnNumber: 0 } } })],
  ['custom collation', value => ({ ...value, bindings: { ...value.bindings, b0: { ...value.bindings.b0!, collationOid: 9000 } } })],
  ['shadow column type', value => ({ ...value, bindings: { ...value.bindings, b0: { ...value.bindings.b0!, columnTypeNamespace: 'context_shadow' } } })],
  ['identifier outside observed classes', value => ({ ...value, bindings: { ...value.bindings, b0: { ...value.bindings.b0!, column: 'organization' } } })],
  ['foreign relation edge', value => changePolicy(value, { dependencies: value.policies[0]!.dependencies.map(edge => ({ ...edge, objectOid: edge.objectOid + 1 })) })],
  ['extra repeated edge', value => changePolicy(value, { dependencies: [...value.policies[0]!.dependencies, value.policies[0]!.dependencies[1]!] })],
  ['lost repeated edge', value => changePolicy(value, { dependencies: value.policies[0]!.dependencies.filter((_edge, index) => index !== 2) })],
  ['same count wrong multiplicity', value => changePolicy(value, { dependencies: value.policies[0]!.dependencies.map((edge, index) => index === 2 ? value.policies[0]!.dependencies[0]! : edge) })],
  ['attribute not in bindings', value => changePolicy(value, { dependencies: value.policies[0]!.dependencies.map(edge => edge.subId ? { ...edge, subId: 99 } : edge) })],
  ['custom function', value => changePolicy(value, { dependencies: [...value.policies[0]!.dependencies, { className: 'pg_proc', objectOid: 9000, subId: 0, namespace: 'context_shadow', name: 'current_setting', implementationNamespace: 'context_shadow' }] })],
  ['role', value => changePolicy(value, { roleOids: [0] })],
  ['command', value => changePolicy(value, { command: 'r' })],
  ['restrictive', value => changePolicy(value, { permissive: false })],
  ['missing check', value => changePolicy(value, { checkExpression: null })],
  ['extra permissive', value => ({ ...value, policies: [...value.policies, { ...value.policies[0]!, oid: 99999 }] })],
];
for (const [label, mutate] of guardMutations) test(`CTX observed counterproof ${label}: ZERO deparse`, async () => {
  const baseline = positiveBaseline();
  const value = mutate(structuredClone(baseline)), witness = new CapturedCatalog(value), { policies: _policies, ...context } = value;
  assert.equal(witness.deparseCalls, 0);
  const result = await catalogPolicies(witness, value.relationOid, () => {}, context);
  assert.equal(witness.deparseCalls, 0); assert.notEqual(result.decision.status, 'recognized');
});

const identityChanges: readonly (readonly [string, (identity: ContextPolicyCatalogIdentity) => ContextPolicyCatalogIdentity])[] = [
  ['build', identity => ({ ...identity, serverBuild: `${identity.serverBuild} unobserved` })],
  ['version', identity => ({ ...identity, serverVersionNum: 180007 })],
  ['locale', identity => ({ ...identity, databaseLocale: 'C' })],
  ['collate', identity => ({ ...identity, databaseCollation: 'C' })],
  ['ctype', identity => ({ ...identity, databaseCtype: 'C' })],
  ['locale provider', identity => ({ ...identity, databaseLocaleProvider: 'i' })],
  ['collation version', identity => ({ ...identity, databaseCollationVersion: 'unobserved' })],
  ['encoding', identity => ({ ...identity, serverEncoding: 'LATIN1' })],
  ['client encoding', identity => ({ ...identity, clientEncoding: 'LATIN1' })],
  ['identifier length', identity => ({ ...identity, maxIdentifierLength: 64 })],
  ['function set', identity => ({ ...identity, contextFunctions: identity.contextFunctions.slice(1) })],
  ['function implementation', identity => ({ ...identity, contextFunctions: identity.contextFunctions.map((fn, index) => index === 0 ? { ...fn, source: 'shadow' } : fn) })],
  ['function argument order', identity => ({ ...identity, contextFunctions: identity.contextFunctions.map(fn => fn.oid === 3294 ? { ...fn, argumentTypeOids: [16, 25] } : fn) })],
  ['operator implementation', identity => ({ ...identity, operators: identity.operators.map(op => ({ ...op, implementationOid: 9000 })) })],
  ['array element', identity => ({ ...identity, types: identity.types.map(type => type.name === '_uuid' ? { ...type, elementTypeOid: 25 } : type) })],
  ['type I/O', identity => ({ ...identity, types: identity.types.map(type => type.name === 'uuid' ? { ...type, inputFunctionOid: 9000 } : type) })],
  ['cast edge', identity => ({ ...identity, casts: identity.casts.map((cast, index) => index === 0 ? { ...cast, functionOid: 9000 } : cast) })],
  ['cast multiplicity', identity => ({ ...identity, casts: [...identity.casts, identity.casts[0]!] })],
  ['bool transport name', identity => ({ ...identity, types: identity.types.map(type => type.name === 'bool' ? { ...type, receiveFunctionName: 'shadow_boolrecv' } : type) })],
  ['collation identity', identity => ({ ...identity, collations: identity.collations?.map(collation => ({ ...collation, provider: 'x' })) ?? [] })],
];
for (const [label, mutate] of identityChanges) test(`CTX captured identity drift ${label}: ZERO deparse`, async () => {
  const baseline = structuredClone(positiveBaseline()); assert.ok(baseline.catalogIdentity);
  const value = { ...baseline, catalogIdentity: mutate(baseline.catalogIdentity) }, witness = new CapturedCatalog(value);
  assert.equal(witness.deparseCalls, 0);
  const { policies: _policies, ...context } = value;
  const result = await catalogPolicies(witness, value.relationOid, () => {}, context);
  assert.equal(witness.deparseCalls, 0); assert.deepEqual(result.decision, { status: 'unsupported', reason: 'POLICY_IDENTITIES_UNSUPPORTED' });
});

test('CTX observed identity/dependency row order is immaterial; SQL and argument vectors remain ordered', () => {
  const value = structuredClone(positiveBaseline()), identity = value.catalogIdentity; assert.ok(identity);
  const reordered = { ...value, policies: value.policies.map(policy => ({ ...policy, dependencies: [...policy.dependencies].reverse() })),
    catalogIdentity: { ...identity, functions: [...identity.functions].reverse(), operators: [...identity.operators].reverse(),
      types: [...identity.types].reverse(), contextFunctions: [...identity.contextFunctions].reverse(), casts: [...identity.casts].reverse(),
      collations: [...(identity.collations ?? [])].reverse() } };
  assert.deepEqual(recognizeContextPolicyProfile(reordered), { status: 'recognized', reason: 'POLICY_RECOGNIZED' });
});

for (const [label, mutate] of [
  ['key', (value: ContextPolicyProfileInput) => ({ ...value, bindings: { ...value.bindings, b0: { ...value.bindings.b0!, settingKey: 'app.different_key' } } })],
  ['column', (value: ContextPolicyProfileInput) => ({ ...value, bindings: { ...value.bindings, b0: { ...value.bindings.b0!, column: 'different_id' } } })],
  ['WITH CHECK different from USING', (value: ContextPolicyProfileInput) => changePolicy(value, { checkExpression: 'true' })],
  ['OR true', (value: ContextPolicyProfileInput) => changePolicy(value, { usingExpression: `${value.policies[0]!.usingExpression} OR true` })],
  ['subquery', (value: ContextPolicyProfileInput) => changePolicy(value, { usingExpression: '(EXISTS (SELECT 1))' })],
  ['custom function bytes', (value: ContextPolicyProfileInput) => changePolicy(value, { usingExpression: '(context_shadow.check_access())' })],
  ['whitespace', (value: ContextPolicyProfileInput) => changePolicy(value, { usingExpression: `${value.policies[0]!.usingExpression} ` })],
  ['order', (value: ContextPolicyProfileInput) => {
    assert.equal(value.using.op, 'allOf'); if (value.using.op !== 'allOf') assert.fail();
    return { ...value, using: { op: 'allOf' as const, terms: [...value.using.terms].reverse() } };
  }],
] satisfies readonly (readonly [string, MutateObserved])[]) test(`CTX expression/intention drift ${label}: never recognized, no unsafe claim`, () => {
  const baseline = positiveBaseline();
  const result = recognizeContextPolicyProfile(mutate(structuredClone(baseline)));
  assert.ok(['unsupported', 'inconclusive'].includes(result.status));
});

for (let count = 4; count <= 16; count++) test(`CTX allOf${count}: parser-valid intention remains unsupported`, () => {
  positiveBaseline();
  const bindings = Object.fromEntries(Array.from({ length: count }, (_, index) => [`b${index}`, binding({ dimension: `d${index}`, column: `ctx_${index}`, columnNumber: index + 1, settingKey: `app.d${index}` })]));
  const predicate: InventoryPolicyPredicate = { op: 'allOf', terms: Object.keys(bindings).map(name => ({ op: 'eq', binding: name })) };
  const document = { version: 2, dimensions: Object.fromEntries(Object.values(bindings).map(value => [value.dimension,
    { settingKey: value.settingKey, type: value.dimensionType }])), runtimeRole: 'fixture_app', schemas: ['context_fixture'], emptyIntent: false,
    tables: [{ schema: 'context_fixture', name: 'identities', scope: 'protected', forceRls: true,
      bindings: Object.fromEntries(Object.entries(bindings).map(([name, value]) => [name, { dimension: value.dimension,
        column: value.column, columnType: value.columnType, requireNotNull: value.requireNotNull }])),
      policy: { profile: 'pg18-context-v2', command: 'all', mode: 'permissive', roles: ['fixture_app'], using: predicate, withCheck: predicate } }] };
  assert.equal(parseInventoryV2Json(JSON.stringify(document)).ok, true);
  assert.deepEqual(contextPolicyDeparseEligibility(input({ bindings, using: predicate, withCheck: predicate })),
    { status: 'unsupported', reason: 'POLICY_PREDICATE_UNSUPPORTED' });
});
