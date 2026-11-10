import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildPoolerReport, REPORT_FORMAT, ReportError, validatePoolerReport } from './support/pgbouncer-report.js';
import type { PoolerCaseEvidence, PoolerReportIdentity } from './support/pgbouncer-report.js';

const CATALOG = Object.freeze(['PB-S-PREFLIGHT', 'PB-S-AUTH', 'PB-S-CLEANUP'] as const);
const IDENTITY: PoolerReportIdentity = Object.freeze({
  run: 'a'.repeat(32), poolMode: 'session', variant: 'S-BASE', configHash: 'b'.repeat(64),
  pgImage: { tag: 'postgres:18.6-alpine', id: `sha256:${'c'.repeat(64)}` },
  poolerImage: { tag: 'edoburu/pgbouncer:v1.26.1-p0', id: `sha256:${'d'.repeat(64)}`,
    indexDigest: `sha256:${'e'.repeat(64)}`, platformManifestDigest: `sha256:${'f'.repeat(64)}` },
});
const caseEntry = (caseId: string, over: Partial<PoolerCaseEvidence> = {}): PoolerCaseEvidence =>
  ({ caseId, profile: 'text', ok: true, pids: [900], sqlStates: [], counters: {}, phases: ['ok'], frontendIds: [], ...over });

test('buildPoolerReport is incomplete until every catalog case is present and ok, and cleanup is proved', () => {
  const partial = buildPoolerReport(IDENTITY, [caseEntry('PB-S-PREFLIGHT')], { companionAbsent: true, pgAbsent: true }, CATALOG);
  assert.equal(partial.complete, false);
  const full = buildPoolerReport(IDENTITY, CATALOG.map(caseId => caseEntry(caseId)),
    { companionAbsent: true, pgAbsent: true }, CATALOG);
  assert.equal(full.complete, true);
  assert.equal(full.format, REPORT_FORMAT);
});

test('buildPoolerReport rejects an unknown case id and a duplicate (caseId, profile) pair', () => {
  assert.throws(() => buildPoolerReport(IDENTITY, [caseEntry('PB-S-UNKNOWN')], { companionAbsent: true, pgAbsent: true }, CATALOG),
    (error: unknown) => error instanceof ReportError && error.code === 'UNKNOWN_CASE_ID');
  assert.throws(() => buildPoolerReport(IDENTITY, [caseEntry('PB-S-AUTH'), caseEntry('PB-S-AUTH')], { companionAbsent: true, pgAbsent: true }, CATALOG),
    (error: unknown) => error instanceof ReportError && error.code === 'DUPLICATE_CASE_ID');
});

test('buildPoolerReport accepts the same caseId recurring once per distinct profile variant', () => {
  const report = buildPoolerReport(IDENTITY,
    [caseEntry('PB-S-AUTH', { profile: 'text' }), caseEntry('PB-S-AUTH', { profile: 'uuid' }), caseEntry('PB-S-AUTH', { profile: 'override' })],
    { companionAbsent: true, pgAbsent: true }, CATALOG);
  assert.equal(report.cases.length, 3);
});

test('buildPoolerReport rejects a missing/malformed PID and a malformed SQLSTATE', () => {
  assert.throws(() => buildPoolerReport(IDENTITY, [caseEntry('PB-S-PREFLIGHT', { pids: [0] })], { companionAbsent: true, pgAbsent: true }, CATALOG),
    (error: unknown) => error instanceof ReportError && error.code === 'INVALID_PID');
  assert.throws(() => buildPoolerReport(IDENTITY, [caseEntry('PB-S-PREFLIGHT', { sqlStates: ['bad'] })], { companionAbsent: true, pgAbsent: true }, CATALOG),
    (error: unknown) => error instanceof ReportError && error.code === 'INVALID_SQLSTATE');
});

test('buildPoolerReport never persists a connection string, PGPASSWORD, or scram secret even nested in counters', () => {
  assert.throws(() => buildPoolerReport(IDENTITY,
    [caseEntry('PB-S-PREFLIGHT', { phases: ['postgres://fixture_app:leaked@127.0.0.1/fixture'] })],
    { companionAbsent: true, pgAbsent: true }, CATALOG),
    (error: unknown) => error instanceof ReportError && error.code === 'FORBIDDEN_CONTENT');
});

test('buildPoolerReport rejects a forbidden key name regardless of nesting', () => {
  const tainted = { caseId: 'PB-S-AUTH', profile: 'text', ok: true, pids: [900], sqlStates: [], counters: {},
    phases: [], frontendIds: [], extra: { dsn: 'irrelevant' } } as unknown as PoolerCaseEvidence;
  assert.throws(() => buildPoolerReport(IDENTITY, [tainted], { companionAbsent: true, pgAbsent: true }, CATALOG),
    (error: unknown) => error instanceof ReportError && error.code === 'FORBIDDEN_KEY');
});

test('validatePoolerReport accepts a well-formed report and rejects an unsupported format', () => {
  const report = buildPoolerReport(IDENTITY, [caseEntry('PB-S-AUTH')], { companionAbsent: true, pgAbsent: true }, CATALOG);
  assert.deepEqual(validatePoolerReport(report, CATALOG), report);
  assert.throws(() => validatePoolerReport({ ...report, format: 2 }, CATALOG),
    (error: unknown) => error instanceof ReportError && error.code === 'UNSUPPORTED_FORMAT');
});
