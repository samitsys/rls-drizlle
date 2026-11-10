// Private test infrastructure. Never imported by src or exported from the package.
// Versioned, sanitized report for PgBouncer session/transaction evidence
// (Story025 §Ownership físico e oracle obrigatório / Story026 §Oracle).
export class ReportError extends Error {
  constructor(readonly code: string) { super(code); this.name = 'ReportError'; }
}
function check(value: unknown, code: string): asserts value { if (!value) throw new ReportError(code); }

export const REPORT_FORMAT = 1;
export type PoolMode = 'session' | 'transaction';

export interface PoolerReportIdentity {
  readonly run: string;
  readonly poolMode: PoolMode;
  readonly variant: string;
  readonly configHash: string;
  readonly pgImage: { readonly tag: string; readonly id: string };
  readonly poolerImage: { readonly tag: string; readonly id: string; readonly indexDigest: string; readonly platformManifestDigest: string };
}
export interface PoolerCaseEvidence {
  readonly caseId: string;
  readonly profile: 'text' | 'uuid' | 'override' | undefined;
  readonly ok: boolean;
  /** Backend PIDs observed during the case, never a connection string. */
  readonly pids: readonly number[];
  readonly sqlStates: readonly string[];
  readonly counters: Readonly<Record<string, number>>;
  readonly phases: readonly string[];
  /** Opaque per-frontend labels assigned by the catalog, never a real identifier. */
  readonly frontendIds: readonly string[];
}
export interface PoolerReport {
  readonly format: 1;
  readonly identity: PoolerReportIdentity;
  readonly cases: readonly PoolerCaseEvidence[];
  readonly cleanup: { readonly companionAbsent: boolean; readonly pgAbsent: boolean };
  readonly complete: boolean;
}

// Fields that must never reach a persisted report, regardless of nesting depth.
const FORBIDDEN_KEYS = Object.freeze(['dsn', 'password', 'authFile', 'auth_file', 'conninfo', 'env', 'rawDockerConfig', 'error', 'params']);
const FORBIDDEN_PATTERNS = Object.freeze([/postgres(?:ql)?:\/\//i, /PGPASSWORD/, /scram-sha-256:[^\s]+/i]);

function assertNoForbiddenContent(value: unknown, path = ''): void {
  if (typeof value === 'string') {
    check(!FORBIDDEN_PATTERNS.some(pattern => pattern.test(value)), 'FORBIDDEN_CONTENT');
    return;
  }
  if (Array.isArray(value)) { for (const [index, item] of value.entries()) assertNoForbiddenContent(item, `${path}[${index}]`); return; }
  if (typeof value === 'object' && value !== null) {
    for (const [key, item] of Object.entries(value)) {
      check(!FORBIDDEN_KEYS.some(forbidden => key.toLowerCase().includes(forbidden.toLowerCase())), 'FORBIDDEN_KEY');
      assertNoForbiddenContent(item, `${path}.${key}`);
    }
  }
}

/** Sanitiza e valida closed-catalog antes de persistir. `complete` é somente
 * `true` quando toda a allowlist aplicável tem um caso presente e `ok`. */
export function buildPoolerReport(identity: PoolerReportIdentity, cases: readonly PoolerCaseEvidence[],
  cleanup: PoolerReport['cleanup'], catalog: readonly string[]): PoolerReport {
  assertNoForbiddenContent(identity); assertNoForbiddenContent(cases);
  check(/^[a-f0-9]{32,64}$/.test(identity.run), 'INVALID_RUN');
  check(/^[a-f0-9]{64}$/.test(identity.configHash), 'INVALID_CONFIG_HASH');
  // A caseId may legitimately recur once per profile variant (text/uuid/override,
  // story025 §ACs); only a repeat of the same (caseId, profile) pair is a duplicate.
  const keys = cases.map(entry => `${entry.caseId}\u0000${entry.profile ?? ''}`);
  check(new Set(keys).size === keys.length, 'DUPLICATE_CASE_ID');
  check(cases.every(entry => catalog.includes(entry.caseId)), 'UNKNOWN_CASE_ID');
  for (const entry of cases) {
    check(entry.pids.every(pid => Number.isSafeInteger(pid) && pid > 0), 'INVALID_PID');
    check(entry.sqlStates.every(state => /^[0-9A-Z]{5}$/.test(state)), 'INVALID_SQLSTATE');
  }
  const presentIds = cases.map(entry => entry.caseId);
  const complete = catalog.every(caseId => presentIds.includes(caseId)) && cases.every(entry => entry.ok)
    && cleanup.companionAbsent && cleanup.pgAbsent;
  return Object.freeze({ format: REPORT_FORMAT, identity, cases: Object.freeze([...cases]), cleanup, complete });
}

export function validatePoolerReport(report: unknown, catalog: readonly string[]): PoolerReport {
  check(typeof report === 'object' && report !== null, 'INVALID_RESPONSE');
  const value = report as PoolerReport;
  check(value.format === REPORT_FORMAT, 'UNSUPPORTED_FORMAT');
  check(Array.isArray(value.cases), 'INVALID_RESPONSE');
  const keys = value.cases.map(entry => `${entry.caseId}\u0000${entry.profile ?? ''}`);
  check(new Set(keys).size === keys.length, 'DUPLICATE_CASE_ID');
  check(value.cases.every(entry => catalog.includes(entry.caseId)), 'UNKNOWN_CASE_ID');
  assertNoForbiddenContent(value);
  return value;
}
