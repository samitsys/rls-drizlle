// Pure historical-data replay + independent contract counterproofs. No pg, Docker,
// client, socket, product runner or scripts from the evidence are imported/executed.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { recognizePolicyProfile } from '../src/cli/policy-profile.js';
import type { CatalogPolicy, PolicyCatalogIdentity, PolicyDependency, PolicyProfileInput,
  PolicyProfileResult } from '../src/cli/policy-profile.js';

type Row = Record<string, unknown>;
function row(value: unknown): Row {
  assert.ok(typeof value === 'object' && value !== null && !Array.isArray(value), 'CAPTURE_OBJECT_REQUIRED');
  return value as Row;
}
function list(value: unknown): unknown[] { assert.ok(Array.isArray(value)); return value; }
function text(value: unknown): string { assert.equal(typeof value, 'string'); return value as string; }
function number(value: unknown): number {
  assert.ok(typeof value === 'number' && Number.isSafeInteger(value) && value >= 0);
  return value;
}
function boolean(value: unknown): boolean { assert.equal(typeof value, 'boolean'); return value as boolean; }
function one(values: readonly Row[]): Row { assert.equal(values.length, 1); const first = values[0]; assert.ok(first); return first; }
const rows = (value: unknown): Row[] => list(value).map(row);
const dataBytes = await readFile(new URL('../../../../docs/implementation/evidence/013-fixtures.json', import.meta.url));
assert.equal(createHash('sha256').update(dataBytes).digest('hex'), '0da4702239b02a06543b5f226f1af13a2f51b527e5970bfab50df391d9e233db');
const data: unknown = JSON.parse(dataBytes.toString('utf8'));
const artifact = row(data);
const capture = row(artifact.capture);
const sessions = rows(capture.baselineSessions);
assert.equal(sessions.length, 2, 'TWO_CAPTURED_SESSIONS_REQUIRED');
const capturedCases = rows(artifact.runReports).flatMap(report => rows(report.cases));

// Expected contract fixed independently of the matcher and its return value.
const profiles = [
  { name: 'text', schema: 'Fixture Text', tables: ['parents', 'children'], column: 'tenant_id', type: 'text', key: 'app.tenant_id', collation: 100,
    expression: "(tenant_id = NULLIF(current_setting('app.tenant_id'::text, true), ''::text))" },
  { name: 'uuid', schema: 'Fixture UUID', tables: ['Parent Records', 'Child Records'], column: 'Tenant ID', type: 'uuid', key: 'app.tenant_id', collation: 0,
    expression: '("Tenant ID" = (NULLIF(current_setting(\'app.tenant_id\'::text, true), \'\'::text))::uuid)' },
  { name: 'override', schema: 'Fixture Override', tables: ['parents', 'children'], column: 'tenant_id', type: 'text', key: 'app.fixture_tenant', collation: 100,
    expression: "(tenant_id = NULLIF(current_setting('app.fixture_tenant'::text, true), ''::text))" },
] as const;
type Profile = typeof profiles[number];

const expectedIdentity: PolicyCatalogIdentity = {
  serverBuild: 'PostgreSQL 18.6 on aarch64-unknown-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit',
  databaseCollation: 'en_US.utf8', databaseCtype: 'en_US.utf8',
  functions: [
    { oid: 67, namespace: 'pg_catalog', name: 'texteq', arguments: 'text, text', returnTypeOid: 16 },
    { oid: 2077, namespace: 'pg_catalog', name: 'current_setting', arguments: 'text', returnTypeOid: 25 },
    { oid: 2956, namespace: 'pg_catalog', name: 'uuid_eq', arguments: 'uuid, uuid', returnTypeOid: 16 },
    { oid: 3294, namespace: 'pg_catalog', name: 'current_setting', arguments: 'text, boolean', returnTypeOid: 25 },
  ],
  operators: [
    { oid: 98, namespace: 'pg_catalog', name: '=', leftTypeOid: 25, rightTypeOid: 25, implementationOid: 67 },
    { oid: 2972, namespace: 'pg_catalog', name: '=', leftTypeOid: 2950, rightTypeOid: 2950, implementationOid: 2956 },
  ],
};

function catalogIdentity(snapshot: Row): PolicyCatalogIdentity {
  const identity = row(snapshot.identity);
  const functions = rows(snapshot.functions).filter(value => value.nspname === 'pg_catalog').map(value => ({
    oid: number(value.oid), namespace: text(value.nspname), name: text(value.proname),
    arguments: text(value.arguments), returnTypeOid: number(value.prorettype),
  }));
  const operators = rows(snapshot.operators).filter(value => value.nspname === 'pg_catalog').map(value => {
    // Capture records oprcode as regproc text, not a fabricated pg_depend edge.
    // Resolve only the two independently known built-ins, witnessed in functions.
    const implementation = one(functions.filter(fn => fn.namespace === 'pg_catalog' && fn.name === value.oprcode));
    return { oid: number(value.oid), namespace: text(value.nspname), name: text(value.oprname),
      leftTypeOid: number(value.oprleft), rightTypeOid: number(value.oprright), implementationOid: number(implementation.oid) };
  });
  return { serverBuild: text(identity.build), databaseCollation: text(identity.datcollate), databaseCtype: text(identity.datctype), functions, operators };
}

function inputFromCapture(snapshot: Row, profile: Profile, name: string): PolicyProfileInput {
  const identity = row(snapshot.identity);
  assert.equal(identity.session_user, 'fixture_app');
  assert.equal(identity.current_user, 'fixture_app');
  const relation = one(rows(snapshot.tables).filter(value => value.nspname === profile.schema && value.relname === name));
  // UUID child is unchanged by all fifteen policy mutation fixtures. Resolve the
  // runtime OID there, never from the target policy that may have PUBLIC/other role.
  const witness = one(rows(snapshot.policies).filter(value => value.nspname === 'Fixture UUID' && value.relname === 'Child Records'));
  assert.deepEqual(witness.roles, ['fixture_app']);
  const runtimeRoleOid = number(list(witness.polroles)[0]);
  const column = one(rows(snapshot.columns).filter(value => value.nspname === profile.schema && value.relname === name && value.attname === profile.column));
  const policies: CatalogPolicy[] = rows(snapshot.policies).filter(value => value.nspname === profile.schema && value.relname === name).map(value => {
    const dependencies: PolicyDependency[] = rows(snapshot.dependencies).filter(dependency => dependency.nspname === profile.schema
      && dependency.relname === name && dependency.polname === value.polname).map(dependency => {
      const classes: Readonly<Record<number, string>> = { 1259: 'pg_class', 1255: 'pg_proc', 2617: 'pg_operator', 1247: 'pg_type', 3456: 'pg_collation' };
      return { className: classes[number(dependency.refclassid)] ?? 'unobserved_catalog', objectOid: number(dependency.refobjid),
        subId: number(dependency.refobjsubid), namespace: dependency.referenced_schema === null ? null : text(dependency.referenced_schema),
        name: null, implementationNamespace: null };
    });
    return { oid: number(value.oid), command: text(value.polcmd), permissive: boolean(value.polpermissive),
      roleOids: list(value.polroles).map(number), usingExpression: value.using_expr === null ? null : text(value.using_expr),
      checkExpression: value.check_expr === null ? null : text(value.check_expr), dependencies };
  });
  return { profile: 'pg18-rls-v1', serverVersionNum: Number(text(identity.version_num)), relationOid: number(relation.oid),
    runtimeRoleOid, tenantColumn: profile.column, tenantColumnNumber: 1, tenantColumnType: profile.type,
    settingKey: profile.key, collationOid: number(column.attcollation), policies, catalogIdentity: catalogIdentity(snapshot) };
}

const firstSession = sessions[0];
assert.ok(firstSession);
const textProfile = profiles[0];
const uuidProfile = profiles[1];
const baseline = inputFromCapture(firstSession, textProfile, 'parents');
const originalPolicy = baseline.policies[0];
assert.ok(originalPolicy);
const policyInput = (changes: Partial<CatalogPolicy>): PolicyProfileInput => ({ ...baseline, policies: [{ ...originalPolicy, ...changes }] });
function expect(input: PolicyProfileInput, status: PolicyProfileResult['status'], reason: PolicyProfileResult['reason']): void {
  const before = structuredClone(input);
  assert.deepEqual(recognizePolicyProfile(input), { status, reason });
  assert.deepEqual(input, before, 'PURE_PROFILE_MUST_NOT_MUTATE_INPUT');
}

for (const [sessionIndex, session] of sessions.entries()) for (const profile of profiles) for (const name of profile.tables) {
  test(`profile captured positive ${sessionIndex}/${profile.name}/${name}: exact bytes and true identities required`, () => {
    const input = inputFromCapture(session, profile, name);
    assert.deepEqual(input.catalogIdentity, expectedIdentity);
    assert.equal(input.serverVersionNum, 180006);
    assert.equal(input.collationOid, profile.collation);
    for (const policy of input.policies) {
      assert.equal(policy.usingExpression, profile.expression);
      assert.equal(policy.checkExpression, profile.expression);
    }
    expect(input, 'recognized', 'POLICY_RECOGNIZED');
  });
}

const negativeCaptures = [
  // Metadata precedes expression comparison; this capture lacks tenant-column edges.
  ['policy-true', 'unsupported', 'POLICY_DEPENDENCIES_UNSUPPORTED'],
  ['policy-wrong-key', 'unsupported', 'POLICY_EXPRESSION_UNRECOGNIZED'],
  ['policy-wrong-column', 'unsupported', 'POLICY_CUSTOM_DEPENDENCY'],
  ['policy-wrong-cast', 'unsupported', 'POLICY_EXPRESSION_UNRECOGNIZED'],
  ['policy-missing-ok-false', 'unsupported', 'POLICY_EXPRESSION_UNRECOGNIZED'],
  ['policy-missing-with-check', 'finding', 'POLICY_CLAUSE_MISSING'],
  ['policy-or-true', 'unsupported', 'POLICY_EXPRESSION_UNRECOGNIZED'],
  ['policy-public', 'finding', 'POLICY_ROLE_DRIFT'],
  ['policy-other-role', 'finding', 'POLICY_ROLE_DRIFT'],
  ['policy-permissive-extra', 'finding', 'POLICY_EXTRA_PERMISSIVE'],
  ['policy-restrictive-extra', 'unsupported', 'POLICY_DECOMPOSITION_UNSUPPORTED'],
  ['policy-command-select', 'finding', 'POLICY_COMMAND_DRIFT'],
  ['shadow-function', 'unsupported', 'POLICY_CUSTOM_DEPENDENCY'],
  ['shadow-operator', 'unsupported', 'POLICY_CUSTOM_DEPENDENCY'],
  ['shadow-cast', 'unsupported', 'POLICY_CUSTOM_DEPENDENCY'],
] as const;
for (const [kind, status, reason] of negativeCaptures) test(`profile captured counterproof ${kind}: never label-only recognition`, () => {
  const captured = one(capturedCases.filter(value => value.kind === kind));
  const profile = kind === 'policy-wrong-cast' ? uuidProfile : textProfile;
  expect(inputFromCapture(row(captured.snapshot), profile, profile.tables[0]), status, reason);
});

test('profile label alone cannot recognize: catalog identity evidence omitted', () => {
  const { catalogIdentity: omitted, ...input } = baseline;
  assert.ok(omitted);
  expect(input, 'inconclusive', 'POLICY_IDENTITIES_MISSING');
});
for (const profile of ['', 'pg18-rls-v2', 'pg18-rls-v1 ', 'PG18-RLS-V1', '__proto__']) test(`unknown profile token variant ${JSON.stringify(profile)}`, () => {
  expect({ ...baseline, profile }, 'unsupported', 'PROFILE_UNKNOWN');
});
for (const version of [180005, 180007, 170006, 0, NaN]) test(`unsupported server variant ${version}`, () => {
  expect({ ...baseline, serverVersionNum: version }, 'unsupported', 'SERVER_UNSUPPORTED');
});
for (const [label, change] of [
  ['column', { tenantColumn: 'unobserved column' }], ['key', { settingKey: 'app.unobserved' }],
  ['collation', { collationOid: 99999 }], ['type', { tenantColumnType: 'uuid' as const }],
] as const) test(`unobserved physical slot ${label} stays inconclusive`, () => {
  expect({ ...baseline, ...change }, 'inconclusive', 'POLICY_OBSERVATION_MISSING');
});
const expression = text(originalPolicy.usingExpression);
for (const [index, mutant] of [
  ` ${expression}`, `${expression} `, `${expression}\n`, `${expression}\t`, `(${expression})`,
  expression.replace('NULLIF', 'nullif'), expression.replace('current_setting', 'pg_catalog.current_setting'),
  expression.replace("'app.tenant_id'::text", "'app.tenant_id'"), expression.replace("''::text", "''"),
  expression.replace('true', 'false'), `${expression} OR true`, 'true',
].entries()) test(`SQL byte counterproof ${index}: no trim/parenthesis/cast/case/qualification normalization`, () => {
  assert.notEqual(mutant, expression);
  expect(policyInput({ usingExpression: mutant, checkExpression: mutant }), 'unsupported', 'POLICY_EXPRESSION_UNRECOGNIZED');
});
test('USING and WITH CHECK must both match the same captured template', () => {
  expect(policyInput({ checkExpression: 'true' }), 'unsupported', 'POLICY_EXPRESSION_UNRECOGNIZED');
});
for (const changes of [{ usingExpression: null }, { checkExpression: null }, { usingExpression: '' }, { checkExpression: '' }]) {
  test(`missing explicit clause ${Object.keys(changes)[0]}/${Object.values(changes)[0] === null ? 'null' : 'empty'}`, () => {
    expect(policyInput(changes), 'finding', 'POLICY_CLAUSE_MISSING');
  });
}
test('empty policy list is a concrete missing-policy finding', () => expect({ ...baseline, policies: [] }, 'finding', 'POLICY_MISSING'));
for (const [index, roleOids] of [[0], [], [baseline.runtimeRoleOid, baseline.runtimeRoleOid], [baseline.runtimeRoleOid, 99999]].entries()) {
  test(`policy role drift variant ${index}`, () => expect(policyInput({ roleOids }), 'finding', 'POLICY_ROLE_DRIFT'));
}
test('single restrictive policy is unsupported', () => expect(policyInput({ permissive: false }), 'unsupported', 'POLICY_RESTRICTIVE_UNSUPPORTED'));

for (const [label, dependencies] of [
  ['empty', []], ['missing column edge', originalPolicy.dependencies.slice(0, 2)],
  ['extra edge', [...originalPolicy.dependencies, originalPolicy.dependencies[0]!]],
  ['other relation', originalPolicy.dependencies.map(value => ({ ...value, objectOid: value.objectOid + 1 }))],
  ['other column', originalPolicy.dependencies.map(value => ({ ...value, subId: value.subId === 1 ? 4 : 0 }))],
  ['unknown catalog', originalPolicy.dependencies.map(value => ({ ...value, className: 'pg_unknown' }))],
] as const) test(`dependency multiset counterproof: ${label}`, () => {
  const result = recognizePolicyProfile(policyInput({ dependencies }));
  assert.equal(result.status, 'unsupported');
  assert.ok(['POLICY_CUSTOM_DEPENDENCY', 'POLICY_DEPENDENCIES_UNSUPPORTED'].includes(result.reason));
});
for (const className of ['pg_proc', 'pg_operator', 'pg_type', 'pg_collation']) test(`custom dependency ${className} cannot pass by expression text`, () => {
  expect(policyInput({ dependencies: [...originalPolicy.dependencies, { className, objectOid: 99999, subId: 0,
    namespace: 'Doctor Shadow', name: 'shadow', implementationNamespace: 'Doctor Shadow' }] }), 'unsupported', 'POLICY_CUSTOM_DEPENDENCY');
});
test('fabricated built-in dependency is not added to the observed three-edge multiset', () => {
  expect(policyInput({ dependencies: [...originalPolicy.dependencies, { className: 'pg_proc', objectOid: 3294, subId: 0,
    namespace: 'pg_catalog', name: 'current_setting', implementationNamespace: null }] }), 'unsupported', 'POLICY_DEPENDENCIES_UNSUPPORTED');
});

for (const [index, fn] of expectedIdentity.functions.entries()) for (const field of ['oid', 'namespace', 'name', 'arguments', 'returnTypeOid'] as const) {
  test(`true function identity required: function ${index}/${field}`, () => {
    const replacement = { ...fn, [field]: typeof fn[field] === 'number' ? Number(fn[field]) + 1 : `${fn[field]} altered` };
    expect({ ...baseline, catalogIdentity: { ...expectedIdentity,
      functions: expectedIdentity.functions.map((value, i) => i === index ? replacement : value) } }, 'unsupported', 'POLICY_IDENTITIES_UNSUPPORTED');
  });
}
for (const [index, op] of expectedIdentity.operators.entries()) for (const field of ['oid', 'namespace', 'name', 'leftTypeOid', 'rightTypeOid', 'implementationOid'] as const) {
  test(`true operator identity required: operator ${index}/${field}`, () => {
    const replacement = { ...op, [field]: typeof op[field] === 'number' ? Number(op[field]) + 1 : `${op[field]} altered` };
    expect({ ...baseline, catalogIdentity: { ...expectedIdentity,
      operators: expectedIdentity.operators.map((value, i) => i === index ? replacement : value) } }, 'unsupported', 'POLICY_IDENTITIES_UNSUPPORTED');
  });
}
for (const [label, identity] of [
  ['missing functions', { ...expectedIdentity, functions: [] }], ['missing operators', { ...expectedIdentity, operators: [] }],
  ['extra function', { ...expectedIdentity, functions: [...expectedIdentity.functions, expectedIdentity.functions[0]!] }],
  ['duplicate function replaces another', { ...expectedIdentity, functions: expectedIdentity.functions.map((value, i) => i === 1 ? expectedIdentity.functions[0]! : value) }],
  ['extra operator', { ...expectedIdentity, operators: [...expectedIdentity.operators, expectedIdentity.operators[0]!] }],
  ['wrong build', { ...expectedIdentity, serverBuild: 'PostgreSQL 18.6 unobserved build' }],
  ['wrong collate', { ...expectedIdentity, databaseCollation: 'C' }], ['wrong ctype', { ...expectedIdentity, databaseCtype: 'C' }],
] as const) test(`closed identity set required: ${label}`, () => {
  expect({ ...baseline, catalogIdentity: identity }, 'unsupported', 'POLICY_IDENTITIES_UNSUPPORTED');
});
test('catalog row order is immaterial, SQL bytes are not', () => {
  expect({ ...baseline, policies: [{ ...originalPolicy, dependencies: [...originalPolicy.dependencies].reverse() }],
    catalogIdentity: { ...expectedIdentity, functions: [...expectedIdentity.functions].reverse(), operators: [...expectedIdentity.operators].reverse() } },
  'recognized', 'POLICY_RECOGNIZED');
});

// Independent Architect contract: decomposition across commands is unsupported,
// not two permissive policies that can broaden the SAME command by OR.
test('command-disjoint SELECT/INSERT policy decomposition remains unsupported, not extra-permissive finding', () => {
  expect({ ...baseline, policies: [
    { ...originalPolicy, command: 'r', checkExpression: null },
    { ...originalPolicy, oid: originalPolicy.oid + 1, command: 'a', usingExpression: null },
  ] }, 'unsupported', 'POLICY_DECOMPOSITION_UNSUPPORTED');
});

test('independent captured sessions really differ in backend PID, not SQL bytes', () => {
  const second = sessions[1]; assert.ok(second);
  assert.notEqual(row(firstSession.identity).backend_pid, row(second.identity).backend_pid);
  assert.deepEqual(rows(firstSession.policies), rows(second.policies));
});

// Q3 adds contextual observations; it does NOT widen the three Data013 slots
// into a wildcard build/GUC/identifier equivalence rule for the legacy API.
for (const profile of profiles) test(`legacy ${profile.name}: WITH CHECK cannot borrow another observed slot`, () => {
  const value = inputFromCapture(firstSession, profile, profile.tables[0]);
  const policy = value.policies[0]; assert.ok(policy);
  const other = profiles.find(candidate => candidate.expression !== profile.expression); assert.ok(other);
  expect({ ...value, policies: [{ ...policy, checkExpression: other.expression }] }, 'unsupported', 'POLICY_EXPRESSION_UNRECOGNIZED');
});

test('legacy replay keeps the captured multiset, not a Set of the two distinct edges', () => {
  const collapsed = originalPolicy.dependencies.filter((edge, index, edges) => edges.findIndex(candidate => candidate.className === edge.className
    && candidate.objectOid === edge.objectOid && candidate.subId === edge.subId) === index);
  assert.equal(collapsed.length, 2);
  expect(policyInput({ dependencies: collapsed }), 'unsupported', 'POLICY_DEPENDENCIES_UNSUPPORTED');
});
