// Private test infrastructure. Never distributed or imported by library entrypoints.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';
import { spawn } from 'node:child_process';
import { spawnSync } from 'node:child_process';
import { request as httpRequest } from 'node:http';
import { createRequire, isBuiltin } from 'node:module';
import { createServer } from 'node:net';
import { PostgresFixture, localDocker, signalScope, rlsBaseline } from './postgres-harness.js';
import type { PrivateEndpoint, RlsRow } from './postgres-harness.js';
import { installedX01Offline, installedX01Connected, installedX01Negative, installedX01Scenarios, x01CaseIds, isX01CaseId } from './cli-x01-installed.js';
import { createCliX01ScenarioHost } from './rls-fixture.js';
import type { X01CaseId, X01Facts, X01Ports, X01Result } from './cli-x01-installed.js';
import { supportedSubpaths, privateSubpaths } from './supported-subpaths.js';
import { inspectPostgresJsTypesRecipe, postgresJsTypesMember, postgresJsTypesRecipeSha256 } from './postgres-js-types-recipe.js';
import { contextCoreCaseIds, context022Negatives, decodeInstalledContext022, installedContextNegatives022, inspectInstalledClosures022 } from './context-runtime-installed.js';
import type { ContextCoreCaseId, ContextCoreFacts022 } from './context-runtime-installed.js';
import { assertPostgresJsResult024, inspectDriverAbsence024, postgresJsTemplates024, postgresJsNegativeCodes024, postgresJsInstalledProgram024 } from './postgres-js-adapter-installed.js';
import type { PostgresJsInstalledFacts024 } from './postgres-js-adapter-installed.js';
import { pinnedNode, pinnedNpm } from './host-profile.js';
import { PostgresJsAdapterDocker } from './postgres-js-adapter-cases.js';

export type FileIdentity = Readonly<{ dev: string; ino: string }>;
export type CreatedDirectory = FileIdentity & Readonly<{ path: string }>;
export type CreatedFile = CreatedDirectory & Readonly<{ sha256: string }>;
export type ExpectedMember = Readonly<{ path: string; sha256: string; bytes: number; mode: 420 | 493;
  required: boolean; origin: Readonly<{ kind: 'build' | 'package-input' | 'workspace-auto-doc'; source: string }> }>;
export type PackAuthority = Readonly<{ format: 1; inputsSha256: string; buildReceiptSha256: string;
  compilerIdentity: string; buildFiles: Readonly<Record<string, string>>; packageJsonUtf8: string;
  expectedMembers: readonly ExpectedMember[] }>;
export type LaunchProof = Readonly<{ format: 1; invocationId: string; runId: string; mode: 'consumer' | 'example';
  runRoot: CreatedDirectory; controlRoot: CreatedDirectory; authorityFile: CreatedFile; invocationBindingSha256: string }>;
export type LaunchAuthority = Readonly<{ format: 1; invocationId: string; runId: string; mode: 'consumer' | 'example';
  runRoot: CreatedDirectory; transient: CreatedDirectory; retained: CreatedDirectory; marker: CreatedFile;
  packageRoot: CreatedDirectory; leaseDirectory: CreatedDirectory; leaseOwner: CreatedFile;
  leaseBindingSha256: string; packAuthority: PackAuthority; packAuthoritySha256: string; artifactPath: string | null }>;
export type LaunchObservation = Readonly<{ authority: unknown; authorityFile: CreatedFile; controlRoot: CreatedDirectory;
  runRoot: CreatedDirectory; transient: CreatedDirectory; retained: CreatedDirectory; marker: CreatedFile; markerUtf8: string;
  packageRoot: CreatedDirectory; leaseDirectory: CreatedDirectory; leaseOwner: CreatedFile; cancelled: boolean }>;
export type ValidatedLaneRequest = Readonly<{ authorized: true; mode: 'consumer' | 'example'; runDir: string;
  artifactPath: string | null; runId: string; invocationBindingSha256: string; packAuthoritySha256: string;
  authority: LaunchAuthority; launchProof: LaunchProof }>;
export type InspectContext = Readonly<{ authority: PackAuthority; npmPackRecord: unknown }>;

export type LaneId = 'core-only' | 'nest-esm' | 'example' | 'cli' | 'postgres-js-esm';
export type InstallScope = Exclude<LaneId, 'cli'>;
export type NotObservedReason = 'NOT_STARTED' | 'G5_BLOCKED' | 'UPSTREAM_BLOCKED' | 'CANCELLED' | 'DEADLINE' | 'SPAWN_FAILED' | 'PROCESS_FAILED' | 'OUTPUT_LIMIT' | 'PARSE_FAILED' | 'NOT_APPLICABLE' | 'OUTER_RUNTIME_ACTIVE' | 'ORACLE_REJECTED' | 'NO_RESPONSE' | 'NATIVE_PID_UNEXPOSED';
export type Observation<T> = Readonly<{ kind: 'observed'; value: T }> | Readonly<{ kind: 'not-observed'; reason: NotObservedReason }>;
export type CaseOutcome = 'PASS' | 'FAIL' | 'BLOCKED' | 'INCONCLUSIVE' | 'NOT_RUN' | 'NOT_APPLICABLE';
export type Signal = 'SIGINT' | 'SIGTERM' | 'SIGKILL' | 'SIGHUP' | 'SIGABRT' | 'SIGBUS' | 'SIGFPE' | 'SIGILL' | 'SIGPIPE' | 'SIGSEGV' | 'OTHER';
export type ProcessObservation = Readonly<{ kind: 'not-run'; reason: NotObservedReason }> | Readonly<{ kind: 'started'; pid: Observation<number>; nativeExit: number | null; signal: Signal | null; closed: boolean; spawnFailed: boolean; deadlineHit: boolean; outputLimitHit: boolean }>;
export type CommandId = 'PACK' | 'LIBRARY_TYPES' | 'LIBRARY_BUILD' | 'INSTALL' | 'CI' | 'TYPES_PATCH' | 'CONFIG' | 'TYPES' | 'BUILD' | 'NEGATIVE_REMOVED' | 'NEGATIVE_REPAIRED' | 'CONTEXT_NEGATIVE_REMOVED' | 'CONTEXT_NEGATIVE_REPAIRED' | 'ROOT_SMOKE' | 'WORKER' | 'CLI' | 'AUDIT';
export interface CommandEvidence { readonly ordinal: number; readonly id: CommandId; readonly laneId: LaneId | 'library'; readonly caseId: CaseId | null; readonly sanitizedArgv: readonly string[]; readonly cwdLabel: LaneId | 'root'; readonly startedAt: Observation<string>; readonly endedAt: Observation<string>; readonly process: ProcessObservation; readonly signalDelivery: Observation<Readonly<{ signal: 'SIGINT' | 'SIGTERM'; delivered: boolean; targetPid: number; afterSpawn: boolean; afterReadiness: boolean; readinessKind: 'postgres-startup' | 'postgres-authenticated' }>>; readonly sanitizedOutputSha256: Observation<string>; }
export type Diagnostic = Readonly<{ code: `TS${number}`; location: Readonly<{ kind: 'file'; fileLabel: string; line: number; column: number }> | Readonly<{ kind: 'global' }>; messageSha256: string }>;
export interface StrictOptions { readonly strict: boolean; readonly skipLibCheck: boolean; readonly exactOptionalPropertyTypes: boolean; readonly noUncheckedIndexedAccess: boolean; readonly noEmitOnError: boolean; readonly module: 'NodeNext' | 'OTHER'; readonly moduleResolution: 'NodeNext' | 'OTHER'; }
export type CompilerCheck = Readonly<{ kind: 'not-run'; reason: NotObservedReason }> | Readonly<{ kind: 'checked'; source: Readonly<{ kind: 'command'; ordinal: number }> | Readonly<{ kind: 'verified-receipt'; sha256: string }>; process: ProcessObservation; diagnostics: readonly Diagnostic[]; diagnosticsComplete: boolean; options: StrictOptions; inputGraphSha256: string }>;
export type NegativeId = 'column' | 'relation' | 'value' | 'selected-result' | 'readonly-metadata' | 'pg-owned-no-native-query-alias' | 'pg-owned-query-view-no-transaction' | 'pg-owned-query-view-no-client' | 'pg-owned-no-setTransaction' | 'pg-owned-readonly-db' | 'pg-owned-nested-options' | 'pg-owned-no-savepoint-alias' | 'missing-access' | 'access-shape' | 'result' | 'pool' | 'bypass' | 'snapshot' | 'required-setting-key' | 'async-inject-arity' | 'async-tuple-types' | 'unsupported-useClass' | 'unsupported-useExisting-even-undefined';
export type ContextNegativeId = 'identity-no-organization' | 'readonly-subject' | 'readonly-profile' | 'no-native-client' | 'nested-no-access' | 'readonly-accounts' | 'unknown-profile' | 'no-legacy-top-level-options' | 'context-async-arity' | 'context-no-useClass' | 'context-no-useExisting';
export type ContextNegativeChecks = Readonly<{ kind: 'not-run'; reason: NotObservedReason }> | Readonly<{ kind: 'checked'; caseIds: readonly ContextNegativeId[]; baseline: CompilerCheck; removed: CompilerCheck; repaired: CompilerCheck; expectedSourceSha256: string; restoredSourceSha256: string }>;
export type NegativeChecks = Readonly<{ kind: 'not-run'; reason: NotObservedReason }> | Readonly<{ kind: 'checked'; caseIds: readonly NegativeId[]; baseline: CompilerCheck; removed: CompilerCheck; repaired: CompilerCheck; expectedSourceSha256: string; restoredSourceSha256: string; contextual: ContextNegativeChecks }>;
export type G3TupleId = 'singlestore-driver-8' | 'singlestore-driver-9' | 'singlestore-session-9' | 'cockroach-policy-14' | 'cockroach-role-7' | 'pg-policy-14' | 'pg-role-8';
export interface InstalledEmissionProof {
  readonly scope: InstallScope; readonly admission: 'CLEAN' | 'EXACT_FOUR_WAIVER'; readonly checkerOrdinal: number; readonly emitterOrdinal: number;
  readonly inputsBeforeSha256: string; readonly inputsAfterSha256: string; readonly graphSha256: string;
  readonly configSha256: string; readonly versions: Readonly<{ typescript: string; drizzle: string; mysql2: string }>;
  readonly emitted: readonly string[]; readonly files: readonly Readonly<{ path: string; sha256: string; bytes: number }>[];
  readonly retained: Readonly<{ pathLabel: string; sha256: string; bytes: number }>;
  readonly typesPatch?: Readonly<{ format: 1; commandOrdinal: number; helperSha256: string; recipeSha256: string; proofSha256: string }>;
}
export interface G5LaneGate { readonly laneId: LaneId; readonly installationScope: InstallScope; readonly installCommandOrdinals: readonly number[]; readonly typecheck: CompilerCheck; readonly build: CompilerCheck; readonly negatives: NegativeChecks; readonly emission?: InstalledEmissionProof; readonly status: 'PASS' | 'EXACT_FOUR_WAIVER' | 'FAIL' | 'BLOCKED' | 'NOT_RUN'; }
export interface Gates { readonly libraryG3: Readonly<{ check: CompilerCheck; admission: 'CLEAN' | 'EXACT_FOUR_WAIVER' | 'BLOCKED' | 'NOT_RUN'; matchedTupleIds: readonly G3TupleId[] }>; readonly installedG5: readonly G5LaneGate[]; }
export type ProgramCaseId = 'I-AUTH/CANON' | 'I-SQL' | 'I-TX' | 'I-REUSE' | 'I-CONCURRENT' | 'I-TIMEOUT/LIMIT' | 'I-CONTEXT';
export type ContextScenario = 'subject-only' | 'organization-A' | 'organization-B' | 'organization-text' | 'accounts-subject' | 'raw' | 'prepared' | 'crud' | 'spoof' | 'cross-organization' | 'optional-empty' | 'optional-omitted' | 'residual-all-keys' | 'nested-snapshot' | 'di-sync' | 'di-mixed-denied' | 'concurrent' | 'resource-sql-equality';
export interface ContextFacts {
  readonly scenarios: readonly Readonly<{ id: ContextScenario; matched: boolean }>[];
  readonly reusePids: readonly number[];
  readonly localRollbackPids: readonly number[];
  readonly discardPids: readonly number[];
  readonly empty: Readonly<{ acquireBefore: number; acquireAfter: number; workCalls: number; code: 'CONTEXT_EMPTY_DENIED' }>;
  readonly resourceSql: Readonly<{ resourceAuthorizations: number; databaseAuthorizations: number; matchedQueries: number;
    mismatchQueries: number; revokedQueries: number; mismatches: number; revocations: number }>;
  readonly http: readonly Readonly<{ id: 'identity-A' | 'identity-B' | 'accounts-A' | 'accounts-B' | 'spoof' | 'downgrade' | 'empty-dependent' | 'empty-independent' | 'unauthenticated'; status: number; matched: boolean }>[];
  readonly oracleBefore: boolean;
  readonly oracleAfter: boolean;
}
export type CoreCaseId = 'C-ROOT-IMPORT' | 'C-OPTIONAL-CLOSURE' | ContextCoreCaseId;
export type HttpSingleCaseId = 'H-GET-A' | 'H-GET-B' | 'H-NO-BEARER' | 'H-FAKE-BEARER' | 'H-NO-CLAIM' | 'H-BAD-CLAIM' | 'H-SPOOF-A-B' | 'H-DUPLICATE-HEADER' | 'H-BODY-TENANT' | 'H-BODY-EXTRA' | 'H-BODY-TYPE' | 'H-BODY-ID' | 'H-BODY-LARGE' | 'H-POST-A101' | 'H-POST-B102' | 'H-DUPLICATE-PK' | 'H-DUPLICATE-VALUE' | 'H-AFTER-ERROR';
export type HttpCaseId = HttpSingleCaseId | 'H-PARALLEL' | 'H-ABORT';
export type OracleCaseId = 'O-BASELINE18' | 'O-AFTER-PROBES18' | 'O-FINAL20' | 'O-COUNTERPROOFS';
export type CliCaseId = 'K-BIN' | 'K-HELP' | 'K-INVENTORY' | 'K-BASELINE' | 'K-DRIFT' | 'K-USAGE' | 'K-WRONG-PASSWORD' | 'K-UNSUPPORTED' | 'K-CANCEL' | 'K-INVENTORY-V2' | 'K-CONTEXT-V2' | 'K-CONTEXT-V2-UNKNOWN';
export type CaseId = CoreCaseId | ProgramCaseId | HttpCaseId | OracleCaseId | CliCaseId | X01CaseId | 'PJ04-INSTALLED';
export type SqlState = '22012' | '23505' | '42501' | '57014' | '25P02' | 'OTHER';
export interface AuthFacts { readonly missingWorkCalls: number; readonly deniedWorkCalls: number; readonly canonicalWorkCalls: number; readonly canonicalIdentityMatched: boolean; readonly canonicalSettingMatched: boolean; readonly canonicalDatasetMatched: boolean; }
export type SqlScenario = 'SELECT_A' | 'SELECT_B' | 'RELATION_A' | 'RELATION_B' | 'RAW_A' | 'RAW_B' | 'PREPARED_A' | 'PREPARED_B' | 'MISSING_SETTING';
export interface SqlFacts { readonly scenarios: readonly Readonly<{ id: SqlScenario; rowCount: number; childCount: number | null; datasetMatched: boolean; settingMatched: boolean | null }>[]; readonly role: Readonly<{ sessionEqualsCurrent: boolean; appRoleMatched: boolean; superuser: boolean; bypassRls: boolean; memberships: number; ownsObjects: boolean }>; }
export interface TxFacts { readonly rootThrowRejected: boolean; readonly rootRollbackRejected: boolean; readonly primaryIdentityMatched: boolean; readonly childRollbackRejected: boolean; readonly parentContinued: boolean; readonly parentIdentityMatched: boolean; readonly sqlFailureRejected: boolean; readonly sqlState: Observation<SqlState>; }
export type ReuseFrame = 'reuse-1-A' | 'reuse-2-B' | 'reuse-3-A';
export interface ReuseFacts { readonly trace: readonly Readonly<{ frameId: ReuseFrame; ordinal: number; pid: number; rowCount: number; settingMatched: boolean; datasetMatched: boolean }>[]; readonly outsideTransactionRows: number; }
export type ConcurrentFrame = 'concurrent-A' | 'concurrent-B';
export type BarrierEvent = Readonly<{ kind: 'entered'; frameId: ConcurrentFrame; ordinal: number }> | Readonly<{ kind: 'pid-observed' | 'settled'; frameId: ConcurrentFrame; ordinal: number; pid: number }> | Readonly<{ kind: 'barrier-released'; ordinal: number }>;
export interface ConcurrentFacts { readonly events: readonly BarrierEvent[]; readonly results: readonly Readonly<{ frameId: ConcurrentFrame; pid: number; rowCount: number; settingMatched: boolean; datasetMatched: boolean }>[]; }
export interface LimitFacts { readonly timeoutRejected: boolean; readonly timeoutSqlState: Observation<SqlState>; readonly closedGetterRejected: boolean; readonly suspendedParentRejected: boolean; readonly nestingSerialMatched: boolean; readonly sqlCancellationPromised: false; }
export interface ProgramFacts { readonly 'I-AUTH/CANON': AuthFacts; readonly 'I-SQL': SqlFacts; readonly 'I-TX': TxFacts; readonly 'I-REUSE': ReuseFacts; readonly 'I-CONCURRENT': ConcurrentFacts; readonly 'I-TIMEOUT/LIMIT': LimitFacts; readonly 'I-CONTEXT': ContextFacts; }
export interface RootFacts { readonly exports: readonly string[]; readonly errorCode: string; readonly process: ProcessObservation; }
export type OptionalCategory = 'NEST_COMMON' | 'NEST_CORE' | 'NEST_PLATFORM_EXPRESS' | 'REFLECT_METADATA' | 'RXJS' | 'OTEL' | 'CACHE' | 'BROKER' | 'EXTRA_DRIVER';
export interface OptionalFacts { readonly physicalInventorySha256: string; readonly categories: readonly Readonly<{ category: OptionalCategory; packageNames: readonly string[]; installedCount: number; resolvable: boolean }>[]; }
export interface RedactionFacts { readonly checked: boolean; readonly leakDetected: boolean; }
export interface DatasetFacts { readonly parentCount: number; readonly relatedParentCount: number; readonly childCount: number; readonly matched: boolean; }
export interface HttpFacts { readonly method: 'GET' | 'POST'; readonly route: '/parents'; readonly status: Observation<number>; readonly responseCompleted: boolean; readonly bodyShapeMatched: Observation<boolean>; readonly dataset: Observation<DatasetFacts>; readonly redaction: RedactionFacts; }
export type ParallelRequestId = 'p-a1' | 'p-b1' | 'p-a2' | 'p-b2' | 'p-a3' | 'p-b3' | 'p-a4' | 'p-b4';
export interface ParallelFacts { readonly requests: readonly Readonly<{ requestId: ParallelRequestId; response: HttpFacts }>[]; }
export interface AbortFacts { readonly method: 'GET'; readonly route: '/parents'; readonly socketOpened: boolean; readonly abortObserved: boolean; readonly requestClosed: boolean; readonly socketClosed: boolean; readonly responseStatus: Observation<number>; readonly followup: HttpFacts; readonly sqlCancellationPromised: false; }
export interface OracleFacts { readonly stage: 'baseline' | 'after-probes' | 'final'; readonly expectedRowCount: 18 | 20; readonly validatedRowCount: Observation<number>; readonly matched: boolean; readonly order: 'PROFILE_THEN_IDENTITY_LEXICAL'; }
export interface CounterproofFacts { readonly cases: readonly Readonly<{ kind: 'dataset' | 'missing-row' | 'policy'; detected: boolean; restored: boolean; validatedRowCount: Observation<number> }>[]; }
export type CliStatus = 'conformant' | 'findings' | 'usage-error' | 'execution-error' | 'inconclusive' | 'unsupported' | 'cancelled';
export type CliFinding = 'ARGV_INVALID' | 'INVENTORY_INVALID' | 'CATALOG_DRIFT' | 'EXECUTION_FAILED' | 'EVIDENCE_INSUFFICIENT' | 'SURFACE_UNSUPPORTED' | 'CANCELLED';
export type CliCheck = 'inventory-v1' | 'inventory-v2' | 'catalog-roles' | 'catalog-tables' | 'catalog-policies' | 'catalog-grants';
export interface CliFacts { readonly command: 'help' | 'inventory' | 'doctor'; readonly process: ProcessObservation; readonly jsonParsed: boolean; readonly jsonSchemaVersion: Observation<number>; readonly reportCommand: Observation<'inventory' | 'doctor' | null>; readonly reportStatus: Observation<CliStatus>; readonly findings: readonly CliFinding[]; readonly findingCount: Observation<number>; readonly checksExecuted: readonly CliCheck[]; readonly scope: Observation<Readonly<{ schemas: number; tables: number }>>; readonly helpTextMatched: Observation<boolean>; readonly redaction: RedactionFacts; }
export interface BinFacts { readonly process: ProcessObservation; readonly target: Observation<'dist/cli/main.js' | 'OTHER'>; readonly containedLink: boolean; readonly shebangMatched: boolean; readonly executable: boolean; readonly packageName: string; readonly packageVersion: string; readonly redaction: RedactionFacts; }
export type FactsFor<K extends CaseId> = K extends 'PJ04-INSTALLED' ? PostgresJsInstalledFacts024 : K extends ContextCoreCaseId ? ContextCoreFacts022[K] : K extends X01CaseId ? X01Facts : K extends ProgramCaseId ? ProgramFacts[K] : K extends 'C-ROOT-IMPORT' ? RootFacts : K extends 'C-OPTIONAL-CLOSURE' ? OptionalFacts : K extends HttpSingleCaseId ? HttpFacts : K extends 'H-PARALLEL' ? ParallelFacts : K extends 'H-ABORT' ? AbortFacts : K extends 'O-COUNTERPROOFS' ? CounterproofFacts : K extends OracleCaseId ? OracleFacts : K extends 'K-BIN' ? BinFacts : CliFacts;
export type CaseResultFor<K extends CaseId> = Readonly<{ caseId: K; outcome: CaseOutcome; observations: Observation<FactsFor<K>> }>;
export type CaseResult = { readonly [K in Exclude<CaseId, X01CaseId>]: CaseResultFor<K> }[Exclude<CaseId, X01CaseId>] | X01Result;
export type ProgramCaseResult = { readonly [K in ProgramCaseId]: CaseResultFor<K> }[ProgramCaseId];
export interface ProbesDoneMessage { readonly protocolVersion: 1; readonly runId: string; readonly sequence: number; readonly kind: 'PROBES_DONE'; readonly cases: readonly ProgramCaseResult[]; }
export interface ChildCounts { readonly spawned: number; readonly closed: number; readonly activeAtEnd: number; readonly streamsOpenAtEnd: number; readonly forcedTermination: boolean; }
export interface LaneReport { readonly id: LaneId; readonly installationScope: InstallScope; readonly artifactSha256: Observation<string>; readonly artifactSha512: Observation<string>; readonly sri: Observation<string>; readonly installedContentManifestSha256: Observation<string>; readonly packageName: Observation<string>; readonly packageVersion: Observation<string>; readonly lockSha256: Observation<string>; readonly graphSha256: Observation<string>; readonly compilerExit: Observation<number>; readonly diagnostics: readonly Diagnostic[]; readonly caseIds: readonly CaseId[]; readonly caseResults: readonly CaseResult[]; readonly children: ChildCounts; readonly status: CaseOutcome; }
export interface CandidateIdentity { readonly schemaVersion: 1; readonly package: Readonly<{ name: string; version: string; private: true; license: 'UNLICENSED' }>; readonly artifact: Readonly<{ basename: string; sha256: string; sha512: string; sri: string; bytes: number }>; readonly inputsSha256: string; readonly buildReceiptSha256: string; readonly contentManifestSha256: string; readonly files: readonly Readonly<{ path: string; bytes: number; sha256: string; mode: number }>[]; readonly packAuthoritySha256: string; }
export type FailureCode = 'INPUT_INVALID' | 'IDENTITY_MISMATCH' | 'COMPILER_FAILED' | 'WORK_FAILED' | 'PROTOCOL_FAILED' | 'ORACLE_FAILED' | 'PROCESS_FAILED' | 'DRAIN_FAILED' | 'OWNERSHIP_FAILED' | 'CLEANUP_FAILED' | 'LEASE_FAILED' | 'CANCELLED' | 'DEADLINE';
export interface FixtureResourceFacts { readonly slot: 'legacy' | 'context' | 'cli-drift' | 'cli-unsupported' | 'cli-context-unknown'; readonly runId: string; readonly invocationBindingSha256: string; readonly containerId: Observation<string>; readonly networkId: Observation<string>; readonly oracleVerified: boolean; readonly ownershipChecked: boolean; readonly containerAbsent: Observation<boolean>; readonly networkAbsent: Observation<boolean>; readonly cleanupAuthority: 'closed-fixture-helper'; }
export interface CleanupReport { readonly primaryPresent: boolean; readonly primaryCode: FailureCode | null; readonly cleanupCodes: readonly FailureCode[]; readonly cancelledSignal: Signal | null; readonly deadlineHit: boolean; readonly processGroupEmpty: Observation<boolean>; readonly closeAcknowledged: Observation<boolean>; readonly fixtureContainerId: Observation<string>; readonly fixtureNetworkId: Observation<string>; readonly fixtureRemoved: Observation<boolean>; readonly fixtureResources: readonly FixtureResourceFacts[]; readonly transientRemoved: Observation<boolean>; readonly uncertain: boolean; }
export interface SupervisorFacts { readonly pid: Observation<number>; readonly pgid: Observation<number>; readonly childExit: number | null; readonly childSignal: Signal | null; readonly groupEmpty: boolean; readonly escalated: boolean; readonly deadlineHit: boolean; readonly spawnFailed: boolean; }
export interface RetainedArtifact { readonly kind: 'tgz' | 'candidate-identity' | 'candidate-authority' | 'lane-result' | 'uncertain-control'; readonly pathLabel: string; readonly sha256: Observation<string>; readonly bytes: Observation<number>; }
export interface RuntimeReport { readonly schemaVersion: 1; readonly phase: 'entry-return' | 'wrapper-final'; readonly runId: string; readonly mode: 'consumer' | 'example'; readonly artifactIdentity: Observation<CandidateIdentity>; readonly inputFreezeSha256: string; readonly invocationBindingSha256: string; readonly packAuthoritySha256: string; readonly commands: readonly CommandEvidence[]; readonly lanes: readonly LaneReport[]; readonly gates: Gates; readonly cleanup: CleanupReport; readonly supervisor: Observation<SupervisorFacts>; readonly retainedArtifacts: readonly RetainedArtifact[]; readonly outcome: 'LOCAL_CANDIDATE_READY_FOR_QA' | 'EXPERIMENTAL_READY_FOR_QA' | 'BLOCKED_EXPERIMENTAL' | 'FAILED' | 'CANCELLED' | 'UNCERTAIN'; }

const failure = (): never => { throw new Error('INSTALLED_CONTRACT_INVALID'); };

/** Private intention check, never an authorization or catalog oracle. */
export function assertContextInventoryCoherence(
  definition: Readonly<{
    dimensions: Readonly<Record<string, Readonly<{ settingKey: string; type: 'text' | 'uuid' | 'uuid[]' }>>>;
    profiles: Readonly<Record<string, Readonly<{ allowed: readonly string[]; required: readonly string[]; empty: Readonly<Partial<Record<string, 'deny' | 'allow'>>> }>>>;
  }>,
  document: unknown,
  tableProfiles: Readonly<Record<string, string>>,
): void {
  // Self-contained for the installed worker; no checkout imports.
  const failure = (): never => { throw new Error('INSTALLED_CONTRACT_INVALID'); };
  const object = (value: unknown): Record<string, unknown> => {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return failure();
    return Object.fromEntries(Object.entries(value));
  };
  const exact = (value: unknown, names: readonly string[]): Record<string, unknown> => {
    const result = object(value);
    if (Object.keys(result).length !== names.length || names.some(name => !Object.hasOwn(result, name))) return failure();
    return result;
  };
  const same = (a: readonly string[], b: readonly string[]): void => { if (JSON.stringify(a) !== JSON.stringify(b)) failure(); };
  const inventory = object(document);
  if (inventory.version !== 2 || !Array.isArray(inventory.tables)) return failure();
  const dimensions = object(inventory.dimensions);
  same(Object.keys(dimensions).sort(), Object.keys(definition.dimensions).sort());
  for (const [name, configured] of Object.entries(definition.dimensions)) {
    const declared = exact(dimensions[name], ['settingKey', 'type']);
    if (declared.settingKey !== configured.settingKey || declared.type !== configured.type) return failure();
  }
  const used = new Set<string>();
  for (const raw of inventory.tables) {
    const table = object(raw);
    if (table.scope === 'shared') continue;
    if (table.scope !== 'protected' || typeof table.schema !== 'string' || typeof table.name !== 'string') return failure();
    const key = JSON.stringify([table.schema, table.name]);
    const profileName = tableProfiles[key];
    if (!profileName || used.has(key)) return failure(); used.add(key);
    const profile = definition.profiles[profileName]; if (!profile) return failure();
    for (const rawBinding of Object.values(object(table.bindings))) {
      const binding = object(rawBinding), name = binding.dimension;
      if (typeof name !== 'string' || !profile.allowed.includes(name) || !profile.required.includes(name)) return failure();
      const dimension = definition.dimensions[name];
      if (!dimension || dimension.type === 'uuid[]' && profile.empty[name] !== 'deny') return failure();
      if (binding.columnType !== (dimension.type === 'uuid[]' ? 'uuid' : dimension.type)) return failure();
    }
  }
  same([...used].sort(), Object.keys(tableProfiles).sort());
}
function object(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return failure();
  return Object.fromEntries(Object.entries(value));
}
function exact(value: unknown, keys: readonly string[]): Record<string, unknown> {
  const result = object(value);
  if (Object.keys(result).length !== keys.length || keys.some(key => !Object.hasOwn(result, key))) return failure();
  return result;
}
function text(value: unknown, limit = 16384): string {
  if (typeof value !== 'string' || !value.isWellFormed() || Buffer.byteLength(value) > limit || value.includes('\0')) return failure();
  return value;
}
function hash(value: unknown, length = 64): string {
  const result = text(value); if (!(new RegExp(`^[0-9a-f]{${length}}$`)).test(result)) return failure(); return result;
}
function integer(value: unknown, maximum = Number.MAX_SAFE_INTEGER): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0 || value > maximum) return failure(); return value;
}
function safeRelative(value: unknown): string {
  const result = text(value, 512);
  if (!result || result.startsWith('/') || result.includes('\\') || result.split('/').some(part => !part || part === '.' || part === '..')
    || !/^[A-Za-z0-9@_.+/-]+$/.test(result)) return failure();
  return result;
}
function absolute(value: unknown): string {
  const result = text(value, 4096); if (!path.isAbsolute(result) || path.normalize(result) !== result) return failure(); return result;
}
export function canonical(value: unknown): string {
  if (value === null || typeof value === 'boolean' || typeof value === 'string' || typeof value === 'number' && Number.isFinite(value)) return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  const record = object(value); return '{' + Object.keys(record).sort().map(key => JSON.stringify(key) + ':' + canonical(record[key])).join(',') + '}';
}
const sha = (value: string | Uint8Array): string => createHash('sha256').update(value).digest('hex');
function parsed(value: string): unknown { try { return JSON.parse(value); } catch { return failure(); } }
function directory(value: unknown): CreatedDirectory {
  const v = exact(value, ['path', 'dev', 'ino']);
  const dev = text(v.dev), ino = text(v.ino); if (!/^\d+$/.test(dev) || !/^\d+$/.test(ino)) return failure();
  return Object.freeze({ path: absolute(v.path), dev, ino });
}
function file(value: unknown): CreatedFile {
  const v = exact(value, ['path', 'dev', 'ino', 'sha256']);
  return Object.freeze({ ...directory({ path: v.path, dev: v.dev, ino: v.ino }), sha256: hash(v.sha256) });
}
function same(a: unknown, b: unknown): void { if (canonical(a) !== canonical(b)) failure(); }

export function decodePackAuthority(value: unknown): PackAuthority {
  const v = exact(value, ['format', 'inputsSha256', 'buildReceiptSha256', 'compilerIdentity', 'buildFiles', 'packageJsonUtf8', 'expectedMembers']);
  if (v.format !== 1 || !Array.isArray(v.expectedMembers) || v.expectedMembers.length > 10000) return failure();
  const buildFiles: Record<string, string> = {};
  for (const [key, val] of Object.entries(object(v.buildFiles))) buildFiles[safeRelative(key)] = hash(val);
  const expectedMembers = v.expectedMembers.map((raw: unknown): ExpectedMember => {
    const member = exact(raw, ['path', 'sha256', 'bytes', 'mode', 'required', 'origin']);
    const origin = exact(member.origin, ['kind', 'source']);
    if (origin.kind !== 'build' && origin.kind !== 'package-input' && origin.kind !== 'workspace-auto-doc') return failure();
    if (member.mode !== 420 && member.mode !== 493 || typeof member.required !== 'boolean') return failure();
    const name = safeRelative(member.path); if (!name.startsWith('package/')) return failure();
    return Object.freeze({ path: name, sha256: hash(member.sha256), bytes: integer(member.bytes, 16 * 1024 * 1024),
      mode: member.mode, required: member.required, origin: Object.freeze({ kind: origin.kind, source: safeRelative(origin.source) }) });
  });
  if (new Set(expectedMembers.map(m => m.path)).size !== expectedMembers.length) return failure();
  const outputs = expectedMembers.filter(m => m.origin.kind === 'build');
  if (!outputs.length || outputs.length !== Object.keys(buildFiles).length) return failure();
  for (const output of outputs) if (!output.required || output.path !== 'package/dist/' + output.origin.source
    || buildFiles[output.origin.source] !== output.sha256) return failure();
  const packageJsonUtf8 = text(v.packageJsonUtf8, 16 * 1024 * 1024);
  const metadata = expectedMembers.find(m => m.path === 'package/package.json');
  if (!metadata || !metadata.required || metadata.origin.kind !== 'package-input' || metadata.mode !== 420
    || metadata.sha256 !== sha(packageJsonUtf8) || metadata.bytes !== Buffer.byteLength(packageJsonUtf8)) return failure();
  const docs = ['README.md', 'LICENSE', 'LICENCE', 'LICENSE.md', 'LICENCE.md', 'NOTICE', 'NOTICE.md'];
  const compat = 'compat/drizzle-rc5-exact-optional-types.mjs';
  const metadataValue = object(parsed(packageJsonUtf8));
  // Explicit manifest discriminant preserves historical R7/R8 authorities.
  const helpers = [compat, postgresJsTypesMember];
  const current = Array.isArray(metadataValue.files) && metadataValue.files.includes(postgresJsTypesMember);
  const patched = Array.isArray(metadataValue.files) && metadataValue.files.includes(compat);
  if (patched) {
    same(metadataValue.files, current ? ['dist', ...helpers] : ['dist', compat]);
    for (const name of current ? helpers : [compat]) {
      const helper = expectedMembers.find(m => m.path === 'package/' + name);
      if (!helper || !helper.required || helper.mode !== 420 || helper.origin.kind !== 'package-input' || helper.origin.source !== name) return failure();
    }
  } else same(metadataValue.files, ['dist']); // explicit historical discriminator
  for (const member of expectedMembers) {
    if (member.origin.kind === 'build' || member === metadata) continue;
    if (patched && (current ? helpers : [compat]).some(name => member.path === 'package/' + name)) continue;
    if (!docs.includes(member.path.slice('package/'.length)) || member.mode !== 420
      || member.required !== (member.origin.kind === 'package-input')) return failure();
  }
  return Object.freeze({ format: 1, inputsSha256: hash(v.inputsSha256), buildReceiptSha256: hash(v.buildReceiptSha256),
    compilerIdentity: hash(v.compilerIdentity), buildFiles: Object.freeze(buildFiles), packageJsonUtf8,
    expectedMembers: Object.freeze(expectedMembers.slice().sort((a, b) => a.path.localeCompare(b.path, 'en'))) });
}

export function decodeLaunchProof(value: unknown): LaunchProof {
  const v = exact(value, ['format', 'invocationId', 'runId', 'mode', 'runRoot', 'controlRoot', 'authorityFile', 'invocationBindingSha256']);
  if (v.format !== 1 || v.mode !== 'consumer' && v.mode !== 'example') return failure();
  const proof: LaunchProof = Object.freeze({ format: 1, invocationId: hash(v.invocationId, 32), runId: hash(v.runId, 32), mode: v.mode,
    runRoot: directory(v.runRoot), controlRoot: directory(v.controlRoot), authorityFile: file(v.authorityFile), invocationBindingSha256: hash(v.invocationBindingSha256) });
  const { invocationBindingSha256, ...binding } = proof;
  if (sha(canonical(binding)) !== invocationBindingSha256 || proof.authorityFile.path !== path.join(proof.controlRoot.path, 'launch-authority.json')
    || proof.runRoot.path === proof.controlRoot.path) return failure();
  return proof;
}
function decodeAuthority(value: unknown): LaunchAuthority {
  const v = exact(value, ['format', 'invocationId', 'runId', 'mode', 'runRoot', 'transient', 'retained', 'marker', 'packageRoot', 'leaseDirectory',
    'leaseOwner', 'leaseBindingSha256', 'packAuthority', 'packAuthoritySha256', 'artifactPath']);
  if (v.format !== 1 || v.mode !== 'consumer' && v.mode !== 'example') return failure();
  const packAuthority = decodePackAuthority(v.packAuthority);
  const result: LaunchAuthority = Object.freeze({ format: 1, invocationId: hash(v.invocationId, 32), runId: hash(v.runId, 32), mode: v.mode,
    runRoot: directory(v.runRoot), transient: directory(v.transient), retained: directory(v.retained), marker: file(v.marker),
    packageRoot: directory(v.packageRoot), leaseDirectory: directory(v.leaseDirectory), leaseOwner: file(v.leaseOwner),
    leaseBindingSha256: hash(v.leaseBindingSha256), packAuthority, packAuthoritySha256: hash(v.packAuthoritySha256),
    artifactPath: v.artifactPath === null ? null : absolute(v.artifactPath) });
  if (sha(canonical(packAuthority)) !== result.packAuthoritySha256) return failure();
  return result;
}
export function validateLaneRequest(raw: unknown, expected: LaunchProof, observation: LaunchObservation): ValidatedLaneRequest {
  const value = object(raw);
  if (Object.keys(value).some(k => !['authorized', 'mode', 'runDir', 'artifactPath'].includes(k)) || value.authorized !== true) return failure();
  const proof = decodeLaunchProof(expected), authority = decodeAuthority(observation.authority);
  const o = exact(observation, ['authority', 'authorityFile', 'controlRoot', 'runRoot', 'transient', 'retained', 'marker', 'markerUtf8',
    'packageRoot', 'leaseDirectory', 'leaseOwner', 'cancelled']);
  if (o.cancelled !== false || value.mode !== proof.mode || absolute(value.runDir) !== proof.runRoot.path
    || (value.artifactPath ?? null) !== authority.artifactPath || proof.mode === 'example' && authority.artifactPath === null) return failure();
  same(file(o.authorityFile), proof.authorityFile); same(directory(o.controlRoot), proof.controlRoot); same(directory(o.runRoot), proof.runRoot);
  same(authority.runRoot, proof.runRoot);
  if (authority.invocationId !== proof.invocationId || authority.runId !== proof.runId || authority.mode !== proof.mode
    || sha(canonical(authority)) !== proof.authorityFile.sha256) return failure();
  for (const name of ['transient', 'retained', 'packageRoot', 'leaseDirectory']) same(directory(o[name]), object(authority)[name]);
  same(file(o.marker), authority.marker); same(file(o.leaseOwner), authority.leaseOwner);
  if (authority.transient.path !== path.join(proof.runRoot.path, 'transient') || authority.retained.path !== path.join(proof.runRoot.path, 'retained')
    || authority.marker.path !== path.join(proof.runRoot.path, '.014-owner.json')
    || authority.leaseDirectory.path !== path.join(authority.packageRoot.path, '.checked-lease')
    || authority.leaseOwner.path !== path.join(authority.leaseDirectory.path, 'owner.json')) return failure();
  const lease = { packageRoot: authority.packageRoot, leaseDirectory: authority.leaseDirectory, leaseOwner: authority.leaseOwner };
  if (sha(canonical(lease)) !== authority.leaseBindingSha256
    || sha('014-run-v1\n' + proof.invocationId + '\n' + authority.leaseBindingSha256 + '\n' + canonical(proof.runRoot)).slice(0, 32) !== proof.runId) return failure();
  const markerUtf8 = text(o.markerUtf8, 16384);
  if (sha(markerUtf8) !== authority.marker.sha256) return failure();
  same(parsed(markerUtf8), { format: 1, invocationId: proof.invocationId, runId: proof.runId, mode: proof.mode,
    runRoot: proof.runRoot, transient: authority.transient, retained: authority.retained, leaseBindingSha256: authority.leaseBindingSha256 });
  return Object.freeze({ authorized: true, mode: proof.mode, runDir: proof.runRoot.path, artifactPath: authority.artifactPath,
    runId: proof.runId, invocationBindingSha256: proof.invocationBindingSha256, packAuthoritySha256: authority.packAuthoritySha256,
    authority, launchProof: proof });
}

// Reads are intentionally separate from decoding: neither a JSON marker nor a stat
// taken from a caller is treated as a record of creation by the wrapper.
export function observeLaunch(proof: LaunchProof, cancelled: boolean): LaunchObservation {
  function dirAt(name: string): CreatedDirectory {
    for (let p = name; ; p = path.dirname(p)) {
      const stat = fs.lstatSync(p, { bigint: true }); if (!stat.isDirectory() || stat.isSymbolicLink()) return failure();
      if (path.dirname(p) === p) break;
    }
    const stat = fs.lstatSync(name, { bigint: true }); return { path: name, dev: String(stat.dev), ino: String(stat.ino) };
  }
  function fileAt(name: string): { identity: CreatedFile; bytes: Buffer } {
    dirAt(path.dirname(name)); const fd = fs.openSync(name, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
    try {
      const before = fs.fstatSync(fd, { bigint: true }); if (!before.isFile() || before.nlink !== 1n || before.size > 16777216n) return failure();
      const bytes = fs.readFileSync(fd), after = fs.fstatSync(fd, { bigint: true }), current = fs.lstatSync(name, { bigint: true });
      if (before.dev !== after.dev || before.ino !== after.ino || before.mtimeNs !== after.mtimeNs || before.ctimeNs !== after.ctimeNs
        || before.size !== after.size || current.dev !== before.dev || current.ino !== before.ino || current.isSymbolicLink()) return failure();
      return { identity: { path: name, dev: String(before.dev), ino: String(before.ino), sha256: sha(bytes) }, bytes };
    } finally { fs.closeSync(fd); }
  }
  const authorityRead = fileAt(proof.authorityFile.path), authority = decodeAuthority(parsed(authorityRead.bytes.toString('utf8')));
  const marker = fileAt(authority.marker.path);
  return { authority, authorityFile: authorityRead.identity, controlRoot: dirAt(proof.controlRoot.path), runRoot: dirAt(proof.runRoot.path),
    transient: dirAt(authority.transient.path), retained: dirAt(authority.retained.path), marker: marker.identity, markerUtf8: marker.bytes.toString('utf8'),
    packageRoot: dirAt(authority.packageRoot.path), leaseDirectory: dirAt(authority.leaseDirectory.path), leaseOwner: fileAt(authority.leaseOwner.path).identity, cancelled };
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) { crc ^= byte; for (let i = 0; i < 8; i++) crc = crc >>> 1 ^ (crc & 1 ? 0xedb88320 : 0); }
  return (crc ^ 0xffffffff) >>> 0;
}
export function inspectCandidateArchive(bytes: Uint8Array, context: InspectContext): CandidateIdentity {
  const authority = decodePackAuthority(context.authority);
  const input = Buffer.from(bytes);
  if (input.length < 18 || input.length > 32 * 1024 * 1024 || input[0] !== 31 || input[1] !== 139 || input[2] !== 8 || input[3] !== 0) return failure();
  const inflated: unknown = inflateRawSync(input.subarray(10), { info: true, maxOutputLength: 128 * 1024 * 1024 });
  const inflatedObject = object(inflated), engine = object(inflatedObject.engine);
  if (!Buffer.isBuffer(inflatedObject.buffer)) return failure();
  const tar = inflatedObject.buffer, used = integer(engine.bytesWritten, input.length);
  if (10 + used + 8 !== input.length || input.readUInt32LE(10 + used) !== crc32(tar)
    || input.readUInt32LE(14 + used) !== tar.length >>> 0 || tar.length % 512 !== 0) return failure();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const files: { path: string; bytes: number; sha256: string; mode: number }[] = [];
  const contents = new Map<string, Buffer>(), seen = new Set<string>();
  const field = (header: Buffer, begin: number, end: number): string => {
    const data = header.subarray(begin, end), zero = data.indexOf(0), last = zero < 0 ? data.length : zero;
    if (zero >= 0 && data.subarray(zero).some(b => b !== 0)) return failure(); return decoder.decode(data.subarray(0, last));
  };
  const octal = (header: Buffer, begin: number, end: number): number => {
    // High-bit bytes must not alias ASCII octal digits.
    const value = header.subarray(begin, end).toString('latin1');
    let first = 0, last = value.length;
    while (last > first && (value.charCodeAt(last - 1) === 0 || value.charCodeAt(last - 1) === 0x20)) last -= 1;
    while (first < last && value.charCodeAt(first) === 0x20) first += 1;
    if (first === last) return failure();
    let result = 0;
    for (let index = first; index < last; index += 1) {
      const byte = value.charCodeAt(index);
      if (byte < 0x30 || byte > 0x37) return failure();
      result = result * 8 + byte - 0x30;
    }
    return integer(result);
  };
  let offset = 0, entries = 0, ended = false;
  while (offset + 512 <= tar.length) {
    const header = tar.subarray(offset, offset + 512); offset += 512;
    if (header.every(b => b === 0)) {
      if (offset + 512 > tar.length || tar.subarray(offset).some(b => b !== 0)) return failure(); ended = true; break;
    }
    if (++entries > 10000 || field(header, 257, 263) !== 'ustar' || header.toString('ascii', 263, 265) !== '00') return failure();
    const checksum = header.reduce((sum, byte, index) => sum + (index >= 148 && index < 156 ? 32 : byte), 0);
    if (checksum !== octal(header, 148, 156)) return failure();
    const prefix = field(header, 345, 500), name = field(header, 0, 100), rawName = prefix ? prefix + '/' + name : name;
    const kind = header[156], isDirectory = kind === 53;
    if (kind !== 0 && kind !== 48 && !isDirectory || field(header, 157, 257) !== '') return failure();
    const member = safeRelative(isDirectory && rawName.endsWith('/') ? rawName.slice(0, -1) : rawName);
    if (member !== 'package' && !member.startsWith('package/') || seen.has(member)) return failure(); seen.add(member);
    const size = octal(header, 124, 136), mode = octal(header, 100, 108);
    if (size > 16 * 1024 * 1024 || mode & 0o7000 || isDirectory && size !== 0 || offset + Math.ceil(size / 512) * 512 > tar.length) return failure();
    const body = tar.subarray(offset, offset + size);
    if (tar.subarray(offset + size, offset + Math.ceil(size / 512) * 512).some(b => b !== 0)) return failure();
    offset += Math.ceil(size / 512) * 512;
    if (isDirectory) continue;
    const expected = authority.expectedMembers.find(m => m.path === member);
    if (!expected || expected.bytes !== size || expected.mode !== mode || expected.sha256 !== sha(body)) return failure();
    if (/(?:^|\/)\.env|(?:^|\/)node_modules(?:\/|$)|\.map$/.test(member)) return failure();
    files.push({ path: member, bytes: size, sha256: sha(body), mode }); contents.set(member, body);
  }
  if (!ended || authority.expectedMembers.some(m => m.required && !contents.has(m.path))) return failure();
  const metadata = exact(parsed(authority.packageJsonUtf8), Object.keys(object(parsed(authority.packageJsonUtf8))));
  if (metadata.private !== true || metadata.license !== 'UNLICENSED' || metadata.version !== '0.0.0') return failure();
  const pkgName = text(metadata.name), version = text(metadata.version), exports = object(metadata.exports), bin = object(metadata.bin);
  if (Object.keys(bin).length !== 1) return failure();
  same(Object.keys(exports).sort(), supportedSubpaths.map(entry => entry.key).sort());
  for (const descriptor of supportedSubpaths) {
    const entry = exact(exports[descriptor.key], ['types', 'import']);
    for (const kind of ['types', 'import'] as const) {
      if (entry[kind] !== descriptor[kind] || !contents.has('package/' + descriptor[kind].slice(2))) return failure();
    }
  }
  const binTarget = text(Object.values(bin)[0]).replace(/^\.\//, '');
  const binFile = files.find(f => f.path === 'package/' + binTarget);
  if (binTarget !== 'dist/cli/main.js' || !binFile || !(binFile.mode & 0o111)
    || !contents.get(binFile.path)?.toString('utf8').startsWith('#!/usr/bin/env node\n')) return failure();
  const optionalDependencies = object(metadata.optionalDependencies ?? {});
  const peers024 = object(metadata.peerDependencies), meta024 = object(metadata.peerDependenciesMeta);
  for (const [name, version] of [['pg', '8.23.1'], ['@types/pg', '8.23.1'], ['postgres', '4.1.0']] as const) {
    if (peers024[name] !== version) return failure();
    same(meta024[name], { optional: true });
  }
  if (peers024['drizzle-orm'] !== '1.0.0-rc.5' || object(meta024['drizzle-orm'] ?? {}).optional === true
    || Object.hasOwn(object(metadata.dependencies ?? {}), 'postgres') || Object.hasOwn(optionalDependencies, 'postgres')) return failure();
  const dependencies = { ...optionalDependencies, ...object(metadata.dependencies ?? {}), ...object(metadata.peerDependencies ?? {}) };
  if (Object.keys(dependencies).some(k => /prisma|mysql2|mssql|sqlite/i.test(k))) return failure();
  const localEdges = new Map<string, string[]>(), bareEdges = new Map<string, string[]>();
  for (const [name, body] of contents) {
    if (name === 'package/' + postgresJsTypesMember) {
      inspectPostgresJsTypesRecipe(decoder.decode(body)); continue;
    }
    if (name === 'package/compat/drizzle-rc5-exact-optional-types.mjs') {
      const source = decoder.decode(body);
      if (/\bimport\s*\(|\brequire\s*\(|\bcreateRequire\b|\beval\s*\(|\bFunction\s*\(/.test(source)) return failure();
      const allowed = ['node:fs', 'node:path', 'node:crypto', 'node:url'];
      const imports = [...source.matchAll(/\bfrom\s*['"]([^'"]+)['"]/g)].map(match => match[1]);
      if (imports.length !== 4 || imports.some(specifier => !specifier || !allowed.includes(specifier))) return failure();
      if ([...source.matchAll(/\bimport\s*['"]([^'"]+)['"]/g)].length) return failure();
      patchRecipe(source); // frozen canonical recipe, not a JSON assertion of success
      continue;
    }
    if (!name.endsWith('.js') && !name.endsWith('.d.ts')) continue;
    const source = decoder.decode(body);
    const local: string[] = [], bare: string[] = []; localEdges.set(name, local); bareEdges.set(name, bare);
    if (/\bprisma\b|postgres(?:ql)?:\/\//i.test(source)) return failure();
    const imports = source.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|\brequire\s*\(\s*)['"]([^'"]+)['"]/g);
    for (const match of imports) {
      const specifier = match[1]; if (!specifier) return failure();
      if (specifier.startsWith('.')) {
        const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(name), specifier));
        if (!resolved.startsWith('package/dist/') || !specifier.endsWith('.js') || !contents.has(resolved)) return failure();
        if (!contents.has(resolved.slice(0, -3) + '.d.ts')) return failure();
        local.push(name.endsWith('.d.ts') ? resolved.slice(0, -3) + '.d.ts' : resolved);
      } else if (!isBuiltin(specifier)) {
        const dependency = specifier.startsWith('@') ? specifier.split('/').slice(0, 2).join('/') : specifier.split('/')[0];
        if (!dependency || !Object.hasOwn(dependencies, dependency)) return failure();
        bare.push(dependency);
      }
    }
  }
  for (const descriptor of supportedSubpaths) {
    const pending = [descriptor.import, descriptor.types].map(target => 'package/' + target.slice(2));
    const visited = new Set<string>(), allowed: readonly string[] = descriptor.bare;
    while (pending.length) {
      const name = pending.pop(); if (name === undefined || visited.has(name)) continue; visited.add(name);
      for (const dependency of bareEdges.get(name) ?? []) if (!allowed.includes(dependency)) return failure();
      pending.push(...(localEdges.get(name) ?? []));
    }
  }
  const record = object(context.npmPackRecord);
  if (!Array.isArray(record.files) || record.files.length !== files.length || record.name !== pkgName || record.version !== version
    || record.size !== input.length || record.unpackedSize !== files.reduce((sum, f) => sum + f.bytes, 0) || record.entryCount !== files.length) return failure();
  const listedPaths = new Set<string>();
  for (const item of record.files) {
    const listed = exact(item, ['path', 'size', 'mode']), expected = files.find(f => f.path === 'package/' + listed.path);
    const listedPath = safeRelative(listed.path);
    if (listedPaths.has(listedPath) || !expected || listed.size !== expected.bytes || listed.mode !== expected.mode) return failure();
    listedPaths.add(listedPath);
  }
  if (files.some(f => !listedPaths.has(f.path.slice('package/'.length)))) return failure();
  const sha512 = createHash('sha512').update(input).digest('hex'), sri = 'sha512-' + Buffer.from(sha512, 'hex').toString('base64');
  if (record.integrity !== sri) return failure();
  const basename = safeRelative(record.filename); if (basename.includes('/') || !basename.endsWith('.tgz')) return failure();
  files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  return Object.freeze({ schemaVersion: 1, package: Object.freeze({ name: pkgName, version, private: true, license: 'UNLICENSED' }),
    artifact: Object.freeze({ basename, sha256: sha(input), sha512, sri, bytes: input.length }), inputsSha256: authority.inputsSha256,
    buildReceiptSha256: authority.buildReceiptSha256, packAuthoritySha256: sha(canonical(authority)), contentManifestSha256: sha(canonical(files)), files: Object.freeze(files) });
}

export type GuardIdentity = Readonly<{ role: 'parent' | 'worker'; runId: string; invocationBindingSha256: string }>;
export type Presence<T> = Readonly<{ present: false }> | Readonly<{ present: true; value: T }>;
/** Preserve falsy/opaque primaries and distinct cleanup failures. */
export function throwInstalledFailures(primary: Presence<unknown>, cleanup: readonly unknown[]): void {
  const reasons: unknown[] = primary.present ? [primary.value] : [];
  for (const reason of cleanup) if (!reasons.some(value => Object.is(value, reason))) reasons.push(reason);
  if (reasons.length === 1) throw reasons[0];
  if (reasons.length > 1) throw new AggregateError(reasons, 'INSTALLED_OPERATION_AND_CLEANUP_FAILED');
}
type ProtocolBase = Readonly<{ protocolVersion: 1; runId: string; sequence: number }>;
type FixtureInput = Readonly<{ host: '127.0.0.1'; port: number; database: 'fixture'; user: 'fixture_app'; password: string; tarballSha256: string }>;
export type ProtocolMessageV1 = ProbesDoneMessage | ProtocolBase & (
  Readonly<{ kind: 'INIT'; lane: 'nest-esm' | 'example'; artifactPath: string; artifactSha256: string; artifactSha512: string; sri: string; contentManifestSha256: string; fixture: FixtureInput; contextFixture?: FixtureInput }>
  | Readonly<{ kind: 'READY'; observedArtifactSha256: string; observedArtifactSha512: string; sri: string; installedContentManifestSha256: string; packageName: string; packageVersion: string; url: string }>
  | Readonly<{ kind: 'RUN_PROBES' | 'STOP' }>
  | Readonly<{ kind: 'CLOSED'; closeAcknowledged: true; pendingWork: 0; probePoolsClosed: true }>
  | Readonly<{ kind: 'FAILED'; code: 'INPUT_INVALID' | 'IDENTITY_MISMATCH' | 'START_FAILED' | 'PROBE_FAILED' | 'DRAIN_FAILED'; primaryPresent: boolean; cleanupFailed: boolean }>);
export type ContractEvent = Readonly<{ kind: 'AUTHORITY'; valid: boolean }>
  | Readonly<{ kind: 'MESSAGE'; direction: 'received' | 'sent'; value: unknown }>
  | Readonly<{ kind: 'FIXTURE_OWNED' | 'CHILD_STARTED' | 'START_SUCCEEDED' | 'START_FAILED' | 'WORK_SETTLED' | 'APP_CLOSED'
    | 'ORACLE_SETTLED' | 'FIXTURE_REMOVED' | 'TRANSIENT_REMOVED' | 'CANCEL' | 'DEADLINE' }>
  | Readonly<{ kind: 'CHILD_CLOSED'; natural: boolean; streamsClosed: boolean; descendantsEmpty: boolean }>
  | Readonly<{ kind: 'FAILURE'; stage: 'primary' | 'cleanup'; reason: unknown }>;
export type CleanupPermission = 'none' | 'fixture' | 'transient' | 'retain';
export type GuardAction = 'ADMIT_LOCAL_EFFECTS' | 'START_APP' | 'RUN_PROBES' | 'STOP_INGRESS' | 'WAIT_STARTUP' | 'DRAIN_WORK'
  | 'CLOSE_APP' | 'SEND_READY' | 'SEND_STOP' | 'SEND_CLOSED' | 'VERIFY_FINAL_ORACLE' | 'CHECK_CLEANUP' | 'RETAIN_OWNED' | 'REJECT';
export type Step = Readonly<{ actions: readonly GuardAction[]; message: Presence<ProtocolMessageV1> }>;
export type GuardPhase = 'UNBOUND' | 'IDLE' | 'START_PENDING' | 'READY' | 'WORK' | 'DRAINING' | 'UNCERTAIN' | 'TERMINAL';
export type GuardView = Readonly<GuardIdentity & { phase: GuardPhase; authorityValid: boolean; fixtureOwned: boolean; childStarted: boolean;
  startPending: boolean; stopping: boolean; workSettled: boolean; appClosed: boolean; closeAck: boolean; childClosed: boolean;
  oracleSettled: boolean; fixtureRemoved: boolean; transientRemoved: boolean; uncertain: boolean; primaryPresent: boolean;
  cleanupFailureCount: number; lastSentSequence: number; lastReceivedSequence: number }>;
export type GuardOutcome = Readonly<{ ok: true }> | Readonly<{ ok: false; reason: unknown }>;
export interface ExecutionControl {
  accept(event: ContractEvent): Step;
  view(): GuardView;
  takeCleanupPermission(): CleanupPermission;
  settle(): GuardOutcome;
}
export type CleanupPorts = Readonly<{ assertCurrentOwnership: () => Promise<boolean>;
  cleanupFixture: () => Promise<void>; removeTransient: () => Promise<void> }>;

/** Self-contained by construction: the admitted emitted function is also the
 * worker's test guard. No imports, mutable registry or external validators. */
export function createExecutionControl(identity: GuardIdentity): ExecutionControl {
  if (!identity || Object.keys(identity).sort().join(',') !== 'invocationBindingSha256,role,runId'
    || !['parent', 'worker'].includes(identity.role) || !/^[0-9a-f]{32}$/.test(identity.runId)
    || !/^[0-9a-f]{64}$/.test(identity.invocationBindingSha256)) throw new Error('GUARD_IDENTITY_INVALID');
  const { role, runId, invocationBindingSha256 } = identity;
  let phase: GuardPhase = 'UNBOUND', authorityValid = false, fixtureOwned = false, childStarted = false,
    startPending = false, stopping = false, workSettled = true, appClosed = true, closeAck = false, childClosed = false,
    oracleSettled = false, fixtureRemoved = false, transientRemoved = false, uncertain = false,
    lastSentSequence = 0, lastReceivedSequence = 0, oracleRequested = false, fixtureReserved = false, transientReserved = false;
  let settled: GuardOutcome | undefined;
  const primary: unknown[] = [], cleanup: unknown[] = [], counts = new Map<string, number>();
  const add = (bucket: unknown[], reason: unknown) => { if (!bucket.some(value => Object.is(value, reason))) bucket.push(reason); };
  const coded = (code: string) => add(primary, new Error(code));
  function record(value: unknown): value is Record<string, unknown> { return typeof value === 'object' && value !== null && !Array.isArray(value); }
  function keys(value: Record<string, unknown>, names: readonly string[]): boolean {
    return Object.keys(value).length === names.length && names.every(key => Object.hasOwn(value, key));
  }
  function hex(value: unknown, size: number): value is string { return typeof value === 'string' && (new RegExp(`^[0-9a-f]{${size}}$`)).test(value); }
  function positive(value: unknown): value is number { return typeof value === 'number' && Number.isSafeInteger(value) && value > 0; }
  function validProgram(value: unknown): value is ProgramCaseResult {
    const absent = 'NOT_STARTED|G5_BLOCKED|UPSTREAM_BLOCKED|CANCELLED|DEADLINE|SPAWN_FAILED|PROCESS_FAILED|OUTPUT_LIMIT|PARSE_FAILED|NOT_APPLICABLE|OUTER_RUNTIME_ACTIVE|ORACLE_REJECTED|NO_RESPONSE|NATIVE_PID_UNEXPOSED';
    const sqlState = { '@observation': 'e:22012|23505|42501|57014|25P02|OTHER' };
    const frame = 'e:concurrent-A|concurrent-B';
    const descriptors: Record<string, unknown> = {
      'I-AUTH/CANON': { missingWorkCalls: 'n', deniedWorkCalls: 'n', canonicalWorkCalls: 'n', canonicalIdentityMatched: 'b', canonicalSettingMatched: 'b', canonicalDatasetMatched: 'b' },
      'I-SQL': { scenarios: { '@array': { id: 'e:SELECT_A|SELECT_B|RELATION_A|RELATION_B|RAW_A|RAW_B|PREPARED_A|PREPARED_B|MISSING_SETTING', rowCount: 'n', childCount: 'nullable:n', datasetMatched: 'b', settingMatched: 'nullable:b' }, '@max': 9 },
        role: { sessionEqualsCurrent: 'b', appRoleMatched: 'b', superuser: 'b', bypassRls: 'b', memberships: 'n', ownsObjects: 'b' } },
      'I-TX': { rootThrowRejected: 'b', rootRollbackRejected: 'b', primaryIdentityMatched: 'b', childRollbackRejected: 'b', parentContinued: 'b', parentIdentityMatched: 'b', sqlFailureRejected: 'b', sqlState },
      'I-REUSE': { trace: { '@array': { frameId: 'e:reuse-1-A|reuse-2-B|reuse-3-A', ordinal: 'p', pid: 'p', rowCount: 'n', settingMatched: 'b', datasetMatched: 'b' }, '@max': 3 }, outsideTransactionRows: 'n' },
      'I-CONCURRENT': { events: { '@array': 'event', '@max': 7 }, results: { '@array': { frameId: frame, pid: 'p', rowCount: 'n', settingMatched: 'b', datasetMatched: 'b' }, '@max': 2 } },
      'I-TIMEOUT/LIMIT': { timeoutRejected: 'b', timeoutSqlState: sqlState, closedGetterRejected: 'b', suspendedParentRejected: 'b', nestingSerialMatched: 'b', sqlCancellationPromised: 'false' },
      'I-CONTEXT': {
        scenarios: { '@array': { id: 'e:subject-only|organization-A|organization-B|organization-text|accounts-subject|raw|prepared|crud|spoof|cross-organization|optional-empty|optional-omitted|residual-all-keys|nested-snapshot|di-sync|di-mixed-denied|concurrent|resource-sql-equality', matched: 'b' }, '@max': 18 },
        reusePids: { '@array': 'p', '@max': 6 }, localRollbackPids: { '@array': 'p', '@max': 3 }, discardPids: { '@array': 'p', '@max': 2 },
        empty: { acquireBefore: 'n', acquireAfter: 'n', workCalls: 'n', code: 'e:CONTEXT_EMPTY_DENIED' },
        resourceSql: { resourceAuthorizations: 'n', databaseAuthorizations: 'n', matchedQueries: 'n', mismatchQueries: 'n', revokedQueries: 'n', mismatches: 'n', revocations: 'n' },
        http: { '@array': { id: 'e:identity-A|identity-B|accounts-A|accounts-B|spoof|downgrade|empty-dependent|empty-independent|unauthenticated', status: 'p', matched: 'b' }, '@max': 9 },
        oracleBefore: 'b', oracleAfter: 'b',
      },
    };
    function validate(data: unknown, schema: unknown): boolean {
      if (typeof schema === 'string') {
        if (schema === 'b') return typeof data === 'boolean';
        if (schema === 'false') return data === false;
        if (schema === 'n') return typeof data === 'number' && Number.isSafeInteger(data) && data >= 0;
        if (schema === 'p') return positive(data);
        if (schema.startsWith('nullable:')) return data === null || validate(data, schema.slice(9));
        if (schema.startsWith('e:')) return typeof data === 'string' && schema.slice(2).split('|').includes(data);
        if (schema === 'event') {
          if (!record(data)) return false;
          if (data.kind === 'barrier-released') return keys(data, ['kind', 'ordinal']) && positive(data.ordinal);
          if (data.kind === 'entered') return keys(data, ['kind', 'frameId', 'ordinal']) && validate(data.frameId, frame) && positive(data.ordinal);
          return ['pid-observed', 'settled'].includes(String(data.kind)) && keys(data, ['kind', 'frameId', 'ordinal', 'pid'])
            && validate(data.frameId, frame) && positive(data.ordinal) && positive(data.pid);
        }
        return false;
      }
      if (!record(schema)) return false;
      if (Object.hasOwn(schema, '@array')) return Array.isArray(data) && typeof schema['@max'] === 'number'
        && data.length <= schema['@max'] && data.every(item => validate(item, schema['@array']));
      if (Object.hasOwn(schema, '@observation')) {
        if (!record(data)) return false;
        return data.kind === 'observed' ? keys(data, ['kind', 'value']) && validate(data.value, schema['@observation'])
          : data.kind === 'not-observed' && keys(data, ['kind', 'reason']) && validate(data.reason, 'e:' + absent);
      }
      return record(data) && keys(data, Object.keys(schema)) && Object.entries(schema).every(([key, child]) => validate(data[key], child));
    }
    if (!record(value) || !keys(value, ['caseId', 'outcome', 'observations']) || typeof value.caseId !== 'string'
      || !Object.hasOwn(descriptors, value.caseId) || !['PASS', 'FAIL', 'BLOCKED', 'INCONCLUSIVE', 'NOT_RUN', 'NOT_APPLICABLE'].includes(String(value.outcome))) return false;
    const observation = value.observations;
    if (!record(observation)) return false;
    if (observation.kind === 'not-observed') return value.outcome !== 'PASS' && keys(observation, ['kind', 'reason']) && validate(observation.reason, 'e:' + absent);
    return observation.kind === 'observed' && keys(observation, ['kind', 'value']) && validate(observation.value, descriptors[value.caseId]);
  }
  function validPacket(value: unknown): value is ProtocolMessageV1 {
    if (!record(value)) return false;
    let serialized: string;
    try { serialized = JSON.stringify(value); } catch { return false; }
    // UTF-8 byte count without Buffer/TextEncoder, so this closure has built-ins only.
    let length = 0;
    for (const c of serialized) { const n = c.codePointAt(0); length += n === undefined ? 0 : n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4; }
    if (length > 32768 || value.protocolVersion !== 1 || value.runId !== runId || !positive(value.sequence) || typeof value.kind !== 'string') return false;
    const common = ['protocolVersion', 'runId', 'sequence', 'kind'];
    const fields: Record<string, readonly string[]> = {
      INIT: ['lane', 'artifactPath', 'artifactSha256', 'artifactSha512', 'sri', 'contentManifestSha256', 'fixture'],
      READY: ['observedArtifactSha256', 'observedArtifactSha512', 'sri', 'installedContentManifestSha256', 'packageName', 'packageVersion', 'url'],
      RUN_PROBES: [], PROBES_DONE: ['cases'], STOP: [],
      CLOSED: ['closeAcknowledged', 'pendingWork', 'probePoolsClosed'], FAILED: ['code', 'primaryPresent', 'cleanupFailed'],
    };
    const extra = fields[value.kind]; if (!extra || !keys(value, [...common, ...extra, ...(value.kind === 'INIT' && Object.hasOwn(value, 'contextFixture') ? ['contextFixture'] : [])])) return false;
    if (value.kind === 'INIT') {
      const fixture = value.fixture;
      if (!['nest-esm', 'example'].includes(String(value.lane)) || typeof value.artifactPath !== 'string' || !value.artifactPath.startsWith('/')
        || !hex(value.artifactSha256, 64) || !hex(value.artifactSha512, 128) || !hex(value.contentManifestSha256, 64)
        || !record(fixture) || !keys(fixture, ['host', 'port', 'database', 'user', 'password', 'tarballSha256'])
        || fixture.host !== '127.0.0.1' || fixture.database !== 'fixture' || fixture.user !== 'fixture_app'
        || !positive(fixture.port) || fixture.port > 65535 || typeof fixture.password !== 'string' || !fixture.password
        || fixture.password.length > 1024 || fixture.password.includes('\0') || fixture.tarballSha256 !== value.artifactSha256) return false;
      if (Object.hasOwn(value, 'contextFixture')) {
        const contextual = value.contextFixture;
        if (!record(contextual) || !keys(contextual, ['host', 'port', 'database', 'user', 'password', 'tarballSha256'])
          || contextual.host !== '127.0.0.1' || contextual.database !== 'fixture' || contextual.user !== 'fixture_app'
          || !positive(contextual.port) || contextual.port > 65535 || contextual.port === fixture.port
          || typeof contextual.password !== 'string' || !contextual.password || contextual.password.length > 1024
          || contextual.password.includes('\0') || contextual.tarballSha256 !== value.artifactSha256) return false;
      }
    }
    if (value.kind === 'READY') {
      if (!hex(value.observedArtifactSha256, 64) || !hex(value.observedArtifactSha512, 128)
        || !hex(value.installedContentManifestSha256, 64) || typeof value.packageName !== 'string' || !value.packageName
        || value.packageVersion !== '0.0.0' || typeof value.url !== 'string' || !/^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}\/$/.test(value.url)) return false;
      const port = Number(value.url.split(':')[2]?.slice(0, -1)); if (!Number.isSafeInteger(port) || port > 65535) return false;
    }
    if (value.kind === 'INIT' || value.kind === 'READY') {
      const hex512 = value.kind === 'INIT' ? value.artifactSha512 : value.observedArtifactSha512;
      if (typeof hex512 !== 'string' || typeof value.sri !== 'string') return false;
      const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
      const bytes: number[] = []; for (let i = 0; i < hex512.length; i += 2) bytes.push(Number.parseInt(hex512.slice(i, i + 2), 16));
      let encoded = '';
      for (let i = 0; i < bytes.length; i += 3) {
        const a = bytes[i] ?? 0, b = bytes[i + 1] ?? 0, c = bytes[i + 2] ?? 0;
        encoded += alphabet[a >> 2] + (alphabet[(a & 3) << 4 | b >> 4] ?? '')
          + (i + 1 < bytes.length ? alphabet[(b & 15) << 2 | c >> 6] : '=')
          + (i + 2 < bytes.length ? alphabet[c & 63] : '=');
      }
      if (value.sri !== 'sha512-' + encoded) return false;
    }
    if (value.kind === 'PROBES_DONE') {
      if (!Array.isArray(value.cases) || ![6, 7].includes(value.cases.length)) return false;
      const names = new Set<string>();
      for (const item of value.cases) {
        if (!validProgram(item) || names.has(item.caseId)) return false; names.add(item.caseId);
      }
      if (!['I-AUTH/CANON', 'I-SQL', 'I-TX', 'I-REUSE', 'I-CONCURRENT', 'I-TIMEOUT/LIMIT'].every(id => names.has(id))) return false;
    }
    if (value.kind === 'CLOSED' && (value.closeAcknowledged !== true || value.pendingWork !== 0 || value.probePoolsClosed !== true)) return false;
    if (value.kind === 'FAILED' && (!['INPUT_INVALID', 'IDENTITY_MISMATCH', 'START_FAILED', 'PROBE_FAILED', 'DRAIN_FAILED'].includes(String(value.code))
      || typeof value.primaryPresent !== 'boolean' || typeof value.cleanupFailed !== 'boolean')) return false;
    return true;
  }
  function packet(value: unknown): ProtocolMessageV1 | undefined {
    if (!validPacket(value)) return;
    const copy: unknown = JSON.parse(JSON.stringify(value));
    if (!validPacket(copy)) return;
    const freeze = (item: unknown): void => { if (record(item) || Array.isArray(item)) { for (const v of Object.values(item)) freeze(v); Object.freeze(item); } };
    freeze(copy); return copy;
  }
  const drained = () => !startPending && workSettled && (!childStarted || closeAck && childClosed && appClosed);
  function follow(actions: GuardAction[]): void {
    if (role === 'worker' && stopping && !startPending && workSettled && appClosed && !closeAck && !uncertain) actions.push('SEND_CLOSED');
    if (role === 'parent' && authorityValid && drained() && !uncertain) {
      if (fixtureOwned && !oracleRequested) { oracleRequested = true; actions.push('VERIFY_FINAL_ORACLE'); }
      else if (!fixtureOwned || oracleSettled) actions.push('CHECK_CLEANUP');
    }
  }
  const reject = (): Step => {
    coded('GUARD_REJECTED'); stopping = true;
    if (fixtureOwned || childStarted || startPending) { uncertain = true; phase = 'UNCERTAIN'; }
    else phase = 'TERMINAL';
    return { actions: ['REJECT', ...(uncertain ? ['RETAIN_OWNED' as const] : [])], message: { present: false } };
  };
  return {
    accept(event): Step {
      if (settled) throw new Error('GUARD_ALREADY_SETTLED');
      const actions: GuardAction[] = [];
      let message: Presence<ProtocolMessageV1> = { present: false };
      if (event.kind === 'FAILURE') { add(event.stage === 'primary' ? primary : cleanup, event.reason); return { actions, message }; }
      if (event.kind === 'AUTHORITY') {
        if (!event.valid) { authorityValid = false; return reject(); }
        if (phase !== 'UNBOUND') return reject();
        authorityValid = true; phase = 'IDLE'; return { actions: ['ADMIT_LOCAL_EFFECTS'], message };
      }
      if (!authorityValid || phase === 'TERMINAL' || uncertain) return reject();
      if (event.kind === 'MESSAGE') {
        const accepted = packet(event.value); if (!accepted) return reject();
        const sending = event.direction === 'sent', last = sending ? lastSentSequence : lastReceivedSequence;
        if (accepted.sequence <= last) return reject();
        const parentMessage = ['INIT', 'RUN_PROBES', 'STOP'].includes(accepted.kind);
        if (parentMessage !== (role === 'parent' ? sending : !sending)) return reject();
        if (counts.has(accepted.kind)) return reject();
        if (accepted.kind === 'INIT') {
          if (phase !== 'IDLE' || stopping || role === 'parent' && !childStarted) return reject();
          startPending = true; workSettled = false; appClosed = false; phase = 'START_PENDING';
          if (role === 'worker') actions.push('START_APP');
        } else if (accepted.kind === 'READY') {
          if (stopping || phase !== 'START_PENDING' && !(role === 'worker' && phase === 'READY')) return reject();
          startPending = false; workSettled = true; phase = 'READY';
        } else if (accepted.kind === 'RUN_PROBES') {
          if (phase !== 'READY' || stopping) return reject(); phase = 'WORK'; workSettled = false;
          if (role === 'worker') actions.push('RUN_PROBES');
        } else if (accepted.kind === 'PROBES_DONE') {
          if (phase !== 'WORK' && !(stopping && phase === 'DRAINING')) return reject();
          workSettled = true; if (!stopping) phase = 'READY';
        } else if (accepted.kind === 'STOP') {
          stopping = true; phase = 'DRAINING'; actions.push('STOP_INGRESS');
          if (startPending) actions.push('WAIT_STARTUP'); else actions.push('DRAIN_WORK', 'CLOSE_APP');
        } else if (accepted.kind === 'CLOSED') {
          if (!stopping || role === 'worker' && (!workSettled || startPending || !appClosed)) return reject();
          closeAck = true; appClosed = true; startPending = false;
          if (role === 'worker') phase = 'TERMINAL';
        } else if (accepted.kind === 'FAILED') {
          coded('WORKER_FAILED'); stopping = true; phase = 'DRAINING'; actions.push('STOP_INGRESS', 'SEND_STOP');
        }
        counts.set(accepted.kind, 1); if (sending) lastSentSequence = accepted.sequence; else lastReceivedSequence = accepted.sequence;
        message = { present: true, value: accepted };
      } else if (event.kind === 'FIXTURE_OWNED') {
        if (role !== 'parent' || fixtureOwned || stopping) return reject(); fixtureOwned = true;
      } else if (event.kind === 'CHILD_STARTED') {
        if (role !== 'parent' || childStarted || stopping) return reject(); childStarted = true; childClosed = false;
      } else if (event.kind === 'START_SUCCEEDED') {
        if (!startPending) return reject(); startPending = false; workSettled = true;
        if (stopping) { phase = 'DRAINING'; actions.push('DRAIN_WORK', 'CLOSE_APP'); }
        else { phase = 'READY'; actions.push('SEND_READY'); }
      } else if (event.kind === 'START_FAILED') {
        startPending = false; workSettled = true; stopping = true; phase = 'DRAINING'; actions.push('CLOSE_APP');
      } else if (event.kind === 'WORK_SETTLED') workSettled = true;
      else if (event.kind === 'APP_CLOSED') { if (startPending || !workSettled) return reject(); appClosed = true; }
      else if (event.kind === 'CHILD_CLOSED') {
        if (role !== 'parent' || !childStarted || !event.natural || !event.streamsClosed || !event.descendantsEmpty) {
          uncertain = true; phase = 'UNCERTAIN'; coded('CHILD_DRAIN_UNCERTAIN'); actions.push('RETAIN_OWNED');
        } else childClosed = true;
      } else if (event.kind === 'ORACLE_SETTLED') {
        if (!fixtureOwned || !drained()) return reject(); oracleSettled = true; actions.push('CHECK_CLEANUP');
      } else if (event.kind === 'FIXTURE_REMOVED') {
        if (!fixtureReserved) return reject(); fixtureRemoved = true;
      } else if (event.kind === 'TRANSIENT_REMOVED') {
        if (!transientReserved) return reject(); transientRemoved = true; phase = 'TERMINAL';
      } else if (event.kind === 'CANCEL' || event.kind === 'DEADLINE') {
        coded(event.kind === 'CANCEL' ? 'CANCELLED' : 'DEADLINE'); stopping = true; phase = 'DRAINING';
        actions.push('STOP_INGRESS');
        if (event.kind === 'DEADLINE' && !drained()) { uncertain = true; phase = 'UNCERTAIN'; actions.push('RETAIN_OWNED'); }
        else if (startPending) actions.push('WAIT_STARTUP');
        else actions.push('DRAIN_WORK', 'CLOSE_APP');
        if (role === 'parent' && childStarted && !closeAck && !counts.has('STOP')) actions.push('SEND_STOP');
      }
      follow(actions); return { actions: Object.freeze([...new Set(actions)]), message };
    },
    view(): GuardView { return Object.freeze({ role, runId, invocationBindingSha256, phase, authorityValid, fixtureOwned, childStarted,
      startPending, stopping, workSettled, appClosed, closeAck, childClosed, oracleSettled, fixtureRemoved, transientRemoved, uncertain,
      primaryPresent: primary.length > 0, cleanupFailureCount: cleanup.length, lastSentSequence, lastReceivedSequence }); },
    takeCleanupPermission(): CleanupPermission {
      if (role !== 'parent' || !authorityValid) return 'none';
      if (uncertain) return 'retain';
      if (!drained() || fixtureOwned && !oracleSettled) return 'none';
      if (fixtureOwned && !fixtureRemoved) { if (fixtureReserved) return 'none'; fixtureReserved = true; return 'fixture'; }
      if (!transientRemoved && !transientReserved) { transientReserved = true; return 'transient'; }
      return 'none';
    },
    settle(): GuardOutcome {
      if (settled) return settled;
      if (phase !== 'TERMINAL' && phase !== 'UNCERTAIN') throw new Error('GUARD_NOT_TERMINAL');
      if (uncertain && !primary.length) coded('CLEANUP_UNCERTAIN');
      const reasons: unknown[] = [];
      for (const reason of [...primary, ...cleanup]) if (!reasons.some(value => Object.is(value, reason))) reasons.push(reason);
      settled = reasons.length ? Object.freeze({ ok: false, reason: reasons.length === 1 ? reasons[0] : new AggregateError(reasons, 'INSTALLED_LANE_FAILED') })
        : Object.freeze({ ok: true });
      return settled;
    },
  };
}

export async function performCleanupStep(control: ExecutionControl, ports: CleanupPorts): Promise<void> {
  const permission = control.takeCleanupPermission(); if (permission === 'none' || permission === 'retain') return;
  try {
    if (!await ports.assertCurrentOwnership()) throw new Error('CLEANUP_AUTHORITY_INVALID');
  } catch (reason) {
    control.accept({ kind: 'FAILURE', stage: 'cleanup', reason }); control.accept({ kind: 'AUTHORITY', valid: false }); return;
  }
  try {
    if (permission === 'fixture') { await ports.cleanupFixture(); control.accept({ kind: 'FIXTURE_REMOVED' }); }
    else { await ports.removeTransient(); control.accept({ kind: 'TRANSIENT_REMOVED' }); }
  } catch (reason) {
    control.accept({ kind: 'FAILURE', stage: 'cleanup', reason }); control.accept({ kind: 'AUTHORITY', valid: false });
  }
}

// Unprojected internal observations. The installed-report contract is a separate
// boundary: these command bytes are never written as an arbitrary report payload.
interface CapturedCommand {
  readonly exit: number | null; readonly signal: NodeJS.Signals | null;
  readonly stdout: string; readonly stderr: string; readonly startedAt: string; readonly endedAt: string;
  readonly deadlineHit: boolean; readonly outputLimitHit: boolean;
  readonly pid: number | undefined; readonly spawnFailed: boolean; readonly forced: boolean;
  readonly signalDelivery: CommandEvidence['signalDelivery'];
  readonly group: Readonly<{ pgid: number; empty: boolean; observationFailed: boolean; remainingPids: readonly number[]; observedAt: string }>;
}
// Host profile (single source): Darwin values unchanged; Linux derived from passwd home.
const PINNED_NODE = pinnedNode();
const PINNED_NPM = pinnedNpm();

function observeOwnedEntryDescendants(): Readonly<{ remainingPids: readonly number[]; observedAt: string }> {
  // Original009 creates this entry as its POSIX group leader. All finite
  // commands remain in that original containment group, even on abrupt entry exit.
  const check = spawnSync('/bin/ps', ['-axo', 'pid=,pgid='], { encoding: 'utf8', timeout: 2000, maxBuffer: 1024 * 1024,
    env: { PATH: '/usr/bin:/bin', LANG: 'C', TZ: 'UTC' } });
  if (check.status !== 0 || check.signal !== null || check.error || !Number.isSafeInteger(check.pid) || check.pid <= 0) return failure();
  let entryPresent = false;
  const remainingPids: number[] = [];
  for (const line of check.stdout.split('\n')) {
    if (!line.trim()) continue;
    const match = /^\s*(\d+)\s+(\d+)\s*$/.exec(line); if (!match?.[1] || !match[2]) return failure();
    const pid = Number(match[1]), pgid = Number(match[2]);
    if (!Number.isSafeInteger(pid) || pid < 0 || !Number.isSafeInteger(pgid) || pgid < 0) return failure();
    if (pid === process.pid) { if (pgid !== process.pid) return failure(); entryPresent = true; }
    // Exclude only this still-live entry and the measured, waited ps observer.
    // An orphaned npm/script descendant keeps its group and cannot disappear
    // merely because its original immediate parent has closed its pipes.
    if (pgid === process.pid && pid !== process.pid && pid !== check.pid) { if (pid === 0) return failure(); remainingPids.push(pid); }
  }
  if (!entryPresent) return failure();
  return { remainingPids, observedAt: new Date().toISOString() };
}

/** Private, bounded pg3 startup parser. No raw bytes/parameters escape this boundary. */
export function createCliStartupParser(): (chunk: Uint8Array) => boolean {
  let bytes: Buffer = Buffer.alloc(0), complete = false;
  const expected = Buffer.from([
    'user', 'fixture_app', 'database', 'fixture', 'application_name', 'rls-drizzle-doctor',
    'replication', 'false', 'statement_timeout', '5000', 'lock_timeout', '2000',
    'idle_in_transaction_session_timeout', '5000', 'options', '-c default_transaction_read_only=on -c client_encoding=UTF8',
    'client_encoding', 'UTF8', '', '',
  ].join('\0'));
  return chunk => {
    if (complete || chunk.length === 0 || bytes.length + chunk.length > 1024) throw new Error('CLI_STARTUP_INVALID');
    bytes = Buffer.concat([bytes, chunk]);
    if (bytes.length < 4) return false;
    const size = bytes.readUInt32BE(0);
    if (size < 9 || size > 1024 || bytes.length > size) throw new Error('CLI_STARTUP_INVALID');
    if (bytes.length < size) return false;
    if (bytes.readUInt32BE(4) !== 196608 || !bytes.subarray(8).equals(expected)) throw new Error('CLI_STARTUP_INVALID');
    complete = true; bytes = Buffer.alloc(0); return true;
  };
}
interface CliCancelReadiness { readonly kind: 'postgres-startup' | 'postgres-authenticated'; readonly ready: Promise<void>; }
/** Single owned inert endpoint: never authenticates, responds, proxies or executes SQL. */
export async function createCliCancelWitness(): Promise<CliCancelReadiness & { readonly port: number; close(): Promise<void> }> {
  let resolveReady: () => void = () => {}, rejectReady: (reason: unknown) => void = () => {};
  const ready = new Promise<void>((resolve, reject) => { resolveReady = resolve; rejectReady = reject; });
  void ready.catch(() => {});
  let seen = false, closing = false, failure: Presence<unknown> = { present: false }, closed: Promise<void> | undefined;
  const sockets = new Map<import('node:net').Socket, Promise<void>>();
  let serverClosed: Promise<void> | undefined;
  const server = createServer(socket => {
    let proved = false;
    const ended = new Promise<void>(resolve => { socket.once('close', () => { if (!proved && !closing) fail(); resolve(); }); });
    sockets.set(socket, ended);
    socket.on('error', () => { if (!proved && !closing) fail(); });
    if (seen || closing) { fail(); socket.destroy(); return; }
    seen = true; const parse = createCliStartupParser();
    socket.on('data', (chunk: Buffer) => {
      try { if (parse(chunk)) { proved = true; resolveReady(); } } catch { fail(); }
    });
    socket.once('end', () => { if (!proved && !closing) fail(); });
  });
  function stopListening(): Promise<void> {
    serverClosed ??= new Promise<void>((resolve, reject) => {
      server.once('close', resolve);
      if (!server.listening) { server.removeListener('close', resolve); resolve(); }
      else server.close(error => { if (error) reject(new Error('CLI_WITNESS_CLOSE_FAILED')); });
    });
    void serverClosed.catch(() => {}); return serverClosed;
  }
  function fail(): void {
    if (!failure.present) failure = { present: true, value: new Error('CLI_STARTUP_INVALID') };
    rejectReady(failure.value); void stopListening();
    for (const socket of sockets.keys()) socket.destroy();
  }
  function closeWitness(): Promise<void> {
    closed ??= (async () => {
      closing = true; rejectReady(new Error('CLI_WITNESS_CLOSED'));
      const stopped = stopListening(), pending = [...sockets.values()];
      for (const socket of sockets.keys()) socket.destroy();
      const errors: unknown[] = [];
      for (const result of await Promise.allSettled([stopped, ...pending])) if (result.status === 'rejected') errors.push(result.reason);
      for (const socket of sockets.keys()) socket.removeAllListeners(); sockets.clear(); server.removeAllListeners();
      throwInstalledFailures(failure, errors);
    })();
    return closed;
  }
  server.on('error', fail);
  try {
    await new Promise<void>((resolve, reject) => {
      const onError = () => { server.removeListener('listening', onListen); reject(new Error('CLI_WITNESS_LISTEN_FAILED')); };
      const onListen = () => { server.removeListener('error', onError); resolve(); };
      server.once('error', onError); server.once('listening', onListen); server.listen(0, '127.0.0.1');
    });
  } catch (primary) {
    const cleanup: unknown[] = []; try { await closeWitness(); } catch (reason) { cleanup.push(reason); }
    throwInstalledFailures({ present: true, value: primary }, cleanup); throw primary;
  }
  const address = server.address();
  if (!address || typeof address === 'string' || address.address !== '127.0.0.1' || !Number.isSafeInteger(address.port) || address.port < 1 || address.port > 65535) {
    const primary = new Error('CLI_WITNESS_ADDRESS_INVALID'), cleanup: unknown[] = [];
    fail(); try { await closeWitness(); } catch (reason) { cleanup.push(reason); }
    throwInstalledFailures({ present: true, value: primary }, cleanup); throw primary;
  }
  return { kind: 'postgres-startup', ready, port: address.port, close: closeWitness };
}
/** Actual capture seam: one PID, one delivery, no signal after exit/abort/deadline. */
export function createCliInterruptGate(readiness: CliCancelReadiness, deliver: (pid: number) => boolean) {
  let active = true, ready = false, pid: number | undefined;
  let delivery: CommandEvidence['signalDelivery'] = { kind: 'not-observed', reason: 'NOT_APPLICABLE' };
  let finish: (value: 'delivered' | 'failed' | 'closed') => void = () => {};
  const done = new Promise<'delivered' | 'failed' | 'closed'>(resolve => { finish = resolve; });
  const settle = (value: 'delivered' | 'failed' | 'closed') => { if (active) { active = false; finish(value); } };
  const attempt = () => {
    if (!active || !ready || pid === undefined) return;
    try {
      const delivered = deliver(pid);
      delivery = { kind: 'observed', value: { signal: 'SIGINT', delivered, targetPid: pid, afterSpawn: true, afterReadiness: true, readinessKind: readiness.kind } };
      settle(delivered ? 'delivered' : 'failed');
    } catch { settle('failed'); }
  };
  if (readiness.kind !== 'postgres-startup' && readiness.kind !== 'postgres-authenticated') settle('failed');
  void readiness.ready.then(() => { ready = true; attempt(); }, () => { settle('failed'); });
  return { done, delivery: () => delivery, spawn(value: number) {
    if (!active) return;
    if (pid !== undefined || !Number.isSafeInteger(value) || value < 1) { settle('failed'); return; }
    pid = value; attempt();
  }, stop() { settle('closed'); } };
}

async function captureInstalledCommand(command: string, args: readonly string[], cwd: string,
  environment: NodeJS.ProcessEnv, signal: AbortSignal, milliseconds: number, readiness?: CliCancelReadiness): Promise<CapturedCommand> {
  const binSmoke = command === path.join(cwd, 'node_modules/.bin/tenancy-internal')
    && fs.realpathSync(command) === path.join(cwd, 'node_modules/@rls-drizzle/tenancy-internal/dist/cli/main.js');
  if (signal.aborted || !['darwin', 'linux'].includes(process.platform) || ![PINNED_NODE, PINNED_NPM].includes(command) && !binSmoke) return failure();
  let groupObservation = observeOwnedEntryDescendants();
  const startedAt = new Date().toISOString();
  return new Promise(resolve => {
    const child = spawn(command, [...args], { cwd, env: environment, shell: false, detached: false, stdio: ['ignore', 'pipe', 'pipe'] });
    const stdout: Buffer[] = [], stderr: Buffer[] = [];
    let bytes = 0, deadlineHit = false, outputLimitHit = false, spawnFailed = false, forced = false;
    let ended = false;
    const gate = readiness === undefined ? undefined : createCliInterruptGate(readiness, pid => child.pid === pid && !ended && child.kill('SIGINT'));
    let killTimer: NodeJS.Timeout | undefined;
    let observationFailed = false;
    const stop = () => {
      gate?.stop(); if (ended) return;
      forced = true;
      child.kill('SIGTERM');
      killTimer ??= setTimeout(() => { child.kill('SIGKILL'); }, 5000);
    };
    const append = (target: Buffer[], chunk: Buffer) => {
      bytes += chunk.length;
      if (bytes > 8 * 1024 * 1024) { outputLimitHit = true; stop(); }
      else target.push(chunk);
    };
    child.stdout.on('data', (chunk: Buffer) => append(stdout, chunk));
    child.stderr.on('data', (chunk: Buffer) => append(stderr, chunk));
    child.once('error', () => { spawnFailed = true; ended = true; gate?.stop(); });
    child.once('exit', () => { ended = true; gate?.stop(); });
    if (gate) void gate.done.then(outcome => { if (outcome === 'failed' && !ended) stop(); }).catch(() => { spawnFailed = true; });
    const timer = setTimeout(() => { deadlineHit = true; stop(); }, milliseconds);
    const cancel = () => stop(); signal.addEventListener('abort', cancel, { once: true });
    child.once('spawn', () => {
      if (signal.aborted) stop();
      else if (typeof child.pid === 'number') gate?.spawn(child.pid);
    });
    child.once('close', (exit, childSignal) => {
      ended = true; gate?.stop();
      void (async () => {
        let empty = false;
        const drainEnd = performance.now() + 5000;
        try {
          while (!empty) {
            groupObservation = observeOwnedEntryDescendants(); empty = groupObservation.remainingPids.length === 0;
            if (empty) break;
            if (performance.now() >= drainEnd) break;
            await new Promise<void>(yes => setTimeout(yes, 25));
          }
        } catch { observationFailed = true; }
        clearTimeout(timer); if (killTimer) clearTimeout(killTimer); signal.removeEventListener('abort', cancel);
        // Immediate close is not a descendant oracle. No descendant-absence proof
        // means retained resources/lease, even if the immediate native exit is0.
        resolve({ exit, signal: childSignal, stdout: Buffer.concat(stdout).toString('utf8'), stderr: Buffer.concat(stderr).toString('utf8'),
          startedAt, endedAt: new Date().toISOString(), deadlineHit, outputLimitHit, pid: child.pid, spawnFailed, forced,
          signalDelivery: gate?.delivery() ?? { kind: 'not-observed', reason: 'NOT_APPLICABLE' },
          group: { pgid: process.pid, empty, observationFailed, remainingPids: groupObservation.remainingPids, observedAt: groupObservation.observedAt } });
      })();
    });
  });
}

interface InstalledDiagnostic { readonly file: string; readonly line: number; readonly column: number; readonly code: string; readonly message: string; }
function installedDiagnostics(output: string, cwd: string): InstalledDiagnostic[] {
  const result: InstalledDiagnostic[] = [];
  let previous: InstalledDiagnostic | undefined;
  if (output.includes('\u001b') || output && !output.endsWith('\n')) return failure();
  for (const line of output.replaceAll('\r\n', '\n').split('\n')) {
    if (!line) { previous = undefined; continue; }
    const match = /^(.+)\((\d+),(\d+)\): error (TS\d+): (.*)$/.exec(line);
    if (match) {
      const [, filename, number, column, code, message] = match;
      if (filename === undefined || number === undefined || column === undefined || code === undefined || message === undefined) return failure();
      if (Number(number) < 1 || Number(column) < 1) return failure();
      previous = { file: path.resolve(cwd, filename), line: Number(number), column: Number(column), code, message }; result.push(previous);
    } else if (path.isAbsolute(line) && /\.[cm]?tsx?$/.test(line)) { previous = undefined; continue; }
    else if (/^\s{2,}\S/.test(line) && previous !== undefined) {
      previous = { ...previous, message: previous.message + '\n' + line }; result[result.length - 1] = previous;
    } else return failure();
  }
  return result;
}
function commandSettled(command: CapturedCommand, signal: AbortSignal): boolean {
  return !signal.aborted && command.signal === null && !command.deadlineHit && !command.outputLimitHit && !command.spawnFailed && !command.forced
    && command.group.empty && !command.group.observationFailed;
}

interface PreparedInstallation {
  readonly directory: string; readonly identity: CandidateIdentity; readonly lockSha256: string; readonly graphSha256: string;
  readonly commands: readonly CapturedCommand[]; readonly compilerExit: number | null; readonly emitted: boolean;
  readonly installedDirectory: string; readonly environment: NodeJS.ProcessEnv;
  readonly gate: G5LaneGate;
}

// Explicit successor: commit 01964e3 anonymized two metadata strings of the parent
// (taskScope text and one boolean key name); candidates are byte-identical. The bytes
// on disk are pinned to the anonymized successor, while the unchanged amendment keeps
// referencing the original parent it was authored against.
const TEMPLATE_PARENT_ORIGINAL_SHA256 = 'fe84b369c964720c5cafe6746eba38b4308a478c2c5aebcd697dfc7dc705524e';
const TEMPLATE_PARENT_SHA256 = '680c7ed447862919fd549c6f5f0b47d88e08f5a2aa67ec7258ef4b196965936c';
const TEMPLATE_AMENDMENT_SHA256 = '2f1ce50bf388048ac1f79b32891dc1b91be1068df628e4336e6d9ad38da7fdb1';
const MYSQL2_AMENDMENT_SHA256 = 'b30e644d0dafd9f4f197e872434e76fafaf98dbbccf2d6b1e6320ea5b1df7400';
const templateFreeze017: Readonly<Record<string, string>> = Object.freeze({
  'fixtures/consumers/nest-esm/package.json': '2b93f684e3209c4ccc33b5143aed51f95e6eb8e260493f96d50a7151be425123',
  'fixtures/consumers/nest-esm/src/main.ts': '41a26898c45f44183828d931e2b93bf0efe8771ebd32e636683ff05191461fa0',
  'fixtures/consumers/nest-esm/src/contracts.types.ts': '6a0ab652da5c1ea5b2cd7aef1b93b733bc0b9d30945aaaa83c090809efbb2cef',
  'examples/nest-http/src/main.ts': '8a5ea1d708057bd19b9f04284a2d2974f2adcae99929b2d551fe3156402d5372',
  'examples/nest-http/README.md': 'c5456ddc961df89cb1c64b847d8ea846ba328506e77caf203391f4608b5f5d3a',
  'examples/nest-http/package.json': 'd71f9af2a9ff81c2dc2f2db51db650a4ec88cfd16107c8c20ca798d16da1121d',
});
// Only022's core template changes (017 was b8800d6a469ab478db201fb0572dd5e83106002623b6861d930703f5b84f010d).
// All017 Nest/example identities remain byte-for-byte above; original archives are unchanged.
const templateFreeze022 = Object.freeze({
  'fixtures/consumers/core-only/src/main.ts': '58599161798d74b3f04948f6fc1c1f46eb49eff87b666f8bd0723b43af75a08f',
});
const templateFreeze024 = Object.freeze({
  ...templateFreeze022,
  'fixtures/consumers/core-only/src/main.ts': 'ff41d00287f4485bb4a0c6f7dd47275e9bcebb389490152ad611cb2eb1219ec0',
});
const templateTargets = [
  'fixtures/consumers/nest-esm/package.json', 'fixtures/consumers/nest-esm/tsconfig.json',
  'fixtures/consumers/nest-esm/src/main.ts', 'fixtures/consumers/nest-esm/src/contracts.types.ts',
  'fixtures/consumers/core-only/package.json', 'fixtures/consumers/core-only/tsconfig.json', 'fixtures/consumers/core-only/src/main.ts',
  'examples/nest-http/package.json', 'examples/nest-http/tsconfig.json', 'examples/nest-http/src/main.ts', 'examples/nest-http/README.md',
];
type FrozenTemplate = Readonly<{ targetPath: string; producedSha256: string; sourceUtf8: string }>;

/** Private structural seam shared with tests; copyConsumerTemplate ALWAYS pins raw bytes first. */
export function reconcileTemplateInventory(parentValue: unknown, amendmentValue: unknown): readonly FrozenTemplate[] {
  const parent = object(parentValue), amendment = exact(amendmentValue, ['schemaVersion', 'parentSha256', 'amendments']);
  if (parent.schemaVersion !== 1 || !Array.isArray(parent.candidates) || parent.candidates.length !== 11
    || amendment.schemaVersion !== 1 || amendment.parentSha256 !== TEMPLATE_PARENT_ORIGINAL_SHA256
    || !Array.isArray(amendment.amendments) || amendment.amendments.length !== 2) return failure();
  const candidates = new Map<string, FrozenTemplate>();
  for (const raw of parent.candidates) {
    const candidate = object(raw), targetPath = safeRelative(candidate.targetPath);
    const sourceUtf8 = text(candidate.sourceUtf8, 16 * 1024 * 1024), producedSha256 = hash(candidate.producedSha256);
    if (!templateTargets.includes(targetPath) || candidates.has(targetPath) || sha(sourceUtf8) !== producedSha256
      || integer(candidate.utf8Bytes, 16 * 1024 * 1024) !== Buffer.byteLength(sourceUtf8)) return failure();
    candidates.set(targetPath, Object.freeze({ targetPath, sourceUtf8, producedSha256 }));
  }
  const amended = new Set<string>();
  for (const raw of amendment.amendments) {
    const entry = exact(raw, ['targetPath', 'beforeSha256', 'afterSha256', 'sourceUtf8']), targetPath = safeRelative(entry.targetPath);
    if (!['fixtures/consumers/nest-esm/package.json', 'examples/nest-http/package.json'].includes(targetPath)
      || amended.has(targetPath)) return failure();
    const before = candidates.get(targetPath); if (!before || hash(entry.beforeSha256) !== before.producedSha256) return failure();
    const sourceUtf8 = text(entry.sourceUtf8, 65536), producedSha256 = hash(entry.afterSha256);
    if (sha(sourceUtf8) !== producedSha256) return failure();
    const original = object(parsed(before.sourceUtf8)), devDependencies = object(original.devDependencies);
    if (Object.hasOwn(devDependencies, '@types/express')) return failure();
    // Only this devDependency may change. Runtime dependencies, scripts, engines,
    // compiler flags and every other JSON field retain their original semantics.
    same(parsed(sourceUtf8), { ...original, devDependencies: { ...devDependencies, '@types/express': '5.0.6' } });
    amended.add(targetPath); candidates.set(targetPath, Object.freeze({ targetPath, sourceUtf8, producedSha256 }));
  }
  return Object.freeze([...candidates.values()]);
}

/** The only additional amendment authorized by ADR0010; not a migration engine. */
export function applyMysql2TemplateAmendment(candidates: readonly FrozenTemplate[], value: unknown): readonly FrozenTemplate[] {
  const amendment = exact(value, ['schemaVersion', 'parentSha256', 'amendments']);
  if (amendment.schemaVersion !== 1 || amendment.parentSha256 !== TEMPLATE_AMENDMENT_SHA256
    || !Array.isArray(amendment.amendments) || amendment.amendments.length !== 2 || candidates.length !== 11) return failure();
  const result = new Map(candidates.map(candidate => [candidate.targetPath, candidate])), seen = new Set<string>();
  if (result.size !== 11) return failure();
  for (const raw of amendment.amendments) {
    const entry = exact(raw, ['targetPath', 'beforeSha256', 'afterSha256', 'sourceUtf8']), name = safeRelative(entry.targetPath);
    if (!['fixtures/consumers/nest-esm/package.json', 'examples/nest-http/package.json'].includes(name) || seen.has(name)) return failure();
    const before = result.get(name); if (!before || hash(entry.beforeSha256) !== before.producedSha256) return failure();
    const original = object(parsed(before.sourceUtf8)), devDependencies = object(original.devDependencies);
    if (devDependencies['@types/express'] !== '5.0.6' || Object.hasOwn(devDependencies, 'mysql2')) return failure();
    const sourceUtf8 = text(entry.sourceUtf8, 65536), producedSha256 = hash(entry.afterSha256);
    if (sha(sourceUtf8) !== producedSha256) return failure();
    same(parsed(sourceUtf8), { ...original, devDependencies: { ...devDependencies, mysql2: '3.24.6' } });
    seen.add(name); result.set(name, Object.freeze({ targetPath: name, sourceUtf8, producedSha256 }));
  }
  return Object.freeze([...result.values()]);
}

function templateParents(filename: string): void {
  for (let parent = path.dirname(filename); ; parent = path.dirname(parent)) {
    const stat = fs.lstatSync(parent); if (!stat.isDirectory() || stat.isSymbolicLink()) return failure();
    if (parent === path.dirname(parent)) break;
  }
}
function templateBytes(filename: string, maximum: number): Buffer {
  absolute(filename); templateParents(filename);
  const fd = fs.openSync(filename, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
  try {
    const before = fs.fstatSync(fd, { bigint: true });
    if (!before.isFile() || before.nlink !== 1n || before.size > BigInt(maximum) || Number(before.mode) & 0o7000) return failure();
    const buffer = Buffer.alloc(Number(before.size) + 1);
    if (fs.readSync(fd, buffer, 0, buffer.length, 0) !== Number(before.size)) return failure();
    const after = fs.fstatSync(fd, { bigint: true }), current = fs.lstatSync(filename, { bigint: true });
    for (const key of ['dev', 'ino', 'size', 'mode', 'nlink', 'uid', 'gid', 'mtimeNs', 'ctimeNs'] as const) {
      if (before[key] !== after[key] || after[key] !== current[key]) return failure();
    }
    if (!current.isFile() || current.isSymbolicLink()) return failure();
    templateParents(filename);
    return buffer.subarray(0, Number(before.size));
  } finally { fs.closeSync(fd); }
}

/** Actual runtime copier; only the explicit closed017 overrides may differ. */
export function copyConsumerTemplate(workspace: string, lane: InstallScope, target: string, artifact: string): void {
  absolute(workspace); absolute(target); absolute(artifact);
  if (!['core-only', 'nest-esm', 'example', 'postgres-js-esm'].includes(lane) || !artifact.endsWith('.tgz')) return failure();
  const archive = templateBytes(path.join(workspace, 'docs/implementation/evidence/014-pg-owned-consumer-templates.json'), 16 * 1024 * 1024);
  const amendment = templateBytes(path.join(workspace, 'docs/implementation/evidence/014-template-manifest-amendments.json'), 65536);
  if (sha(archive) !== TEMPLATE_PARENT_SHA256 || sha(amendment) !== TEMPLATE_AMENDMENT_SHA256) return failure();
  const mysql2Amendment = templateBytes(path.join(workspace, 'docs/implementation/evidence/014-mysql2-consumer-template-amendments.json'), 65536);
  if (sha(mysql2Amendment) !== MYSQL2_AMENDMENT_SHA256) return failure();
  const candidates = applyMysql2TemplateAmendment(reconcileTemplateInventory(parsed(archive.toString('utf8')), parsed(amendment.toString('utf8'))), parsed(mysql2Amendment.toString('utf8')));
  // Verify ALL11, including the other lanes, before creating any destination.
  const currentBytes = new Map<string, string>();
  for (const candidate of candidates) {
    const bytes = templateBytes(path.join(workspace, candidate.targetPath), 16 * 1024 * 1024);
    const expected = candidate.targetPath.endsWith('/package.json') ? candidate.producedSha256
      : candidate.targetPath === 'fixtures/consumers/core-only/src/main.ts' ? templateFreeze024[candidate.targetPath]
      : templateFreeze017[candidate.targetPath] ?? candidate.producedSha256;
    const body = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    if (sha(bytes) !== expected || sha(body) !== expected) return failure();
    currentBytes.set(candidate.targetPath, body);
  }
  // New024 templates have their own literal preimages, never learned from the checkout.
  for (const [targetPath, producedSha256] of Object.entries(postgresJsTemplates024)) {
    const bytes = templateBytes(path.join(workspace, targetPath), 16 * 1024 * 1024);
    const sourceUtf8 = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    if (sha(bytes) !== producedSha256 || sha(sourceUtf8) !== producedSha256) return failure();
    currentBytes.set(targetPath, sourceUtf8);
  }
  const template = lane === 'example' ? 'examples/nest-http' : 'fixtures/consumers/' + lane;
  templateParents(target); fs.mkdirSync(target, { mode: 0o700 });
  for (const candidate of [...candidates, ...Object.entries(postgresJsTemplates024).map(([targetPath, producedSha256]) => ({ targetPath, producedSha256, sourceUtf8: currentBytes.get(targetPath)! }))]) {
    if (!candidate.targetPath.startsWith(template + '/')) continue;
    const body = currentBytes.get(candidate.targetPath); if (body === undefined) return failure();
    const relative = candidate.targetPath.slice(template.length + 1), destination = path.join(target, relative);
    fs.mkdirSync(path.dirname(destination), { recursive: true, mode: 0o700 });
    if (relative === 'package.json') {
      const metadata = object(parsed(body)), dependencies = object(metadata.dependencies);
      if (dependencies['@rls-drizzle/tenancy-internal'] !== 'file:__014_TGZ_ABSOLUTE_PATH__') return failure();
      dependencies['@rls-drizzle/tenancy-internal'] = 'file:' + artifact;
      const materialized = JSON.stringify({ ...metadata, dependencies }, null, 2) + '\n';
      const original = object(parsed(materialized)), dep = object(original.dependencies);
      dep['@rls-drizzle/tenancy-internal'] = 'file:__014_TGZ_ABSOLUTE_PATH__'; same({ ...original, dependencies: dep }, parsed(body));
      fs.writeFileSync(destination, materialized, { flag: 'wx', mode: 0o600 });
    } else fs.writeFileSync(destination, body, { flag: 'wx', mode: 0o600 });
  }
}

const undefinedProjection = [
  ['cockroach-policy-14', 'cockroach-core/policies.d.ts', 14, 15, 'a100a6179873cec789e196a6f15372e431937d8ea695df9504f41195b0553a95'],
  ['cockroach-role-7', 'cockroach-core/roles.d.ts', 7, 15, 'd2c0f107b4a98b77826dc333ad6e81f8ae29cf44caed382ed76daef702793fd6'],
  ['pg-policy-14', 'pg-core/policies.d.ts', 14, 15, '70cf65fc3f3f463b6aa8d7168e782d2ff1f9507fb605e42e6410a3d83ba0eae0'],
  ['pg-role-8', 'pg-core/roles.d.ts', 8, 15, 'ddf89967e7c21098e8ed19b7cf09b7f253840ba0fd8ef06df15aa89732ac3631'],
] as const;
const installedUndefinedDeclarationHashes: Readonly<Record<string, string>> = {
  'cockroach-core/policies.d.ts': '6ba1f687798b873da1275f44f7a1ee6f040a0cab3a68b1984eb3cffec56ab004',
  'cockroach-core/roles.d.ts': '59d610e7c49bb527008cba3a4f00d654949557f349c3904e240e6c1707b657cf',
  'pg-core/policies.d.ts': 'adbdec0762f170c76bd0e9576f71efae58a32082906a318e98e55e03959868e1',
  'pg-core/roles.d.ts': 'be087003112f00fe86879f7692c3d6b3aa84b9ed4436c981d4b8413f8d382967',
};
const typesPatchMember = 'compat/drizzle-rc5-exact-optional-types.mjs';
const typesPatchRecipeHash = '4e79ce32ccb5de4afe2de028276fb0b07a060848c98c3810fc35422be5a05649';
interface PatchFile { readonly path: string; readonly beforeBytes: number; readonly afterBytes: number; readonly beforeSha256: string; readonly afterSha256: string; }
interface PatchRecipe { readonly files: readonly PatchFile[]; readonly runtimeWitnesses: readonly Readonly<{ path: string; sha256: string }>[]; }
function patchRecipe(source: string): PatchRecipe {
  const match = /\/\* RECIPE-BEGIN \*\/ ([\s\S]*?) \/\* RECIPE-END \*\//.exec(source);
  if (!match?.[1]) return failure();
  const raw = parsed(match[1]); if (sha(canonical(raw)) !== typesPatchRecipeHash) return failure();
  const value = object(raw);
  if (!Array.isArray(value.files) || !Array.isArray(value.runtimeWitnesses)) return failure();
  return { files: value.files.map((item: unknown) => {
    const file = object(item); return { path: safeRelative(file.path), beforeBytes: integer(file.beforeBytes), afterBytes: integer(file.afterBytes),
      beforeSha256: hash(file.beforeSha256), afterSha256: hash(file.afterSha256) };
  }), runtimeWitnesses: value.runtimeWitnesses.map((item: unknown) => {
    const file = object(item); return { path: safeRelative(file.path), sha256: hash(file.sha256) };
  }) };
}
function drizzleFiles(directory: string): Record<string, string> {
  const root = path.join(directory, 'node_modules/drizzle-orm'), entries: [string, string][] = [];
  const visit = (folder: string) => {
    templateParents(path.join(folder, '_'));
    for (const name of fs.readdirSync(folder).sort()) {
      const filename = path.join(folder, name), stat = fs.lstatSync(filename);
      if (stat.isSymbolicLink()) return failure();
      if (stat.isDirectory()) visit(filename);
      else entries.push([path.relative(root, filename), regular(filename, 16 * 1024 * 1024).identity.sha256]);
    }
  };
  visit(root); return Object.fromEntries(entries);
}
/** Physical all-or-none admission. The receipt alone is deliberately insufficient. */
export function inspectInstalledTypesPatch(directory: string, expected: 'PRISTINE' | 'PATCHED', helperSource: string): Readonly<{
  files: readonly Readonly<{ path: string; utf8: string; sha256: string; bytes: number }>[];
  runtimeWitnesses: readonly Readonly<{ path: string; utf8: string; sha256: string }>[];
  full: Readonly<Record<string, string>>; control: Readonly<Record<string, string>>; controlUtf8: Readonly<Record<string, string>>;
}> {
  const recipe = patchRecipe(helperSource);
  for (const [name, expectedHash] of [
    ['singlestore/driver.d.ts', 'dea36fda5419b27976bb16f3517ee287d7bbc2d6cf0506c702651507b9bd62b0'],
    ['singlestore/session.d.ts', 'c1a3ddb0ae534c79bc237da49938977217676beb27e66580d57045f184ea1699'],
  ] as const) if (regular(path.join(directory, 'node_modules/drizzle-orm', name), 1024 * 1024).identity.sha256 !== expectedHash) return failure();
  const lock = object(object(parsed(regular(path.join(directory, 'package-lock.json')).bytes.toString('utf8'))).packages);
  const orm = object(parsed(regular(path.join(directory, 'node_modules/drizzle-orm/package.json')).bytes.toString('utf8')));
  const entry = object(lock['node_modules/drizzle-orm']);
  if (Object.keys(lock).filter(name => /(^|\/)node_modules\/drizzle-orm$/.test(name)).length !== 1 || orm.name !== 'drizzle-orm'
    || orm.version !== '1.0.0-rc.5' || entry.version !== orm.version || entry.link === true
    || entry.resolved !== 'https://registry.npmjs.org/drizzle-orm/-/drizzle-orm-1.0.0-rc.5.tgz'
    || entry.integrity !== 'sha512-7BMYTsAZbQ9DcQCtLG4G202Hq6nc/e8o1EBKN6nBweRI8EGPFe/VdyvWQCsU9fuZSiRjNpELolUSi//JFBq+lw==') return failure();
  const files = recipe.files.map(file => {
    const read = regular(path.join(directory, 'node_modules/drizzle-orm', file.path), 1024 * 1024);
    const digest = expected === 'PATCHED' ? file.afterSha256 : file.beforeSha256, bytes = expected === 'PATCHED' ? file.afterBytes : file.beforeBytes;
    if (read.identity.sha256 !== digest || read.bytes.length !== bytes) return failure();
    return { path: file.path, utf8: read.bytes.toString('utf8'), sha256: digest, bytes };
  });
  const runtimeWitnesses = recipe.runtimeWitnesses.map(file => {
    const read = regular(path.join(directory, 'node_modules/drizzle-orm', file.path), 1024 * 1024);
    if (read.identity.sha256 !== file.sha256) return failure();
    return { ...file, utf8: read.bytes.toString('utf8') };
  });
  const controlUtf8 = Object.fromEntries(['package.json', 'package-lock.json', 'node_modules/drizzle-orm/package.json'].map(name => [name, regular(path.join(directory, name), 1024 * 1024).bytes.toString('utf8')]));
  const control = Object.fromEntries(Object.entries(controlUtf8).map(([name, value]) => [name, sha(value)]));
  try { fs.lstatSync(path.join(directory, 'node_modules/drizzle-orm/.drizzle-rc5-eopt-lease')); return failure(); }
  catch (reason) { if (!(reason instanceof Error && 'code' in reason && reason.code === 'ENOENT')) throw reason; }
  return { files, runtimeWitnesses, full: drizzleFiles(directory), control, controlUtf8 };
}
function exactUndefined(diagnostics: readonly Diagnostic[]): boolean {
  const expected: Diagnostic[] = undefinedProjection.map(([, name, line, column, messageSha256]) => ({ code: 'TS2420',
    location: { kind: 'file', fileLabel: 'dependency/drizzle-orm/' + name, line, column }, messageSha256 }));
  return canonical(diagnostics.map(canonical).sort()) === canonical(expected.map(canonical).sort());
}
/** Private admission seam; physical pins are independently checked in the sandbox. */
export function classifyInstalledCompiler(check: CompilerCheck, scope: InstallScope, emitter = false): 'CLEAN' | 'EXACT_FOUR_WAIVER' | 'BLOCKED' {
  if (check.kind !== 'checked' || check.source.kind !== 'command' || !check.diagnosticsComplete || check.process.kind !== 'started') return 'BLOCKED';
  const p = check.process, o = check.options;
  if (p.signal !== null || !p.closed || p.spawnFailed || p.deadlineHit || p.outputLimitHit || p.pid.kind !== 'observed' || !Number.isSafeInteger(p.pid.value) || p.pid.value < 1
    || !o.strict || o.skipLibCheck || !o.exactOptionalPropertyTypes || !o.noUncheckedIndexedAccess
    || o.module !== 'NodeNext' || o.moduleResolution !== 'NodeNext') return 'BLOCKED';
  if (p.nativeExit === 0 && check.diagnostics.length === 0 && o.noEmitOnError) return 'CLEAN';
  return scope !== 'core-only' && p.nativeExit === (emitter ? 2 : 1) && o.noEmitOnError === !emitter
    && exactUndefined(check.diagnostics) ? 'EXACT_FOUR_WAIVER' : 'BLOCKED';
}
export function installedNegativeLocals(check: CompilerCheck, baseline: CompilerCheck, scope: InstallScope, count: 23 | 11): readonly Diagnostic[] {
  if (classifyInstalledCompiler(baseline, scope) === 'BLOCKED' || check.kind !== 'checked' || baseline.kind !== 'checked'
    || check.source.kind !== 'command' || !check.diagnosticsComplete || check.process.kind !== 'started'
    || check.process.nativeExit !== 1 || check.process.signal !== null || !check.process.closed || check.process.spawnFailed
    || check.process.deadlineHit || check.process.outputLimitHit) return failure();
  same(check.options, baseline.options);
  const local = check.diagnostics.filter(d => d.location.kind === 'file' && d.location.fileLabel === 'consumer/src/contracts.types.ts');
  const upstream = check.diagnostics.filter(d => !local.includes(d));
  if (local.length !== count) return failure();
  same(upstream.map(canonical).sort(), baseline.diagnostics.map(canonical).sort());
  return local;
}
export function restoreInstalledNegativeSource(filename: string, source: string): void {
  if (sha(source) !== '6a0ab652da5c1ea5b2cd7aef1b93b733bc0b9d30945aaaa83c090809efbb2cef') return failure();
  templateParents(filename); fs.writeFileSync(filename, source);
  if (regular(filename).identity.sha256 !== sha(source)) return failure();
}
function installedInputSnapshot(directory: string, dependencies = true): Record<string, string> {
  const files: [string, string][] = [];
  const visit = (folder: string) => {
    templateParents(path.join(folder, '_')); const stat = fs.lstatSync(folder); if (!stat.isDirectory() || stat.isSymbolicLink()) return failure();
    for (const name of fs.readdirSync(folder).sort()) {
      const filename = path.join(folder, name), relative = path.relative(directory, filename), item = fs.lstatSync(filename);
      if (item.isSymbolicLink()) {
        const resolved = fs.realpathSync(filename);
        if (!relative.includes('/.bin/') || !resolved.startsWith(path.join(directory, 'node_modules') + path.sep)) return failure();
        files.push([relative, sha('link:' + path.relative(directory, resolved) + ':' + regular(resolved, 256 * 1024 * 1024).identity.sha256)]);
      } else if (item.isDirectory()) visit(filename);
      else files.push([relative, regular(filename, 256 * 1024 * 1024).identity.sha256]);
    }
  };
  for (const name of dependencies ? ['src', 'node_modules'] : ['src']) visit(path.join(directory, name));
  for (const name of dependencies ? ['package.json', 'package-lock.json', 'tsconfig.json'] : ['package.json', 'tsconfig.json']) files.push([name, regular(path.join(directory, name)).identity.sha256]);
  return Object.fromEntries(files.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
}
export function verifyInstalledCompilerPins(directory: string, scope: InstallScope, expectedNativeSha256: string, expectedPatch: 'PRISTINE' | 'PATCHED' = 'PATCHED'): InstalledEmissionProof['versions'] {
  const lock = object(object(parsed(regular(path.join(directory, 'package-lock.json')).bytes.toString('utf8'))).packages);
  const version = (name: string, expected: string): string => {
    const file = path.join(directory, 'node_modules', name, 'package.json');
    if (fs.realpathSync(file) !== file) return failure();
    const metadata = object(parsed(regular(file).bytes.toString('utf8'))), entry = object(lock['node_modules/' + name]);
    if (metadata.version !== expected || entry.version !== expected || entry.link === true) return failure();
    return expected;
  };
  const typescript = version('typescript', '7.0.2'); version('@typescript/typescript-' + process.platform + '-' + process.arch, '7.0.2');
  // Binary identity only, not borrowed library diagnostics/admission.
  const native = path.join(directory, 'node_modules/@typescript/typescript-' + process.platform + '-' + process.arch, 'lib/tsc');
  if (regular(native, 256 * 1024 * 1024).identity.sha256 !== hash(expectedNativeSha256)) return failure();
  if (scope === 'core-only') return { typescript, drizzle: 'NOT_USED', mysql2: 'NOT_INSTALLED' };
  if (expectedPatch === 'PRISTINE') {
    // Historical fixture branch; never selected by the current runner.
    for (const [name, expected] of Object.entries(installedUndefinedDeclarationHashes)) {
      if (regular(path.join(directory, 'node_modules/drizzle-orm', name)).identity.sha256 !== expected) return failure();
    }
  } else inspectInstalledTypesPatch(directory, 'PATCHED', regular(path.join(directory, 'node_modules/@rls-drizzle/tenancy-internal', typesPatchMember), 1024 * 1024).bytes.toString('utf8'));
  return { typescript, drizzle: version('drizzle-orm', '1.0.0-rc.5'), mysql2: version('mysql2', '3.24.6') };
}
function installedGraph(output: string, directory: string): readonly string[] {
  const graph = output.replaceAll('\r\n', '\n').split('\n').filter(line => path.isAbsolute(line) && /\.[cm]?tsx?$/.test(line));
  if (!graph.length || new Set(graph).size !== graph.length || graph.some(file => !file.startsWith(directory + path.sep) || fs.realpathSync(file) !== file)) return failure();
  return graph;
}
export function parseInstalledEmission(output: string, directory: string): Readonly<{ checkerOutput: string; emitted: readonly string[] }> {
  if (output.includes('\u001b') || output && !output.endsWith('\n')) return failure();
  const lines: string[] = [], emitted: string[] = [];
  for (const line of output.replaceAll('\r\n', '\n').split('\n')) {
    if (line.startsWith('TSFILE: ')) {
      const file = line.slice(8); absolute(file); emitted.push(file); lines.push('');
    } else lines.push(line);
  }
  const checkerOutput = lines.join('\n'); installedDiagnostics(checkerOutput, directory);
  return { checkerOutput, emitted };
}
/** Complete output inventory, not an existence check for main.js. */
export function verifyInstalledEmission(directory: string, staging: CreatedDirectory, effective: unknown, emitted: readonly string[]): InstalledEmissionProof['files'] {
  absolute(directory); absolute(staging.path);
  matchDirectory(staging);
  if ((fs.lstatSync(staging.path).mode & 0o7777) !== 0o700) return failure();
  const config = object(effective), options = object(config.compilerOptions);
  if (options.strict !== true || options.exactOptionalPropertyTypes !== true || options.noUncheckedIndexedAccess !== true
    || options.skipLibCheck !== false || options.noEmitOnError !== true) return failure();
  if (path.dirname(staging.path) !== directory || !/^\.g5-emission-[A-Za-z0-9]+$/.test(path.basename(staging.path)) && path.basename(staging.path) !== 'dist') return failure();
  if (!Array.isArray(config.files) || !config.files.length || typeof options.rootDir !== 'string' || path.resolve(directory, options.rootDir) !== path.join(directory, 'src')
    || options.incremental === true || options.composite === true || options.outFile || options.emitDeclarationOnly || options.noCheck === true) return failure();
  const expected: string[] = [];
  for (const raw of config.files) {
    const source = path.resolve(directory, text(raw));
    if (!source.startsWith(path.join(directory, 'src') + path.sep) || !source.endsWith('.ts')) return failure();
    if (source.endsWith('.d.ts')) continue;
    const relative = path.relative(path.join(directory, 'src'), source).slice(0, -3);
    expected.push(relative + '.js'); if (options.sourceMap === true) expected.push(relative + '.js.map');
    if (options.declaration === true) { expected.push(relative + '.d.ts'); if (options.declarationMap === true) expected.push(relative + '.d.ts.map'); }
  }
  if (expected.length === 0) return failure();
  const files: { path: string; sha256: string; bytes: number }[] = [];
  const visit = (folder: string) => {
    const stat = fs.lstatSync(folder); if (!stat.isDirectory() || stat.isSymbolicLink() || stat.mode & 0o7000) return failure();
    for (const name of fs.readdirSync(folder)) {
      const filename = path.join(folder, name), stat = fs.lstatSync(filename);
      if (stat.isSymbolicLink()) return failure();
      if (stat.isDirectory()) visit(filename);
      else { const read = regular(filename); if (read.bytes.length === 0) return failure();
        files.push({ path: path.relative(staging.path, filename), sha256: read.identity.sha256, bytes: read.bytes.length }); }
    }
  };
  visit(staging.path); matchDirectory(staging);
  same(files.map(f => f.path).sort(), expected.sort());
  if (emitted.some(name => !path.isAbsolute(name) || path.normalize(name) !== name || !name.startsWith(staging.path + path.sep))) return failure();
  same(emitted.map(name => path.relative(staging.path, name)).sort(), expected);
  return files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
}

/** ADR0010: installed native errors stay errors; only exact four may emit experimentally. */
async function prepareInstalledSandbox(request: ValidatedLaneRequest, lane: 'core-only' | 'nest-esm' | 'example' | 'postgres-js-esm',
  artifact: string, identity: CandidateIdentity, signal: AbortSignal, state: RuntimeState): Promise<PreparedInstallation> {
  const observed = observeLaunch(request.launchProof, signal.aborted);
  validateLaneRequest({ authorized: true, mode: request.mode, runDir: request.runDir,
    ...(request.artifactPath === null ? {} : { artifactPath: request.artifactPath }) }, request.launchProof, observed);
  if (sha(fs.readFileSync(artifact)) !== identity.artifact.sha256) return failure();
  const root = request.authority.packageRoot.path, workspace = path.resolve(root, '../..');
  const target = path.join(request.authority.transient.path, lane);
  copyConsumerTemplate(workspace, lane, target, artifact);
  const copiedInputs = installedInputSnapshot(target, false);
  const copiedPackage = parsed(regular(path.join(target, 'package.json')).bytes.toString('utf8'));
  const copiedConfig = parsed(regular(path.join(target, 'tsconfig.json')).bytes.toString('utf8'));
  const home = path.join(target, 'home'), cache = path.join(target, 'cache'), temporary = path.join(target, 'tmp');
  for (const dir of [home, cache, temporary]) fs.mkdirSync(dir, { mode: 0o700 });
  const userconfig = path.join(target, 'user.npmrc'), globalconfig = path.join(target, 'global.npmrc');
  for (const filename of [userconfig, globalconfig]) fs.writeFileSync(filename, '', { flag: 'wx', mode: 0o600 });
  const environment: NodeJS.ProcessEnv = { PATH: path.dirname(PINNED_NODE) + ':/usr/bin:/bin:/usr/sbin:/sbin', HOME: home, TMPDIR: temporary,
    LANG: 'C', LC_ALL: 'C', TZ: 'UTC', npm_config_cache: cache, npm_config_userconfig: userconfig,
    npm_config_globalconfig: globalconfig, npm_config_engine_strict: 'true', npm_config_registry: 'https://registry.npmjs.org/' };
  const commands: CapturedCommand[] = [];
  const execute = async (command: string, args: readonly string[], milliseconds: number) => {
    validateLaneRequest({ authorized: true, mode: request.mode, runDir: request.runDir,
      ...(request.artifactPath === null ? {} : { artifactPath: request.artifactPath }) }, request.launchProof, observeLaunch(request.launchProof, signal.aborted));
    if (sha(fs.readFileSync(artifact)) !== identity.artifact.sha256) return failure();
    const commandId: CommandId = command === PINNED_NPM ? args[0] === 'ci' ? 'CI' : 'INSTALL'
      : args.includes('--apply') ? 'TYPES_PATCH' : args.includes('--showConfig') ? 'CONFIG' : args.includes('--listEmittedFiles') ? 'BUILD' : 'TYPES';
    const result = await runtimeCommand(state, commandId, lane, null, command, args, target, environment, signal, milliseconds);
    commands.push(result); return result;
  };
  const install = await execute(PINNED_NPM, ['install', '--engine-strict'], 180000); if (!commandSettled(install, signal) || install.exit !== 0) return failure();
  const lockFile = path.join(target, 'package-lock.json'), lockBytes = readEvidenceLock(state, lockFile), lock = object(parsed(lockBytes.toString('utf8')));
  const lockSha256 = sha(lockBytes), graphSha256 = sha(canonical(object(lock.packages)));
  retainLockEvidence(state, identity, lane, target, lockBytes, graphSha256);
  const ci = await execute(PINNED_NPM, ['ci', '--engine-strict'], 180000); if (!commandSettled(ci, signal) || ci.exit !== 0 || sha(fs.readFileSync(lockFile)) !== lockSha256) return failure();
  const installedDirectory = path.join(target, 'node_modules', identity.package.name);
  const stat = fs.lstatSync(installedDirectory); if (!stat.isDirectory() || stat.isSymbolicLink()) return failure();
  const entry = object(object(lock.packages)['node_modules/' + identity.package.name]);
  const resolved = text(entry.resolved);
  if (entry.link === true || entry.integrity !== identity.artifact.sri || !resolved.startsWith('file:')
    || fs.realpathSync(path.resolve(target, resolved.slice(5))) !== artifact) return failure();
  const verifyInstallation = () => verifyInstalledContent(installedDirectory, identity);
  verifyInstallation();
  const physical024 = inspectDriverAbsence024(target, lane);
  retainRuntimeEvidence(state, lane + '-physical024.json', { format: 1, lane, physicalInventorySha256: physical024,
    artifactSha256: identity.artifact.sha256, invocationBindingSha256: request.invocationBindingSha256 });
  retainInstallationEvidence(state, identity, lane, target, lockBytes, graphSha256);
  if (lane === 'postgres-js-esm') {
    const helperPath = path.join(installedDirectory, postgresJsTypesMember), helper = regular(helperPath, 1024 * 1024);
    const declared = request.authority.packAuthority.expectedMembers.find(member => member.path === 'package/' + postgresJsTypesMember);
    if (!declared || declared.sha256 !== helper.identity.sha256) return failure();
    const recipe = inspectPostgresJsTypesRecipe(helper.bytes.toString('utf8'));
    const before = installedInputSnapshot(target);
    for (const file of recipe.files) if (before['node_modules/drizzle-orm/' + file.path] !== file.beforeSha256) return failure();
    const result = await execute(PINNED_NODE, [helperPath, '--apply', '--project-root', target], 120000);
    if (!commandSettled(result, signal) || result.exit !== 0 || result.stderr !== '') return failure();
    const receipt = object(parsed(result.stdout));
    if (receipt.stateBefore !== 'PRISTINE' || receipt.stateAfter !== 'PATCHED' || receipt.cleanupComplete !== true
      || receipt.recipeSha256 !== postgresJsTypesRecipeSha256 || receipt.helperSha256 !== helper.identity.sha256) return failure();
    const after = installedInputSnapshot(target), changed = new Map(recipe.files.map(file => ['node_modules/drizzle-orm/' + file.path, file]));
    same(Object.keys(before).sort(), Object.keys(after).sort());
    for (const [name, digest] of Object.entries(before)) {
      const file = changed.get(name);
      if (after[name] !== (file === undefined ? digest : file.afterSha256)) return failure();
    }
    retainRuntimeEvidence(state, lane + '-types022-apply.json', { format: 1, lane, artifactSha256: identity.artifact.sha256,
      commandOrdinal: state.commands.length, helperSha256: helper.identity.sha256, recipeSha256: postgresJsTypesRecipeSha256,
      stdout: result.stdout, before, after });
    verifyInstallation();
  }
  let typesPatch: InstalledEmissionProof['typesPatch'];
  let patchProof: unknown;
  if (lane !== 'core-only') {
    const helperPath = path.join(installedDirectory, typesPatchMember), helper = regular(helperPath, 1024 * 1024);
    const expected = request.authority.packAuthority.expectedMembers.find(member => member.path === 'package/' + typesPatchMember);
    if (!expected || expected.sha256 !== helper.identity.sha256 || expected.bytes !== helper.bytes.length) return failure();
    const helperUtf8 = helper.bytes.toString('utf8'), before = inspectInstalledTypesPatch(target, 'PRISTINE', helperUtf8);
    const result = await execute(PINNED_NODE, [helperPath, '--apply', '--project-root', target], 120000);
    if (!commandSettled(result, signal) || result.exit !== 0 || result.stderr !== '') return failure();
    const receipt = object(parsed(result.stdout));
    if (receipt.stateBefore !== 'PRISTINE' || receipt.stateAfter !== 'PATCHED' || receipt.action !== 'applied'
      || receipt.helperSha256 !== helper.identity.sha256 || receipt.recipeSha256 !== typesPatchRecipeHash || receipt.cleanupComplete !== true) return failure();
    const after = inspectInstalledTypesPatch(target, 'PATCHED', helperUtf8), recipe = patchRecipe(helperUtf8);
    same(before.control, after.control); same(before.runtimeWitnesses, after.runtimeWitnesses);
    const paths = new Set(recipe.files.map(file => file.path));
    same(Object.keys(before.full), Object.keys(after.full));
    for (const [name, digest] of Object.entries(before.full)) if (!paths.has(name) && after.full[name] !== digest) return failure();
    if (regular(helperPath, 1024 * 1024).identity.sha256 !== helper.identity.sha256) return failure();
    verifyInstallation();
    patchProof = { format: 1, runId: request.runId, invocationBindingSha256: request.invocationBindingSha256,
      artifactSha256: identity.artifact.sha256, scope: lane, commandOrdinal: state.commands.length,
      helperUtf8, helperSha256: helper.identity.sha256, recipeSha256: typesPatchRecipeHash,
      stdout: result.stdout, stderr: result.stderr, nativeExit: result.exit, before, after };
    typesPatch = { format: 1, commandOrdinal: state.commands.length, helperSha256: helper.identity.sha256,
      recipeSha256: typesPatchRecipeHash, proofSha256: sha(canonical(patchProof)) };
  }
  // Independent022 read-only physical evidence. No driver => NOT_REQUIRED, never autoapply.
  const helper022 = regular(path.join(installedDirectory, postgresJsTypesMember), 1024 * 1024);
  const recipe022 = inspectPostgresJsTypesRecipe(helper022.bytes.toString('utf8'));
  const declared022 = request.authority.packAuthority.expectedMembers.find(member => member.path === 'package/' + postgresJsTypesMember);
  if (!declared022 || declared022.sha256 !== helper022.identity.sha256 || declared022.mode !== 0o644 || !declared022.required) return failure();
  const lockedPackages022 = object(lock.packages), orm022 = object(parsed(regular(path.join(target, 'node_modules/drizzle-orm/package.json')).bytes.toString('utf8')));
  const lockedOrm022 = object(lockedPackages022['node_modules/drizzle-orm']);
  if (orm022.name !== recipe022.packageName || orm022.version !== recipe022.version || lockedOrm022.version !== recipe022.version
    || lockedOrm022.resolved !== recipe022.resolved || lockedOrm022.integrity !== recipe022.integrity || lockedOrm022.link === true
    || Object.keys(lockedPackages022).filter(name => /(^|\/)node_modules\/drizzle-orm$/.test(name)).length !== 1) return failure();
  const driverEntries022 = Object.keys(object(lock.packages)).filter(name => /(^|\/)node_modules\/postgres$/.test(name));
  if (driverEntries022.length !== (lane === 'postgres-js-esm' ? 1 : 0)) return failure();
  const driverPackages022: string[] = [];
  const scanDriver022 = (folder: string): void => {
    for (const item of fs.readdirSync(folder, { withFileTypes: true })) {
      if (item.name === '.bin') continue;
      const filename = path.join(folder, item.name);
      if (item.isSymbolicLink()) return failure();
      if (item.isDirectory()) scanDriver022(filename);
      else if (item.name === 'package.json') {
        const metadata = object(parsed(regular(filename).bytes.toString('utf8')));
        if (metadata.name === 'postgres') driverPackages022.push(filename);
        if (metadata.name === 'drizzle-orm' && filename !== path.join(target, 'node_modules/drizzle-orm/package.json')) return failure();
      }
    }
  };
  scanDriver022(path.join(target, 'node_modules'));
  if (driverPackages022.length !== (lane === 'postgres-js-esm' ? 1 : 0)) return failure();
  if (lane !== 'postgres-js-esm') {
    try { createRequire(path.join(target, 'package.json')).resolve('postgres'); return failure(); }
    catch (reason) { if (!(reason instanceof Error && 'code' in reason && reason.code === 'MODULE_NOT_FOUND')) throw reason; }
  }
  const files022 = recipe022.files.map(entry => {
    const read = regular(path.join(target, 'node_modules/drizzle-orm', entry.path));
    if (read.identity.sha256 !== (lane === 'postgres-js-esm' ? entry.afterSha256 : entry.beforeSha256)
      || read.bytes.length !== (lane === 'postgres-js-esm' ? entry.afterBytes : entry.beforeBytes)) return failure();
    return { path: entry.path, sha256: read.identity.sha256, bytes: read.bytes.length };
  });
  const witnesses022 = recipe022.runtimeWitnesses.map(entry => {
    const read = regular(path.join(target, 'node_modules/drizzle-orm', entry.path));
    if (read.identity.sha256 !== entry.sha256 || read.bytes.length !== entry.bytes) return failure();
    return { ...entry };
  });
  retainRuntimeEvidence(state, lane + '-types022-physical.json', { format: 1, recipeId: recipe022.id,
    recipeSha256: postgresJsTypesRecipeSha256, helperSha256: helper022.identity.sha256,
    packageIdentity: { name: recipe022.packageName, version: recipe022.version, resolved: recipe022.resolved, integrity: recipe022.integrity }, driverPresence: lane === 'postgres-js-esm' ? 'EXACT' : 'ABSENT', driverIdentity: lane === 'postgres-js-esm' ? { name: 'postgres', version: '4.1.0' } : null,
    requirement: lane === 'postgres-js-esm' ? 'REQUIRED' : 'NOT_REQUIRED', stateBefore: lane === 'postgres-js-esm' ? 'PATCHED' : 'PRISTINE', stateAfter: lane === 'postgres-js-esm' ? 'PATCHED' : 'PRISTINE', action: 'inspect', files: files022, runtimeWitnesses: witnesses022 });
  if (lane === 'core-only') {
    const forbidden = /^(@nestjs\/|reflect-metadata$|rxjs$|@opentelemetry\/|cache-manager$|bull(?:mq)?$|kafkajs$|mysql2$|mssql$|sqlite3$|better-sqlite3$)/;
    for (const [location, raw] of Object.entries(object(lock.packages))) {
      if (!location.includes('node_modules/')) continue;
      const metadata = object(raw); if (metadata.link === true) return failure();
      const name = location.slice(location.lastIndexOf('node_modules/') + 'node_modules/'.length);
      if (forbidden.test(name) && fs.existsSync(path.join(target, location))) return failure();
    }
  }
  const config = object(parsed(fs.readFileSync(path.join(target, 'tsconfig.json'), 'utf8'))), options = object(config.compilerOptions);
  for (const key of ['strict', 'exactOptionalPropertyTypes', 'noUncheckedIndexedAccess', 'noEmitOnError']) if (options[key] !== true) return failure();
  if (options.skipLibCheck !== false || options.module !== 'NodeNext' || options.moduleResolution !== 'NodeNext'
    || Object.hasOwn(options, 'paths') || Object.hasOwn(config, 'extends')) return failure();
  const tsPackage = path.join(target, 'node_modules/typescript/package.json'), ts = object(parsed(fs.readFileSync(tsPackage, 'utf8')));
  if (ts.version !== '7.0.2') return failure();
  const tsc = path.resolve(path.dirname(tsPackage), text(object(ts.bin).tsc));
  if (!tsc.startsWith(path.dirname(tsPackage) + path.sep) || fs.lstatSync(tsc).isSymbolicLink()) return failure();
  const versions = verifyInstalledCompilerPins(target, lane, request.authority.packAuthority.compilerIdentity), inputsBefore = installedInputSnapshot(target);
  if (inputsBefore['package-lock.json'] !== lockSha256) return failure();
  same(Object.fromEntries(Object.entries(copiedInputs).filter(([name]) => name.startsWith('src/'))),
    Object.fromEntries(Object.entries(inputsBefore).filter(([name]) => name.startsWith('src/'))));
  // Formatting alone is not an installation failure; semantic metadata stays fixed.
  const normalizedPackage = (value: unknown) => {
    const metadata = object(value), dependencies = object(metadata.dependencies), spec = text(dependencies['@rls-drizzle/tenancy-internal']);
    if (!spec.startsWith('file:') || fs.realpathSync(path.resolve(target, spec.slice(5))) !== artifact) return failure();
    dependencies['@rls-drizzle/tenancy-internal'] = 'file:__014_TGZ_ABSOLUTE_PATH__'; return { ...metadata, dependencies };
  };
  same(normalizedPackage(copiedPackage), normalizedPackage(parsed(regular(path.join(target, 'package.json')).bytes.toString('utf8'))));
  same(copiedConfig, parsed(regular(path.join(target, 'tsconfig.json')).bytes.toString('utf8')));
  const configResult = await execute(PINNED_NODE, [tsc, '-p', 'tsconfig.json', '--noEmit', '--pretty', 'false', '--listFiles', '--showConfig'], 120000);
  if (!commandSettled(configResult, signal) || configResult.exit !== 0 || configResult.stderr !== '') return failure();
  const effective = object(parsed(configResult.stdout)), effectiveOptions = object(effective.compilerOptions);
  for (const key of ['strict', 'exactOptionalPropertyTypes', 'noUncheckedIndexedAccess', 'noEmitOnError']) if (effectiveOptions[key] !== true) return failure();
  if (effectiveOptions.skipLibCheck !== false || effectiveOptions.noCheck === true || !Array.isArray(effective.files)
    || effectiveOptions.incremental === true || effectiveOptions.composite === true || effectiveOptions.outFile || effectiveOptions.emitDeclarationOnly === true
    || String(effectiveOptions.module).toLowerCase() !== 'nodenext' || String(effectiveOptions.moduleResolution).toLowerCase() !== 'nodenext') return failure();
  same(effective.files.map(f => path.relative(target, path.resolve(target, text(f)))).sort(),
    Object.keys(inputsBefore).filter(f => f.startsWith('src/') && f.endsWith('.ts')).sort());
  const baseline = await execute(PINNED_NODE, [tsc, '-p', 'tsconfig.json', '--noEmit', '--pretty', 'false', '--listFiles'], 120000);
  retainRuntimeEvidence(state, lane + '-types-native-' + state.commands.length + '.json', { format: 1, commandOrdinal: state.commands.length,
    nativeExit: baseline.exit, stdout: safeOutput(baseline.stdout, state, target), stderr: safeOutput(baseline.stderr, state, target) });
  const optionsEvidence: StrictOptions = { strict: true, skipLibCheck: false, exactOptionalPropertyTypes: true,
    noUncheckedIndexedAccess: true, noEmitOnError: true, module: 'NodeNext', moduleResolution: 'NodeNext' };
  const baselineCheck = compilerEvidence(baseline, state.commands.at(-1)?.ordinal, target, optionsEvidence, graphSha256);
  state.installations.set(lane, { identity, lockSha256, graphSha256, installedDirectory, compilerExit: baseline.exit });
  const installOrdinals = state.commands.filter(c => c.laneId === lane && ['INSTALL', 'CI'].includes(c.id)).map(c => c.ordinal);
  let negativesCheck: NegativeChecks = absentCheck('NOT_APPLICABLE');
  state.gates.set(lane, { laneId: lane, installationScope: lane, installCommandOrdinals: installOrdinals, typecheck: baselineCheck,
    build: absentCheck('NOT_STARTED'), negatives: negativesCheck, status: 'BLOCKED' });
  const admission = classifyInstalledCompiler(baselineCheck, lane);
  if (!commandSettled(baseline, signal) || admission !== 'CLEAN' || baseline.stderr !== '') {
    return { directory: target, identity, lockSha256, graphSha256, commands, compilerExit: baseline.exit, emitted: false, installedDirectory, environment,
      gate: { laneId: lane, installationScope: lane, installCommandOrdinals: installOrdinals, typecheck: baselineCheck,
        build: absentCheck('G5_BLOCKED'), negatives: absentCheck('G5_BLOCKED'), status: 'BLOCKED' } };
  }
  const baselineGraph = installedGraph(baseline.stdout, target);
  for (const root of effective.files) if (!baselineGraph.includes(path.resolve(target, text(root)))) return failure();
  if (lane === 'nest-esm') {
    const filename = path.join(target, 'src/contracts.types.ts'), source = fs.readFileSync(filename, 'utf8'), lines = source.split('\n');
    if (sha(source) !== '6a0ab652da5c1ea5b2cd7aef1b93b733bc0b9d30945aaaa83c090809efbb2cef') return failure();
    const expectedCodes = ['TS2339', 'TS2353', 'TS2769', 'TS2322', 'TS2540', 'TS2339', 'TS2339', 'TS2339', 'TS2551', 'TS2540', 'TS2554',
      'TS2339', 'TS2554', 'TS2741', 'TS2322', 'TS2339', 'TS2339', 'TS2353', 'TS2741', 'TS2322', 'TS2322', 'TS2322', 'TS2379'];
    const negatives = lines.flatMap((line, index) => {
      const match = /^\s*\/\/ @ts-expect-error negative=([\w-]+)$/.exec(line);
      return match?.[1] && isNegativeId(match[1]) ? [{ id: match[1], directive: index, statement: index + 1 }] : [];
    });
    if (negatives.length !== 23 || new Set(negatives.map(n => n.id)).size !== 23) return failure();
    let removed: CompilerCheck = absentCheck('NOT_STARTED'), repaired: CompilerCheck = absentCheck('NOT_STARTED');
    let contextual: ContextNegativeChecks = absentCheck('NOT_STARTED');
    try {
      for (const mode of ['removed', 'repaired']) {
        const changed = [...lines];
        for (const negative of negatives) {
          if (mode === 'removed') changed[negative.directive] = '';
          else changed[negative.statement] = negative.id === 'selected-result' ? "const wrong = '';"
            : negative.id === 'required-setting-key' ? 'const incomplete: TenantDatabaseOptions<typeof relations> = options;' : 'void 0;';
        }
        fs.writeFileSync(filename, changed.join('\n'));
        const result = await runtimeCommand(state, mode === 'removed' ? 'NEGATIVE_REMOVED' : 'NEGATIVE_REPAIRED', lane, null,
          PINNED_NODE, [tsc, '-p', 'tsconfig.json', '--noEmit', '--pretty', 'false', '--listFiles'], target, environment, signal, 120000);
        commands.push(result);
        retainRuntimeEvidence(state, lane + '-negative-native-' + state.commands.length + '.json', { format: 1, commandOrdinal: state.commands.length,
          nativeExit: result.exit, stdout: safeOutput(result.stdout, state, target), stderr: safeOutput(result.stderr, state, target) });
        const check = compilerEvidence(result, state.commands.at(-1)?.ordinal, target, optionsEvidence, graphSha256);
        if (mode === 'removed') removed = check; else repaired = check;
        if (!commandSettled(result, signal) || check.kind !== 'checked' || !check.diagnosticsComplete) return failure();
        installedNegativeLocals(check, baselineCheck, lane, 23);
        const diagnostics = installedDiagnostics(result.stdout, target).filter(d => d.file === filename);
        if (result.exit !== 1 || result.stderr !== '' || diagnostics.length !== 23) return failure();
        for (let index = 0; index < negatives.length; index++) {
          const negative = negatives[index]; if (!negative) return failure();
          const expectedLine = (mode === 'removed' ? negative.statement : negative.directive) + 1;
          const diagnostic = diagnostics.find(d => d.file === filename && d.line === expectedLine);
          if (!diagnostic || diagnostic.code !== (mode === 'removed' ? expectedCodes[index] : 'TS2578')) return failure();
          if (mode === 'repaired' && diagnostic.message !== "Unused '@ts-expect-error' directive.") return failure();
          if (mode === 'repaired' && diagnostic.column !== (lines[negative.directive]?.indexOf('//') ?? -1) + 1) return failure();
          if (mode === 'removed' && (!diagnostic.message || !lines[negative.statement]?.trim())) return failure();
          if (mode === 'removed') {
            const tokens: Record<NegativeId, readonly string[]> = { column: ['missing'], relation: ['missing'], value: ['string'], 'selected-result': ['number', 'string'],
              'readonly-metadata': ['tenantId', 'read-only'], 'pg-owned-no-native-query-alias': ['select'], 'pg-owned-query-view-no-transaction': ['transaction'],
              'pg-owned-query-view-no-client': ['$client'], 'pg-owned-no-setTransaction': ['setTransaction'], 'pg-owned-readonly-db': ['db', 'read-only'],
              'pg-owned-nested-options': ['1', '2'], 'pg-owned-no-savepoint-alias': ['savepoint'], 'missing-access': ['2', '1'], 'access-shape': ['principal'],
              result: ['number', 'string'], pool: ['pool'], bypass: ['withoutTenant'], snapshot: ['snapshot'], 'required-setting-key': ['settingKey'],
              'async-inject-arity': ['1', '2'], 'async-tuple-types': ['string', 'TenantAuthorizer'], 'unsupported-useClass': ['never'],
              'unsupported-useExisting-even-undefined': ['useExisting', 'undefined', 'exactOptionalPropertyTypes'] };
            if (!tokens[negative.id].every(token => diagnostic.message.includes(token))) return failure();
          }
        }
      }
    } finally {
      restoreInstalledNegativeSource(filename, source);
      state.gates.set(lane, { laneId: lane, installationScope: lane, installCommandOrdinals: installOrdinals, typecheck: baselineCheck,
        build: absentCheck('UPSTREAM_BLOCKED'), negatives: { kind: 'checked', caseIds: negatives.map(n => n.id), baseline: baselineCheck,
          removed, repaired, expectedSourceSha256: sha(source), restoredSourceSha256: sha(fs.readFileSync(filename)), contextual }, status: 'BLOCKED' });
    }
    // Separate perturbations: the legacy23 directives stay active in both compiles.
    const contextCases = [
      ['identity-no-organization', 193, 'TS2339', 'organization'], ['readonly-subject', 195, 'TS2540', 'subject'],
      ['readonly-profile', 197, 'TS2540', 'profile'], ['no-native-client', 199, 'TS2339', '$client'],
      ['nested-no-access', 201, 'TS2554', 'arguments'], ['readonly-accounts', 209, 'TS2339', 'push'],
      ['unknown-profile', 213, 'TS2322', 'client_selected_admin'], ['no-legacy-top-level-options', 215, 'TS2353', 'settingKey'],
      ['context-async-arity', 217, 'TS2322', '1'], ['context-no-useClass', 219, 'TS2322', 'never'],
      ['context-no-useExisting', 221, 'TS2379', 'useExisting'],
    ] as const;
    const contextDirectives = lines.flatMap((line, index) => /^\s*\/\/ @ts-expect-error context-negative=/.test(line) ? [index] : []);
    if (contextDirectives.length !== contextCases.length) return failure();
    for (const [index, item] of contextCases.entries()) {
      if (contextDirectives[index] !== item[1] - 2 || lines[item[1] - 2]?.trim() !== '// @ts-expect-error context-negative=' + item[0]) return failure();
    }
    let contextRemoved: CompilerCheck = absentCheck('NOT_STARTED'), contextRepaired: CompilerCheck = absentCheck('NOT_STARTED');
    try {
      for (const mode of ['removed', 'repaired'] as const) {
        const changed = [...lines];
        for (const [, statement] of contextCases) {
          if (mode === 'removed') changed[statement - 2] = '';
          else changed[statement - 1] = 'void 0;';
        }
        fs.writeFileSync(filename, changed.join('\n'));
        const result = await runtimeCommand(state, mode === 'removed' ? 'CONTEXT_NEGATIVE_REMOVED' : 'CONTEXT_NEGATIVE_REPAIRED', lane, null,
          PINNED_NODE, [tsc, '-p', 'tsconfig.json', '--noEmit', '--pretty', 'false', '--listFiles'], target, environment, signal, 120000);
        commands.push(result);
        retainRuntimeEvidence(state, lane + '-negative-native-' + state.commands.length + '.json', { format: 1, commandOrdinal: state.commands.length,
          nativeExit: result.exit, stdout: safeOutput(result.stdout, state, target), stderr: safeOutput(result.stderr, state, target) });
        const check = compilerEvidence(result, state.commands.at(-1)?.ordinal, target, optionsEvidence, graphSha256);
        if (mode === 'removed') contextRemoved = check; else contextRepaired = check;
        if (!commandSettled(result, signal) || check.kind !== 'checked' || !check.diagnosticsComplete || result.exit !== 1 || result.stderr !== '') return failure();
        installedNegativeLocals(check, baselineCheck, lane, 11);
        const diagnostics = installedDiagnostics(result.stdout, target).filter(d => d.file === filename);
        if (diagnostics.length !== contextCases.length) return failure();
        for (const [index, [, statement, code, token]] of contextCases.entries()) {
          const d = diagnostics[index];
          if (!d || d.file !== filename || d.line !== statement - (mode === 'repaired' ? 1 : 0)
             || d.code !== (mode === 'removed' ? code : 'TS2578')
             || (mode === 'removed' ? !d.message.includes(token) : d.message !== "Unused '@ts-expect-error' directive.")) return failure();
          if (mode === 'repaired' && d.column !== (lines[statement - 2]?.indexOf('//') ?? -1) + 1) return failure();
        }
      }
    } finally {
      restoreInstalledNegativeSource(filename, source);
      contextual = { kind: 'checked', caseIds: contextCases.map(item => item[0]), baseline: baselineCheck, removed: contextRemoved,
        repaired: contextRepaired, expectedSourceSha256: sha(source), restoredSourceSha256: sha(fs.readFileSync(filename)) };
      state.gates.set(lane, { laneId: lane, installationScope: lane, installCommandOrdinals: installOrdinals, typecheck: baselineCheck,
        build: absentCheck('UPSTREAM_BLOCKED'), negatives: { kind: 'checked', caseIds: negatives.map(n => n.id), baseline: baselineCheck,
          removed, repaired, expectedSourceSha256: sha(source), restoredSourceSha256: sha(fs.readFileSync(filename)), contextual }, status: 'BLOCKED' });
    }
    negativesCheck = { kind: 'checked', caseIds: negatives.map(n => n.id), baseline: baselineCheck, removed, repaired,
      expectedSourceSha256: sha(source), restoredSourceSha256: sha(fs.readFileSync(filename)), contextual };
  }
  same(installedInputSnapshot(target), inputsBefore);
  const destination = path.join(target, 'dist');
  try { fs.lstatSync(destination); return failure(); } catch (reason) { if (!(reason instanceof Error && 'code' in reason && reason.code === 'ENOENT')) throw reason; }
  const stagingPath = fs.mkdtempSync(path.join(target, '.g5-emission-')), stageStat = fs.lstatSync(stagingPath, { bigint: true });
  const staging: CreatedDirectory = { path: stagingPath, dev: String(stageStat.dev), ino: String(stageStat.ino) };
  let promoted = false, accepted = false;
  let emissionPrimary: Presence<unknown> = { present: false };
  try {
    if (fs.readdirSync(staging.path).length !== 0) return failure();
    const emitArgs = [tsc, '-p', 'tsconfig.json', '--noEmit', 'false', '--outDir', staging.path, '--pretty', 'false', '--listFiles', '--listEmittedFiles'];
    const emitConfig = await execute(PINNED_NODE, [...emitArgs, '--showConfig'], 120000);
    if (!commandSettled(emitConfig, signal) || emitConfig.exit !== 0 || emitConfig.stderr !== '') return failure();
    const emittedEffective = object(parsed(emitConfig.stdout)), emittedOptions = object(emittedEffective.compilerOptions);
    same(effective.files, emittedEffective.files);
    const stableOptions = (value: Record<string, unknown>) => Object.fromEntries(Object.entries(value).filter(([key]) => !['noEmit', 'noEmitOnError', 'outDir', 'listFiles', 'listEmittedFiles'].includes(key)));
    same(stableOptions(effectiveOptions), stableOptions(emittedOptions));
    if (emittedOptions.noEmitOnError !== (admission === 'CLEAN') || emittedOptions.noEmit !== undefined && emittedOptions.noEmit !== false
      || path.resolve(target, text(emittedOptions.outDir)) !== staging.path) return failure();
    const build = await execute(PINNED_NODE, emitArgs, 120000);
    const nativeRecord = retainRuntimeEvidence(state, lane + '-emit-native-' + state.commands.length + '.json', { format: 1, commandOrdinal: state.commands.length,
      nativeExit: build.exit, stdout: safeOutput(build.stdout, state, target), stderr: safeOutput(build.stderr, state, target) });
    let output: ReturnType<typeof parseInstalledEmission>;
    try { output = parseInstalledEmission(build.stdout, target); }
    catch {
      state.gates.set(lane, { laneId: lane, installationScope: lane, installCommandOrdinals: installOrdinals, typecheck: baselineCheck,
        build: compilerEvidence(build, state.commands.at(-1)?.ordinal, target, { ...optionsEvidence, noEmitOnError: admission === 'CLEAN' }, graphSha256), negatives: negativesCheck, status: 'BLOCKED' });
      retainRuntimeEvidence(state, lane + '-emission-rejected-' + state.commands.length + '.json', { format: 1, nativeExit: build.exit,
        stdout: safeOutput(build.stdout, state, target), stderr: safeOutput(build.stderr, state, target) });
      return failure();
    }
    const buildCheck = compilerEvidence({ ...build, stdout: output.checkerOutput }, state.commands.at(-1)?.ordinal, target,
      { ...optionsEvidence, noEmitOnError: admission === 'CLEAN' }, graphSha256);
    const gate: G5LaneGate = { laneId: lane, installationScope: lane, installCommandOrdinals: installOrdinals, typecheck: baselineCheck,
      build: buildCheck, negatives: negativesCheck, status: 'BLOCKED' }; state.gates.set(lane, gate);
    if (!commandSettled(build, signal) || build.stderr !== '' || classifyInstalledCompiler(buildCheck, lane, true) !== admission
      || baselineCheck.kind !== 'checked' || baselineCheck.source.kind !== 'command' || buildCheck.kind !== 'checked' || buildCheck.source.kind !== 'command'
      || baselineCheck.inputGraphSha256 !== buildCheck.inputGraphSha256) return failure();
    same(baselineCheck.diagnostics.map(canonical).sort(), buildCheck.diagnostics.map(canonical).sort());
    same(installedGraph(baseline.stdout, target).slice().sort(), installedGraph(output.checkerOutput, target).slice().sort());
    const files = verifyInstalledEmission(target, staging, effective, output.emitted), inputsAfter = installedInputSnapshot(target);
    const outputIdentities = Object.fromEntries(files.map(file => { const read = regular(path.join(staging.path, file.path));
      return [file.path, { dev: read.identity.dev, ino: read.identity.ino, sha256: read.identity.sha256 }]; }));
    same(inputsBefore, inputsAfter); verifyInstallation(); same(verifyInstalledCompilerPins(target, lane, request.authority.packAuthority.compilerIdentity), versions);
    const projection = { scope: lane, admission, checkerOrdinal: baselineCheck.source.ordinal, emitterOrdinal: buildCheck.source.ordinal,
      inputsBeforeSha256: sha(canonical(inputsBefore)), inputsAfterSha256: sha(canonical(inputsAfter)), graphSha256: baselineCheck.inputGraphSha256,
      configSha256: sha(canonical(effective)), versions, emitted: output.emitted.map(name => path.relative(staging.path, name)).sort(), files,
      ...(typesPatch === undefined ? {} : { typesPatch }) };
    const proofName = lane + '-emission-' + buildCheck.source.ordinal + '.json';
    const retained = retainRuntimeEvidence(state, proofName, { format: 1, runId: request.runId, invocationBindingSha256: request.invocationBindingSha256,
      artifactSha256: identity.artifact.sha256, projection, copiedInputs, inputsBefore, inputsAfter, effective,
      ...(typesPatch === undefined ? {} : { typesPatchProof: patchProof }),
      emittedEffective: { ...emittedEffective, compilerOptions: { ...emittedOptions, outDir: path.relative(target, staging.path) } },
      nativeGraph: installedGraph(output.checkerOutput, target).map(name => path.relative(target, name)),
      nativeExit: build.exit, stdoutSha256: sha(build.stdout), checkerNativeExit: baseline.exit, outputIdentities,
      nativeRecord: { pathLabel: 'retained/' + path.basename(nativeRecord.path), sha256: nativeRecord.sha256 } });
    const emission: InstalledEmissionProof = { ...projection, retained: { pathLabel: 'retained/' + proofName, sha256: retained.sha256, bytes: regular(retained.path, 32 * 1024 * 1024).bytes.length } };
    matchDirectory(staging); fs.renameSync(staging.path, destination); promoted = true;
    same(files, verifyInstalledEmission(target, { ...staging, path: destination }, effective, output.emitted.map(name => path.join(destination, path.relative(staging.path, name)))));
    same(outputIdentities, Object.fromEntries(files.map(file => { const read = regular(path.join(destination, file.path));
      return [file.path, { dev: read.identity.dev, ino: read.identity.ino, sha256: read.identity.sha256 }]; })));
    const passedGate: G5LaneGate = { ...gate, emission, status: admission === 'CLEAN' ? 'PASS' : 'EXACT_FOUR_WAIVER' }; state.gates.set(lane, passedGate);
    accepted = true;
    return { directory: target, identity, lockSha256, graphSha256, commands, compilerExit: baseline.exit, emitted: true, installedDirectory, environment, gate: passedGate };
  } catch (reason) {
    emissionPrimary = { present: true, value: reason }; throw reason;
  } finally {
    if (!accepted) {
      const cleanup: unknown[] = [];
      try {
        const owned = { ...staging, path: promoted ? destination : staging.path }; matchDirectory(owned); fs.rmSync(owned.path, { recursive: true });
        try { fs.lstatSync(owned.path); failure(); }
        catch (reason) { if (!(reason instanceof Error && 'code' in reason && reason.code === 'ENOENT')) cleanup.push(reason); }
      } catch (reason) { cleanup.push(reason); }
      throwInstalledFailures(emissionPrimary, cleanup);
    }
  }
}

function observed<T>(value: T): Observation<T> { return { kind: 'observed', value }; }
function absent<T>(reason: NotObservedReason): Observation<T> { return { kind: 'not-observed', reason }; }
function absentCheck(reason: NotObservedReason): Readonly<{ kind: 'not-run'; reason: NotObservedReason }> { return { kind: 'not-run', reason }; }
const programIds: readonly ProgramCaseId[] = ['I-AUTH/CANON', 'I-SQL', 'I-TX', 'I-REUSE', 'I-CONCURRENT', 'I-TIMEOUT/LIMIT', 'I-CONTEXT'];
const httpIds: readonly HttpCaseId[] = ['H-GET-A', 'H-GET-B', 'H-NO-BEARER', 'H-FAKE-BEARER', 'H-NO-CLAIM', 'H-BAD-CLAIM', 'H-SPOOF-A-B',
  'H-DUPLICATE-HEADER', 'H-BODY-TENANT', 'H-BODY-EXTRA', 'H-BODY-TYPE', 'H-BODY-ID', 'H-BODY-LARGE', 'H-POST-A101', 'H-POST-B102',
  'H-DUPLICATE-PK', 'H-DUPLICATE-VALUE', 'H-AFTER-ERROR', 'H-PARALLEL', 'H-ABORT'];
const oracleIds: readonly OracleCaseId[] = ['O-BASELINE18', 'O-AFTER-PROBES18', 'O-FINAL20', 'O-COUNTERPROOFS'];
const cliIds: readonly (CliCaseId | X01CaseId)[] = ['K-BIN', 'K-HELP', 'K-INVENTORY', 'K-BASELINE', 'K-DRIFT', 'K-USAGE', 'K-WRONG-PASSWORD', 'K-UNSUPPORTED', 'K-CANCEL', 'K-INVENTORY-V2', 'K-CONTEXT-V2', 'K-CONTEXT-V2-UNKNOWN', ...x01CaseIds];
const negativeIds: readonly NegativeId[] = ['column', 'relation', 'value', 'selected-result', 'readonly-metadata', 'pg-owned-no-native-query-alias',
  'pg-owned-query-view-no-transaction', 'pg-owned-query-view-no-client', 'pg-owned-no-setTransaction', 'pg-owned-readonly-db', 'pg-owned-nested-options',
  'pg-owned-no-savepoint-alias', 'missing-access', 'access-shape', 'result', 'pool', 'bypass', 'snapshot', 'required-setting-key', 'async-inject-arity',
  'async-tuple-types', 'unsupported-useClass', 'unsupported-useExisting-even-undefined'];
function isNegativeId(value: string): value is NegativeId { return negativeIds.some(id => id === value); }
function nativeSignal(value: NodeJS.Signals | null): Signal | null {
  if (value === null) return null;
  switch (value) {
    case 'SIGINT': case 'SIGTERM': case 'SIGKILL': case 'SIGHUP': case 'SIGABRT': case 'SIGBUS': case 'SIGFPE': case 'SIGILL':
    case 'SIGPIPE': case 'SIGSEGV': return value;
    default: return 'OTHER';
  }
}
function processEvidence(command: CapturedCommand): ProcessObservation {
  return { kind: 'started', pid: command.pid === undefined ? absent('SPAWN_FAILED') : observed(command.pid), nativeExit: command.exit,
    signal: nativeSignal(command.signal), closed: true, spawnFailed: command.spawnFailed, deadlineHit: command.deadlineHit, outputLimitHit: command.outputLimitHit };
}
interface RuntimeState {
  readonly request: ValidatedLaneRequest;
  commands: CommandEvidence[]; children: Record<LaneId, { spawned: number; closed: number; activeAtEnd: number; streamsOpenAtEnd: number; forcedTermination: boolean }>;
  secrets: Set<string>; budgetEnd: number; audited: Set<string>; unsafeChildren: boolean;
  gates: Map<InstallScope, G5LaneGate>;
  auditResults: Map<string, boolean>; auditArtifacts: RetainedArtifact[];
  retainedFiles: CreatedFile[]; graphEvidence: Set<string>;
  artifactFile: string | undefined;
  fixtureResources: FixtureResourceFacts[];
  installations: Map<InstallScope, Readonly<{ identity: CandidateIdentity; lockSha256: string; graphSha256: string;
    installedDirectory: string; compilerExit: number | null }>>;
}
// Observations only; cleanup authority remains inside the owned fixture helper.
function recordFixtureResource(state: RuntimeState, request: ValidatedLaneRequest, slot: FixtureResourceFacts['slot'],
  fixture: PostgresFixture, oracleVerified = false, cleanupSucceeded?: boolean): void {
  const e = fixture.evidence, previous = state.fixtureResources.find(item => item.slot === slot);
  if (previous && previous.runId !== e.run) return failure();
  const checked = cleanupSucceeded === true || previous?.ownershipChecked === true;
  if (checked && (!e.cleanup.containerAbsent || !e.cleanup.networkAbsent)) return failure();
  const entry: FixtureResourceFacts = { slot, runId: hash(e.run, 32), invocationBindingSha256: request.invocationBindingSha256,
    containerId: e.container ? observed(hash(e.container)) : absent('NOT_STARTED'), networkId: e.network ? observed(hash(e.network)) : absent('NOT_STARTED'),
    oracleVerified: oracleVerified || previous?.oracleVerified === true, ownershipChecked: checked,
    containerAbsent: checked ? observed(true) : absent('UPSTREAM_BLOCKED'), networkAbsent: checked ? observed(true) : absent('UPSTREAM_BLOCKED'),
    cleanupAuthority: 'closed-fixture-helper' };
  state.fixtureResources = [...state.fixtureResources.filter(item => item.slot !== slot), entry];
}
function safeOutput(value: string, state: RuntimeState, cwd: string): string {
  if (/CANARY|postgres(?:ql)?:\/\//i.test(value) || [...state.secrets].some(secret => secret && (value.includes(secret) || value.includes(encodeURIComponent(secret))))) {
    throw new Error('INSTALLED_OUTPUT_REDACTION_FAILED');
  }
  return value.replaceAll(cwd, '<scope>').replace(/\/(?:Users|home|private\/var\/folders)\/[^\s'"():]+/g, '<private-path>');
}
/** Runtime-only counts; worker sessions count in their own spawn/close handlers. */
export function recordCapturedCommandChildren(state: Pick<RuntimeState, 'children' | 'unsafeChildren'>,
  id: CommandId, laneId: LaneId | 'library', result: Pick<CapturedCommand, 'pid' | 'forced' | 'signal'>): void {
  const forcedTermination = result.forced || result.signal !== null;
  if (laneId !== 'library') {
    const counts = state.children[laneId];
    if ((id === 'WORKER' || id === 'CLI' || id === 'ROOT_SMOKE') && result.pid !== undefined) { counts.spawned++; counts.closed++; }
    counts.forcedTermination ||= forcedTermination;
  }
  state.unsafeChildren ||= forcedTermination;
}
async function runtimeCommand(state: RuntimeState, id: CommandId, laneId: LaneId | 'library', caseId: CaseId | null,
  command: string, args: readonly string[], cwd: string, env: NodeJS.ProcessEnv, signal: AbortSignal, milliseconds: number,
  readiness?: CliCancelReadiness): Promise<CapturedCommand> {
  if (readiness !== undefined && (id !== 'CLI' || laneId !== 'cli' || !(caseId === 'K-CANCEL' && readiness.kind === 'postgres-startup' || caseId === 'K-X01-CANCEL' && readiness.kind === 'postgres-authenticated')
    || command !== path.join(cwd, 'node_modules/.bin/tenancy-internal'))) return failure();
  const remaining = Math.floor(state.budgetEnd - performance.now()); if (remaining <= 0 || signal.aborted) return failure();
  const ordinal = state.commands.length + 1;
  let result: CapturedCommand;
  try { result = await captureInstalledCommand(command, args, cwd, env, signal, Math.min(milliseconds, remaining), readiness); }
  catch (reason) { state.unsafeChildren = true; throw reason; }
  recordCapturedCommandChildren(state, id, laneId, result);
  state.unsafeChildren ||= result.forced || result.signal !== null || !result.group.empty || result.group.observationFailed;
  let output: Observation<string> = absent(result.outputLimitHit ? 'OUTPUT_LIMIT' : 'PARSE_FAILED'), redactionFailed = false;
  if (!result.outputLimitHit) try { output = observed(sha(safeOutput(result.stdout + '\n' + result.stderr, state, cwd))); }
  catch { redactionFailed = true; }
  state.commands.push({ ordinal, id, laneId, caseId, sanitizedArgv: [path.basename(command), ...args.map(arg => path.isAbsolute(arg) ? '<owned>/' + path.basename(arg) : arg)],
    cwdLabel: laneId === 'library' ? 'root' : laneId, startedAt: observed(result.startedAt), endedAt: observed(result.endedAt),
    process: processEvidence(result), signalDelivery: result.signalDelivery, sanitizedOutputSha256: output });
  retainRuntimeEvidence(state, 'command-' + ordinal + '-drain.json', { format: 1, runId: state.request.runId,
    invocationBindingSha256: state.request.invocationBindingSha256, packAuthoritySha256: state.request.packAuthoritySha256,
    inputFreezeSha256: state.request.authority.packAuthority.inputsSha256, commandOrdinal: ordinal, laneId, commandId: id,
    pid: result.pid === undefined ? absent('SPAWN_FAILED') : observed(result.pid),
    pgid: observed(result.group.pgid), entryPid: process.pid, scope: 'ORIGINAL009_GROUP_EXCLUDING_LIVE_ENTRY_AND_WAITED_OBSERVER',
    descendantsEmpty: result.group.observationFailed ? absent('PROCESS_FAILED') : observed(result.group.empty),
    remainingPids: result.group.remainingPids, observationFailed: result.group.observationFailed, lastObservedAt: result.group.observedAt,
    forced: result.forced, closed: true, nativeExit: result.exit, signal: nativeSignal(result.signal) });
  if (redactionFailed) { state.unsafeChildren = true; throw new Error('INSTALLED_OUTPUT_REDACTION_FAILED'); }
  return result;
}
function retainRuntimeEvidence(state: RuntimeState, basename: string, value: unknown): CreatedFile {
  try {
    validateCurrent(state.request);
    if (safeRelative(basename).includes('/')) return failure();
    const bytes = canonical(value); if (Buffer.byteLength(bytes) > 32 * 1024 * 1024) return failure();
    safeOutput(bytes, state, '<evidence>');
    const filename = path.join(state.request.authority.retained.path, basename); writeExclusive(filename, bytes);
    const read = regular(filename, 32 * 1024 * 1024); if (read.identity.sha256 !== sha(bytes)) return failure();
    state.retainedFiles.push(read.identity);
    state.auditArtifacts.push({ kind: 'lane-result', pathLabel: 'retained/' + basename,
      sha256: observed(read.identity.sha256), bytes: observed(read.bytes.length) });
    return read.identity;
  } catch (reason) { state.unsafeChildren = true; throw reason; }
}
function readEvidenceLock(state: RuntimeState, filename: string): Buffer {
  try { return regular(filename, 8 * 1024 * 1024).bytes; }
  catch (reason) { state.unsafeChildren = true; throw reason; }
}
function lockPreimage(state: RuntimeState, directory: string, bytes: Buffer, graphSha256: string): Readonly<{ utf8: string; sha256: string; packages: Record<string, unknown>; graphSha256: string }> {
  if (bytes.length > 8 * 1024 * 1024) return failure();
  const utf8 = bytes.toString('utf8'); if (!Buffer.from(utf8).equals(bytes)) return failure();
  safeOutput(utf8, state, '<lock>');
  const lock = object(parsed(utf8)), packages = object(lock.packages);
  if (sha(canonical(packages)) !== graphSha256) return failure();
  // Only data from isolated normal npm resolution. Never retain npm config,
  // credential-bearing URLs or arbitrary private connection input.
  for (const raw of Object.values(packages)) {
    const entry = object(raw); if (entry.resolved === undefined) continue;
    const resolved = text(entry.resolved);
    if (entry.link === true) continue;
    if (resolved.startsWith('file:')) {
      if (state.artifactFile === undefined || path.resolve(directory, resolved.slice(5)) !== state.artifactFile) return failure();
      continue;
    }
    const url = new URL(resolved);
    if (url.protocol !== 'https:' || url.hostname !== 'registry.npmjs.org' || url.username || url.password || url.search || url.hash) return failure();
  }
  return { utf8, sha256: sha(bytes), packages, graphSha256 };
}
function retainLockEvidence(state: RuntimeState, identity: CandidateIdentity, scope: InstallScope, directory: string, bytes: Buffer, graphSha256: string): void {
  try {
    const lock = lockPreimage(state, directory, bytes, graphSha256);
    retainRuntimeEvidence(state, scope + '-install-lock.json', { format: 1, artifactSha256: identity.artifact.sha256,
      packAuthoritySha256: state.request.packAuthoritySha256, inputFreezeSha256: identity.inputsSha256, installationScope: scope,
      stage: 'after-install-before-ci', lock: { utf8: lock.utf8, sha256: lock.sha256, graphSha256,
        graphRecipe: 'SHA256(canonical(JSON.parse(utf8).packages))' },
      commandOrdinals: state.commands.filter(c => c.laneId === scope && c.id === 'INSTALL').map(c => c.ordinal) });
  } catch (reason) { state.unsafeChildren = true; throw reason; }
}
function retainInstallationEvidence(state: RuntimeState, identity: CandidateIdentity, scope: InstallScope | 'library', directory: string,
  bytes: Buffer, graphSha256: string): void {
  const key = scope + ':' + graphSha256; if (state.graphEvidence.has(key)) return;
  try {
    const lock = lockPreimage(state, directory, bytes, graphSha256), physical: unknown[] = [];
    for (const [location, raw] of Object.entries(lock.packages)) {
      const entry = object(raw), relative = location === '' ? '' : safeRelative(location);
      if (entry.link === true) { physical.push({ location: relative, kind: 'workspace-link', lockEntry: entry }); continue; }
      const folder = relative ? path.join(directory, relative) : directory;
      try {
        const stat = fs.lstatSync(folder); if (!stat.isDirectory() || stat.isSymbolicLink()) return failure();
      } catch (reason) {
        if (reason instanceof Error && 'code' in reason && reason.code === 'ENOENT') { physical.push({ location: relative, kind: 'not-installed', lockEntry: entry }); continue; }
        throw reason;
      }
      const file = regular(path.join(folder, 'package.json')), metadata = object(parsed(file.bytes.toString('utf8')));
      physical.push({ location: relative, kind: 'installed', packageJsonSha256: file.identity.sha256,
        name: text(metadata.name), version: text(metadata.version), engines: Object.hasOwn(metadata, 'engines')
          ? observed(object(metadata.engines)) : absent('NOT_APPLICABLE') });
    }
    const npmMetadata = object(parsed(regular(path.resolve(path.dirname(fs.realpathSync(PINNED_NPM)), '../package.json')).bytes.toString('utf8')));
    retainRuntimeEvidence(state, scope + '-graph-' + graphSha256 + '.json', { format: 1, artifactSha256: identity.artifact.sha256,
      packAuthoritySha256: state.request.packAuthoritySha256, inputFreezeSha256: identity.inputsSha256, installationScope: scope,
      lock: { utf8: lock.utf8, sha256: lock.sha256, graphSha256, graphRecipe: 'SHA256(canonical(JSON.parse(utf8).packages))' },
      physicalPackages: physical, host: { node: process.version, npmMetadataVersion: text(npmMetadata.version),
        npmEngines: Object.hasOwn(npmMetadata, 'engines') ? observed(object(npmMetadata.engines)) : absent('NOT_APPLICABLE') },
      commandOrdinals: state.commands.filter(c => c.laneId === scope && ['INSTALL', 'CI'].includes(c.id)).map(c => c.ordinal) });
    state.graphEvidence.add(key);
  } catch (reason) { state.unsafeChildren = true; throw reason; }
}
function compilerEvidence(result: CapturedCommand, ordinal: number | undefined, cwd: string, options: StrictOptions, graphSha256: string): CompilerCheck {
  if (ordinal === undefined) return absentCheck('PROCESS_FAILED');
  let diagnostics: Diagnostic[] = [], complete = result.stderr === '' && !result.outputLimitHit && !result.deadlineHit && !result.spawnFailed && !result.forced;
  try {
    diagnostics = installedDiagnostics(result.stdout, cwd).map(d => {
      const code = d.code; if (!isTsCode(code)) return failure();
      if (!d.file.startsWith(cwd + path.sep) || fs.realpathSync(d.file) !== d.file) return failure();
      const dependency = path.join(cwd, 'node_modules') + path.sep;
      const fileLabel = d.file.startsWith(dependency) ? 'dependency/' + d.file.slice(dependency.length)
        : d.file.startsWith(cwd + path.sep) ? 'consumer/' + path.relative(cwd, d.file) : 'package/' + path.basename(d.file);
      return { code, location: { kind: 'file', fileLabel, line: d.line, column: d.column }, messageSha256: sha(d.message.replaceAll(cwd, '<scope>')) };
    });
  } catch { complete = false; diagnostics = []; }
  const graph: [string, string][] = [];
  for (const line of result.stdout.replaceAll('\r\n', '\n').split('\n')) if (path.isAbsolute(line) && /\.[cm]?tsx?$/.test(line)) {
    if (!line.startsWith(cwd + path.sep)) { complete = false; continue; }
    try { graph.push([path.relative(cwd, line), sha(regular(line).bytes)]); } catch { complete = false; }
  }
  const graphNames = graph.map(([name]) => name);
  for (const diagnostic of diagnostics) {
    const location = diagnostic.location;
    if (location.kind !== 'file') { complete = false; continue; }
    const name = location.fileLabel.startsWith('dependency/') ? 'node_modules/' + location.fileLabel.slice('dependency/'.length) : location.fileLabel.slice('consumer/'.length);
    if (!graphNames.includes(name)) complete = false;
  }
  if (graph.length === 0) complete = false;
  return { kind: 'checked', source: { kind: 'command', ordinal }, process: processEvidence(result), diagnostics, diagnosticsComplete: complete, options,
    inputGraphSha256: graph.length ? sha(canonical(graph.sort())) : graphSha256 };
}
function isTsCode(value: string): value is `TS${number}` { return /^TS\d+$/.test(value); }
function verifyInstalledContent(directory: string, identity: CandidateIdentity): void {
  const entries: string[] = [];
  const visit = (folder: string) => {
    const stat = fs.lstatSync(folder); if (!stat.isDirectory() || stat.isSymbolicLink()) return failure();
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
      const filename = path.join(folder, entry.name);
      if (entry.isSymbolicLink()) return failure();
      if (entry.isDirectory()) visit(filename);
      else if (entry.isFile()) entries.push(filename);
      else return failure();
    }
  };
  visit(directory);
  same(entries.map(filename => 'package/' + path.relative(directory, filename)).sort(), identity.files.map(f => f.path).sort());
  for (const member of identity.files) {
    const filename = path.join(directory, member.path.slice('package/'.length)), read = regular(filename);
    const executable = (fs.lstatSync(filename).mode & 0o111) !== 0;
    if (read.bytes.length !== member.bytes || read.identity.sha256 !== member.sha256 || executable !== (member.mode === 0o755)) return failure();
  }
}
function emptyChildren(): RuntimeState['children'] {
  const make = () => ({ spawned: 0, closed: 0, activeAtEnd: 0, streamsOpenAtEnd: 0, forcedTermination: false });
  return { 'core-only': make(), 'nest-esm': make(), example: make(), cli: make(), 'postgres-js-esm': make() };
}
function pendingCases(ids: readonly CaseId[], reason: NotObservedReason): CaseResult[] {
  const observations: Readonly<{ kind: 'not-observed'; reason: NotObservedReason }> = { kind: 'not-observed', reason };
  return ids.map((caseId): CaseResult => {
    if (isX01CaseId(caseId)) return { caseId, outcome: 'NOT_RUN', observations };
    // Narrow before constructing each variant; an unknown result never gains
    // facts or a broad assertion of CaseResult credibility.
    switch (caseId) {
      case 'PJ04-INSTALLED': return { caseId, outcome: 'NOT_RUN', observations };
      case 'C-ROOT-IMPORT': return { caseId, outcome: 'NOT_RUN', observations };
      case 'C-OPTIONAL-CLOSURE': return { caseId, outcome: 'NOT_RUN', observations };
      case 'C-CONTEXT-RUNTIME': return { caseId, outcome: 'NOT_RUN', observations };
      case 'C-CONTEXT-TYPES': return { caseId, outcome: 'NOT_RUN', observations };
      case 'C-CONTEXT-CLOSURE': return { caseId, outcome: 'NOT_RUN', observations };
      case 'C-EXPORT-BOUNDARY': return { caseId, outcome: 'NOT_RUN', observations };
      case 'I-AUTH/CANON': return { caseId, outcome: 'NOT_RUN', observations };
      case 'I-SQL': return { caseId, outcome: 'NOT_RUN', observations };
      case 'I-TX': return { caseId, outcome: 'NOT_RUN', observations };
      case 'I-REUSE': return { caseId, outcome: 'NOT_RUN', observations };
      case 'I-CONCURRENT': return { caseId, outcome: 'NOT_RUN', observations };
      case 'I-TIMEOUT/LIMIT': return { caseId, outcome: 'NOT_RUN', observations };
      case 'I-CONTEXT': return { caseId, outcome: 'NOT_RUN', observations };
      case 'H-GET-A': return { caseId, outcome: 'NOT_RUN', observations };
      case 'H-GET-B': return { caseId, outcome: 'NOT_RUN', observations };
      case 'H-NO-BEARER': return { caseId, outcome: 'NOT_RUN', observations };
      case 'H-FAKE-BEARER': return { caseId, outcome: 'NOT_RUN', observations };
      case 'H-NO-CLAIM': return { caseId, outcome: 'NOT_RUN', observations };
      case 'H-BAD-CLAIM': return { caseId, outcome: 'NOT_RUN', observations };
      case 'H-SPOOF-A-B': return { caseId, outcome: 'NOT_RUN', observations };
      case 'H-DUPLICATE-HEADER': return { caseId, outcome: 'NOT_RUN', observations };
      case 'H-BODY-TENANT': return { caseId, outcome: 'NOT_RUN', observations };
      case 'H-BODY-EXTRA': return { caseId, outcome: 'NOT_RUN', observations };
      case 'H-BODY-TYPE': return { caseId, outcome: 'NOT_RUN', observations };
      case 'H-BODY-ID': return { caseId, outcome: 'NOT_RUN', observations };
      case 'H-BODY-LARGE': return { caseId, outcome: 'NOT_RUN', observations };
      case 'H-POST-A101': return { caseId, outcome: 'NOT_RUN', observations };
      case 'H-POST-B102': return { caseId, outcome: 'NOT_RUN', observations };
      case 'H-DUPLICATE-PK': return { caseId, outcome: 'NOT_RUN', observations };
      case 'H-DUPLICATE-VALUE': return { caseId, outcome: 'NOT_RUN', observations };
      case 'H-AFTER-ERROR': return { caseId, outcome: 'NOT_RUN', observations };
      case 'H-PARALLEL': return { caseId, outcome: 'NOT_RUN', observations };
      case 'H-ABORT': return { caseId, outcome: 'NOT_RUN', observations };
      case 'O-BASELINE18': return { caseId, outcome: 'NOT_RUN', observations };
      case 'O-AFTER-PROBES18': return { caseId, outcome: 'NOT_RUN', observations };
      case 'O-FINAL20': return { caseId, outcome: 'NOT_RUN', observations };
      case 'O-COUNTERPROOFS': return { caseId, outcome: 'NOT_RUN', observations };
      case 'K-BIN': return { caseId, outcome: 'NOT_RUN', observations };
      case 'K-HELP': return { caseId, outcome: 'NOT_RUN', observations };
      case 'K-INVENTORY': return { caseId, outcome: 'NOT_RUN', observations };
      case 'K-BASELINE': return { caseId, outcome: 'NOT_RUN', observations };
      case 'K-DRIFT': return { caseId, outcome: 'NOT_RUN', observations };
      case 'K-USAGE': return { caseId, outcome: 'NOT_RUN', observations };
      case 'K-WRONG-PASSWORD': return { caseId, outcome: 'NOT_RUN', observations };
      case 'K-UNSUPPORTED': return { caseId, outcome: 'NOT_RUN', observations };
      case 'K-CANCEL': return { caseId, outcome: 'NOT_RUN', observations };
      case 'K-INVENTORY-V2': return { caseId, outcome: 'NOT_RUN', observations };
      case 'K-CONTEXT-V2': return { caseId, outcome: 'NOT_RUN', observations };
      case 'K-CONTEXT-V2-UNKNOWN': return { caseId, outcome: 'NOT_RUN', observations };
    }
    const exhaustive: never = caseId;
    return exhaustive;
  });
}

/** Private READY producer boundary; self-contained for injection into the worker. */
export function canonicalWorkerReadyUrl(raw: string): string {
  const match = /^http:\/\/127\.0\.0\.1:([1-9]\d{0,4})\/?$/.exec(raw);
  if (!match || match[0] !== raw || Number(match[1]) > 65535) throw new Error('WORKER_READY_URL_INVALID');
  const canonical = new URL(raw).href;
  // WHATWG elides default port80; the unchanged READY contract requires a port.
  if (!/^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}\/$/.test(canonical)) throw new Error('WORKER_READY_URL_INVALID');
  return canonical;
}

/** Private pool drain boundary; shared verbatim with the installed worker. */
export function createWorkerPoolClose(pool: {
  readonly totalCount: number;
  readonly waitingCount: number;
  on(event: 'connect' | 'remove', listener: (client: unknown) => void): unknown;
  on(event: 'error', listener: () => void): unknown;
  end(): Promise<void>;
}, equal: (actual: number, expected: number) => void, drained: () => void): () => Promise<void> {
  const clients = new Set<unknown>();
  let errors = 0, empty: (() => void) | undefined, closing: Promise<void> | undefined;
  pool.on('error', () => { errors++; });
  pool.on('connect', client => { clients.add(client); });
  pool.on('remove', client => {
    if (!clients.delete(client)) return;
    if (clients.size === 0) { const resolve = empty; empty = undefined; resolve?.(); }
  });
  return function close(): Promise<void> {
    // Cache before end can run, including synchronous failures or reentrant calls.
    closing ??= Promise.resolve().then(async () => {
      await pool.end();
      // Earlier empty generations cannot satisfy a waiter created only now.
      if (clients.size !== 0) await new Promise<void>(resolve => { empty = resolve; });
      equal(pool.totalCount, 0); equal(pool.waitingCount, 0); equal(clients.size, 0); equal(errors, 0);
      drained();
    });
    return closing;
  };
}

function workerSource(identity: CandidateIdentity, runId: string, binding: string, fixtureRun: string, contextRun: string, contextInventory: unknown): string {
  const guard = Function.prototype.toString.call(createExecutionControl);
  const prelude = [
    "import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';",
    "import {createHash} from 'node:crypto'; import {fileURLToPath} from 'node:url';",
    "import {Pool,DatabaseError} from 'pg'; import {eq,sql,DrizzleQueryError} from 'drizzle-orm';",
    "import {createTenantDatabase,createContextDatabase} from '@rls-drizzle/tenancy-internal/drizzle';",
    "import {TenancyError} from '@rls-drizzle/tenancy-internal';",
    "import {createContextRuntime,assertContextScopeEqual} from '@rls-drizzle/tenancy-internal/context';",
    "import {TenancyModule,TENANT_DATABASE,CONTEXT_DATABASE} from '@rls-drizzle/tenancy-internal/nest';",
    "import * as rootBarrel022 from '@rls-drizzle/tenancy-internal';import * as drizzleBarrel022 from '@rls-drizzle/tenancy-internal/drizzle';import * as nestBarrel022 from '@rls-drizzle/tenancy-internal/nest';",
    "import {Module} from '@nestjs/common'; import {NestFactory} from '@nestjs/core';",
    "import {parents,relations,startFixtureConsumer,startContextFixtureConsumer,contextDefinition,contextRelations,identities,organizations,accountRecords,accountChildren,demoContextIds,createDemoContextAuthority} from './dist/main.js';",
    ...supportedSubpaths.filter(entry => entry.key === '.' || entry.key === './drizzle' || entry.key === './nest').map(entry =>
      'assert.deepEqual(Object.keys(' + (entry.key === '.' ? 'rootBarrel022' : entry.key === './drizzle' ? 'drizzleBarrel022' : 'nestBarrel022') + ').sort(),' + JSON.stringify([...entry.runtime].sort()) + ');'),
    guard,
    Function.prototype.toString.call(canonicalWorkerReadyUrl),
    Function.prototype.toString.call(createWorkerPoolClose),
    Function.prototype.toString.call(assertContextInventoryCoherence),
    'const identity=' + canonical(identity) + ';',
    'const contextInventory=' + canonical(contextInventory) + ';',
    'const binding=' + JSON.stringify(binding) + ', runId=' + JSON.stringify(runId) + ', fixtureRun=' + JSON.stringify(fixtureRun) + ';',
    'const contextRun=' + JSON.stringify(contextRun) + ';',
    'const guardSha256=' + JSON.stringify(sha(guard)) + ';',
  ].join('\n');
  return prelude + '\n' + String.raw`
const control=createExecutionControl({role:'worker',runId,invocationBindingSha256:binding});
control.accept({kind:'AUTHORITY',valid:true});
const H=b=>createHash('sha256').update(b).digest('hex');
const ids=['I-AUTH/CANON','I-SQL','I-TX','I-REUSE','I-CONCURRENT','I-TIMEOUT/LIMIT'];
let sequence=0,app,contextApp,startup,work,init,closed=false,draining,probePoolsClosed=true,primaryPresent=false,startInvoked=false,startRejected=false;
const pools=new Set(),contexts=new Set();
async function send(payload){
 const message={protocolVersion:1,runId,sequence:++sequence,...payload};
 const step=control.accept({kind:'MESSAGE',direction:'sent',value:message});
 if(!step.message.present||step.actions.includes('REJECT')) throw new Error('PROTOCOL_FAILED');
 return new Promise((resolve,reject)=>process.send(step.message.value,error=>error?reject(new Error('IPC_FAILED')):resolve()));
}
` + contextWorkerProbeSource() + workerProbeSource();
}

function regular(filename: string, maximum = 16 * 1024 * 1024): { bytes: Buffer; identity: CreatedFile } {
  for (let parent = path.dirname(filename); ; parent = path.dirname(parent)) {
    const s = fs.lstatSync(parent); if (!s.isDirectory() || s.isSymbolicLink()) return failure();
    if (parent === path.dirname(parent)) break;
  }
  const fd = fs.openSync(filename, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
  try {
    const a = fs.fstatSync(fd, { bigint: true });
    if (!a.isFile() || a.nlink !== 1n || a.size > BigInt(maximum) || Number(a.mode) & 0o7000) return failure();
    const bytes = fs.readFileSync(fd), b = fs.fstatSync(fd, { bigint: true }), current = fs.lstatSync(filename, { bigint: true });
    if (a.dev !== b.dev || a.ino !== b.ino || a.size !== b.size || a.mtimeNs !== b.mtimeNs || a.ctimeNs !== b.ctimeNs
      || current.isSymbolicLink() || a.dev !== current.dev || a.ino !== current.ino) return failure();
    return { bytes, identity: { path: filename, dev: String(a.dev), ino: String(a.ino), sha256: sha(bytes) } };
  } finally { fs.closeSync(fd); }
}
function writeExclusive(filename: string, bytes: string): void { fs.writeFileSync(filename, bytes, { flag: 'wx', mode: 0o600 }); }
function validateCurrent(request: ValidatedLaneRequest, cancelled = false): void {
  validateLaneRequest({ authorized: true, mode: request.mode, runDir: request.runDir,
    ...(request.artifactPath === null ? {} : { artifactPath: request.artifactPath }) }, request.launchProof, observeLaunch(request.launchProof, cancelled));
  const authority = request.authority.packAuthority;
  for (const member of authority.expectedMembers) {
    const base = member.origin.kind === 'workspace-auto-doc' ? path.resolve(request.authority.packageRoot.path, '../..') : request.authority.packageRoot.path;
    const filename = path.join(base, member.origin.kind === 'build' ? 'dist/' + member.origin.source : member.origin.source);
    const read = regular(filename);
    if (read.bytes.length !== member.bytes || read.identity.sha256 !== member.sha256) return failure();
    const mode = fs.lstatSync(filename).mode;
    const portable = member.origin.kind !== 'build' ? 0o644 : member.origin.source === 'cli/main.js' || mode & 0o111 ? 0o755 : 0o644;
    if (portable !== member.mode) return failure();
  }
}
function ownDirectory(filename: string): CreatedDirectory {
  fs.mkdirSync(filename, { mode: 0o700 }); const s = fs.lstatSync(filename, { bigint: true });
  if (!s.isDirectory() || s.isSymbolicLink()) return failure(); return { path: filename, dev: String(s.dev), ino: String(s.ino) };
}
function matchDirectory(expected: CreatedDirectory): void {
  const s = fs.lstatSync(expected.path, { bigint: true });
  if (!s.isDirectory() || s.isSymbolicLink() || String(s.dev) !== expected.dev || String(s.ino) !== expected.ino) failure();
}
function removeDirectory(expected: CreatedDirectory): void {
  matchDirectory(expected); fs.rmSync(expected.path, { recursive: true });
  try { fs.lstatSync(expected.path); } catch (error) { if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return; throw error; }
  failure();
}
function environmentAt(directory: string): NodeJS.ProcessEnv {
  for (const name of ['home', 'cache', 'tmp']) ownDirectory(path.join(directory, name));
  for (const name of ['user.npmrc', 'global.npmrc']) writeExclusive(path.join(directory, name), '');
  return { PATH: path.dirname(PINNED_NODE) + ':/usr/bin:/bin:/usr/sbin:/sbin', HOME: path.join(directory, 'home'), TMPDIR: path.join(directory, 'tmp'),
    LANG: 'C', LC_ALL: 'C', TZ: 'UTC', npm_config_cache: path.join(directory, 'cache'), npm_config_userconfig: path.join(directory, 'user.npmrc'),
    npm_config_globalconfig: path.join(directory, 'global.npmrc'), npm_config_engine_strict: 'true', npm_config_registry: 'https://registry.npmjs.org/' };
}
interface ArchiveBinding { readonly path: string; readonly identity: CandidateIdentity; readonly recheck: (transientRemoved?: boolean) => void;
  readonly auditSource: Readonly<{ bytes: Buffer; identity: CreatedFile }> | undefined; }
async function artifactFor(request: ValidatedLaneRequest, state: RuntimeState, signal: AbortSignal,
  env: NodeJS.ProcessEnv): Promise<ArchiveBinding> {
  validateCurrent(request, signal.aborted);
  const retained = request.authority.retained.path;
  let filename: string, record: unknown;
  const captures: CreatedFile[] = [];
  let auditSource: ArchiveBinding['auditSource'];
  if (request.artifactPath === null) {
    if (request.mode !== 'consumer' || fs.readdirSync(retained).length !== 0) return failure();
    const pack = await runtimeCommand(state, 'PACK', 'library', null, PINNED_NPM,
      ['pack', '--workspace=packages/tenancy', '--json', '--pack-destination', retained], path.resolve(request.authority.packageRoot.path, '../..'), env, signal, 180000);
    if (!commandSettled(pack, signal) || pack.exit !== 0 || pack.stderr !== '') return failure();
    const output = parsed(pack.stdout); if (!Array.isArray(output) || output.length !== 1) return failure(); record = output[0];
    const basename = safeRelative(object(record).filename); if (basename.includes('/') || !basename.endsWith('.tgz')) return failure();
    filename = path.join(retained, basename);
    same(fs.readdirSync(retained).sort(), [basename, ...state.retainedFiles.map(f => path.basename(f.path))].sort());
  } else {
    filename = request.artifactPath; const parent = path.dirname(filename);
    const authority = regular(path.join(parent, 'candidate-authority.json')); captures.push(authority.identity);
    same(parsed(authority.bytes.toString('utf8')), request.authority.packAuthority);
    const originalRecord = regular(path.join(parent, 'npm-pack-record.json')); captures.push(originalRecord.identity); record = parsed(originalRecord.bytes.toString('utf8'));
  }
  validateCurrent(request, signal.aborted);
  const artifact = regular(filename, 32 * 1024 * 1024); captures.push(artifact.identity);
  const identity = inspectCandidateArchive(artifact.bytes, { authority: request.authority.packAuthority, npmPackRecord: record });
  if (path.basename(filename) !== identity.artifact.basename) return failure();
  state.artifactFile = filename;
  if (request.artifactPath === null) {
    writeExclusive(path.join(retained, 'candidate-authority.json'), canonical(request.authority.packAuthority));
    writeExclusive(path.join(retained, 'candidate-identity.json'), canonical(identity));
    writeExclusive(path.join(retained, 'npm-pack-record.json'), canonical(record));
    for (const name of ['candidate-authority.json', 'candidate-identity.json', 'npm-pack-record.json']) captures.push(regular(path.join(retained, name)).identity);
  } else {
    const prior = regular(path.join(path.dirname(filename), 'candidate-identity.json')); captures.push(prior.identity);
    same(parsed(prior.bytes.toString('utf8')), identity);
    const previousReport = path.join(path.dirname(filename), 'consumer-result.json');
    if (fs.existsSync(previousReport)) { auditSource = regular(previousReport, 8 * 1024 * 1024); captures.push(auditSource.identity); }
  }
  return { path: filename, identity, auditSource, recheck(transientRemoved = false) {
    if (transientRemoved) validateAfterRemoval(request); else validateCurrent(request);
    for (const expected of captures) same(regular(expected.path, 32 * 1024 * 1024).identity, expected);
    inspectCandidateArchive(regular(filename, 32 * 1024 * 1024).bytes, { authority: request.authority.packAuthority, npmPackRecord: record });
  } };
}
function validateAfterRemoval(request: ValidatedLaneRequest): void {
  const authority = request.authority, proof = request.launchProof;
  for (const dir of [authority.runRoot, authority.retained, proof.controlRoot, authority.packageRoot, authority.leaseDirectory]) matchDirectory(dir);
  for (const file of [authority.marker, authority.leaseOwner, proof.authorityFile]) same(regular(file.path).identity, file);
  try { fs.lstatSync(authority.transient.path); } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return; throw error;
  }
  failure();
}
function libraryGate(request: ValidatedLaneRequest): Gates['libraryG3'] {
  const receipt = regular(path.join(request.authority.packageRoot.path, '.checked-build-receipt.json'));
  if (receipt.identity.sha256 !== request.authority.packAuthority.buildReceiptSha256) return failure();
  const value = object(parsed(receipt.bytes.toString('utf8'))), evidence = object(parsed(regular(path.join(request.authority.packageRoot.path, '.checked-build-last.json'), 64 * 1024 * 1024).bytes.toString('utf8')));
  const target = object(evidence.checked), classification = object(target.classification);
  if (!Array.isArray(classification.diagnostics) || value.compilerIdentity !== request.authority.packAuthority.compilerIdentity) return failure();
  const rawRecord = object(target.record);
  if (evidence.token !== value.token || evidence.target !== 'build' || evidence.wrapperExitCode !== 0 || evidence.admission !== value.admission
    || rawRecord.error !== null || rawRecord.signal !== null || rawRecord.stderr !== '' || rawRecord.exit !== value.compilerExitCode
    || sha(JSON.stringify(value.inputs)) !== request.authority.packAuthority.inputsSha256) return failure();
  same(evidence.inputs, value.inputs); same(evidence.files, value.files); same(value.files, request.authority.packAuthority.buildFiles);
  const nativeDiagnostics = installedDiagnostics(text(rawRecord.stdout, 64 * 1024 * 1024), request.authority.packageRoot.path);
  same(nativeDiagnostics, classification.diagnostics);
  const diagnosticKeys = nativeDiagnostics.map(d => JSON.stringify([d.file, d.line, d.column, d.code, d.message])).sort();
  if (sha(JSON.stringify(diagnosticKeys)) !== value.diagnosticsDigest) return failure();
  const diagnostics: Diagnostic[] = classification.diagnostics.map((raw: unknown) => {
    const item = object(raw); if (typeof item.code !== 'string' || !isTsCode(item.code)) return failure();
    return { code: item.code, location: { kind: 'file', fileLabel: 'dependency/' + text(item.file).split('/node_modules/').at(-1),
      line: integer(item.line), column: integer(item.column) }, messageSha256: sha(text(item.message).replaceAll(request.authority.packageRoot.path, '<package>')) };
  });
  const options = object(object(object(target.effective).compilerOptions));
  const compilerOptions: StrictOptions = { strict: options.strict === true, skipLibCheck: options.skipLibCheck === true,
    exactOptionalPropertyTypes: options.exactOptionalPropertyTypes === true, noUncheckedIndexedAccess: options.noUncheckedIndexedAccess === true,
    noEmitOnError: options.noEmitOnError === true, module: String(options.module).toLowerCase() === 'nodenext' ? 'NodeNext' : 'OTHER',
    moduleResolution: String(options.moduleResolution).toLowerCase() === 'nodenext' ? 'NodeNext' : 'OTHER' };
  const nativeExit = integer(value.compilerExitCode);
  const check: CompilerCheck = { kind: 'checked', source: { kind: 'verified-receipt', sha256: receipt.identity.sha256 },
    process: { kind: 'started', pid: absent('NATIVE_PID_UNEXPOSED'), nativeExit, signal: null, closed: true, spawnFailed: false, deadlineHit: false, outputLimitHit: false },
    diagnostics, diagnosticsComplete: true, options: compilerOptions, inputGraphSha256: request.authority.packAuthority.inputsSha256 };
  const tuples: readonly Readonly<{ id: G3TupleId; file: string; line: number; column: number; code: Diagnostic['code']; messageSha256: string }>[] = [
    { id: 'singlestore-driver-8', file: 'singlestore/driver.d.ts', line: 8, column: 47, code: 'TS2307', messageSha256: '8084da837236ecc3bd0b31c6b59151302effe5969aa9332f5230a613aee24dea' },
    { id: 'singlestore-driver-9', file: 'singlestore/driver.d.ts', line: 9, column: 60, code: 'TS2307', messageSha256: '4b3fff2cd9ad85cfffc6745049379db17e46fa09b7128df8a031dc11c3355e89' },
    { id: 'singlestore-session-9', file: 'singlestore/session.d.ts', line: 9, column: 79, code: 'TS2307', messageSha256: '4b3fff2cd9ad85cfffc6745049379db17e46fa09b7128df8a031dc11c3355e89' },
    { id: 'cockroach-policy-14', file: 'cockroach-core/policies.d.ts', line: 14, column: 15, code: 'TS2420', messageSha256: 'a100a6179873cec789e196a6f15372e431937d8ea695df9504f41195b0553a95' },
    { id: 'cockroach-role-7', file: 'cockroach-core/roles.d.ts', line: 7, column: 15, code: 'TS2420', messageSha256: 'd2c0f107b4a98b77826dc333ad6e81f8ae29cf44caed382ed76daef702793fd6' },
    { id: 'pg-policy-14', file: 'pg-core/policies.d.ts', line: 14, column: 15, code: 'TS2420', messageSha256: '70cf65fc3f3f463b6aa8d7168e782d2ff1f9507fb605e42e6410a3d83ba0eae0' },
    { id: 'pg-role-8', file: 'pg-core/roles.d.ts', line: 8, column: 15, code: 'TS2420', messageSha256: 'ddf89967e7c21098e8ed19b7cf09b7f253840ba0fd8ef06df15aa89732ac3631' },
  ];
  if (value.admission === 'CLEAN' && nativeExit === 0 && diagnostics.length === 0) {
    const patch = object(value.patch), helper = regular(path.join(request.authority.packageRoot.path, typesPatchMember), 1024 * 1024);
    const physical = inspectInstalledTypesPatch(path.resolve(request.authority.packageRoot.path, '../..'), 'PATCHED', helper.bytes.toString('utf8'));
    if (patch.stateAfter !== 'PATCHED' || patch.helperSha256 !== helper.identity.sha256 || patch.recipeSha256 !== typesPatchRecipeHash
      || compilerOptions.noEmitOnError !== true || value.emitterExitCode !== 0 || value.fullCompilerExitCode !== 0) return failure();
    for (const file of physical.files) if (object(value.inputs)[path.join(path.resolve(request.authority.packageRoot.path, '../..'), 'node_modules/drizzle-orm', file.path)] !== file.sha256) return failure();
    return { check, admission: 'CLEAN', matchedTupleIds: [] };
  }
  if (value.admission !== 'WAIVER_APPLIED' || nativeExit !== 1 || !exactUndefined(diagnostics) || !Array.isArray(classification.accepted)
    || classification.accepted.length !== 4 || !Array.isArray(classification.unexpected) || classification.unexpected.length !== 0) return { check, admission: 'BLOCKED', matchedTupleIds: [] };
  const matched: G3TupleId[] = [];
  for (const diagnostic of diagnostics) {
    const location = diagnostic.location;
    const tuple = tuples.find(t => location.kind === 'file' && location.fileLabel === 'dependency/drizzle-orm/' + t.file
      && location.line === t.line && location.column === t.column && diagnostic.code === t.code && diagnostic.messageSha256 === t.messageSha256);
    if (!tuple || matched.includes(tuple.id)) return { check, admission: 'BLOCKED', matchedTupleIds: [] };
    matched.push(tuple.id);
  }
  same(classification.accepted, classification.diagnostics);
  // This only projects original009's raw verified evidence; no checker is run
  // here and no installed G5 diagnostic is waived by the library's admission.
  return { check, admission: 'EXACT_FOUR_WAIVER', matchedTupleIds: matched };
}
function laneReport(id: LaneId, scope: InstallScope, identity: CandidateIdentity | undefined, state: RuntimeState,
  result: PreparedInstallation | undefined, cases: readonly CaseResult[], status: CaseOutcome): LaneReport {
  const installation = result ?? state.installations.get(scope), gate = state.gates.get(scope);
  return { id, installationScope: scope, artifactSha256: identity ? observed(identity.artifact.sha256) : absent('NOT_STARTED'),
    artifactSha512: identity ? observed(identity.artifact.sha512) : absent('NOT_STARTED'), sri: identity ? observed(identity.artifact.sri) : absent('NOT_STARTED'),
    installedContentManifestSha256: installation ? observed(installation.identity.contentManifestSha256) : absent('NOT_STARTED'),
    packageName: identity ? observed(identity.package.name) : absent('NOT_STARTED'), packageVersion: identity ? observed(identity.package.version) : absent('NOT_STARTED'),
    lockSha256: installation ? observed(installation.lockSha256) : absent('NOT_STARTED'), graphSha256: installation ? observed(installation.graphSha256) : absent('NOT_STARTED'),
    compilerExit: installation?.compilerExit === null || installation === undefined ? absent('NOT_STARTED') : observed(installation.compilerExit),
    diagnostics: gate?.typecheck.kind === 'checked' ? gate.typecheck.diagnostics : [], caseIds: cases.map(c => c.caseId), caseResults: cases,
    children: { ...state.children[id] }, status };
}
async function postgresJsCases024(prepared: PreparedInstallation, artifact: ArchiveBinding, fixture: PostgresFixture,
  docker: PostgresJsAdapterDocker, state: RuntimeState, signal: AbortSignal): Promise<CaseResult> {
  const lane = 'postgres-js-esm', filename = path.join(prepared.directory, 'src/main.ts');
  const source = regular(filename).bytes.toString('utf8'), sourceSha256 = sha(source);
  if (sourceSha256 !== postgresJsTemplates024['fixtures/consumers/postgres-js-esm/src/main.ts']) return failure();
  const lines = source.split('\n');
  const cases = lines.flatMap((line, index) => {
    const match = /^\s*\/\/ @ts-expect-error (pj024-[\w-]+)$/.exec(line);
    return match?.[1] === undefined ? [] : [{ id: match[1], directive: index, statement: index + 1 }];
  });
  same(cases.map(item => item.id), postgresJsNegativeCodes024.map(([id]) => id));
  const ts = object(parsed(regular(path.join(prepared.directory, 'node_modules/typescript/package.json')).bytes.toString('utf8')));
  const tsc = path.resolve(prepared.directory, 'node_modules/typescript', text(object(ts.bin).tsc));
  const baseline = prepared.gate.typecheck;
  if (baseline.kind !== 'checked' || baseline.diagnostics.length || baseline.process.kind !== 'started' || baseline.process.nativeExit !== 0) return failure();
  let removed: CompilerCheck = absentCheck('NOT_STARTED'), repaired: CompilerCheck = absentCheck('NOT_STARTED');
  let negativePrimary: Presence<unknown> = { present: false };
  const restorationFailures: unknown[] = [];
  try {
    for (const mode of ['removed', 'repaired']) {
      const changed = [...lines];
      for (const item of cases) {
        if (mode === 'removed') changed[item.directive] = '';
        else changed[item.statement] = item.id === 'pj024-result' ? "const wrong = '';"
          : item.id === 'pj024-promise-result' ? 'const wrongPromise = result;' : 'void 0;';
      }
      fs.writeFileSync(filename, changed.join('\n'));
      const result = await runtimeCommand(state, mode === 'removed' ? 'NEGATIVE_REMOVED' : 'NEGATIVE_REPAIRED', lane, 'PJ04-INSTALLED',
        PINNED_NODE, [tsc, '-p', 'tsconfig.json', '--noEmit', '--pretty', 'false', '--listFiles'], prepared.directory, prepared.environment, signal, 120000);
      const check = compilerEvidence(result, state.commands.at(-1)?.ordinal, prepared.directory,
        { strict: true, skipLibCheck: false, exactOptionalPropertyTypes: true, noUncheckedIndexedAccess: true, noEmitOnError: true, module: 'NodeNext', moduleResolution: 'NodeNext' }, prepared.graphSha256);
      if (mode === 'removed') removed = check; else repaired = check;
      retainRuntimeEvidence(state, lane + '-' + mode + '-native.json', { nativeExit: result.exit,
        stdout: safeOutput(result.stdout, state, prepared.directory), stderr: safeOutput(result.stderr, state, prepared.directory), commandOrdinal: state.commands.length });
      if (!commandSettled(result, signal) || result.exit !== 1 || result.stderr !== '') return failure();
      const diagnostics = installedDiagnostics(result.stdout, prepared.directory);
      if (diagnostics.length !== cases.length || diagnostics.some(diagnostic => diagnostic.file !== filename)) return failure();
      for (let index = 0; index < cases.length; index++) {
        const item = cases[index]!, diagnostic = diagnostics.find(d => d.line === (mode === 'removed' ? item.statement : item.directive) + 1);
        if (!diagnostic || diagnostic.code !== (mode === 'removed' ? postgresJsNegativeCodes024[index]![1] : 'TS2578')) return failure();
        if (mode === 'repaired' && (diagnostic.message !== "Unused '@ts-expect-error' directive."
          || diagnostic.column !== lines[item.directive]!.indexOf('//') + 1)) return failure();
      }
    }
  } catch (reason) { negativePrimary = { present: true, value: reason }; }
  finally {
    try {
      // The legacy two-argument restorer is pinned to contracts.types.ts, not
      // this fixture. Keep an independent024 preimage and post-write check.
      if (sha(source) !== sourceSha256 || sourceSha256 !== postgresJsTemplates024['fixtures/consumers/postgres-js-esm/src/main.ts']) failure();
      templateParents(filename); fs.writeFileSync(filename, source);
      if (regular(filename).identity.sha256 !== sourceSha256) failure();
    } catch (reason) { restorationFailures.push(reason); }
  }
  throwInstalledFailures(negativePrimary, restorationFailures);
  artifact.recheck(); verifyInstalledContent(prepared.installedDirectory, artifact.identity);
  const physicalInventorySha256 = inspectDriverAbsence024(prepared.directory, lane);
  await fixture.oracleContext('baseline');
  await docker.oracleDeferred(fixture);
  const endpoint = await fixture.endpoint(); state.secrets.add(endpoint.password);
  const endpointFile = path.join(prepared.directory, 'postgres-js-endpoint.json');
  writeExclusive(endpointFile, canonical(endpoint)); const endpointIdentity = regular(endpointFile).identity;
  const script = path.join(prepared.directory, 'postgres-js-worker.mjs');
  const program = postgresJsInstalledProgram024(); writeExclusive(script, program);
  const programSha256 = regular(script).identity.sha256;
  const protocolHelper = regular(path.join(state.request.authority.packageRoot.path, 'tests/support/postgres-js-wire-witness.ts'));
  let result: CapturedCommand;
  try {
    result = await runtimeCommand(state, 'WORKER', lane, 'PJ04-INSTALLED', PINNED_NODE, [script], prepared.directory, prepared.environment, signal, 120000);
  } finally {
    same(regular(endpointFile).identity, endpointIdentity); fs.unlinkSync(endpointFile);
  }
  if (!commandSettled(result, signal) || result.exit !== 0 || result.stderr !== '') return failure();
  const packet = exact(parsed(result.stdout), ['inspected', 'denied', 'result']);
  same(packet.inspected, { exports: ['PostgresJsAdapterError', 'createPostgresJsContextDatabase', 'createPostgresJsTenantDatabase'], code: 'POSTGRES_JS_CLOSED' });
  same(packet.denied, ['@rls-drizzle/tenancy-internal/postgres-js', '@rls-drizzle/tenancy-internal/unknown', '@rls-drizzle/tenancy-internal/postgres-js/executor']);
  assertPostgresJsResult024(packet.result);
  if (regular(script).identity.sha256 !== programSha256 || programSha256 !== sha(program)) return failure();
  retainRuntimeEvidence(state, lane + '-protocol-program024.json', { format: 1, artifactSha256: artifact.identity.artifact.sha256,
    workerCommandOrdinal: state.commands.length, helperSha256: protocolHelper.identity.sha256, programSha256 });
  await fixture.oracleContext('baseline');
  await docker.oracleDeferred(fixture);
  artifact.recheck(); verifyInstalledContent(prepared.installedDirectory, artifact.identity);
  const facts: PostgresJsInstalledFacts024 = { artifactSha256: artifact.identity.artifact.sha256, physicalInventorySha256, sourceSha256,
    restoredSourceSha256: sha(regular(filename).bytes), baseline, removed, repaired, process: processEvidence(result), result: packet.result,
    oracleBefore: true, oracleAfter: true };
  retainRuntimeEvidence(state, lane + '-result024.json', facts);
  return { caseId: 'PJ04-INSTALLED', outcome: 'PASS', observations: observed(facts) };
}

async function coreCases(result: PreparedInstallation, artifact: ArchiveBinding, request: ValidatedLaneRequest, state: RuntimeState, signal: AbortSignal): Promise<CaseResult[]> {
  artifact.recheck(); verifyInstalledContent(result.installedDirectory, artifact.identity); const script = path.join(result.directory, 'root-smoke.mjs');
  writeExclusive(script, "import assert from 'node:assert/strict';import{inspectInstalledRoot,inspectInstalledContext}from'./dist/main.js';\n"
    + 'const denied=[];for(const subpath of ' + JSON.stringify(privateSubpaths) + "){try{await import('@rls-drizzle/tenancy-internal'+subpath);assert.fail('PRIVATE_EXPORT_VISIBLE');}catch(e){assert.equal(e.code,'ERR_PACKAGE_PATH_NOT_EXPORTED');denied.push({subpath,code:e.code});}}\n"
    + 'process.stdout.write(JSON.stringify({root:inspectInstalledRoot(),context:await inspectInstalledContext(),denied}));\n');
  const smoke = await runtimeCommand(state, 'ROOT_SMOKE', 'core-only', 'C-ROOT-IMPORT', PINNED_NODE, [script], result.directory, result.environment, signal, 10000);
  if (!commandSettled(smoke, signal) || smoke.exit !== 0 || smoke.stderr !== '') return failure();
  const packet = exact(parsed(smoke.stdout), ['root', 'context', 'denied']);
  const root = exact(packet.root, ['exports', 'errorCode', 'optionalDependenciesPresent']);
  const context = decodeInstalledContext022(packet.context);
  if (!Array.isArray(packet.denied)) return failure();
  const denied = packet.denied.map((value: unknown) => {
    const entry = exact(value, ['subpath', 'code']);
    if (entry.code !== 'ERR_PACKAGE_PATH_NOT_EXPORTED') return failure();
    return { subpath: text(entry.subpath), code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' as const };
  });
  same(denied.map(entry => entry.subpath), privateSubpaths);
  same(root.exports, ['TenancyError', 'defineRlsContext']); if (root.errorCode !== 'TENANT_ACCESS_REQUIRED') return failure();
  const categories: OptionalFacts['categories'][number][] = [];
  const names = [['@nestjs/common', '@nestjs/testing', '@nestjs/microservices', '@nestjs/websockets'], ['@nestjs/core'], ['@nestjs/platform-express'], ['reflect-metadata'], ['rxjs'],
    ['@opentelemetry/api', '@opentelemetry/sdk-node'], ['cache-manager', 'keyv', 'redis', 'ioredis'], ['bull', 'bullmq', 'kafkajs', 'amqplib', 'nats'],
    ['pg', '@types/pg', 'mysql2', 'mssql', 'sqlite3', 'better-sqlite3', 'postgres', '@libsql/client']];
  const categoryNames: readonly OptionalCategory[] = ['NEST_COMMON', 'NEST_CORE', 'NEST_PLATFORM_EXPRESS', 'REFLECT_METADATA', 'RXJS', 'OTEL', 'CACHE', 'BROKER', 'EXTRA_DRIVER'];
  const inventory: [string, string][] = [];
  function scan(folder: string): void {
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
      if (entry.isSymbolicLink()) {
        if (!path.relative(result.directory, folder).includes('/.bin')) return failure();
        continue;
      }
      const name = path.join(folder, entry.name);
      if (entry.isDirectory()) scan(name);
      else if (entry.name === 'package.json') inventory.push([path.relative(result.directory, name), sha(regular(name).bytes)]);
    }
  }
  scan(path.join(result.directory, 'node_modules'));
  const resolve = createRequire(path.join(result.directory, 'package.json')).resolve;
  for (let i = 0; i < categoryNames.length; i++) {
    const category = categoryNames[i], probes = names[i]; if (!category || !probes) return failure();
    const matches = inventory.filter(([filename]) => {
      const pkg = text(object(parsed(regular(path.join(result.directory, filename)).bytes.toString('utf8'))).name);
      return i === 0 ? pkg.startsWith('@nestjs/') && pkg !== '@nestjs/core' && pkg !== '@nestjs/platform-express'
        : i < 5 ? probes.includes(pkg) : i === 5 ? pkg.startsWith('@opentelemetry/') : i === 6 ? /^(cache-manager|keyv|redis|ioredis)$/.test(pkg)
        : i === 7 ? /^(bull|bullmq|kafkajs|amqplib|nats)$/.test(pkg) : /^(pg|@types\/pg|mysql2|mssql|sqlite3|better-sqlite3|postgres|@libsql\/client)$/.test(pkg);
    });
    let resolvable = false;
    for (const name of probes) {
      try { resolve(name); resolvable = true; } catch (error) { if (!(error instanceof Error) || !('code' in error) || error.code !== 'MODULE_NOT_FOUND') throw error; }
    }
    if (matches.length || resolvable) return failure();
    categories.push({ category, packageNames: [], installedCount: matches.length, resolvable });
  }
  const physicalInventorySha256 = sha(canonical(inventory.sort()));
  const closure = inspectInstalledClosures022(result.installedDirectory, physicalInventorySha256);
  const filename = path.join(result.directory, 'src/main.ts'), source = regular(filename).bytes.toString('utf8');
  const ts = object(parsed(regular(path.join(result.directory, 'node_modules/typescript/package.json')).bytes.toString('utf8')));
  const tsc = path.resolve(result.directory, 'node_modules/typescript', text(object(ts.bin).tsc));
  const baseline = result.gate.typecheck;
  if (baseline.kind !== 'checked') return failure();
  const types = await installedContextNegatives022({
    read: () => regular(filename).bytes.toString('utf8'),
    write: value => { templateParents(filename); fs.writeFileSync(filename, value); },
    compile: async restored => {
      const command = await runtimeCommand(state, restored ? 'CONTEXT_NEGATIVE_REPAIRED' : 'CONTEXT_NEGATIVE_REMOVED', 'core-only', 'C-CONTEXT-TYPES',
        PINNED_NODE, [tsc, '-p', 'tsconfig.json', '--noEmit', '--pretty', 'false', '--listFiles'], result.directory, result.environment, signal, 120000);
      retainRuntimeEvidence(state, 'core-only-context022-native-' + state.commands.length + '.json', { format: 1, commandOrdinal: state.commands.length,
        nativeExit: command.exit, stdout: safeOutput(command.stdout, state, result.directory), stderr: safeOutput(command.stderr, state, result.directory) });
      if (!commandSettled(command, signal) || command.stderr !== '') return failure();
      const raw = installedDiagnostics(command.stdout, result.directory);
      if (!restored && raw.length === 1) {
        const directive = source.split('\n')[(raw[0]?.line ?? 0) - 2]?.trim();
        const expected = context022Negatives.find(([id]) => directive === '// @ts-expect-error ' + id);
        if (!expected || !raw[0]?.message.includes(expected[2])) return failure();
      }
      return compilerEvidence(command, state.commands.at(-1)?.ordinal, result.directory, baseline.options, result.graphSha256);
    },
  }, baseline, physicalInventorySha256);
  if (sha(source) !== types.restoredSourceSha256) return failure();
  inventory.length = 0; scan(path.join(result.directory, 'node_modules'));
  if (sha(canonical(inventory.sort())) !== physicalInventorySha256) return failure();
  artifact.recheck(); verifyInstalledContent(result.installedDirectory, artifact.identity); validateCurrent(request, signal.aborted);
  return [{ caseId: 'C-ROOT-IMPORT', outcome: 'PASS', observations: observed({ exports: ['TenancyError', 'defineRlsContext'], errorCode: 'TENANT_ACCESS_REQUIRED', process: processEvidence(smoke) }) },
    { caseId: 'C-OPTIONAL-CLOSURE', outcome: 'PASS', observations: observed({ physicalInventorySha256, categories }) },
    { caseId: 'C-CONTEXT-RUNTIME', outcome: 'PASS', observations: observed({ ...context, process: processEvidence(smoke), physicalInventorySha256 }) },
    { caseId: 'C-CONTEXT-TYPES', outcome: 'PASS', observations: observed(types) },
    { caseId: 'C-CONTEXT-CLOSURE', outcome: 'PASS', observations: observed(closure) },
    { caseId: 'C-EXPORT-BOUNDARY', outcome: 'PASS', observations: observed({ denied, process: processEvidence(smoke), physicalInventorySha256 }) }];
}

function deferred<T>() {
  let resolve!: (value: T) => void, reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; }); void promise.catch(() => {});
  return { promise, resolve, reject };
}
async function bounded<T>(promise: Promise<T>, milliseconds: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try { return await Promise.race([promise, new Promise<never>((_yes, no) => { timer = setTimeout(() => no(new Error('INSTALLED_DEADLINE')), milliseconds); })]); }
  finally { if (timer) clearTimeout(timer); }
}
function descendantsOf(pid: number): number[] {
  const check = spawnSync('/bin/ps', ['-axo', 'pid=,ppid='], { encoding: 'utf8', timeout: 2000, maxBuffer: 1024 * 1024,
    env: { PATH: '/usr/bin:/bin', LANG: 'C', TZ: 'UTC' } });
  if (check.status !== 0 || check.signal !== null || check.error) return failure();
  const pairs = check.stdout.split('\n').filter(Boolean).map(line => line.trim().split(/\s+/).map(Number));
  const result = new Set<number>(); let changed = true;
  while (changed) { changed = false; for (const pair of pairs) {
    const [child, parent] = pair; if (child === undefined || parent === undefined) return failure();
    if ((parent === pid || result.has(parent)) && !result.has(child)) { result.add(child); changed = true; }
  } }
  return [...result];
}
interface WorkerSession {
  readonly ready: Promise<Extract<ProtocolMessageV1, { kind: 'READY' }>>;
  probes(): Promise<readonly ProgramCaseResult[]>;
  close(): Promise<boolean>;
}
function startWorker(request: ValidatedLaneRequest, prepared: PreparedInstallation, artifact: ArchiveBinding, fixture: PostgresFixture,
  endpoint: PrivateEndpoint, contextFixture: PostgresFixture, contextEndpoint: PrivateEndpoint, control: ExecutionControl, state: RuntimeState, signal: AbortSignal): WorkerSession {
  validateCurrent(request, signal.aborted); artifact.recheck(); verifyInstalledContent(prepared.installedDirectory, artifact.identity);
  if (endpoint.host !== '127.0.0.1' || endpoint.database !== 'fixture' || endpoint.user !== 'fixture_app') return failure();
  if (contextEndpoint.host !== '127.0.0.1' || contextEndpoint.database !== 'fixture' || contextEndpoint.user !== 'fixture_app') return failure();
  const inventory = parsed(regular(path.join(request.authority.packageRoot.path, 'tests/fixtures/doctor-context-inventory.json')).bytes.toString('utf8'));
  const source = workerSource(artifact.identity, request.runId, request.invocationBindingSha256, fixture.evidence.run, contextFixture.evidence.run, inventory);
  const filename = path.join(prepared.directory, 'installed-worker.mjs'); writeExclusive(filename, source);
  if (regular(filename).identity.sha256 !== sha(source)) return failure();
  const ready = deferred<Extract<ProtocolMessageV1, { kind: 'READY' }>>(), done = deferred<readonly ProgramCaseResult[]>(), ack = deferred<void>();
  const ended = deferred<{ exit: number | null; signal: NodeJS.Signals | null }>();
  const lane = prepared.gate.installationScope, counts = state.children[lane], startedAt = new Date().toISOString();
  let sequence = 0, bytes = 0, outputLimit = false, closed = false, stopSent = false, closePromise: Promise<boolean> | undefined, spawnFailed = false;
  const knownDescendants = new Set<number>();
  const child = spawn(PINNED_NODE, [filename], { cwd: prepared.directory, env: prepared.environment, shell: false, detached: false,
    stdio: ['ignore', 'pipe', 'pipe', 'ipc'], serialization: 'json' });
  counts.activeAtEnd++; counts.streamsOpenAtEnd += 2;
  child.once('spawn', () => { counts.spawned++; });
  control.accept({ kind: 'CHILD_STARTED' });
  const reject = (code: string) => { const error = new Error(code); ready.reject(error); done.reject(error); control.accept({ kind: 'FAILURE', stage: 'primary', reason: error }); };
  const readOutput = (chunk: Buffer) => {
    bytes += chunk.length;
    // The worker has no output protocol on stdio. Discard arbitrary output;
    // credentials/causes/rows cannot enter a report, even as a raw-output hash.
    if (bytes) reject('WORKER_UNEXPECTED_OUTPUT');
    if (bytes > 1024 * 1024) { outputLimit = true; state.unsafeChildren = true; child.kill('SIGTERM'); }
  };
  child.stdout?.on('data', (chunk: Buffer) => readOutput(chunk)); child.stderr?.on('data', (chunk: Buffer) => readOutput(chunk));
  if (!child.stdout || !child.stderr) { reject('WORKER_STREAMS_MISSING'); state.unsafeChildren = true; }
  child.on('message', (raw: unknown) => {
    const step = control.accept({ kind: 'MESSAGE', direction: 'received', value: raw });
    if (!step.message.present || step.actions.includes('REJECT')) { reject('WORKER_PROTOCOL_FAILED'); return; }
    const message = step.message.value;
    if (message.kind === 'READY') {
      if (message.observedArtifactSha256 !== artifact.identity.artifact.sha256 || message.observedArtifactSha512 !== artifact.identity.artifact.sha512
        || message.sri !== artifact.identity.artifact.sri || message.installedContentManifestSha256 !== artifact.identity.contentManifestSha256
        || message.packageName !== artifact.identity.package.name || message.packageVersion !== artifact.identity.package.version) { reject('WORKER_IDENTITY_FAILED'); return; }
      ready.resolve(message);
    } else if (message.kind === 'PROBES_DONE') done.resolve(message.cases);
    else if (message.kind === 'CLOSED') ack.resolve();
    else if (message.kind === 'FAILED') reject('WORKER_' + message.code);
  });
  child.once('error', () => { spawnFailed = true; reject('WORKER_SPAWN_FAILED'); });
  child.once('close', (exit, childSignal) => {
    closed = true; counts.activeAtEnd--; counts.streamsOpenAtEnd -= 2; if (child.pid !== undefined) counts.closed++;
    ended.resolve({ exit, signal: childSignal });
    if (!control.view().closeAck) { ready.reject(new Error('WORKER_NO_ACK')); done.reject(new Error('WORKER_NO_ACK')); }
  });
  function send(payload: Readonly<Record<string, unknown>>): void {
    const step = control.accept({ kind: 'MESSAGE', direction: 'sent', value: { protocolVersion: 1, runId: request.runId, sequence: ++sequence, ...payload } });
    if (!step.message.present || step.actions.includes('REJECT') || !child.connected) return failure();
    child.send(step.message.value, error => { if (error) reject('WORKER_SEND_FAILED'); });
  }
  const stop = () => {
    if (stopSent || closed) return; stopSent = true;
    if (child.pid !== undefined) for (const pid of descendantsOf(child.pid)) knownDescendants.add(pid);
    send({ kind: 'STOP' });
  };
  const onAbort = () => { try { control.accept({ kind: 'CANCEL' }); stop(); } catch { state.unsafeChildren = true; } };
  signal.addEventListener('abort', onAbort, { once: true });
  if (signal.aborted) onAbort();
  else send({ kind: 'INIT', lane: lane === 'example' ? 'example' : 'nest-esm', artifactPath: artifact.path,
    artifactSha256: artifact.identity.artifact.sha256, artifactSha512: artifact.identity.artifact.sha512, sri: artifact.identity.artifact.sri,
    contentManifestSha256: artifact.identity.contentManifestSha256, fixture: { ...endpoint, user: 'fixture_app', database: 'fixture', tarballSha256: artifact.identity.artifact.sha256 },
    contextFixture: { ...contextEndpoint, user: 'fixture_app', database: 'fixture', tarballSha256: artifact.identity.artifact.sha256 } });
  return { ready: bounded(ready.promise, 15000), async probes() { send({ kind: 'RUN_PROBES' }); return bounded(done.promise, 45000); },
    close() {
      closePromise ??= (async () => {
        let acknowledged = false, natural = false;
        try { stop(); await bounded(ack.promise, 20000); acknowledged = true; }
        catch { control.accept({ kind: 'DEADLINE' }); state.unsafeChildren = true; }
        let result: { exit: number | null; signal: NodeJS.Signals | null };
        try { result = await bounded(ended.promise, 5000); }
        catch {
          counts.forcedTermination = true; state.unsafeChildren = true; child.kill('SIGKILL');
          result = await bounded(ended.promise, 5000);
        } finally { signal.removeEventListener('abort', onAbort); }
        let descendantsEmpty = true;
        if (child.pid !== undefined) {
          descendantsEmpty = descendantsOf(child.pid).length === 0;
          for (const pid of knownDescendants) try { process.kill(pid, 0); descendantsEmpty = false; } catch (error) {
            if (!(error instanceof Error) || !('code' in error) || error.code !== 'ESRCH') descendantsEmpty = false;
          }
        }
        natural = !spawnFailed && result.signal === null && result.exit !== null && !counts.forcedTermination && !outputLimit && descendantsEmpty;
        control.accept({ kind: 'WORK_SETTLED' });
        control.accept({ kind: 'CHILD_CLOSED', natural, streamsClosed: counts.streamsOpenAtEnd === 0, descendantsEmpty });
        state.unsafeChildren ||= !natural || !acknowledged;
        state.commands.push({ ordinal: state.commands.length + 1, id: 'WORKER', laneId: lane, caseId: null,
          sanitizedArgv: ['node', '<scope>/installed-worker.mjs'], cwdLabel: lane, startedAt: observed(startedAt), endedAt: observed(new Date().toISOString()),
          process: { kind: 'started', pid: child.pid === undefined ? absent('SPAWN_FAILED') : observed(child.pid), nativeExit: result.exit,
            signal: nativeSignal(result.signal), closed, spawnFailed, deadlineHit: !acknowledged, outputLimitHit: outputLimit },
          signalDelivery: absent('NOT_APPLICABLE'), sanitizedOutputSha256: bytes ? absent('PARSE_FAILED') : observed(sha('')) });
        if (!natural || !acknowledged) return false;
        artifact.recheck(); verifyInstalledContent(prepared.installedDirectory, artifact.identity); return true;
      })(); return closePromise;
    } };
}

interface HttpResponse {
  readonly status: number | undefined; readonly body: string; readonly completed: boolean;
  readonly socketOpened: boolean; readonly aborted: boolean; readonly requestClosed: boolean; readonly socketClosed: boolean;
}
async function httpCall(url: URL, method: 'GET' | 'POST', headers: readonly string[], body: string | undefined,
  signal: AbortSignal, abortAtConnect = false): Promise<HttpResponse> {
  if (signal.aborted || url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || url.pathname !== '/' || url.username || url.password || url.search || url.hash) return failure();
  return new Promise(resolve => {
    const abort = new AbortController(); let status: number | undefined, data = '', completed = false, opened = false,
      deliberatelyAborted = false, aborted = false, requestClosed = false, socketClosed = false, socketAssigned = false, failed = false;
    const finish = () => {
      if (!requestClosed || socketAssigned && !socketClosed) return;
      clearTimeout(deadline);
      signal.removeEventListener('abort', cancel);
      resolve({ status, body: data, completed: completed && !failed, socketOpened: opened, aborted, requestClosed, socketClosed });
    };
    const cancel = () => abort.abort();
    signal.addEventListener('abort', cancel, { once: true });
    const client = httpRequest({ hostname: url.hostname, port: url.port, path: '/parents', method, agent: false,
      headers: ['Host', url.host, ...(body === undefined ? [] : ['Content-Type', 'application/json', 'Content-Length', String(Buffer.byteLength(body))]), ...headers], signal: abort.signal }, response => {
      status = response.statusCode; response.setEncoding('utf8');
      response.on('data', (chunk: string) => { data += chunk; if (Buffer.byteLength(data) > 65536) { failed = true; client.destroy(new Error('HTTP_OUTPUT_LIMIT')); } });
      response.on('end', () => { completed = true; }); response.on('error', () => { failed = true; });
      response.on('close', () => { if (!completed) failed = true; });
    });
    client.on('socket', socket => {
      socketAssigned = true;
      socket.once('connect', () => { opened = true; if (abortAtConnect) { deliberatelyAborted = true; abort.abort(); } });
      socket.once('close', () => { socketClosed = true; finish(); });
    });
    client.once('error', (error: unknown) => {
      failed = true; aborted = deliberatelyAborted && abort.signal.aborted && error instanceof Error && error.name === 'AbortError'
        && 'code' in error && error.code === 'ABORT_ERR';
    });
    client.once('close', () => { requestClosed = true; finish(); });
    const deadline = setTimeout(() => { failed = true; client.destroy(new Error('HTTP_DEADLINE')); }, 10000);
    if (body !== undefined) client.write(body); client.end();
  });
}
function expectedRows(run: string, tenant: 'A' | 'B', written: ReadonlySet<string>): unknown[] {
  const rows = [{ tenantId: tenant, id: tenant === 'A' ? 1 : 2, value: run + '_' + tenant }];
  if (written.has(tenant)) rows.push({ tenantId: tenant, id: tenant === 'A' ? 101 : 102, value: run + '_014_' + tenant + (tenant === 'A' ? '101' : '102') });
  return rows;
}
function orderedRows(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return failure();
  return value.map(object).sort((a, b) => integer(a.id) - integer(b.id));
}
function httpFacts(response: HttpResponse, method: 'GET' | 'POST', status: number | readonly number[], tenant: 'A' | 'B', run: string,
  written: ReadonlySet<string>, state: RuntimeState): HttpFacts {
  let leakDetected = false, bodyMatched = false, dataset: Observation<DatasetFacts> = absent('NOT_APPLICABLE');
  try { safeOutput(response.body, state, '<http>'); } catch { leakDetected = true; }
  try {
    const body = parsed(response.body);
    if (response.status === 200) {
      const data = exact(body, ['tenantId', 'rows', 'related']);
      const expected = expectedRows(run, tenant, written), rows = orderedRows(data.rows), related = orderedRows(data.related);
      const expectedRelated = expected.map(raw => {
        const row = object(raw); return { ...row, children: integer(row.id) < 3
          ? [{ tenantId: tenant, id: tenant === 'A' ? 11 : 12, parentId: tenant === 'A' ? 1 : 2, value: run + '_child_' + tenant }] : [] };
      });
      const matched = data.tenantId === tenant && canonical(rows) === canonical(expected) && canonical(related) === canonical(expectedRelated);
      dataset = observed({ parentCount: rows.length, relatedParentCount: related.length,
        childCount: related.reduce((n, row) => { if (!Array.isArray(row.children)) return failure(); return n + row.children.length; }, 0), matched });
      bodyMatched = matched;
    } else if (response.status === 201) {
      const id = tenant === 'A' ? 101 : 102;
      if (!Array.isArray(body)) return failure();
      bodyMatched = canonical(body) === canonical([{ id, tenantId: tenant, value: run + '_014_' + tenant + id }]);
      dataset = observed({ parentCount: body.length, relatedParentCount: 0, childCount: 0, matched: bodyMatched });
    } else bodyMatched = canonical(body) === canonical({ error: response.status === 500 ? 'REQUEST_FAILED' : 'REQUEST_REJECTED' });
  } catch { bodyMatched = false; dataset = absent('PARSE_FAILED'); }
  const expectedStatus = typeof status === 'number' ? response.status === status : response.status !== undefined && status.includes(response.status);
  return { method, route: '/parents', status: response.status === undefined ? absent('NO_RESPONSE') : observed(response.status), responseCompleted: response.completed,
    bodyShapeMatched: observed(bodyMatched && expectedStatus), dataset, redaction: { checked: true, leakDetected } };
}
function httpPassed(facts: HttpFacts): boolean {
  return facts.responseCompleted && facts.status.kind === 'observed' && facts.bodyShapeMatched.kind === 'observed' && facts.bodyShapeMatched.value
    && facts.redaction.checked && !facts.redaction.leakDetected && (facts.dataset.kind !== 'observed' || facts.dataset.value.matched);
}
async function installedHttp(url: URL, fixture: PostgresFixture, state: RuntimeState, signal: AbortSignal,
  results: CaseResult[], written: Set<string>): Promise<void> {
  const headers = (tenant: 'A' | 'B', claim: string = tenant) => ['Authorization', 'Bearer demo-token-' + tenant.toLowerCase(), 'x-tenant-id', claim];
  const run = fixture.evidence.run;
  const get = async (caseId: HttpSingleCaseId, tenant: 'A' | 'B', custom: readonly string[], status: number | readonly number[]) => {
    try {
      const facts = httpFacts(await httpCall(url, 'GET', custom, undefined, signal), 'GET', status, tenant, run, written, state);
      results.push({ caseId, outcome: httpPassed(facts) ? 'PASS' : 'FAIL', observations: observed(facts) });
      if (!httpPassed(facts)) throw new Error('HTTP_CASE_FAILED');
    } catch (reason) { if (!results.some(result => result.caseId === caseId)) results.push({ caseId, outcome: 'FAIL', observations: absent('NO_RESPONSE') }); throw reason; }
  };
  const post = async (caseId: HttpSingleCaseId, tenant: 'A' | 'B', body: unknown, status: number) => {
    try {
      const facts = httpFacts(await httpCall(url, 'POST', headers(tenant), JSON.stringify(body), signal), 'POST', status, tenant, run, written, state);
      results.push({ caseId, outcome: httpPassed(facts) ? 'PASS' : 'FAIL', observations: observed(facts) });
      if (!httpPassed(facts)) throw new Error('HTTP_CASE_FAILED');
    } catch (reason) { if (!results.some(result => result.caseId === caseId)) results.push({ caseId, outcome: 'FAIL', observations: absent('NO_RESPONSE') }); throw reason; }
  };
  await get('H-GET-A', 'A', headers('A'), 200); await get('H-GET-B', 'B', headers('B'), 200);
  await get('H-NO-BEARER', 'A', ['x-tenant-id', 'A'], 401);
  await get('H-FAKE-BEARER', 'A', ['Authorization', 'Bearer invalid-demo', 'x-tenant-id', 'A'], 401);
  await get('H-NO-CLAIM', 'A', ['Authorization', 'Bearer demo-token-a'], 400);
  await get('H-BAD-CLAIM', 'A', headers('A', 'alias-A'), 400); await get('H-SPOOF-A-B', 'A', headers('A', 'B'), 403);
  await get('H-DUPLICATE-HEADER', 'A', [...headers('A'), 'x-tenant-id', 'B'], [400, 403]);
  await post('H-BODY-TENANT', 'A', { id: 101, value: 'invalid', tenantId: 'B' }, 400);
  await post('H-BODY-EXTRA', 'A', { id: 101, value: 'invalid', extra: true }, 400);
  await post('H-BODY-TYPE', 'A', { id: 'wrong', value: 'invalid' }, 400);
  await post('H-BODY-ID', 'A', { id: 0, value: 'invalid' }, 400);
  await post('H-BODY-LARGE', 'A', { id: 101, value: 'x'.repeat(4096) }, 413);
  const ids: readonly ParallelRequestId[] = ['p-a1', 'p-b1', 'p-a2', 'p-b2', 'p-a3', 'p-b3', 'p-a4', 'p-b4'];
  const settled = await Promise.allSettled(ids.map(async requestId => {
    const tenant = requestId.startsWith('p-a') ? 'A' : 'B';
    return { requestId, response: httpFacts(await httpCall(url, 'GET', headers(tenant), undefined, signal), 'GET', 200, tenant, run, written, state) };
  }));
  const requests: ParallelFacts['requests'][number][] = [];
  for (const result of settled) if (result.status === 'fulfilled') requests.push(result.value);
  if (requests.length !== ids.length || requests.some(request => !httpPassed(request.response))) {
    results.push({ caseId: 'H-PARALLEL', outcome: 'FAIL', observations: observed({ requests }) });
    throw new Error('HTTP_PARALLEL_FAILED');
  }
  results.push({ caseId: 'H-PARALLEL', outcome: 'PASS', observations: observed({ requests }) });
  await post('H-POST-A101', 'A', { id: 101, value: run + '_014_A101' }, 201); written.add('A');
  await post('H-POST-B102', 'B', { id: 102, value: run + '_014_B102' }, 201); written.add('B');
  await post('H-DUPLICATE-PK', 'A', { id: 101, value: run + '_different' }, 500);
  await post('H-DUPLICATE-VALUE', 'A', { id: 103, value: run + '_014_A101' }, 500);
  await get('H-AFTER-ERROR', 'A', headers('A'), 200);
  let abort: HttpResponse, followup: HttpFacts;
  try {
    abort = await httpCall(url, 'GET', headers('A'), undefined, signal, true);
    followup = httpFacts(await httpCall(url, 'GET', headers('A'), undefined, signal), 'GET', 200, 'A', run, written, state);
  } catch (reason) { results.push({ caseId: 'H-ABORT', outcome: 'INCONCLUSIVE', observations: absent('NO_RESPONSE') }); throw reason; }
  const success = abort.socketOpened && abort.aborted && abort.requestClosed && abort.socketClosed && httpPassed(followup);
  results.push({ caseId: 'H-ABORT', outcome: success ? 'PASS' : 'INCONCLUSIVE', observations: observed({ method: 'GET', route: '/parents',
    socketOpened: abort.socketOpened, abortObserved: abort.aborted, requestClosed: abort.requestClosed, socketClosed: abort.socketClosed,
    responseStatus: abort.status === undefined ? absent('NO_RESPONSE') : observed(abort.status), followup, sqlCancellationPromised: false }) });
}

function cliStatus(value: unknown): value is CliStatus { return ['conformant', 'findings', 'usage-error', 'execution-error', 'inconclusive', 'unsupported', 'cancelled'].includes(String(value)); }
function cliFinding(value: unknown): value is CliFinding { return ['ARGV_INVALID', 'INVENTORY_INVALID', 'CATALOG_DRIFT', 'EXECUTION_FAILED', 'EVIDENCE_INSUFFICIENT', 'SURFACE_UNSUPPORTED', 'CANCELLED'].includes(String(value)); }
function cliCheck(value: unknown): value is CliCheck { return ['inventory-v1', 'inventory-v2', 'catalog-roles', 'catalog-tables', 'catalog-policies', 'catalog-grants'].includes(String(value)); }
function projectCli(command: 'help' | 'inventory' | 'doctor', result: CapturedCommand, state: RuntimeState, cwd: string): CliFacts {
  safeOutput(result.stdout, state, cwd); safeOutput(result.stderr, state, cwd);
  const base = { command, process: processEvidence(result), redaction: { checked: true, leakDetected: false } };
  if (command === 'help') return { ...base, jsonParsed: false, jsonSchemaVersion: absent('NOT_APPLICABLE'), reportCommand: absent('NOT_APPLICABLE'),
    reportStatus: absent('NOT_APPLICABLE'), findings: [], findingCount: absent('NOT_APPLICABLE'), checksExecuted: [], scope: absent('NOT_APPLICABLE'),
    helpTextMatched: observed(result.stdout.includes('inventory') && result.stdout.includes('doctor') && !result.stdout.includes('partial6')) };
  try {
    const report = exact(parsed(result.stdout), ['schemaVersion', 'command', 'status', 'scope', 'checksExecuted', 'findings', 'limitations', 'summary']);
    if (report.schemaVersion !== 1 && report.schemaVersion !== 2 || report.command !== null && report.command !== 'inventory' && report.command !== 'doctor'
      || !cliStatus(report.status) || !Array.isArray(report.findings) || !Array.isArray(report.checksExecuted)) return failure();
    const findings = report.findings.map((raw: unknown) => { const code = object(raw).code; if (!cliFinding(code)) return failure(); return code; });
    const checksExecuted = report.checksExecuted.map((raw: unknown) => { if (!cliCheck(raw)) return failure(); return raw; });
    const scope = exact(report.scope, ['schemas', 'tables']);
    return { ...base, jsonParsed: true, jsonSchemaVersion: observed(report.schemaVersion), reportCommand: observed(report.command), reportStatus: observed(report.status),
      findings, findingCount: observed(findings.length), checksExecuted, scope: observed({ schemas: integer(scope.schemas), tables: integer(scope.tables) }), helpTextMatched: absent('NOT_APPLICABLE') };
  } catch {
    return { ...base, jsonParsed: false, jsonSchemaVersion: absent('PARSE_FAILED'), reportCommand: absent('PARSE_FAILED'), reportStatus: absent('PARSE_FAILED'),
      findings: [], findingCount: absent('PARSE_FAILED'), checksExecuted: [], scope: absent('PARSE_FAILED'), helpTextMatched: absent('NOT_APPLICABLE') };
  }
}
function cliPassed(id: Exclude<CliCaseId, 'K-BIN'>, facts: CliFacts, delivery: CommandEvidence['signalDelivery']): boolean {
  const p = facts.process;
  if (p.kind !== 'started' || !p.closed || p.signal !== null || p.deadlineHit || p.outputLimitHit || p.spawnFailed || !facts.redaction.checked || facts.redaction.leakDetected) return false;
  if (id === 'K-HELP') return p.nativeExit === 0 && facts.helpTextMatched.kind === 'observed' && facts.helpTextMatched.value;
  const v2 = id === 'K-INVENTORY-V2' || id === 'K-CONTEXT-V2' || id === 'K-CONTEXT-V2-UNKNOWN';
  if (!facts.jsonParsed || facts.jsonSchemaVersion.kind !== 'observed' || facts.jsonSchemaVersion.value !== (v2 ? 2 : 1)
    || facts.findingCount.kind !== 'observed' || facts.findingCount.value !== facts.findings.length || facts.reportStatus.kind !== 'observed') return false;
  const status = facts.reportStatus.value;
  if (v2) {
    if (facts.scope.kind !== 'observed' || facts.scope.value.schemas !== 1 || facts.scope.value.tables !== 5) return false;
    if (id === 'K-CONTEXT-V2-UNKNOWN') return p.nativeExit === 4 && ['unsupported', 'inconclusive'].includes(status)
      && facts.findings.some(f => f === 'SURFACE_UNSUPPORTED' || f === 'EVIDENCE_INSUFFICIENT') && !facts.findings.includes('CATALOG_DRIFT');
    const expected = id === 'K-INVENTORY-V2' ? ['inventory-v2'] : ['inventory-v2', 'catalog-roles', 'catalog-tables', 'catalog-policies', 'catalog-grants'];
    return p.nativeExit === 0 && status === 'conformant' && facts.findings.length === 0
      && canonical([...facts.checksExecuted].sort()) === canonical(expected.sort());
  }
  if (id === 'K-INVENTORY' || id === 'K-BASELINE') {
    const expected = id === 'K-INVENTORY' ? ['inventory-v1'] : ['inventory-v1', 'catalog-roles', 'catalog-tables', 'catalog-policies', 'catalog-grants'];
    return p.nativeExit === 0 && status === 'conformant' && facts.scope.kind === 'observed' && facts.scope.value.schemas === 1 && facts.scope.value.tables === 2
      && facts.findings.length === 0 && canonical([...facts.checksExecuted].sort()) === canonical(expected.sort());
  }
  if (id === 'K-DRIFT') return p.nativeExit === 1 && status === 'findings' && facts.findings.includes('CATALOG_DRIFT');
  if (id === 'K-USAGE') return p.nativeExit === 2 && status === 'usage-error' && facts.findings.some(f => f === 'ARGV_INVALID' || f === 'INVENTORY_INVALID');
  if (id === 'K-WRONG-PASSWORD') return p.nativeExit === 3 && status === 'execution-error' && facts.findings.includes('EXECUTION_FAILED');
  if (id === 'K-UNSUPPORTED') return p.nativeExit === 4 && ['unsupported', 'inconclusive'].includes(status) && facts.findings.some(f => f === 'SURFACE_UNSUPPORTED' || f === 'EVIDENCE_INSUFFICIENT');
  return p.nativeExit === 5 && status === 'cancelled' && facts.findings.includes('CANCELLED') && delivery.kind === 'observed'
    && delivery.value.signal === 'SIGINT' && delivery.value.delivered && delivery.value.afterSpawn && delivery.value.afterReadiness
    && delivery.value.readinessKind === 'postgres-startup' && p.pid.kind === 'observed' && delivery.value.targetPid === p.pid.value;
}
function connectionUri(endpoint: PrivateEndpoint, password: string): string {
  if (endpoint.host !== '127.0.0.1' || endpoint.user !== 'fixture_app' || endpoint.database !== 'fixture') return failure();
  return 'postgresql://fixture_app:' + encodeURIComponent(password) + '@127.0.0.1:' + endpoint.port + '/fixture?sslmode=disable';
}
async function installedCli(prepared: PreparedInstallation, artifact: ArchiveBinding, fixture: PostgresFixture, contextFixture: PostgresFixture,
  request: ValidatedLaneRequest, state: RuntimeState, signal: AbortSignal, results: CaseResult[]): Promise<void> {
  verifyInstalledContent(prepared.installedDirectory, artifact.identity);
  const metadata = object(parsed(regular(path.join(prepared.installedDirectory, 'package.json')).bytes.toString('utf8')));
  const bins = object(metadata.bin), name = Object.keys(bins)[0];
  if (Object.keys(bins).length !== 1 || name !== 'tenancy-internal' || text(bins[name]).replace(/^\.\//, '') !== 'dist/cli/main.js') return failure();
  const target = path.join(prepared.installedDirectory, 'dist/cli/main.js'), link = path.join(prepared.directory, 'node_modules/.bin', name);
  const linkStat = fs.lstatSync(link), targetStat = fs.lstatSync(target);
  const containedLink = linkStat.isSymbolicLink() && fs.realpathSync(link) === target;
  const shebangMatched = regular(target).bytes.toString('utf8').startsWith('#!/usr/bin/env node\n'), executable = (targetStat.mode & 0o111) !== 0;
  if (!containedLink || !shebangMatched || !executable) return failure();
  artifact.recheck();
  const barrelScript = path.join(prepared.directory, 'cli-barrel022.mjs');
  writeExclusive(barrelScript, "import assert from 'node:assert/strict';import * as cli from '@rls-drizzle/tenancy-internal/cli';assert.deepEqual(Object.keys(cli).sort(),['runCli']);\n");
  const barrel = await runtimeCommand(state, 'CLI', 'cli', null, PINNED_NODE, [barrelScript], prepared.directory, prepared.environment, signal, 10000);
  if (!commandSettled(barrel, signal) || barrel.exit !== 0 || barrel.stdout !== '' || barrel.stderr !== '') return failure();
  const smoke = await runtimeCommand(state, 'CLI', 'cli', 'K-BIN', link, ['help'], prepared.directory, prepared.environment, signal, 10000);
  const smokeFacts = projectCli('help', smoke, state, prepared.directory);
  results.push({ caseId: 'K-BIN', outcome: cliPassed('K-HELP', smokeFacts, smoke.signalDelivery) ? 'PASS' : 'FAIL', observations: observed({
    process: processEvidence(smoke), target: observed('dist/cli/main.js'), containedLink, shebangMatched, executable,
    packageName: text(metadata.name), packageVersion: text(metadata.version), redaction: smokeFacts.redaction }) });
  const dataDirectory = path.join(request.authority.transient.path, 'cli-data'); ownDirectory(dataDirectory);
  const inventory = path.join(dataDirectory, 'inventory.json'), invalid = path.join(dataDirectory, 'invalid.json');
  const inventoryV2 = path.join(dataDirectory, 'context-inventory.json');
  writeExclusive(inventory, regular(path.join(request.authority.packageRoot.path, 'tests/fixtures/doctor-inventory.json')).bytes.toString('utf8'));
  writeExclusive(inventoryV2, regular(path.join(request.authority.packageRoot.path, 'tests/fixtures/doctor-context-inventory.json')).bytes.toString('utf8'));
  writeExclusive(invalid, '{');
  const x01Results: X01Result[] = [];
  const legacyEndpoint = await fixture.endpoint(), contextEndpoint = await contextFixture.endpoint();
  const x01: X01Ports = {
    directory: dataDirectory, fixtureDirectory: path.join(request.authority.packageRoot.path, 'tests/fixtures'),
    environment: prepared.environment,
    legacyUri: connectionUri(legacyEndpoint, legacyEndpoint.password),
    contextUri: connectionUri(contextEndpoint, contextEndpoint.password),
    badPasswordUri: connectionUri(legacyEndpoint, legacyEndpoint.password + '-deliberately-wrong'),
    registerSecret: value => { state.secrets.add(value); },
    checkOutput: value => {
      if (safeOutput(value, state, prepared.directory) !== value || /\b(?:SELECT|CREATE|ALTER|INSERT|DELETE|UPDATE|ROLLBACK|COMMIT)\s/u.test(value)) failure();
      for (const name of ['Fixture Text', 'context_fixture', 'fixture_app', 'parents', 'children']) if (value.includes(name)) failure();
    },
    invoke: async (id, argv, environment, authenticatedReady) => {
      validateCurrent(request, signal.aborted); artifact.recheck(); verifyInstalledContent(prepared.installedDirectory, artifact.identity);
      const readiness: CliCancelReadiness | undefined = authenticatedReady === undefined ? undefined : { kind: 'postgres-authenticated', ready: authenticatedReady };
      const output = await runtimeCommand(state, 'CLI', 'cli', id, link, argv, prepared.directory, environment, signal, 45000, readiness);
      artifact.recheck(); verifyInstalledContent(prepared.installedDirectory, artifact.identity);
      const delivery = output.signalDelivery;
      return { stdout: output.stdout, stderr: output.stderr, process: processEvidence(output), authenticatedSignalDelivered: delivery.kind === 'observed' && delivery.value.readinessKind === 'postgres-authenticated' && delivery.value.delivered };
    },
  };
  async function invoke(id: Exclude<CliCaseId, 'K-BIN'>, f: PostgresFixture, badPassword = false): Promise<void> {
    validateCurrent(request, signal.aborted); artifact.recheck(); verifyInstalledContent(prepared.installedDirectory, artifact.identity);
    let witness: Awaited<ReturnType<typeof createCliCancelWitness>> | undefined, primary: Presence<unknown> = { present: false };
    try {
    let command: 'help' | 'inventory' | 'doctor', args: string[], environment = prepared.environment;
    const v2 = id === 'K-INVENTORY-V2' || id === 'K-CONTEXT-V2' || id === 'K-CONTEXT-V2-UNKNOWN';
    if (id === 'K-HELP') { command = 'help'; args = ['help']; }
    else if (id === 'K-INVENTORY' || id === 'K-INVENTORY-V2' || id === 'K-USAGE') { command = 'inventory'; args = ['inventory', '--inventory', id === 'K-USAGE' ? invalid : v2 ? inventoryV2 : inventory, '--json']; }
    else {
      if (id === 'K-CANCEL') witness = await createCliCancelWitness();
      const endpoint: PrivateEndpoint = witness === undefined ? await f.endpoint() : { host: '127.0.0.1', port: witness.port, database: 'fixture', user: 'fixture_app', password: 'owned-cancel-' + request.runId + '-' + state.commands.length };
      const password = badPassword ? endpoint.password + '-deliberately-wrong' : endpoint.password;
      const uri = connectionUri(endpoint, password); state.secrets.add(password); state.secrets.add(uri);
      environment = { ...prepared.environment, RLS014_OWNED_PG: uri }; command = 'doctor';
      args = ['doctor', '--inventory', v2 ? inventoryV2 : inventory, '--connection-env', 'RLS014_OWNED_PG', '--json'];
    }
    let output: CapturedCommand;
    try { output = await runtimeCommand(state, 'CLI', 'cli', id, id === 'K-CANCEL' ? link : PINNED_NODE, id === 'K-CANCEL' ? args : [target, ...args], prepared.directory, environment, signal, 30000, witness); }
    catch (reason) { results.push({ caseId: id, outcome: 'INCONCLUSIVE', observations: absent('PROCESS_FAILED') }); throw reason; }
    const facts = projectCli(command, output, state, prepared.directory), pass = cliPassed(id, facts, output.signalDelivery);
    const unrecognizedContext = id === 'K-CONTEXT-V2' && cliPassed('K-CONTEXT-V2-UNKNOWN', facts, output.signalDelivery);
    results.push({ caseId: id, outcome: pass ? 'PASS' : unrecognizedContext || id === 'K-CANCEL' ? 'INCONCLUSIVE' : 'FAIL', observations: observed(facts) });
    artifact.recheck(); verifyInstalledContent(prepared.installedDirectory, artifact.identity);
    } catch (reason) { primary = { present: true, value: reason }; }
    const cleanup: unknown[] = [];
    if (witness) try { await witness.close(); } catch (reason) { cleanup.push(reason); state.unsafeChildren = true; }
    throwInstalledFailures(primary, cleanup);
  }
  await invoke('K-HELP', fixture); await invoke('K-INVENTORY', fixture); await invoke('K-BASELINE', fixture);
  await invoke('K-INVENTORY-V2', contextFixture); await invoke('K-CONTEXT-V2', contextFixture);
  await invoke('K-USAGE', fixture); await invoke('K-WRONG-PASSWORD', fixture, true);
  // The same installed bin/digest, never runCli(source) or npx. Offline golden
  // files are independent inputs; no changes to consumer template hash pins.
  try {
    await installedX01Offline(x01, x01Results);
    await installedX01Connected(x01, x01Results);
  } finally { results.push(...x01Results); x01Results.length = 0; }
  for (const [id, profile] of [['K-DRIFT', 'force-off'], ['K-UNSUPPORTED', 'view'], ['K-CONTEXT-V2-UNKNOWN', 'shadow-function']] as const) {
    validateCurrent(request, signal.aborted);
    const directory = ownDirectory(path.join(request.authority.transient.path, id));
    const control = createExecutionControl({ role: 'parent', runId: request.runId, invocationBindingSha256: request.invocationBindingSha256 });
    control.accept({ kind: 'AUTHORITY', valid: true });
    const local = await localDocker(), extra = new PostgresFixture(local.docker, signal);
    const resourceSlot = id === 'K-DRIFT' ? 'cli-drift' : id === 'K-UNSUPPORTED' ? 'cli-unsupported' : 'cli-context-unknown';
    recordFixtureResource(state, request, resourceSlot, extra);
    let fixtureOwned = false, configured = false, oracleVerified = false, ownFailure: Presence<unknown> = { present: false };
    const cleanupFailures: unknown[] = [];
    const captureCleanup = async <T>(work: () => Promise<T>): Promise<T> => {
      try { return await work(); }
      catch (reason) { cleanupFailures.push(reason); throw reason; }
    };
    try {
      await extra.preflight(); validateCurrent(request, signal.aborted);
      control.accept({ kind: 'FIXTURE_OWNED' }); fixtureOwned = true;
      await extra.acquire(); await extra.ready();
      if (id === 'K-CONTEXT-V2-UNKNOWN') { await extra.setupContext(); await extra.oracleContext('baseline'); await extra.configureContextDoctorCase(profile); }
      else { await extra.setupRls(); await extra.oracleRls(); await extra.configureDoctorCase(profile); }
      configured = true; await invoke(id, extra);
      if (id === 'K-DRIFT' || id === 'K-CONTEXT-V2-UNKNOWN') {
        const endpoint = await extra.endpoint(); state.secrets.add(endpoint.password);
        try { await installedX01Negative(x01, x01Results, id === 'K-DRIFT' ? 'drift' : 'unknown', connectionUri(endpoint, endpoint.password)); }
        finally { results.push(...x01Results); x01Results.length = 0; }
      }
    } catch (reason) { ownFailure = { present: true, value: reason }; control.accept({ kind: 'FAILURE', stage: 'primary', reason }); }
    try {
      if (fixtureOwned) {
        try { if (id === 'K-CONTEXT-V2-UNKNOWN') await extra.oracleContext('baseline'); else await extra.oracleRls(); oracleVerified = true; }
        catch (reason) {
          const expectedDrift = configured && profile === 'force-off' && reason instanceof Error && 'code' in reason && reason.code === 'RLS_CATALOG_MISMATCH';
          if (!expectedDrift) { cleanupFailures.push(reason); control.accept({ kind: 'FAILURE', stage: 'cleanup', reason }); }
          else oracleVerified = true;
        }
        control.accept({ kind: 'ORACLE_SETTLED' });
      }
      if (state.unsafeChildren) control.accept({ kind: 'AUTHORITY', valid: false });
      const ports: CleanupPorts = { assertCurrentOwnership: () => captureCleanup(async () => { validateCurrent(request); matchDirectory(directory); return true; }),
        cleanupFixture: () => captureCleanup(async () => { await extra.cleanup(); if (!extra.evidence.cleanup.containerAbsent || !extra.evidence.cleanup.networkAbsent) return failure(); recordFixtureResource(state, request, resourceSlot, extra, oracleVerified, true); }),
        removeTransient: () => captureCleanup(async () => { await local.dispose(); removeDirectory(directory); }) };
      await performCleanupStep(control, ports); await performCleanupStep(control, ports);
      recordFixtureResource(state, request, resourceSlot, extra, oracleVerified);
      if (control.view().uncertain || !control.view().transientRemoved) { state.unsafeChildren = true; cleanupFailures.push(new Error('CLI_FIXTURE_UNCERTAIN')); }
      else {
        const outcome = control.settle();
        if (!outcome.ok && !ownFailure.present && cleanupFailures.length === 0) cleanupFailures.push(outcome.reason);
      }
    } catch (reason) {
      cleanupFailures.push(reason); state.unsafeChildren = true;
      control.accept({ kind: 'AUTHORITY', valid: false });
    }
    throwInstalledFailures(ownFailure, cleanupFailures);
  }
  // Only the real installed bin's bounded PostgreSQL startup authorizes SIGINT;
  // the inert endpoint never supplies authentication, SQL or fixture credentials.
  await invoke('K-CANCEL', fixture);
  // Closed final host owns its wire/fixture/files and verifies their absence.
  // The installed child capture remains the original one; no second supervisor.
  try { await installedX01Scenarios(x01, x01Results, createCliX01ScenarioHost()); }
  finally { results.push(...x01Results); x01Results.length = 0; }
  artifact.recheck(); verifyInstalledContent(prepared.installedDirectory, artifact.identity);
}
async function auditGraph(request: ValidatedLaneRequest, state: RuntimeState, artifact: ArchiveBinding,
  scope: InstallScope | 'library', directory: string, env: NodeJS.ProcessEnv, graphSha256: string, signal: AbortSignal): Promise<boolean> {
  if (state.auditResults.has(graphSha256)) return state.auditResults.get(graphSha256) === true;
  artifact.recheck(); validateCurrent(request, signal.aborted);
  retainInstallationEvidence(state, artifact.identity, scope, directory, readEvidenceLock(state, path.join(directory, 'package-lock.json')), graphSha256);
  const cacheName = 'audit-' + hash(graphSha256) + '.json';
  const previous = path.join(path.dirname(artifact.path), cacheName);
  if (request.artifactPath !== null && fs.existsSync(previous)) {
    const read = regular(previous), cache = exact(parsed(read.bytes.toString('utf8')), ['format', 'artifactSha256', 'packAuthoritySha256', 'inputFreezeSha256', 'graphSha256', 'observedAt', 'nativeExit', 'queryParsed', 'clean', 'outputSha256']);
    if (cache.format !== 1 || cache.artifactSha256 !== artifact.identity.artifact.sha256 || cache.packAuthoritySha256 !== request.packAuthoritySha256
      || cache.inputFreezeSha256 !== request.authority.packAuthority.inputsSha256 || cache.graphSha256 !== graphSha256
      || typeof cache.clean !== 'boolean' || typeof cache.queryParsed !== 'boolean' || typeof cache.observedAt !== 'string'
      || cache.clean !== (cache.nativeExit === 0 && cache.queryParsed) || typeof cache.nativeExit !== 'number') return failure();
    hash(cache.outputSha256);
    const observationName = 'audit-' + graphSha256 + '-observation.json';
    const observationRead = regular(path.join(path.dirname(artifact.path), observationName), 32 * 1024 * 1024);
    const observation = object(parsed(observationRead.bytes.toString('utf8'))), observationDigest = object(observation.sanitizedOutputSha256);
    if (observation.format !== 1 || observation.artifactSha256 !== cache.artifactSha256 || observation.packAuthoritySha256 !== cache.packAuthoritySha256
      || observation.inputFreezeSha256 !== cache.inputFreezeSha256 || observation.graphSha256 !== graphSha256 || observation.nativeExit !== cache.nativeExit
      || observationDigest.kind !== 'observed' || observationDigest.value !== cache.outputSha256) return failure();
    const stdoutPreimage = text(observation.sanitizedStdoutUtf8, 8 * 1024 * 1024), stderrPreimage = text(observation.sanitizedStderrUtf8, 8 * 1024 * 1024);
    safeOutput(stdoutPreimage + '\n' + stderrPreimage, state, '<source-audit>');
    if (sha(stdoutPreimage + '\n' + stderrPreimage) !== cache.outputSha256) return failure();
    if (!artifact.auditSource) return failure();
    const previousReport = object(parsed(artifact.auditSource.bytes.toString('utf8')));
    if (previousReport.schemaVersion !== 1 || previousReport.phase !== 'entry-return' || previousReport.mode !== 'consumer'
      || previousReport.inputFreezeSha256 !== cache.inputFreezeSha256 || previousReport.packAuthoritySha256 !== cache.packAuthoritySha256
      || !Array.isArray(previousReport.commands) || !Array.isArray(previousReport.retainedArtifacts)) return failure();
    const previousIdentity = exact(previousReport.artifactIdentity, ['kind', 'value']);
    if (previousIdentity.kind !== 'observed') return failure(); same(previousIdentity.value, artifact.identity);
    const linkedFile = previousReport.retainedArtifacts.some(raw => {
      const entry = object(raw), digest = object(entry.sha256), bytes = object(entry.bytes);
      return entry.kind === 'lane-result' && entry.pathLabel === 'retained/' + cacheName && digest.kind === 'observed'
        && digest.value === read.identity.sha256 && bytes.kind === 'observed' && bytes.value === read.bytes.length;
    });
    const linkedObservation = previousReport.retainedArtifacts.some(raw => {
      const entry = object(raw), digest = object(entry.sha256), bytes = object(entry.bytes);
      return entry.kind === 'lane-result' && entry.pathLabel === 'retained/' + observationName && digest.kind === 'observed'
        && digest.value === observationRead.identity.sha256 && bytes.kind === 'observed' && bytes.value === observationRead.bytes.length;
    });
    const linkedCommand = previousReport.commands.some(raw => {
      const command = object(raw), process = object(command.process), output = object(command.sanitizedOutputSha256);
      return command.id === 'AUDIT' && command.ordinal === observation.commandOrdinal && process.kind === 'started' && process.closed === true && process.nativeExit === cache.nativeExit
        && process.signal === null && process.spawnFailed === false && process.deadlineHit === false && process.outputLimitHit === false
        && output.kind === 'observed' && output.value === cache.outputSha256;
    });
    if (!linkedFile || !linkedCommand || !linkedObservation) return failure();
    state.auditResults.set(graphSha256, cache.clean);
    state.retainedFiles.push(read.identity, observationRead.identity);
    state.auditArtifacts.push({ kind: 'lane-result', pathLabel: 'source-candidate/' + cacheName, sha256: observed(read.identity.sha256), bytes: observed(read.bytes.length) });
    state.auditArtifacts.push({ kind: 'lane-result', pathLabel: 'source-candidate/' + observationName,
      sha256: observed(observationRead.identity.sha256), bytes: observed(observationRead.bytes.length) });
    return cache.clean;
  }
  const result = await runtimeCommand(state, 'AUDIT', scope, null, PINNED_NPM, ['audit', '--json'], directory, env, signal, 120000);
  const auditCommand = state.commands.at(-1); if (!auditCommand || auditCommand.id !== 'AUDIT') return failure();
  const auditOrdinal = auditCommand.ordinal;
  const sanitizedStdout = safeOutput(result.stdout, state, directory), sanitizedStderr = safeOutput(result.stderr, state, directory);
  let auditJson: Observation<unknown> = absent('PARSE_FAILED');
  try { auditJson = observed(parsed(sanitizedStdout)); } catch { /* Preserve the bounded observed text even for a failed JSON query. */ }
  retainRuntimeEvidence(state, 'audit-' + graphSha256 + '-observation.json', { format: 1, artifactSha256: artifact.identity.artifact.sha256,
    packAuthoritySha256: request.packAuthoritySha256, inputFreezeSha256: artifact.identity.inputsSha256, graphSha256,
    commandOrdinal: auditOrdinal, nativeExit: result.exit, signal: nativeSignal(result.signal), outputLimitHit: result.outputLimitHit,
    sanitizedStdoutUtf8: sanitizedStdout, sanitizedStderrUtf8: sanitizedStderr, jsonParsed: auditJson.kind === 'observed',
    sanitizedOutputSha256: auditCommand.sanitizedOutputSha256 });
  let valid = false;
  try { const value = object(parsed(result.stdout)); valid = !Object.hasOwn(value, 'error') && typeof value.auditReportVersion === 'number'
    && typeof value.metadata === 'object' && value.metadata !== null; } catch { valid = false; }
  // Advisory/query failures both block readiness, but do not gain fabricated
  // clean JSON or automatic risk acceptance. No audit fix/override/downgrade.
  const clean = commandSettled(result, signal) && result.exit === 0 && valid;
  state.auditResults.set(graphSha256, clean);
  if (clean) state.audited.add(graphSha256);
  if (commandSettled(result, signal) && result.exit !== null) {
    const bytes = canonical({ format: 1, artifactSha256: artifact.identity.artifact.sha256, packAuthoritySha256: request.packAuthoritySha256,
      inputFreezeSha256: request.authority.packAuthority.inputsSha256, graphSha256, observedAt: result.endedAt, nativeExit: result.exit,
      queryParsed: valid, clean, outputSha256: sha(safeOutput(result.stdout + '\n' + result.stderr, state, directory)) });
    retainRuntimeEvidence(state, cacheName, parsed(bytes));
  }
  return clean;
}
function finalRows(run: string, written: ReadonlySet<string>): readonly RlsRow[] {
  const rows: RlsRow[] = [...rlsBaseline(run)];
  if (written.has('A')) rows.push(['text', 'parent:101', 'A', run + '_014_A101', '']);
  if (written.has('B')) rows.push(['text', 'parent:102', 'B', run + '_014_B102', '']);
  const profiles = ['text', 'uuid', 'override'];
  return rows.sort((a, b) => profiles.indexOf(a[0]) - profiles.indexOf(b[0]) || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
}
async function oracleCase(fixture: PostgresFixture, stage: OracleFacts['stage'], expected: readonly RlsRow[]): Promise<CaseResult> {
  const caseId = stage === 'baseline' ? 'O-BASELINE18' : stage === 'after-probes' ? 'O-AFTER-PROBES18' : 'O-FINAL20';
  const expectedRowCount = stage === 'final' ? 20 : 18;
  try {
    await fixture.oracleRls(expected);
    return { caseId, outcome: fixture.evidence.oracleRows === expectedRowCount ? 'PASS' : 'FAIL', observations: observed({ stage, expectedRowCount,
      validatedRowCount: observed(fixture.evidence.oracleRows), matched: fixture.evidence.oracleRows === expectedRowCount, order: 'PROFILE_THEN_IDENTITY_LEXICAL' }) };
  } catch {
    return { caseId, outcome: 'FAIL', observations: observed({ stage, expectedRowCount, validatedRowCount: absent('ORACLE_REJECTED'), matched: false, order: 'PROFILE_THEN_IDENTITY_LEXICAL' }) };
  }
}

function passProgram(result: ProgramCaseResult): boolean {
  if (result.outcome !== 'PASS' || result.observations.kind !== 'observed') return false;
  switch (result.caseId) {
    case 'I-CONTEXT': {
      const f = result.observations.value;
      const scenarios = ['subject-only', 'organization-A', 'organization-B', 'organization-text', 'accounts-subject', 'raw', 'prepared', 'crud', 'spoof', 'cross-organization', 'optional-empty', 'optional-omitted', 'residual-all-keys', 'nested-snapshot', 'di-sync', 'di-mixed-denied', 'concurrent', 'resource-sql-equality'];
      const http = ['identity-A', 'identity-B', 'accounts-A', 'accounts-B', 'spoof', 'downgrade', 'empty-dependent', 'empty-independent', 'unauthenticated'];
      return f.scenarios.length === scenarios.length && new Set(f.scenarios.map(s => s.id)).size === scenarios.length
        && f.scenarios.every(s => scenarios.includes(s.id) && s.matched)
        && f.reusePids.length === 6 && f.reusePids.every(p => Number.isSafeInteger(p) && p > 0 && p === f.reusePids[0])
        && f.localRollbackPids.length === 3 && f.localRollbackPids.every(p => Number.isSafeInteger(p) && p > 0 && p === f.localRollbackPids[0])
        && f.discardPids.length === 2 && f.discardPids.every(p => Number.isSafeInteger(p) && p > 0) && f.discardPids[0] !== f.discardPids[1]
        && f.empty.acquireBefore === f.empty.acquireAfter && f.empty.workCalls === 0 && f.empty.code === 'CONTEXT_EMPTY_DENIED'
        && f.resourceSql.resourceAuthorizations === 4 && f.resourceSql.databaseAuthorizations === 4 && f.resourceSql.matchedQueries === 2
        && f.resourceSql.mismatchQueries === 0 && f.resourceSql.revokedQueries === 0 && f.resourceSql.mismatches === 1 && f.resourceSql.revocations === 1
        && f.http.length === http.length && new Set(f.http.map(h => h.id)).size === http.length
        && f.http.every(h => http.includes(h.id) && h.matched && h.status === (h.id === 'spoof' || h.id === 'empty-dependent' ? 403 : h.id === 'downgrade' ? 400 : h.id === 'unauthenticated' ? 401 : 200))
        && f.oracleBefore && f.oracleAfter;
    }
    case 'I-AUTH/CANON': { const f = result.observations.value; return f.missingWorkCalls === 0 && f.deniedWorkCalls === 0 && f.canonicalWorkCalls === 1 && f.canonicalIdentityMatched && f.canonicalSettingMatched && f.canonicalDatasetMatched; }
    case 'I-SQL': { const f = result.observations.value; return f.scenarios.length === 9 && new Set(f.scenarios.map(s => s.id)).size === 9
      && f.scenarios.every(s => s.rowCount === (s.id === 'MISSING_SETTING' ? 0 : 1) && s.datasetMatched && s.childCount === (s.id.startsWith('RELATION_') ? 1 : null)
        && s.settingMatched === (s.id === 'MISSING_SETTING' ? null : true))
      && f.role.sessionEqualsCurrent && f.role.appRoleMatched && !f.role.superuser && !f.role.bypassRls && !f.role.ownsObjects && f.role.memberships === 0; }
    case 'I-TX': { const f = result.observations.value; return f.rootThrowRejected && f.rootRollbackRejected && f.primaryIdentityMatched && f.childRollbackRejected && f.parentContinued && f.parentIdentityMatched && f.sqlFailureRejected && f.sqlState.kind === 'observed' && f.sqlState.value === '22012'; }
    case 'I-REUSE': { const f = result.observations.value; return f.trace.length === 3 && f.outsideTransactionRows === 0
      && f.trace.every((v, i) => v.frameId === ['reuse-1-A', 'reuse-2-B', 'reuse-3-A'][i] && v.pid > 0 && Number.isSafeInteger(v.pid)
          && v.pid === f.trace[0]?.pid && v.ordinal > (f.trace[i - 1]?.ordinal ?? 0) && v.rowCount === 1 && v.settingMatched && v.datasetMatched); }
    case 'I-CONCURRENT': {
      const f = result.observations.value, release = f.events.find(e => e.kind === 'barrier-released');
      if (f.events.length !== 7 || f.results.length !== 2 || !release || new Set(f.results.map(r => r.frameId)).size !== 2
        || new Set(f.results.map(r => r.pid)).size !== 2 || !f.events.every((e, i) => e.ordinal > (f.events[i - 1]?.ordinal ?? 0))) return false;
      return f.results.every(r => {
        const enter = f.events.find(e => e.kind === 'entered' && e.frameId === r.frameId);
        const pid = f.events.find(e => e.kind === 'pid-observed' && e.frameId === r.frameId);
        const end = f.events.find(e => e.kind === 'settled' && e.frameId === r.frameId);
        return enter?.kind === 'entered' && pid?.kind === 'pid-observed' && end?.kind === 'settled' && enter.ordinal < pid.ordinal
          && pid.ordinal < release.ordinal && release.ordinal < end.ordinal && pid.pid === r.pid && end.pid === r.pid
          && r.pid > 0 && Number.isSafeInteger(r.pid) && r.rowCount === 1 && r.settingMatched && r.datasetMatched;
      });
    }
    case 'I-TIMEOUT/LIMIT': { const f = result.observations.value; return f.timeoutRejected && f.timeoutSqlState.kind === 'observed' && f.timeoutSqlState.value === '57014'
      && f.closedGetterRejected && f.suspendedParentRejected && f.nestingSerialMatched && f.sqlCancellationPromised === false; }
  }
}
function fillCases(expected: readonly CaseId[], actual: readonly CaseResult[], reason: NotObservedReason): CaseResult[] {
  if (new Set(actual.map(c => c.caseId)).size !== actual.length || actual.some(c => !expected.includes(c.caseId))) return failure();
  return expected.flatMap(id => actual.find(c => c.caseId === id) ?? pendingCases([id], reason));
}

/** Executes only within the original wrapper's verified test/build lease and
 * bootstrap. No caller-supplied operations, endpoints or cleanup capabilities. */
export async function runInstalledCandidate(input: ValidatedLaneRequest): Promise<RuntimeReport> {
  const scope = signalScope(), abort = new AbortController();
  let request: ValidatedLaneRequest;
  try {
    request = validateLaneRequest({ authorized: true, mode: input.mode, runDir: input.runDir,
      ...(input.artifactPath === null ? {} : { artifactPath: input.artifactPath }) }, input.launchProof, observeLaunch(input.launchProof, scope.signal.aborted));
  } catch { scope.dispose(); throw new Error('INPUT_INVALID'); }
  const control = createExecutionControl({ role: 'parent', runId: request.runId, invocationBindingSha256: request.invocationBindingSha256 });
  control.accept({ kind: 'AUTHORITY', valid: true });
  const state: RuntimeState = { request, commands: [], children: emptyChildren(), secrets: new Set(), budgetEnd: performance.now() + 840000,
    audited: new Set(), unsafeChildren: false, gates: new Map(), auditResults: new Map(), auditArtifacts: [], installations: new Map(),
    retainedFiles: [], graphEvidence: new Set(), artifactFile: undefined, fixtureResources: [] };
  let primaryCode: FailureCode | null = null, operation: FailureCode = 'INPUT_INVALID', deadlineHit = false, failed = false, blocked = false;
  const cleanupCodes: FailureCode[] = [];
  const primary = (reason: unknown, code: FailureCode) => { primaryCode ??= code; failed = true; control.accept({ kind: 'FAILURE', stage: 'primary', reason }); };
  const cancelled = () => { if (!abort.signal.aborted) abort.abort(); if (control.view().phase !== 'TERMINAL') control.accept({ kind: deadlineHit ? 'DEADLINE' : 'CANCEL' }); };
  scope.signal.addEventListener('abort', cancelled, { once: true });
  const timer = setTimeout(() => { deadlineHit = true; cancelled(); }, 840000);
  let artifact: ArchiveBinding | undefined, fixture: PostgresFixture | undefined, contextFixture: PostgresFixture | undefined,
    local: Awaited<ReturnType<typeof localDocker>> | undefined;
  let contextBaselineObserved = false;
  let contextDocker024: PostgresJsAdapterDocker | undefined;
  let worker: WorkerSession | undefined, workerClosed = false, workerCloseAttempted = false,
    scopeReady: PreparedInstallation | undefined, core: PreparedInstallation | undefined, postgresJsReady: PreparedInstallation | undefined;
  let library: Gates['libraryG3'] = { check: absentCheck('NOT_STARTED'), admission: 'NOT_RUN', matchedTupleIds: [] };
  const results: Record<LaneId, CaseResult[]> = { 'core-only': [], 'nest-esm': [], example: [], cli: [], 'postgres-js-esm': [] };
  const written = new Set<string>();
  const installScope: InstallScope = request.mode === 'consumer' ? 'nest-esm' : 'example';
  let probesStarted = false, probesReceived = false;
  try {
    validateCurrent(request, abort.signal.aborted); operation = 'IDENTITY_MISMATCH';
    const commandRoot = ownDirectory(path.join(request.authority.transient.path, 'commands')), env = environmentAt(commandRoot.path);
    library = libraryGate(request);
    artifact = await artifactFor(request, state, abort.signal, env);
    operation = 'WORK_FAILED';
    const workspace = path.resolve(request.authority.packageRoot.path, '../..');
    const rootLock = object(parsed(regular(path.join(workspace, 'package-lock.json')).bytes.toString('utf8')));
    blocked = !await auditGraph(request, state, artifact, 'library', workspace, env, sha(canonical(rootLock.packages)), abort.signal) || blocked;
    if (request.mode === 'consumer') {
      try {
        operation = 'COMPILER_FAILED'; core = await prepareInstalledSandbox(request, 'core-only', artifact.path, artifact.identity, abort.signal, state);
        state.gates.set('core-only', core.gate);
        blocked = !await auditGraph(request, state, artifact, 'core-only', core.directory, core.environment, core.graphSha256, abort.signal) || blocked;
        if (core.emitted) { operation = 'WORK_FAILED'; results['core-only'] = await coreCases(core, artifact, request, state, abort.signal); }
        else blocked = true;
      } catch (reason) {
        primary(reason, operation);
        if (state.commands.some(c => c.id === 'ROOT_SMOKE')) results['core-only'] = [{ caseId: 'C-ROOT-IMPORT', outcome: 'FAIL', observations: absent('PARSE_FAILED') }];
      }
    }
    if (state.unsafeChildren || abort.signal.aborted) throw new Error('INDEPENDENT_SCOPE_UNSAFE');
    operation = 'COMPILER_FAILED';
    scopeReady = await prepareInstalledSandbox(request, installScope, artifact.path, artifact.identity, abort.signal, state);
    state.gates.set(installScope, scopeReady.gate);
    blocked = !await auditGraph(request, state, artifact, installScope, scopeReady.directory, scopeReady.environment, scopeReady.graphSha256, abort.signal) || blocked;
    if (request.mode === 'consumer') {
      postgresJsReady = await prepareInstalledSandbox(request, 'postgres-js-esm', artifact.path, artifact.identity, abort.signal, state);
      state.gates.set('postgres-js-esm', postgresJsReady.gate);
      blocked = !await auditGraph(request, state, artifact, 'postgres-js-esm', postgresJsReady.directory, postgresJsReady.environment, postgresJsReady.graphSha256, abort.signal) || blocked;
      if (!postgresJsReady.emitted) blocked = true;
    }
    if (scopeReady.emitted) {
      operation = 'PROCESS_FAILED'; validateCurrent(request, abort.signal.aborted); local = await localDocker(); fixture = new PostgresFixture(local.docker, abort.signal);
      recordFixtureResource(state, request, 'legacy', fixture);
      await fixture.preflight(); validateCurrent(request, abort.signal.aborted);
      control.accept({ kind: 'FIXTURE_OWNED' });
      await fixture.acquire(); await fixture.ready(); await fixture.setupRls();
      if (postgresJsReady !== undefined) contextDocker024 = new PostgresJsAdapterDocker(local.docker);
      contextFixture = new PostgresFixture(contextDocker024 ?? local.docker, abort.signal, contextDocker024 === undefined ? {} : { environment: 'alpine186' });
      recordFixtureResource(state, request, 'context', contextFixture);
      await contextFixture.preflight(); validateCurrent(request, abort.signal.aborted);
      await contextFixture.acquire(); await contextFixture.ready(); await contextFixture.setupContext();
      await contextFixture.oracleContext('baseline'); contextBaselineObserved = true;
      if (postgresJsReady?.emitted && contextDocker024 !== undefined) {
        results['postgres-js-esm'].push(await postgresJsCases024(postgresJsReady, artifact, contextFixture, contextDocker024, state, abort.signal));
      }
      operation = 'ORACLE_FAILED';
      const baseline = await oracleCase(fixture, 'baseline', rlsBaseline(fixture.evidence.run)); results[installScope].push(baseline);
      if (baseline.outcome !== 'PASS') throw new Error('ORACLE_FAILED');
      const proofs: CounterproofFacts['cases'][number][] = [];
      try {
        for (const kind of ['dataset', 'missing-row', 'policy'] as const) {
          await fixture.counterproofRls(kind); await fixture.oracleRls();
          proofs.push({ kind, detected: true, restored: true, validatedRowCount: observed(fixture.evidence.oracleRows) });
        }
      } catch (reason) { results[installScope].push({ caseId: 'O-COUNTERPROOFS', outcome: 'FAIL', observations: observed({ cases: proofs }) }); throw reason; }
      results[installScope].push({ caseId: 'O-COUNTERPROOFS', outcome: 'PASS', observations: observed({ cases: proofs }) });
      const endpoint = await fixture.endpoint(); state.secrets.add(endpoint.password); validateCurrent(request, abort.signal.aborted);
      const contextEndpoint = await contextFixture.endpoint(); state.secrets.add(contextEndpoint.password);
      operation = 'WORK_FAILED'; worker = startWorker(request, scopeReady, artifact, fixture, endpoint, contextFixture, contextEndpoint, control, state, abort.signal);
      let workFailure: Presence<unknown> = { present: false }, drainFailure: Presence<unknown> = { present: false };
      try {
        const ready = await worker.ready; probesStarted = true;
        const facts = await worker.probes(); probesReceived = true;
        artifact.recheck(); verifyInstalledContent(scopeReady.installedDirectory, artifact.identity);
        await contextFixture.oracleContext('baseline');
        // Only the owned admin helper may attest the before/after catalog oracle.
        const withOracle = facts.map((result): ProgramCaseResult => result.caseId === 'I-CONTEXT' && result.observations.kind === 'observed'
          ? { ...result, observations: observed({ ...result.observations.value, oracleBefore: contextBaselineObserved, oracleAfter: true }) } : result);
        const measured = withOracle.map(result => result.outcome !== 'PASS' || passProgram(result) ? result : { ...result, outcome: 'FAIL' as const });
        results[installScope].push(...measured);
        if (measured.some(c => c.outcome !== 'PASS')) throw new Error('INSTALLED_PROBES_FAILED');
        operation = 'ORACLE_FAILED'; const after = await oracleCase(fixture, 'after-probes', rlsBaseline(fixture.evidence.run)); results[installScope].push(after);
        if (after.outcome !== 'PASS') throw new Error('ORACLE_FAILED');
        operation = 'WORK_FAILED'; await installedHttp(new URL(ready.url), fixture, state, abort.signal, results[installScope], written);
      } catch (reason) {
        workFailure = { present: true, value: reason };
        primary(reason, abort.signal.aborted ? deadlineHit ? 'DEADLINE' : 'CANCELLED' : operation);
      }
      workerCloseAttempted = true;
      try {
        workerClosed = await worker.close();
        if (!workerClosed) drainFailure = { present: true, value: new Error('WORKER_DRAIN_UNCERTAIN') };
      } catch (reason) { drainFailure = { present: true, value: reason }; }
      if (drainFailure.present) {
        control.accept({ kind: 'FAILURE', stage: 'cleanup', reason: drainFailure.value });
        cleanupCodes.push('DRAIN_FAILED'); state.unsafeChildren = true;
      }
      if (!workFailure.present && !drainFailure.present) {
        operation = 'WORK_FAILED';
        try { await installedCli(scopeReady, artifact, fixture, contextFixture, request, state, abort.signal, results.cli); }
        catch (reason) {
          if (!results.cli.length) results.cli.push({ caseId: 'K-BIN', outcome: 'FAIL', observations: absent('PROCESS_FAILED') });
          throw reason;
        }
      }
    } else blocked = true;
  } catch (reason) { primary(reason, abort.signal.aborted ? deadlineHit ? 'DEADLINE' : 'CANCELLED' : operation); }
  finally {
    if (worker && !workerClosed && !workerCloseAttempted) try { workerCloseAttempted = true; workerClosed = await worker.close(); } catch (reason) {
      control.accept({ kind: 'FAILURE', stage: 'cleanup', reason }); cleanupCodes.push('DRAIN_FAILED'); state.unsafeChildren = true;
    }
    if (probesStarted && !probesReceived) {
      results[installScope].push(...pendingCases(programIds, 'PROCESS_FAILED').map(result => ({ ...result, outcome: 'INCONCLUSIVE' as const })));
    }
    if (fixture && control.view().fixtureOwned && !control.view().uncertain && !state.unsafeChildren) {
      try {
        if (probesStarted && !results[installScope].some(result => result.caseId === 'O-AFTER-PROBES18')) {
          const after = await oracleCase(fixture, 'after-probes', rlsBaseline(fixture.evidence.run)); results[installScope].push(after);
          if (after.outcome !== 'PASS') primary(new Error('POST_PROBES_ORACLE_FAILED'), 'ORACLE_FAILED');
        }
        if (written.size === 2) {
          const final = await oracleCase(fixture, 'final', finalRows(fixture.evidence.run, written)); results[installScope].push(final);
          if (final.outcome !== 'PASS') primary(new Error('FINAL_ORACLE_FAILED'), 'ORACLE_FAILED');
        } else await fixture.oracleRls(finalRows(fixture.evidence.run, written));
        if (contextBaselineObserved) await contextFixture?.oracleContext('baseline');
        recordFixtureResource(state, request, 'legacy', fixture, true);
        if (contextFixture) recordFixtureResource(state, request, 'context', contextFixture, contextBaselineObserved);
      } catch (reason) { primary(reason, 'ORACLE_FAILED'); }
      control.accept({ kind: 'ORACLE_SETTLED' });
    }
    if (state.unsafeChildren) control.accept({ kind: 'AUTHORITY', valid: false });
    const ownedFixture = fixture, ownedDocker = local;
    const ports: CleanupPorts = {
      assertCurrentOwnership: async () => {
        validateCurrent(request); artifact?.recheck();
        for (const file of state.retainedFiles) same(regular(file.path, 32 * 1024 * 1024).identity, file);
        for (const installation of state.installations.values()) verifyInstalledContent(installation.installedDirectory, installation.identity);
        return true;
      },
      cleanupFixture: async () => {
        if (!ownedFixture) return failure();
        const failures: unknown[] = [];
        for (const owned of [contextFixture, ownedFixture]) {
          if (!owned) continue;
          try { await owned.cleanup(); if (!owned.evidence.cleanup.containerAbsent || !owned.evidence.cleanup.networkAbsent) failure(); recordFixtureResource(state, request, owned === ownedFixture ? 'legacy' : 'context', owned, false, true); }
          catch (error) { failures.push(error); }
        }
        if (failures.length) throw new AggregateError(failures, 'OWNED_FIXTURE_CLEANUP_FAILED');
      },
      removeTransient: async () => { await ownedDocker?.dispose(); removeDirectory(request.authority.transient); },
    };
    try { await performCleanupStep(control, ports); await performCleanupStep(control, ports); }
    catch (reason) { control.accept({ kind: 'FAILURE', stage: 'cleanup', reason }); cleanupCodes.push('CLEANUP_FAILED'); }
    if (control.view().cleanupFailureCount && !cleanupCodes.length) cleanupCodes.push('CLEANUP_FAILED');
    if (!control.view().transientRemoved || control.view().uncertain) {
      if (!control.view().uncertain) control.accept({ kind: 'AUTHORITY', valid: false });
      if (!cleanupCodes.includes('OWNERSHIP_FAILED')) cleanupCodes.push('OWNERSHIP_FAILED');
    } else try {
      artifact?.recheck(true); validateAfterRemoval(request);
      for (const file of state.retainedFiles) same(regular(file.path, 32 * 1024 * 1024).identity, file);
    } catch (reason) {
      primary(reason, 'IDENTITY_MISMATCH'); cleanupCodes.push('OWNERSHIP_FAILED');
    }
    clearTimeout(timer); scope.signal.removeEventListener('abort', cancelled); scope.dispose();
    if (fixture) recordFixtureResource(state, request, 'legacy', fixture);
    if (contextFixture) recordFixtureResource(state, request, 'context', contextFixture);
  }
  const view = control.view(), uncertain = view.uncertain || !view.transientRemoved || state.unsafeChildren;
  const reason: NotObservedReason = abort.signal.aborted ? deadlineHit ? 'DEADLINE' : 'CANCELLED'
    : state.gates.has(installScope) && !['PASS', 'EXACT_FOUR_WAIVER'].includes(state.gates.get(installScope)?.status ?? '') ? 'G5_BLOCKED' : 'UPSTREAM_BLOCKED';
  const expected: Record<LaneId, readonly CaseId[]> = { 'core-only': ['C-ROOT-IMPORT', 'C-OPTIONAL-CLOSURE', ...contextCoreCaseIds],
    'nest-esm': [...programIds, ...httpIds, ...oracleIds], example: [...programIds, ...httpIds, ...oracleIds], cli: cliIds, 'postgres-js-esm': ['PJ04-INSTALLED'] };
  const scopes: readonly LaneId[] = request.mode === 'consumer' ? ['core-only', 'nest-esm', 'cli', 'postgres-js-esm'] : ['example', 'cli'];
  const lanes = scopes.map(id => {
    const installation = id === 'core-only' ? core : id === 'postgres-js-esm' ? postgresJsReady : scopeReady;
    const cases = fillCases(expected[id], results[id], id === 'core-only' && core?.emitted === false ? 'G5_BLOCKED' : reason);
    const status: CaseOutcome = !installation?.emitted ? 'BLOCKED' : cases.every(c => c.outcome === 'PASS') ? 'PASS'
      : cases.some(c => c.outcome === 'FAIL') ? 'FAIL' : 'INCONCLUSIVE';
    return laneReport(id, id === 'core-only' ? 'core-only' : id === 'postgres-js-esm' ? 'postgres-js-esm' : installScope, artifact?.identity, state, installation, cases, status);
  });
  const g5 = scopes.map((laneId): G5LaneGate => {
    const installationScope = laneId === 'core-only' ? 'core-only' : laneId === 'postgres-js-esm' ? 'postgres-js-esm' : installScope;
    const found = state.gates.get(installationScope);
    return found ? { ...found, laneId, installationScope,
      negatives: laneId === 'cli' && ['PASS', 'EXACT_FOUR_WAIVER'].includes(found.status) ? absentCheck('NOT_APPLICABLE') : found.negatives } : { laneId, installationScope,
      installCommandOrdinals: state.commands.filter(c => c.laneId === installationScope && ['INSTALL', 'CI'].includes(c.id)).map(c => c.ordinal),
      typecheck: absentCheck(reason), build: absentCheck(reason), negatives: absentCheck(reason), status: 'BLOCKED' };
  });
  const retained: RetainedArtifact[] = [...state.auditArtifacts];
  if (artifact) {
    retained.push({ kind: 'tgz', pathLabel: (request.artifactPath === null ? 'retained/' : 'source-candidate/') + artifact.identity.artifact.basename,
      sha256: observed(artifact.identity.artifact.sha256), bytes: observed(artifact.identity.artifact.bytes) });
    for (const [kind, name] of [['candidate-identity', 'candidate-identity.json'], ['candidate-authority', 'candidate-authority.json']] as const) {
      const pathLabel = (request.artifactPath === null ? 'retained/' : 'source-candidate/') + name;
      try {
        const read = regular(path.join(path.dirname(artifact.path), name));
        retained.push({ kind, pathLabel, sha256: observed(read.identity.sha256), bytes: observed(read.bytes.length) });
      } catch (reason) {
        primary(reason, 'IDENTITY_MISMATCH');
        retained.push({ kind, pathLabel, sha256: absent('PARSE_FAILED'), bytes: absent('PARSE_FAILED') });
      }
    }
  }
  if (view.phase === 'TERMINAL' || view.phase === 'UNCERTAIN') { const settled = control.settle(); if (!settled.ok) failed = true; }
  else { failed = true; cleanupCodes.push('DRAIN_FAILED'); }
  if (uncertain) retained.push({ kind: 'uncertain-control', pathLabel: 'wrapper-control', sha256: observed(request.launchProof.authorityFile.sha256), bytes: absent('NOT_APPLICABLE') });
  const signal = scope.received();
  const report: RuntimeReport = { schemaVersion: 1, phase: 'entry-return', runId: request.runId, mode: request.mode,
    artifactIdentity: artifact ? observed(artifact.identity) : absent('NOT_STARTED'), inputFreezeSha256: request.authority.packAuthority.inputsSha256,
    invocationBindingSha256: request.invocationBindingSha256, packAuthoritySha256: request.packAuthoritySha256,
    commands: state.commands, lanes, gates: { libraryG3: library, installedG5: g5 },
    cleanup: { primaryPresent: view.primaryPresent || failed, primaryCode: primaryCode ?? (failed ? 'WORK_FAILED' : null), cleanupCodes,
      cancelledSignal: signal === 'SIGINT' || signal === 'SIGTERM' ? signal : null, deadlineHit, processGroupEmpty: absent('OUTER_RUNTIME_ACTIVE'),
      closeAcknowledged: worker ? observed(view.closeAck) : absent('NOT_APPLICABLE'), fixtureContainerId: fixture?.evidence.container ? observed(fixture.evidence.container) : absent('NOT_STARTED'),
      fixtureNetworkId: fixture?.evidence.network ? observed(fixture.evidence.network) : absent('NOT_STARTED'),
      fixtureRemoved: view.fixtureOwned ? observed(view.fixtureRemoved) : absent('NOT_APPLICABLE'), fixtureResources: state.fixtureResources,
      transientRemoved: observed(view.transientRemoved), uncertain },
    supervisor: absent('OUTER_RUNTIME_ACTIVE'), retainedArtifacts: retained,
    outcome: uncertain ? 'UNCERTAIN' : abort.signal.aborted ? deadlineHit ? 'FAILED' : 'CANCELLED' : failed || cleanupCodes.length || lanes.some(l => l.status === 'FAIL') ? 'FAILED'
      : blocked || !['CLEAN', 'EXACT_FOUR_WAIVER'].includes(library.admission) || g5.some(g => !['PASS', 'EXACT_FOUR_WAIVER'].includes(g.status)) || lanes.some(l => l.status !== 'PASS') ? 'BLOCKED_EXPERIMENTAL'
        : library.admission === 'CLEAN' && g5.every(g => g.status === 'PASS') ? 'LOCAL_CANDIDATE_READY_FOR_QA' : 'EXPERIMENTAL_READY_FOR_QA' };
  writeExclusive(path.join(request.authority.retained.path, request.mode + '-result.json'), canonical(report));
  return report;
}
function workerProbeSource(): string {
  return String.raw`
function rejected(error){control.accept({kind:'FAILURE',stage:'primary',reason:error});primaryPresent=true;}
function nativeState(error){
 for(let i=0;i<5;i++){if(error instanceof DatabaseError)return error.code;if(!(error instanceof DrizzleQueryError))return undefined;error=error.cause;}
}
function expected(t){return [{tenantId:t,id:t==='A'?1:2,value:fixtureRun+'_'+t}];}
function expectedRelated(t){return expected(t).map(p=>({...p,children:[{tenantId:t,id:t==='A'?11:12,parentId:p.id,value:fixtureRun+'_child_'+t}]}));}
function verifyIdentity(){
 const bytes=fs.readFileSync(init.artifactPath);assert.equal(H(bytes),identity.artifact.sha256);
 assert.equal(createHash('sha512').update(bytes).digest('hex'),identity.artifact.sha512);
 assert.equal('sha512-'+createHash('sha512').update(bytes).digest('base64'),identity.artifact.sri);
 const pkg=path.resolve('node_modules',identity.package.name);assert(!fs.lstatSync(pkg).isSymbolicLink());
 for(const f of identity.files){const n=path.join(pkg,f.path.slice(8)),s=fs.lstatSync(n);assert(s.isFile()&&!s.isSymbolicLink());assert.equal(s.size,f.bytes);assert.equal(H(fs.readFileSync(n)),f.sha256);}
 for(const specifier of [identity.package.name,identity.package.name+'/drizzle',identity.package.name+'/nest'])assert(fileURLToPath(import.meta.resolve(specifier)).startsWith(pkg+path.sep));
 assert.equal(init.artifactSha256,identity.artifact.sha256);assert.equal(init.artifactSha512,identity.artifact.sha512);assert.equal(init.sri,identity.artifact.sri);assert.equal(init.contentManifestSha256,identity.contentManifestSha256);
}
function ownPool(max,endpoint=init.fixture){
 const p=new Pool({host:endpoint.host,port:endpoint.port,database:endpoint.database,user:endpoint.user,password:async()=>endpoint.password,ssl:false,max,connectionTimeoutMillis:2000,query_timeout:4000,statement_timeout:3000,lock_timeout:2000,idle_in_transaction_session_timeout:3000,idleTimeoutMillis:0,options:'-c search_path=pg_catalog'});
 const resource={p,close:createWorkerPoolClose(p,assert.equal,()=>pools.delete(resource))};
 pools.add(resource);probePoolsClosed=false;return resource;
}
const fixed=q=>sql.raw(q);
async function settingMatches(tx,t){
 const rows=await tx.db.execute(fixed("select current_setting('app.tenant_id',true) as tenant"),'objects');
 assert.equal(rows.length,1);return rows[0].tenant===t;
}
async function observe(tx,t){
 const identityRows=await tx.db.execute(fixed("select current_setting('app.tenant_id',true) as tenant,pg_backend_pid() as pid"),'objects');
 const row=identityRows[0];assert(row&&Number.isSafeInteger(row.pid)&&row.pid>0);assert.equal(row.tenant,t);
 const rows=await tx.db.select().from(parents).orderBy(parents.id);assert.deepEqual(rows,expected(t));
 return {pid:row.pid,rowCount:rows.length,settingMatched:row.tenant===t,datasetMatched:true};
}
async function probes(){
 const results=[];let failed=false;
 const one=ownPool(1),two=ownPool(2),pa=Object.freeze({subject:'installed-a'}),pb=Object.freeze({subject:'installed-b'});
 const authorizer={async authorize(access){if(access.principal===pa&&['A','alias-A'].includes(access.tenantId))return {tenantId:'A'};if(access.principal===pb&&access.tenantId==='B')return {tenantId:'B'};return null;}};
 const access=t=>({tenantId:t,principal:t==='B'?pb:pa});
 const options=pool=>({pool,relations,authorizer,tenantIdType:'text',settingKey:'app.tenant_id'});
 const db=createTenantDatabase(options(one.p)),parallel=createTenantDatabase(options(two.p));
 async function scenario(caseId,fn){
  if(failed){results.push({caseId,outcome:'NOT_RUN',observations:{kind:'not-observed',reason:'UPSTREAM_BLOCKED'}});return;}
  try{const facts=await fn();results.push({caseId,outcome:'PASS',observations:{kind:'observed',value:facts}});}
  catch(error){rejected(error);failed=true;results.push({caseId,outcome:'FAIL',observations:{kind:'not-observed',reason:'PROCESS_FAILED'}});}
 }
 try{
  await scenario(ids[0],async()=>{
   let missing=0,denied=0,canonical=0;
   await assert.rejects(db.transaction({tenantId:'A',principal:undefined},async()=>{missing++;}));
   await assert.rejects(db.transaction({tenantId:'B',principal:pa},async()=>{denied++;}));
   const found=await db.transaction({tenantId:'alias-A',principal:pa},async(tx,meta)=>{canonical++;assert.equal(meta.tenantId,'A');return observe(tx,'A');});
   const configured=TenancyModule.forRoot(options(one.p));class Root{};Module({imports:[configured]})(Root);
   const a=await NestFactory.createApplicationContext(Root,{logger:false,abortOnError:false});contexts.add(a);
   class OtherRoot{};Module({imports:[TenancyModule.forRoot(options(two.p))]})(OtherRoot);
   const b=await NestFactory.createApplicationContext(OtherRoot,{logger:false,abortOnError:false});contexts.add(b);
   assert.notEqual(a.get(TENANT_DATABASE),b.get(TENANT_DATABASE));
   // Independent executors with separate pools avoid max1 self-deadlock while
   // executing B inside A's trusted callback, exercising installed ALS boundaries.
   const peer=b.get(TENANT_DATABASE);
   await a.get(TENANT_DATABASE).transaction(access('A'),async(tx,meta)=>{assert.equal(meta.tenantId,'A');await observe(tx,'A');await peer.transaction(access('B'),async(inner,other)=>{assert.equal(other.tenantId,'B');await observe(inner,'B');});});
   await a.close();contexts.delete(a);await b.close();contexts.delete(b);
   assert.equal(missing,0);assert.equal(denied,0);assert.equal(canonical,1);
   return {missingWorkCalls:missing,deniedWorkCalls:denied,canonicalWorkCalls:canonical,canonicalIdentityMatched:true,canonicalSettingMatched:found.settingMatched,canonicalDatasetMatched:found.datasetMatched};
  });
  await scenario(ids[1],async()=>{
   const role=(await one.p.query("select session_user=current_user as same,current_user='fixture_app' as app,r.rolsuper as super,r.rolbypassrls as bypass,(select count(*)::int from pg_auth_members where member=r.oid) as memberships,(exists(select from pg_class where relowner=r.oid) or exists(select from pg_namespace where nspowner=r.oid) or exists(select from pg_database where datdba=r.oid)) as owns from pg_roles r where rolname=current_user")).rows[0];
   assert.deepEqual(role,{same:true,app:true,super:false,bypass:false,memberships:0,owns:false});const scenarios=[];
   for(const t of ['A','B'])await db.transaction(access(t),async(tx)=>{
     const selected=await tx.db.select().from(parents).orderBy(parents.id);assert.deepEqual(selected,expected(t));const selectedSetting=await settingMatches(tx,t);assert(selectedSetting);scenarios.push({id:'SELECT_'+t,rowCount:selected.length,childCount:null,datasetMatched:true,settingMatched:selectedSetting});
     const beforePrepared=await tx.db.execute(sql.raw('SELECT pg_backend_pid() AS pid'),'objects');
     const prepared=await tx.db.select().from(parents).where(eq(parents.id,sql.placeholder('id'))).prepare('installed_pg024').execute({id:t==='A'?1:2});assert.deepEqual(prepared,expected(t));
     const afterPrepared=await tx.db.execute(sql.raw('SELECT pg_backend_pid() AS pid'),'objects');assert.equal(afterPrepared[0].pid,beforePrepared[0].pid);
     assert.deepEqual(await tx.db.execute(sql.raw("SELECT name FROM pg_prepared_statements WHERE name='installed_pg024'"),'objects'),[{name:'installed_pg024'}]);
     const preparedSetting=await settingMatches(tx,t);assert(preparedSetting);scenarios.push({id:'PREPARED_'+t,rowCount:prepared.length,childCount:null,datasetMatched:true,settingMatched:preparedSetting});
    const related=await tx.db.query.parents.findMany({with:{children:true}});assert.deepEqual(related,expectedRelated(t));const relatedSetting=await settingMatches(tx,t);assert(relatedSetting);scenarios.push({id:'RELATION_'+t,rowCount:related.length,childCount:related.reduce((n,p)=>n+p.children.length,0),datasetMatched:true,settingMatched:relatedSetting});
    const pieces=['select tenant_id as "tenantId",id,value from "Fixture Text".parents where tenant_id = ',' order by id'];
    const raw=await tx.db.execute(sql(Object.assign([...pieces],{raw:pieces}),t),'objects');assert.deepEqual(raw,expected(t));const rawSetting=await settingMatches(tx,t);assert(rawSetting);scenarios.push({id:'RAW_'+t,rowCount:raw.length,childCount:null,datasetMatched:true,settingMatched:rawSetting});
   });
   const missing=await one.p.query('select id from "Fixture Text".parents');assert.deepEqual(missing.rows,[]);scenarios.push({id:'MISSING_SETTING',rowCount:missing.rowCount,childCount:null,datasetMatched:true,settingMatched:null});
   return {scenarios,role:{sessionEqualsCurrent:role.same,appRoleMatched:role.app,superuser:role.super,bypassRls:role.bypass,memberships:role.memberships,ownsObjects:role.owns}};
  });
  await scenario(ids[2],async()=>{
   const sentinel=new Error('PRIVATE_INSTALLED_PRIMARY');let rootThrow=false,primary=false,rootRollback=false,child=false,continued=false,parentIdentity=false,sqlFailure=false,state;
   try{await db.transaction(access('A'),async(tx,meta)=>{await tx.db.insert(parents).values({tenantId:meta.tenantId,id:710,value:fixtureRun+'_probe_throw'});throw sentinel;});}catch(error){rootThrow=true;primary=Object.is(error,sentinel);}assert(rootThrow&&primary);
   for(const reason of [undefined,null,false,0,'']){let rejected=false;try{await db.transaction(access('A'),async()=>{throw reason;});}catch(error){rejected=true;assert(Object.is(error,reason));}assert(rejected);}
   try{await db.transaction(access('A'),async tx=>tx.rollback());}catch(error){rootRollback=error instanceof TenancyError&&error.code==='TENANT_TRANSACTION_ROLLBACK';}assert(rootRollback);
   await db.transaction(access('A'),async(tx,meta)=>{
    try{await tx.transaction(async(inner,m)=>{await inner.db.insert(parents).values({tenantId:m.tenantId,id:720,value:fixtureRun+'_child_probe'});inner.rollback();});}catch(error){child=error instanceof TenancyError&&error.code==='TENANT_TRANSACTION_ROLLBACK';}
    assert(child);await observe(tx,'A');continued=true;parentIdentity=meta.tenantId==='A';
   });
   try{await db.transaction(access('A'),async tx=>tx.db.execute(fixed('select 1 / 0'),'objects'));}catch(error){state=nativeState(error);sqlFailure=state==='22012';}assert(sqlFailure);
   return {rootThrowRejected:rootThrow,rootRollbackRejected:rootRollback,primaryIdentityMatched:primary,childRollbackRejected:child,parentContinued:continued,parentIdentityMatched:parentIdentity,sqlFailureRejected:sqlFailure,sqlState:{kind:'observed',value:state}};
  });
  await scenario(ids[3],async()=>{
   const trace=[];let ordinal=0;for(const [frameId,t] of [['reuse-1-A','A'],['reuse-2-B','B'],['reuse-3-A','A']])await db.transaction(access(t),async tx=>{const facts=await observe(tx,t);trace.push({frameId,ordinal:++ordinal,...facts});});
   assert.equal(new Set(trace.map(f=>f.pid)).size,1);const outside=await one.p.query('select id from "Fixture Text".parents');assert.equal(outside.rows.length,0);return {trace,outsideTransactionRows:outside.rows.length};
  });
  await scenario(ids[4],async()=>{
   const events=[],results=[];let ordinal=0,arrived=0,release;const barrier=new Promise(resolve=>{release=resolve;});
   const run=(frameId,t)=>parallel.transaction(access(t),async tx=>{
    events.push({kind:'entered',frameId,ordinal:++ordinal});const facts=await observe(tx,t);events.push({kind:'pid-observed',frameId,ordinal:++ordinal,pid:facts.pid});
    if(++arrived===2){events.push({kind:'barrier-released',ordinal:++ordinal});release();}
    await barrier;return {frameId,...facts};
   }).then(facts=>{events.push({kind:'settled',frameId,ordinal:++ordinal,pid:facts.pid});results.push(facts);});
   const a=run('concurrent-A','A'),b=run('concurrent-B','B');void a.catch(()=>{});void b.catch(()=>{});
   try{await Promise.all([a,b]);}finally{release();await Promise.allSettled([a,b]);}
   assert.equal(events.length,7);assert.equal(results.length,2);assert.notEqual(results[0].pid,results[1].pid);return {events,results};
  });
  await scenario(ids[5],async()=>{
   let timeout=false,state,retained,closed=false,suspended=false,serial=false;
   try{await db.transaction(access('A'),async tx=>tx.db.execute(fixed('select pg_sleep(30)'),'objects'));}catch(error){state=nativeState(error);timeout=state==='57014';}assert(timeout);
   await db.transaction(access('A'),async tx=>{retained=tx;await observe(tx,'A');});try{void retained.db;}catch(error){closed=error instanceof TenancyError&&error.code==='TENANT_SCOPE_CLOSED';}assert(closed);
   try{await db.transaction(access('A'),async tx=>{await tx.transaction(async inner=>{try{void tx.db;}catch(error){suspended=error instanceof TenancyError&&error.code==='TENANT_TRANSACTION_BUSY';throw error;}await observe(inner,'A');});});}catch(error){assert(error instanceof TenancyError&&error.code==='TENANT_TRANSACTION_BUSY');}assert(suspended);
   const order=[];await db.transaction(access('A'),async tx=>{await tx.transaction(async inner=>{order.push(1);await observe(inner,'A');order.push(2);});await tx.transaction(async inner=>{order.push(3);await observe(inner,'A');order.push(4);});});assert.deepEqual(order,[1,2,3,4]);serial=true;
    return {timeoutRejected:timeout,timeoutSqlState:{kind:'observed',value:state},closedGetterRejected:closed,suspendedParentRejected:suspended,nestingSerialMatched:serial,sqlCancellationPromised:false};
  });
  await scenario('I-CONTEXT',contextProbes);
 }finally{
  const errors=[];for(const context of [...contexts])try{await context.close();contexts.delete(context);}catch(error){errors.push(error);}
  for(const pool of [...pools])try{await pool.close();}catch(error){errors.push(error);}
  probePoolsClosed=pools.size===0&&contexts.size===0;if(errors.length)throw new AggregateError(errors,'PROBE_DRAIN_FAILED');
 }
 return results;
}
async function closeAll(){
 if(draining)return draining;
 draining=(async()=>{
  if(startup)await startup.catch(()=>{});if(work)await work.catch(()=>{});
  if(startInvoked&&startRejected&&!app)throw new Error('STARTUP_DRAIN_UNPROVEN');
  if(app){await app.close();app=undefined;}
  if(contextApp){await contextApp.close();contextApp=undefined;}
  for(const context of [...contexts]){await context.close();contexts.delete(context);}
  for(const pool of [...pools])await pool.close();probePoolsClosed=pools.size===0&&contexts.size===0;
  assert(probePoolsClosed);control.accept({kind:'WORK_SETTLED'});control.accept({kind:'APP_CLOSED'});
  await send({kind:'CLOSED',closeAcknowledged:true,pendingWork:0,probePoolsClosed:true});closed=true;
  control.settle();process.disconnect();
 })();return draining;
}
function stop(){
 if(closed)return;const step=control.accept({kind:'CANCEL'});
 if(step.actions.includes('REJECT'))return;
 void closeAll().catch(error=>{rejected(error);void send({kind:'FAILED',code:'DRAIN_FAILED',primaryPresent:true,cleanupFailed:true}).catch(()=>{});process.exitCode=1;});
}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
process.on('message',raw=>{
 let step;try{step=control.accept({kind:'MESSAGE',direction:'received',value:raw});}catch(error){rejected(error);stop();return;}
 if(!step.message.present||step.actions.includes('REJECT')){rejected(new Error('INPUT_INVALID'));stop();return;}
 const message=step.message.value;
 if(message.kind==='INIT'){
  init=message;startup=(async()=>{
   verifyIdentity();startInvoked=true;app=await startFixtureConsumer(init.fixture);assert.equal(app.expectedTarballSha256,identity.artifact.sha256);
   assert(init.contextFixture);contextApp=await startContextFixtureConsumer(init.contextFixture);assert.equal(contextApp.expectedTarballSha256,identity.artifact.sha256);verifyIdentity();
   const next=control.accept({kind:'START_SUCCEEDED'});
   if(next.actions.includes('SEND_READY'))await send({kind:'READY',observedArtifactSha256:identity.artifact.sha256,observedArtifactSha512:identity.artifact.sha512,sri:identity.artifact.sri,installedContentManifestSha256:identity.contentManifestSha256,packageName:identity.package.name,packageVersion:identity.package.version,url:canonicalWorkerReadyUrl(app.url)});
  })();void startup.catch(error=>{startRejected=true;rejected(error);control.accept({kind:'START_FAILED'});void send({kind:'FAILED',code:'START_FAILED',primaryPresent:true,cleanupFailed:startInvoked}).catch(()=>{});stop();});
 }else if(message.kind==='RUN_PROBES'){
  work=(async()=>{const cases=await probes();control.accept({kind:'WORK_SETTLED'});await send({kind:'PROBES_DONE',cases});})();
  void work.catch(error=>{rejected(error);void send({kind:'FAILED',code:'PROBE_FAILED',primaryPresent:true,cleanupFailed:!probePoolsClosed}).catch(()=>{});stop();});
 }else if(message.kind==='STOP'){void closeAll().catch(error=>{rejected(error);void send({kind:'FAILED',code:'DRAIN_FAILED',primaryPresent:true,cleanupFailed:true}).catch(()=>{});process.exitCode=1;});}
});
process.on('disconnect',()=>{if(!closed){rejected(new Error('IPC_LOST'));stop();}});
void guardSha256;void primaryPresent;
`;
}

function contextWorkerProbeSource(): string {
  return String.raw`
async function contextProbes(){
 assert(init.contextFixture&&contextApp);
 assertContextInventoryCoherence(contextDefinition,contextInventory,{
  '["context_fixture","organization_text"]':'organization_text','["context_fixture","organizations"]':'organization',
  '["context_fixture","identities"]':'identity','["context_fixture","accounts"]':'accounts_subject','["context_fixture","children"]':'accounts_subject',
 });
 const resource=ownPool(1,init.contextFixture),concurrent=ownPool(3,init.contextFixture),pool=resource.p,i=demoContextIds;
 const role=(await pool.query("select session_user=current_user as same,current_user='fixture_app' as app,r.rolsuper as super,r.rolbypassrls as bypass,(select count(*)::int from pg_auth_members where member=r.oid) as memberships,(exists(select from pg_class where relowner=r.oid) or exists(select from pg_namespace where nspowner=r.oid) or exists(select from pg_database where datdba=r.oid)) as owns from pg_roles r where rolname=current_user")).rows[0];
 assert.deepEqual(role,{same:true,app:true,super:false,bypass:false,memberships:0,owns:false});
 const authority=createDemoContextAuthority(),a=authority.authenticate('demo-token-a'),b=authority.authenticate('demo-token-b'),emptyPrincipal=authority.authenticate('demo-token-empty');
 assert(a&&b&&emptyPrincipal);const scenarios=[];const mark=id=>scenarios.push({id,matched:true});
 const options=p=>({pool:p,relations:contextRelations,context:contextDefinition,authorizer:authority.authorizer});
 const db=createContextDatabase(options(pool));const access=(profile,principal=a,candidates)=>({profile,principal,...(candidates===undefined?{}:{candidates})});
 const keys=['app.account_scope','app.organization_text','app.tenant_id','app.user_id'];
 const settingsSql="select pg_backend_pid() as pid,"+keys.map((key,n)=>"NULLIF(current_setting('"+key+"',true),'') as k"+n).join(',');
 const outside=async()=>{const row=(await pool.query(settingsSql)).rows[0];assert(row);for(let n=0;n<keys.length;n++)assert.equal(row['k'+n],null);return row.pid;};
 const pid=async tx=>(await tx.db.execute(sql.raw('select pg_backend_pid() as pid'),'objects'))[0].pid;
 const expectedIdentity=(who)=>[{userId:who==='A'?i.subjectA:i.subjectB,id:who==='A'?1:2,value:contextRun+'_identity_'+who}];
 const expectedOrganization=who=>[{organizationId:who==='A'?i.organizationA:i.organizationB,id:who==='A'?1:2,value:contextRun+'_organization_'+who}];
 const expectedAccounts=who=>[{organizationId:who==='A'?i.organizationA:i.organizationB,subjectId:who==='A'?i.subjectA:i.subjectB,accountId:who==='A'?i.accountA:i.accountB,id:who==='A'?1:2,value:contextRun+'_account_'+who,
  children:[{organizationId:who==='A'?i.organizationA:i.organizationB,subjectId:who==='A'?i.subjectA:i.subjectB,accountId:who==='A'?i.accountA:i.accountB,id:who==='A'?11:12,parentId:who==='A'?1:2,value:contextRun+'_child_'+who}]}];
 const reusePids=[await outside()];
 for(const [who,principal] of [['A',a],['B',b]])await db.transaction(access('organization',principal,{organization:'alias-'+who}),async(tx,metadata)=>{
  assert.equal(metadata.values.organization,who==='A'?i.organizationA:i.organizationB);assert.deepEqual(await tx.db.select().from(organizations),expectedOrganization(who));reusePids.push(await pid(tx));mark('organization-'+who);
 });
 await db.transaction(access('identity'),async(tx,metadata)=>{assert.deepEqual(Object.keys(metadata.values),['subject']);assert.deepEqual(await tx.db.select().from(identities),expectedIdentity('A'));assert.deepEqual(await tx.db.select().from(organizations),[]);reusePids.push(await pid(tx));mark('subject-only');});
 const omitted=createContextDatabase({...options(pool),authorizer:{async authorize(request){const result=await authority.authorizer.authorize(request);return result?.profile==='identity_optional_accounts'?{profile:result.profile,values:{subject:result.values.subject}}:result;}}});
 await omitted.transaction(access('identity_optional_accounts'),async(tx,metadata)=>{assert(!Object.hasOwn(metadata.values,'accounts'));assert.deepEqual(await tx.db.select().from(identities),expectedIdentity('A'));assert.deepEqual(await tx.db.select().from(accountRecords),[]);reusePids.push(await pid(tx));mark('optional-omitted');});
 reusePids.push(await outside());assert.equal(new Set(reusePids).size,1);
 await db.transaction(access('organization_text'),async tx=>{assert.deepEqual(await tx.db.execute(sql.raw('select organization_id,id,value from context_fixture.organization_text'),'objects'),[{organization_id:'org_A',id:1,value:contextRun+'_text_A'}]);mark('organization-text');});
 await db.transaction(access('accounts_subject'),async(tx,metadata)=>{
  assert.deepEqual(await tx.db.query.accountRecords.findMany({with:{children:true}}),expectedAccounts('A'));mark('accounts-subject');
  assert.deepEqual(await tx.db.execute(sql.raw('select id from context_fixture.accounts'),'objects'),[{id:1}]);mark('raw');
  assert.deepEqual(await tx.db.select({id:accountRecords.id}).from(accountRecords).prepare('installed_context').execute(),[{id:1}]);mark('prepared');
  assert(Object.isFrozen(metadata)&&Object.isFrozen(metadata.values)&&Object.isFrozen(metadata.values.accounts));assert.throws(()=>{metadata.values.accounts.push(i.accountB);},TypeError);
  await tx.transaction(async(inner,snapshot)=>{assert.equal(snapshot,metadata);assert.deepEqual(await inner.db.select({id:accountRecords.id}).from(accountRecords),[{id:1}]);});mark('nested-snapshot');
 });
 let callback=0;await assert.rejects(db.transaction(access('organization',a,{organization:i.organizationB}),async()=>{callback++;}),e=>e instanceof TenancyError&&e.code==='CONTEXT_ACCESS_DENIED');assert.equal(callback,0);mark('spoof');
 await assert.rejects(db.transaction(access('accounts_subject',a,{organization:i.organizationA,accounts:[i.accountB]}),async()=>{callback++;}),e=>e instanceof TenancyError&&e.code==='CONTEXT_ACCESS_DENIED');assert.equal(callback,0);mark('cross-organization');
 let acquired=0;const onAcquire=()=>acquired++;pool.on('acquire',onAcquire);const acquireBefore=acquired;let emptyCode;
 await assert.rejects(db.transaction(access('accounts_subject',emptyPrincipal),async()=>{callback++;}),e=>{emptyCode=e.code;return e instanceof TenancyError&&e.code==='CONTEXT_EMPTY_DENIED';});
 const acquireAfter=acquired;pool.removeListener('acquire',onAcquire);assert.equal(acquireAfter,acquireBefore);assert.equal(callback,0);
 await db.transaction(access('identity_optional_accounts',emptyPrincipal),async(tx,metadata)=>{assert.deepEqual(metadata.values.accounts,[]);assert.deepEqual(await tx.db.select().from(identities),expectedIdentity('A'));assert.deepEqual(await tx.db.select().from(accountRecords),[]);mark('optional-empty');});
 const sentinel=new Error('PRIVATE_CONTEXT_ROLLBACK');
 await assert.rejects(db.transaction(access('organization'),async(tx,metadata)=>{
  const base={organizationId:metadata.values.organization,id:900,value:contextRun+'_temporary'};
  assert.deepEqual(await tx.db.insert(organizations).values(base).returning({id:organizations.id}),[{id:900}]);
  await tx.db.insert(organizations).values(base).onConflictDoUpdate({target:[organizations.organizationId,organizations.id],set:{value:contextRun+'_upsert'}});
  await tx.db.execute(sql.raw("update context_fixture.organizations set value='temporary_updated' where id=900"),'objects');
  assert.deepEqual(await tx.db.execute(sql.raw("delete from context_fixture.organizations where id=900 returning id"),'objects'),[{id:900}]);throw sentinel;
 }),e=>e===sentinel);await db.transaction(access('organization'),async tx=>assert.deepEqual(await tx.db.select().from(organizations),expectedOrganization('A')));mark('crud');
 const client=await pool.connect();let localRollbackPids;
 try{const before=(await client.query(settingsSql)).rows[0];for(let n=0;n<keys.length;n++)assert.equal(before['k'+n],null);
  await client.query('BEGIN');for(const [key,value] of [['app.tenant_id',i.organizationA],['app.user_id',i.subjectA],['app.account_scope','{'+i.accountA+'}'],['app.organization_text','org_A']])await client.query('select set_config($1,$2,true)',[key,value]);
  const inside=(await client.query(settingsSql)).rows[0];assert.equal(inside.k0,'{'+i.accountA+'}');assert.equal(inside.k1,'org_A');assert.equal(inside.k2,i.organizationA);assert.equal(inside.k3,i.subjectA);
  await client.query('ROLLBACK');const after=(await client.query(settingsSql)).rows[0];for(let n=0;n<keys.length;n++)assert.equal(after['k'+n],null);localRollbackPids=[before.pid,inside.pid,after.pid];assert.equal(new Set(localRollbackPids).size,1);
 }finally{client.release();}
 let failedPid;await assert.rejects(db.transaction(access('organization'),async tx=>{failedPid=await pid(tx);await tx.db.insert(organizations).values({organizationId:i.organizationB,id:901,value:'cross'});}),e=>nativeState(e)==='42501');
 const replacementPid=await db.transaction(access('identity'),pid);assert.notEqual(failedPid,replacementPid);const discardPids=[failedPid,replacementPid];
 for(const key of keys){await pool.query('select set_config($1,$2,false)',[key,key==='app.account_scope'?'{}':'residual']);let calls=0;await assert.rejects(db.transaction(access('identity'),async()=>{calls++;}),e=>e instanceof TenancyError&&e.code==='TENANT_SESSION_CONTEXT_PRESENT');assert.equal(calls,0);await outside();}mark('residual-all-keys');
 class SyncRoot{};Module({imports:[TenancyModule.forContext(options(pool))]})(SyncRoot);const sync=await NestFactory.createApplicationContext(SyncRoot,{logger:false,abortOnError:false});contexts.add(sync);
 await sync.get(CONTEXT_DATABASE).transaction(access('identity'),async tx=>assert.deepEqual(await tx.db.select().from(identities),expectedIdentity('A')));await sync.close();contexts.delete(sync);await outside();mark('di-sync');
 class MixedRoot{};Module({imports:[TenancyModule.forContext(options(pool)),TenancyModule.forRoot({pool,relations,authorizer:{async authorize(){return null;}},settingKey:'app.tenant_id',tenantIdType:'text'})]})(MixedRoot);
 let mixed;try{mixed=await NestFactory.createApplicationContext(MixedRoot,{logger:false,abortOnError:false});contexts.add(mixed);assert.fail('MIXED_REGISTRATION_ACCEPTED');}catch(error){assert(error instanceof Error&&error.name==='NestTenancyError'&&error.code==='TENANT_NEST_DUPLICATE_REGISTRATION');}finally{if(mixed){await mixed.close();contexts.delete(mixed);}}mark('di-mixed-denied');
 const parallel=createContextDatabase(options(concurrent.p));let arrived=0,release;const barrier=new Promise(resolve=>{release=resolve;}),pids=[];
 const jobs=[['identity',a,'A'],['identity',b,'B'],['accounts_subject',a,'A']].map(([profile,principal,who])=>parallel.transaction(access(profile,principal),async tx=>{
  pids.push(await pid(tx));if(profile==='identity')assert.deepEqual(await tx.db.select().from(identities),expectedIdentity(who));else assert.deepEqual(await tx.db.query.accountRecords.findMany({with:{children:true}}),expectedAccounts(who));if(++arrived===3)release();await barrier;
  }));for(const job of jobs)void job.catch(()=>{});try{await Promise.all(jobs);}finally{release();await Promise.allSettled(jobs);}assert.equal(new Set(pids).size,3);mark('concurrent');
  //022 resource and installed Nest database reauthorize independently. Equality
  // gates tx.db, not BEGIN/preflight/LOCAL, under the same trusted definition.
  const resourceSql={resourceAuthorizations:0,databaseAuthorizations:0,matchedQueries:0,mismatchQueries:0,revokedQueries:0,mismatches:0,revocations:0};
  const resourceRuntime=createContextRuntime({context:contextDefinition,authorizer:{async authorize(request){resourceSql.resourceAuthorizations++;return authority.authorizer.authorize(request);}}});
  let suspended=false,permitted=true,override,authEntered,authRelease;
  const sqlAuthorizer={async authorize(request){resourceSql.databaseAuthorizations++;if(suspended){authEntered.resolve();await authRelease.promise;}
   if(!permitted)return null;return authority.authorizer.authorize(override===undefined?request:{profile:request.profile,principal:override});}};
  class ResourceSqlRoot{};Module({imports:[TenancyModule.forContext({...options(pool),authorizer:sqlAuthorizer})]})(ResourceSqlRoot);
  const resourceSqlApp=await NestFactory.createApplicationContext(ResourceSqlRoot,{logger:false,abortOnError:false});contexts.add(resourceSqlApp);
  try{
   const resourceDatabase=resourceSqlApp.get(CONTEXT_DATABASE);
   for(const [who,principal] of [['A',a],['B',b]]){
    const request=access('organization',principal);
    const rows=await resourceRuntime.run(request,async resourceScope=>resourceDatabase.transaction(request,async(tx,databaseScope)=>{
     assertContextScopeEqual(contextDefinition,resourceScope,databaseScope);resourceSql.matchedQueries++;
     return tx.db.select().from(organizations);
    }));assert.deepEqual(rows,expectedOrganization(who));
   }
   for(const mode of ['changed','revoked']){
    authEntered=Promise.withResolvers();authRelease=Promise.withResolvers();suspended=true;permitted=true;override=undefined;
    let dbCallbacks=0;const request=access('organization');
    const operation=resourceRuntime.run(request,async resourceScope=>resourceDatabase.transaction(request,async(tx,databaseScope)=>{
     dbCallbacks++;assertContextScopeEqual(contextDefinition,resourceScope,databaseScope);
     if(mode==='changed')resourceSql.mismatchQueries++;else resourceSql.revokedQueries++;
     await tx.db.update(organizations).set({value:'must-not-write-stale-scope'});
    }));
    const rejected=assert.rejects(operation,e=>e instanceof TenancyError&&e.code===(mode==='changed'?'CONTEXT_SCOPE_MISMATCH':'CONTEXT_ACCESS_DENIED'));
    void rejected.catch(()=>authEntered.resolve());
    try{await authEntered.promise;assert.equal(dbCallbacks,0);if(mode==='changed')override=b;else permitted=false;}
    finally{authRelease.resolve();await rejected;}
    assert.equal(dbCallbacks,mode==='changed'?1:0);assert.equal(resourceSql.mismatchQueries,0);assert.equal(resourceSql.revokedQueries,0);
    if(mode==='changed')resourceSql.mismatches++;else resourceSql.revocations++;await outside();
   }
   assert.deepEqual(resourceSql,{resourceAuthorizations:4,databaseAuthorizations:4,matchedQueries:2,mismatchQueries:0,revokedQueries:0,mismatches:1,revocations:1});mark('resource-sql-equality');
  }finally{await resourceSqlApp.close();contexts.delete(resourceSqlApp);}
  const http=[];
 for(const [id,route,token,extra,status,expected] of [
  ['identity-A','identity','a',{},200,expectedIdentity('A')],['identity-B','identity','b',{},200,expectedIdentity('B')],
  ['accounts-A','accounts','a',{},200,expectedAccounts('A')],['accounts-B','accounts','b',{},200,expectedAccounts('B')],
  ['spoof','organizations','a',{'x-organization':i.organizationB},403,null],['downgrade','accounts','a',{'x-profile':'identity'},400,null],
  ['empty-dependent','accounts','empty',{},403,null],['empty-independent','identity-optional-accounts','empty',{},200,expectedIdentity('A')],['unauthenticated','identity',null,{},401,null],
 ]){const response=await fetch(new URL('/'+route,contextApp.url),{headers:{...(token?{authorization:'Bearer demo-token-'+token}:{}),...extra},signal:AbortSignal.timeout(5000)});assert.equal(response.status,status);const body=await response.json();assert.deepEqual(body,expected===null?{error:'REQUEST_REJECTED'}:expected);http.push({id,status:response.status,matched:true});}
  return {scenarios,reusePids,localRollbackPids,discardPids,empty:{acquireBefore,acquireAfter,workCalls:callback,code:emptyCode},resourceSql,http,oracleBefore:false,oracleAfter:false};
}
`;
}

// Concrete private test boundary; no endpoint, callback registry or package export.
const privateTypeContracts: Readonly<{
  decodePackAuthority: (value: unknown) => PackAuthority;
  decodeLaunchProof: (value: unknown) => LaunchProof;
  inspectCandidateArchive: (bytes: Uint8Array, context: InspectContext) => CandidateIdentity;
  validateLaneRequest: (value: unknown, expected: LaunchProof, observed: LaunchObservation) => ValidatedLaneRequest;
  runInstalledCandidate: (request: ValidatedLaneRequest) => Promise<RuntimeReport>;
  createExecutionControl: (identity: GuardIdentity) => ExecutionControl;
  performCleanupStep: (control: ExecutionControl, ports: CleanupPorts) => Promise<void>;
}> = Object.freeze({ decodePackAuthority, decodeLaunchProof, inspectCandidateArchive, validateLaneRequest,
  runInstalledCandidate, createExecutionControl, performCleanupStep });
void privateTypeContracts;
