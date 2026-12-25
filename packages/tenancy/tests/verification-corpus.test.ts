import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

// Private specification validator. No import of product/runtime or schema framework.
// The independent expected universe comes from strategy §3, NOT corpus.index/cases.
const sources = {
  strategy: 'docs/planning/verification-strategy.md',
  capabilities: 'docs/research/03-feature-parity-matrix.md',
  improvements: 'docs/research/05-recommended-improvements.md',
  risks: 'docs/research/04-security-and-gaps.md',
  capabilityJoin: 'docs/planning/capability-disposition.tsv',
  improvementJoin: 'docs/planning/improvement-disposition.tsv',
} as const;
const corpusPath = 'docs/testing/verification-corpus.json';
const historicalRun = 'docs/implementation/evidence/002-qa-rereview.json';
const historicalGate = 'docs/qa/gates/002-library-foundation.yml';
const coreTestPath = 'packages/tenancy/tests/tenant-scope.test.ts';
const historicalSourcePath = 'docs/testing/snapshots/002-tenant-scope.test.ts.txt';
const historicalSourceSha256 = '58e5def21a03929c9574c2302df8901b8da5953c2dca2f8ddea51effc8f273f8';
const historicalScopePrefix = 'Histórico002 snapshot H1; não aprova a suíte015 atual.';
const coreIds = ['AUTH-01', 'AUTH-02', 'AUTH-03', 'CTX-01', 'CTX-02', 'CTX-03'];
// Independent historical case/title association, not chosen by corpus mutations.
const coreHistoricalTitles: Readonly<Record<string, readonly string[]>> = {
  'AUTH-01': ['invalid configuration fails at construction', 'invalid access never reaches authorizer or work',
    'denial prevents work without falling back to candidate', 'application membership denial is respected'],
  'AUTH-02': ['authorization is awaited exactly once before work', 'authorizer throw and rejection preserve identity and never start work',
    'invalid resolution never reaches work', 'all own error codes keep canaries out of properties and automatic logs',
    'external error details are preserved, not falsely sanitized'],
  'AUTH-03': ['snapshot captures candidate before await without freezing caller objects', 'resolution tenantId getter is read exactly once',
    'resolution is copied and metadata is runtime immutable', 'TEXT identity is preserved, including case and internal whitespace',
    'UUID accepts canonical values without imposing a UUID version', 'UUID rejects noncanonical or malformed authorized identity'],
  'CTX-01': ['parallel A/B work overlaps without sharing identity or closing another frame', 'sequential A/B/A ingresses each authorize afresh',
    'separate instances remain independent even when nested'],
  'CTX-02': ['descendants from authorizing inherit closed state after success, denial or failure', 'descendants from work are rejected after success or rejection',
    'work result and original error are preserved; next ingress succeeds', 'synchronous work throw preserves original error and restores the caller'],
  'CTX-03': ['reentry during authorizing is rejected before second authorization',
    'authorizing guard precedes invalid access after await for same and other tenants', 'reentry during work rejects both same and different tenants'],
};

type ObjectValue = Record<string, unknown>;
function object(value: unknown, label: string): ObjectValue {
  assert.ok(value !== null && typeof value === 'object' && !Array.isArray(value), label);
  return value as ObjectValue;
}
function text(value: unknown, label: string): string {
  assert.equal(typeof value, 'string', label);
  assert.ok((value as string).trim().length > 0, label);
  return value as string;
}
function array(value: unknown, label: string, nonempty = true): unknown[] {
  assert.ok(Array.isArray(value), label);
  assert.ok(!nonempty || value.length > 0, label);
  return value;
}
function strings(value: unknown, label: string, nonempty = true): string[] {
  return array(value, label, nonempty).map(item => text(item, label));
}
function unique(values: string[], label: string): Set<string> {
  const set = new Set(values);
  assert.equal(set.size, values.length, label);
  return set;
}
function member(value: unknown, values: readonly string[], label: string): string {
  const result = text(value, label);
  assert.ok(values.includes(result), label);
  return result;
}
function sameSet(actual: Iterable<string>, expected: Iterable<string>, label: string): void {
  assert.deepEqual([...actual].sort(), [...expected].sort(), label);
}
function read(root: string, path: string): string {
  assert.ok(!isAbsolute(path) && !path.split('/').includes('..'), 'local relative path');
  const full = resolve(root, path);
  assert.ok(relative(root, full) !== '..' && !relative(root, full).startsWith(`..${sep}`), 'path within root');
  return readFileSync(full, 'utf8');
}
function json(root: string, path: string): unknown {
  return JSON.parse(read(root, path)) as unknown;
}
function sha256(content: string): string {
  return createHash('sha256').update(content).digest('hex');
}

// Works from source, compiled .test-dist/tests and a real copied repository fixture.
// Never resolves via cwd, import aliases, node_modules or a distribution symlink.
function findRepository(start: string): string {
  let directory = resolve(start);
  for (;;) {
    const manifest = join(directory, 'package.json');
    if (existsSync(manifest)) {
      const pkg = object(JSON.parse(readFileSync(manifest, 'utf8')) as unknown, 'root manifest');
      if (Array.isArray(pkg.workspaces) && pkg.workspaces.includes('packages/tenancy')) {
        assert.ok(existsSync(join(directory, corpusPath)), 'repository corpus missing');
        return directory;
      }
    }
    const parent = dirname(directory);
    assert.notEqual(parent, directory, 'repository root not found from module');
    directory = parent;
  }
}
const repositoryRoot = findRepository(dirname(fileURLToPath(import.meta.url)));

function tsv(content: string): Map<string, ObjectValue> {
  const [header, ...lines] = content.trimEnd().split('\n');
  const keys = text(header, 'TSV header').split('\t');
  const rows = lines.map(line => {
    const values = line.split('\t');
    assert.equal(values.length, keys.length, 'TSV column count');
    return Object.fromEntries(keys.map((key, index) => [key, values[index]]));
  });
  unique(rows.map(row => text(row.id, 'TSV id')), 'duplicate TSV id');
  return new Map(rows.map(row => [text(row.id, 'TSV id'), row]));
}
function independentSources(root: string) {
  const strategy = read(root, sources.strategy);
  const section = strategy.split('## 3. Matriz mínima de testes do núcleo')[1]?.split('## 4.')[0];
  assert.ok(section, 'independent strategy §3');
  const expected = unique([...section.matchAll(/^\| ((?:AUTH|CTX|SQL|TX|ROLE|DI|CACHE|HTTP|TYPE|PACK)-\d{2}) \|/gm)]
    .map(match => text(match[1], 'strategy id')), 'strategy unique');
  // Source count/families are a drift alarm, not an enumeration copied from JSON.
  assert.equal(expected.size, 34, 'strategy baseline changed: review schema/specification');
  const caps = unique([...read(root, sources.capabilities).matchAll(/^\| (P[1-8]-\d{2}) \|/gm)]
    .map(match => text(match[1], 'matrix capability')), 'capability source unique');
  const improvements = unique([...read(root, sources.improvements).matchAll(/^### (P\S+) — origem /gm)]
    .map(match => text(match[1], 'improvement heading')), 'improvement source unique');
  const risks = unique([...read(root, sources.risks).matchAll(/^\| (S\d{2}) /gm)]
    .map(match => text(match[1], 'risk row')), 'risk source unique');
  const capJoin = tsv(read(root, sources.capabilityJoin));
  const impJoin = tsv(read(root, sources.improvementJoin));
  sameSet(capJoin.keys(), caps, 'capability TSV vs independent matrix');
  sameSet(impJoin.keys(), improvements, 'improvement TSV vs independent catalog');
  assert.equal(caps.size, 292); assert.equal(improvements.size, 72); assert.equal(risks.size, 14);
  for (const row of [...capJoin.values(), ...impJoin.values()]) {
    for (const risk of text(row.riscos, 'join risks').split('/')) assert.ok(risks.has(risk), 'join risk exists');
  }
  // Resolve every destination of every improvement before any case intersection.
  // A valid selected destination must not hide an unknown sibling or unused-row target.
  for (const row of impJoin.values()) {
    for (const target of text(row.capacidades_planejadas, 'improvement planned capabilities').split('/')) {
      assert.ok(caps.has(target), `improvement target exists in independent matrix: ${String(row.id)} -> ${target}`);
    }
  }
  const units = new Set([...read(root, 'docs/planning/scope-and-sequencing.md')
    .matchAll(/^\| ((?:U|X)\d{2}) \|/gm)].map(match => text(match[1], 'unit')));
  return { expected, caps, improvements, risks, capJoin, impJoin, units };
}

function historicalCoreSource(fixtures: readonly ObjectValue[], root: string) {
  const fixture = fixtures.find(item => item.id === 'core-002'); assert.ok(fixture, 'historical core fixture required');
  const binding = object(fixture.sourceSnapshot, 'historical source snapshot binding');
  sameSet(Object.keys(binding), ['sourcePath', 'path', 'sha256', 'bytes'], 'historical snapshot exact fields');
  assert.equal(binding.sourcePath, coreTestPath, 'historical logical source path');
  assert.equal(binding.path, historicalSourcePath, 'historical snapshot path');
  assert.equal(binding.bytes, 19082, 'historical snapshot byte count');
  for (const other of fixtures) if (other.id !== 'core-002') assert.equal(Object.hasOwn(other, 'sourceSnapshot'), false, 'snapshot binding is core-only');
  assert.ok(read(root, historicalGate).includes('gate: PASS'), '002 historical gate');
  const run = object(json(root, historicalRun), '002 historical run');
  const hashes = object(run.input_hashes, '002 source hashes');
  assert.equal(hashes[coreTestPath], historicalSourceSha256, 'immutable 002 historical source hash');
  assert.equal(binding.sha256, hashes[coreTestPath], 'historical snapshot SHA-256 binding');
  // Read ONLY the closed, versioned .txt artifact; no caller-selected file/eval.
  const snapshot = read(root, historicalSourcePath);
  assert.equal(sha256(snapshot), hashes[coreTestPath], 'core tests match recorded 002 evidence');
  assert.equal(Buffer.byteLength(snapshot, 'utf8'), binding.bytes, 'historical snapshot actual bytes');
  return { snapshot, current: read(root, coreTestPath) };
}

function validateCorpus(input: unknown, root = repositoryRoot): void {
  const c = object(input, 'corpus');
  assert.equal(c.schemaVersion, '1.0.0', 'supported semver schemaVersion');
  text(c.purpose, 'purpose');
  assert.deepEqual(c.sources, sources, 'canonical independent source paths');
  const independent = independentSources(root);
  const fixtures = array(c.fixtures, 'fixtures').map(value => object(value, 'fixture'));
  const fixtureIds = unique(fixtures.map(f => text(f.id, 'fixture id')), 'duplicate fixture');
  for (const f of fixtures) {
    member(f.state, ['implemented-core', 'planned'], 'fixture state');
    for (const key of ['role', 'oracle', 'limits']) text(f[key], `fixture ${key}`);
    strings(f.data, 'fixture data');
  }
  const historicalSource = historicalCoreSource(fixtures, root);
  const cases = array(c.cases, 'cases').map(value => object(value, 'case'));
  const caseIds = unique(cases.map(item => text(item.id, 'case id')), 'duplicate case id');
  const seenSources = new Set<string>();
  const detailedFamilies = new Set<string>();
  for (const item of cases) {
    const id = text(item.id, 'case id');
    const sourceIds = strings(item.sourceIds, 'sourceIds');
    unique(sourceIds, 'duplicate sourceId');
    assert.ok(id.startsWith(`${sourceIds[0]}.`), 'case id derived from literal source');
    for (const sourceId of sourceIds) {
      assert.ok(independent.expected.has(sourceId), 'unknown sourceId');
      seenSources.add(sourceId); detailedFamilies.add(sourceId.split('-')[0] as string);
    }
    const caps = strings(item.capabilityIds, 'capabilityIds');
    unique(caps, 'duplicate capability');
    for (const cap of caps) assert.ok(independent.caps.has(cap), 'unknown capability');
    const improvements = strings(item.improvementIds, 'improvementIds', false);
    unique(improvements, 'duplicate improvement');
    if (improvements.length === 0) text(item.improvementNotApplicable, 'improvement non-applicability reason');
    else assert.equal(item.improvementNotApplicable, null, 'applicable improvement reason null');
    for (const imp of improvements) {
      assert.ok(independent.improvements.has(imp), 'unknown improvement');
      const joined = independent.impJoin.get(imp);
      assert.ok(joined, 'improvement join missing');
      const plannedCaps = text(joined.capacidades_planejadas, 'improvement planned capabilities').split('/');
      assert.ok(caps.some(cap => plannedCaps.includes(cap)), 'improvement must join a selected capability');
    }
    const risk = object(item.risk, 'risk');
    const risks = strings(risk.ids, 'risk ids');
    unique(risks, 'duplicate risk'); text(risk.rationale, 'risk rationale');
    for (const riskId of risks) assert.ok(independent.risks.has(riskId), 'unknown risk');
    const lane = member(item.lane, ['unit', 'type', 'integration-postgres', 'e2e-http', 'installed-package'], 'lane');
    const scope = member(item.implementationScope, ['implemented-core', 'planned'], 'implementationScope');
    const state = member(item.state, ['specified', 'blocked', 'executed'], 'state');
    const allowed: Record<string, string[]> = {
      AUTH: ['unit', 'e2e-http'], CTX: ['unit', 'integration-postgres', 'e2e-http'],
      SQL: ['integration-postgres'], TX: ['integration-postgres'], ROLE: ['integration-postgres'],
      DI: ['e2e-http', 'installed-package'], CACHE: ['integration-postgres'], HTTP: ['e2e-http'],
      TYPE: ['type'], PACK: ['installed-package'],
    };
    for (const sourceId of sourceIds) {
      assert.ok(allowed[sourceId.split('-')[0] as string]?.includes(lane), 'incompatible lane');
    }
    if (scope === 'implemented-core') {
      assert.equal(lane, 'unit', 'core evidence is unit only');
      assert.ok(sourceIds.every(sourceId => coreIds.includes(sourceId)), 'core source boundary');
      assert.equal(id, `${sourceIds[0]}.core`, 'core subcase suffix');
    } else {
      assert.notEqual(lane, 'unit', 'future integrated case cannot masquerade as unit');
      assert.notEqual(state, 'executed', 'planned cases cannot be promoted by this schema/wave');
    }
    for (const key of ['prerequisites', 'actions', 'expected', 'failureOracle', 'limits']) strings(item[key], key);
    const data = object(item.data, 'data');
    const fixtureId = text(data.fixtureId, 'fixtureId');
    assert.ok(fixtureIds.has(fixtureId), 'unknown fixture reference');
    assert.equal(fixtures.find(f => f.id === fixtureId)?.state, scope, 'fixture scope matches');
    strings(data.variants, 'data variants');
    for (const dependency of strings(item.dependencies, 'dependencies')) {
      assert.ok(independent.units.has(dependency), 'unknown dependency unit');
    }
    const blockers = strings(item.blockers, 'blockers', false);
    if (state === 'blocked') assert.ok(blockers.length > 0, 'blocked reason required');
    else assert.equal(blockers.length, 0, 'non-blocked blockers empty');
    const historic = array(item.historicalTests, 'historicalTests', false).map(value => object(value, 'historical test'));
    if (scope === 'implemented-core') {
      assert.ok(historic.length > 0, 'core real tests required');
      const prior = object(item.priorEvidence, 'priorEvidence');
      sameSet(Object.keys(prior), ['gate', 'run', 'sourceBinding', 'scope'], 'historical priorEvidence exact fields');
      assert.equal(prior.gate, historicalGate); assert.equal(prior.run, historicalRun);
      assert.equal(prior.sourceBinding, 'core-002', 'historical priorEvidence source binding');
      assert.equal(fixtureId, 'core-002', 'core historical fixture binding');
      assert.ok(text(prior.scope, 'prior scope').startsWith(historicalScopePrefix), 'historical scope excludes current approval');
      const sourceId = text(sourceIds[0], 'core source ID');
      assert.deepEqual(sourceIds, [sourceId], 'historical core single source ID');
      const requiredTitles = coreHistoricalTitles[sourceId]; assert.ok(requiredTitles, 'historical core ID binding');
      const titles = historic.map(ref => text(ref.title, 'test title'));
      unique(titles, 'duplicate historical title');
      sameSet(titles, requiredTitles, 'historical titles bound to core ID');
      for (const ref of historic) {
        assert.equal(ref.path, coreTestPath, 'core test path');
        const title = text(ref.title, 'test title');
        assert.ok(historicalSource.snapshot.includes(`test('${title}',`), 'historical test title exists in snapshot');
        // Current presence is a regression guard, NOT a claim that002 ran015.
        assert.ok(historicalSource.current.includes(`test('${title}',`), 'current core test title exists');
      }
    } else {
      assert.deepEqual(historic, [], 'future case cannot borrow core tests');
      assert.equal(item.priorEvidence, null, 'future case cannot borrow core evidence');
    }
    if (state !== 'executed') assert.equal(item.evidence, null, 'unexecuted evidence must be null');
    else {
      const e = object(item.evidence, 'executed evidence');
      const command = strings(e.command, 'executed command');
      const versions = object(e.versions, 'executed versions');
      assert.ok(typeof versions.node === 'string' && Number(versions.node.split('.')[0]) >= 26, 'executed Node >=26');
      text(versions.typescript, 'executed TypeScript');
      text(e.result, 'executed result'); assert.equal(e.exitCode, 0, 'successful executed result');
      const utc = text(e.utc, 'executed UTC'); assert.ok(Number.isFinite(Date.parse(utc)) && utc.endsWith('Z'), 'UTC instant');
      const path = text(e.path, 'executed evidence path');
      assert.ok(path.startsWith('docs/implementation/evidence/'), 'evidence location');
      assert.notEqual(path, historicalRun, 'aggregate historical run is not per-case execution');
      const digest = text(e.sha256, 'evidence SHA-256');
      assert.match(digest, /^[a-f0-9]{64}$/, 'evidence SHA-256 format');
      const content = read(root, path);
      assert.equal(digest, sha256(content), 'evidence digest');
      const record = object(JSON.parse(content) as unknown, 'executed record');
      for (const [key, value] of Object.entries({ caseId: id, lane, implementationScope: scope,
        command, versions, result: e.result, exitCode: e.exitCode, utc })) {
        assert.deepEqual(record[key], value, `executed record ${key}`);
      }
    }
  }
  for (const sourceId of coreIds) {
    // Each matching implemented-core item has already passed the historical checks above.
    // Other planned cases for this source remain allowed; source presence alone is insufficient.
    assert.ok(cases.some(item => item.id === `${sourceId}.core`
      && item.implementationScope === 'implemented-core' && item.lane === 'unit'
      && strings(item.sourceIds, 'sourceIds').includes(sourceId)), `required core subcase: ${sourceId}.core`);
  }
  assert.ok(seenSources.has('AUTH-04'), 'required detailed AUTH-04');
  sameSet(detailedFamilies, ['AUTH', 'CTX', 'SQL', 'TX', 'ROLE', 'DI', 'CACHE', 'HTTP', 'TYPE', 'PACK'], 'representative families');
  const index = array(c.index, 'index').map(value => object(value, 'index entry'));
  const indexIds = unique(index.map(entry => text(entry.sourceId, 'index sourceId')), 'duplicate index sourceId');
  sameSet(indexIds, independent.expected, 'index vs independent strategy (missing/unknown ID)');
  for (const entry of index) {
    const sourceId = text(entry.sourceId, 'index sourceId');
    const refs = strings(entry.caseIds, 'index caseIds', false);
    unique(refs, 'duplicate index case reference'); text(entry.remaining, 'explicit remaining scope/reason');
    for (const id of refs) assert.ok(caseIds.has(id), 'broken index case reference');
    const linked = cases.filter(item => strings(item.sourceIds, 'sourceIds').includes(sourceId))
      .map(item => text(item.id, 'case id'));
    sameSet(refs, linked, 'bidirectional index/case source join');
  }
}

const corpus: unknown = json(repositoryRoot, corpusPath);
function copyCorpusInputs(directory: string): void {
  const paths = [...Object.values(sources), 'docs/planning/scope-and-sequencing.md', historicalRun, historicalGate, coreTestPath, historicalSourcePath];
  for (const path of paths) {
    mkdirSync(dirname(join(directory, path)), { recursive: true });
    writeFileSync(join(directory, path), read(repositoryRoot, path));
  }
}
test('005 corpus integrity only: independent sources, joins, fields, states and honest boundaries', () => {
  validateCorpus(corpus);
});

// Schema fixture only: a future HTTP detail never replaces its required core subcase.
function plannedHttpDetail(sourceId: string): ObjectValue {
  const c = object(corpus, 'corpus');
  const template = array(c.cases, 'cases').map(value => object(value, 'case'))
    .find(item => item.id === 'HTTP-01.nest');
  assert.ok(template, 'planned HTTP template exists');
  return { ...structuredClone(template), id: `${sourceId}.http`, sourceIds: [sourceId] };
}

for (const sourceId of coreIds) {
  test(`005 TEST-005-02 rejects replacing ${sourceId}.core with consistent planned HTTP detail`, () => {
    const copy = object(structuredClone(corpus), 'copy');
    const cases = array(copy.cases, 'cases').map(value => object(value, 'case'));
    const position = cases.findIndex(item => item.id === `${sourceId}.core`);
    assert.ok(position >= 0, 'required core before substitution');
    const detail = plannedHttpDetail(sourceId);
    cases[position] = detail; copy.cases = cases;
    const entry = array(copy.index, 'index').map(value => object(value, 'index'))
      .find(item => item.sourceId === sourceId);
    assert.ok(entry, 'source index exists'); entry.caseIds = [detail.id];
    assert.equal(detail.implementationScope, 'planned'); assert.equal(detail.lane, 'e2e-http');
    assert.equal(detail.state, 'blocked'); assert.equal(object(detail.data, 'data').fixtureId, 'http-future');
    assert.deepEqual(detail.historicalTests, []); assert.equal(detail.priorEvidence, null);
    assert.throws(() => validateCorpus(copy), /required core subcase/);
  });
}

test('005 TEST-005-02 accepts additional planned AUTH-01 HTTP detail while preserving required core', () => {
  const copy = object(structuredClone(corpus), 'copy');
  const detail = plannedHttpDetail('AUTH-01');
  array(copy.cases, 'cases').push(detail);
  const entry = array(copy.index, 'index').map(value => object(value, 'index'))
    .find(item => item.sourceId === 'AUTH-01');
  assert.ok(entry, 'AUTH-01 index'); array(entry.caseIds, 'caseIds').push(detail.id);
  assert.doesNotThrow(() => validateCorpus(copy));
});

function historicalFixture(c: ObjectValue): ObjectValue {
  const fixture = array(c.fixtures, 'fixtures').map(value => object(value, 'fixture')).find(value => value.id === 'core-002');
  assert.ok(fixture); return fixture;
}
function historicalCase(c: ObjectValue, id = 'AUTH-01.core'): ObjectValue {
  const item = array(c.cases, 'cases').map(value => object(value, 'case')).find(value => value.id === id);
  assert.ok(item); return item;
}
const historicalBindingMutations: readonly [string, (c: ObjectValue) => void, RegExp][] = [
  ['missing snapshot binding', c => { delete historicalFixture(c).sourceSnapshot; }, /historical source snapshot binding/],
  ['missing snapshot hash', c => { delete object(historicalFixture(c).sourceSnapshot, 'snapshot').sha256; }, /historical snapshot exact fields/],
  ['extra snapshot field', c => { object(historicalFixture(c).sourceSnapshot, 'snapshot').file = coreTestPath; }, /historical snapshot exact fields/],
  ['different logical source', c => { object(historicalFixture(c).sourceSnapshot, 'snapshot').sourcePath = 'packages/tenancy/tests/context-runtime.test.ts'; }, /historical logical source path/],
  ['current source as snapshot path', c => { object(historicalFixture(c).sourceSnapshot, 'snapshot').path = coreTestPath; }, /historical snapshot path/],
  ['stale snapshot hash', c => { object(historicalFixture(c).sourceSnapshot, 'snapshot').sha256 = '0'.repeat(64); }, /historical snapshot SHA-256 binding/],
  ['incorrect snapshot byte count', c => { object(historicalFixture(c).sourceSnapshot, 'snapshot').bytes = 19083; }, /historical snapshot byte count/],
  ['prior binding to another fixture', c => { object(historicalCase(c).priorEvidence, 'prior').sourceBinding = 'postgres-future'; }, /historical priorEvidence source binding/],
  ['cross-ID historical titles', c => { historicalCase(c).historicalTests = structuredClone(historicalCase(c, 'AUTH-02.core').historicalTests); }, /historical titles bound to core ID/],
  ['cross-ID source expansion', c => { array(historicalCase(c).sourceIds, 'sourceIds').push('CTX-01'); }, /historical core single source ID/],
  ['historical scope as current approval', c => { object(historicalCase(c).priorEvidence, 'prior').scope = 'Current015 PASS'; }, /historical scope excludes current approval/],
];
for (const [label, mutate, oracle] of historicalBindingMutations) test(`005 historical binding rejects ${label}`, () => {
  const copy = object(structuredClone(corpus), 'copy'); validateCorpus(copy);
  mutate(copy); assert.throws(() => validateCorpus(copy), oracle);
});

test('005 historical snapshot permits live source evolution without lending002 execution', () => {
  const directory = mkdtempSync(join(tmpdir(), 'tenancy-005-live-evolution-'));
  try {
    copyCorpusInputs(directory); validateCorpus(corpus, directory);
    const live = read(directory, coreTestPath);
    writeFileSync(join(directory, coreTestPath), `${live}\n// legitimate live evolution, not002 evidence\n`);
    assert.doesNotThrow(() => validateCorpus(corpus, directory));
    assert.equal(sha256(read(directory, historicalSourcePath)), historicalSourceSha256);
    for (const item of array(object(corpus, 'corpus').cases, 'cases').map(value => object(value, 'case'))) {
      assert.ok(item.state === 'specified' || item.state === 'blocked'); assert.equal(item.evidence, null);
    }
  } finally { rmSync(directory, { recursive: true }); }
});

for (const rebindRun of [false, true]) test(`005 rejects borrowing current source bytes as002 snapshot: rebindRun=${rebindRun}`, () => {
  const directory = mkdtempSync(join(tmpdir(), 'tenancy-005-borrow-current-'));
  try {
    copyCorpusInputs(directory); validateCorpus(corpus, directory);
    const copy = object(structuredClone(corpus), 'copy'), current = read(directory, coreTestPath), currentHash = sha256(current);
    assert.notEqual(currentHash, historicalSourceSha256, 'current source is not the002 snapshot');
    writeFileSync(join(directory, historicalSourcePath), current);
    object(historicalFixture(copy).sourceSnapshot, 'snapshot').sha256 = currentHash;
    if (rebindRun) {
      // Tamper only the disposable fixture COPY, never the real002 record.
      const run = object(json(directory, historicalRun), 'copied run'); object(run.input_hashes, 'hashes')[coreTestPath] = currentHash;
      writeFileSync(join(directory, historicalRun), JSON.stringify(run));
    }
    assert.throws(() => validateCorpus(copy, directory), rebindRun ? /immutable 002 historical source hash/ : /historical snapshot SHA-256 binding/);
  } finally { rmSync(directory, { recursive: true }); }
});

test('005 rejects another snapshot path even with identical archived bytes and digest', () => {
  const directory = mkdtempSync(join(tmpdir(), 'tenancy-005-snapshot-alias-'));
  try {
    copyCorpusInputs(directory); validateCorpus(corpus, directory);
    const copy = object(structuredClone(corpus), 'copy'), alias = 'docs/testing/snapshots/alias.txt';
    writeFileSync(join(directory, alias), read(directory, historicalSourcePath));
    assert.equal(sha256(read(directory, alias)), historicalSourceSha256);
    object(historicalFixture(copy).sourceSnapshot, 'snapshot').path = alias;
    assert.throws(() => validateCorpus(copy, directory), /historical snapshot path/);
  } finally { rmSync(directory, { recursive: true }); }
});

test('005 current source still requires each historical title despite a valid archived snapshot', () => {
  const directory = mkdtempSync(join(tmpdir(), 'tenancy-005-current-title-'));
  try {
    copyCorpusInputs(directory); validateCorpus(corpus, directory);
    const title = "test('invalid configuration fails at construction',", original = read(directory, coreTestPath);
    assert.ok(original.includes(title));
    writeFileSync(join(directory, coreTestPath), original.replace(title, "test('removed historical title',"));
    assert.throws(() => validateCorpus(corpus, directory), /current core test title exists/);
  } finally { rmSync(directory, { recursive: true }); }
});

test('005 current source must exist; archived history is not a runtime-source fallback', () => {
  const directory = mkdtempSync(join(tmpdir(), 'tenancy-005-current-missing-'));
  try {
    copyCorpusInputs(directory); validateCorpus(corpus, directory);
    rmSync(join(directory, coreTestPath));
    assert.throws(() => validateCorpus(corpus, directory), /ENOENT/);
  } finally { rmSync(directory, { recursive: true }); }
});

// Include an unselected improvement: every TSV row must resolve, not only case intersections.
for (const improvementId of ['P1-H1', 'P5-M10']) {
  test(`005 TEST-005-01 rejects ${improvementId} join mixing valid targets with P9-99`, () => {
    const directory = mkdtempSync(join(tmpdir(), 'tenancy-005-join-targets-'));
    try {
      copyCorpusInputs(directory);
      validateCorpus(corpus, directory);
      const original = read(directory, sources.improvementJoin);
      const [header, ...lines] = original.trimEnd().split('\n');
      const column = text(header, 'join header').split('\t').indexOf('capacidades_planejadas');
      assert.ok(column >= 0, 'target column exists');
      let changed = 0;
      const corrupted = [header, ...lines.map(line => {
        const values = line.split('\t');
        if (values[0] === improvementId) {
          const targets = text(values[column], 'existing valid targets');
          assert.ok(!targets.includes('P9-99'));
          values[column] = `${targets}/P9-99`; changed++;
        }
        return values.join('\t');
      })].join('\n') + '\n';
      assert.equal(changed, 1, 'append invalid target without replacing valid ones');
      writeFileSync(join(directory, sources.improvementJoin), corrupted);
      assert.throws(() => validateCorpus(corpus, directory), /improvement target exists in independent matrix/);
    } finally { rmSync(directory, { recursive: true }); }
  });
}

type Mutation = (c: ObjectValue, item: ObjectValue) => void;
const mutations: [string, Mutation][] = [
  ['remove strategy ID', c => { (c.index as unknown[]).pop(); }],
  ['remove required AUTH detail while keeping index', c => {
    (c.cases as unknown[]).shift(); object((c.index as unknown[])[0], 'index').caseIds = [];
  }],
  ['remove representative SQL detail', c => {
    (c.cases as unknown[]).splice(7, 1);
    object((c.index as unknown[]).find(value => object(value, 'index').sourceId === 'SQL-03'), 'SQL index').caseIds = [];
  }],
  ['duplicate index ID', c => { (c.index as unknown[]).push((c.index as unknown[])[0]); }],
  ['unknown index ID', c => { object((c.index as unknown[])[0], 'index').sourceId = 'AUTH-99'; }],
  ['duplicate case ID', c => { (c.cases as unknown[]).push((c.cases as unknown[])[0]); }],
  ['unknown case source ID', (_c, item) => { item.sourceIds = ['AUTH-99']; }],
  ['duplicate case source ID', (_c, item) => { item.sourceIds = ['AUTH-01', 'AUTH-01']; }],
  ['unknown case reference', c => { object((c.index as unknown[])[0], 'index').caseIds = ['missing']; }],
  ['missing reverse join', c => { object((c.index as unknown[])[0], 'index').caseIds = []; }],
  ['wrong source join', c => { object((c.index as unknown[])[0], 'index').caseIds = ['AUTH-02.core']; }],
  ['unknown fixture', (_c, item) => { object(item.data, 'data').fixtureId = 'unknown'; }],
  ['duplicate fixture', c => { (c.fixtures as unknown[]).push((c.fixtures as unknown[])[0]); }],
  ['unknown capability', (_c, item) => { item.capabilityIds = ['P9-01']; }],
  ['empty capabilities', (_c, item) => { item.capabilityIds = []; }],
  ['duplicate capability', (_c, item) => { item.capabilityIds = ['P1-19', 'P1-19']; }],
  ['unknown improvement', (_c, item) => { item.improvementIds = ['P1-H99']; }],
  ['unrelated improvement', (_c, item) => { item.improvementIds = ['P5-M10']; }],
  ['empty improvements without reason', (_c, item) => { item.improvementIds = []; }],
  ['unknown risk', (_c, item) => { object(item.risk, 'risk').ids = ['S99']; }],
  ['empty risks', (_c, item) => { object(item.risk, 'risk').ids = []; }],
  ['unknown dependency', (_c, item) => { item.dependencies = ['U99']; }],
  ['unknown lane', (_c, item) => { item.lane = 'mock-sql'; }],
  ['incompatible lane', c => { object((c.cases as unknown[])[7], 'SQL case').lane = 'type'; }],
  ['promote core evidence to integration', (_c, item) => { item.lane = 'integration-postgres'; }],
  ['fake implementation scope', (_c, item) => { item.implementationScope = 'implemented-sql'; }],
  ['fake state', (_c, item) => { item.state = 'passed'; }],
  ['blocked without reason', (_c, item) => { item.state = 'blocked'; }],
  ['unexecuted with pretend evidence', (_c, item) => { item.evidence = { path: historicalRun }; }],
  ['executed without evidence', (_c, item) => { item.state = 'executed'; }],
  ['future executed borrowing core evidence', c => {
    const item = object((c.cases as unknown[])[7], 'SQL case');
    item.state = 'executed'; item.blockers = []; item.evidence = { path: historicalRun };
  }],
  ['missing historical test', (_c, item) => { item.historicalTests = []; }],
  ['unknown historical title', (_c, item) => {
    object((item.historicalTests as unknown[])[0], 'historical test').title = 'invented security proof';
  }],
  ['future borrowing history', c => {
    object((c.cases as unknown[])[7], 'SQL case').priorEvidence = { gate: historicalGate, run: historicalRun };
  }],
  ['tamper source path', c => { object(c.sources, 'sources').strategy = corpusPath; }],
  ['unsupported schema', c => { c.schemaVersion = '2.0.0'; }],
  ['blank remaining reason', c => { object((c.index as unknown[])[0], 'index').remaining = ''; }],
];
for (const [label, mutate] of mutations) {
  test(`005 validator rejects ${label}`, () => {
    const copy = object(structuredClone(corpus), 'copy');
    mutate(copy, object((copy.cases as unknown[])[0], 'first case'));
    assert.throws(() => validateCorpus(copy));
  });
}

for (const field of ['id', 'sourceIds', 'capabilityIds', 'improvementIds', 'improvementNotApplicable',
  'lane', 'implementationScope', 'state', 'prerequisites', 'data', 'actions', 'expected',
  'failureOracle', 'dependencies', 'blockers', 'limits', 'risk', 'historicalTests', 'priorEvidence', 'evidence']) {
  test(`005 validator rejects omitted case field ${field}`, () => {
    const copy = object(structuredClone(corpus), 'copy');
    delete object((copy.cases as unknown[])[0], 'case')[field];
    assert.throws(() => validateCorpus(copy));
  });
}

const execution = {
  command: ['node', '--test', 'per-case-test.js'], versions: { node: '26.13.0', typescript: '7.0.2' },
  result: 'unit result', exitCode: 0, utc: '2026-11-04T00:00:00Z',
  path: 'docs/implementation/evidence/005-nonexistent-result.json', sha256: '0'.repeat(64),
};
// Deliberately invalid records; these commands/results were NEVER run and are NOT evidence.
for (const field of Object.keys(execution)) {
  test(`005 validator rejects executed missing ${field}`, () => {
    const copy = object(structuredClone(corpus), 'copy');
    const item = object((copy.cases as unknown[])[0], 'case');
    item.state = 'executed';
    const evidence = { ...execution } as ObjectValue; delete evidence[field]; item.evidence = evidence;
    assert.throws(() => validateCorpus(copy));
  });
}
test('005 validator rejects executed nonexistent evidence and aggregate 002 as per-case evidence', () => {
  for (const path of [execution.path, historicalRun, '../outside.json']) {
    const copy = object(structuredClone(corpus), 'copy');
    const item = object((copy.cases as unknown[])[0], 'case');
    item.state = 'executed'; item.evidence = { ...execution, path };
    assert.throws(() => validateCorpus(copy));
  }
});

test('005 independent file joins reject missing TSV rows and missing source IDs, not just corpus edits', () => {
  const directory = mkdtempSync(join(tmpdir(), 'tenancy-005-sources-'));
  try {
    copyCorpusInputs(directory);
    validateCorpus(corpus, directory); // Valid copy, no aliases or symlinks.
    for (const [path, from, to] of [
      [sources.capabilityJoin, /^P1-19\t.*\n/m, ''],
      [sources.improvementJoin, /^P1-H1\t.*\n/m, ''],
      [sources.risks, /^\| S01 .*\n/m, ''],
      [sources.strategy, /^\| AUTH-01 \|.*\n/m, ''],
    ] as const) {
      const original = read(repositoryRoot, path);
      assert.match(original, from);
      writeFileSync(join(directory, path), original.replace(from, to));
      assert.throws(() => validateCorpus(corpus, directory));
      writeFileSync(join(directory, path), original);
    }
    const original = read(repositoryRoot, historicalSourcePath);
    writeFileSync(join(directory, historicalSourcePath), `${original}\n// evidence drift\n`);
    assert.throws(() => validateCorpus(corpus, directory), /core tests match recorded 002 evidence/);
  } finally { rmSync(directory, { recursive: true }); }
});

test('005 module-root lookup supports copied compiled fixture without cwd/alias/distribution symlink', () => {
  const directory = mkdtempSync(join(tmpdir(), 'tenancy-005-root-'));
  try {
    const moduleDirectory = join(directory, 'packages/tenancy/.test-dist/tests');
    mkdirSync(moduleDirectory, { recursive: true });
    mkdirSync(join(directory, 'docs/testing'), { recursive: true });
    writeFileSync(join(directory, 'package.json'), JSON.stringify({ private: true, workspaces: ['packages/tenancy'] }));
    writeFileSync(join(directory, corpusPath), read(repositoryRoot, corpusPath));
    mkdirSync(dirname(join(directory, historicalSourcePath)), { recursive: true });
    writeFileSync(join(directory, historicalSourcePath), read(repositoryRoot, historicalSourcePath));
    assert.equal(findRepository(moduleDirectory), directory);
    assert.equal(findRepository(join(repositoryRoot, 'packages/tenancy/.test-dist/tests')), repositoryRoot);
    assert.deepEqual(json(findRepository(moduleDirectory), corpusPath), corpus);
    // Missing canonical sources must fail closed, not silently use cwd's source tree.
    assert.throws(() => validateCorpus(corpus, directory));
  } finally { rmSync(directory, { recursive: true }); } // Only this test's fresh owned directory.
});
