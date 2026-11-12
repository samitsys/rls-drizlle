/** Explicit installed entry. Importing this file never starts a lane or acquires PG. */
import { createHash } from 'node:crypto';
import { constants, closeSync, fstatSync, lstatSync, openSync, readSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, join, normalize, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { decodeLaunchProof, decodePackAuthority, runInstalledCandidate, validateLaneRequest } from './support/installed-consumer.js';
import type { CaseId, CaseResult, CompilerCheck, HttpFacts, InstalledEmissionProof, LaneReport, LaunchAuthority, LaunchProof, Observation, PackAuthority, ProcessObservation, RuntimeReport } from './support/installed-consumer.js';
import type { X01CaseId, X01Result } from './support/cli-x01-installed.js';
import { assertPostgresJsResult024, postgresJsNegativeCodes024, postgresJsTemplates024 } from './support/postgres-js-adapter-installed.js';
import { postgresJsTypesRecipe, postgresJsTypesRecipeSha256 } from './support/postgres-js-types-recipe.js';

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
/** Local descriptor values, never a cross-call/object-identity validation cache.
 * Capturing all own fields once avoids rescanning a wide record per lookup and
 * never reads a property through a getter. Each new snapshot revalidates it. */
function ownFields(value: unknown): ReadonlyMap<string, unknown> {
  requireFact(typeof value === 'object' && value !== null && !Array.isArray(value));
  const prototype = Object.getPrototypeOf(value);
  requireFact(prototype === Object.prototype || prototype === null);
  const keys = Reflect.ownKeys(value);
  requireFact(keys.every(key => typeof key === 'string'));
  const result = new Map<string, unknown>();
  for (const key of keys) {
    requireFact(typeof key === 'string');
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    requireFact(descriptor !== undefined && 'value' in descriptor && descriptor.enumerable === true);
    const item: unknown = descriptor.value;
    result.set(key, item);
  }
  return result;
}
function ownField(fields: ReadonlyMap<string, unknown>, key: string): unknown {
  requireFact(fields.has(key));
  return fields.get(key);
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
const laneId = literal('core-only', 'nest-esm', 'example', 'cli', 'postgres-js-esm');
const scopeId = literal('core-only', 'nest-esm', 'example', 'postgres-js-esm');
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
const contextScenarios = ['subject-only', 'organization-A', 'organization-B', 'organization-text', 'accounts-subject', 'raw', 'prepared', 'crud', 'spoof', 'cross-organization', 'optional-empty', 'optional-omitted', 'residual-all-keys', 'nested-snapshot', 'di-sync', 'di-mixed-denied', 'concurrent', 'resource-sql-equality'] as const;
const contextHttp = ['identity-A', 'identity-B', 'accounts-A', 'accounts-B', 'spoof', 'downgrade', 'empty-dependent', 'empty-independent', 'unauthenticated'] as const;
const coreIds = ['C-ROOT-IMPORT', 'C-OPTIONAL-CLOSURE', 'C-CONTEXT-RUNTIME', 'C-CONTEXT-TYPES', 'C-CONTEXT-CLOSURE', 'C-EXPORT-BOUNDARY'] as const;
// Independent022 oracle, not the producer's corpus/descriptor.
const context022Ids = ['context022-missing-access', 'context022-unknown-profile', 'context022-disallowed-dimension', 'context022-scalar-array',
  'context022-readonly-values', 'context022-readonly-array', 'context022-sync-callback', 'context022-result', 'context022-no-settings', 'context022-no-current'] as const;
const context022Codes = ['TS2741', 'TS2322', 'TS2339', 'TS2322', 'TS2540', 'TS2339', 'TS2322', 'TS2322', 'TS2345', 'TS2339'] as const;
const context022Lines = [63, 65, 67, 69, 71, 73, 75, 77, 79, 81] as const;
const context022SourceSha256 = 'ff41d00287f4485bb4a0c6f7dd47275e9bcebb389490152ad611cb2eb1219ec0';
const context022Scenarios = ['equal', 'contextual', 'legacy', 'denied', 'empty', 'copy', 'closed', 'fresh', 'mismatch'] as const;
const private022Paths = ['/context/context-scope', '/dist/nest/registration.js', '/dist/context/runtime.js',
  '/compat/drizzle-rc5-exact-optional-types.mjs', '/compat/drizzle-rc5-postgres-js-types.mjs'] as const;
const httpIds = ['H-GET-A', 'H-GET-B', 'H-NO-BEARER', 'H-FAKE-BEARER', 'H-NO-CLAIM', 'H-BAD-CLAIM', 'H-SPOOF-A-B', 'H-DUPLICATE-HEADER', 'H-BODY-TENANT', 'H-BODY-EXTRA', 'H-BODY-TYPE', 'H-BODY-ID', 'H-BODY-LARGE', 'H-POST-A101', 'H-POST-B102', 'H-DUPLICATE-PK', 'H-DUPLICATE-VALUE', 'H-AFTER-ERROR', 'H-PARALLEL', 'H-ABORT'] as const;
const oracleIds = ['O-BASELINE18', 'O-AFTER-PROBES18', 'O-FINAL20', 'O-COUNTERPROOFS'] as const;
const cliIds = ['K-BIN', 'K-HELP', 'K-INVENTORY', 'K-BASELINE', 'K-DRIFT', 'K-USAGE', 'K-WRONG-PASSWORD', 'K-UNSUPPORTED', 'K-CANCEL', 'K-INVENTORY-V2', 'K-CONTEXT-V2', 'K-CONTEXT-V2-UNKNOWN'] as const;
// Independent list/data: do not import the producer's catalogue or approvals.
const x01Ids = ['K-X01-HELP', 'K-X01-USAGE', 'K-X01-DRY-V1', 'K-X01-WRITE-V1', 'K-X01-CHECK-V1',
  'K-X01-DRY-V2', 'K-X01-WRITE-V2', 'K-X01-CHECK-V2', 'K-X01-DRY-UNCHANGED', 'K-X01-CONFLICT', 'K-X01-OVERWRITE', 'K-X01-SYMLINK',
  'K-X01-TAMPER-HASH', 'K-X01-OTHER-INTENT', 'K-X01-PROBE-V1', 'K-X01-PROBE-V2', 'K-X01-DUPLICATES',
  'K-X01-INSUFFICIENT', 'K-X01-UNKNOWN', 'K-X01-MISSING-AFTER', 'K-X01-INDEX-PRESENT', 'K-X01-INDEX-ADVISORY',
  'K-X01-INDEX-CUSTOM', 'K-X01-INDEX-PARTIAL', 'K-X01-INDEX-INCLUDE', 'K-X01-INDEX-UNSUPPORTED', 'K-X01-MIXED-1', 'K-X01-MIXED-3',
  'K-X01-MIXED-4', 'K-X01-DEADLINE', 'K-X01-CANCEL', 'K-X01-CLEANUP'] as const;
const allIds = [...coreIds, ...programIds, ...httpIds, ...oracleIds, ...cliIds, ...x01Ids, 'PJ04-INSTALLED'] as const;
const optionalCategories = ['NEST_COMMON', 'NEST_CORE', 'NEST_PLATFORM_EXPRESS', 'REFLECT_METADATA', 'RXJS', 'OTEL', 'CACHE', 'BROKER', 'EXTRA_DRIVER'] as const;
const sqlScenarios = ['SELECT_A', 'SELECT_B', 'RELATION_A', 'RELATION_B', 'RAW_A', 'RAW_B', 'PREPARED_A', 'PREPARED_B', 'MISSING_SETTING'] as const;
const parallelIds = ['p-a1', 'p-b1', 'p-a2', 'p-b2', 'p-a3', 'p-b3', 'p-a4', 'p-b4'] as const;
const sqlState = observation(literal('22012', '23505', '42501', '57014', '25P02', 'OTHER'));
const redaction = shape({ checked: bool, leakDetected: bool });
const dataset = shape({ parentCount: count, relatedParentCount: count, childCount: count, matched: bool });
const http = shape({ method: literal('GET', 'POST'), route: literal('/parents'), status: observation(httpStatus), responseCompleted: bool, bodyShapeMatched: observation(bool), dataset: observation(dataset), redaction });
const cliStatus = literal('conformant', 'findings', 'usage-error', 'execution-error', 'inconclusive', 'unsupported', 'cancelled');
const cliFinding = literal('ARGV_INVALID', 'INVENTORY_INVALID', 'CATALOG_DRIFT', 'EXECUTION_FAILED', 'EVIDENCE_INSUFFICIENT', 'SURFACE_UNSUPPORTED', 'CANCELLED');
const cliCheck = literal('inventory-v1', 'inventory-v2', 'catalog-roles', 'catalog-tables', 'catalog-policies', 'catalog-grants');
const cli = shape({ command: literal('help', 'inventory', 'doctor'), process: processShape, jsonParsed: bool, jsonSchemaVersion: observation(count), reportCommand: observation(literal('inventory', 'doctor', null)), reportStatus: observation(cliStatus), findings: list(cliFinding), findingCount: observation(count), checksExecuted: list(cliCheck), scope: observation(shape({ schemas: count, tables: count })), helpTextMatched: observation(bool), redaction });
const x01Status = literal('conformant', 'findings', 'usage-error', 'execution-error', 'inconclusive', 'unsupported', 'cancelled', 'partial');
const x01Codes = ['ARGV_INVALID', 'INVENTORY_INVALID', 'CATALOG_DRIFT', 'EXECUTION_FAILED', 'EVIDENCE_INSUFFICIENT', 'SURFACE_UNSUPPORTED', 'CANCELLED',
  'ARTIFACT_MISMATCH', 'DESTINATION_CONFLICT', 'PROBE_LEAK', 'PROBE_ORACLE_MISMATCH', 'CONTEXT_PREEXISTING', 'ACK_INVALID', 'DEADLINE_EXCEEDED', 'CLEANUP_FAILED', 'PARTIAL_WRITE'] as const;
const x01Checks = ['inventory-v1', 'inventory-v2', 'catalog-roles', 'catalog-tables', 'catalog-policies', 'catalog-grants', 'artifact-plan', 'artifact-write', 'artifact-check',
  'probe-preflight', 'probe-missing', 'probe-a', 'probe-b', 'probe-missing-after', 'catalog-indexes', 'batch-dispatch'] as const;
const x01Finding: Check = value => {
  record(value);
  shape({ code: literal(...x01Codes), ...(Object.hasOwn(value, 'tableIndex') ? { tableIndex: count } : {}),
    ...(Object.hasOwn(value, 'caseIndex') ? { caseIndex: count } : {}), ...(Object.hasOwn(value, 'targetIndex') ? { targetIndex: count } : {}) })(value);
};
function x01ReportShape(value: unknown, nested = false): void {
  const version = field(value, 'schemaVersion'), command = field(value, 'command');
  const old = version === 1 || version === 2;
  if (old) { requireFact(nested); literal('doctor', 'inventory')(command); }
  else { literal(3)(version); literal('init', 'check', 'probe', 'indexes', 'batch')(command); }
  const details: Check = v => {
    switch (command) {
      case 'init': shape({ mode: literal('dry-run', 'write'), files: list(shape({ artifact: literal('sql', 'manifest'), state: literal('planned', 'unchanged', 'written', 'failed', 'not-attempted') }), 2), cleanup: literal('complete', 'failed') })(v); break;
      case 'check': shape({ artifacts: list(shape({ artifact: literal('sql', 'manifest'), state: literal('match', 'missing', 'mismatch') }), 2) })(v); break;
      case 'probe': shape({ cases: list(shape({ caseIndex: count, tableIndex: count, status: x01Status, checksExecuted: list(literal(...x01Checks), 20), findings: list(x01Finding, 128) }), 16) })(v); break;
      case 'indexes': shape({ observations: list(shape({ tableIndex: count, bindingIndex: count, indexOrdinal: count, valid: bool, ready: bool, live: bool, method: literal('btree', 'other'), leading: bool, partial: bool, expression: bool }), 12288), recommendations: list(shape({ tableIndex: count, bindingIndex: count, code: literal('REVIEW_LEADING_INDEX') }), 12288) })(v); break;
      case 'batch': requireFact(!nested); shape({ targets: list(shape({ targetIndex: count, command: literal('doctor', 'probe', 'indexes'), state: literal('completed', 'interrupted', 'not-started'), exitCode: nullable(literal(0, 1, 2, 3, 4, 5)), report: nullable(v => x01ReportShape(v, true)) }), 16), stopReason: literal('none', 'deadline', 'cancelled'), cleanup: literal('complete', 'failed') })(v); break;
      default: requireFact(false);
    }
  };
  shape({ schemaVersion: literal(version), command: literal(command), status: old ? cliStatus : x01Status,
    scope: shape({ schemas: count, tables: count }), checksExecuted: list(old ? cliCheck : literal(...x01Checks), 20),
    findings: list(old ? value => { record(value); shape({ code: cliFinding, ...(Object.hasOwn(value, 'tableIndex') ? { tableIndex: count } : {}) })(value); } : x01Finding, 4096),
    limitations: list(value => { text(value); requireFact(typeof value === 'string' && /^[A-Z][A-Z0-9_]*$/u.test(value)); }, 64), summary: text,
    ...(old ? {} : { details }) })(value);
  const checks = field(value, 'checksExecuted'); requireFact(Array.isArray(checks) && new Set(checks).size === checks.length);
  const scope = field(value, 'scope'), tables = field(scope, 'tables'); requireFact(typeof tables === 'number');
  const fs = field(value, 'findings'); requireFact(Array.isArray(fs));
  for (const f of fs) {
    record(f);
    if (Object.hasOwn(f, 'tableIndex')) requireFact(command !== 'batch' && typeof f.tableIndex === 'number' && f.tableIndex < tables);
    if (Object.hasOwn(f, 'caseIndex')) requireFact(command === 'probe' && typeof f.caseIndex === 'number' && f.caseIndex < 16);
    if (Object.hasOwn(f, 'targetIndex')) requireFact(command === 'batch' && typeof f.targetIndex === 'number' && f.targetIndex < 16);
  }
  if (old) return;
  const d = field(value, 'details');
  if (command === 'init' || command === 'check') {
    const items = field(d, command === 'init' ? 'files' : 'artifacts'); requireFact(Array.isArray(items));
    requireFact(command !== 'init' || items.length === 2);
    requireFact(items.length === 0 || items.length === 2);
    items.forEach((item, i) => requireFact(field(item, 'artifact') === ['sql', 'manifest'][i]));
  }
  if (command === 'probe') {
    const cases = field(d, 'cases'); requireFact(Array.isArray(cases));
    cases.forEach((c, i) => requireFact(field(c, 'caseIndex') === i && typeof field(c, 'tableIndex') === 'number' && Number(field(c, 'tableIndex')) < tables));
  }
  if (command === 'indexes') {
    for (const key of ['observations', 'recommendations']) {
      const items = field(d, key); requireFact(Array.isArray(items));
      for (const item of items) requireFact(Number(field(item, 'tableIndex')) < tables && Number(field(item, 'bindingIndex')) < 3);
    }
  }
  if (command === 'batch') {
    const targets = field(d, 'targets'); requireFact(Array.isArray(targets));
    for (const [i, t] of targets.entries()) {
      requireFact(field(t, 'targetIndex') === i);
      if (field(t, 'state') === 'not-started') requireFact(field(t, 'exitCode') === null && field(t, 'report') === null);
      else {
        const inner = field(t, 'report'), exit = field(t, 'exitCode');
        requireFact(inner !== null && exit !== null && field(inner, 'command') === field(t, 'command'));
        const status = field(inner, 'status');
        requireFact(exit === 4 ? status === 'unsupported' || status === 'inconclusive' :
          exit === 0 ? status === 'conformant' : exit === 1 ? status === 'findings' : exit === 2 ? status === 'usage-error' : exit === 3 ? status === 'execution-error' : exit === 5 && status === 'cancelled');
      }
    }
    for (const f of fs) { record(f); if (Object.hasOwn(f, 'targetIndex')) requireFact(Number(field(f, 'targetIndex')) < targets.length); }
  }
}
const x01Assertions = ['help-commands', 'usage-before-effects', 'dry-snapshot', 'golden-sql', 'canonical-manifest', 'regenerated-pair', 'conflict-preserved', 'overwrite-repaired',
  'symlink-preserved', 'tamper-with-updated-hash', 'external-intent-mismatch', 'equal-count-disjoint', 'multiplicity-oracle', 'missing-before-after', 'insufficient-no-read',
  'unknown-no-read', 'missing-after-leak', 'index-leading', 'index-advisory', 'index-custom', 'index-partial', 'index-include', 'index-unsupported', 'batch-complete', 'batch-deadline', 'batch-cancel',
  'batch-cleanup', 'authenticated-stop', 'sessions-absent', 'wire-fault'] as const;
const x01Facts = shape({ command: literal('init', 'check', 'probe', 'indexes', 'batch', 'help'), process: processShape,
  report: nullable(value => x01ReportShape(value)), inputScope: nullable(shape({ schemas: count, tables: count })), jsonSingleLine: bool, redaction,
  host: nullable(shape({ authenticated: bool, signalDelivered: bool, sessionsAbsent: bool, cleanupComplete: bool, protectedReads: count, customFunctionCalls: count,
    faultKind: literal('none', 'missing-after', 'rollback-root-fail'), faultApplied: bool, rootRollbackAttempts: count })),
  assertions: list(shape({ id: literal(...x01Assertions), matched: bool }), 10) });
/** Normative §12 oracle, independent of the worker/helper's result assertions. */
function checkProtocolWitnesses024(result: unknown): void {
  literal('COMMIT_ACK_LOSS_MEASURED')(field(result, 'lostAck'));
  literal('NOT_EXPOSED')(field(result, 'individualLifecycleAcks'));
  const entries = field(result, 'protocolWitnesses'); requireFact(Array.isArray(entries) && entries.length === 4);
  const ids = ['PJ04-WIRE-COMMIT-LOST-ACK', 'PJ04-WIRE-ROOT-ROLLBACK-ERROR', 'PJ04-WIRE-ROOT-ROLLBACK-UNDEFINED', 'PJ04-WIRE-CHILD-RECOVERY'];
  for (let i = 0; i < 4; i++) {
    const entry: unknown = entries[i];
    shape({ id: literal(ids[i]), targetTag: literal(i === 0 ? 'COMMIT' : 'ROLLBACK'), frameBytes: literal(i === 0 ? 12 : 14),
      targetForwardedBytes: literal(0), heldSuffixBytes: value => { count(value); requireFact(Number(value) <= 262144); }, pairId: positive,
      oldPid: positive, newPid: positive, publicPendingAtHold: literal(true), gateDeniedBeforeDrop: literal(true), pairDropCount: literal(1),
      oracleBeforeCount: literal(0), oracleHeldCount: literal(i === 0 ? 1 : 0), oracleAfterRestoreCount: literal(0),
      conflictProbe: literal(i === 0 ? 'NOT_APPLICABLE' : 'INSERT_ROLLED_BACK'),
      serverOutcome: literal(i === 0 ? 'COMMITTED' : i === 3 ? 'CHILD_ROLLED_BACK' : 'ROOT_ROLLED_BACK'),
      apiOutcome: literal(i === 0 ? 'REJECTED_COMMIT_UNKNOWN' : 'REJECTED_PRIMARY_AND_SECONDARY'), publicFulfilledCount: literal(0),
      primaryIdentity: literal(i === 0 ? 'NOT_APPLICABLE' : i === 2 ? 'UNDEFINED_PRESERVED' : 'ERROR_PRESERVED'),
      secondaryDistinct: literal(i !== 0), secondaryCount: i === 0 ? literal(0) : positive, rootCallbackCount: literal(1),
      pairsBeforeExplicitReuse: literal(1), pairsAfterExplicitReuse: literal(2),
      statsAfterFault: shape({ connections: literal(0), opening: literal(0), idle: literal(0), leased: literal(0), waiting: literal(0) }),
      nextTenantClean: literal(true), baselineRestored: literal(true), witnessClosed: literal(true), events: list(text, 10) })(entry);
    requireFact(field(entry, 'oldPid') !== field(entry, 'newPid') && equalData(field(entry, 'events'), [
      'armed', 'frame-held', 'oracle-confirmed', 'gate-denied', 'pair-dropped', 'api-rejected', 'stats-zero', 'next-tenant-clean', 'baseline-restored', 'witness-closed']));
  }
  const resources = field(result, 'resources'); literal(24)(field(resources, 'created'));
  const closed = field(resources, 'closed'); requireFact(Array.isArray(closed) && closed.length === 24);
  closed.forEach((resource: unknown, index: number) => {
    shape({ root: literal(index + 1), connections: literal(0), opening: literal(0), idle: literal(0), leased: literal(0), waiting: literal(0) })(resource);
  });
}
const facts: Readonly<Record<CaseId, Check>> = {
  'PJ04-INSTALLED': shape({ artifactSha256: hex256, physicalInventorySha256: hex256, sourceSha256: hex256, restoredSourceSha256: hex256,
    baseline: compiler, removed: compiler, repaired: compiler, process: processShape, result: value => { assertPostgresJsResult024(value); checkProtocolWitnesses024(value); }, oracleBefore: bool, oracleAfter: bool }),
  'C-ROOT-IMPORT': shape({ exports: list(text), errorCode: text, process: processShape }),
  'C-OPTIONAL-CLOSURE': shape({ physicalInventorySha256: hex256, categories: list(shape({ category: literal(...optionalCategories), packageNames: list(text), installedCount: count, resolvable: bool }), 9) }),
  'C-CONTEXT-RUNTIME': shape({ exports: list(text, 3), scenarios: list(literal(...context022Scenarios), 9), workCalls: count, authorizerCalls: count,
    deniedWorkCalls: count, emptyWorkCalls: count, closedWorkCalls: count, process: processShape, physicalInventorySha256: hex256 }),
  'C-CONTEXT-TYPES': shape({ baseline: compiler, restored: compiler, sourceSha256: hex256, restoredSourceSha256: hex256,
    negatives: list(shape({ id: literal(...context022Ids), statement: positive, removed: compiler, diagnostic }), 10), physicalInventorySha256: hex256 }),
  'C-CONTEXT-CLOSURE': shape({ entries: list(shape({ key: literal('.', './context', './drizzle', './nest', './cli', './cache', './cache/ioredis', './search', './transport', './transport/grpc', './transport/kafka', './transport/nats', './transport/bullmq', './transport/bull-classic', './transport/hot-source', './postgres-js', './postgres-js/nest'), jsFiles: positive, declarationFiles: positive, sha256: hex256 }), 17), physicalInventorySha256: hex256 }),
  'C-EXPORT-BOUNDARY': shape({ denied: list(shape({ subpath: literal(...private022Paths), code: literal('ERR_PACKAGE_PATH_NOT_EXPORTED') }), 5), process: processShape, physicalInventorySha256: hex256 }),
  'I-AUTH/CANON': shape({ missingWorkCalls: count, deniedWorkCalls: count, canonicalWorkCalls: count, canonicalIdentityMatched: bool, canonicalSettingMatched: bool, canonicalDatasetMatched: bool }),
  'I-SQL': shape({ scenarios: list(shape({ id: literal(...sqlScenarios), rowCount: count, childCount: nullable(count), datasetMatched: bool, settingMatched: nullable(bool) }), 9), role: shape({ sessionEqualsCurrent: bool, appRoleMatched: bool, superuser: bool, bypassRls: bool, memberships: count, ownsObjects: bool }) }),
  'I-TX': shape({ rootThrowRejected: bool, rootRollbackRejected: bool, primaryIdentityMatched: bool, childRollbackRejected: bool, parentContinued: bool, parentIdentityMatched: bool, sqlFailureRejected: bool, sqlState }),
  'I-REUSE': shape({ trace: list(shape({ frameId: literal('reuse-1-A', 'reuse-2-B', 'reuse-3-A'), ordinal: positive, pid: positive, rowCount: count, settingMatched: bool, datasetMatched: bool }), 3), outsideTransactionRows: count }),
  'I-CONCURRENT': shape({ events: list(value => {
    const kind = field(value, 'kind');
    if (kind === 'barrier-released') shape({ kind: literal(kind), ordinal: positive })(value);
    else if (kind === 'entered') shape({ kind: literal(kind), frameId: literal('concurrent-A', 'concurrent-B'), ordinal: positive })(value);
    else shape({ kind: literal('pid-observed', 'settled'), frameId: literal('concurrent-A', 'concurrent-B'), ordinal: positive, pid: positive })(value);
  }, 7), results: list(shape({ frameId: literal('concurrent-A', 'concurrent-B'), pid: positive, rowCount: count, settingMatched: bool, datasetMatched: bool }), 2) }),
  'I-TIMEOUT/LIMIT': shape({ timeoutRejected: bool, timeoutSqlState: sqlState, closedGetterRejected: bool, suspendedParentRejected: bool, nestingSerialMatched: bool, sqlCancellationPromised: literal(false) }),
  'I-CONTEXT': shape({ scenarios: list(shape({ id: literal(...contextScenarios), matched: bool }), 18),
    reusePids: list(positive, 6), localRollbackPids: list(positive, 3), discardPids: list(positive, 2),
    empty: shape({ acquireBefore: count, acquireAfter: count, workCalls: count, code: literal('CONTEXT_EMPTY_DENIED') }),
    resourceSql: shape({ resourceAuthorizations: count, databaseAuthorizations: count, matchedQueries: count, mismatchQueries: count, revokedQueries: count, mismatches: count, revocations: count }),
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
  'K-X01-HELP': x01Facts, 'K-X01-USAGE': x01Facts, 'K-X01-DRY-V1': x01Facts, 'K-X01-WRITE-V1': x01Facts, 'K-X01-CHECK-V1': x01Facts,
  'K-X01-DRY-V2': x01Facts, 'K-X01-WRITE-V2': x01Facts, 'K-X01-CHECK-V2': x01Facts, 'K-X01-CONFLICT': x01Facts, 'K-X01-OVERWRITE': x01Facts, 'K-X01-SYMLINK': x01Facts,
  'K-X01-DRY-UNCHANGED': x01Facts,
  'K-X01-TAMPER-HASH': x01Facts, 'K-X01-OTHER-INTENT': x01Facts, 'K-X01-PROBE-V1': x01Facts, 'K-X01-PROBE-V2': x01Facts, 'K-X01-DUPLICATES': x01Facts,
  'K-X01-INSUFFICIENT': x01Facts, 'K-X01-UNKNOWN': x01Facts, 'K-X01-MISSING-AFTER': x01Facts, 'K-X01-INDEX-PRESENT': x01Facts, 'K-X01-INDEX-ADVISORY': x01Facts,
  'K-X01-INDEX-CUSTOM': x01Facts, 'K-X01-INDEX-PARTIAL': x01Facts, 'K-X01-INDEX-INCLUDE': x01Facts, 'K-X01-MIXED-1': x01Facts, 'K-X01-MIXED-3': x01Facts,
  'K-X01-INDEX-UNSUPPORTED': x01Facts,
  'K-X01-MIXED-4': x01Facts, 'K-X01-DEADLINE': x01Facts, 'K-X01-CANCEL': x01Facts, 'K-X01-CLEANUP': x01Facts,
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
const command = shape({ ordinal: positive, id: literal('PACK', 'LIBRARY_TYPES', 'LIBRARY_BUILD', 'INSTALL', 'CI', 'TYPES_PATCH', 'CONFIG', 'TYPES', 'BUILD', 'NEGATIVE_REMOVED', 'NEGATIVE_REPAIRED', 'CONTEXT_NEGATIVE_REMOVED', 'CONTEXT_NEGATIVE_REPAIRED', 'ROOT_SMOKE', 'WORKER', 'CLI', 'AUDIT'), laneId: literal('core-only', 'nest-esm', 'example', 'cli', 'postgres-js-esm', 'library'), caseId: nullable(literal(...allIds)), sanitizedArgv: list(text, 64), cwdLabel: literal('core-only', 'nest-esm', 'example', 'cli', 'postgres-js-esm', 'root'), startedAt: observation(timestamp), endedAt: observation(timestamp), process: processShape, signalDelivery: observation(shape({ signal: literal('SIGINT', 'SIGTERM'), delivered: bool, targetPid: positive, afterSpawn: bool, afterReadiness: bool, readinessKind: literal('postgres-startup', 'postgres-authenticated') })), sanitizedOutputSha256: observation(hex256) });
const identity = shape({ schemaVersion: literal(1), package: shape({ name: text, version: text, private: literal(true), license: literal('UNLICENSED') }), artifact: shape({ basename: value => { text(value); requireFact(typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]*\.tgz$/u.test(value)); }, sha256: hex256, sha512: hex512, sri, bytes: positive }), inputsSha256: hex256, buildReceiptSha256: hex256, contentManifestSha256: hex256, files: list(shape({ path: text, bytes: count, sha256: hex256, mode: count })), packAuthoritySha256: hex256 });
const failureCode = literal('INPUT_INVALID', 'IDENTITY_MISMATCH', 'COMPILER_FAILED', 'WORK_FAILED', 'PROTOCOL_FAILED', 'ORACLE_FAILED', 'PROCESS_FAILED', 'DRAIN_FAILED', 'OWNERSHIP_FAILED', 'CLEANUP_FAILED', 'LEASE_FAILED', 'CANCELLED', 'DEADLINE');
const fixtureResource = shape({ slot: literal('legacy', 'context', 'cli-drift', 'cli-unsupported', 'cli-context-unknown'), runId,
  invocationBindingSha256: hex256, containerId: observation(hex256), networkId: observation(hex256), oracleVerified: bool, ownershipChecked: bool,
  containerAbsent: observation(bool), networkAbsent: observation(bool), cleanupAuthority: literal('closed-fixture-helper') });
const typesPatchRef = shape({ format: literal(1), commandOrdinal: positive, helperSha256: hex256, recipeSha256: literal('4e79ce32ccb5de4afe2de028276fb0b07a060848c98c3810fc35422be5a05649'), proofSha256: hex256 });
const emissionProofShape: Check = value => { record(value); shape({ scope: scopeId, admission: literal('CLEAN', 'EXACT_FOUR_WAIVER'), checkerOrdinal: positive, emitterOrdinal: positive,
  inputsBeforeSha256: hex256, inputsAfterSha256: hex256, graphSha256: hex256, configSha256: hex256,
  versions: shape({ typescript: text, drizzle: text, mysql2: text }), emitted: list(text), files: list(shape({ path: text, sha256: hex256, bytes: count })),
  retained: shape({ pathLabel: text, sha256: hex256, bytes: count }), ...(Object.hasOwn(value, 'typesPatch') ? { typesPatch: typesPatchRef } : {}) })(value); };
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
    children: shape({ spawned: count, closed: count, activeAtEnd: count, streamsOpenAtEnd: count, forcedTermination: bool }), status: outcome }), 4),
  gates: shape({ libraryG3: shape({ check: compiler, admission: literal('CLEAN', 'EXACT_FOUR_WAIVER', 'BLOCKED', 'NOT_RUN'), matchedTupleIds: list(literal(...tupleIds), 4) }),
    installedG5: list(installedGateShape, 4) }),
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
  const fields = ownFields(value);
  return `{${[...fields.keys()].sort().map(key => `${JSON.stringify(key)}:${canonical(ownField(fields, key))}`).join(',')}}`;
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

function isX01Result(value: CaseResult): value is X01Result { return x01Ids.some(id => id === value.caseId); }
// Independent frozen-contract oracle, not the producer's pass predicate.
const x01Expected = {
  'K-X01-HELP': ['help', 0, ['help-commands']],
  'K-X01-USAGE': ['init', 2, ['usage-before-effects']],
  'K-X01-DRY-V1': ['init', 0, ['dry-snapshot']], 'K-X01-DRY-V2': ['init', 0, ['dry-snapshot']],
  'K-X01-DRY-UNCHANGED': ['init', 0, ['dry-snapshot']],
  'K-X01-WRITE-V1': ['init', 0, ['golden-sql', 'canonical-manifest']], 'K-X01-WRITE-V2': ['init', 0, ['golden-sql', 'canonical-manifest']],
  'K-X01-CHECK-V1': ['check', 0, ['regenerated-pair']], 'K-X01-CHECK-V2': ['check', 0, ['regenerated-pair']],
  'K-X01-CONFLICT': ['init', 2, ['conflict-preserved']], 'K-X01-OVERWRITE': ['init', 0, ['overwrite-repaired']],
  'K-X01-SYMLINK': ['init', 2, ['symlink-preserved']], 'K-X01-TAMPER-HASH': ['check', 1, ['tamper-with-updated-hash']],
  'K-X01-OTHER-INTENT': ['check', 1, ['external-intent-mismatch']],
  'K-X01-PROBE-V1': ['probe', 0, ['equal-count-disjoint', 'multiplicity-oracle', 'missing-before-after']],
  'K-X01-PROBE-V2': ['probe', 0, ['equal-count-disjoint', 'multiplicity-oracle', 'missing-before-after']],
  'K-X01-DUPLICATES': ['probe', 4, ['multiplicity-oracle']], 'K-X01-INSUFFICIENT': ['probe', 4, ['insufficient-no-read']],
  'K-X01-UNKNOWN': ['probe', 4, ['unknown-no-read']], 'K-X01-MISSING-AFTER': ['probe', 1, ['missing-after-leak', 'sessions-absent', 'wire-fault']],
  'K-X01-INDEX-PRESENT': ['indexes', 0, ['index-leading']], 'K-X01-INDEX-ADVISORY': ['indexes', 0, ['index-advisory', 'sessions-absent']],
  'K-X01-INDEX-CUSTOM': ['indexes', 0, ['index-custom', 'sessions-absent']], 'K-X01-INDEX-PARTIAL': ['indexes', 0, ['index-partial', 'sessions-absent']],
  'K-X01-INDEX-INCLUDE': ['indexes', 0, ['index-include', 'sessions-absent']],
  'K-X01-INDEX-UNSUPPORTED': ['indexes', 4, ['index-unsupported']],
  'K-X01-MIXED-1': ['batch', 1, ['batch-complete']], 'K-X01-MIXED-3': ['batch', 3, ['batch-complete']], 'K-X01-MIXED-4': ['batch', 4, ['batch-complete']],
  'K-X01-DEADLINE': ['batch', 6, ['batch-deadline', 'authenticated-stop', 'sessions-absent']],
  'K-X01-CANCEL': ['batch', 5, ['batch-cancel', 'authenticated-stop', 'sessions-absent']],
  'K-X01-CLEANUP': ['batch', 3, ['batch-cleanup', 'authenticated-stop', 'sessions-absent', 'wire-fault']],
} as const satisfies Readonly<Record<X01CaseId, readonly [string, number, readonly string[]]>>;
function x01Array(value: unknown): readonly unknown[] { requireFact(Array.isArray(value)); return value; }
function x01Code(report: unknown, code: string): boolean { return x01Array(field(report, 'findings')).some(item => field(item, 'code') === code); }
function x01Has(report: unknown, check: string): boolean { return x01Array(field(report, 'checksExecuted')).includes(check); }
function checkPassedX01(result: X01Result): void {
  const f = observed(result.observations), [command, exit, assertions] = x01Expected[result.caseId];
  successfulProcess(f.process, exit); requireFact(f.command === command && f.redaction.checked && !f.redaction.leakDetected);
  sameSet(f.assertions.map(a => a.id), assertions); requireFact(f.assertions.every(a => a.matched));
  if (assertions.some(id => id === 'sessions-absent')) {
    requireFact(f.host !== null && f.host.authenticated && f.host.sessionsAbsent && f.host.cleanupComplete && f.host.customFunctionCalls === 0);
    // These are protocol-fault witnesses, NOT proof of physical policy leakage
    // or a failed final harness cleanup. Both real faults still require absence.
    if (result.caseId === 'K-X01-MISSING-AFTER' || result.caseId === 'K-X01-CLEANUP') {
      requireFact(f.host.faultKind === (result.caseId === 'K-X01-MISSING-AFTER' ? 'missing-after' : 'rollback-root-fail')
        && f.host.faultApplied && f.host.rootRollbackAttempts >= 1 && f.host.protectedReads === 4);
    } else requireFact(f.host.faultKind === 'none' && !f.host.faultApplied && f.host.protectedReads === 0);
    if (result.caseId === 'K-X01-CANCEL') requireFact(f.host.signalDelivered);
    else requireFact(!f.host.signalDelivered);
  } else requireFact(f.host === null);
  if (command === 'help') { requireFact(f.report === null && f.inputScope === null && !f.jsonSingleLine); return; }
  requireFact(f.report !== null && f.jsonSingleLine); x01ReportShape(f.report);
  const r = f.report, d = field(r, 'details');
  requireFact(field(r, 'schemaVersion') === 3 && field(r, 'command') === command);
  requireFact(f.inputScope !== null && equalData(field(r, 'scope'), f.inputScope));
  if (result.caseId === 'K-X01-PROBE-V1' || result.caseId === 'K-X01-DUPLICATES' || result.caseId === 'K-X01-INDEX-PRESENT') requireFact(equalData(f.inputScope, { schemas: 1, tables: 2 }));
  if (result.caseId === 'K-X01-PROBE-V2' || result.caseId === 'K-X01-UNKNOWN' || result.caseId === 'K-X01-INDEX-UNSUPPORTED') requireFact(equalData(f.inputScope, { schemas: 1, tables: 5 }));
  const limitations = x01Array(field(r, 'limitations'));
  for (const limitation of command === 'init' ? ['OFFLINE_ARTIFACTS_ONLY', 'NON_ATOMIC_FILE_PAIR'] : command === 'check' ? ['OFFLINE_ARTIFACTS_ONLY']
    : command === 'probe' ? ['KNOWN_ROWS_READ_ONLY', 'OPERATOR_AUTH_NOT_VERIFIED', 'NO_CONCURRENT_ADMIN_CHANGES'] : command === 'indexes' ? ['INDEX_ADVISORY_ONLY', 'NO_CONCURRENT_ADMIN_CHANGES'] : []) requireFact(limitations.includes(limitation));
  const status = field(r, 'status');
  requireFact(exit === 4 ? status === 'inconclusive' || status === 'unsupported'
    : status === ({ 0: 'conformant', 1: 'findings', 2: 'usage-error', 3: 'execution-error', 5: 'cancelled', 6: 'partial' })[exit]);
  if (command === 'init') {
    const states = x01Array(field(d, 'files')).map(item => field(item, 'state'));
    if (result.caseId === 'K-X01-DRY-V1' || result.caseId === 'K-X01-DRY-V2') requireFact(equalData(states, ['planned', 'planned']) && field(d, 'mode') === 'dry-run' && !x01Has(r, 'artifact-write'));
    if (result.caseId === 'K-X01-DRY-UNCHANGED') requireFact(equalData(states, ['unchanged', 'unchanged']) && field(d, 'mode') === 'dry-run' && !x01Has(r, 'artifact-write'));
    if (result.caseId === 'K-X01-WRITE-V1' || result.caseId === 'K-X01-WRITE-V2') requireFact(equalData(states, ['written', 'written']) && field(d, 'mode') === 'write' && x01Has(r, 'artifact-write'));
    if (result.caseId === 'K-X01-OVERWRITE') requireFact(equalData(states, ['written', 'unchanged']) && x01Has(r, 'artifact-write'));
    if (exit === 0) requireFact(field(d, 'cleanup') === 'complete' && x01Array(field(r, 'findings')).length === 0);
    if (result.caseId === 'K-X01-CONFLICT') requireFact(x01Code(r, 'DESTINATION_CONFLICT'));
    if (exit === 2) requireFact(!x01Has(r, 'artifact-write'));
    if (result.caseId === 'K-X01-USAGE') requireFact(equalData(field(r, 'scope'), { schemas: 0, tables: 0 }));
  }
  if (command === 'check') {
    const states = x01Array(field(d, 'artifacts')).map(item => field(item, 'state'));
    requireFact(x01Has(r, 'artifact-check'));
    if (exit === 0) requireFact(equalData(states, ['match', 'match']) && x01Array(field(r, 'findings')).length === 0);
    else requireFact(states.includes('mismatch') && x01Code(r, 'ARTIFACT_MISMATCH'));
  }
  if (command === 'probe') {
    const cases = x01Array(field(d, 'cases'));
    if (exit === 0) {
      requireFact(x01Has(r, 'probe-preflight') && cases.length === (result.caseId === 'K-X01-PROBE-V1' ? 2 : 5) && x01Array(field(r, 'findings')).length === 0);
      cases.forEach((c, i) => {
        requireFact(field(c, 'caseIndex') === i && field(c, 'tableIndex') === i && field(c, 'status') === 'conformant' && x01Array(field(c, 'findings')).length === 0);
        for (const check of ['probe-missing', 'probe-a', 'probe-b', 'probe-missing-after']) requireFact(x01Has(c, check));
      });
    } else if (result.caseId === 'K-X01-INSUFFICIENT' || result.caseId === 'K-X01-UNKNOWN') {
      requireFact(x01Code(r, 'EVIDENCE_INSUFFICIENT') || x01Code(r, 'SURFACE_UNSUPPORTED'));
      for (const check of ['probe-missing', 'probe-a', 'probe-b', 'probe-missing-after']) {
        requireFact(!x01Has(r, check)); for (const c of cases) requireFact(!x01Has(c, check));
      }
    } else if (result.caseId === 'K-X01-DUPLICATES') requireFact(x01Has(r, 'probe-a') && x01Code(r, 'PROBE_ORACLE_MISMATCH'));
    else {
      requireFact(result.caseId === 'K-X01-MISSING-AFTER' && field(r, 'summary') === 'Declared checks found drift or unsafe configuration.'
        && x01Has(r, 'probe-preflight') && x01Code(r, 'PROBE_LEAK') && cases.length === 1);
      const c = cases[0]; requireFact(field(c, 'caseIndex') === 0 && field(c, 'tableIndex') === 0 && field(c, 'status') === 'findings' && x01Code(c, 'PROBE_LEAK'));
      for (const check of ['probe-missing', 'probe-a', 'probe-b', 'probe-missing-after']) requireFact(x01Has(r, check) && x01Has(c, check));
    }
  }
  if (command === 'indexes') {
    if (result.caseId === 'K-X01-INDEX-UNSUPPORTED') { requireFact(x01Array(field(d, 'recommendations')).length === 0); return; }
    requireFact(x01Has(r, 'catalog-indexes'));
    const observations = x01Array(field(d, 'observations')), recommendations = x01Array(field(d, 'recommendations'));
    if (result.caseId === 'K-X01-INDEX-PRESENT') {
      requireFact(recommendations.length === 0);
      for (const tableIndex of [0, 1]) requireFact(observations.some(o => field(o, 'tableIndex') === tableIndex && field(o, 'bindingIndex') === 0 && field(o, 'valid') === true && field(o, 'ready') === true && field(o, 'live') === true && field(o, 'leading') === true && field(o, 'method') === 'btree' && field(o, 'partial') === false && field(o, 'expression') === false));
    } else {
      requireFact(recommendations.some(o => field(o, 'tableIndex') === 0 && field(o, 'bindingIndex') === 0));
      if (result.caseId === 'K-X01-INDEX-CUSTOM') requireFact(observations.some(o => field(o, 'method') === 'other'));
      if (result.caseId === 'K-X01-INDEX-PARTIAL') requireFact(observations.some(o => field(o, 'partial') === true));
      if (result.caseId === 'K-X01-INDEX-INCLUDE') requireFact(observations.some(o => field(o, 'leading') === false));
    }
    // Advisory never changes the RLS status into findings or executes DDL.
    requireFact(x01Array(field(r, 'findings')).length === 0);
  }
  if (command === 'batch') {
    requireFact(x01Has(r, 'batch-dispatch'));
    const targets = x01Array(field(d, 'targets'));
    const mixed = result.caseId === 'K-X01-MIXED-1' || result.caseId === 'K-X01-MIXED-3' || result.caseId === 'K-X01-MIXED-4';
    if (mixed) {
      const expected = result.caseId === 'K-X01-MIXED-1' ? [0, 1] : result.caseId === 'K-X01-MIXED-3' ? [0, 3, 4] : [0, 4];
      requireFact(field(d, 'stopReason') === 'none' && field(d, 'cleanup') === 'complete' && targets.length === expected.length);
      targets.forEach((t, i) => requireFact(field(t, 'state') === 'completed' && field(t, 'exitCode') === expected[i] && field(t, 'report') !== null));
    } else {
      requireFact(targets.length >= 3 && field(targets[0], 'state') === 'completed' && field(targets[0], 'exitCode') === 1 && x01Code(field(targets[0], 'report'), 'CATALOG_DRIFT'));
      requireFact(targets.some(t => field(t, 'state') === 'interrupted') && targets.some(t => field(t, 'state') === 'not-started'));
      if (result.caseId === 'K-X01-DEADLINE') requireFact(field(d, 'stopReason') === 'deadline' && field(d, 'cleanup') === 'complete' && x01Code(r, 'DEADLINE_EXCEEDED'));
      if (result.caseId === 'K-X01-CANCEL') requireFact(field(d, 'stopReason') === 'cancelled' && field(d, 'cleanup') === 'complete');
      if (result.caseId === 'K-X01-CLEANUP') {
        requireFact(field(r, 'summary') === 'Execution failed; no conformance result is available.' && field(d, 'cleanup') === 'failed'
          && field(d, 'stopReason') === 'deadline' && x01Code(r, 'CLEANUP_FAILED') && targets.length === 4 && field(targets[0], 'command') === 'doctor');
        const probe = targets[1], held = targets[2], queued = targets[3];
        requireFact(field(probe, 'command') === 'probe' && field(probe, 'state') === 'completed' && field(probe, 'exitCode') === 3);
        const local = field(probe, 'report'); requireFact(field(local, 'status') === 'execution-error' && field(local, 'schemaVersion') === 3);
        for (const check of ['probe-missing', 'probe-a', 'probe-b', 'probe-missing-after']) requireFact(x01Has(local, check));
        requireFact(field(held, 'command') === 'doctor' && field(held, 'state') === 'interrupted' && field(held, 'exitCode') === 5);
        requireFact(field(field(held, 'report'), 'status') === 'cancelled' && x01Code(field(held, 'report'), 'CANCELLED'));
        requireFact(field(queued, 'command') === 'indexes' && field(queued, 'state') === 'not-started' && field(queued, 'exitCode') === null && field(queued, 'report') === null);
      }
    }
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
  if (isX01Result(result)) { if (result.outcome === 'PASS') checkPassedX01(result); return; }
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
    case 'PJ04-INSTALLED': {
      const f = observed(result.observations);
      const source = postgresJsTemplates024['fixtures/consumers/postgres-js-esm/src/main.ts'];
      requireFact(f.sourceSha256 === source && f.restoredSourceSha256 === source && f.oracleBefore && f.oracleAfter);
      successfulProcess(f.process); cleanCompiler(f.baseline, 0); cleanCompiler(f.removed, 1); cleanCompiler(f.repaired, 1);
      requireFact(f.baseline.kind === 'checked' && f.baseline.diagnostics.length === 0 && f.removed.kind === 'checked' && f.repaired.kind === 'checked');
       const removed = negativeLocals(f.removed, f.baseline, 'postgres-js024'), repaired = negativeLocals(f.repaired, f.baseline, 'postgres-js024');
      requireFact(removed.length === 14 && repaired.length === 14);
      const lines = [8, 10, 36, 38, 40, 42, 44, 46, 51, 53, 55, 57, 63, 65];
      const columns = [1, 1, 5, 5, 5, 5, 5, 5, 3, 3, 3, 3, 3, 3];
      removed.forEach((item, index) => requireFact(item.code === postgresJsNegativeCodes024[index]![1]
        && item.location.kind === 'file' && item.location.fileLabel === 'consumer/src/main.ts' && item.location.line === lines[index]));
      repaired.forEach((item, index) => requireFact(item.code === 'TS2578' && item.messageSha256 === hash("Unused '@ts-expect-error' directive.")
        && item.location.kind === 'file' && item.location.fileLabel === 'consumer/src/main.ts' && item.location.line === lines[index]! - 1 && item.location.column === columns[index]));
      assertPostgresJsResult024(f.result); break;
    }
    case 'I-CONTEXT': {
      const f = observed(result.observations);
      sameSet(f.scenarios.map(s => s.id), contextScenarios); requireFact(f.scenarios.every(s => s.matched));
      requireFact(f.reusePids.length === 6 && new Set(f.reusePids).size === 1);
      requireFact(f.localRollbackPids.length === 3 && new Set(f.localRollbackPids).size === 1);
      requireFact(f.discardPids.length === 2 && f.discardPids[0] !== f.discardPids[1]);
      requireFact(f.empty.acquireBefore === f.empty.acquireAfter && f.empty.workCalls === 0 && f.empty.code === 'CONTEXT_EMPTY_DENIED');
      requireFact(f.resourceSql.resourceAuthorizations === 4 && f.resourceSql.databaseAuthorizations === 4 && f.resourceSql.matchedQueries === 2
        && f.resourceSql.mismatchQueries === 0 && f.resourceSql.revokedQueries === 0 && f.resourceSql.mismatches === 1 && f.resourceSql.revocations === 1);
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
    case 'C-CONTEXT-RUNTIME': {
      const f = observed(result.observations);
      sameSet(f.exports, ['assertContextScopeEqual', 'createContextRuntime', 'createTenantRuntime']);
      sameSet(f.scenarios, context022Scenarios); successfulProcess(f.process);
      requireFact(f.workCalls === 5 && f.authorizerCalls === 2 && f.deniedWorkCalls === 0 && f.emptyWorkCalls === 0 && f.closedWorkCalls === 0); break;
    }
    case 'C-CONTEXT-TYPES': {
      const f = observed(result.observations); cleanCompiler(f.baseline); cleanCompiler(f.restored);
      requireFact(f.baseline.kind === 'checked' && f.restored.kind === 'checked' && f.baseline.inputGraphSha256 === f.restored.inputGraphSha256);
      requireFact(f.sourceSha256 === context022SourceSha256 && f.restoredSourceSha256 === context022SourceSha256);
      sameSet(f.negatives.map(n => n.id), context022Ids);
      for (const [index, id] of context022Ids.entries()) {
        const negative = f.negatives.find(n => n.id === id); requireFact(negative !== undefined);
        const check = negative.removed; cleanCompiler(check, 1);
        requireFact(check.kind === 'checked' && f.baseline.kind === 'checked' && equalData(check.options, f.baseline.options)
          && check.diagnostics.length === 1 && equalData(check.diagnostics[0], negative.diagnostic));
        const d = negative.diagnostic;
        requireFact(d.code === context022Codes[index] && negative.statement === context022Lines[index] && d.location.kind === 'file'
          && d.location.fileLabel === 'consumer/src/main.ts' && d.location.line === negative.statement);
      }
      break;
    }
    case 'C-CONTEXT-CLOSURE': {
      const f = observed(result.observations); sameSet(f.entries.map(entry => entry.key), ['.', './context', './drizzle', './nest', './cli', './cache', './cache/ioredis', './search', './transport', './transport/grpc', './transport/kafka', './transport/nats', './transport/bullmq', './transport/bull-classic', './transport/hot-source', './postgres-js', './postgres-js/nest']); break;
    }
    case 'C-EXPORT-BOUNDARY': {
      const f = observed(result.observations); successfulProcess(f.process); sameSet(f.denied.map(entry => entry.subpath), private022Paths);
      requireFact(f.denied.every(entry => entry.code === 'ERR_PACKAGE_PATH_NOT_EXPORTED')); break;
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
function assertLaneProcesses(report: RuntimeReport, lane: LaneReport, partial = false): void {
  const commands = report.commands.filter(command => command.laneId === lane.id && ['WORKER', 'CLI', 'ROOT_SMOKE'].includes(command.id) && command.process.kind === 'started');
  const pids = new Set<number>();
  let spawned = 0, closed = 0;
  for (const command of commands) {
    const process = command.process;
    requireFact(process.kind === 'started');
    // Failed spawns have no native PID and never increment the producer's child
    // counters. A partial report preserves those failures instead of approving
    // their process as successful; each PASS case is still correlated below.
    if (partial && process.pid.kind === 'not-observed') continue;
    if (!partial) { requireFact(process.nativeExit !== null); successfulProcess(process, process.nativeExit); }
    const pid = observed(process.pid);
    positive(pid); requireFact(!pids.has(pid)); pids.add(pid); spawned++; if (process.closed) closed++;
  }
  requireFact(lane.children.spawned === spawned && lane.children.closed === closed);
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
    if (result.outcome !== 'PASS') continue;
    if (isX01Result(result)) { correlate('CLI', result.caseId, observed(result.observations).process); continue; }
    if (result.caseId === 'C-ROOT-IMPORT') correlate('ROOT_SMOKE', result.caseId, observed(result.observations).process);
    else if (result.caseId === 'C-CONTEXT-RUNTIME') correlate('ROOT_SMOKE', 'C-ROOT-IMPORT', observed(result.observations).process);
    else if (result.caseId === 'C-EXPORT-BOUNDARY') correlate('ROOT_SMOKE', 'C-ROOT-IMPORT', observed(result.observations).process);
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
function negativeLocals(value: CompilerCheck, baseline: CompilerCheck, locality: 'contracts' | 'postgres-js024' = 'contracts'): readonly import('./support/installed-consumer.js').Diagnostic[] {
  cleanCompiler(value, 1); requireFact(value.kind === 'checked' && baseline.kind === 'checked');
  // Closed normative labels, never a path supplied by the candidate/report.
  // Keep the historical synthetic contracts label and the actual compiler label.
  const labels = locality === 'postgres-js024' ? ['consumer/src/main.ts'] : ['consumer/contracts.types.ts', 'consumer/src/contracts.types.ts'];
  const local = value.diagnostics.filter(d => d.location.kind === 'file' && labels.includes(d.location.fileLabel));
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
  if (proof.scope !== 'core-only' && proof.admission === 'CLEAN') {
    const patch = proof.typesPatch; requireFact(patch !== undefined);
    typesPatchRef(patch);
    const cmd = report.commands.find(c => c.ordinal === patch.commandOrdinal);
    requireFact(cmd !== undefined && cmd.id === 'TYPES_PATCH' && cmd.laneId === proof.scope && cmd.caseId === null && cmd.ordinal < proof.checkerOrdinal);
    successfulProcess(cmd.process);
    requireFact(equalData(cmd.sanitizedArgv, ['node', '<owned>/drizzle-rc5-exact-optional-types.mjs', '--apply', '--project-root', '<owned>/' + proof.scope]));
    requireFact(gate.installCommandOrdinals.every(ordinal => ordinal < cmd.ordinal));
    const artifact = observed(report.artifactIdentity), helper = artifact.files.find(file => file.path === 'package/compat/drizzle-rc5-exact-optional-types.mjs');
    requireFact(helper !== undefined && helper.mode === 0o644 && helper.sha256 === patch.helperSha256);
  } else requireFact(proof.typesPatch === undefined);
}
function checkReport(report: RuntimeReport, expectedAuthority: PackAuthority): void {
  requireFact(report.packAuthoritySha256 === hash(canonical(expectedAuthority)) && report.inputFreezeSha256 === expectedAuthority.inputsSha256);
  const ready = report.outcome === 'LOCAL_CANDIDATE_READY_FOR_QA' || report.outcome === 'EXPERIMENTAL_READY_FOR_QA';
  sameSet(report.lanes.map(item => item.id), report.mode === 'consumer' ? ['core-only', 'nest-esm', 'cli', 'postgres-js-esm'] : ['example', 'cli']);
  sameSet(report.gates.installedG5.map(item => item.laneId), report.lanes.map(item => item.id));
  const ordinals = report.commands.map(item => item.ordinal);
  requireFact(new Set(ordinals).size === ordinals.length);
  for (let index = 1; index < ordinals.length; index += 1) requireFact((ordinals[index] ?? 0) > (ordinals[index - 1] ?? 0));
  for (const cmd of report.commands) {
    if (cmd.process.kind === 'started' && !cmd.process.spawnFailed && cmd.process.pid.kind === 'not-observed') requireFact(cmd.laneId === 'library' && cmd.process.pid.reason === 'NATIVE_PID_UNEXPOSED');
    if (cmd.signalDelivery.kind === 'observed') {
      requireFact(cmd.process.kind === 'started');
      requireFact(cmd.signalDelivery.value.targetPid === observed(cmd.process.pid));
      if (cmd.signalDelivery.value.readinessKind === 'postgres-authenticated') requireFact(cmd.id === 'CLI' && cmd.laneId === 'cli' && cmd.caseId === 'K-X01-CANCEL'
        && cmd.signalDelivery.value.delivered && cmd.signalDelivery.value.afterSpawn && cmd.signalDelivery.value.afterReadiness);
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
    for (const name of ['compat/drizzle-rc5-exact-optional-types.mjs', 'compat/drizzle-rc5-postgres-js-types.mjs']) {
      const helper = expectedAuthority.expectedMembers.find(member => member.path === 'package/' + name);
      if (helper !== undefined) requireFact(artifact.files.some(file => file.path === helper.path && file.sha256 === helper.sha256 && file.bytes === helper.bytes && file.mode === 0o644));
    }
  } else requireFact(!ready);
  const g3 = report.gates.libraryG3;
  const patchRequired = expectedAuthority.expectedMembers.some(member => member.path === 'package/compat/drizzle-rc5-exact-optional-types.mjs');
  if (patchRequired && ready) requireFact(g3.admission === 'CLEAN');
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
    const required = lane.id === 'core-only' ? [...coreIds] : lane.id === 'cli' ? [...cliIds, ...x01Ids] : lane.id === 'postgres-js-esm' ? ['PJ04-INSTALLED'] : [...programIds, ...httpIds, ...oracleIds];
    sameSet(lane.caseIds, required); sameSet(lane.caseResults.map(item => item.caseId), required);
    requireFact(equalData(lane.caseIds, lane.caseResults.map(item => item.caseId)));
    const gate = report.gates.installedG5.find(item => item.laneId === lane.id);
    requireFact(gate !== undefined && gate.installationScope === scope);
    if (lane.id === 'postgres-js-esm') for (const result of lane.caseResults) {
      if (result.caseId !== 'PJ04-INSTALLED' || result.outcome !== 'PASS') continue;
      const f = observed(result.observations);
      requireFact(f.artifactSha256 === observed(report.artifactIdentity).artifact.sha256 && equalData(f.baseline, gate.typecheck));
      requireFact(gate.typecheck.kind === 'checked' && gate.typecheck.source.kind === 'command');
      let previous = gate.typecheck.source.ordinal;
      for (const [id, check] of [['NEGATIVE_REMOVED', f.removed], ['NEGATIVE_REPAIRED', f.repaired]] as const) {
        requireFact(check.kind === 'checked' && check.source.kind === 'command');
        const cmd = report.commands.find(c => c.ordinal === (check.source.kind === 'command' ? check.source.ordinal : -1));
        requireFact(cmd !== undefined && cmd.ordinal > previous && cmd.id === id && cmd.laneId === scope && cmd.caseId === 'PJ04-INSTALLED'
          && equalData(cmd.process, check.process) && cmd.sanitizedArgv.includes('--noEmit')
          && !cmd.sanitizedArgv.some(arg => /^(?:--noCheck|--skipLibCheck|--noEmitOnError|--transpile-only)(?:=|$)/u.test(arg)));
        previous = cmd.ordinal;
      }
      const workers = report.commands.filter(c => c.id === 'WORKER' && c.laneId === scope && c.caseId === 'PJ04-INSTALLED');
      requireFact(workers.length === 1 && workers[0] !== undefined && workers[0].ordinal > previous && equalData(workers[0].process, f.process));
      const programRefs = report.retainedArtifacts.filter(a => a.pathLabel === 'retained/postgres-js-esm-protocol-program024.json');
      requireFact(programRefs.length === 1 && programRefs[0] !== undefined && programRefs[0].kind === 'lane-result'
        && programRefs[0].sha256.kind === 'observed' && programRefs[0].bytes.kind === 'observed' && programRefs[0].bytes.value > 0);
    }
    if (lane.id === 'core-only') {
      const physical = lane.caseResults.find(result => result.caseId === 'C-OPTIONAL-CLOSURE');
      const physicalHash = physical?.observations.kind === 'observed' ? physical.observations.value.physicalInventorySha256 : undefined;
      for (const result of lane.caseResults) {
        if (result.outcome !== 'PASS') continue;
        if (result.caseId === 'C-CONTEXT-RUNTIME' || result.caseId === 'C-CONTEXT-TYPES' || result.caseId === 'C-CONTEXT-CLOSURE' || result.caseId === 'C-EXPORT-BOUNDARY') {
          requireFact(result.observations.kind === 'observed');
          requireFact(physicalHash !== undefined && result.observations.value.physicalInventorySha256 === physicalHash);
        }
        if (result.caseId !== 'C-CONTEXT-TYPES') continue;
        const f = observed(result.observations); requireFact(equalData(f.baseline, gate.typecheck));
        const checks = [f.restored, ...f.negatives.map(n => n.removed)];
        const ordinals: number[] = [];
        for (const [index, check] of checks.entries()) {
          requireFact(check.kind === 'checked' && check.source.kind === 'command');
          const ordinal = check.source.ordinal, command = report.commands.find(c => c.ordinal === ordinal);
          requireFact(command !== undefined && command.laneId === 'core-only' && command.caseId === 'C-CONTEXT-TYPES'
            && command.id === (index === 0 ? 'CONTEXT_NEGATIVE_REPAIRED' : 'CONTEXT_NEGATIVE_REMOVED')
            && equalData(command.process, check.process) && command.sanitizedArgv.includes('--noEmit')
            && !command.sanitizedArgv.some(arg => /^(?:--noCheck|--skipLibCheck|--noEmitOnError)(?:=|$)/u.test(arg)));
          ordinals.push(ordinal);
        }
        requireFact(new Set(ordinals).size === 11 && f.restored.kind === 'checked' && f.restored.source.kind === 'command');
        const restoredOrdinal = f.restored.source.ordinal;
        requireFact(f.negatives.every(n => n.removed.kind === 'checked' && n.removed.source.kind === 'command' && n.removed.source.ordinal < restoredOrdinal));
      }
    }
    if (gate.typecheck.kind === 'checked') {
      requireFact(gate.typecheck.process.kind === 'started' && observed(lane.compilerExit) === gate.typecheck.process.nativeExit && equalData(lane.diagnostics, gate.typecheck.diagnostics));
    } else requireFact(lane.compilerExit.kind === 'not-observed' && lane.diagnostics.length === 0);
    if (gate.status === 'PASS' || gate.status === 'EXACT_FOUR_WAIVER') {
      const waived = gate.status === 'EXACT_FOUR_WAIVER';
      if (waived) { requireFact(scope !== 'core-only' && gate.emission !== undefined); checkFour(gate.typecheck); checkFour(gate.build, true); }
      else { cleanCompiler(gate.typecheck); cleanCompiler(gate.build); }
      if (patchRequired) requireFact(!waived && gate.emission !== undefined);
      if (patchRequired && scope !== 'core-only') requireFact(gate.emission !== undefined && gate.emission.typesPatch !== undefined);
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
    // Partial failures or historical gaps cannot disable process correlation
    // for cases reported PASS. Never fabricate a process for absent evidence.
    if (lane.id === 'cli' && !ready && lane.status !== 'PASS' && lane.caseResults.some(result => result.outcome === 'PASS')) assertLaneProcesses(report, lane, true);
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
      if (result.caseId === 'K-X01-CANCEL' && result.outcome === 'PASS') {
        const f = observed(result.observations);
        const commands = report.commands.filter(cmd => cmd.id === 'CLI' && cmd.caseId === 'K-X01-CANCEL' && cmd.laneId === 'cli');
        requireFact(commands.length === 1 && commands[0] !== undefined && f.process.kind === 'started');
        const cmd = commands[0], delivery = observed(cmd.signalDelivery);
        requireFact(delivery.signal === 'SIGINT' && delivery.delivered && delivery.afterSpawn && delivery.afterReadiness && delivery.readinessKind === 'postgres-authenticated'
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
// Independent normative oracle: design020 §1. Never imported from the producer or
// learned from a helper receipt, TAR member, or mutable installation.
const patchOracle = [
  ['pg-core/policies.d.ts', 1163, 1223, 'adbdec0762f170c76bd0e9576f71efae58a32082906a318e98e55e03959868e1', '7ef72c8dea30a944d4d61cf7890feb428f373fc7044d91ce50e81fd73de3cd93'],
  ['pg-core/policies.d.cts', 1168, 1228, 'bbede913c042479b1fde32f3aba21293241d86b2cc1f1ed05b918702dc9f9546', '0ee827b9716e234bcb3141e4e58490c94d840b2b2de3742c1c7fc4a1b6ebf71b'],
  ['pg-core/roles.d.ts', 714, 750, 'be087003112f00fe86879f7692c3d6b3aa84b9ed4436c981d4b8413f8d382967', '4a530d44ecbe7fc7f530f3a65dc81447de03320856cab932bcbf5291904a5831'],
  ['pg-core/roles.d.cts', 716, 752, 'e5f0a99a56d9b7086498fb392716f69582bfff6d85053106d27f27af856e8c46', '9e786c0b96a544828fd55e36b0ca51ecf7ae2309a7c152fc34b1186c5dfdc0c4'],
  ['cockroach-core/policies.d.ts', 1314, 1374, '6ba1f687798b873da1275f44f7a1ee6f040a0cab3a68b1984eb3cffec56ab004', 'b87fb922a2de9238457d0ebcd40e69a1dbe0cb08853edbd5a9626d3db60d8edb'],
  ['cockroach-core/policies.d.cts', 1319, 1379, '5ac56fdcdd9b5eb87b8bcc5f2126e50dec0e7e976caf1b1b6a07a49b83587e3b', 'f484fd1b3dc3d8d55370f21644fcb10c9e4c63e8c816bed9b5fece5a1a4f2ad1'],
  ['cockroach-core/roles.d.ts', 739, 763, '59d610e7c49bb527008cba3a4f00d654949557f349c3904e240e6c1707b657cf', 'a0b7169e58e9bd91c9156fd6264f9213465c1b590d3aa7dcf73557734ee97bec'],
  ['cockroach-core/roles.d.cts', 741, 765, 'e599ca07603f43c4aec71462b67d7c3e7de033563f51737ef5fe450a3007109f', '44ec740193419a8688ef9f73f839b2fee0e3b578b91adeac8ae78a655d4273ed'],
] as const;
const patchWitnessOracle = [
  ['pg-core/policies.js', 'd5e32b4c7437789a3cdbc166e3f532dd367060f22a94c9bd3ca69d246d9b297b'],
  ['pg-core/policies.cjs', '230f68e271639226006604ef825c064d02b08318d84dd42762cf5a99a8b0dae1'],
  ['pg-core/roles.js', 'e0a035f558110ffb46df8558f036927dec1c02f19b81137e651b08da79302e4f'],
  ['pg-core/roles.cjs', '71a2196d7db63f168f4052e498af3dab9aa7e8aa286897a324d68781d1cccd44'],
  ['cockroach-core/policies.js', '4ac7ff50b489a42d6abb0b7ec990f9d0f44615a449141764cfbdf072d5ef5eaf'],
  ['cockroach-core/policies.cjs', 'fb76486bfc0e678b75a800bea2175ebfe4788c6b493a1f6ab970ef97259d77c5'],
  ['cockroach-core/roles.js', 'bf768d93a37e83b52b25f539cf432f539910a1ca35e1e1d22d56fc5313c44cdf'],
  ['cockroach-core/roles.cjs', '21b34ef85de41bb222c5f4a2082ba3488100a037e716cce98cc5061bbe79726e'],
] as const;
const patchHelperInput = 'node_modules/@rls-drizzle/tenancy-internal/compat/drizzle-rc5-exact-optional-types.mjs';
/** Private independent seam for retained/resealed offline counterproofs. */
export function checkRetainedTypesPatch(value: unknown, proof: InstalledEmissionProof, report: RuntimeReport, compilerInputs: unknown): void {
  emissionProofShape(proof); record(report);
  observation(identity)(field(report, 'artifactIdentity')); list(command)(field(report, 'commands'));
  const ref = proof.typesPatch; requireFact(ref !== undefined && proof.admission === 'CLEAN' && proof.scope !== 'core-only');
  typesPatchRef(ref);
  const helperMember = observed(report.artifactIdentity).files.find(file => file.path === 'package/compat/drizzle-rc5-exact-optional-types.mjs');
  requireFact(helperMember !== undefined && helperMember.sha256 === ref.helperSha256 && helperMember.mode === 0o644);
  shape({ format: literal(1), runId, invocationBindingSha256: hex256, artifactSha256: hex256, scope: scopeId, commandOrdinal: positive,
    helperUtf8: value => requireFact(typeof value === 'string' && Buffer.byteLength(value) <= 1048576), helperSha256: hex256, recipeSha256: hex256,
    stdout: value => requireFact(typeof value === 'string' && Buffer.byteLength(value) <= 1048576), stderr: literal(''), nativeExit: literal(0),
    before: record, after: record })(value);
  requireFact(hash(canonical(value)) === ref.proofSha256 && field(value, 'runId') === report.runId
    && field(value, 'invocationBindingSha256') === report.invocationBindingSha256 && field(value, 'artifactSha256') === observed(report.artifactIdentity).artifact.sha256
    && field(value, 'scope') === proof.scope && field(value, 'commandOrdinal') === ref.commandOrdinal);
  const source = field(value, 'helperUtf8'); requireFact(typeof source === 'string' && hash(source) === ref.helperSha256 && field(value, 'helperSha256') === ref.helperSha256);
  const recipeMatch = /\/\* RECIPE-BEGIN \*\/ ([\s\S]*?) \/\* RECIPE-END \*\//u.exec(source);
  requireFact(recipeMatch?.[1] !== undefined);
  const recipe = parseJson(recipeMatch[1]);
  requireFact(hash(canonical(recipe)) === '4e79ce32ccb5de4afe2de028276fb0b07a060848c98c3810fc35422be5a05649' && field(value, 'recipeSha256') === ref.recipeSha256);
  const inputs = ownFields(compilerInputs);
  requireFact(ownField(inputs, patchHelperInput) === ref.helperSha256);
  const snapshots = [field(value, 'before'), field(value, 'after')];
  const fulls: ReadonlyMap<string, unknown>[] = [], controls: ReadonlyMap<string, unknown>[] = [];
  for (const [index, snapshot] of snapshots.entries()) {
    shape({ files: list(record, 8), runtimeWitnesses: list(record, 8), full: record, control: record, controlUtf8: record })(snapshot);
    const files = field(snapshot, 'files'), witnesses = field(snapshot, 'runtimeWitnesses');
    requireFact(Array.isArray(files) && files.length === 8 && Array.isArray(witnesses) && witnesses.length === 8);
    const full = ownFields(field(snapshot, 'full')), control = ownFields(field(snapshot, 'control'));
    fulls.push(full); controls.push(control);
    requireFact(full.size > 8 && full.size <= 20000);
    for (const [i, [name, beforeBytes, afterBytes, pre, post]] of patchOracle.entries()) {
      const file = files[i]; shape({ path: literal(name), utf8: value => requireFact(typeof value === 'string' && Buffer.byteLength(value) <= 1048576), sha256: literal(index === 0 ? pre : post), bytes: literal(index === 0 ? beforeBytes : afterBytes) })(file);
      const raw = field(file, 'utf8'); requireFact(typeof raw === 'string' && hash(raw) === (index === 0 ? pre : post) && Buffer.byteLength(raw) === (index === 0 ? beforeBytes : afterBytes));
      requireFact(ownField(full, name) === (index === 0 ? pre : post) && ownField(inputs, 'node_modules/drizzle-orm/' + name) === post);
    }
    for (const [i, [name, digest]] of patchWitnessOracle.entries()) {
      const witness = witnesses[i]; shape({ path: literal(name), utf8: value => requireFact(typeof value === 'string' && Buffer.byteLength(value) <= 1048576), sha256: literal(digest) })(witness);
      const raw = field(witness, 'utf8'); requireFact(typeof raw === 'string' && hash(raw) === digest && ownField(full, name) === digest
        && ownField(inputs, 'node_modules/drizzle-orm/' + name) === digest);
    }
    sameSet([...control.keys()], ['package.json', 'package-lock.json', 'node_modules/drizzle-orm/package.json']);
    const rawControl = ownFields(field(snapshot, 'controlUtf8')); sameSet([...rawControl.keys()], [...control.keys()]);
    for (const [name, digest] of control) {
      const raw = ownField(rawControl, name); requireFact(typeof raw === 'string' && Buffer.byteLength(raw) <= 1048576 && hash(raw) === digest);
      hex256(digest); requireFact(ownField(inputs, name) === digest);
    }
    const orm = parseJson(String(ownField(rawControl, 'node_modules/drizzle-orm/package.json')));
    requireFact(field(orm, 'name') === 'drizzle-orm' && field(orm, 'version') === '1.0.0-rc.5');
    const lock = parseJson(String(ownField(rawControl, 'package-lock.json'))), packages = ownFields(field(lock, 'packages'));
    requireFact(field(lock, 'lockfileVersion') === 3 && [...packages.keys()].filter(name => /(^|\/)node_modules\/drizzle-orm$/u.test(name)).length === 1);
    const upstream = ownField(packages, 'node_modules/drizzle-orm'); record(upstream);
    requireFact(field(upstream, 'version') === '1.0.0-rc.5' && upstream.link !== true
      && field(upstream, 'resolved') === 'https://registry.npmjs.org/drizzle-orm/-/drizzle-orm-1.0.0-rc.5.tgz'
      && field(upstream, 'integrity') === 'sha512-7BMYTsAZbQ9DcQCtLG4G202Hq6nc/e8o1EBKN6nBweRI8EGPFe/VdyvWQCsU9fuZSiRjNpELolUSi//JFBq+lw==');
  }
  const before = fulls[0], after = fulls[1]; requireFact(before !== undefined && after !== undefined);
  for (const [name, digest] of [
    ['singlestore/driver.d.ts', 'dea36fda5419b27976bb16f3517ee287d7bbc2d6cf0506c702651507b9bd62b0'],
    ['singlestore/session.d.ts', 'c1a3ddb0ae534c79bc237da49938977217676beb27e66580d57045f184ea1699'],
  ] as const) requireFact(ownField(before, name) === digest && ownField(after, name) === digest);
  requireFact(before.size === after.size && [...before.keys()].every(name => after.has(name)));
  const allowed = new Set<string>(patchOracle.map(([name]) => name));
  for (const [name, digest] of before) {
    requireFact(!isAbsolute(name) && !name.includes('\\') && !name.split('/').some(p => !p || p === '.' || p === '..'));
    hex256(digest); hex256(ownField(after, name));
    if (!allowed.has(name)) requireFact(digest === ownField(after, name));
    requireFact(ownField(inputs, 'node_modules/drizzle-orm/' + name) === ownField(after, name));
  }
  requireFact(equalData(Object.fromEntries(controls[0] ?? []), Object.fromEntries(controls[1] ?? [])));
  // Complete dependency snapshot, not just the sixteen convenient witnesses.
  const physicalNames = new Set([...inputs.keys()].filter(name => name.startsWith('node_modules/drizzle-orm/')).map(name => name.slice('node_modules/drizzle-orm/'.length)));
  requireFact(physicalNames.size === after.size && [...after.keys()].every(name => physicalNames.has(name)));
  const stdout = field(value, 'stdout'); requireFact(typeof stdout === 'string' && stdout.endsWith('\n') && stdout.split('\n').length === 2 && !stdout.includes('\u001b'));
  const receipt = parseJson(stdout);
  shape({ format: literal(1), recipeId: literal('drizzle-rc5-eopt-v1'), recipeSha256: literal(ref.recipeSha256), helperSha256: literal(ref.helperSha256),
    packageIdentity: shape({ name: literal('drizzle-orm'), version: literal('1.0.0-rc.5'), resolved: literal('https://registry.npmjs.org/drizzle-orm/-/drizzle-orm-1.0.0-rc.5.tgz'), integrity: literal('sha512-7BMYTsAZbQ9DcQCtLG4G202Hq6nc/e8o1EBKN6nBweRI8EGPFe/VdyvWQCsU9fuZSiRjNpELolUSi//JFBq+lw==') }),
    stateBefore: literal('PRISTINE'), stateAfter: literal('PATCHED'), action: literal('applied'), files: list(record, 8), runtimeWitnesses: list(record, 8), cleanupComplete: literal(true) })(receipt);
  requireFact(equalData(field(receipt, 'files'), patchOracle.map(([name, beforeBytes, afterBytes, beforeSha256, afterSha256]) => ({ path: name, beforeBytes, afterBytes, beforeSha256, afterSha256 })))
    && equalData(field(receipt, 'runtimeWitnesses'), patchWitnessOracle.map(([path, sha256]) => ({ path, sha256 }))));
  const patchCommand = report.commands.find(c => c.ordinal === ref.commandOrdinal);
  requireFact(patchCommand !== undefined && patchCommand.id === 'TYPES_PATCH' && patchCommand.laneId === proof.scope && patchCommand.ordinal < proof.checkerOrdinal);
  successfulProcess(patchCommand.process);
  requireFact(observed(patchCommand.sanitizedOutputSha256) === hash(stdout + '\n'));
}
/** Independent022 oracle and complete snapshots, including composition order with020. */
export function checkRetainedPostgresJsPatch024(value: unknown, proof: InstalledEmissionProof, report: RuntimeReport, compilerInputs: unknown, patch020: unknown): void {
  requireFact(proof.scope === 'postgres-js-esm' && proof.typesPatch !== undefined);
  const receiptStdout: Check = raw => {
    // Same8MiB ceiling as the installed command collector (stdout+stderr).
    // Validate transport bytes, not JSON escape spellings; schema checks below
    // still validate decoded keys/values against the closed receipt contract.
    requireFact(typeof raw === 'string' && Buffer.byteLength(raw) <= 8 * 1024 * 1024
      && raw.startsWith('{') && raw.endsWith('}\n'));
    for (let index = 0; index < raw.length - 1; index += 1) {
      const code = raw.charCodeAt(index);
      requireFact(code > 0x1f && (code < 0x7f || code > 0x9f));
    }
  };
  shape({ format: literal(1), lane: literal('postgres-js-esm'), artifactSha256: hex256, commandOrdinal: positive,
    helperSha256: hex256, recipeSha256: literal(postgresJsTypesRecipeSha256), stdout: receiptStdout, before: record, after: record })(value);
  const helper = observed(report.artifactIdentity).files.find(file => file.path === 'package/compat/drizzle-rc5-postgres-js-types.mjs');
  requireFact(helper !== undefined && helper.mode === 0o644 && helper.sha256 === field(value, 'helperSha256')
    && field(value, 'artifactSha256') === observed(report.artifactIdentity).artifact.sha256);
  const inputs = ownFields(compilerInputs), before = ownFields(field(value, 'before')), after = ownFields(field(value, 'after'));
  requireFact(before.size === after.size && before.size > 2 && [...before.keys()].every(name => after.has(name)));
  const changes = new Map(postgresJsTypesRecipe.files.map(file => ['node_modules/drizzle-orm/' + file.path, file]));
  const composed = ownFields(field(field(patch020, 'before'), 'full'));
  for (const [name, digest] of before) {
    hex256(digest); const file = changes.get(name);
    if (file !== undefined) requireFact(digest === file.beforeSha256 && ownField(after, name) === file.afterSha256);
    else requireFact(digest === ownField(after, name));
    if (name.startsWith('node_modules/drizzle-orm/')) requireFact(ownField(after, name) === ownField(composed, name.slice('node_modules/drizzle-orm/'.length)));
    else requireFact(ownField(after, name) === ownField(inputs, name));
  }
  for (const file of postgresJsTypesRecipe.files) requireFact(ownField(before, 'node_modules/drizzle-orm/' + file.path) === file.beforeSha256
    && ownField(inputs, 'node_modules/drizzle-orm/' + file.path) === file.afterSha256);
  for (const file of postgresJsTypesRecipe.runtimeWitnesses) requireFact(ownField(before, 'node_modules/drizzle-orm/' + file.path) === file.sha256);
  requireFact(ownField(inputs, 'node_modules/@rls-drizzle/tenancy-internal/compat/drizzle-rc5-postgres-js-types.mjs') === helper.sha256);
  const stdout = field(value, 'stdout'); requireFact(typeof stdout === 'string' && stdout.endsWith('\n') && stdout.split('\n').length === 2);
  const receipt = parseJson(stdout), driver = { name: 'postgres', version: '4.1.0', resolved: 'https://registry.npmjs.org/postgres/-/postgres-4.1.0.tgz',
    integrity: 'sha512-s+0WH67YAyLdBQUb6XczbziBhY+C9uiQsg9S8R5RHdZhk6sdyK6202E+T2tXpiInSEEjDLRSJ3OpYBe3PN6MsQ==' };
  shape({ format: literal(1), recipeId: literal(postgresJsTypesRecipe.id), recipeSha256: literal(postgresJsTypesRecipeSha256), helperSha256: literal(helper.sha256),
    packageIdentity: record, driverPresence: literal('EXACT'), driverIdentity: record, stateBefore: literal('PRISTINE'), stateAfter: literal('PATCHED'),
    action: literal('applied'), files: list(record, 2), runtimeWitnesses: list(record, 8), cleanupComplete: literal(true) })(receipt);
  requireFact(equalData(field(receipt, 'driverIdentity'), driver)
    && equalData(field(receipt, 'packageIdentity'), { name: postgresJsTypesRecipe.packageName, version: postgresJsTypesRecipe.version, resolved: postgresJsTypesRecipe.resolved, integrity: postgresJsTypesRecipe.integrity })
    && equalData(field(receipt, 'files'), postgresJsTypesRecipe.files.map(({ path, beforeBytes, afterBytes, beforeSha256, afterSha256 }) => ({ path, beforeBytes, afterBytes, beforeSha256, afterSha256 })))
    && equalData(field(receipt, 'runtimeWitnesses'), postgresJsTypesRecipe.runtimeWitnesses));
  const controls = field(field(patch020, 'before'), 'controlUtf8');
  const lockText = field(controls, 'package-lock.json'); requireFact(typeof lockText === 'string');
  const packages = ownFields(field(parseJson(lockText), 'packages'));
  requireFact([...packages.keys()].filter(name => /(^|\/)node_modules\/postgres$/u.test(name)).length === 1);
  const lockedDriver = ownField(packages, 'node_modules/postgres'); record(lockedDriver);
  requireFact(lockedDriver.link !== true && field(lockedDriver, 'version') === driver.version
    && field(lockedDriver, 'resolved') === driver.resolved && field(lockedDriver, 'integrity') === driver.integrity);
  const patch = report.commands.find(c => c.ordinal === field(value, 'commandOrdinal'));
  requireFact(patch !== undefined && patch.id === 'TYPES_PATCH' && patch.laneId === proof.scope && patch.caseId === null
    && patch.ordinal < proof.typesPatch.commandOrdinal && patch.sanitizedArgv.some(arg => arg.endsWith('/drizzle-rc5-postgres-js-types.mjs'))
    && patch.sanitizedArgv.includes('--apply') && patch.sanitizedArgv.includes('--project-root'));
  successfulProcess(patch.process); requireFact(observed(patch.sanitizedOutputSha256) === hash(stdout + '\n'));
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
    const before = field(body, 'inputsBefore'), after = field(body, 'inputsAfter');
    const beforeFields = ownFields(before), afterFields = ownFields(after);
    requireFact(equalData(Object.fromEntries(beforeFields), Object.fromEntries(afterFields))
      && hash(canonical(before)) === proof.inputsBeforeSha256 && hash(canonical(after)) === proof.inputsAfterSha256);
    if (proof.scope !== 'core-only' && proof.admission === 'CLEAN') checkRetainedTypesPatch(field(body, 'typesPatchProof'), proof, report, before);
    else requireFact(!Object.hasOwn(body, 'typesPatchProof') && proof.typesPatch === undefined);
    if (proof.scope === 'postgres-js-esm') {
      const label = 'retained/postgres-js-esm-types022-apply.json';
      const refs = report.retainedArtifacts.filter(item => item.pathLabel === label);
      requireFact(refs.length === 1 && refs[0] !== undefined);
      const patch = readBoundFile(join(retainedDirectory, label.slice('retained/'.length)), 32 * 1024 * 1024);
      requireFact(observed(refs[0].sha256) === patch.identity.sha256 && observed(refs[0].bytes) === patch.bytes.length);
      checkRetainedPostgresJsPatch024(parseJson(utf8(patch.bytes)), proof, report, before, field(body, 'typesPatchProof'));
      const programLabel = 'retained/postgres-js-esm-protocol-program024.json';
      const programRef = report.retainedArtifacts.find(item => item.pathLabel === programLabel);
      requireFact(programRef !== undefined);
      const programRead = readBoundFile(join(retainedDirectory, programLabel.slice('retained/'.length)), 16384);
      requireFact(observed(programRef.sha256) === programRead.identity.sha256 && observed(programRef.bytes) === programRead.bytes.length);
      const program = parseJson(utf8(programRead.bytes));
      shape({ format: literal(1), artifactSha256: literal(observed(report.artifactIdentity).artifact.sha256), workerCommandOrdinal: positive,
        helperSha256: hex256, programSha256: hex256 })(program);
      const worker = report.commands.find(c => c.ordinal === field(program, 'workerCommandOrdinal'));
      requireFact(worker !== undefined && worker.id === 'WORKER' && worker.laneId === 'postgres-js-esm' && worker.caseId === 'PJ04-INSTALLED');
    }
    const copiedFields = ownFields(field(body, 'copiedInputs'));
    requireFact(equalData(Object.fromEntries([...copiedFields].filter(([name]) => name.startsWith('src/'))), Object.fromEntries([...beforeFields].filter(([name]) => name.startsWith('src/')))));
    requireFact(ownField(beforeFields, 'node_modules/@typescript/typescript-' + process.platform + '-' + process.arch + '/lib/tsc') === expectedNativeSha256);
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
    if (proof.scope === 'nest-esm') requireFact(ownField(beforeFields, 'src/contracts.types.ts') === contractsTypesFinalSha256 && graph.includes('src/contracts.types.ts'));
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
    ] as const) requireFact(ownField(beforeFields, 'node_modules/drizzle-orm/' + name) === digest);
    const graphPairs: [string, string][] = graph.map((name: unknown): [string, string] => {
      text(name); requireFact(typeof name === 'string' && !isAbsolute(name) && !name.split('/').includes('..'));
      const digest = ownField(beforeFields, name); hex256(digest); requireFact(typeof digest === 'string'); return [name, digest];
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
    sameSet(sourceRoots, [...beforeFields.keys()].filter(name => name.startsWith('src/') && name.endsWith('.ts')));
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
