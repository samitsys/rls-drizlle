// Private, pure classification of this command's current corpus. Never a G4 certificate.
import type { RlsRunResult } from './rls-fixture.js';
import type { ContextRunResult } from './context-fixture.js';

type DeepReadonly<T> = T extends readonly (infer V)[] ? readonly DeepReadonly<V>[]
  : T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
type Outcome<T> = DeepReadonly<Omit<T, 'primary' | 'poolCleanupError' | 'cleanupError'>> & {
  readonly primary: unknown; readonly poolCleanupError: unknown; readonly cleanupError: unknown;
};
export interface SqlCorpusSnapshot {
  readonly completionContract: 'sql-corpus022-v1';
  readonly mode: string;
  readonly nodeVersion: string;
  readonly primary: unknown;
  readonly cleanup: unknown;
  readonly localCreated: boolean;
  readonly localDisposed: boolean;
  readonly temporaryAbsent: boolean;
  readonly signalAborted: boolean;
  readonly cancelledSignal: string | null;
  readonly unconfirmedOwnedPools: number;
  readonly legacyFullOracleVerified: boolean;
  readonly mainIndependentAbsenceVerified: boolean;
  readonly result: Outcome<RlsRunResult> | undefined;
  readonly records: readonly { readonly id: string; readonly profile: string; readonly observed: string }[];
  readonly counts: readonly {
    readonly lane: string; readonly created: number; readonly removed: number; readonly acquire: number; readonly release: number;
    readonly poolEnded: boolean; readonly closeDeadline: boolean; readonly endSettled: boolean; readonly endRejected: boolean;
  }[];
  readonly selectedCases: readonly string[];
  readonly notExecuted: readonly string[];
  readonly handoffEvidence: readonly unknown[];
  readonly contextMatrixCompleted: boolean;
  readonly contextSelectedMarkers: readonly string[];
  readonly contextResults: readonly Outcome<ContextRunResult>[];
  readonly contextProofs: readonly {
    readonly id: string; readonly environment: string; readonly facts: Readonly<Record<string, number | boolean>>;
  }[];
  readonly contextFixtures: readonly {
    readonly environment: string; readonly lane: 'serial' | 'parallel';
    readonly dataset: { readonly expectedRows: number; readonly baselineBefore: boolean; readonly baselineAfter: boolean };
    readonly absence: { readonly containerId: string; readonly networkId: string; readonly containerAbsent: boolean; readonly networkAbsent: boolean };
  }[];
}
interface PairDiagnostic { readonly id: string; readonly profile: string; readonly expected: number; readonly observed: number; }
interface Coverage { readonly missing: readonly string[]; readonly unexpected: readonly string[]; readonly duplicate: readonly string[]; }
export type SqlCorpusBlocker = 'COMPLETION_CONTRACT' | 'MODE_NOT_COMPLETABLE' | 'RUN_HEALTH'
  | 'SQL_SELECTION' | 'SQL_RECORD_PAIRS' | 'SQL_RECORD_OBSERVATION' | 'LEGACY_RESULT' | 'AUXILIARY_POOLS'
  | 'CONTEXT_MARKERS' | 'CONTEXT_SELECTION' | 'CONTEXT_MATRIX' | 'CONTEXT_FACTS' | 'RESOURCE_BINDING'
  | 'CONTEXT_LEGACY_EXTRAS';
export interface SqlCorpusCompletion {
  readonly completionContract: 'sql-corpus022-v1';
  readonly complete: false;
  readonly fullG4Approved: false;
  readonly blockedScope: 'historical-native-lanes-not-executed-by-this-command';
  readonly nativeObligationsExecutedHere: readonly [];
  readonly sqlSubsetCompleted: boolean;
  readonly contextMatrixVerified: boolean;
  readonly contextSubsetCompleted: boolean;
  readonly fullSqlCorpusCompleted: boolean;
  readonly selectedCorpusCompleted: boolean;
  readonly selectedCorpusBlockers: readonly SqlCorpusBlocker[];
  readonly sqlMissingPairs: readonly PairDiagnostic[];
  readonly sqlUnexpectedPairs: readonly PairDiagnostic[];
  readonly sqlDuplicatePairs: readonly PairDiagnostic[];
  readonly selectedUnconfirmedCases: readonly string[];
  readonly selectedCaseCoverage: Coverage;
  readonly contextSelectedMarkers: readonly string[];
  readonly contextObservedMarkers: readonly string[];
  readonly contextMissingMarkers: readonly string[];
  readonly contextUnexpectedMarkers: readonly string[];
  readonly contextDuplicateMarkers: readonly string[];
  readonly exitCode: 0 | 1 | 130 | 143;
}

// Independent literal catalogs, not learned from selectedCases or candidate records.
const textOnly = Object.freeze(['PG-OWNED-ROOT-OPTIONS', 'AUTH01-AWAIT-CANONICAL', 'AUTH02-REJECT-NO-LEASE',
  'AUTH03-TEXT-EXACT-BOUND-VALUE', 'CTX02-03-REENTRY-CLOSED', 'SQL01-SETTER-FAULT']);
const common = Object.freeze(['SQL01-03-08-09-ABC-NATIVE', 'SQL04-07-WRITES-ATOMIC-ORACLE', 'TX02-COMMIT-ROLLBACK-ORACLE',
  'TX01-SAVEPOINT', 'TX06-STATEMENT-TIMEOUT', 'ROLE02-03-DENIED-PRIVILEGES', 'TX03-CACHE01-MAX1-ABA',
  'TX05-PREFLIGHT-NONEMPTY-SAME-OTHER', 'TX06-ACQUISITION-TIMEOUT-NOT-SQL-ABORT', 'TX03-ERROR-THEN-B-NO-RESIDUAL',
  'TX04-RETAINED-HANDLE-LIMIT', 'CTX01-TX03-MAX2-OVERLAP', 'TX04-05-ROOT-GUC-LIMIT']);
const handoffs = Object.freeze(['ACTIVE-CLIENT-HANDOFF-MAX1-RECHECKOUT', 'ACTIVE-CLIENT-HANDOFF-MAX2-DISPATCHER']);
const serialMarkers = Object.freeze(['CTX015-HEALTHY-REUSE-PRINCIPAL-OPTIONAL', 'CTX015-CRUD-RAW-PREPARED-RELATIONS-NESTED-AUTH',
  'CTX015-SNAPSHOT-BEFORE-NATIVE-ACQUIRE', 'CTX015-DIRECT-LOCAL-ROLLBACK-SAME-PID',
  'CTX015-ERROR-DISCARD-REPLACEMENT-NOT-ROLLBACK-CLEAN-PROOF', 'CTX015-ALL-KEY-PREFLIGHT-SECOND-LAST-SETTER',
  'CTX022-RESOURCE-DATABASE-REAUTH-EQUALITY']);
const parallelMarker = 'CTX015-PARALLEL-CAUSAL-BARRIER';
const images = Object.freeze([
  Object.freeze({ tag: 'postgres:18.6-alpine', id: 'sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5', version: '18.6' }),
  Object.freeze({ tag: 'postgres:18.6-bookworm', id: 'sha256:f1ea2a1a4fb7b68d4836be1fdcb8a6466a89b072158bf9d97663600538c294c5', version: '18.6 (Debian 18.6-1.pgdg12+2)' }),
]);
const poolLabels = Object.freeze(['authorization', 'setter-reserved-prefix', 'reuse-text', 'reuse-uuid', 'reuse-override',
  'overlap-text', 'overlap-uuid', 'overlap-override']);
type Pair = readonly [id: string, profile: string];
function catalog(mode: string): readonly Pair[] {
  const shared: Pair[] = common.flatMap(id => ['text', 'uuid', 'override'].map(profile => [id, profile] as const));
  const conditional: Pair[] = [['AUTH03-UUID-CANONICAL-REJECT', 'uuid'], ['SQL02-OVERRIDE-WRONG-KEY-CLOSED', 'override']];
  if (mode === 'full') return [...textOnly.map(id => [id, 'text'] as const), ...shared, ...conditional];
  if (mode === 'remaining15') return [...shared, ...conditional];
  if (mode === 'setter') return [['SQL01-SETTER-FAULT', 'text']];
  if (mode === 'handoff') return handoffs.map(id => [id, 'text'] as const);
  return [];
}
function frequencies(values: readonly string[]): Map<string, number> {
  const result = new Map<string, number>(); for (const value of values) result.set(value, (result.get(value) ?? 0) + 1); return result;
}
function coverage(actual: readonly string[], expected: readonly string[]): Coverage {
  const actualCounts = frequencies(actual), expectedCounts = frequencies(expected);
  return {
    missing: [...expectedCounts].filter(([key, count]) => (actualCounts.get(key) ?? 0) < count).map(([key]) => key),
    unexpected: [...actualCounts].filter(([key, count]) => count > (expectedCounts.get(key) ?? 0)).map(([key]) => key),
    duplicate: [...actualCounts].filter(([, count]) => count > 1).map(([key]) => key),
  };
}
const exact = (c: Coverage): boolean => c.missing.length === 0 && c.unexpected.length === 0 && c.duplicate.length === 0;
const pairKey = (id: string, profile: string): string => JSON.stringify([id, profile]);
const positive = (value: number): boolean => Number.isSafeInteger(value) && value > 0;
const balanced = (created: number, removed: number, acquired: number, released: number): boolean =>
  positive(created) && positive(acquired) && Number.isSafeInteger(removed) && Number.isSafeInteger(released) && created === removed && acquired === released;
const noErrors = (r: { readonly primary: unknown; readonly poolCleanupError: unknown; readonly cleanupError: unknown }): boolean =>
  r.primary === undefined && r.poolCleanupError === undefined && r.cleanupError === undefined;
const validId = (id: string): boolean => typeof id === 'string' && /^[a-f0-9]{64}$/.test(id);
function safeRole(runtime: DeepReadonly<RlsRunResult['evidence']['runtime']>): boolean {
  return runtime !== undefined && runtime !== null && runtime.sessionUser === 'fixture_app' && runtime.currentUser === 'fixture_app'
    && runtime.superuser === false && runtime.bypassRls === false && runtime.memberships === 0 && runtime.ownsObjects === false;
}
function fixtureVerified(e: DeepReadonly<RlsRunResult['evidence']> | undefined, image: typeof images[number], rows: number): boolean {
  return e !== undefined && e !== null && e.image?.tag === image.tag && e.image.id === image.id && e.image.platform === 'linux/arm64'
    && Array.isArray(e.image.repoDigests) && exact(coverage(e.image.repoDigests, [`postgres@${image.id}`]))
    && e.postgresVersion === image.version && typeof e.dockerVersion === 'string' && /^\d+\.\d+\.\d+$/.test(e.dockerVersion)
    && typeof e.run === 'string' && /^[a-f0-9]{32}$/.test(e.run) && validId(e.container) && validId(e.network) && e.container !== e.network
    && e.oracleRows === rows && e.cleanup?.containerAbsent === true && e.cleanup.networkAbsent === true
    && e.endpoint?.host === '127.0.0.1' && Number.isSafeInteger(e.endpoint.port) && e.endpoint.port > 0 && e.endpoint.port <= 65535;
}
function legacyVerified(s: SqlCorpusSnapshot): boolean {
  const r = s.result, host = r?.host;
  if (!r || !host || !r.evidence) return false;
  return r.ok === true && noErrors(r) && fixtureVerified(r.evidence, images[0]!, 18) && safeRole(r.evidence.runtime)
    && r.evidence.counterproofDetected === true && s.legacyFullOracleVerified === true && s.mainIndependentAbsenceVerified === true
    && host.connected === true && host.roleVerified === true && host.poolEnded === true && host.poolErrors === 0 && host.clientErrors === 0
    && host.leasesAtClose === 0 && host.leasesAfterClose === 0 && positive(host.backendPid ?? 0)
    && Array.isArray(host.lifecycle) && host.lifecycle.some(event => event.phase === 'pool-close-confirmed' && event.clients === 0 && event.leases === 0)
    && host.lifecycle.at(-1)?.phase === 'docker-cleanup-start' && host.lifecycle.at(-1)?.clients === 0 && host.lifecycle.at(-1)?.leases === 0;
}
function auxiliaryVerified(s: SqlCorpusSnapshot): boolean {
  return exact(coverage(s.counts.map(p => p.lane), poolLabels)) && s.counts.every(p => balanced(p.created, p.removed, p.acquire, p.release)
    && p.poolEnded === true && p.endSettled === true && p.closeDeadline === false && p.endRejected === false);
}
function factsVerified(proof: SqlCorpusSnapshot['contextProofs'][number]): boolean {
  const f = proof.facts; if (!f || typeof f !== 'object') return false;
  switch (proof.id) {
    case 'CTX015-HEALTHY-REUSE-PRINCIPAL-OPTIONAL': return typeof f.before === 'number' && positive(f.before) && f.before === f.after && f.samePid === true && f.units === 6;
    case 'CTX015-CRUD-RAW-PREPARED-RELATIONS-NESTED-AUTH': return f.completed === true;
    case 'CTX015-SNAPSHOT-BEFORE-NATIVE-ACQUIRE': return f.queued === true && f.unchangedSql === true;
    case 'CTX015-DIRECT-LOCAL-ROLLBACK-SAME-PID': return typeof f.before === 'number' && positive(f.before) && f.before === f.after && f.samePid === true;
    case 'CTX015-ERROR-DISCARD-REPLACEMENT-NOT-ROLLBACK-CLEAN-PROOF': return typeof f.before === 'number' && typeof f.after === 'number' && positive(f.before) && positive(f.after) && f.before !== f.after && f.differentPid === true;
    case 'CTX015-ALL-KEY-PREFLIGHT-SECOND-LAST-SETTER': return f.residualKeys === 4 && f.faultCases === 9 && f.zeroWork === true;
    case 'CTX022-RESOURCE-DATABASE-REAUTH-EQUALITY': return f.databaseAuthorizations === 4 && f.protectedQueries === 2 && f.mismatches === 1 && f.revocations === 1 && f.deniedProtectedQueries === 0 && f.completed === true;
    case 'CTX015-PARALLEL-CAUSAL-BARRIER': return f.entered === 2 && f.distinctPids === 2;
    default: return false;
  }
}
function contextVerified(s: SqlCorpusSnapshot): boolean {
  if (s.contextMatrixCompleted !== true || s.contextResults.length !== 4 || s.contextFixtures.length !== 4) return false;
  return s.contextResults.every((r, index) => {
    const fixture = s.contextFixtures[index], image = images[Math.floor(index / 2)], host = r?.host;
    if (!fixture || !image || !r || !host) return false;
    return fixture.environment === image.tag && fixture.lane === (index % 2 === 0 ? 'serial' : 'parallel')
      && fixture.dataset?.expectedRows === 10 && fixture.dataset.baselineBefore === true && fixture.dataset.baselineAfter === true
      && fixture.absence?.containerId === r.evidence?.container && fixture.absence.networkId === r.evidence?.network
      && fixture.absence.containerAbsent === true && fixture.absence.networkAbsent === true
      && r.ok === true && noErrors(r) && fixtureVerified(r.evidence, image, 10)
      // Context host's actual verifier is authoritative for the executed role assertion;
      // unlike the legacy host, it does not populate evidence.runtime.
      && (r.evidence.runtime === undefined || safeRole(r.evidence.runtime))
      && host.roleVerified === true && host.ended === true && host.errors === 0
      && balanced(host.created, host.removed, host.acquired, host.released);
  });
}
function resourceBinding(s: SqlCorpusSnapshot): boolean {
  const evidence = s.contextResults.map(r => r.evidence);
  if (s.mode === 'full' && s.result) evidence.push(s.result.evidence);
  const ids = evidence.flatMap(e => e ? [e.container, e.network] : ['']);
  const runs = evidence.map(e => e?.run);
  return ids.every(validId) && new Set(ids).size === ids.length && new Set(runs).size === runs.length;
}

/** Internal snapshot only. A marker, historical status/hash, or JSON report cannot certify completion. */
export function classifySqlCorpus(s: SqlCorpusSnapshot | undefined): SqlCorpusCompletion {
  const blockers: SqlCorpusBlocker[] = [];
  const missingPairs: PairDiagnostic[] = [], unexpectedPairs: PairDiagnostic[] = [], duplicatePairs: PairDiagnostic[] = [];
  const emptyCoverage: Coverage = { missing: [], unexpected: [], duplicate: [] };
  const finish = (fields: Omit<SqlCorpusCompletion, 'completionContract' | 'complete' | 'fullG4Approved' | 'blockedScope' | 'nativeObligationsExecutedHere' | 'selectedCorpusBlockers' | 'exitCode'>): SqlCorpusCompletion => ({
    completionContract: 'sql-corpus022-v1', complete: false, fullG4Approved: false,
    blockedScope: 'historical-native-lanes-not-executed-by-this-command', nativeObligationsExecutedHere: [],
    ...fields, selectedCorpusBlockers: blockers,
    exitCode: s?.cancelledSignal === 'SIGINT' ? 130 : s?.cancelledSignal === 'SIGTERM' ? 143 : fields.selectedCorpusCompleted ? 0 : 1,
  });
  // Refuse old reports even if their previous weak booleans were true. No defaults fabricate facts.
  if (!s || s.completionContract !== 'sql-corpus022-v1' || !Object.hasOwn(s, 'primary') || !Object.hasOwn(s, 'cleanup')
    || !['records', 'counts', 'selectedCases', 'notExecuted', 'handoffEvidence', 'contextSelectedMarkers', 'contextResults', 'contextProofs', 'contextFixtures'].every(key => Array.isArray(Reflect.get(s, key)))) {
    blockers.push('COMPLETION_CONTRACT');
    return finish({ sqlSubsetCompleted: false, contextMatrixVerified: false, contextSubsetCompleted: false, fullSqlCorpusCompleted: false,
      selectedCorpusCompleted: false, sqlMissingPairs: [], sqlUnexpectedPairs: [], sqlDuplicatePairs: [], selectedUnconfirmedCases: [],
      selectedCaseCoverage: emptyCoverage, contextSelectedMarkers: [], contextObservedMarkers: [], contextMissingMarkers: [], contextUnexpectedMarkers: [], contextDuplicateMarkers: [] });
  }
  const completable = s.mode === 'full' || s.mode === 'context015';
  if (!completable) blockers.push('MODE_NOT_COMPLETABLE');
  const healthy = /^v(2[6-9]|[3-9][0-9]|[1-9][0-9]{2,})\./.test(s.nodeVersion) && s.primary === undefined && s.cleanup === undefined && s.localCreated === true
    && s.localDisposed === true && s.temporaryAbsent === true && s.signalAborted === false && s.cancelledSignal === null && s.unconfirmedOwnedPools === 0;
  if (!healthy) blockers.push('RUN_HEALTH');
  const expectedPairs = catalog(s.mode), expectedPairCounts = frequencies(expectedPairs.map(([id, profile]) => pairKey(id, profile)));
  const actualPairCounts = frequencies(s.records.map(r => pairKey(r.id, r.profile)));
  for (const key of new Set([...expectedPairCounts.keys(), ...actualPairCounts.keys()])) {
    const expectedPair = expectedPairs.find(([id, profile]) => pairKey(id, profile) === key);
    const record = s.records.find(r => pairKey(r.id, r.profile) === key);
    const id = expectedPair?.[0] ?? record?.id, profile = expectedPair?.[1] ?? record?.profile;
    if (id === undefined || profile === undefined) continue;
    const entry = { id, profile, expected: expectedPairCounts.get(key) ?? 0, observed: actualPairCounts.get(key) ?? 0 };
    if (entry.observed < entry.expected) missingPairs.push(entry);
    if (entry.observed > entry.expected) unexpectedPairs.push(entry);
    if (entry.observed > 1) duplicatePairs.push(entry);
  }
  const pairComplete = missingPairs.length === 0 && unexpectedPairs.length === 0 && duplicatePairs.length === 0;
  const observationsComplete = s.records.every(r => r.observed === 'assertions-completed');
  if (!pairComplete) blockers.push('SQL_RECORD_PAIRS');
  if (!observationsComplete) blockers.push('SQL_RECORD_OBSERVATION');
  const expectedMarkers = completable ? images.flatMap(image => [...serialMarkers, parallelMarker].map(id => `${image.tag}:${id}`)) : [];
  const observedMarkers = s.contextProofs.map(p => `${p.environment}:${p.id}`), markers = coverage(observedMarkers, expectedMarkers);
  const observedMarkerCounts = frequencies(observedMarkers);
  const markerSelection = coverage(s.contextSelectedMarkers, expectedMarkers);
  const selected = coverage(s.selectedCases, s.mode === 'context015' ? expectedMarkers : [...new Set(expectedPairs.map(([id]) => id))]);
  const allSqlIds = [...new Set(catalog('full').map(([id]) => id)), ...handoffs];
  const notExecuted = coverage(s.notExecuted, allSqlIds.filter(id => !expectedPairs.some(([expected]) => expected === id)));
  const sqlSelectionComplete = exact(selected) && exact(notExecuted) && (s.mode !== 'full' || s.handoffEvidence.length === 0);
  if (!sqlSelectionComplete) blockers.push('SQL_SELECTION');
  if (!exact(markers)) blockers.push('CONTEXT_MARKERS');
  if (!exact(markerSelection)) blockers.push('CONTEXT_SELECTION');
  const matrix = contextVerified(s), facts = s.contextProofs.every(factsVerified), binding = resourceBinding(s);
  if (completable && !matrix) blockers.push('CONTEXT_MATRIX');
  if (completable && !facts) blockers.push('CONTEXT_FACTS');
  if (completable && !binding) blockers.push('RESOURCE_BINDING');
  const legacy = s.mode === 'full' && legacyVerified(s), pools = s.mode === 'full' && auxiliaryVerified(s);
  if (s.mode === 'full' && !legacy) blockers.push('LEGACY_RESULT');
  if (s.mode === 'full' && !pools) blockers.push('AUXILIARY_POOLS');
  const noLegacy = s.result === undefined && s.records.length === 0 && s.counts.length === 0 && s.handoffEvidence.length === 0
    && s.legacyFullOracleVerified === false && s.mainIndependentAbsenceVerified === false;
  if (s.mode === 'context015' && !noLegacy) blockers.push('CONTEXT_LEGACY_EXTRAS');
  const sqlSubsetCompleted = s.mode === 'full' && healthy && pairComplete && observationsComplete && sqlSelectionComplete && legacy && pools;
  const contextMatrixVerified = completable && healthy && matrix && facts && binding && exact(markers) && exact(markerSelection);
  const contextSubsetCompleted = s.mode === 'context015' && contextMatrixVerified && noLegacy && sqlSelectionComplete;
  const fullSqlCorpusCompleted = s.mode === 'full' && sqlSubsetCompleted && contextMatrixVerified;
  const selectedUnconfirmedCases = s.selectedCases.filter(id => s.mode === 'context015'
    ? observedMarkerCounts.get(id) !== 1 || !s.contextProofs.some(p => `${p.environment}:${p.id}` === id && factsVerified(p))
    : !expectedPairs.some(([expected]) => expected === id) || expectedPairs.some(([expected, profile]) => expected === id
      && (actualPairCounts.get(pairKey(id, profile)) !== 1 || !s.records.some(r => r.id === id && r.profile === profile && r.observed === 'assertions-completed'))));
  return finish({ sqlSubsetCompleted, contextMatrixVerified, contextSubsetCompleted, fullSqlCorpusCompleted,
    selectedCorpusCompleted: fullSqlCorpusCompleted || contextSubsetCompleted, sqlMissingPairs: missingPairs, sqlUnexpectedPairs: unexpectedPairs, sqlDuplicatePairs: duplicatePairs,
    selectedUnconfirmedCases, selectedCaseCoverage: selected, contextSelectedMarkers: s.contextSelectedMarkers,
    contextObservedMarkers: observedMarkers, contextMissingMarkers: markers.missing, contextUnexpectedMarkers: markers.unexpected, contextDuplicateMarkers: markers.duplicate });
}
