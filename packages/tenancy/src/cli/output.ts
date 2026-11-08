import { isX01Command } from './argv.js';
import type { CliCommand, X01Command } from './argv.js';

export type CliStatus = 'conformant' | 'findings' | 'usage-error' | 'execution-error'
  | 'inconclusive' | 'unsupported' | 'cancelled';
export type CliExitCode = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type CliFindingCode = 'ARGV_INVALID' | 'INVENTORY_INVALID' | 'CATALOG_DRIFT'
  | 'EXECUTION_FAILED' | 'EVIDENCE_INSUFFICIENT' | 'SURFACE_UNSUPPORTED' | 'CANCELLED';
export type CliCheck = 'inventory-v1' | 'inventory-v2' | 'catalog-roles' | 'catalog-tables'
  | 'catalog-policies' | 'catalog-grants';
export type CliLimitation = 'INVENTORY_ONLY' | 'DECLARED_SCHEMAS_ONLY' | 'CATALOG_ONLY'
  | 'NO_ISOLATION_PROOF' | 'POLICY_RECOGNITION_PENDING' | 'INCOMPLETE_EXECUTION';

export interface CliFinding {
  readonly code: CliFindingCode;
  /** Zero-based inventory entry; no raw schema/name/role is serialized. */
  readonly tableIndex?: number;
}

export interface CliReportInput {
  /** Internal projection discriminant, not an argv option. Defaults to V1. */
  readonly reportVersion?: 1 | 2;
  /** null only for usage-error before a valid command has been selected. */
  readonly command: CliCommand | null;
  readonly status: CliStatus;
  readonly json: boolean;
  readonly scope: { readonly schemas: number; readonly tables: number };
  readonly checksExecuted: readonly CliCheck[];
  readonly findings: readonly CliFinding[];
  readonly limitations: readonly CliLimitation[];
}

export interface CliOutput {
  readonly exitCode: CliExitCode;
  readonly stdout: string;
  readonly stderr: string;
}

const statuses: Readonly<Record<CliStatus, CliExitCode>> = {
  conformant: 0, findings: 1, 'usage-error': 2, 'execution-error': 3,
  inconclusive: 4, unsupported: 4, cancelled: 5,
};
const summaries: Readonly<Record<CliStatus, string>> = {
  conformant: 'Declared checks conform; this is not proof of tenant isolation.',
  findings: 'Declared checks found drift or unsafe configuration.',
  'usage-error': 'Invalid command or inventory; no execution was authorized.',
  'execution-error': 'Execution failed; no conformance result is available.',
  inconclusive: 'Insufficient evidence; no conformance result is available.',
  unsupported: 'Surface outside the supported contract; no conformance result is available.',
  cancelled: 'Execution cancelled; no conformance result is available.',
};
const findingCodes: readonly CliFindingCode[] = ['ARGV_INVALID', 'INVENTORY_INVALID', 'CATALOG_DRIFT',
  'EXECUTION_FAILED', 'EVIDENCE_INSUFFICIENT', 'SURFACE_UNSUPPORTED', 'CANCELLED'];
const checkCodes: readonly CliCheck[] = ['inventory-v1', 'catalog-roles', 'catalog-tables',
  'catalog-policies', 'catalog-grants'];
const limitationCodes: readonly CliLimitation[] = ['INVENTORY_ONLY', 'DECLARED_SCHEMAS_ONLY',
  'CATALOG_ONLY', 'NO_ISOLATION_PROOF', 'POLICY_RECOGNITION_PENDING', 'INCOMPLETE_EXECUTION'];

function invalid(): never {
  throw new TypeError('CLI_OUTPUT_INVALID');
}

function count(value: number): number {
  return Number.isSafeInteger(value) && value >= 0 ? value : invalid();
}

/** Pure projection, not a generic error serializer. Never accept/inspect errors. */
export function formatCliOutput(input: CliReportInput): CliOutput {
  const reportVersion = input.reportVersion === undefined ? 1 : input.reportVersion;
  if (reportVersion !== 1 && reportVersion !== 2) invalid();
  if (!Object.hasOwn(statuses, input.status)
    || (input.command !== 'inventory' && input.command !== 'doctor'
      && !(input.command === null && input.status === 'usage-error'))) invalid();
  const exitCode = statuses[input.status];
  const scope = { schemas: count(input.scope.schemas), tables: count(input.scope.tables) };
  const checksExecuted = input.checksExecuted.map(code => code === 'inventory-v2'
    ? reportVersion === 2 ? code : invalid() : checkCodes.includes(code) ? code : invalid());
  if (reportVersion === 2 && (!checksExecuted.includes('inventory-v2') || checksExecuted.includes('inventory-v1'))) invalid();
  const findings = input.findings.map(finding => {
    if (!findingCodes.includes(finding.code)) invalid();
    if (finding.tableIndex === undefined) return { code: finding.code };
    const tableIndex = count(finding.tableIndex);
    if (tableIndex >= scope.tables) invalid();
    return { code: finding.code, tableIndex };
  });
  if (input.status === 'conformant' && (checksExecuted.length === 0 || findings.length > 0)) invalid();
  if (input.status === 'findings' && findings.length === 0) invalid();
  const limitations = new Set(input.limitations.map(code => limitationCodes.includes(code) ? code : invalid()));
  limitations.add('DECLARED_SCHEMAS_ONLY');
  limitations.add('NO_ISOLATION_PROOF');
  if (input.command === 'inventory') {
    limitations.add('INVENTORY_ONLY');
    limitations.add('POLICY_RECOGNITION_PENDING');
  } else if (input.command === 'doctor') limitations.add('CATALOG_ONLY');
  if (input.status !== 'conformant' && input.status !== 'findings') limitations.add('INCOMPLETE_EXECUTION');
  const report = { schemaVersion: reportVersion, command: input.command, status: input.status, scope,
    checksExecuted, findings, limitations: [...limitations], summary: summaries[input.status] };
  const diagnostic = exitCode === 0 ? '' : `${input.status}: ${findings.map(finding => finding.code).join(', ') || 'NO_RESULT'}\n`;
  return { exitCode, stdout: input.json ? `${JSON.stringify(report)}\n`
    : `${input.command ?? 'cli'}: ${input.status}\n${summaries[input.status]}\n`, stderr: diagnostic };
}

/** --json --help is deliberately text, with no process/stream access here. */
export function formatCliHelp(command?: CliCommand): CliOutput {
  if (isX01Command(command)) return { exitCode: 0, stdout: `Usage:\n  ${x01Usage[command]}\n  --help\n\n${x01Help}\n`, stderr: '' };
  if (command !== undefined && command !== 'inventory' && command !== 'doctor') invalid();
  const lines = ['Usage:'];
  if (command !== 'doctor') lines.push('  inventory --inventory PATH [--json]');
  if (command !== 'inventory') lines.push('  doctor --inventory PATH --connection-env NAME [--json]');
  lines.push('  help [inventory|doctor]', '  --help', '',
    'Flags are strict and may appear before or after the command. No DSN in argv.',
    'NAME selects an environment variable explicitly; no DATABASE_URL fallback or .env loading.',
    'Inventory validation recognizes no catalog policy. Doctor is read-only catalog inspection.',
    'Conformance is limited to declared checks, not proof of tenant isolation.');
  if (command === undefined) lines.push('', ...Object.values(x01Usage).map(line => `  ${line}`),
    '  help [init|check|probe|indexes|batch]', x01Help);
  return { exitCode: 0, stdout: `${lines.join('\n')}\n`, stderr: '' };
}

const x01Usage: Readonly<Record<X01Command, string>> = {
  init: 'init --inventory PATH --out-dir DIR [--dry-run] [--overwrite] [--json]',
  check: 'check --inventory PATH --artifacts-dir DIR [--json]',
  probe: 'probe --inventory PATH --probe-plan PATH --connection-env NAME [--json]',
  indexes: 'indexes --inventory PATH --connection-env NAME [--json]', batch: 'batch --batch PATH [--json]',
};
const x01Help = 'Offline artifacts are not applied. Probes require a private operator plan; indexes are advisory. No authentication or universal isolation proof.';

export type X01Status = CliStatus | 'partial';
export type X01FindingCode = CliFindingCode | 'ARTIFACT_MISMATCH' | 'DESTINATION_CONFLICT'
  | 'PROBE_LEAK' | 'PROBE_ORACLE_MISMATCH' | 'CONTEXT_PREEXISTING' | 'ACK_INVALID'
  | 'DEADLINE_EXCEEDED' | 'CLEANUP_FAILED' | 'PARTIAL_WRITE';
export type X01Check = CliCheck | 'artifact-plan' | 'artifact-write' | 'artifact-check'
  | 'probe-preflight' | 'probe-missing' | 'probe-a' | 'probe-b' | 'probe-missing-after' | 'catalog-indexes' | 'batch-dispatch';
export type X01Limitation = CliLimitation | 'OFFLINE_ARTIFACTS_ONLY' | 'KNOWN_ROWS_READ_ONLY'
  | 'OPERATOR_AUTH_NOT_VERIFIED' | 'INDEX_ADVISORY_ONLY' | 'NO_CONCURRENT_ADMIN_CHANGES' | 'NON_ATOMIC_FILE_PAIR';
export interface X01Finding { readonly code: X01FindingCode; readonly tableIndex?: number; readonly caseIndex?: number; readonly targetIndex?: number; }
export type ArtifactState = 'planned' | 'unchanged' | 'written' | 'failed' | 'not-attempted';
export interface ArtifactFileState { readonly artifact: 'sql' | 'manifest'; state: ArtifactState; }
export interface ProbeCaseReport { readonly caseIndex: number; readonly tableIndex: number; status: CliStatus;
  readonly checksExecuted: X01Check[]; readonly findings: X01Finding[]; }
export interface IndexObservation { readonly tableIndex: number; readonly bindingIndex: number; readonly indexOrdinal: number;
  readonly valid: boolean; readonly ready: boolean; readonly live: boolean; readonly method: 'btree' | 'other';
  readonly leading: boolean; readonly partial: boolean; readonly expression: boolean; }
export interface IndexRecommendation { readonly tableIndex: number; readonly bindingIndex: number; readonly code: 'REVIEW_LEADING_INDEX'; }
export interface BatchTargetReport { readonly targetIndex: number; readonly command: 'doctor' | 'probe' | 'indexes';
  state: 'completed' | 'interrupted' | 'not-started'; exitCode: CliExitCode | null; report: unknown; }
export type X01Details = { readonly mode: 'dry-run' | 'write'; readonly files: readonly ArtifactFileState[]; readonly cleanup: 'complete' | 'failed' }
  | { readonly artifacts: readonly { readonly artifact: 'sql' | 'manifest'; readonly state: 'match' | 'missing' | 'mismatch' }[] }
  | { readonly cases: readonly ProbeCaseReport[] }
  | { readonly observations: readonly IndexObservation[]; readonly recommendations: readonly IndexRecommendation[] }
  | { readonly targets: readonly BatchTargetReport[]; readonly stopReason: 'none' | 'deadline' | 'cancelled'; readonly cleanup: 'complete' | 'failed' };
export interface X01ReportInput {
  readonly command: X01Command; readonly status: X01Status; readonly json: boolean;
  readonly scope: { readonly schemas: number; readonly tables: number };
  readonly checksExecuted: readonly X01Check[]; readonly findings: readonly X01Finding[];
  readonly limitations: readonly X01Limitation[]; readonly details: X01Details;
}
const newFindings: readonly X01FindingCode[] = [...findingCodes, 'ARTIFACT_MISMATCH', 'DESTINATION_CONFLICT',
  'PROBE_LEAK', 'PROBE_ORACLE_MISMATCH', 'CONTEXT_PREEXISTING', 'ACK_INVALID', 'DEADLINE_EXCEEDED', 'CLEANUP_FAILED', 'PARTIAL_WRITE'];
const newChecks: readonly X01Check[] = [...checkCodes, 'inventory-v2', 'artifact-plan', 'artifact-write', 'artifact-check',
  'probe-preflight', 'probe-missing', 'probe-a', 'probe-b', 'probe-missing-after', 'catalog-indexes', 'batch-dispatch'];
const newLimitations: readonly X01Limitation[] = [...limitationCodes, 'OFFLINE_ARTIFACTS_ONLY', 'KNOWN_ROWS_READ_ONLY',
  'OPERATOR_AUTH_NOT_VERIFIED', 'INDEX_ADVISORY_ONLY', 'NO_CONCURRENT_ADMIN_CHANGES', 'NON_ATOMIC_FILE_PAIR'];
function enumeration<T extends string>(value: T, allowed: readonly T[]): T { return allowed.includes(value) ? value : invalid(); }
function boundedIndex(value: number, bound: number): number { return count(value) < bound ? value : invalid(); }
function projectFinding(finding: X01Finding, tables: number, batch = false, indexBound = 16): X01Finding {
  const code = enumeration(finding.code, newFindings);
  if (batch) return finding.targetIndex === undefined ? { code } : { code, targetIndex: boundedIndex(finding.targetIndex, indexBound) };
  return { code, ...(finding.tableIndex === undefined ? {} : { tableIndex: boundedIndex(finding.tableIndex, tables) }),
    ...(finding.caseIndex === undefined ? {} : { caseIndex: boundedIndex(finding.caseIndex, indexBound) }) };
}
function projectDetails(command: X01Command, details: X01Details, tables: number): unknown {
  if (command === 'init' && 'files' in details && details.files.length === 2) return {
    mode: enumeration(details.mode, ['dry-run', 'write']), files: details.files.map((file, index) => ({
      artifact: file.artifact === (index === 0 ? 'sql' : index === 1 ? 'manifest' : invalid()) ? file.artifact : invalid(),
      state: enumeration(file.state, ['planned', 'unchanged', 'written', 'failed', 'not-attempted']),
    })), cleanup: enumeration(details.cleanup, ['complete', 'failed']),
  };
  if (command === 'check' && 'artifacts' in details && (details.artifacts.length === 0 || details.artifacts.length === 2)) return { artifacts: details.artifacts.map((file, index) => ({
    artifact: file.artifact === (index === 0 ? 'sql' : 'manifest') ? file.artifact : invalid(), state: enumeration(file.state, ['match', 'missing', 'mismatch']),
  })) };
  if (command === 'probe' && 'cases' in details && details.cases.length <= 16) return { cases: details.cases.map((item, index) => ({
    caseIndex: item.caseIndex === index ? boundedIndex(item.caseIndex, 16) : invalid(), tableIndex: boundedIndex(item.tableIndex, tables),
    status: enumeration(item.status, Object.keys(statuses) as CliStatus[]),
    checksExecuted: item.checksExecuted.map(code => enumeration(code, newChecks)),
    findings: item.findings.map(finding => projectFinding(finding, tables, false, details.cases.length)),
  })) };
  if (command === 'indexes' && 'observations' in details) return {
    observations: details.observations.map(item => ({ tableIndex: boundedIndex(item.tableIndex, tables),
      bindingIndex: boundedIndex(item.bindingIndex, 16), indexOrdinal: boundedIndex(item.indexOrdinal, 4096),
      valid: typeof item.valid === 'boolean' ? item.valid : invalid(), ready: typeof item.ready === 'boolean' ? item.ready : invalid(),
      live: typeof item.live === 'boolean' ? item.live : invalid(), method: enumeration(item.method, ['btree', 'other']),
      leading: typeof item.leading === 'boolean' ? item.leading : invalid(), partial: typeof item.partial === 'boolean' ? item.partial : invalid(),
      expression: typeof item.expression === 'boolean' ? item.expression : invalid(),
    })), recommendations: details.recommendations.map(item => ({ tableIndex: boundedIndex(item.tableIndex, tables),
      bindingIndex: boundedIndex(item.bindingIndex, 16), code: enumeration(item.code, ['REVIEW_LEADING_INDEX']),
    })),
  };
  if (command === 'batch' && 'targets' in details && details.targets.length <= 16) return {
    targets: details.targets.map((item, index) => ({ targetIndex: item.targetIndex === index ? boundedIndex(index, 16) : invalid(),
      command: enumeration(item.command, ['doctor', 'probe', 'indexes']), state: enumeration(item.state, ['completed', 'interrupted', 'not-started']),
      exitCode: item.state === 'not-started' ? item.exitCode === null ? null : invalid()
        : item.exitCode !== null && [0, 1, 2, 3, 4, 5].includes(item.exitCode) ? item.exitCode : invalid(),
      report: item.state === 'not-started' ? item.report === null ? null : invalid()
        : item.report === null ? invalid() : projectNestedReport(item.report),
    })), stopReason: enumeration(details.stopReason, ['none', 'deadline', 'cancelled']), cleanup: enumeration(details.cleanup, ['complete', 'failed']),
  };
  return invalid();
}
function projectNestedReport(value: unknown): unknown {
  if (typeof value !== 'object' || value === null || !('schemaVersion' in value)) return invalid();
  // The only source of these objects is a completed, sanitizing target formatter.
  // Re-project rather than serialize arbitrary nested error/toJSON properties.
  const report = value as CliReportInput & { schemaVersion: number; details?: X01Details };
  if (report.schemaVersion === 1 || report.schemaVersion === 2) {
    if (report.command !== 'doctor') return invalid();
    return JSON.parse(formatCliOutput({ command: 'doctor', status: report.status, json: true, scope: report.scope,
      checksExecuted: report.checksExecuted, findings: report.findings, limitations: report.limitations,
      reportVersion: report.schemaVersion }).stdout) as unknown;
  }
  if (report.schemaVersion !== 3 || (report.command !== 'probe' && report.command !== 'indexes') || report.details === undefined) return invalid();
  return JSON.parse(formatX01Output({ ...report, command: report.command, details: report.details, json: true }).stdout) as unknown;
}
export function emptyX01Details(command: X01Command, dryRun = false): X01Details {
  if (command === 'init') return { mode: dryRun ? 'dry-run' : 'write', files: [
    { artifact: 'sql', state: 'not-attempted' }, { artifact: 'manifest', state: 'not-attempted' },
  ], cleanup: 'complete' };
  if (command === 'check') return { artifacts: [] };
  if (command === 'probe') return { cases: [] };
  if (command === 'indexes') return { observations: [], recommendations: [] };
  return { targets: [], stopReason: 'none', cleanup: 'complete' };
}
/** Schema3 is separate: legacy single read-only can never acquire exit6. */
export function formatX01Output(input: X01ReportInput): CliOutput {
  if (!isX01Command(input.command) || (input.status !== 'partial' && !Object.hasOwn(statuses, input.status))
    || (input.status === 'partial' && input.command !== 'init' && input.command !== 'batch')) invalid();
  const exitCode = input.status === 'partial' ? 6 : statuses[input.status];
  const scope = { schemas: count(input.scope.schemas), tables: count(input.scope.tables) };
  const checksExecuted = [...new Set(input.checksExecuted.map(code => enumeration(code, newChecks)))];
  const indexBound = input.command === 'batch' && 'targets' in input.details ? input.details.targets.length
    : input.command === 'probe' && 'cases' in input.details ? input.details.cases.length : 16;
  const findings = input.findings.map(finding => projectFinding(finding, scope.tables, input.command === 'batch', indexBound));
  if (input.status === 'conformant' && (checksExecuted.length === 0 || findings.length !== 0)) invalid();
  if (input.status === 'findings' && findings.length === 0) invalid();
  if (input.status === 'partial') {
    if (input.command === 'init' && (!('files' in input.details) || !input.details.files.some(file => file.state === 'written')
      || (input.details.cleanup === 'complete' && input.details.files.every(file => file.state === 'written' || file.state === 'unchanged')))) invalid();
    if (input.command === 'batch' && (!('targets' in input.details) || input.details.stopReason !== 'deadline'
      || input.details.cleanup !== 'complete' || !input.details.targets.some(target => target.state === 'completed')
      || input.details.targets.every(target => target.state === 'completed'))) invalid();
  }
  const limitations = new Set(input.limitations.map(code => enumeration(code, newLimitations)));
  limitations.add('DECLARED_SCHEMAS_ONLY'); limitations.add('NO_ISOLATION_PROOF');
  if (input.command === 'init' || input.command === 'check') limitations.add('OFFLINE_ARTIFACTS_ONLY');
  if (input.command === 'init') limitations.add('NON_ATOMIC_FILE_PAIR');
  if (input.command === 'probe') { limitations.add('KNOWN_ROWS_READ_ONLY'); limitations.add('OPERATOR_AUTH_NOT_VERIFIED'); }
  if (input.command === 'indexes') { limitations.add('CATALOG_ONLY'); limitations.add('INDEX_ADVISORY_ONLY'); }
  if (input.command === 'probe' || input.command === 'indexes' || input.command === 'batch') limitations.add('NO_CONCURRENT_ADMIN_CHANGES');
  if (input.status !== 'conformant' && input.status !== 'findings') limitations.add('INCOMPLETE_EXECUTION');
  const summary = input.status === 'partial' ? 'Execution partially published or completed; inspect individual states.' : summaries[input.status];
  const report = { schemaVersion: 3, command: input.command, status: input.status, scope, checksExecuted, findings,
    limitations: [...limitations], summary, details: projectDetails(input.command, input.details, scope.tables) };
  return { exitCode, stdout: input.json ? `${JSON.stringify(report)}\n` : `${input.command}: ${input.status}\n${summary}\n${JSON.stringify(report.details)}\n`,
    stderr: exitCode === 0 ? '' : `${input.status}: ${findings.map(finding => finding.code).join(', ') || 'NO_RESULT'}\n` };
}
