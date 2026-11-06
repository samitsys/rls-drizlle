import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalogPolicies, catalogRows } from '../src/cli/catalog.js';
import type { CatalogConnection, CatalogRow } from '../src/cli/catalog.js';
import type { PolicyProfileInput, PolicyCatalogIdentity } from '../src/cli/policy-profile.js';
import type { CatalogQuery } from '../src/cli/catalog.js';

type Context = Omit<PolicyProfileInput, 'policies'> & {
  readonly columnTypeOid: number;
  readonly columnTypeNamespace: string;
  readonly columnTypeKind: string;
  readonly collationNamespace: string | null;
  readonly collationName: string | null;
  readonly collationDeterministic: boolean | null;
};

function identity(): PolicyCatalogIdentity {
  return {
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
}

function context(overrides: Partial<Context> = {}): Context {
  return { profile: 'pg18-rls-v1', serverVersionNum: 180006, relationOid: 4242, runtimeRoleOid: 2,
    tenantColumn: 'tenant_id', tenantColumnNumber: 1, tenantColumnType: 'text', settingKey: 'app.tenant_id',
    collationOid: 100, columnTypeOid: 25, columnTypeNamespace: 'pg_catalog', columnTypeKind: 'b',
    collationNamespace: 'pg_catalog', collationName: 'default', collationDeterministic: true,
    catalogIdentity: identity(), ...overrides };
}

// Independent literals copied from the frozen Data013 two-session deparse, not
// rendered by the recognizer. Adapter tests prove local ordering, NOT PostgreSQL.
const expressions = {
  text: "(tenant_id = NULLIF(current_setting('app.tenant_id'::text, true), ''::text))",
  override: "(tenant_id = NULLIF(current_setting('app.fixture_tenant'::text, true), ''::text))",
  uuid: '("Tenant ID" = (NULLIF(current_setting(\'app.tenant_id\'::text, true), \'\'::text))::uuid)',
};

function dependency(overrides: CatalogRow = {}): CatalogRow {
  return { class_name: 'pg_class', oid: '4242', sub_id: 0,
    namespace: null, name: 'parents', implementation_namespace: null, ...overrides };
}

class RecordingCatalog implements CatalogConnection {
  readonly events: string[] = [];
  readonly calls: { text: string; values: unknown[] }[] = [];
  deparseCalls = 0;
  // A local reachability marker only; never calls SQL or a custom output function.
  potentialCustomOutputReached = false;
  readonly dependencies: CatalogRow[] = [dependency(), dependency({ sub_id: 1 }), dependency({ sub_id: 1 })];
  readonly metadata: CatalogRow[] = [{ oid: '6000', command: '*', permissive: true, roles: ['2'],
    using_present: true, check_present: true }];
  expression = expressions.text;
  dependencyError = false;

  async query(config: { text: string; values: unknown[] }): Promise<{ rows: CatalogRow[] }> {
    this.calls.push({ text: config.text, values: [...config.values] });
    if (config.text.includes('pg_catalog.pg_get_expr(')) {
      this.events.push('deparse'); this.deparseCalls++;
      this.potentialCustomOutputReached = this.dependencies.some(row => row.class_name === 'pg_type');
      return { rows: [{ ...this.metadata[0], using_expression: this.expression, check_expression: this.expression }] };
    }
    if (config.text.includes('FROM pg_catalog.pg_policy')) {
      this.events.push('metadata'); return { rows: this.metadata };
    }
    if (config.text.includes('FROM pg_catalog.pg_depend')) {
      this.events.push('dependencies');
      if (this.dependencyError) throw new Error('SYNTHETIC_DEPENDENCY_DENIAL');
      return { rows: this.dependencies };
    }
    assert.fail('unexpected query outside the closed metadata/deparse paths');
  }
}

function decision(result: unknown): { status: unknown; reason: unknown } {
  assert.ok(typeof result === 'object' && result !== null && 'decision' in result);
  const value = result.decision;
  assert.ok(typeof value === 'object' && value !== null && 'status' in value && 'reason' in value);
  return { status: value.status, reason: value.reason };
}

for (const [label, changes, expression] of [
  ['TEXT', {}, expressions.text],
  ['override', { settingKey: 'app.fixture_tenant' }, expressions.override],
  ['UUID quoted', { tenantColumn: 'Tenant ID', tenantColumnType: 'uuid', columnTypeOid: 2950,
    collationOid: 0, collationName: null, collationNamespace: null, collationDeterministic: null }, expressions.uuid],
] satisfies readonly (readonly [string, Partial<Context>, string])[]) {
  test(`SEC013 positive ${label}: dependencies and context before exact deparse`, async () => {
    const client = new RecordingCatalog(); client.expression = expression;
    const result = await catalogPolicies(client, 4242, () => {}, context(changes));
    assert.deepEqual(client.events, ['metadata', 'dependencies', 'deparse']);
    assert.equal(client.deparseCalls, 1);
    assert.deepEqual(decision(result), { status: 'recognized', reason: 'POLICY_RECOGNIZED' });
    assert.deepEqual(client.calls.map(call => call.values), [[4242], [6000], [4242, 6000]]);
  });
}

interface NegativeCase {
  readonly label: string;
  readonly mutate?: (client: RecordingCatalog) => void;
  readonly changes?: Partial<Context>;
}
const negatives: readonly NegativeCase[] = [
  { label: 'custom type/output dependency', mutate: client => {
    client.dependencies.push(dependency({ class_name: 'pg_type', oid: '9000', namespace: 'custom', name: 'custom_constant' }));
  } },
  { label: 'untrusted type OID even with builtin-looking labels', mutate: client => {
    client.dependencies.push(dependency({ class_name: 'pg_type', oid: '9000', namespace: 'pg_catalog', name: 'text' }));
  } },
  { label: 'custom function dependency', mutate: client => {
    client.dependencies.push(dependency({ class_name: 'pg_proc', oid: '9001', namespace: 'custom', name: 'output' }));
  } },
  { label: 'unknown dependency class', mutate: client => {
    client.dependencies.push(dependency({ class_name: 'unknown', oid: '9002' }));
  } },
  { label: 'foreign relation OID', mutate: client => { client.dependencies[0] = dependency({ oid: '9999' }); } },
  { label: 'foreign attribute number', mutate: client => { client.dependencies[1] = dependency({ sub_id: 2 }); } },
  { label: 'dependency evidence absent', mutate: client => { client.dependencies.length = 0; } },
  { label: 'TEXT label but actual custom type OID', changes: { columnTypeOid: 9000 } },
  { label: 'domain metadata despite TEXT label', changes: { columnTypeKind: 'd' } },
  { label: 'custom type namespace', changes: { columnTypeNamespace: 'custom' } },
  { label: 'unobserved collation OID', changes: { collationOid: 9003 } },
  { label: 'nondeterministic collation', changes: { collationDeterministic: false } },
  { label: 'operator implementation OID drift', changes: { catalogIdentity: { ...identity(), operators: [
    { oid: 98, namespace: 'pg_catalog', name: '=', leftTypeOid: 25, rightTypeOid: 25, implementationOid: 9004 },
    { oid: 2972, namespace: 'pg_catalog', name: '=', leftTypeOid: 2950, rightTypeOid: 2950, implementationOid: 2956 },
  ] } } },
  { label: 'unknown profile', changes: { profile: 'unknown' } },
  { label: 'unobserved server', changes: { serverVersionNum: 180007 } },
  { label: 'unobserved physical column', changes: { tenantColumn: 'Other Column' } },
];
for (const entry of negatives) {
  test(`SEC013 no deparse: ${entry.label}`, async () => {
    const client = new RecordingCatalog(); entry.mutate?.(client);
    const result = await catalogPolicies(client, 4242, () => {}, context(entry.changes));
    assert.equal(client.deparseCalls, 0);
    assert.equal(client.potentialCustomOutputReached, false);
    assert.ok(['unsupported', 'inconclusive'].includes(String(decision(result).status)));
    assert.ok(client.events.every(event => event !== 'deparse'));
  });
}

test('SEC013 context missing cannot authorize deparse', async () => {
  const client = new RecordingCatalog();
  const result = await catalogPolicies(client, 4242, () => {});
  assert.equal(client.deparseCalls, 0);
  assert.equal(decision(result).status, 'inconclusive');
});

test('SEC013 missing WITH CHECK is diagnosed without deparse', async () => {
  const client = new RecordingCatalog(); client.metadata[0] = { ...client.metadata[0], check_present: false };
  const result = await catalogPolicies(client, 4242, () => {}, context());
  assert.equal(client.deparseCalls, 0);
  assert.deepEqual(decision(result), { status: 'finding', reason: 'POLICY_CLAUSE_MISSING' });
});

test('SEC013 all policies/dependencies collected before deciding; later custom policy never deparsed', async () => {
  const client = new RecordingCatalog();
  client.metadata.push({ ...client.metadata[0], oid: '6001' });
  client.dependencies.push(dependency({ class_name: 'pg_type', oid: '9005', namespace: 'custom' }));
  const result = await catalogPolicies(client, 4242, () => {}, context());
  assert.equal(client.deparseCalls, 0);
  assert.deepEqual(client.calls.map(call => call.values), [[4242], [6000], [6001]]);
  assert.notEqual(decision(result).status, 'recognized');
});

test('SEC013 malformed dependency metadata fails before deparse', async () => {
  const client = new RecordingCatalog(); client.dependencies.push(dependency({ oid: 'not-an-oid' }));
  await assert.rejects(catalogPolicies(client, 4242, () => {}, context()));
  assert.equal(client.deparseCalls, 0);
});

test('SEC013 dependency query failure cannot fall back to deparse', async () => {
  const client = new RecordingCatalog(); client.dependencyError = true;
  await assert.rejects(catalogPolicies(client, 4242, () => {}, context()));
  assert.equal(client.deparseCalls, 0);
});

test('SEC013 cancellation after dependencies prevents deparse', async () => {
  const client = new RecordingCatalog();
  const guard = (): void => { if (client.events.includes('dependencies')) throw new Error('SYNTHETIC_CANCELLED'); };
  await assert.rejects(catalogPolicies(client, 4242, guard, context()));
  assert.equal(client.deparseCalls, 0);
});

test('SEC013 shared presence-only query never deparses even custom policies', async () => {
  const client = new RecordingCatalog();
  client.dependencies.push(dependency({ class_name: 'pg_type', oid: '9006', namespace: 'custom' }));
  const rows = await catalogRows(client, 'policies', [4242]);
  assert.equal(rows.length, 1);
  assert.deepEqual(client.events, ['metadata']);
  assert.equal(client.deparseCalls, 0);
});

for (const [label, changes] of [
  ['missing catalog identity', (() => { const value = context(); const { catalogIdentity: _identity, ...rest } = value; return rest; })()],
  ['unknown build', context({ catalogIdentity: { ...identity(), serverBuild: 'unknown' } })],
  ['function OID drift', context({ catalogIdentity: { ...identity(), functions: identity().functions.slice(1) } })],
  ['UUID with custom collation metadata', context({ tenantColumn: 'Tenant ID', tenantColumnType: 'uuid',
    columnTypeOid: 2950, collationOid: 0, collationName: 'custom', collationNamespace: 'custom', collationDeterministic: true })],
] satisfies readonly (readonly [string, Context])[]) {
  test(`SEC013 no deparse: ${label}`, async () => {
    const client = new RecordingCatalog();
    const result = await catalogPolicies(client, 4242, () => {}, changes);
    assert.equal(client.deparseCalls, 0);
    assert.notEqual(decision(result).status, 'recognized');
  });
}

for (const [label, fields, expected] of [
  ['command', { command: 'r' }, 'finding'],
  ['role', { roles: ['0'] }, 'finding'],
  ['restrictive', { permissive: false }, 'unsupported'],
] satisfies readonly (readonly [string, CatalogRow, string])[]) {
  test(`SEC013 policy ${label} rejected without deparse`, async () => {
    const client = new RecordingCatalog(); client.metadata[0] = { ...client.metadata[0], ...fields };
    const result = await catalogPolicies(client, 4242, () => {}, context());
    assert.equal(client.deparseCalls, 0);
    assert.equal(decision(result).status, expected);
  });
}

test('SEC013 absent policy is a finding without deparse', async () => {
  const client = new RecordingCatalog(); client.metadata.length = 0;
  const result = await catalogPolicies(client, 4242, () => {}, context());
  assert.equal(client.deparseCalls, 0);
  assert.deepEqual(decision(result), { status: 'finding', reason: 'POLICY_MISSING' });
});

test('SEC013 metadata eligibility alone cannot recognize altered expression bytes', async () => {
  const client = new RecordingCatalog(); client.expression += ' ';
  const result = await catalogPolicies(client, 4242, () => {}, context());
  assert.deepEqual(client.events, ['metadata', 'dependencies', 'deparse']);
  assert.deepEqual(decision(result), { status: 'unsupported', reason: 'POLICY_EXPRESSION_UNRECOGNIZED' });
});

test('SEC013 relation context mismatch cannot authorize deparse', async () => {
  const client = new RecordingCatalog();
  await assert.rejects(catalogPolicies(client, 4242, () => {}, context({ relationOid: 9999 })));
  assert.equal(client.deparseCalls, 0);
});

test('SEC013 dependency classes use catalog OIDs and preserve unknown edges', async () => {
  const client = new RecordingCatalog();
  await catalogPolicies(client, 4242, () => {}, context());
  const query = client.calls.find(call => call.text.includes('FROM pg_catalog.pg_depend'));
  assert.ok(query);
  assert.ok(query.text.includes("WHEN 'pg_catalog.pg_class'::pg_catalog.regclass THEN 'pg_class'"));
  assert.ok(query.text.includes("ELSE 'unknown' END"));
  assert.ok(!query.text.includes("rcn.nspname='pg_catalog'"));
});

// Query-template inspection through the existing PRIVATE catalog connection, not
// pg monkeypatching or a new public runtime hook. This proves the fixed allowlist
// shape only; connected children are deliberately unmodified and not intercepted.
for (const query of ['contextSession', 'contextTypes', 'contextFunctions', 'contextCasts', 'contextCollations'] as const satisfies readonly CatalogQuery[]) {
  test(`SEC016 ${query}: metadata-only SELECT, no model rows/custom execution/deparse`, async () => {
    const calls: { text: string; values: unknown[] }[] = [];
    const witness: CatalogConnection = { async query(config) { calls.push(config); return { rows: [] }; } };
    assert.deepEqual(await catalogRows(witness, query, []), []);
    assert.equal(calls.length, 1); const call = calls[0]; assert.ok(call);
    assert.match(call.text.trimStart(), /^SELECT\b/);
    assert.deepEqual(call.values, []);
    assert.equal(call.text.includes('pg_catalog.pg_get_expr('), false);
    for (const forbidden of ['context_fixture.', 'context_capture.', 'context_shadow.', 'set_config(', 'current_setting(',
      'INSERT ', 'UPDATE ', 'DELETE ', 'ALTER ', 'CREATE ', 'DROP ', 'TRUNCATE ']) assert.equal(call.text.includes(forbidden), false);
    assert.ok(call.text.includes('pg_catalog.'));
    assert.equal(call.text.includes('$1'), false);
  });
}
