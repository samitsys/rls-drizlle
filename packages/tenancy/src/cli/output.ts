import type { CliCommand } from './argv.js';

export type CliStatus = 'conformant' | 'findings' | 'usage-error' | 'execution-error'
  | 'inconclusive' | 'unsupported' | 'cancelled';
export type CliExitCode = 0 | 1 | 2 | 3 | 4 | 5;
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
  if (command !== undefined && command !== 'inventory' && command !== 'doctor') invalid();
  const lines = ['Usage:'];
  if (command !== 'doctor') lines.push('  inventory --inventory PATH [--json]');
  if (command !== 'inventory') lines.push('  doctor --inventory PATH --connection-env NAME [--json]');
  lines.push('  help [inventory|doctor]', '  --help', '',
    'Flags are strict and may appear before or after the command. No DSN in argv.',
    'NAME selects an environment variable explicitly; no DATABASE_URL fallback or .env loading.',
    'Inventory validation recognizes no catalog policy. Doctor is read-only catalog inspection.',
    'Conformance is limited to declared checks, not proof of tenant isolation.');
  return { exitCode: 0, stdout: `${lines.join('\n')}\n`, stderr: '' };
}
