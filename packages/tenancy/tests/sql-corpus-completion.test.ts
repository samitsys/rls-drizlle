// Independent, in-memory oracles only. No database, integration import, report replay or I/O.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classifySqlCorpus } from './support/sql-corpus-completion.js';
import type { SqlCorpusSnapshot } from './support/sql-corpus-completion.js';

type Mutable<T> = T extends readonly (infer V)[] ? Mutable<V>[] : T extends object ? { -readonly [K in keyof T]: Mutable<T[K]> } : T;
type Fixture = Mutable<SqlCorpusSnapshot>;
type Mutation = (snapshot: Fixture) => void;
const errorLabel = (value: unknown): string => typeof value === 'number' && Number.isNaN(value) ? 'NaN' : JSON.stringify(value) ?? 'undefined';
const images = [
  { tag: 'postgres:18.6-alpine', id: 'sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5', version: '18.6' },
  { tag: 'postgres:18.6-bookworm', id: 'sha256:f1ea2a1a4fb7b68d4836be1fdcb8a6466a89b072158bf9d97663600538c294c5', version: '18.6 (Debian 18.6-1.pgdg12+2)' },
];
// These literals are test oracles, not imports of the classifier's expected catalog.
const selectedFull = [
  'PG-OWNED-ROOT-OPTIONS', 'AUTH01-AWAIT-CANONICAL', 'AUTH02-REJECT-NO-LEASE', 'AUTH03-TEXT-EXACT-BOUND-VALUE',
  'CTX02-03-REENTRY-CLOSED', 'SQL01-SETTER-FAULT', 'SQL01-03-08-09-ABC-NATIVE', 'SQL04-07-WRITES-ATOMIC-ORACLE',
  'TX02-COMMIT-ROLLBACK-ORACLE', 'TX01-SAVEPOINT', 'TX06-STATEMENT-TIMEOUT', 'ROLE02-03-DENIED-PRIVILEGES',
  'AUTH03-UUID-CANONICAL-REJECT', 'SQL02-OVERRIDE-WRONG-KEY-CLOSED', 'TX03-CACHE01-MAX1-ABA',
  'TX05-PREFLIGHT-NONEMPTY-SAME-OTHER', 'TX06-ACQUISITION-TIMEOUT-NOT-SQL-ABORT', 'TX03-ERROR-THEN-B-NO-RESIDUAL',
  'TX04-RETAINED-HANDLE-LIMIT', 'CTX01-TX03-MAX2-OVERLAP', 'TX04-05-ROOT-GUC-LIMIT',
];
const handoffIds = ['ACTIVE-CLIENT-HANDOFF-MAX1-RECHECKOUT', 'ACTIVE-CLIENT-HANDOFF-MAX2-DISPATCHER'];
const proofs: { id: string; facts: Record<string, number | boolean> }[] = [
  { id: 'CTX015-HEALTHY-REUSE-PRINCIPAL-OPTIONAL', facts: { before: 41, after: 41, samePid: true, units: 6 } },
  { id: 'CTX015-CRUD-RAW-PREPARED-RELATIONS-NESTED-AUTH', facts: { completed: true } },
  { id: 'CTX015-SNAPSHOT-BEFORE-NATIVE-ACQUIRE', facts: { queued: true, unchangedSql: true } },
  { id: 'CTX015-DIRECT-LOCAL-ROLLBACK-SAME-PID', facts: { before: 43, after: 43, samePid: true } },
  { id: 'CTX015-ERROR-DISCARD-REPLACEMENT-NOT-ROLLBACK-CLEAN-PROOF', facts: { before: 43, after: 45, differentPid: true } },
  { id: 'CTX015-ALL-KEY-PREFLIGHT-SECOND-LAST-SETTER', facts: { residualKeys: 4, faultCases: 9, zeroWork: true } },
  { id: 'CTX022-RESOURCE-DATABASE-REAUTH-EQUALITY', facts: { databaseAuthorizations: 4, protectedQueries: 2, mismatches: 1, revocations: 1, deniedProtectedQueries: 0, completed: true } },
  { id: 'CTX015-PARALLEL-CAUSAL-BARRIER', facts: { entered: 2, distinctPids: 2 } },
];
const hex = (n: number, width = 64): string => n.toString(16).padStart(width, '0');
function evidence(index: number, image: typeof images[number]): NonNullable<Fixture['result']>['evidence'] {
  return { run: hex(index, 32), image: { tag: image.tag, id: image.id, repoDigests: [`postgres@${image.id}`], platform: 'linux/arm64' },
    dockerVersion: '29.6.1', postgresVersion: image.version, container: hex(index * 2), network: hex(index * 2 + 1),
    endpoint: { host: '127.0.0.1', port: 54000 + index }, runtime: undefined, oracleRows: 10, counterproofDetected: false,
    cleanup: { containerAbsent: true, networkAbsent: true } };
}
function fixture(mode: 'full' | 'context015' = 'full'): Fixture {
  const contextResults: Fixture['contextResults'] = [], contextFixtures: Fixture['contextFixtures'] = [];
  for (let i = 0; i < 4; i++) {
    const image = images[Math.floor(i / 2)]!, e = evidence(i + 1, image);
    contextResults.push({ ok: true, primary: undefined, poolCleanupError: undefined, cleanupError: undefined, evidence: e,
      host: { created: i % 2 === 0 ? 7 : 2, removed: i % 2 === 0 ? 7 : 2, acquired: i % 2 === 0 ? 51 : 3, released: i % 2 === 0 ? 51 : 3, errors: 0, ended: true, roleVerified: true } });
    contextFixtures.push({ environment: image.tag, lane: i % 2 === 0 ? 'serial' : 'parallel',
      dataset: { expectedRows: 10, baselineBefore: true, baselineAfter: true },
      absence: { containerId: e.container, networkId: e.network, containerAbsent: true, networkAbsent: true } });
  }
  const contextProofs = images.flatMap(image => proofs.map(proof => ({ id: proof.id, environment: image.tag, facts: { ...proof.facts } })));
  const contextSelectedMarkers = contextProofs.map(p => `${p.environment}:${p.id}`);
  const records: Fixture['records'] = [
    ...['PG-OWNED-ROOT-OPTIONS', 'AUTH01-AWAIT-CANONICAL', 'AUTH02-REJECT-NO-LEASE', 'AUTH03-TEXT-EXACT-BOUND-VALUE', 'CTX02-03-REENTRY-CLOSED', 'SQL01-SETTER-FAULT']
      .map(id => ({ id, profile: 'text', observed: 'assertions-completed' })),
    ...['SQL01-03-08-09-ABC-NATIVE', 'SQL04-07-WRITES-ATOMIC-ORACLE', 'TX02-COMMIT-ROLLBACK-ORACLE', 'TX01-SAVEPOINT',
      'TX06-STATEMENT-TIMEOUT', 'ROLE02-03-DENIED-PRIVILEGES', 'TX03-CACHE01-MAX1-ABA', 'TX05-PREFLIGHT-NONEMPTY-SAME-OTHER',
      'TX06-ACQUISITION-TIMEOUT-NOT-SQL-ABORT', 'TX03-ERROR-THEN-B-NO-RESIDUAL', 'TX04-RETAINED-HANDLE-LIMIT',
      'CTX01-TX03-MAX2-OVERLAP', 'TX04-05-ROOT-GUC-LIMIT'].flatMap(id => ['text', 'uuid', 'override'].map(profile => ({ id, profile, observed: 'assertions-completed' }))),
    { id: 'AUTH03-UUID-CANONICAL-REJECT', profile: 'uuid', observed: 'assertions-completed' },
    { id: 'SQL02-OVERRIDE-WRONG-KEY-CLOSED', profile: 'override', observed: 'assertions-completed' },
  ];
  const legacy = evidence(5, images[0]!); legacy.oracleRows = 18; legacy.counterproofDetected = true;
  legacy.runtime = { sessionUser: 'fixture_app', currentUser: 'fixture_app', superuser: false, bypassRls: false, memberships: 0, ownsObjects: false };
  return {
    completionContract: 'sql-corpus022-v1', mode, nodeVersion: 'v26.13.0', primary: undefined, cleanup: undefined,
    localCreated: true, localDisposed: true, temporaryAbsent: true, signalAborted: false, cancelledSignal: null, unconfirmedOwnedPools: 0,
    legacyFullOracleVerified: mode === 'full', mainIndependentAbsenceVerified: mode === 'full',
    result: mode === 'full' ? { ok: true, primary: undefined, poolCleanupError: undefined, cleanupError: undefined, evidence: legacy,
      host: { connected: true, roleVerified: true, poolEnded: true, poolErrors: 0, clientErrors: 0, leasesAtClose: 0, leasesAfterClose: 0, backendPid: 40,
        lifecycle: [{ phase: 'pool-close-start', elapsedMs: 1, clients: 0, leases: 0 },
          { phase: 'pool-close-confirmed', elapsedMs: 2, clients: 0, leases: 0 }, { phase: 'docker-cleanup-start', elapsedMs: 3, clients: 0, leases: 0 }] } } : undefined,
    records: mode === 'full' ? records : [],
    counts: mode === 'full' ? ['authorization', 'setter-reserved-prefix', 'reuse-text', 'reuse-uuid', 'reuse-override', 'overlap-text', 'overlap-uuid', 'overlap-override']
      .map(lane => ({ lane, created: 2, removed: 2, acquire: 5, release: 5, poolEnded: true, endSettled: true, closeDeadline: false, endRejected: false })) : [],
    selectedCases: mode === 'full' ? [...selectedFull] : [...contextSelectedMarkers], notExecuted: mode === 'full' ? [...handoffIds] : [...selectedFull, ...handoffIds],
    handoffEvidence: [], contextMatrixCompleted: true, contextSelectedMarkers, contextResults, contextProofs, contextFixtures,
  };
}
function frozen(value: unknown): void {
  if (typeof value === 'object' && value !== null) { for (const item of Object.values(value)) frozen(item); Object.freeze(value); }
}
function rejectsMutation(name: string, mutate: Mutation, mode: 'full' | 'context015' = 'full'): void {
  test(`022 SQL completion rejects ${mode}: ${name}`, () => {
    const input = fixture(mode); mutate(input);
    const result = classifySqlCorpus(input); assert.equal(result.exitCode, 1); assert.equal(result.selectedCorpusCompleted, false);
    assert.equal(result.complete, false); assert.equal(result.fullG4Approved, false); assert.ok(result.selectedCorpusBlockers.length > 0);
  });
}

for (const mode of ['full', 'context015'] as const) test(`022 SQL completion positive independent ${mode}: scoped only, immutable input`, () => {
  const input = fixture(mode), before = structuredClone(input); frozen(input);
  assert.equal(input.contextProofs.length, 16); assert.equal(input.contextFixtures.length, 4);
  if (mode === 'full') {
    assert.equal(input.records.length, 47); assert.equal(input.selectedCases.length, 21);
    assert.deepEqual(['text', 'uuid', 'override'].map(p => input.records.filter(r => r.profile === p).length), [19, 14, 14]);
    assert.equal(input.counts.length, 8); assert.ok(input.result);
  } else { assert.equal(input.records.length, 0); assert.equal(input.counts.length, 0); assert.equal(input.result, undefined); }
  const result = classifySqlCorpus(input);
  assert.equal(result.exitCode, 0); assert.equal(result.selectedCorpusCompleted, true); assert.equal(result.sqlSubsetCompleted, mode === 'full');
  assert.equal(result.fullSqlCorpusCompleted, mode === 'full'); assert.equal(result.contextSubsetCompleted, mode === 'context015'); assert.equal(result.contextMatrixVerified, true);
  assert.equal(result.complete, false); assert.equal(result.fullG4Approved, false);
  assert.equal(result.blockedScope, 'historical-native-lanes-not-executed-by-this-command'); assert.deepEqual(result.nativeObligationsExecutedHere, []);
  assert.deepEqual(result.selectedCorpusBlockers, []); assert.deepEqual(result.sqlMissingPairs, []); assert.deepEqual(result.sqlUnexpectedPairs, []); assert.deepEqual(result.sqlDuplicatePairs, []);
  assert.deepEqual(result.selectedUnconfirmedCases, []); assert.deepEqual(result.contextMissingMarkers, []); assert.deepEqual(input, before);
});

for (let i = 0; i < 47; i++) {
  rejectsMutation(`SQL pair${i} missing`, s => { s.records.splice(i, 1); });
  rejectsMutation(`SQL pair${i} wrong profile`, s => { s.records[i]!.profile = 'wrong-profile'; });
  rejectsMutation(`SQL pair${i} duplicate preserves47`, s => { s.records[i] = { ...s.records[(i + 1) % 47]! }; assert.equal(s.records.length, 47); });
  rejectsMutation(`SQL pair${i} wrong observation`, s => { s.records[i]!.observed = 'not-completed'; });
}
const selectionMutations: readonly [string, Mutation][] = [
  ['extra pair', s => { s.records.push({ id: 'UNKNOWN', profile: 'text', observed: 'assertions-completed' }); }],
  ['missing selection', s => { s.selectedCases.pop(); }], ['extra selection', s => { s.selectedCases.push('UNKNOWN'); }],
  ['duplicate selection', s => { s.selectedCases[0] = s.selectedCases[1]!; }],
  ['self-approving candidate selection/records', s => { s.records = s.records.filter(r => r.id !== 'PG-OWNED-ROOT-OPTIONS'); s.selectedCases.shift(); }],
  ['full counts handoff', s => { s.records.push({ id: handoffIds[0]!, profile: 'text', observed: 'assertions-completed' }); s.selectedCases.push(handoffIds[0]!); s.notExecuted.shift(); }],
  ['handoff evidence in full', s => { s.handoffEvidence.push({ stage: 'COMPLETE' }); }],
  ['handoff notExecuted absent', s => { s.notExecuted.pop(); }], ['handoff notExecuted duplicate', s => { s.notExecuted[0] = s.notExecuted[1]!; }],
];
for (const [name, mutate] of selectionMutations) rejectsMutation(name, mutate);
test('022 SQL pair diagnostics are per profile/multiplicity, not mere some(id)', () => {
  const s = fixture(); const index = s.records.findIndex(r => r.id === 'TX01-SAVEPOINT' && r.profile === 'uuid');
  s.records.splice(index, 1); const result = classifySqlCorpus(s);
  assert.deepEqual(result.sqlMissingPairs, [{ id: 'TX01-SAVEPOINT', profile: 'uuid', expected: 1, observed: 0 }]);
  assert.ok(result.selectedUnconfirmedCases.includes('TX01-SAVEPOINT')); assert.equal(result.sqlSubsetCompleted, false);
});

for (const mode of ['full', 'context015'] as const) {
  for (let i = 0; i < 16; i++) {
    rejectsMutation(`context marker${i} missing`, s => { s.contextProofs.splice(i, 1); }, mode);
    rejectsMutation(`context marker${i} duplicate`, s => { s.contextProofs[i] = structuredClone(s.contextProofs[(i + 1) % 16]!); }, mode);
    rejectsMutation(`context marker${i} wrong environment`, s => { s.contextProofs[i]!.environment = 'unapproved'; }, mode);
    rejectsMutation(`context marker${i} missing selection`, s => { s.contextSelectedMarkers.splice(i, 1); }, mode);
    rejectsMutation(`context marker${i} facts not completed`, s => {
      const facts = s.contextProofs[i]!.facts;
      const key = Object.keys(facts).find(k => typeof facts[k] === 'boolean') ?? Object.keys(facts)[0]!;
      const value = facts[key]; facts[key] = typeof value === 'number' ? value + 1 : false;
    }, mode);
  }
  for (let i = 0; i < 4; i++) {
    const mutations: readonly [string, Mutation][] = [
      ['wrong lane', s => { s.contextFixtures[i]!.lane = s.contextFixtures[i]!.lane === 'serial' ? 'parallel' : 'serial'; }],
      ['wrong environment', s => { s.contextFixtures[i]!.environment = 'unapproved'; }],
      ['wrong digest', s => { s.contextResults[i]!.evidence.image.id = 'sha256:' + hex(99); }],
      ['wrong repoDigest', s => { s.contextResults[i]!.evidence.image.repoDigests[0] = 'postgres@sha256:' + hex(99); }],
      ['extra repoDigest', s => { s.contextResults[i]!.evidence.image.repoDigests.push('postgres@sha256:' + hex(99)); }],
      ['wrong platform', s => { s.contextResults[i]!.evidence.image.platform = 'linux/amd64'; }],
      ['wrong version', s => { s.contextResults[i]!.evidence.postgresVersion = '18.60'; }],
      ['wrong image tag', s => { s.contextResults[i]!.evidence.image.tag = 'postgres:latest'; }],
      ['role not verified', s => { s.contextResults[i]!.host.roleVerified = false; }],
      ['unsafe optional runtime role', s => {
        s.contextResults[i]!.evidence.runtime = { sessionUser: 'fixture_app', currentUser: 'fixture_app', superuser: false, bypassRls: false, memberships: 0, ownsObjects: false };
        Reflect.set(s.contextResults[i]!.evidence.runtime!, 'bypassRls', true);
      }],
      ['oracle rows', s => { s.contextResults[i]!.evidence.oracleRows = 9; }],
      ['baseline before', s => { s.contextFixtures[i]!.dataset.baselineBefore = false; }],
      ['baseline after', s => { s.contextFixtures[i]!.dataset.baselineAfter = false; }],
      ['expected rows', s => { s.contextFixtures[i]!.dataset.expectedRows = 9; }],
      ['result not ok', s => { s.contextResults[i]!.ok = false; }],
      ['host error', s => { s.contextResults[i]!.host.errors = 1; }], ['pool not ended', s => { s.contextResults[i]!.host.ended = false; }],
      ['created removed', s => { s.contextResults[i]!.host.removed++; }], ['acquired released', s => { s.contextResults[i]!.host.released++; }],
      ['zero generations', s => { s.contextResults[i]!.host.created = s.contextResults[i]!.host.removed = 0; }],
      ['non-integer counter', s => { s.contextResults[i]!.host.acquired = s.contextResults[i]!.host.released = 1.5; }],
      ['container binding', s => { s.contextFixtures[i]!.absence.containerId = hex(90); }],
      ['network binding', s => { s.contextFixtures[i]!.absence.networkId = hex(91); }],
      ['invalid container', s => { s.contextResults[i]!.evidence.container = 'not-an-id'; s.contextFixtures[i]!.absence.containerId = 'not-an-id'; }],
      ['absence container', s => { s.contextFixtures[i]!.absence.containerAbsent = false; }],
      ['absence network', s => { s.contextFixtures[i]!.absence.networkAbsent = false; }],
      ['cleanup container', s => { s.contextResults[i]!.evidence.cleanup.containerAbsent = false; }],
      ['cleanup network', s => { s.contextResults[i]!.evidence.cleanup.networkAbsent = false; }],
    ];
    for (const [name, mutate] of mutations) rejectsMutation(`fixture${i} ${name}`, mutate, mode);
    for (const field of ['primary', 'poolCleanupError', 'cleanupError'] as const) for (const reason of [false, 0, '', null, Number.NaN, 'ERROR']) {
      rejectsMutation(`context${i} ${field} present ${errorLabel(reason)}`, s => { s.contextResults[i]![field] = reason; }, mode);
    }
  }
  for (const image of [0, 1]) for (const field of ['databaseAuthorizations', 'protectedQueries', 'mismatches', 'revocations', 'deniedProtectedQueries', 'completed']) {
    rejectsMutation(`022 image${image} fact ${field}`, s => {
      const f = s.contextProofs[image * 8 + 6]!.facts; const value = f[field]; f[field] = typeof value === 'number' ? value + 1 : false;
    }, mode);
  }
  for (const [name, mutate] of [
    ['extra context marker', (s: Fixture) => { s.contextProofs.push({ id: 'UNKNOWN', environment: images[0]!.tag, facts: { completed: true } }); }],
    ['extra marker selection', (s: Fixture) => { s.contextSelectedMarkers.push('UNKNOWN'); }],
    ['duplicate marker selection', (s: Fixture) => { s.contextSelectedMarkers[0] = s.contextSelectedMarkers[1]!; }],
    ['short fixture matrix', (s: Fixture) => { s.contextFixtures.pop(); }], ['short result matrix', (s: Fixture) => { s.contextResults.pop(); }],
    ['extra matrix fixture', (s: Fixture) => { s.contextFixtures.push(structuredClone(s.contextFixtures[0]!)); }],
    ['extra matrix result', (s: Fixture) => { s.contextResults.push(structuredClone(s.contextResults[0]!)); }],
    ['duplicate matrix pair', (s: Fixture) => { s.contextFixtures[1] = structuredClone(s.contextFixtures[0]!); s.contextResults[1] = structuredClone(s.contextResults[0]!); }],
    ['swapped result binding', (s: Fixture) => { [s.contextResults[0], s.contextResults[1]] = [s.contextResults[1]!, s.contextResults[0]!]; }],
    ['matrix not completed', (s: Fixture) => { s.contextMatrixCompleted = false; }],
    ['matrix true alone', (s: Fixture) => { s.contextResults = []; s.contextFixtures = []; s.contextProofs = []; }],
    ['duplicate network IDs with consistent binding', (s: Fixture) => {
      s.contextResults[1]!.evidence.network = s.contextResults[0]!.evidence.network;
      s.contextFixtures[1]!.absence.networkId = s.contextResults[0]!.evidence.network;
    }],
    ['cross-kind resource collision with consistent binding', (s: Fixture) => {
      s.contextResults[1]!.evidence.network = s.contextResults[0]!.evidence.container;
      s.contextFixtures[1]!.absence.networkId = s.contextResults[0]!.evidence.container;
    }],
    ['duplicate run binding', (s: Fixture) => { s.contextResults[1]!.evidence.run = s.contextResults[0]!.evidence.run; }],
  ] as const) rejectsMutation(name, mutate, mode);
}

const legacyMutations: readonly [string, Mutation][] = [
  ['legacy result absent', s => { s.result = undefined; }], ['legacy not ok', s => { s.result!.ok = false; }],
  ['legacy role not verified', s => { s.result!.host.roleVerified = false; }], ['legacy not connected', s => { s.result!.host.connected = false; }],
  ['legacy not ended', s => { s.result!.host.poolEnded = false; }], ['legacy pool error', s => { s.result!.host.poolErrors = 1; }],
  ['legacy client error', s => { s.result!.host.clientErrors = 1; }], ['legacy lease at close', s => { s.result!.host.leasesAtClose = 1; }],
  ['legacy lease after close', s => { s.result!.host.leasesAfterClose = 1; }], ['legacy closure lifecycle absent', s => { s.result!.host.lifecycle = []; }],
  ['legacy lifecycle dirty', s => { s.result!.host.lifecycle[1]!.leases = 1; }], ['legacy last lifecycle clients', s => { s.result!.host.lifecycle[2]!.clients = 1; }],
  ['legacy oracle rows', s => { s.result!.evidence.oracleRows = 17; }], ['legacy counterproof', s => { s.result!.evidence.counterproofDetected = false; }],
  ['legacy wrong image', s => { s.result!.evidence.image.id = images[1]!.id; }],
  ['legacy wrong tag', s => { s.result!.evidence.image.tag = images[1]!.tag; }],
  ['legacy wrong digest', s => { s.result!.evidence.image.repoDigests = []; }],
  ['legacy wrong platform', s => { s.result!.evidence.image.platform = 'linux/amd64'; }],
  ['legacy wrong server version', s => { s.result!.evidence.postgresVersion = '18.5'; }],
  ['legacy invalid run', s => { s.result!.evidence.run = 'invalid'; }],
  ['legacy container not absent', s => { s.result!.evidence.cleanup.containerAbsent = false; }],
  ['legacy network not absent', s => { s.result!.evidence.cleanup.networkAbsent = false; }],
  ['legacy invalid endpoint', s => { s.result!.evidence.endpoint!.port = 0; }],
  ['legacy full oracle witness', s => { s.legacyFullOracleVerified = false; }], ['legacy independent absence witness', s => { s.mainIndependentAbsenceVerified = false; }],
  ['legacy unsafe superuser', s => { Reflect.set(s.result!.evidence.runtime!, 'superuser', true); }],
  ['legacy unsafe bypass', s => { Reflect.set(s.result!.evidence.runtime!, 'bypassRls', true); }],
  ['legacy unsafe membership', s => { Reflect.set(s.result!.evidence.runtime!, 'memberships', 1); }],
  ['legacy unsafe ownership', s => { Reflect.set(s.result!.evidence.runtime!, 'ownsObjects', true); }],
  ['legacy wrong session user', s => { s.result!.evidence.runtime!.sessionUser = 'admin'; }],
  ['legacy wrong current user', s => { s.result!.evidence.runtime!.currentUser = 'admin'; }],
  ['legacy missing runtime role', s => { s.result!.evidence.runtime = undefined; }],
  ['legacy container collides contextual', s => { s.result!.evidence.container = s.contextResults[0]!.evidence.container; }],
  ['contextual resources duplicate but bound', s => { s.contextResults[1]!.evidence.container = s.contextResults[0]!.evidence.container; s.contextFixtures[1]!.absence.containerId = s.contextResults[0]!.evidence.container; }],
  ['aux pool label absent', s => { s.counts.pop(); }], ['aux pool label extra', s => { s.counts.push({ ...s.counts[0]!, lane: 'UNKNOWN' }); }],
  ['aux pool label duplicate', s => { s.counts[1]!.lane = s.counts[0]!.lane; }],
];
for (const [name, mutate] of legacyMutations) rejectsMutation(name, mutate);
for (let i = 0; i < 8; i++) for (const [name, mutate] of [
  ['created/removed', (s: Fixture) => { s.counts[i]!.removed++; }], ['acquire/release', (s: Fixture) => { s.counts[i]!.release++; }],
  ['not ended', (s: Fixture) => { s.counts[i]!.poolEnded = false; }], ['end pending', (s: Fixture) => { s.counts[i]!.endSettled = false; }],
  ['end rejected', (s: Fixture) => { s.counts[i]!.endRejected = true; }], ['deadline', (s: Fixture) => { s.counts[i]!.closeDeadline = true; }],
  ['zero balanced', (s: Fixture) => { s.counts[i]!.created = s.counts[i]!.removed = 0; }],
  ['unsafe integer', (s: Fixture) => { s.counts[i]!.acquire = s.counts[i]!.release = Number.MAX_SAFE_INTEGER + 1; }],
] as const) rejectsMutation(`aux pool${i} ${name}`, mutate);
for (const field of ['primary', 'poolCleanupError', 'cleanupError'] as const) for (const reason of [false, 0, '', null, Number.NaN, 'ERROR']) {
  rejectsMutation(`legacy ${field} present ${errorLabel(reason)}`, s => { s.result![field] = reason; });
}
for (const mode of ['full', 'context015'] as const) {
  for (const field of ['primary', 'cleanup'] as const) for (const reason of [false, 0, '', null, Number.NaN, 'ERROR']) rejectsMutation(`root ${field} present ${errorLabel(reason)}`, s => { s[field] = reason; }, mode);
  for (const [name, mutate] of [
    ['node version', (s: Fixture) => { s.nodeVersion = 'v26.12.0'; }], ['no local', (s: Fixture) => { s.localCreated = false; }],
    ['local disposal not reached', (s: Fixture) => { s.localDisposed = false; }], ['temporary remains', (s: Fixture) => { s.temporaryAbsent = false; }],
    ['abort without signal', (s: Fixture) => { s.signalAborted = true; }], ['unconfirmed pools', (s: Fixture) => { s.unconfirmedOwnedPools = 1; }],
    ['unknown signal', (s: Fixture) => { s.cancelledSignal = 'UNKNOWN'; }],
    ['missing contract', (s: Fixture) => { Reflect.deleteProperty(s, 'completionContract'); }],
    ['wrong contract', (s: Fixture) => { Reflect.set(s, 'completionContract', 'sql-corpus022-unknown'); }],
  ] as const) rejectsMutation(name, mutate, mode);
  for (const [signal, exit] of [['SIGINT', 130], ['SIGTERM', 143]] as const) test(`022 SQL completion ${mode} ${signal} always precedes scoped success or failure`, () => {
    const s = fixture(mode); s.cancelledSignal = signal; assert.equal(classifySqlCorpus(s).exitCode, exit);
    s.signalAborted = true; s.primary = false; s.contextResults = []; assert.equal(classifySqlCorpus(s).exitCode, exit);
  });
}
for (const [name, mutate] of [
  ['legacy records', (s: Fixture) => { s.records.push({ id: 'SQL01-SETTER-FAULT', profile: 'text', observed: 'assertions-completed' }); }],
  ['legacy result', (s: Fixture) => { s.result = fixture().result; }], ['legacy pool', (s: Fixture) => { s.counts.push(fixture().counts[0]!); }],
  ['handoff', (s: Fixture) => { s.handoffEvidence.push({ stage: 'COMPLETE' }); }], ['legacy oracle witness', (s: Fixture) => { s.legacyFullOracleVerified = true; }],
  ['legacy absence witness', (s: Fixture) => { s.mainIndependentAbsenceVerified = true; }],
  ['missing selected case', (s: Fixture) => { s.selectedCases.pop(); }],
  ['duplicated selected case', (s: Fixture) => { s.selectedCases[0] = s.selectedCases[1]!; }],
] as const) rejectsMutation(`context-only rejects ${name}`, mutate, 'context015');
for (const mode of ['setter', 'handoff', 'remaining15', 'invalid', 'UNKNOWN']) rejectsMutation(`partial/invalid ${mode} cannot become0`, s => { s.mode = mode; });
for (const mode of ['setter', 'handoff', 'remaining15', 'invalid', 'UNKNOWN']) for (const [signal, exit] of [['SIGINT', 130], ['SIGTERM', 143]] as const) {
  test(`022 SQL completion ${mode} preserves ${signal} precedence`, () => {
    const s = fixture(); s.mode = mode; s.cancelledSignal = signal; s.signalAborted = true;
    assert.equal(classifySqlCorpus(s).exitCode, exit);
  });
}
test('022 SQL completion keeps otherwise complete partial selectors native1 and exposes pair diagnostics', () => {
  for (const mode of ['setter', 'handoff', 'remaining15']) {
    const s = fixture(); s.mode = mode; s.contextResults = []; s.contextFixtures = []; s.contextProofs = []; s.contextSelectedMarkers = [];
    s.records = mode === 'setter' ? [{ id: 'SQL01-SETTER-FAULT', profile: 'text', observed: 'assertions-completed' }]
      : mode === 'handoff' ? handoffIds.map(id => ({ id, profile: 'text', observed: 'assertions-completed' }))
        : s.records.filter(r => !['PG-OWNED-ROOT-OPTIONS', 'AUTH01-AWAIT-CANONICAL', 'AUTH02-REJECT-NO-LEASE', 'AUTH03-TEXT-EXACT-BOUND-VALUE', 'CTX02-03-REENTRY-CLOSED', 'SQL01-SETTER-FAULT'].includes(r.id));
    s.selectedCases = [...new Set(s.records.map(r => r.id))]; s.notExecuted = [...selectedFull, ...handoffIds].filter(id => !s.selectedCases.includes(id));
    const result = classifySqlCorpus(s); assert.equal(result.exitCode, 1); assert.deepEqual(result.sqlMissingPairs, []); assert.deepEqual(result.sqlUnexpectedPairs, []);
    assert.ok(result.selectedCorpusBlockers.includes('MODE_NOT_COMPLETABLE'));
  }
});
test('022 SQL completion never reinterprets historical literal reports, status, blocked or proof hashes as evidence', () => {
  const historical = { complete: false, blocked: [{ id: 'PG-OWNED-NATIVE-FAULTS', status: 'NATIVE_PROOF_PENDING' }], nativeExit: 1, sqlSubsetCompleted: true,
    contextMatrixCompleted: true, selectedUnconfirmedCases: [], contextMissingMarkers: [], proofHash: '0'.repeat(64) };
  const before = structuredClone(historical);
  for (const candidate of [undefined, historical, { ...historical, completionContract: 'sql-corpus022-v1' }, { ...historical, completionContract: 'sql-corpus022-v1', blocked: [] }]) {
    const result = classifySqlCorpus(candidate as unknown as SqlCorpusSnapshot | undefined);
    assert.equal(result.exitCode, 1); assert.equal(result.selectedCorpusCompleted, false); assert.deepEqual(result.selectedCorpusBlockers, ['COMPLETION_CONTRACT']);
  }
  assert.deepEqual(historical, before);
});
