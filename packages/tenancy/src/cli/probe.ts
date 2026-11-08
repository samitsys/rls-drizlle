import { exact, InputDocumentError, object, quoteIdentifier, strictJson, tableBindings } from './artifacts.js';
import type { ProbeBinding } from './artifacts.js';
import { CatalogMetadataError } from './catalog.js';
import type { CatalogRow } from './catalog.js';
import type { InventoryDocument } from './inventory-v2.js';
import { activeReadEligible, readIndexCatalog } from './indexes.js';
import { readOnlySession, SessionAckError } from './session.js';
import type { ReadOnlySession } from './session.js';
import { formatX01Output } from './output.js';
import type { CliOutput, CliStatus, ProbeCaseReport, X01Check, X01Finding } from './output.js';

type Context = Readonly<Record<string, string | readonly string[]>>;
export interface ProbeCase { readonly tableIndex: number; readonly contextA: Context; readonly contextB: Context;
  readonly expectedA: readonly (readonly string[])[]; readonly expectedB: readonly (readonly string[])[]; }
export interface ProbePlan { readonly version: 1; readonly cases: readonly ProbeCase[]; readonly sufficient: boolean; }
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function scalar(value: unknown, type: 'text' | 'uuid'): string {
  if (typeof value !== 'string' || value.length === 0 || !value.isWellFormed() || value.includes('\0') || Buffer.byteLength(value) > 256
    || (type === 'uuid' && !uuid.test(value))) throw new InputDocumentError();
  return type === 'uuid' ? value.toLowerCase() : value;
}
function context(value: unknown, bindings: readonly ProbeBinding[]): Context {
  if (!object(value) || !exact(value, bindings.map(binding => binding.dimension))) throw new InputDocumentError();
  const result: Record<string, string | readonly string[]> = {};
  for (const binding of bindings) {
    const item = value[binding.dimension];
    if (binding.type !== 'uuid[]') result[binding.dimension] = scalar(item, binding.type);
    else {
      if (!Array.isArray(item) || item.length < 1 || item.length > 100) throw new InputDocumentError();
      const values = item.map((entry: unknown) => scalar(entry, 'uuid')).sort();
      if (new Set(values).size !== values.length) throw new InputDocumentError();
      result[binding.dimension] = Object.freeze(values);
    }
  }
  return Object.freeze(result);
}
function tuples(value: unknown, bindings: readonly ProbeBinding[]): readonly (readonly string[])[] {
  if (!Array.isArray(value) || value.length > 100) throw new InputDocumentError();
  return Object.freeze(value.map((tuple: unknown) => {
    if (!Array.isArray(tuple) || tuple.length !== bindings.length) throw new InputDocumentError();
    return Object.freeze(tuple.map((entry: unknown, index: number) => {
      const binding = bindings[index];
      if (binding === undefined) throw new InputDocumentError();
      return scalar(entry, binding.columnType);
    }));
  }));
}
const tupleKey = (tuple: readonly string[]): string => JSON.stringify(tuple);
function multiset(tuples_: readonly (readonly string[])[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const tuple of tuples_) { const key = tupleKey(tuple); counts.set(key, (counts.get(key) ?? 0) + 1); }
  return counts;
}
function sameTuples(actual: readonly (readonly string[])[], expected: readonly (readonly string[])[]): boolean {
  const a = multiset(actual), b = multiset(expected);
  return a.size === b.size && [...a].every(([key, count]) => b.get(key) === count);
}
/** No SQL or projection in the input. Contexts/oracles remain private and unhashed. */
export function parseProbePlan(source: string, inventory: InventoryDocument): ProbePlan {
  const input = strictJson(source);
  if (!object(input) || !exact(input, ['version', 'cases']) || input.version !== 1 || !Array.isArray(input.cases)
    || input.cases.length < 1 || input.cases.length > 16) throw new InputDocumentError();
  const used = new Set<number>(), cases: ProbeCase[] = [];
  let sufficient = true;
  for (const item of input.cases) {
    if (!object(item) || !exact(item, ['tableIndex', 'contextA', 'contextB', 'expectedA', 'expectedB'])
      || typeof item.tableIndex !== 'number' || !Number.isSafeInteger(item.tableIndex) || item.tableIndex < 0
      || item.tableIndex >= inventory.tables.length || inventory.tables[item.tableIndex]?.scope === 'shared' || used.has(item.tableIndex)) throw new InputDocumentError();
    used.add(item.tableIndex);
    const bindings = tableBindings(inventory, item.tableIndex);
    const contextA = context(item.contextA, bindings), contextB = context(item.contextB, bindings);
    if (JSON.stringify(contextA) === JSON.stringify(contextB)) throw new InputDocumentError();
    const expectedA = tuples(item.expectedA, bindings), expectedB = tuples(item.expectedB, bindings);
    const a = new Set(expectedA.map(tupleKey));
    if (expectedA.length === 0 || expectedB.length === 0 || expectedB.some(tuple => a.has(tupleKey(tuple)))) sufficient = false;
    cases.push(Object.freeze({ tableIndex: item.tableIndex, contextA, contextB, expectedA, expectedB }));
  }
  return Object.freeze({ version: 1, cases: Object.freeze(cases), sufficient });
}
const preflightSql = 'SELECT pg_catalog.current_setting($1::pg_catalog.text, true) AS value';
const setterSql = 'SELECT pg_catalog.set_config($1::pg_catalog.text, $2::pg_catalog.text, true) AS value';
async function absence(session: ReadOnlySession, keys: readonly string[]): Promise<boolean> {
  for (const key of keys) {
    session.guard();
    const result = await session.operation(session.client.query({ text: preflightSql, values: [key] }));
    const row: CatalogRow | undefined = result.rows[0] as CatalogRow | undefined;
    if (result.command !== 'SELECT' || result.rows.length !== 1 || row === undefined
      || Object.keys(row).length !== 1 || (row.value !== null && typeof row.value !== 'string')) throw new SessionAckError();
    if (row.value !== null && row.value !== '') return false;
  }
  return true;
}
async function setters(session: ReadOnlySession, bindings: readonly ProbeBinding[], values: Context): Promise<void> {
  for (const binding of bindings) {
    session.guard();
    const value = values[binding.dimension];
    if (value === undefined) throw new InputDocumentError();
    const canonical = typeof value === 'string' ? value : `{${value.join(',')}}`;
    const result = await session.operation(session.client.query({ text: setterSql, values: [binding.settingKey, canonical] }));
    const row: CatalogRow | undefined = result.rows[0] as CatalogRow | undefined;
    if (result.command !== 'SELECT' || result.rows.length !== 1 || row === undefined
      || Object.keys(row).length !== 1 || row.value !== canonical) throw new SessionAckError();
  }
}
interface ReadRows { readonly rows: readonly (readonly string[])[]; readonly bounded: boolean; readonly count: number; }
async function protectedRows(session: ReadOnlySession, inventory: InventoryDocument, tableIndex: number,
  bindings: readonly ProbeBinding[]): Promise<ReadRows> {
  const table = inventory.tables[tableIndex];
  if (table === undefined || table.scope === 'shared') throw new InputDocumentError();
  // rowMode avoids object property collisions for unusual physical column names.
  const query = `SELECT ${bindings.map(binding => quoteIdentifier(binding.column)).join(', ')} FROM ONLY ${quoteIdentifier(table.schema)}.${quoteIdentifier(table.name)} LIMIT 101`;
  session.guard();
  const result = await session.operation(session.client.query<unknown[]>({ text: query, rowMode: 'array' }));
  if (result.command !== 'SELECT') throw new SessionAckError();
  let bounded = result.rows.length <= 100;
  const rows: string[][] = [];
  for (const row of result.rows) {
    if (!Array.isArray(row) || row.length !== bindings.length) throw new CatalogMetadataError();
    const tuple: string[] = [];
    for (const [index, value] of row.entries()) {
      const binding = bindings[index];
      if (binding === undefined) throw new CatalogMetadataError();
      if (typeof value !== 'string' || !value.isWellFormed() || value.includes('\0') || Buffer.byteLength(value) > 256
        || (binding.columnType === 'uuid' && !uuid.test(value))) { bounded = false; continue; }
      tuple.push(binding.columnType === 'uuid' ? value.toLowerCase() : value);
    }
    if (tuple.length === bindings.length) rows.push(tuple);
  }
  return { rows, bounded, count: result.rows.length };
}
function readDecision(actual: ReadRows, expected: readonly (readonly string[])[], opposite: readonly (readonly string[])[]): CliStatus {
  const forbidden = new Set(opposite.map(tupleKey));
  if (actual.rows.some(tuple => forbidden.has(tupleKey(tuple)))) return 'findings';
  return !actual.bounded || !sameTuples(actual.rows, expected) ? 'inconclusive' : 'conformant';
}
export async function runProbe(inventory: InventoryDocument, plan: ProbePlan, uri: string,
  json: boolean, signal?: AbortSignal): Promise<CliOutput> {
  const cases: ProbeCaseReport[] = [];
  const scope = { schemas: inventory.schemas.length, tables: inventory.tables.length };
  if (!plan.sufficient) return formatX01Output({ command: 'probe', status: 'inconclusive', json, scope,
    checksExecuted: [], findings: [{ code: 'EVIDENCE_INSUFFICIENT' }], limitations: [], details: { cases } });
  const result = await readOnlySession<null>(inventory, uri, signal, async (session, checks, findings) => {
    const keys = inventory.version === 1 ? [inventory.settingKey] : Object.values(inventory.dimensions).map(dimension => dimension.settingKey);
    checks.push('probe-preflight');
    if (!await absence(session, keys)) { findings.push({ code: 'CONTEXT_PREEXISTING' }); return { status: 'inconclusive', value: null }; }
    // Complete physical/index eligibility precedes the first protected read.
    const initial = await readIndexCatalog(session, inventory);
    if (!activeReadEligible(initial)) { findings.push({ code: 'SURFACE_UNSUPPORTED' }); return { status: 'unsupported', value: null }; }
    let overall: CliStatus = 'conformant';
    for (const [caseIndex, item] of plan.cases.entries()) {
      session.guard();
      const table = inventory.tables[item.tableIndex];
      if (table === undefined || table.scope === 'shared') throw new InputDocumentError();
      const caseReport: ProbeCaseReport = { caseIndex, tableIndex: item.tableIndex, status: 'execution-error', checksExecuted: [], findings: [] };
      cases.push(caseReport);
      const record = (check: X01Check): void => { caseReport.checksExecuted.push(check); if (!checks.includes(check)) checks.push(check); };
      const reportFinding = (code: X01Finding['code']): void => {
        const finding = { code, caseIndex, tableIndex: item.tableIndex }; caseReport.findings.push(finding); findings.push(finding);
      };
      try {
        await session.ack(`LOCK TABLE ONLY ${quoteIdentifier(table.schema)}.${quoteIdentifier(table.name)} IN ACCESS SHARE MODE`, 'LOCK');
        // A lock does not freeze roles/policies; no concurrent administrator changes is a precondition.
        const lockedStatus = await session.inspect();
        if (lockedStatus !== 'conformant') { caseReport.status = lockedStatus; return { status: lockedStatus, value: null }; }
        const locked = await readIndexCatalog(session, inventory);
        const before = initial.relations.find(relation => relation.tableIndex === item.tableIndex);
        const after = locked.relations.find(relation => relation.tableIndex === item.tableIndex);
        if (before === undefined || after === undefined || before.oid !== after.oid
          || before.columnNumbers.length !== after.columnNumbers.length || before.columnNumbers.some((number, index) => number !== after.columnNumbers[index])) {
          reportFinding('CATALOG_DRIFT'); caseReport.status = 'findings'; return { status: 'findings', value: null };
        }
        if (!activeReadEligible(locked)) { reportFinding('SURFACE_UNSUPPORTED'); caseReport.status = 'unsupported'; return { status: 'unsupported', value: null }; }
        const bindings = tableBindings(inventory, item.tableIndex);
        const missing = await protectedRows(session, inventory, item.tableIndex, bindings); record('probe-missing');
        if (missing.count > 0) { reportFinding('PROBE_LEAK'); caseReport.status = 'findings'; return { status: 'findings', value: null }; }
        if (!missing.bounded) { reportFinding('PROBE_ORACLE_MISMATCH'); caseReport.status = 'inconclusive'; return { status: 'inconclusive', value: null }; }
        await session.ack('SAVEPOINT rls_x01_probe', 'SAVEPOINT');
        await setters(session, bindings, item.contextA);
        const a = await protectedRows(session, inventory, item.tableIndex, bindings); record('probe-a');
        const statusA = readDecision(a, item.expectedA, item.expectedB);
        if (statusA === 'findings') reportFinding('PROBE_LEAK');
        await session.ack('ROLLBACK TO SAVEPOINT rls_x01_probe', 'ROLLBACK');
        if (!await absence(session, keys)) throw new SessionAckError();
        await setters(session, bindings, item.contextB);
        const b = await protectedRows(session, inventory, item.tableIndex, bindings); record('probe-b');
        const statusB = readDecision(b, item.expectedB, item.expectedA);
        if (statusB === 'findings' && !caseReport.findings.some(finding => finding.code === 'PROBE_LEAK')) reportFinding('PROBE_LEAK');
        await session.ack('ROLLBACK TO SAVEPOINT rls_x01_probe', 'ROLLBACK');
        if (!await absence(session, keys)) throw new SessionAckError();
        const missingAfter = await protectedRows(session, inventory, item.tableIndex, bindings); record('probe-missing-after');
        await session.ack('RELEASE SAVEPOINT rls_x01_probe', 'RELEASE');
        if (statusA === 'findings' || statusB === 'findings' || missingAfter.count > 0) {
          caseReport.status = 'findings';
          if (!caseReport.findings.some(finding => finding.code === 'PROBE_LEAK')) reportFinding('PROBE_LEAK');
          overall = 'findings';
        } else if (statusA !== 'conformant' || statusB !== 'conformant' || !missingAfter.bounded) {
          caseReport.status = 'inconclusive'; reportFinding('PROBE_ORACLE_MISMATCH'); if (overall !== 'findings') overall = 'inconclusive';
        } else caseReport.status = 'conformant';
      } catch (error: unknown) {
        caseReport.status = error instanceof SessionAckError ? 'execution-error'
          : signal?.aborted ? 'cancelled' : error instanceof CatalogMetadataError ? 'inconclusive' : 'execution-error';
        reportFinding(error instanceof SessionAckError ? 'ACK_INVALID' : signal?.aborted ? 'CANCELLED'
          : error instanceof CatalogMetadataError ? 'EVIDENCE_INSUFFICIENT' : 'EXECUTION_FAILED');
        throw error; // Root finally rolls back; no subsequent case after lifecycle failure.
      }
    }
    return { status: overall, value: null };
  });
  return formatX01Output({ command: 'probe', status: result.status, json, scope, checksExecuted: result.checks,
    findings: result.findings, limitations: result.limitations, details: { cases } });
}
