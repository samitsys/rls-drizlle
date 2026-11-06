/** Explicit installed entry. Importing this file never starts a lane or acquires PG. */
import { createHash } from 'node:crypto';
import { constants, closeSync, fstatSync, lstatSync, openSync, readSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, join, normalize, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { decodeLaunchProof, decodePackAuthority, runInstalledCandidate, validateLaneRequest } from './support/installed-consumer.js';
import type { CaseId, CaseResult, CompilerCheck, HttpFacts, InstalledEmissionProof, LaneReport, LaunchAuthority, LaunchProof, Observation, PackAuthority, ProcessObservation, RuntimeReport } from './support/installed-consumer.js';

// Schema checks are independent output validators, not an implementation of the runner.
// All rejection messages are fixed: no assertion diff can disclose private input.
type Check = (value: unknown) => void;
function requireFact(condition: boolean): asserts condition {
  if (!condition) throw new Error('R014_REPORT_REJECTED');
}
function record(value: unknown): asserts value is Record<string, unknown> {
  requireFact(typeof value === 'object' && value !== null && !Array.isArray(value));
  requireFact(Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
  requireFact(Reflect.ownKeys(value).every(key => typeof key === 'string'));
  for (const key of Object.getOwnPropertyNames(value)) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    requireFact(descriptor !== undefined && 'value' in descriptor && descriptor.enumerable === true);
  }
}
function field(value: unknown, key: string): unknown {
  record(value);
  const descriptor = Object.getOwnPropertyDescriptor(value, key);
  requireFact(descriptor !== undefined && 'value' in descriptor);
  const result: unknown = descriptor.value;
  return result;
}
function shape(fields: Readonly<Record<string, Check>>): Check {
  return value => {
    record(value);
    const keys = Object.keys(value);
    requireFact(keys.length === Object.keys(fields).length && keys.every(key => Object.hasOwn(fields, key)));
    for (const [key, check] of Object.entries(fields)) check(field(value, key));
  };
}
function literal(...values: readonly unknown[]): Check {
  return value => requireFact(values.some(expected => Object.is(expected, value)));
}
const bool: Check = value => requireFact(typeof value === 'boolean');
const text: Check = value => {
  requireFact(typeof value === 'string' && Buffer.byteLength(value) <= 8192);
  for (let index = 0; index < value.length; index += 1) requireFact(value.charCodeAt(index) > 0x1f);
};
const count: Check = value => requireFact(typeof value === 'number' && Number.isSafeInteger(value) && value >= 0);
const positive: Check = value => { count(value); requireFact(typeof value === 'number' && value > 0); };
const httpStatus: Check = value => { count(value); requireFact(typeof value === 'number' && value >= 100 && value <= 599); };
const hex256: Check = value => requireFact(typeof value === 'string' && /^[a-f0-9]{64}$/u.test(value));
const hex512: Check = value => requireFact(typeof value === 'string' && /^[a-f0-9]{128}$/u.test(value));
const runId: Check = value => requireFact(typeof value === 'string' && /^[a-f0-9]{32}$/u.test(value));
const sri: Check = value => requireFact(typeof value === 'string' && /^sha512-[A-Za-z0-9+/]{86}==$/u.test(value));
const timestamp: Check = value => requireFact(typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/u.test(value) && Number.isFinite(Date.parse(value)));
function list(check: Check, maximum = 10000): Check {
  return value => {
    requireFact(Array.isArray(value) && value.length <= maximum);
    requireFact(Object.getPrototypeOf(value) === Array.prototype);
    requireFact(Reflect.ownKeys(value).length === value.length + 1);
    for (let index = 0; index < value.length; index += 1) {
      const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
      requireFact(descriptor !== undefined && 'value' in descriptor);
      const item: unknown = descriptor.value;
      check(item);
    }
  };
}
const reason = literal('NOT_STARTED', 'G5_BLOCKED', 'UPSTREAM_BLOCKED', 'CANCELLED', 'DEADLINE', 'SPAWN_FAILED', 'PROCESS_FAILED', 'OUTPUT_LIMIT', 'PARSE_FAILED', 'NOT_APPLICABLE', 'OUTER_RUNTIME_ACTIVE', 'ORACLE_REJECTED', 'NO_RESPONSE', 'NATIVE_PID_UNEXPOSED');
function observation(check: Check): Check {
  return value => {
    if (field(value, 'kind') === 'observed') shape({ kind: literal('observed'), value: check })(value);
    else shape({ kind: literal('not-observed'), reason })(value);
  };
}
function nullable(check: Check): Check { return value => { if (value !== null) check(value); }; }
const signal = literal('SIGINT', 'SIGTERM', 'SIGKILL', 'SIGHUP', 'SIGABRT', 'SIGBUS', 'SIGFPE', 'SIGILL', 'SIGPIPE', 'SIGSEGV', 'OTHER');
const laneId = literal('core-only', 'nest-esm', 'example', 'cli');
const scopeId = literal('core-only', 'nest-esm', 'example');
const outcome = literal('PASS', 'FAIL', 'BLOCKED', 'INCONCLUSIVE', 'NOT_RUN', 'NOT_APPLICABLE');
const processShape: Check = value => {
  if (field(value, 'kind') === 'not-run') shape({ kind: literal('not-run'), reason })(value);
  else shape({ kind: literal('started'), pid: observation(positive), nativeExit: nullable(count), signal: nullable(signal), closed: bool, spawnFailed: bool, deadlineHit: bool, outputLimitHit: bool })(value);
};
const locationShape: Check = value => {
  if (field(value, 'kind') === 'global') shape({ kind: literal('global') })(value);
  else shape({ kind: literal('file'), fileLabel: value => {
    text(value); requireFact(typeof value === 'string' && /^(?:consumer|package|dependency)\//u.test(value) && !value.split('/').includes('..') && !value.includes('\\'));
  }, line: positive, column: positive })(value);
};
const diagnostic = shape({ code: value => requireFact(typeof value === 'string' && /^TS\d+$/u.test(value)), location: locationShape, messageSha256: hex256 });
const options = shape({ strict: bool, skipLibCheck: bool, exactOptionalPropertyTypes: bool, noUncheckedIndexedAccess: bool, noEmitOnError: bool, module: literal('NodeNext', 'OTHER'), moduleResolution: literal('NodeNext', 'OTHER') });
const compiler: Check = value => {
  if (field(value, 'kind') === 'not-run') shape({ kind: literal('not-run'), reason })(value);
  else shape({ kind: literal('checked'), source: value => {
    if (field(value, 'kind') === 'command') shape({ kind: literal('command'), ordinal: positive })(value);
    else shape({ kind: literal('verified-receipt'), sha256: hex256 })(value);
  }, process: processShape, diagnostics: list(diagnostic), diagnosticsComplete: bool, options, inputGraphSha256: hex256 })(value);
};
const negativeIds = ['column', 'relation', 'value', 'selected-result', 'readonly-metadata', 'pg-owned-no-native-query-alias', 'pg-owned-query-view-no-transaction', 'pg-owned-query-view-no-client', 'pg-owned-no-setTransaction', 'pg-owned-readonly-db', 'pg-owned-nested-options', 'pg-owned-no-savepoint-alias', 'missing-access', 'access-shape', 'result', 'pool', 'bypass', 'snapshot', 'required-setting-key', 'async-inject-arity', 'async-tuple-types', 'unsupported-useClass', 'unsupported-useExisting-even-undefined'] as const;
const tupleIds = ['singlestore-driver-8', 'singlestore-driver-9', 'singlestore-session-9', 'cockroach-policy-14', 'cockroach-role-7', 'pg-policy-14', 'pg-role-8'] as const;
// F014-T2-01/02: immutable expected DATA, not a compiler parser/classifier.
// Source: original009 allowedDiagnostics (74a312cc...), ADR0005/0007. Paths use
// the closed relative dependency/drizzle-orm projection of the verified ORM root;
// no basename/suffix matching, arbitrary root normalization or consumer waiver.
const authorizedG3Projection = [
  { id: 'singlestore-driver-8', diagnostic: { code: 'TS2307', location: { kind: 'file', fileLabel: 'dependency/drizzle-orm/singlestore/driver.d.ts', line: 8, column: 47 }, messageSha256: '8084da837236ecc3bd0b31c6b59151302effe5969aa9332f5230a613aee24dea' } },
  { id: 'singlestore-driver-9', diagnostic: { code: 'TS2307', location: { kind: 'file', fileLabel: 'dependency/drizzle-orm/singlestore/driver.d.ts', line: 9, column: 60 }, messageSha256: '4b3fff2cd9ad85cfffc6745049379db17e46fa09b7128df8a031dc11c3355e89' } },
  { id: 'singlestore-session-9', diagnostic: { code: 'TS2307', location: { kind: 'file', fileLabel: 'dependency/drizzle-orm/singlestore/session.d.ts', line: 9, column: 79 }, messageSha256: '4b3fff2cd9ad85cfffc6745049379db17e46fa09b7128df8a031dc11c3355e89' } },
  { id: 'cockroach-policy-14', diagnostic: { code: 'TS2420', location: { kind: 'file', fileLabel: 'dependency/drizzle-orm/cockroach-core/policies.d.ts', line: 14, column: 15 }, messageSha256: 'a100a6179873cec789e196a6f15372e431937d8ea695df9504f41195b0553a95' } },
  { id: 'cockroach-role-7', diagnostic: { code: 'TS2420', location: { kind: 'file', fileLabel: 'dependency/drizzle-orm/cockroach-core/roles.d.ts', line: 7, column: 15 }, messageSha256: 'd2c0f107b4a98b77826dc333ad6e81f8ae29cf44caed382ed76daef702793fd6' } },
  { id: 'pg-policy-14', diagnostic: { code: 'TS2420', location: { kind: 'file', fileLabel: 'dependency/drizzle-orm/pg-core/policies.d.ts', line: 14, column: 15 }, messageSha256: '70cf65fc3f3f463b6aa8d7168e782d2ff1f9507fb605e42e6410a3d83ba0eae0' } },
  { id: 'pg-role-8', diagnostic: { code: 'TS2420', location: { kind: 'file', fileLabel: 'dependency/drizzle-orm/pg-core/roles.d.ts', line: 8, column: 15 }, messageSha256: 'ddf89967e7c21098e8ed19b7cf09b7f253840ba0fd8ef06df15aa89732ac3631' } },
] as const;
const contractsTypesFinalSha256 = '6a0ab652da5c1ea5b2cd7aef1b93b733bc0b9d30945aaaa83c090809efbb2cef';
// End immutable Test2 oracle data.
const activeUndefinedProjection = authorizedG3Projection.filter(tuple => tuple.diagnostic.code === 'TS2420');
const contextNegativeIds = ['identity-no-organization', 'readonly-subject', 'readonly-profile', 'no-native-client', 'nested-no-access', 'readonly-accounts', 'unknown-profile', 'no-legacy-top-level-options', 'context-async-arity', 'context-no-useClass', 'context-no-useExisting'] as const;
const contextNegatives: Check = value => {
  if (field(value, 'kind') === 'not-run') shape({ kind: literal('not-run'), reason })(value);
  else shape({ kind: literal('checked'), caseIds: list(literal(...contextNegativeIds), 11), baseline: compiler, removed: compiler, repaired: compiler, expectedSourceSha256: hex256, restoredSourceSha256: hex256 })(value);
};
const negatives: Check = value => {
  if (field(value, 'kind') === 'not-run') shape({ kind: literal('not-run'), reason })(value);
  else shape({ kind: literal('checked'), caseIds: list(literal(...negativeIds), 23), baseline: compiler, removed: compiler, repaired: compiler, expectedSourceSha256: hex256, restoredSourceSha256: hex256, contextual: contextNegatives })(value);
};
const programIds = ['I-AUTH/CANON', 'I-SQL', 'I-TX', 'I-REUSE', 'I-CONCURRENT', 'I-TIMEOUT/LIMIT', 'I-CONTEXT'] as const;
const contextScenarios = ['subject-only', 'organization-A', 'organization-B', 'organization-text', 'accounts-subject', 'raw', 'prepared', 'crud', 'spoof', 'cross-organization', 'optional-empty', 'optional-omitted', 'residual-all-keys', 'nested-snapshot', 'di-sync', 'di-mixed-denied', 'concurrent'] as const;
const contextHttp = ['identity-A', 'identity-B', 'accounts-A', 'accounts-B', 'spoof', 'downgrade', 'empty-dependent', 'empty-independent', 'unauthenticated'] as const;
const coreIds = ['C-ROOT-IMPORT', 'C-OPTIONAL-CLOSURE'] as const;
const httpIds = ['H-GET-A', 'H-GET-B', 'H-NO-BEARER', 'H-FAKE-BEARER', 'H-NO-CLAIM', 'H-BAD-CLAIM', 'H-SPOOF-A-B', 'H-DUPLICATE-HEADER', 'H-BODY-TENANT', 'H-BODY-EXTRA', 'H-BODY-TYPE', 'H-BODY-ID', 'H-BODY-LARGE', 'H-POST-A101', 'H-POST-B102', 'H-DUPLICATE-PK', 'H-DUPLICATE-VALUE', 'H-AFTER-ERROR', 'H-PARALLEL', 'H-ABORT'] as const;
const oracleIds = ['O-BASELINE18', 'O-AFTER-PROBES18', 'O-FINAL20', 'O-COUNTERPROOFS'] as const;
const cliIds = ['K-BIN', 'K-HELP', 'K-INVENTORY', 'K-BASELINE', 'K-DRIFT', 'K-USAGE', 'K-WRONG-PASSWORD', 'K-UNSUPPORTED', 'K-CANCEL', 'K-INVENTORY-V2', 'K-CONTEXT-V2', 'K-CONTEXT-V2-UNKNOWN'] as const;
const allIds = [...coreIds, ...programIds, ...httpIds, ...oracleIds, ...cliIds] as const;
const optionalCategories = ['NEST_COMMON', 'NEST_CORE', 'NEST_PLATFORM_EXPRESS', 'REFLECT_METADATA', 'RXJS', 'OTEL', 'CACHE', 'BROKER', 'EXTRA_DRIVER'] as const;
const sqlScenarios = ['SELECT_A', 'SELECT_B', 'RELATION_A', 'RELATION_B', 'RAW_A', 'RAW_B', 'MISSING_SETTING'] as const;
const parallelIds = ['p-a1', 'p-b1', 'p-a2', 'p-b2', 'p-a3', 'p-b3', 'p-a4', 'p-b4'] as const;
const sqlState = observation(literal('22012', '23505', '42501', '57014', '25P02', 'OTHER'));
const redaction = shape({ checked: bool, leakDetected: bool });
const dataset = shape({ parentCount: count, relatedParentCount: count, childCount: count, matched: bool });
const http = shape({ method: literal('GET', 'POST'), route: literal('/parents'), status: observation(httpStatus), responseCompleted: bool, bodyShapeMatched: observation(bool), dataset: observation(dataset), redaction });
const cliStatus = literal('conformant', 'findings', 'usage-error', 'execution-error', 'inconclusive', 'unsupported', 'cancelled');
const cliFinding = literal('ARGV_INVALID', 'INVENTORY_INVALID', 'CATALOG_DRIFT', 'EXECUTION_FAILED', 'EVIDENCE_INSUFFICIENT', 'SURFACE_UNSUPPORTED', 'CANCELLED');
const cliCheck = literal('inventory-v1', 'inventory-v2', 'catalog-roles', 'catalog-tables', 'catalog-policies', 'catalog-grants');
const cli = shape({ command: literal('help', 'inventory', 'doctor'), process: processShape, jsonParsed: bool, jsonSchemaVersion: observation(count), reportCommand: observation(literal('inventory', 'doctor', null)), reportStatus: observation(cliStatus), findings: list(cliFinding), findingCount: observation(count), checksExecuted: list(cliCheck), scope: observation(shape({ schemas: count, tables: count })), helpTextMatched: observation(bool), redaction });
const facts: Readonly<Record<CaseId, Check>> = {
  'C-ROOT-IMPORT': shape({ exports: list(text), errorCode: text, process: processShape }),
  'C-OPTIONAL-CLOSURE': shape({ physicalInventorySha256: hex256, categories: list(shape({ category: literal(...optionalCategories), packageNames: list(text), installedCount: count, resolvable: bool }), 9) }),
  'I-AUTH/CANON': shape({ missingWorkCalls: count, deniedWorkCalls: count, canonicalWorkCalls: count, canonicalIdentityMatched: bool, canonicalSettingMatched: bool, canonicalDatasetMatched: bool }),
  'I-SQL': shape({ scenarios: list(shape({ id: literal(...sqlScenarios), rowCount: count, childCount: nullable(count), datasetMatched: bool, settingMatched: nullable(bool) }), 7), role: shape({ sessionEqualsCurrent: bool, appRoleMatched: bool, superuser: bool, bypassRls: bool, memberships: count, ownsObjects: bool }) }),
  'I-TX': shape({ rootThrowRejected: bool, rootRollbackRejected: bool, primaryIdentityMatched: bool, childRollbackRejected: bool, parentContinued: bool, parentIdentityMatched: bool, sqlFailureRejected: bool, sqlState }),
  'I-REUSE': shape({ trace: list(shape({ frameId: literal('reuse-1-A', 'reuse-2-B', 'reuse-3-A'), ordinal: positive, pid: positive, rowCount: count, settingMatched: bool, datasetMatched: bool }), 3), outsideTransactionRows: count }),
  'I-CONCURRENT': shape({ events: list(value => {
    const kind = field(value, 'kind');
    if (kind === 'barrier-released') shape({ kind: literal(kind), ordinal: positive })(value);
    else if (kind === 'entered') shape({ kind: literal(kind), frameId: literal('concurrent-A', 'concurrent-B'), ordinal: positive })(value);
    else shape({ kind: literal('pid-observed', 'settled'), frameId: literal('concurrent-A', 'concurrent-B'), ordinal: positive, pid: positive })(value);
  }, 7), results: list(shape({ frameId: literal('concurrent-A', 'concurrent-B'), pid: positive, rowCount: count, settingMatched: bool, datasetMatched: bool }), 2) }),
  'I-TIMEOUT/LIMIT': shape({ timeoutRejected: bool, timeoutSqlState: sqlState, closedGetterRejected: bool, suspendedParentRejected: bool, nestingSerialMatched: bool, sqlCancellationPromised: literal(false) }),
  'I-CONTEXT': shape({ scenarios: list(shape({ id: literal(...contextScenarios), matched: bool }), 17),
    reusePids: list(positive, 6), localRollbackPids: list(positive, 3), discardPids: list(positive, 2),
    empty: shape({ acquireBefore: count, acquireAfter: count, workCalls: count, code: literal('CONTEXT_EMPTY_DENIED') }),
    http: list(shape({ id: literal(...contextHttp), status: httpStatus, matched: bool }), 9), oracleBefore: bool, oracleAfter: bool }),
  'H-GET-A': http, 'H-GET-B': http, 'H-NO-BEARER': http, 'H-FAKE-BEARER': http, 'H-NO-CLAIM': http, 'H-BAD-CLAIM': http, 'H-SPOOF-A-B': http, 'H-DUPLICATE-HEADER': http,
  'H-BODY-TENANT': http, 'H-BODY-EXTRA': http, 'H-BODY-TYPE': http, 'H-BODY-ID': http, 'H-BODY-LARGE': http, 'H-POST-A101': http, 'H-POST-B102': http, 'H-DUPLICATE-PK': http, 'H-DUPLICATE-VALUE': http, 'H-AFTER-ERROR': http,
  'H-PARALLEL': shape({ requests: list(shape({ requestId: literal(...parallelIds), response: http }), 8) }),
  'H-ABORT': shape({ method: literal('GET'), route: literal('/parents'), socketOpened: bool, abortObserved: bool, requestClosed: bool, socketClosed: bool, responseStatus: observation(httpStatus), followup: http, sqlCancellationPromised: literal(false) }),
  'O-BASELINE18': shape({ stage: literal('baseline', 'after-probes', 'final'), expectedRowCount: literal(18, 20), validatedRowCount: observation(count), matched: bool, order: literal('PROFILE_THEN_IDENTITY_LEXICAL') }),
  'O-AFTER-PROBES18': shape({ stage: literal('baseline', 'after-probes', 'final'), expectedRowCount: literal(18, 20), validatedRowCount: observation(count), matched: bool, order: literal('PROFILE_THEN_IDENTITY_LEXICAL') }),
  'O-FINAL20': shape({ stage: literal('baseline', 'after-probes', 'final'), expectedRowCount: literal(18, 20), validatedRowCount: observation(count), matched: bool, order: literal('PROFILE_THEN_IDENTITY_LEXICAL') }),
  'O-COUNTERPROOFS': shape({ cases: list(shape({ kind: literal('dataset', 'missing-row', 'policy'), detected: bool, restored: bool, validatedRowCount: observation(count) }), 3) }),
  'K-BIN': shape({ process: processShape, target: observation(literal('dist/cli/main.js', 'OTHER')), containedLink: bool, shebangMatched: bool, executable: bool, packageName: text, packageVersion: text, redaction }),
  'K-HELP': cli, 'K-INVENTORY': cli, 'K-BASELINE': cli, 'K-DRIFT': cli, 'K-USAGE': cli, 'K-WRONG-PASSWORD': cli, 'K-UNSUPPORTED': cli, 'K-CANCEL': cli,
  'K-INVENTORY-V2': cli, 'K-CONTEXT-V2': cli, 'K-CONTEXT-V2-UNKNOWN': cli,
};
function caseShape(value: unknown): void {
  const id = field(value, 'caseId');
  literal(...allIds)(id);
  // Look up only a verified literal; no cast from unknown to the report types.
  const entry = Object.entries(facts).find(([key]) => key === id);
  requireFact(entry !== undefined);
  shape({ caseId: literal(id), outcome, observations: observation(entry[1]) })(value);
  if (field(value, 'outcome') === 'NOT_RUN') requireFact(field(field(value, 'observations'), 'kind') === 'not-observed');
}
const command = shape({ ordinal: positive, id: literal('PACK', 'LIBRARY_TYPES', 'LIBRARY_BUILD', 'INSTALL', 'CI', 'CONFIG', 'TYPES', 'BUILD', 'NEGATIVE_REMOVED', 'NEGATIVE_REPAIRED', 'CONTEXT_NEGATIVE_REMOVED', 'CONTEXT_NEGATIVE_REPAIRED', 'ROOT_SMOKE', 'WORKER', 'CLI', 'AUDIT'), laneId: literal('core-only', 'nest-esm', 'example', 'cli', 'library'), caseId: nullable(literal(...allIds)), sanitizedArgv: list(text, 64), cwdLabel: literal('core-only', 'nest-esm', 'example', 'cli', 'root'), startedAt: observation(timestamp), endedAt: observation(timestamp), process: processShape, signalDelivery: observation(shape({ signal: literal('SIGINT', 'SIGTERM'), delivered: bool, targetPid: positive, afterSpawn: bool, afterReadiness: bool, readinessKind: literal('postgres-startup') })), sanitizedOutputSha256: observation(hex256) });
const identity = shape({ schemaVersion: literal(1), package: shape({ name: text, version: text, private: literal(true), license: literal('UNLICENSED') }), artifact: shape({ basename: value => { text(value); requireFact(typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]*\.tgz$/u.test(value)); }, sha256: hex256, sha512: hex512, sri, bytes: positive }), inputsSha256: hex256, buildReceiptSha256: hex256, contentManifestSha256: hex256, files: list(shape({ path: text, bytes: count, sha256: hex256, mode: count })), packAuthoritySha256: hex256 });
const failureCode = literal('INPUT_INVALID', 'IDENTITY_MISMATCH', 'COMPILER_FAILED', 'WORK_FAILED', 'PROTOCOL_FAILED', 'ORACLE_FAILED', 'PROCESS_FAILED', 'DRAIN_FAILED', 'OWNERSHIP_FAILED', 'CLEANUP_FAILED', 'LEASE_FAILED', 'CANCELLED', 'DEADLINE');
const fixtureResource = shape({ slot: literal('legacy', 'context', 'cli-drift', 'cli-unsupported', 'cli-context-unknown'), runId,
  invocationBindingSha256: hex256, containerId: observation(hex256), networkId: observation(hex256), oracleVerified: bool, ownershipChecked: bool,
  containerAbsent: observation(bool), networkAbsent: observation(bool), cleanupAuthority: literal('closed-fixture-helper') });
const emissionProofShape = shape({ scope: scopeId, admission: literal('CLEAN', 'EXACT_FOUR_WAIVER'), checkerOrdinal: positive, emitterOrdinal: positive,
  inputsBeforeSha256: hex256, inputsAfterSha256: hex256, graphSha256: hex256, configSha256: hex256,
  versions: shape({ typescript: text, drizzle: text, mysql2: text }), emitted: list(text), files: list(shape({ path: text, sha256: hex256, bytes: count })),
  retained: shape({ pathLabel: text, sha256: hex256, bytes: count }) });
const installedGateShape: Check = value => {
  record(value);
  shape({ laneId, installationScope: scopeId, installCommandOrdinals: list(positive), typecheck: compiler, build: compiler, negatives,
    status: literal('PASS', 'EXACT_FOUR_WAIVER', 'FAIL', 'BLOCKED', 'NOT_RUN'), ...(Object.hasOwn(value, 'emission') ? { emission: emissionProofShape } : {}) })(value);
};
const runtimeShape = shape({
  schemaVersion: literal(1), phase: literal('entry-return', 'wrapper-final'), runId, mode: literal('consumer', 'example'), artifactIdentity: observation(identity),
  inputFreezeSha256: hex256, invocationBindingSha256: hex256, packAuthoritySha256: hex256, commands: list(command),
  lanes: list(shape({ id: laneId, installationScope: scopeId, artifactSha256: observation(hex256), artifactSha512: observation(hex512), sri: observation(sri),
    installedContentManifestSha256: observation(hex256), packageName: observation(text), packageVersion: observation(text), lockSha256: observation(hex256),
    graphSha256: observation(hex256), compilerExit: observation(count), diagnostics: list(diagnostic), caseIds: list(literal(...allIds), 45), caseResults: list(caseShape, 45),
    children: shape({ spawned: count, closed: count, activeAtEnd: count, streamsOpenAtEnd: count, forcedTermination: bool }), status: outcome }), 3),
  gates: shape({ libraryG3: shape({ check: compiler, admission: literal('CLEAN', 'EXACT_FOUR_WAIVER', 'BLOCKED', 'NOT_RUN'), matchedTupleIds: list(literal(...tupleIds), 4) }),
    installedG5: list(installedGateShape, 3) }),
  cleanup: shape({ primaryPresent: bool, primaryCode: nullable(failureCode), cleanupCodes: list(failureCode), cancelledSignal: nullable(signal), deadlineHit: bool,
    processGroupEmpty: observation(bool), closeAcknowledged: observation(bool), fixtureContainerId: observation(text), fixtureNetworkId: observation(text),
    fixtureRemoved: observation(bool), fixtureResources: list(fixtureResource, 5), transientRemoved: observation(bool), uncertain: bool }),
  supervisor: observation(shape({ pid: observation(positive), pgid: observation(positive), childExit: nullable(count), childSignal: nullable(signal), groupEmpty: bool, escalated: bool, deadlineHit: bool, spawnFailed: bool })),
  retainedArtifacts: list(shape({ kind: literal('tgz', 'candidate-identity', 'candidate-authority', 'lane-result', 'uncertain-control'), pathLabel: text, sha256: observation(hex256), bytes: observation(count) })),
  outcome: literal('LOCAL_CANDIDATE_READY_FOR_QA', 'EXPERIMENTAL_READY_FOR_QA', 'BLOCKED_EXPERIMENTAL', 'FAILED', 'CANCELLED', 'UNCERTAIN'),
});

function observed<T>(value: Observation<T>): T {
  requireFact(value.kind === 'observed');
  return value.value;
}
function absent(value: Observation<unknown>, expected: string): void {
  requireFact(value.kind === 'not-observed' && value.reason === expected);
}
function sameSet(actual: readonly string[], expected: readonly string[]): void {
  requireFact(actual.length === expected.length && new Set(actual).size === actual.length && expected.every(item => actual.includes(item)));
}
function equalData(left: unknown, right: unknown): boolean { return canonical(left) === canonical(right); }
function canonical(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    const encoded = JSON.stringify(value);
    requireFact(encoded !== undefined);
    return encoded;
  }
  if (Array.isArray(value)) return `[${value.map((item: unknown) => canonical(item)).join(',')}]`;
  record(value);
  return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonical(field(value, key))}`).join(',')}}`;
}
function successfulProcess(value: ProcessObservation, exit = 0, allowHiddenPid = false): void {
  requireFact(value.kind === 'started');
  requireFact(value.nativeExit === exit && value.signal === null && value.closed && !value.spawnFailed && !value.deadlineHit && !value.outputLimitHit);
  if (allowHiddenPid && value.pid.kind === 'not-observed') absent(value.pid, 'NATIVE_PID_UNEXPOSED');
  else positive(observed(value.pid));
}
function cleanCompiler(value: CompilerCheck, exit = 0, allowHiddenPid = false, emitterWaived = false): void {
  requireFact(value.kind === 'checked');
  successfulProcess(value.process, exit, allowHiddenPid);
  requireFact(value.diagnosticsComplete);
  const flags = value.options;
  requireFact(flags.strict && !flags.skipLibCheck && flags.exactOptionalPropertyTypes && flags.noUncheckedIndexedAccess && flags.noEmitOnError === !emitterWaived && flags.module === 'NodeNext' && flags.moduleResolution === 'NodeNext');
  if (exit === 0) requireFact(value.diagnostics.length === 0);
}
function httpFacts(value: HttpFacts, method: 'GET' | 'POST', statuses: readonly number[], counts?: readonly [number, number, number]): void {
  requireFact(value.method === method && value.route === '/parents' && statuses.includes(observed(value.status)) && value.responseCompleted && observed(value.bodyShapeMatched));
  requireFact(value.redaction.checked && !value.redaction.leakDetected);
  if (counts === undefined) absent(value.dataset, 'NOT_APPLICABLE');
  else {
    const data = observed(value.dataset);
    requireFact(data.matched && data.parentCount === counts[0] && data.relatedParentCount === counts[1] && data.childCount === counts[2]);
  }
}

/** Private Test2 seam: exact validation plus factual oracle, no runner implementation. */
export function assertInstalledCase(value: unknown): asserts value is CaseResult {
  assertCaseShape(value);
  checkPassedCase(value);
}
function assertCaseShape(value: unknown): asserts value is CaseResult {
  caseShape(value);
}
function checkPassedCase(result: CaseResult): void {
  if (result.caseId === 'K-CONTEXT-V2' && result.outcome === 'INCONCLUSIVE') {
    const f = observed(result.observations);
    successfulProcess(f.process, 4);
    requireFact(f.jsonParsed && observed(f.jsonSchemaVersion) === 2 && f.command === 'doctor' && observed(f.reportCommand) === 'doctor');
    requireFact(['unsupported', 'inconclusive'].includes(observed(f.reportStatus)) && observed(f.findingCount) === f.findings.length);
    requireFact(f.findings.some(code => code === 'SURFACE_UNSUPPORTED' || code === 'EVIDENCE_INSUFFICIENT') && !f.findings.includes('CATALOG_DRIFT'));
    requireFact(f.redaction.checked && !f.redaction.leakDetected);
    const scope = observed(f.scope); requireFact(scope.schemas === 1 && scope.tables === 5);
    return;
  }
  if (result.outcome !== 'PASS') return;
  requireFact(result.observations.kind === 'observed');
  switch (result.caseId) {
    case 'I-CONTEXT': {
      const f = observed(result.observations);
      sameSet(f.scenarios.map(s => s.id), contextScenarios); requireFact(f.scenarios.every(s => s.matched));
      requireFact(f.reusePids.length === 6 && new Set(f.reusePids).size === 1);
      requireFact(f.localRollbackPids.length === 3 && new Set(f.localRollbackPids).size === 1);
      requireFact(f.discardPids.length === 2 && f.discardPids[0] !== f.discardPids[1]);
      requireFact(f.empty.acquireBefore === f.empty.acquireAfter && f.empty.workCalls === 0 && f.empty.code === 'CONTEXT_EMPTY_DENIED');
      sameSet(f.http.map(h => h.id), contextHttp);
      for (const h of f.http) requireFact(h.matched && h.status === (h.id === 'spoof' || h.id === 'empty-dependent' ? 403 : h.id === 'downgrade' ? 400 : h.id === 'unauthenticated' ? 401 : 200));
      requireFact(f.oracleBefore && f.oracleAfter); break;
    }
    case 'I-AUTH/CANON': {
      const f = observed(result.observations);
      requireFact(f.missingWorkCalls === 0 && f.deniedWorkCalls === 0 && f.canonicalWorkCalls === 1 && f.canonicalIdentityMatched && f.canonicalSettingMatched && f.canonicalDatasetMatched); break;
    }
    case 'I-SQL': {
      const f = observed(result.observations);
      sameSet(f.scenarios.map(item => item.id), sqlScenarios);
      for (const item of f.scenarios) {
        requireFact(item.rowCount === (item.id === 'MISSING_SETTING' ? 0 : 1) && item.datasetMatched);
        requireFact(item.childCount === (item.id.startsWith('RELATION_') ? 1 : null));
        requireFact(item.settingMatched === (item.id === 'MISSING_SETTING' ? null : true));
      }
      requireFact(f.role.sessionEqualsCurrent && f.role.appRoleMatched && !f.role.superuser && !f.role.bypassRls && !f.role.ownsObjects && f.role.memberships === 0); break;
    }
    case 'I-TX': {
      const f = observed(result.observations);
      requireFact(f.rootThrowRejected && f.rootRollbackRejected && f.primaryIdentityMatched && f.childRollbackRejected && f.parentContinued && f.parentIdentityMatched && f.sqlFailureRejected && observed(f.sqlState) === '22012'); break;
    }
    case 'I-TIMEOUT/LIMIT': {
      const f = observed(result.observations);
      requireFact(f.timeoutRejected && observed(f.timeoutSqlState) === '57014' && f.closedGetterRejected && f.suspendedParentRejected && f.nestingSerialMatched && !f.sqlCancellationPromised); break;
    }
    case 'I-REUSE': {
      const f = observed(result.observations);
      requireFact(f.trace.length === 3 && f.outsideTransactionRows === 0);
      const expected = ['reuse-1-A', 'reuse-2-B', 'reuse-3-A'];
      let ordinal = 0;
      const pids = new Set<number>();
      f.trace.forEach((frame, index) => {
        requireFact(frame.frameId === expected[index] && frame.ordinal > ordinal && frame.rowCount === 1 && frame.settingMatched && frame.datasetMatched);
        positive(frame.pid); ordinal = frame.ordinal; pids.add(frame.pid);
      });
      requireFact(pids.size === 1); break;
    }
    case 'I-CONCURRENT': {
      const f = observed(result.observations);
      requireFact(f.events.length === 7 && f.results.length === 2);
      let ordinal = 0;
      for (const event of f.events) { requireFact(event.ordinal > ordinal); ordinal = event.ordinal; }
      const releases = f.events.filter(event => event.kind === 'barrier-released');
      requireFact(releases.length === 1 && releases[0] !== undefined);
      const release = releases[0].ordinal;
      sameSet(f.results.map(item => item.frameId), ['concurrent-A', 'concurrent-B']);
      const pids = new Set<number>();
      for (const row of f.results) {
        positive(row.pid); pids.add(row.pid);
        requireFact(row.rowCount === 1 && row.settingMatched && row.datasetMatched);
        const events = f.events.filter(event => event.kind !== 'barrier-released' && event.frameId === row.frameId);
        requireFact(events.length === 3);
        const entered = events.find(event => event.kind === 'entered');
        const pid = events.find(event => event.kind === 'pid-observed');
        const settled = events.find(event => event.kind === 'settled');
        requireFact(entered !== undefined && pid !== undefined && settled !== undefined && pid.kind === 'pid-observed' && settled.kind === 'settled');
        requireFact(entered.ordinal < pid.ordinal && pid.ordinal < release && release < settled.ordinal && pid.pid === row.pid && settled.pid === row.pid);
      }
      requireFact(pids.size === 2); break;
    }
    case 'C-ROOT-IMPORT': {
      const f = observed(result.observations);
      sameSet(f.exports, ['TenancyError', 'defineRlsContext']); requireFact(f.errorCode === 'TENANT_ACCESS_REQUIRED'); successfulProcess(f.process); break;
    }
    case 'C-OPTIONAL-CLOSURE': {
      const f = observed(result.observations);
      sameSet(f.categories.map(item => item.category), optionalCategories);
      requireFact(f.categories.every(item => item.installedCount === 0 && item.packageNames.length === 0 && !item.resolvable)); break;
    }
    case 'H-PARALLEL': {
      const f = observed(result.observations);
      sameSet(f.requests.map(item => item.requestId), parallelIds);
      for (const item of f.requests) httpFacts(item.response, 'GET', [200], [1, 1, 1]); break;
    }
    case 'H-ABORT': {
      const f = observed(result.observations);
      requireFact(f.socketOpened && f.abortObserved && f.requestClosed && f.socketClosed && !f.sqlCancellationPromised);
      if (f.responseStatus.kind === 'not-observed') absent(f.responseStatus, 'NO_RESPONSE');
      httpFacts(f.followup, 'GET', [200], [2, 2, 1]); break;
    }
    case 'O-COUNTERPROOFS': {
      const f = observed(result.observations);
      sameSet(f.cases.map(item => item.kind), ['dataset', 'missing-row', 'policy']);
      requireFact(f.cases.every(item => item.detected && item.restored && observed(item.validatedRowCount) === 18)); break;
    }
    case 'O-BASELINE18': case 'O-AFTER-PROBES18': case 'O-FINAL20': {
      const f = observed(result.observations);
      const expected = result.caseId === 'O-FINAL20' ? 20 : 18;
      const stage = result.caseId === 'O-FINAL20' ? 'final' : result.caseId === 'O-BASELINE18' ? 'baseline' : 'after-probes';
      requireFact(f.stage === stage && f.expectedRowCount === expected && observed(f.validatedRowCount) === expected && f.matched && f.order === 'PROFILE_THEN_IDENTITY_LEXICAL'); break;
    }
    case 'K-BIN': {
      const f = observed(result.observations);
      successfulProcess(f.process); requireFact(observed(f.target) === 'dist/cli/main.js' && f.containedLink && f.shebangMatched && f.executable && f.redaction.checked && !f.redaction.leakDetected); break;
    }
    case 'K-INVENTORY-V2': case 'K-CONTEXT-V2': case 'K-CONTEXT-V2-UNKNOWN': {
      const f = observed(result.observations), inventory = result.caseId === 'K-INVENTORY-V2', unknown = result.caseId === 'K-CONTEXT-V2-UNKNOWN';
      successfulProcess(f.process, unknown ? 4 : 0);
      requireFact(f.jsonParsed && observed(f.jsonSchemaVersion) === 2 && f.command === (inventory ? 'inventory' : 'doctor') && observed(f.reportCommand) === f.command);
      requireFact(f.redaction.checked && !f.redaction.leakDetected && observed(f.findingCount) === f.findings.length);
      const scope = observed(f.scope); requireFact(scope.schemas === 1 && scope.tables === 5);
      if (unknown) requireFact(['unsupported', 'inconclusive'].includes(observed(f.reportStatus))
        && f.findings.some(code => code === 'SURFACE_UNSUPPORTED' || code === 'EVIDENCE_INSUFFICIENT') && !f.findings.includes('CATALOG_DRIFT'));
      else { requireFact(observed(f.reportStatus) === 'conformant' && f.findings.length === 0);
        sameSet(f.checksExecuted, inventory ? ['inventory-v2'] : ['inventory-v2', 'catalog-roles', 'catalog-tables', 'catalog-policies', 'catalog-grants']); }
      absent(f.helpTextMatched, 'NOT_APPLICABLE'); break;
    }
    case 'K-HELP': case 'K-INVENTORY': case 'K-BASELINE': case 'K-DRIFT': case 'K-USAGE': case 'K-WRONG-PASSWORD': case 'K-UNSUPPORTED': case 'K-CANCEL': {
      const f = observed(result.observations);
      const exit = result.caseId === 'K-DRIFT' ? 1 : result.caseId === 'K-USAGE' ? 2 : result.caseId === 'K-WRONG-PASSWORD' ? 3 : result.caseId === 'K-UNSUPPORTED' ? 4 : result.caseId === 'K-CANCEL' ? 5 : 0;
      successfulProcess(f.process, exit); requireFact(f.redaction.checked && !f.redaction.leakDetected);
      if (result.caseId === 'K-HELP') {
        requireFact(f.command === 'help' && !f.jsonParsed && observed(f.helpTextMatched));
        absent(f.jsonSchemaVersion, 'NOT_APPLICABLE'); absent(f.reportCommand, 'NOT_APPLICABLE'); absent(f.reportStatus, 'NOT_APPLICABLE'); absent(f.findingCount, 'NOT_APPLICABLE'); absent(f.scope, 'NOT_APPLICABLE');
        requireFact(f.findings.length === 0 && f.checksExecuted.length === 0);
      } else {
        requireFact(f.jsonParsed && observed(f.jsonSchemaVersion) === 1 && observed(f.findingCount) === f.findings.length);
        if (result.caseId === 'K-USAGE') requireFact(observed(f.reportCommand) === null || observed(f.reportCommand) === f.command);
        else requireFact(f.command === (result.caseId === 'K-INVENTORY' ? 'inventory' : 'doctor') && observed(f.reportCommand) === f.command);
        absent(f.helpTextMatched, 'NOT_APPLICABLE');
        const status = observed(f.reportStatus);
        const expectedStatus = result.caseId === 'K-DRIFT' ? 'findings' : result.caseId === 'K-USAGE' ? 'usage-error' : result.caseId === 'K-WRONG-PASSWORD' ? 'execution-error' : result.caseId === 'K-CANCEL' ? 'cancelled' : 'conformant';
        if (result.caseId === 'K-UNSUPPORTED') requireFact(['unsupported', 'inconclusive'].includes(status) && f.findings.some(item => item === 'SURFACE_UNSUPPORTED' || item === 'EVIDENCE_INSUFFICIENT'));
        else requireFact(status === expectedStatus);
        if (result.caseId === 'K-INVENTORY' || result.caseId === 'K-BASELINE') {
          sameSet(f.checksExecuted, result.caseId === 'K-INVENTORY' ? ['inventory-v1'] : ['inventory-v1', 'catalog-roles', 'catalog-tables', 'catalog-policies', 'catalog-grants']);
          const scope = observed(f.scope); requireFact(scope.schemas === 1 && scope.tables === 2 && f.findings.length === 0);
        }
        if (result.caseId === 'K-USAGE') { requireFact(f.findings.some(item => item === 'ARGV_INVALID' || item === 'INVENTORY_INVALID')); const scope = observed(f.scope); requireFact(scope.schemas === 0 && scope.tables === 0); }
        if (result.caseId === 'K-DRIFT') requireFact(f.findings.includes('CATALOG_DRIFT'));
        if (result.caseId === 'K-WRONG-PASSWORD') requireFact(f.findings.includes('EXECUTION_FAILED'));
        if (result.caseId === 'K-CANCEL') requireFact(f.findings.includes('CANCELLED'));
      }
      break;
    }
    default: {
      const f = observed(result.observations);
      if (result.caseId === 'H-GET-A' || result.caseId === 'H-GET-B') httpFacts(f, 'GET', [200], [1, 1, 1]);
      else if (result.caseId === 'H-AFTER-ERROR') httpFacts(f, 'GET', [200], [2, 2, 1]);
      else if (result.caseId === 'H-POST-A101' || result.caseId === 'H-POST-B102') httpFacts(f, 'POST', [201], [1, 0, 0]);
      else if (result.caseId === 'H-NO-BEARER' || result.caseId === 'H-FAKE-BEARER') httpFacts(f, 'GET', [401]);
      else if (result.caseId === 'H-NO-CLAIM' || result.caseId === 'H-BAD-CLAIM') httpFacts(f, 'GET', [400]);
      else if (result.caseId === 'H-SPOOF-A-B') httpFacts(f, 'GET', [403]);
      else if (result.caseId === 'H-DUPLICATE-HEADER') httpFacts(f, 'GET', [400, 403]);
      else if (result.caseId === 'H-BODY-LARGE') httpFacts(f, 'POST', [413]);
      else if (result.caseId === 'H-DUPLICATE-PK' || result.caseId === 'H-DUPLICATE-VALUE') httpFacts(f, 'POST', [500]);
      else httpFacts(f, 'POST', [400]);
    }
  }
}

/** Validates partial reports too. Non-success is preserved, never promoted to exit0. */
export function assertInstalledReport(value: unknown, expectedAuthority: PackAuthority): asserts value is RuntimeReport {
  assertReportShape(value);
  checkReport(value, expectedAuthority);
}
function assertReportShape(value: unknown): asserts value is RuntimeReport {
  runtimeShape(value);
}
// F014-T2-03: runtime children only (worker, CLI and root smoke), not compiler/
// install commands. G5 may stop before runtime with zero children. CLI's aliased
// G5 evidence is not another set of spawned children in either installation scope.
function assertLaneProcesses(report: RuntimeReport, lane: LaneReport): void {
  const commands = report.commands.filter(command => command.laneId === lane.id && ['WORKER', 'CLI', 'ROOT_SMOKE'].includes(command.id) && command.process.kind === 'started');
  const pids = new Set<number>();
  for (const command of commands) {
    const process = command.process;
    requireFact(process.kind === 'started' && process.nativeExit !== null);
    successfulProcess(process, process.nativeExit);
    const pid = observed(process.pid);
    requireFact(!pids.has(pid)); pids.add(pid);
  }
  requireFact(lane.children.spawned === commands.length && lane.children.closed === commands.length);
  const correlate = (id: 'CLI' | 'ROOT_SMOKE', caseId: CaseId, process: ProcessObservation): void => {
    const matching = commands.filter(command => command.id === id && command.caseId === caseId);
    requireFact(matching.length === 1 && matching[0] !== undefined && equalData(matching[0].process, process));
  };
  if (lane.id === 'nest-esm' || lane.id === 'example') {
    const workers = commands.filter(command => command.id === 'WORKER');
    requireFact(workers.length === 1 && workers[0] !== undefined && workers[0].caseId === null);
    successfulProcess(workers[0].process);
  }
  for (const result of lane.caseResults) {
    if (result.caseId === 'C-ROOT-IMPORT') correlate('ROOT_SMOKE', result.caseId, observed(result.observations).process);
    else if (result.caseId.startsWith('K-')) {
      // Narrow the correlated closed union without a credibility cast.
      switch (result.caseId) {
        case 'K-BIN':
          correlate('CLI', result.caseId, observed(result.observations).process); break;
        case 'K-HELP': case 'K-INVENTORY': case 'K-BASELINE': case 'K-DRIFT': case 'K-USAGE': case 'K-WRONG-PASSWORD': case 'K-UNSUPPORTED': case 'K-CANCEL': case 'K-INVENTORY-V2': case 'K-CONTEXT-V2': case 'K-CONTEXT-V2-UNKNOWN':
          correlate('CLI', result.caseId, observed(result.observations).process); break;
      }
    }
  }
}
// End Test2 process correlation.
function checkFour(value: CompilerCheck, emitter = false): void {
  cleanCompiler(value, emitter ? 2 : 1, false, emitter);
  requireFact(value.kind === 'checked');
  sameSet(value.diagnostics.map(canonical), activeUndefinedProjection.map(tuple => canonical(tuple.diagnostic)));
}
function negativeLocals(value: CompilerCheck, baseline: CompilerCheck): readonly import('./support/installed-consumer.js').Diagnostic[] {
  cleanCompiler(value, 1); requireFact(value.kind === 'checked' && baseline.kind === 'checked');
  const local = value.diagnostics.filter(d => d.location.kind === 'file' && d.location.fileLabel.startsWith('consumer/') && d.location.fileLabel.endsWith('/contracts.types.ts'));
  sameSet(value.diagnostics.filter(d => !local.includes(d)).map(canonical), baseline.diagnostics.map(canonical));
  return local;
}
function checkEmissionProjection(proof: InstalledEmissionProof, gate: RuntimeReport['gates']['installedG5'][number], report: RuntimeReport): void {
  requireFact(proof.scope === gate.installationScope && proof.admission === (gate.status === 'PASS' ? 'CLEAN' : 'EXACT_FOUR_WAIVER'));
  requireFact(gate.typecheck.kind === 'checked' && gate.build.kind === 'checked' && gate.typecheck.source.kind === 'command' && gate.build.source.kind === 'command');
  requireFact(proof.checkerOrdinal === gate.typecheck.source.ordinal && proof.emitterOrdinal === gate.build.source.ordinal && proof.checkerOrdinal < proof.emitterOrdinal);
  requireFact(proof.inputsBeforeSha256 === proof.inputsAfterSha256 && proof.graphSha256 === gate.typecheck.inputGraphSha256 && proof.graphSha256 === gate.build.inputGraphSha256);
  requireFact(proof.versions.typescript === '7.0.2' && (proof.scope === 'core-only' ? proof.versions.mysql2 === 'NOT_INSTALLED' && proof.versions.drizzle === 'NOT_USED'
    : proof.versions.mysql2 === '3.24.6' && proof.versions.drizzle === '1.0.0-rc.5'));
  requireFact(proof.files.length > 0); sameSet(proof.emitted, proof.files.map(file => file.path));
  for (const file of proof.files) requireFact(!isAbsolute(file.path) && !file.path.includes('\\') && !file.path.split('/').some(part => !part || part === '.' || part === '..'));
  requireFact(proof.retained.pathLabel === 'retained/' + proof.scope + '-emission-' + proof.emitterOrdinal + '.json');
  requireFact(report.retainedArtifacts.some(file => file.kind === 'lane-result' && file.pathLabel === proof.retained.pathLabel
    && observed(file.sha256) === proof.retained.sha256 && observed(file.bytes) === proof.retained.bytes));
  const command = report.commands.find(command => command.ordinal === proof.emitterOrdinal);
  requireFact(command !== undefined && command.sanitizedArgv.includes('--listFiles') && command.sanitizedArgv.includes('--listEmittedFiles'));
  const override = command.sanitizedArgv.indexOf('--noEmitOnError');
  requireFact(gate.status === 'PASS' ? override === -1 : override >= 0 && command.sanitizedArgv[override + 1] === 'false');
}
function checkReport(report: RuntimeReport, expectedAuthority: PackAuthority): void {
  const ready = report.outcome === 'LOCAL_CANDIDATE_READY_FOR_QA' || report.outcome === 'EXPERIMENTAL_READY_FOR_QA';
  sameSet(report.lanes.map(item => item.id), report.mode === 'consumer' ? ['core-only', 'nest-esm', 'cli'] : ['example', 'cli']);
  sameSet(report.gates.installedG5.map(item => item.laneId), report.lanes.map(item => item.id));
  const ordinals = report.commands.map(item => item.ordinal);
  requireFact(new Set(ordinals).size === ordinals.length);
  for (let index = 1; index < ordinals.length; index += 1) requireFact((ordinals[index] ?? 0) > (ordinals[index - 1] ?? 0));
  for (const cmd of report.commands) {
    if (cmd.process.kind === 'started' && !cmd.process.spawnFailed && cmd.process.pid.kind === 'not-observed') requireFact(cmd.laneId === 'library' && cmd.process.pid.reason === 'NATIVE_PID_UNEXPOSED');
    if (cmd.signalDelivery.kind === 'observed') {
      requireFact(cmd.process.kind === 'started');
      requireFact(cmd.signalDelivery.value.targetPid === observed(cmd.process.pid));
    }
    if (cmd.startedAt.kind === 'observed' && cmd.endedAt.kind === 'observed') requireFact(Date.parse(cmd.endedAt.value) >= Date.parse(cmd.startedAt.value));
  }
  if (report.phase === 'entry-return') {
    absent(report.supervisor, 'OUTER_RUNTIME_ACTIVE'); absent(report.cleanup.processGroupEmpty, 'OUTER_RUNTIME_ACTIVE');
  } else if (ready) {
    const outer = observed(report.supervisor);
    positive(observed(outer.pid)); positive(observed(outer.pgid));
    requireFact(outer.groupEmpty && !outer.escalated && !outer.deadlineHit && !outer.spawnFailed && outer.childExit === 0 && outer.childSignal === null && observed(report.cleanup.processGroupEmpty));
  }
  requireFact(report.cleanup.primaryPresent === (report.cleanup.primaryCode !== null));
  if (report.cleanup.uncertain) requireFact(report.outcome === 'UNCERTAIN');
  if (ready) requireFact(!report.cleanup.primaryPresent && report.cleanup.cleanupCodes.length === 0 && report.cleanup.cancelledSignal === null && !report.cleanup.deadlineHit && !report.cleanup.uncertain && observed(report.cleanup.closeAcknowledged) && observed(report.cleanup.fixtureRemoved) && observed(report.cleanup.transientRemoved));
  const resources = report.cleanup.fixtureResources;
  requireFact(new Set(resources.map(r => r.slot)).size === resources.length && new Set(resources.map(r => r.runId)).size === resources.length);
  const resourceIds: string[] = [];
  for (const resource of resources) {
    requireFact(resource.invocationBindingSha256 === report.invocationBindingSha256);
    for (const id of [resource.containerId, resource.networkId]) if (id.kind === 'observed') resourceIds.push(id.value);
    if (resource.ownershipChecked) requireFact(observed(resource.containerAbsent) && observed(resource.networkAbsent));
  }
  requireFact(new Set(resourceIds).size === resourceIds.length);
  const legacy = resources.find(r => r.slot === 'legacy');
  if (legacy) requireFact(equalData(legacy.containerId, report.cleanup.fixtureContainerId) && equalData(legacy.networkId, report.cleanup.fixtureNetworkId));
  else requireFact(report.cleanup.fixtureContainerId.kind === 'not-observed' && report.cleanup.fixtureNetworkId.kind === 'not-observed');
  if (ready) {
    sameSet(resources.map(r => r.slot), ['legacy', 'context', 'cli-drift', 'cli-unsupported', 'cli-context-unknown']);
    for (const resource of resources) { observed(resource.containerId); observed(resource.networkId);
      requireFact(resource.oracleVerified && resource.ownershipChecked && observed(resource.containerAbsent) && observed(resource.networkAbsent)); }
  }
  const artifact = report.artifactIdentity.kind === 'observed' ? report.artifactIdentity.value : undefined;
  if (artifact !== undefined) {
    requireFact(artifact.packAuthoritySha256 === report.packAuthoritySha256 && artifact.inputsSha256 === report.inputFreezeSha256);
    requireFact(artifact.buildReceiptSha256 === expectedAuthority.buildReceiptSha256);
    requireFact(artifact.artifact.sri === `sha512-${Buffer.from(artifact.artifact.sha512, 'hex').toString('base64')}`);
    requireFact(new Set(artifact.files.map(item => item.path)).size === artifact.files.length);
    for (const file of artifact.files) requireFact(file.path.startsWith('package/') && !file.path.split('/').includes('..') && !file.path.includes('\\') && [0o644, 0o755].includes(file.mode));
  } else requireFact(!ready);
  const g3 = report.gates.libraryG3;
  if (g3.admission === 'CLEAN') { cleanCompiler(g3.check, 0, true); requireFact(g3.matchedTupleIds.length === 0); }
  else if (g3.admission === 'EXACT_FOUR_WAIVER') {
    cleanCompiler(g3.check, 1, true); sameSet(g3.matchedTupleIds, activeUndefinedProjection.map(tuple => tuple.id));
    requireFact(g3.check.kind === 'checked' && g3.check.diagnostics.length === 4);
    const projectedIds: string[] = [];
    for (const diagnostic of g3.check.diagnostics) {
      const expected = activeUndefinedProjection.find(tuple => equalData(tuple.diagnostic, diagnostic));
      requireFact(expected !== undefined); projectedIds.push(expected.id);
    }
    sameSet(projectedIds, g3.matchedTupleIds); // exact multiset: no missing/duplicate tuple.
  } else requireFact(!ready);
  for (const lane of report.lanes) {
    const scope = lane.id === 'cli' ? report.mode === 'consumer' ? 'nest-esm' : 'example' : lane.id;
    requireFact(lane.installationScope === scope);
    const required = lane.id === 'core-only' ? [...coreIds] : lane.id === 'cli' ? [...cliIds] : [...programIds, ...httpIds, ...oracleIds];
    sameSet(lane.caseIds, required); sameSet(lane.caseResults.map(item => item.caseId), required);
    requireFact(equalData(lane.caseIds, lane.caseResults.map(item => item.caseId)));
    const gate = report.gates.installedG5.find(item => item.laneId === lane.id);
    requireFact(gate !== undefined && gate.installationScope === scope);
    if (gate.typecheck.kind === 'checked') {
      requireFact(gate.typecheck.process.kind === 'started' && observed(lane.compilerExit) === gate.typecheck.process.nativeExit && equalData(lane.diagnostics, gate.typecheck.diagnostics));
    } else requireFact(lane.compilerExit.kind === 'not-observed' && lane.diagnostics.length === 0);
    if (gate.status === 'PASS' || gate.status === 'EXACT_FOUR_WAIVER') {
      const waived = gate.status === 'EXACT_FOUR_WAIVER';
      if (waived) { requireFact(scope !== 'core-only' && gate.emission !== undefined); checkFour(gate.typecheck); checkFour(gate.build, true); }
      else { cleanCompiler(gate.typecheck); cleanCompiler(gate.build); }
      if (gate.emission !== undefined) checkEmissionProjection(gate.emission, gate, report);
      for (const [expectedCommand, check] of [['TYPES', gate.typecheck], ['BUILD', gate.build]] as const) {
        requireFact(check.kind === 'checked');
        hex256(check.inputGraphSha256); // compiler input graph and npm graph are different inventories.
        if (check.source.kind === 'command') {
          const sourceOrdinal = check.source.ordinal;
          const source = report.commands.find(item => item.ordinal === sourceOrdinal);
          requireFact(source !== undefined && source.laneId === scope && source.id === expectedCommand && equalData(source.process, check.process));
          requireFact(!source.sanitizedArgv.some(arg => /^(?:--noCheck|--skipLibCheck|--transpile-only)(?:=|$)/u.test(arg)));
          if (expectedCommand === 'TYPES') requireFact(source.sanitizedArgv.includes('--noEmit') && !source.sanitizedArgv.includes('--noEmitOnError'));
        } else requireFact(false); // installed G5 cannot borrow a library receipt.
      }
      const installs = gate.installCommandOrdinals.map(ordinal => report.commands.find(item => item.ordinal === ordinal));
      requireFact(installs.length === 2 && installs.every(item => item !== undefined && item.laneId === scope));
      sameSet(installs.map(item => item?.id ?? ''), ['INSTALL', 'CI']);
      for (const cmd of installs) {
        requireFact(cmd !== undefined); successfulProcess(cmd.process);
        requireFact(cmd.sanitizedArgv.includes('--engine-strict') && cmd.sanitizedArgv.includes(cmd.id === 'INSTALL' ? 'install' : 'ci'));
        requireFact(!cmd.sanitizedArgv.some(arg => /^(?:--ignore-scripts|--force|--legacy-peer-deps|--omit|--override)(?:=|$)/u.test(arg)));
      }
      if (lane.id === 'nest-esm') {
        requireFact(gate.negatives.kind === 'checked');
        const n = gate.negatives;
        sameSet(n.caseIds, negativeIds); requireFact(n.expectedSourceSha256 === contractsTypesFinalSha256 && n.restoredSourceSha256 === contractsTypesFinalSha256);
        requireFact(equalData(n.baseline, gate.typecheck));
        cleanCompiler(n.baseline, waived ? 1 : 0); cleanCompiler(n.removed, 1); cleanCompiler(n.repaired, 1);
        requireFact(n.baseline.kind === 'checked' && n.removed.kind === 'checked' && n.repaired.kind === 'checked');
        for (const [expectedCommand, negative] of [['TYPES', n.baseline], ['NEGATIVE_REMOVED', n.removed], ['NEGATIVE_REPAIRED', n.repaired]] as const) {
          requireFact(negative.source.kind === 'command');
          const ordinal = negative.source.ordinal;
          const command = report.commands.find(item => item.ordinal === ordinal);
          requireFact(command !== undefined && command.id === expectedCommand && command.laneId === 'nest-esm' && equalData(command.process, negative.process));
          requireFact(command.sanitizedArgv.includes('--noEmit') && !command.sanitizedArgv.some(arg => /^(?:--noCheck|--skipLibCheck|--noEmitOnError)(?:=|$)/u.test(arg)));
        }
        const removedLocals = negativeLocals(n.removed, n.baseline), repairedLocals = negativeLocals(n.repaired, n.baseline);
        const repairedColumns = [5, 5, 5, 7, 5, 5, 5, 5, 5, 5, 5, 5, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3];
        requireFact(removedLocals.length === 23 && repairedLocals.length === 23 && repairedLocals.every((item, index) => item.code === 'TS2578'
          && item.location.kind === 'file' && item.location.column === repairedColumns[index] && item.messageSha256 === hash("Unused '@ts-expect-error' directive.")));
        const expectedCodes = ['TS2339', 'TS2353', 'TS2769', 'TS2322', 'TS2540', 'TS2339', 'TS2339', 'TS2339', 'TS2551', 'TS2540', 'TS2554', 'TS2339', 'TS2554', 'TS2741', 'TS2322', 'TS2339', 'TS2339', 'TS2353', 'TS2741', 'TS2322', 'TS2322', 'TS2322', 'TS2379'];
        const lines = [72, 74, 76, 80, 84, 86, 88, 90, 92, 94, 96, 98, 102, 104, 106, 108, 110, 112, 114, 117, 119, 121, 123];
        removedLocals.forEach((item, index) => requireFact(item.code === expectedCodes[index] && item.location.kind === 'file' && item.location.fileLabel.startsWith('consumer/') && item.location.fileLabel.endsWith('/contracts.types.ts') && item.location.line === lines[index]));
        repairedLocals.forEach((item, index) => requireFact(item.location.kind === 'file' && item.location.fileLabel.startsWith('consumer/') && item.location.fileLabel.endsWith('/contracts.types.ts') && item.location.line === (lines[index] ?? 0) - 1));
        const c = n.contextual; requireFact(c.kind === 'checked');
        sameSet(c.caseIds, contextNegativeIds);
        requireFact(c.expectedSourceSha256 === contractsTypesFinalSha256 && c.restoredSourceSha256 === contractsTypesFinalSha256 && equalData(c.baseline, n.baseline));
        cleanCompiler(c.removed, 1); cleanCompiler(c.repaired, 1);
        requireFact(c.removed.kind === 'checked' && c.repaired.kind === 'checked');
        const negativeOrder = [n.baseline, n.removed, n.repaired, c.removed, c.repaired, gate.build].map(check => {
          requireFact(check.kind === 'checked' && check.source.kind === 'command'); return check.source.ordinal;
        });
        requireFact(negativeOrder.every((ordinal, i) => i === 0 || ordinal > (negativeOrder[i - 1] ?? ordinal)));
        const contextLines = [193, 195, 197, 199, 201, 209, 213, 215, 217, 219, 221];
        const contextRepairedColumns = [5, 5, 5, 5, 5, 5, 3, 3, 3, 3, 3];
        const contextCodes = ['TS2339', 'TS2540', 'TS2540', 'TS2339', 'TS2554', 'TS2339', 'TS2322', 'TS2353', 'TS2322', 'TS2322', 'TS2379'];
        requireFact(negativeLocals(c.removed, c.baseline).length === 11 && negativeLocals(c.repaired, c.baseline).length === 11);
        for (const [id, check] of [['CONTEXT_NEGATIVE_REMOVED', c.removed], ['CONTEXT_NEGATIVE_REPAIRED', c.repaired]] as const) {
          requireFact(check.source.kind === 'command'); const ordinal = check.source.ordinal;
           const cmd = report.commands.find(item => item.ordinal === ordinal);
           requireFact(cmd !== undefined && cmd.id === id && cmd.laneId === 'nest-esm' && equalData(cmd.process, check.process));
           requireFact(cmd.sanitizedArgv.includes('--noEmit') && !cmd.sanitizedArgv.some(arg => /^(?:--noCheck|--skipLibCheck|--noEmitOnError)(?:=|$)/u.test(arg)));
          negativeLocals(check, c.baseline).forEach((d, i) => requireFact(d.code === (id === 'CONTEXT_NEGATIVE_REMOVED' ? contextCodes[i] : 'TS2578')
            && d.location.kind === 'file' && d.location.fileLabel.startsWith('consumer/') && d.location.fileLabel.endsWith('/contracts.types.ts')
             && d.location.line === (contextLines[i] ?? 0) - (id === 'CONTEXT_NEGATIVE_REPAIRED' ? 1 : 0)));
           if (id === 'CONTEXT_NEGATIVE_REPAIRED') requireFact(negativeLocals(check, c.baseline).every((d, i) => d.location.kind === 'file' && d.location.column === contextRepairedColumns[i]
            && d.messageSha256 === hash("Unused '@ts-expect-error' directive.")));
        }
      } else requireFact(gate.negatives.kind === 'not-run' && gate.negatives.reason === 'NOT_APPLICABLE');
    } else {
      requireFact(!ready && lane.status !== 'PASS');
      if (gate.typecheck.kind === 'checked' && (gate.typecheck.process.kind !== 'started' || gate.typecheck.process.nativeExit !== 0 || gate.typecheck.diagnostics.length !== 0)) {
        requireFact(['BLOCKED_EXPERIMENTAL', 'FAILED', 'UNCERTAIN', 'CANCELLED'].includes(report.outcome));
        requireFact(lane.caseResults.every(item => item.outcome === 'NOT_RUN' && item.observations.kind === 'not-observed' && item.observations.reason === 'G5_BLOCKED'));
      }
    }
    if (lane.id === 'cli') {
      const owner = report.lanes.find(item => item.id === scope);
      const ownerGate = report.gates.installedG5.find(item => item.laneId === scope);
      requireFact(owner !== undefined && ownerGate !== undefined && equalData(lane.lockSha256, owner.lockSha256) && equalData(lane.graphSha256, owner.graphSha256));
      requireFact(equalData(gate.typecheck, ownerGate.typecheck) && equalData(gate.build, ownerGate.build) && equalData(gate.installCommandOrdinals, ownerGate.installCommandOrdinals));
    }
    if (ready || lane.status === 'PASS') {
      requireFact((gate.status === 'PASS' || gate.status === 'EXACT_FOUR_WAIVER') && lane.status === 'PASS' && artifact !== undefined);
      requireFact(observed(lane.artifactSha256) === artifact.artifact.sha256 && observed(lane.artifactSha512) === artifact.artifact.sha512 && observed(lane.sri) === artifact.artifact.sri && observed(lane.installedContentManifestSha256) === artifact.contentManifestSha256 && observed(lane.packageName) === artifact.package.name && observed(lane.packageVersion) === artifact.package.version);
      observed(lane.lockSha256); observed(lane.graphSha256);
      requireFact(lane.children.spawned === lane.children.closed && lane.children.activeAtEnd === 0 && lane.children.streamsOpenAtEnd === 0 && !lane.children.forcedTermination);
      requireFact(lane.caseResults.every(item => item.outcome === 'PASS'));
      assertLaneProcesses(report, lane);
    }
    for (const result of lane.caseResults) {
      checkPassedCase(result);
      if (result.outcome === 'NOT_RUN') requireFact(result.observations.kind === 'not-observed');
      if (result.caseId === 'K-BIN' && result.outcome === 'PASS') {
        const f = observed(result.observations); requireFact(artifact !== undefined && f.packageName === artifact.package.name && f.packageVersion === artifact.package.version);
      }
      if (result.caseId === 'K-CANCEL' && result.outcome === 'PASS') {
        const f = observed(result.observations);
        const commands = report.commands.filter(cmd => cmd.id === 'CLI' && cmd.caseId === 'K-CANCEL' && cmd.laneId === 'cli');
        requireFact(commands.length === 1 && commands[0] !== undefined && f.process.kind === 'started');
        const cmd = commands[0]; const delivery = observed(cmd.signalDelivery);
        requireFact(delivery.signal === 'SIGINT' && delivery.delivered && delivery.afterSpawn && delivery.afterReadiness && delivery.readinessKind === 'postgres-startup'
          && delivery.targetPid === observed(f.process.pid) && equalData(cmd.process, f.process));
      }
    }
  }
  if (report.outcome === 'LOCAL_CANDIDATE_READY_FOR_QA') requireFact(g3.admission === 'CLEAN' && report.gates.installedG5.every(gate => gate.status === 'PASS'));
  if (report.outcome === 'EXPERIMENTAL_READY_FOR_QA') requireFact(g3.admission === 'EXACT_FOUR_WAIVER' || report.gates.installedG5.some(gate => gate.status === 'EXACT_FOUR_WAIVER'));
}

const directoryShape = shape({ path: text, dev: value => requireFact(typeof value === 'string' && /^\d+$/u.test(value)), ino: value => requireFact(typeof value === 'string' && /^\d+$/u.test(value)) });
const fileShape = shape({ path: text, dev: value => requireFact(typeof value === 'string' && /^\d+$/u.test(value)), ino: value => requireFact(typeof value === 'string' && /^\d+$/u.test(value)), sha256: hex256 });
function authorityShape(value: unknown): asserts value is LaunchAuthority {
  shape({ format: literal(1), invocationId: runId, runId, mode: literal('consumer', 'example'), runRoot: directoryShape, transient: directoryShape, retained: directoryShape, marker: fileShape, packageRoot: directoryShape, leaseDirectory: directoryShape, leaseOwner: fileShape, leaseBindingSha256: hex256, packAuthority: value => { decodePackAuthority(value); }, packAuthoritySha256: hex256, artifactPath: nullable(text) })(value);
}
function hash(bytes: Uint8Array | string): string { return createHash('sha256').update(bytes).digest('hex'); }
function absolute(path: string): void { requireFact(isAbsolute(path) && normalize(path) === path); }
function noSymlinks(path: string): void {
  absolute(path);
  for (let cursor = path; ; cursor = dirname(cursor)) {
    requireFact(!lstatSync(cursor).isSymbolicLink());
    if (dirname(cursor) === cursor) break;
  }
  requireFact(realpathSync(path) === path);
}
function observeDirectory(path: string): { path: string; dev: string; ino: string } {
  noSymlinks(path); const stat = lstatSync(path, { bigint: true }); requireFact(stat.isDirectory());
  return { path, dev: stat.dev.toString(), ino: stat.ino.toString() };
}
function readBoundFile(path: string, maximum: number): { identity: { path: string; dev: string; ino: string; sha256: string }; bytes: Buffer } {
  noSymlinks(path);
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    const before = fstatSync(fd, { bigint: true });
    requireFact(before.isFile() && before.nlink === 1n && before.size <= BigInt(maximum));
    // Never read an unbounded file if it grows after the first fstat.
    const buffer = Buffer.alloc(Number(before.size) + 1);
    let length = 0;
    while (length < buffer.length) {
      const read = readSync(fd, buffer, length, buffer.length - length, null);
      if (read === 0) break;
      length += read;
    }
    const bytes = buffer.subarray(0, length);
    const after = fstatSync(fd, { bigint: true });
    const named = lstatSync(path, { bigint: true });
    requireFact(before.dev === after.dev && before.ino === after.ino && before.size === after.size && before.mtimeNs === after.mtimeNs && before.ctimeNs === after.ctimeNs && after.dev === named.dev && after.ino === named.ino && !named.isSymbolicLink() && BigInt(bytes.length) === after.size);
    return { identity: { path, dev: after.dev.toString(), ino: after.ino.toString(), sha256: hash(bytes) }, bytes };
  } finally { closeSync(fd); }
}
function utf8(bytes: Uint8Array): string { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
/** Private test entry guard shared with offline probes, not a package export. */
export function assertEntryEnvironment(): void {
  assertInstalledEntryEnvironment();
}
function parseJson(textValue: string): unknown { const value: unknown = JSON.parse(textValue); return value; }
function parseEntry(argv: readonly string[]): { raw: { authorized: true; mode: 'consumer' | 'example'; runDir: string; artifactPath?: string }; proof: LaunchProof } {
  requireFact(argv.length <= 9 && argv[0] === '--014-installed-runtime-authorized');
  const pairs = new Map<string, string>();
  for (let index = 1; index < argv.length; index += 2) {
    const key = argv[index]; const value = argv[index + 1];
    requireFact(key !== undefined && value !== undefined && ['--mode', '--run-dir', '--artifact', '--launch-proof'].includes(key) && !pairs.has(key));
    pairs.set(key, value);
  }
  const mode = pairs.get('--mode'); const runDir = pairs.get('--run-dir'); const encoded = pairs.get('--launch-proof');
  requireFact((mode === 'consumer' || mode === 'example') && runDir !== undefined && encoded !== undefined);
  absolute(runDir);
  requireFact(encoded.length <= 10924 && /^[A-Za-z0-9_-]+$/u.test(encoded));
  const bytes = Buffer.from(encoded, 'base64url');
  requireFact(bytes.length <= 8192 && bytes.toString('base64url') === encoded);
  const proof = decodeLaunchProof(parseJson(utf8(bytes)));
  requireFact(utf8(bytes) === canonical(proof));
  const artifactPath = pairs.get('--artifact');
  if (artifactPath !== undefined) absolute(artifactPath);
  requireFact(mode !== 'example' || artifactPath !== undefined);
  return { raw: artifactPath === undefined ? { authorized: true, mode, runDir } : { authorized: true, mode, runDir, artifactPath }, proof };
}
/** Exact observed Darwin profile, not a universal encoding parser. */
export function isInstalledDarwinTextEncoding(platform: string, uid: number, value: unknown): boolean {
  return platform === 'darwin' && Number.isSafeInteger(uid) && uid >= 0
    && value === `0x${uid.toString(16).toUpperCase()}:0x0:0x47`;
}
export function assertInstalledEntryEnvironment(): void {
  const node = '/Users/satanare/.nvm/versions/node/v26.13.0/bin/node';
  const temporary = '/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode';
  requireFact(process.version === 'v26.13.0' && realpathSync(process.execPath) === realpathSync(node));
  const uid = process.getuid?.(); requireFact(uid !== undefined);
  requireFact(isInstalledDarwinTextEncoding(process.platform, uid, process.env.__CF_USER_TEXT_ENCODING));
  requireFact(Object.keys(process.env).every(key => ['PATH', 'HOME', 'TMPDIR', 'LANG', 'LC_ALL', 'TZ', '__CF_USER_TEXT_ENCODING'].includes(key)));
  requireFact(process.env.PATH === [dirname(node), '/usr/bin', '/bin', '/usr/sbin', '/sbin'].join(':'));
  requireFact(process.env.LANG === 'C' && process.env.LC_ALL === 'C' && process.env.TZ === 'UTC');
  for (const key of ['HOME', 'TMPDIR']) {
    const value = process.env[key];
    requireFact(typeof value === 'string' && value.startsWith(temporary + '/'));
    observeDirectory(value);
    const stat = lstatSync(value);
    requireFact(stat.uid === uid);
  }
}
/** Retained preimages are read independently; a report's digest alone is not proof. */
function checkNativeEmissionText(stdout: string, proof: InstalledEmissionProof, gate: RuntimeReport['gates']['installedG5'][number], command: RuntimeReport['commands'][number], nativeGraph: readonly unknown[]): void {
  requireFact(!stdout.includes('\u001b') && stdout.endsWith('\n'));
  const outIndex = command.sanitizedArgv.indexOf('--outDir'), out = command.sanitizedArgv[outIndex + 1];
  requireFact(outIndex >= 0 && typeof out === 'string' && /^<owned>\/\.g5-emission-[A-Za-z0-9]+$/u.test(out));
  const prefix = '<scope>/' + out.slice('<owned>/'.length) + '/';
  const diagnostics: { file: string; line: number; column: number; code: string; message: string }[] = [], emitted: string[] = [], graph: string[] = [];
  let previous: typeof diagnostics[number] | undefined;
  for (const line of stdout.replaceAll('\r\n', '\n').split('\n')) {
    if (!line) { previous = undefined; continue; }
    const match = /^(?:<scope>\/)?(.+)\((\d+),(\d+)\): error (TS\d+): (.*)$/u.exec(line);
    if (match) {
      const [, file, row, column, code, message] = match;
      requireFact(file !== undefined && row !== undefined && column !== undefined && code !== undefined && message !== undefined);
      requireFact(!isAbsolute(file) && !file.includes('\\') && !file.split('/').some(part => !part || part === '.' || part === '..') && Number(row) > 0 && Number(column) > 0);
      previous = { file, line: Number(row), column: Number(column), code, message }; diagnostics.push(previous); continue;
    }
    if (/^ {2,}\S/u.test(line) && previous !== undefined) { previous.message += '\n' + line; continue; }
    previous = undefined;
    if (line.startsWith('TSFILE: ')) { requireFact(line.slice(8).startsWith(prefix)); emitted.push(line.slice(8 + prefix.length)); }
    else { requireFact(line.startsWith('<scope>/') && /\.[cm]?tsx?$/u.test(line)); graph.push(line.slice('<scope>/'.length)); }
  }
  requireFact(gate.build.kind === 'checked');
  const projected = diagnostics.map(d => ({ code: d.code, location: { kind: 'file', fileLabel: d.file.startsWith('node_modules/')
    ? 'dependency/' + d.file.slice('node_modules/'.length) : 'consumer/' + d.file, line: d.line, column: d.column }, messageSha256: hash(d.message) }));
  sameSet(projected.map(canonical), gate.build.diagnostics.map(canonical));
  sameSet(emitted, proof.emitted); requireFact(nativeGraph.every(name => typeof name === 'string')); sameSet(graph, nativeGraph.map(String));
}
export function checkRetainedEmissions(report: RuntimeReport, retainedDirectory: string, expectedNativeSha256: string): void {
  const seen = new Set<string>();
  for (const gate of report.gates.installedG5) {
    const proof = gate.emission; if (proof === undefined || seen.has(proof.retained.pathLabel)) continue;
    seen.add(proof.retained.pathLabel);
    const read = readBoundFile(join(retainedDirectory, proof.retained.pathLabel.slice('retained/'.length)), 32 * 1024 * 1024);
    requireFact(read.identity.sha256 === proof.retained.sha256 && read.bytes.length === proof.retained.bytes);
    const body = parseJson(utf8(read.bytes)); record(body);
    const { retained: _retained, ...projection } = proof;
    void _retained;
    requireFact(equalData(field(body, 'projection'), projection) && field(body, 'format') === 1 && field(body, 'runId') === report.runId
      && field(body, 'invocationBindingSha256') === report.invocationBindingSha256 && field(body, 'artifactSha256') === observed(report.artifactIdentity).artifact.sha256);
    const before = field(body, 'inputsBefore'), after = field(body, 'inputsAfter'); record(before); record(after);
    requireFact(equalData(before, after) && hash(canonical(before)) === proof.inputsBeforeSha256 && hash(canonical(after)) === proof.inputsAfterSha256);
    const copied = field(body, 'copiedInputs'); record(copied);
    requireFact(equalData(Object.fromEntries(Object.entries(copied).filter(([name]) => name.startsWith('src/'))), Object.fromEntries(Object.entries(before).filter(([name]) => name.startsWith('src/')))));
    requireFact(field(before, 'node_modules/@typescript/typescript-' + process.platform + '-' + process.arch + '/lib/tsc') === expectedNativeSha256);
    const effective = field(body, 'effective'); record(effective);
    requireFact(hash(canonical(effective)) === proof.configSha256);
    const config = field(effective, 'compilerOptions'); record(config);
    requireFact(field(config, 'strict') === true && field(config, 'exactOptionalPropertyTypes') === true && field(config, 'skipLibCheck') === false && field(config, 'noEmitOnError') === true);
    const emittedEffective = field(body, 'emittedEffective'); record(emittedEffective);
    const emittedOptions = field(emittedEffective, 'compilerOptions'); record(emittedOptions);
    const stableOptions = (value: Record<string, unknown>) => Object.fromEntries(Object.entries(value).filter(([key]) => !['noEmit', 'noEmitOnError', 'outDir', 'listFiles', 'listEmittedFiles'].includes(key)));
    requireFact(equalData(stableOptions(config), stableOptions(emittedOptions)) && equalData(field(effective, 'files'), field(emittedEffective, 'files'))
      && field(emittedOptions, 'noEmitOnError') === (proof.admission === 'CLEAN') && (emittedOptions.noEmit === undefined || emittedOptions.noEmit === false));
    const roots = field(effective, 'files'), graph = field(body, 'nativeGraph');
    requireFact(Array.isArray(roots) && Array.isArray(graph) && graph.length > 0 && new Set(graph).size === graph.length);
    if (proof.scope === 'nest-esm') requireFact(field(before, 'src/contracts.types.ts') === contractsTypesFinalSha256 && graph.includes('src/contracts.types.ts'));
    if (gate.build.kind === 'checked') for (const diagnostic of gate.build.diagnostics) {
      requireFact(diagnostic.location.kind === 'file');
      const name = diagnostic.location.fileLabel.startsWith('dependency/') ? 'node_modules/' + diagnostic.location.fileLabel.slice('dependency/'.length) : diagnostic.location.fileLabel.slice('consumer/'.length);
      requireFact(graph.includes(name));
    }
    if (proof.admission === 'EXACT_FOUR_WAIVER') for (const [name, digest] of [
      ['cockroach-core/policies.d.ts', '6ba1f687798b873da1275f44f7a1ee6f040a0cab3a68b1984eb3cffec56ab004'],
      ['cockroach-core/roles.d.ts', '59d610e7c49bb527008cba3a4f00d654949557f349c3904e240e6c1707b657cf'],
      ['pg-core/policies.d.ts', 'adbdec0762f170c76bd0e9576f71efae58a32082906a318e98e55e03959868e1'],
      ['pg-core/roles.d.ts', 'be087003112f00fe86879f7692c3d6b3aa84b9ed4436c981d4b8413f8d382967'],
    ] as const) requireFact(field(before, 'node_modules/drizzle-orm/' + name) === digest);
    const graphPairs: [string, string][] = graph.map((name: unknown): [string, string] => {
      text(name); requireFact(typeof name === 'string' && !isAbsolute(name) && !name.split('/').includes('..'));
      const digest = field(before, name); hex256(digest); requireFact(typeof digest === 'string'); return [name, digest];
    });
    requireFact(hash(canonical(graphPairs.sort())) === proof.graphSha256);
    const root = field(config, 'rootDir'); requireFact(typeof root === 'string');
    const expected: string[] = [];
    const sourceRoots: string[] = [];
    for (const raw of roots) {
      requireFact(typeof raw === 'string');
      const name = relative(root, raw); requireFact(!isAbsolute(name) && !name.split('/').includes('..') && name.endsWith('.ts'));
      sourceRoots.push('src/' + name);
      if (name.endsWith('.d.ts')) continue;
      const base = name.slice(0, -3); expected.push(base + '.js');
      if (config.sourceMap === true) expected.push(base + '.js.map');
      if (config.declaration === true) { expected.push(base + '.d.ts'); if (config.declarationMap === true) expected.push(base + '.d.ts.map'); }
    }
    sameSet(sourceRoots, Object.keys(before).filter(name => name.startsWith('src/') && name.endsWith('.ts')));
    requireFact(sourceRoots.every(name => graph.includes(name)));
    sameSet(proof.emitted, expected);
    requireFact(gate.typecheck.kind === 'checked' && gate.typecheck.process.kind === 'started' && gate.build.kind === 'checked' && gate.build.process.kind === 'started'
      && field(body, 'nativeExit') === gate.build.process.nativeExit && field(body, 'checkerNativeExit') === gate.typecheck.process.nativeExit);
    const native = field(body, 'nativeRecord'); record(native);
    const label = field(native, 'pathLabel'), nativeSha = field(native, 'sha256');
    requireFact(label === 'retained/' + proof.scope + '-emit-native-' + proof.emitterOrdinal + '.json'); hex256(nativeSha);
    const nativeRead = readBoundFile(join(retainedDirectory, String(label).slice('retained/'.length)), 16 * 1024 * 1024);
    requireFact(nativeRead.identity.sha256 === nativeSha);
    const captured = parseJson(utf8(nativeRead.bytes)); record(captured);
    const stdout = field(captured, 'stdout'), stderr = field(captured, 'stderr');
    requireFact(typeof stdout === 'string' && typeof stderr === 'string' && stderr === '' && field(captured, 'commandOrdinal') === proof.emitterOrdinal
      && field(captured, 'nativeExit') === gate.build.process.nativeExit);
    const command = report.commands.find(command => command.ordinal === proof.emitterOrdinal);
    requireFact(command !== undefined && observed(command.sanitizedOutputSha256) === hash(stdout + '\n' + stderr));
    const outIndex = command.sanitizedArgv.indexOf('--outDir'), outputPath = command.sanitizedArgv[outIndex + 1];
    requireFact(outIndex >= 0 && typeof outputPath === 'string' && emittedOptions.outDir === outputPath.slice('<owned>/'.length));
    checkNativeEmissionText(stdout, proof, gate, command, graph);
    const identities = field(body, 'outputIdentities'); record(identities);
    sameSet(Object.keys(identities), proof.files.map(file => file.path));
    const ids: string[] = [];
    for (const file of proof.files) {
      const id = field(identities, file.path); record(id);
      const dev = field(id, 'dev'), ino = field(id, 'ino');
      requireFact(typeof dev === 'string' && /^\d+$/u.test(dev) && typeof ino === 'string' && /^\d+$/u.test(ino) && field(id, 'sha256') === file.sha256); ids.push(dev + ':' + ino);
    }
    requireFact(new Set(ids).size === ids.length);
  }
}
async function main(argv: readonly string[]): Promise<void> {
  let cancelled = false;
  const cancel = (): void => { cancelled = true; };
  process.on('SIGINT', cancel); process.on('SIGTERM', cancel);
  try {
    assertInstalledEntryEnvironment();
    const { raw, proof } = parseEntry(argv);
    // Expected comes from wrapper creation; actual stats/hashes are read separately.
    const controlRoot = observeDirectory(proof.controlRoot.path);
    const runRoot = observeDirectory(proof.runRoot.path);
    requireFact((lstatSync(controlRoot.path).mode & 0o777) === 0o700 && (lstatSync(runRoot.path).mode & 0o777) === 0o700);
    requireFact(proof.authorityFile.path === join(proof.controlRoot.path, 'launch-authority.json'));
    const file = readBoundFile(proof.authorityFile.path, 16777216);
    requireFact((lstatSync(proof.authorityFile.path).mode & 0o777) === 0o400);
    requireFact(equalData(file.identity, proof.authorityFile) && equalData(controlRoot, proof.controlRoot) && equalData(runRoot, proof.runRoot));
    const authority: unknown = parseJson(utf8(file.bytes)); authorityShape(authority);
    requireFact(authority.runRoot.path === raw.runDir && authority.transient.path === join(raw.runDir, 'transient') && authority.retained.path === join(raw.runDir, 'retained') && authority.marker.path === join(raw.runDir, '.014-owner.json'));
    const marker = readBoundFile(authority.marker.path, 16384);
    requireFact((lstatSync(authority.marker.path).mode & 0o777) === 0o400);
    const leaseOwner = readBoundFile(authority.leaseOwner.path, 1048576);
    const validated = validateLaneRequest(raw, proof, {
      authority, authorityFile: file.identity, controlRoot, runRoot,
      transient: observeDirectory(authority.transient.path), retained: observeDirectory(authority.retained.path), marker: marker.identity, markerUtf8: utf8(marker.bytes),
      packageRoot: observeDirectory(authority.packageRoot.path), leaseDirectory: observeDirectory(authority.leaseDirectory.path), leaseOwner: leaseOwner.identity, cancelled,
    });
    requireFact(!cancelled);
    const report: unknown = await runInstalledCandidate(validated);
    assertInstalledReport(report, authority.packAuthority);
    checkRetainedEmissions(report, authority.retained.path, authority.packAuthority.compilerIdentity);
    requireFact(report.phase === 'entry-return' && report.runId === proof.runId && report.mode === raw.mode && report.invocationBindingSha256 === proof.invocationBindingSha256 && report.packAuthoritySha256 === authority.packAuthoritySha256 && report.inputFreezeSha256 === authority.packAuthority.inputsSha256);
    if (report.artifactIdentity.kind === 'observed') {
      const candidate = report.artifactIdentity.value;
      const artifactPath = raw.artifactPath ?? join(authority.retained.path, candidate.artifact.basename);
      const actual = readBoundFile(artifactPath, 33554432);
      requireFact(actual.identity.sha256 === candidate.artifact.sha256 && actual.bytes.length === candidate.artifact.bytes);
      const sha512 = createHash('sha512').update(actual.bytes).digest();
      requireFact(sha512.toString('hex') === candidate.artifact.sha512 && `sha512-${sha512.toString('base64')}` === candidate.artifact.sri);
    }
    process.exitCode = !cancelled && (report.outcome === 'LOCAL_CANDIDATE_READY_FOR_QA' || report.outcome === 'EXPERIMENTAL_READY_FOR_QA') ? 0 : 1;
    process.stdout.write(process.exitCode === 0 ? report.outcome === 'EXPERIMENTAL_READY_FOR_QA' ? 'R014_ENTRY_EXPERIMENTAL_NOT_TSC_G5_PASS\n' : 'R014_ENTRY_CHECKED_NOT_QA_APPROVED\n' : 'R014_ENTRY_NON_SUCCESS\n');
  } catch {
    process.exitCode = 1;
    process.stderr.write('R014_ENTRY_REJECTED\n');
  } finally { process.off('SIGINT', cancel); process.off('SIGTERM', cancel); }
}
const invokedPath = process.argv[1];
if (invokedPath !== undefined && pathToFileURL(resolve(invokedPath)).href === import.meta.url) await main(process.argv.slice(2));
