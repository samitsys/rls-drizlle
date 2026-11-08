// Private installed-bin tests. No source CLI/renderer/catalog imports.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import type { CaseOutcome, Observation, ProcessObservation, RedactionFacts } from './installed-consumer.js';

export const x01CaseIds = [
  'K-X01-HELP', 'K-X01-USAGE',
  'K-X01-DRY-V1', 'K-X01-WRITE-V1', 'K-X01-CHECK-V1',
  'K-X01-DRY-V2', 'K-X01-WRITE-V2', 'K-X01-CHECK-V2',
  'K-X01-DRY-UNCHANGED', 'K-X01-CONFLICT', 'K-X01-OVERWRITE', 'K-X01-SYMLINK',
  'K-X01-TAMPER-HASH', 'K-X01-OTHER-INTENT',
  'K-X01-PROBE-V1', 'K-X01-PROBE-V2', 'K-X01-DUPLICATES',
  'K-X01-INSUFFICIENT', 'K-X01-UNKNOWN', 'K-X01-MISSING-AFTER',
  'K-X01-INDEX-PRESENT', 'K-X01-INDEX-ADVISORY', 'K-X01-INDEX-CUSTOM',
  'K-X01-INDEX-PARTIAL', 'K-X01-INDEX-INCLUDE', 'K-X01-INDEX-UNSUPPORTED',
  'K-X01-MIXED-1', 'K-X01-MIXED-3', 'K-X01-MIXED-4',
  'K-X01-DEADLINE', 'K-X01-CANCEL', 'K-X01-CLEANUP',
] as const;
export type X01CaseId = typeof x01CaseIds[number];
export function isX01CaseId(value: unknown): value is X01CaseId { return x01CaseIds.some(id => id === value); }
export type X01Command = 'init' | 'check' | 'probe' | 'indexes' | 'batch' | 'help';
export type X01Assertion = 'help-commands' | 'usage-before-effects' | 'dry-snapshot' | 'golden-sql'
  | 'canonical-manifest' | 'regenerated-pair' | 'conflict-preserved' | 'overwrite-repaired'
  | 'symlink-preserved' | 'tamper-with-updated-hash' | 'external-intent-mismatch'
  | 'equal-count-disjoint' | 'multiplicity-oracle' | 'missing-before-after'
  | 'insufficient-no-read' | 'unknown-no-read' | 'missing-after-leak'
  | 'index-leading' | 'index-advisory' | 'index-custom' | 'index-partial' | 'index-include' | 'index-unsupported'
  | 'batch-complete' | 'batch-deadline' | 'batch-cancel' | 'batch-cleanup'
  | 'authenticated-stop' | 'sessions-absent' | 'wire-fault';
export interface X01Facts {
  readonly command: X01Command;
  readonly process: ProcessObservation;
  // Full minimized document is retained so an independent validator checks facts,
  // not merely a runner-authored "approved" flag or a hash of opaque output.
  readonly report: unknown;
  readonly inputScope: Readonly<{ schemas: number; tables: number }> | null;
  readonly jsonSingleLine: boolean;
  readonly redaction: RedactionFacts;
  readonly host: X01ScenarioEvidence | null;
  readonly assertions: readonly Readonly<{ id: X01Assertion; matched: boolean }>[];
}
export interface X01Result {
  readonly caseId: X01CaseId;
  readonly outcome: CaseOutcome;
  readonly observations: Observation<X01Facts>;
}
export interface X01Captured {
  readonly stdout: string; readonly stderr: string; readonly process: ProcessObservation;
  readonly authenticatedSignalDelivered: boolean;
}
export interface X01Ports {
  readonly directory: string;
  readonly fixtureDirectory: string;
  readonly environment: NodeJS.ProcessEnv;
  // Same original runtimeCommand/capture/lease. Always execute installed .bin.
  readonly invoke: (id: X01CaseId, argv: readonly string[], env: NodeJS.ProcessEnv, authenticatedReady?: Promise<void>) => Promise<X01Captured>;
  readonly checkOutput: (text: string) => void;
  readonly registerSecret: (text: string) => void;
  readonly legacyUri: string;
  readonly contextUri: string;
  readonly badPasswordUri: string;
}
const fail = (): never => { throw new Error('X01_INSTALLED_ASSERTION_FAILED'); };
function object(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return fail();
  return Object.fromEntries(Object.entries(value));
}
function exact(value: unknown, fields: readonly string[]): Record<string, unknown> {
  const result = object(value);
  if (Object.keys(result).length !== fields.length || fields.some(key => !Object.hasOwn(result, key))) return fail();
  return result;
}
function array(value: unknown): unknown[] { if (!Array.isArray(value)) return fail(); return value; }
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (typeof value === 'object' && value !== null) return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, item]) => [key, canonical(item)]));
  return value;
}
function bytes(value: unknown): string { return JSON.stringify(canonical(value), null, 2) + '\n'; }
const sha = (value: string | Uint8Array): string => createHash('sha256').update(value).digest('hex');
const same = (a: unknown, b: unknown): boolean => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
function write(filename: string, contents: string): void {
  const fd = fs.openSync(filename, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL | fs.constants.O_NOFOLLOW, 0o600);
  try { fs.writeFileSync(fd, contents); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
}
function replace(filename: string, contents: string): void {
  const before = fs.lstatSync(filename);
  if (!before.isFile() || before.isSymbolicLink() || before.nlink !== 1) return fail();
  fs.writeFileSync(filename, contents);
}
function read(filename: string): string {
  const fd = fs.openSync(filename, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
  try {
    const stat = fs.fstatSync(fd); if (!stat.isFile() || stat.size > 4 * 1024 * 1024 || stat.nlink !== 1) return fail();
    return new TextDecoder('utf-8', { fatal: true }).decode(fs.readFileSync(fd));
  } finally { fs.closeSync(fd); }
}
function snapshot(directory: string): string {
  const entries: unknown[] = [];
  const visit = (name: string, label: string): void => {
    const stat = fs.lstatSync(name, { bigint: true });
    entries.push([label, String(stat.dev), String(stat.ino), String(stat.mode), String(stat.size), String(stat.mtimeNs), String(stat.ctimeNs), stat.isSymbolicLink() ? fs.readlinkSync(name) : stat.isFile() ? sha(read(name)) : null]);
    if (stat.isDirectory()) for (const entry of fs.readdirSync(name).sort()) visit(path.join(name, entry), label + '/' + entry);
  };
  visit(directory, '.'); return JSON.stringify(entries);
}
const checkNames = ['inventory-v1', 'inventory-v2', 'catalog-roles', 'catalog-tables', 'catalog-policies', 'catalog-grants', 'artifact-plan', 'artifact-write', 'artifact-check', 'probe-preflight', 'probe-missing', 'probe-a', 'probe-b', 'probe-missing-after', 'catalog-indexes', 'batch-dispatch'];
const codes = ['ARGV_INVALID', 'INVENTORY_INVALID', 'CATALOG_DRIFT', 'EXECUTION_FAILED', 'EVIDENCE_INSUFFICIENT', 'SURFACE_UNSUPPORTED', 'CANCELLED', 'ARTIFACT_MISMATCH', 'DESTINATION_CONFLICT', 'PROBE_LEAK', 'PROBE_ORACLE_MISMATCH', 'CONTEXT_PREEXISTING', 'ACK_INVALID', 'DEADLINE_EXCEEDED', 'CLEANUP_FAILED', 'PARTIAL_WRITE'];
function index(value: unknown): void { if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) fail(); }
function findings(value: unknown): void {
  for (const item of array(value)) {
    const f = object(item); if (!codes.includes(String(f.code)) || Object.keys(f).some(k => !['code', 'tableIndex', 'caseIndex', 'targetIndex'].includes(k))) fail();
    for (const key of ['tableIndex', 'caseIndex', 'targetIndex']) if (Object.hasOwn(f, key)) index(f[key]);
  }
}
function checks(value: unknown): void {
  const all = array(value); if (new Set(all).size !== all.length || all.some(v => typeof v !== 'string' || !checkNames.includes(v))) fail();
}
/** Producer-side rejection only. The independent report validator is elsewhere. */
function report(value: unknown, nested = false): Record<string, unknown> {
  const r = object(value), old = r.schemaVersion === 1 || r.schemaVersion === 2;
  exact(r, ['schemaVersion', 'command', 'status', 'scope', 'checksExecuted', 'findings', 'limitations', 'summary', ...(old ? [] : ['details'])]);
  if (old ? !nested || !['doctor', 'inventory'].includes(String(r.command)) : r.schemaVersion !== 3 || !['init', 'check', 'probe', 'indexes', 'batch'].includes(String(r.command))) fail();
  if (!['conformant', 'findings', 'usage-error', 'execution-error', 'inconclusive', 'unsupported', 'cancelled', 'partial'].includes(String(r.status))) fail();
  const scope = exact(r.scope, ['schemas', 'tables']); index(scope.schemas); index(scope.tables);
  findings(r.findings); checks(r.checksExecuted);
  const summary = r.summary;
  if (typeof summary !== 'string' || summary.length > 256) return fail();
  for (let position = 0; position < summary.length; position++) if (summary.charCodeAt(position) <= 0x1f) fail();
  if (array(r.limitations).some(v => typeof v !== 'string' || !/^[A-Z][A-Z0-9_]*$/u.test(v))) fail();
  if (old) return r;
  const d = object(r.details);
  switch (r.command) {
    case 'init': {
      exact(d, ['mode', 'files', 'cleanup']); if (!['dry-run', 'write'].includes(String(d.mode)) || !['complete', 'failed'].includes(String(d.cleanup))) fail();
      const files = array(d.files); if (files.length !== 2) fail();
      files.forEach((file, i) => { const f = exact(file, ['artifact', 'state']); if (f.artifact !== ['sql', 'manifest'][i] || !['planned', 'unchanged', 'written', 'failed', 'not-attempted'].includes(String(f.state))) fail(); }); break;
    }
    case 'check': {
      exact(d, ['artifacts']); const artifacts = array(d.artifacts);
      // Empty only on an input/unsupported failure preceding artifact inspection.
      if (artifacts.length !== 0 && artifacts.length !== 2) fail();
      artifacts.forEach((item, i) => { const a = exact(item, ['artifact', 'state']); if (a.artifact !== ['sql', 'manifest'][i] || !['match', 'missing', 'mismatch'].includes(String(a.state))) fail(); }); break;
    }
    case 'probe':
      exact(d, ['cases']); for (const item of array(d.cases)) { const c = exact(item, ['caseIndex', 'tableIndex', 'status', 'checksExecuted', 'findings']); index(c.caseIndex); index(c.tableIndex); if (!['conformant', 'findings', 'inconclusive', 'unsupported', 'execution-error', 'cancelled'].includes(String(c.status))) fail(); checks(c.checksExecuted); findings(c.findings); } break;
    case 'indexes':
      exact(d, ['observations', 'recommendations']);
      for (const item of array(d.observations)) { const o = exact(item, ['tableIndex', 'bindingIndex', 'indexOrdinal', 'valid', 'ready', 'live', 'method', 'leading', 'partial', 'expression']); for (const key of ['tableIndex', 'bindingIndex', 'indexOrdinal']) index(o[key]); for (const key of ['valid', 'ready', 'live', 'leading', 'partial', 'expression']) if (typeof o[key] !== 'boolean') fail(); if (o.method !== 'btree' && o.method !== 'other') fail(); }
      for (const item of array(d.recommendations)) { const o = exact(item, ['tableIndex', 'bindingIndex', 'code']); index(o.tableIndex); index(o.bindingIndex); if (o.code !== 'REVIEW_LEADING_INDEX') fail(); } break;
    case 'batch':
      if (nested) fail(); exact(d, ['targets', 'stopReason', 'cleanup']);
      if (!['none', 'deadline', 'cancelled'].includes(String(d.stopReason)) || !['complete', 'failed'].includes(String(d.cleanup))) fail();
      array(d.targets).forEach((item, i) => { const t = exact(item, ['targetIndex', 'command', 'state', 'exitCode', 'report']); if (t.targetIndex !== i || !['doctor', 'probe', 'indexes'].includes(String(t.command))) fail();
        if (t.state === 'not-started') { if (t.exitCode !== null || t.report !== null) fail(); }
        else { if (t.state !== 'completed' && t.state !== 'interrupted') fail(); index(t.exitCode); if (typeof t.exitCode !== 'number' || t.exitCode > 5) fail(); if (report(t.report, true).command !== t.command) fail(); }
      }); break;
    default: fail();
  }
  return r;
}
function successProcess(value: ProcessObservation, exit: number): boolean {
  return value.kind === 'started' && value.nativeExit === exit && value.signal === null && value.closed && !value.spawnFailed && !value.deadlineHit && !value.outputLimitHit;
}
function stateList(r: Record<string, unknown>, key: 'files' | 'artifacts'): unknown[] { return array(object(r.details)[key]).map(v => object(v).state); }
function hasCheck(r: Record<string, unknown>, name: string): boolean { return array(r.checksExecuted).includes(name); }
function hasCode(r: Record<string, unknown>, code: string): boolean { return array(r.findings).some(v => object(v).code === code); }
function intendedScope(caseId: X01CaseId, command: X01Command, argv: readonly string[]): Readonly<{ schemas: number; tables: number }> | null {
  if (command === 'help') return null;
  if (caseId === 'K-X01-USAGE') return { schemas: 0, tables: 0 };
  const option = argv.indexOf(command === 'batch' ? '--batch' : '--inventory'), filename = argv[option + 1];
  if (option < 0 || filename === undefined) return fail();
  const countInventory = (file: string) => { const i = object(JSON.parse(read(file))); return { schemas: array(i.schemas).length, tables: array(i.tables).length }; };
  if (command !== 'batch') return countInventory(filename);
  const plan = object(JSON.parse(read(filename)));
  return array(plan.targets).reduce<{ schemas: number; tables: number }>((sum, target) => {
    const inventory = object(target).inventoryPath; if (typeof inventory !== 'string') return fail();
    const scope = countInventory(path.resolve(path.dirname(filename), inventory)); return { schemas: sum.schemas + scope.schemas, tables: sum.tables + scope.tables };
  }, { schemas: 0, tables: 0 });
}
async function invoke(ports: X01Ports, results: X01Result[], caseId: X01CaseId, command: X01Command, argv: readonly string[], exit: number,
  verify: (r: Record<string, unknown>) => readonly Readonly<{ id: X01Assertion; matched: boolean }>[], env = ports.environment): Promise<void> {
  const output = await ports.invoke(caseId, argv, env);
  ports.checkOutput(output.stdout); ports.checkOutput(output.stderr);
  let document: unknown = null, assertions: readonly Readonly<{ id: X01Assertion; matched: boolean }>[] = [], jsonSingleLine = false, valid = false;
  try {
    if (command === 'help') { assertions = [{ id: 'help-commands', matched: ['inventory', 'doctor', 'init', 'check', 'probe', 'indexes', 'batch'].every(name => output.stdout.includes(name)) && !output.stderr }]; valid = true; }
    else {
      jsonSingleLine = output.stdout.endsWith('\n') && !output.stdout.slice(0, -1).includes('\n') && !output.stdout.includes('\r');
      const parsed: unknown = JSON.parse(output.stdout); const r = report(parsed); document = parsed;
      if (r.command !== command) fail();
      const diagnostic = exit === 0 ? '' : String(r.status) + ': ' + (array(r.findings).map(f => String(object(f).code)).join(', ') || 'NO_RESULT') + '\n';
      if (output.stderr !== diagnostic) fail(); assertions = verify(r); valid = jsonSingleLine;
    }
  } catch { valid = false; }
  const inputScope = intendedScope(caseId, command, argv);
  const facts: X01Facts = { command, process: output.process, report: document, inputScope, jsonSingleLine, redaction: { checked: true, leakDetected: false }, host: null, assertions };
  results.push({ caseId, outcome: valid && (command === 'help' || same(object(document).scope, inputScope)) && assertions.length > 0 && assertions.every(a => a.matched) && successProcess(output.process, exit) ? 'PASS' : 'FAIL', observations: { kind: 'observed', value: facts } });
}
const fact = (id: X01Assertion, matched: boolean): Readonly<{ id: X01Assertion; matched: boolean }> => ({ id, matched });
function expectedManifest(inventory: unknown, sql: string): string {
  const i = object(inventory);
  return bytes({ version: 1, profile: 'x01-security-v1', inventoryVersion: i.version, inventory, inventorySha256: sha(bytes(inventory)), sql: { file: 'rls.sql', sha256: sha(sql) }, defaults: 'none', grants: 'protected-crud' });
}
function probeCases(r: Record<string, unknown>, tableIndices: readonly number[], good: boolean): boolean {
  const cases = array(object(r.details).cases);
  return cases.length === tableIndices.length && cases.every((item, i) => {
    const c = object(item);
    return c.caseIndex === i && c.tableIndex === tableIndices[i] && (good ? c.status === 'conformant'
      && ['probe-missing', 'probe-a', 'probe-b', 'probe-missing-after'].every(check => array(c.checksExecuted).includes(check)) && array(c.findings).length === 0 : c.status !== 'conformant');
  });
}
/** Offline cases consume independent golden DATA supplied by the unit-test owner.
 * No templateFreeze017/TEMPLATE_* recapture and no product output as expected. */
export async function installedX01Offline(input: X01Ports, results: X01Result[]): Promise<void> {
  await invoke(input, results, 'K-X01-HELP', 'help', ['help'], 0, () => []);
  const ports: X01Ports = { ...input, directory: fs.mkdtempSync(path.join(input.directory, 'x01-offline-')) };
  const invalid = path.join(ports.directory, 'invalid.json'); write(invalid, '{"version":1,"CANARY_UNKNOWN_FIELD":"CANARY_NESTED_ERROR"}');
  const beforeUsage = snapshot(ports.directory);
  await invoke(ports, results, 'K-X01-USAGE', 'init', ['init', '--inventory', invalid, '--out-dir', ports.directory, '--json'], 2,
    r => [fact('usage-before-effects', r.status === 'usage-error' && same(r.scope, { schemas: 0, tables: 0 }) && snapshot(ports.directory) === beforeUsage && !hasCheck(r, 'artifact-write'))]);
  let first: { inventory: string; output: string; golden: string; document: unknown } | undefined;
  for (const version of [1, 2] as const) {
    const inventory = path.join(ports.directory, 'offline-v' + version + '.json');
    const source = read(path.join(ports.fixtureDirectory, 'cli-x01-inventory-v' + version + '.json'));
    const document: unknown = JSON.parse(source), golden = read(path.join(ports.fixtureDirectory, 'cli-x01-v' + version + '.sql'));
    write(inventory, source);
    const output = path.join(ports.directory, 'out-v' + version); fs.mkdirSync(output, { mode: 0o700 });
    const before = snapshot(output);
    await invoke(ports, results, version === 1 ? 'K-X01-DRY-V1' : 'K-X01-DRY-V2', 'init', ['init', '--inventory', inventory, '--out-dir', output, '--dry-run', '--json'], 0,
      r => [fact('dry-snapshot', before === snapshot(output) && same(stateList(r, 'files'), ['planned', 'planned']) && object(r.details).mode === 'dry-run' && object(r.details).cleanup === 'complete')]);
    await invoke(ports, results, version === 1 ? 'K-X01-WRITE-V1' : 'K-X01-WRITE-V2', 'init', ['init', '--inventory', inventory, '--out-dir', output, '--json'], 0,
      r => [fact('golden-sql', read(path.join(output, 'rls.sql')) === golden && same(stateList(r, 'files'), ['written', 'written']) && object(r.details).cleanup === 'complete'),
        fact('canonical-manifest', read(path.join(output, 'rls.manifest.json')) === expectedManifest(document, golden))]);
    await invoke(ports, results, version === 1 ? 'K-X01-CHECK-V1' : 'K-X01-CHECK-V2', 'check', ['check', '--inventory', inventory, '--artifacts-dir', output, '--json'], 0,
      r => [fact('regenerated-pair', same(stateList(r, 'artifacts'), ['match', 'match']) && hasCheck(r, 'artifact-check') && read(path.join(output, 'rls.sql')) === golden && read(path.join(output, 'rls.manifest.json')) === expectedManifest(document, golden))]);
    if (version === 1) first = { inventory, output, golden, document };
  }
  if (!first) return fail();
  const { inventory, output, golden, document } = first, sql = path.join(output, 'rls.sql'), manifest = path.join(output, 'rls.manifest.json');
  const unchanged = snapshot(output);
  await invoke(ports, results, 'K-X01-DRY-UNCHANGED', 'init', ['init', '--inventory', inventory, '--out-dir', output, '--overwrite', '--dry-run', '--json'], 0,
    r => [fact('dry-snapshot', unchanged === snapshot(output) && same(stateList(r, 'files'), ['unchanged', 'unchanged']) && object(r.details).mode === 'dry-run' && object(r.details).cleanup === 'complete')]);
  const untouched = snapshot(output);
  await invoke(ports, results, 'K-X01-CONFLICT', 'init', ['init', '--inventory', inventory, '--out-dir', output, '--json'], 2,
    r => [fact('conflict-preserved', r.status === 'usage-error' && hasCode(r, 'DESTINATION_CONFLICT') && untouched === snapshot(output))]);
  replace(sql, golden + '-- CANARY_TAMPER_SQL\n');
  await invoke(ports, results, 'K-X01-OVERWRITE', 'init', ['init', '--inventory', inventory, '--out-dir', output, '--overwrite', '--json'], 0,
    r => [fact('overwrite-repaired', same(stateList(r, 'files'), ['written', 'unchanged']) && read(sql) === golden && read(manifest) === expectedManifest(document, golden))]);
  const linkOutput = path.join(ports.directory, 'out-symlink'); fs.mkdirSync(linkOutput, { mode: 0o700 }); fs.symlinkSync(sql, path.join(linkOutput, 'rls.sql'));
  const symlinkBefore = snapshot(linkOutput), targetBefore = snapshot(output);
  await invoke(ports, results, 'K-X01-SYMLINK', 'init', ['init', '--inventory', inventory, '--out-dir', linkOutput, '--overwrite', '--json'], 2,
    r => [fact('symlink-preserved', r.status === 'usage-error' && symlinkBefore === snapshot(linkOutput) && targetBefore === snapshot(output))]);
  const altered = golden + '-- CANARY_TAMPER_SQL\n', raw: unknown = JSON.parse(read(manifest)), m = object(raw);
  replace(sql, altered); replace(manifest, bytes({ ...m, sql: { file: 'rls.sql', sha256: sha(altered) } }));
  await invoke(ports, results, 'K-X01-TAMPER-HASH', 'check', ['check', '--inventory', inventory, '--artifacts-dir', output, '--json'], 1,
    r => [fact('tamper-with-updated-hash', hasCode(r, 'ARTIFACT_MISMATCH') && stateList(r, 'artifacts').includes('mismatch') && read(sql) === altered && object(object(JSON.parse(read(manifest))).sql).sha256 === sha(altered))]);
  // A well-formed manifest for another intention, not malformed input masquerading
  // as the required negative. Its hashes are independently recomputed.
  const other = object(document), protectedIndex = array(other.tables).findIndex(table => ['tenant', 'protected'].includes(String(object(table).scope)));
  if (protectedIndex < 0) return fail();
  const tables = array(other.tables).map((table, index) => index === protectedIndex ? { ...object(table), forceRls: !object(table).forceRls } : table);
  const otherInventory = { ...other, tables };
  replace(sql, golden); replace(manifest, expectedManifest(otherInventory, golden));
  await invoke(ports, results, 'K-X01-OTHER-INTENT', 'check', ['check', '--inventory', inventory, '--artifacts-dir', output, '--json'], 1,
    r => [fact('external-intent-mismatch', hasCode(r, 'ARTIFACT_MISMATCH') && stateList(r, 'artifacts').includes('mismatch') && read(manifest) === expectedManifest(otherInventory, golden))]);
}

// Static seed-derived content; never learned from SELECT/renderer/catalog/output.
const ids = {
  organizationA: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', organizationB: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  subjectA: '11111111-1111-4111-8111-111111111111', subjectB: '22222222-2222-4222-8222-222222222222',
  accountA: '33333333-3333-4333-8333-333333333333', accountB: '44444444-4444-4444-8444-444444444444',
};
export function installedProbePlan(version: 1 | 2): unknown {
  if (version === 1) return { version: 1, cases: [
    // installedCli follows the two successful HTTP inserts101/102: two parents,
    // one child per side. Equal counts do NOT make A/B equivalent; duplicates count.
    { tableIndex: 0, contextA: { tenant: 'A' }, contextB: { tenant: 'B' }, expectedA: [['A'], ['A']], expectedB: [['B'], ['B']] },
    { tableIndex: 1, contextA: { tenant: 'A' }, contextB: { tenant: 'B' }, expectedA: [['A']], expectedB: [['B']] },
  ] };
  return { version: 1, cases: [
    { tableIndex: 0, contextA: { organization_text: 'org_A' }, contextB: { organization_text: 'org_B' }, expectedA: [['org_A']], expectedB: [['org_B']] },
    { tableIndex: 1, contextA: { organization: ids.organizationA }, contextB: { organization: ids.organizationB }, expectedA: [[ids.organizationA]], expectedB: [[ids.organizationB]] },
    { tableIndex: 2, contextA: { subject: ids.subjectA }, contextB: { subject: ids.subjectB }, expectedA: [[ids.subjectA]], expectedB: [[ids.subjectB]] },
    ...[3, 4].map(tableIndex => ({ tableIndex,
      contextA: { organization: ids.organizationA, subject: ids.subjectA, accounts: [ids.accountA] },
      contextB: { organization: ids.organizationB, subject: ids.subjectB, accounts: [ids.accountB] },
      expectedA: [[ids.organizationA, ids.subjectA, ids.accountA]], expectedB: [[ids.organizationB, ids.subjectB, ids.accountB]],
    })),
  ] };
}
function connectedEnv(ports: X01Ports): NodeJS.ProcessEnv {
  for (const value of [ports.legacyUri, ports.contextUri, ports.badPasswordUri, ...Object.values(ids), 'org_A', 'org_B']) ports.registerSecret(value);
  for (const value of [ports.legacyUri, ports.contextUri, ports.badPasswordUri]) ports.registerSecret(decodeURIComponent(new URL(value).password));
  for (const name of ['X01_LEGACY', 'X01_CONTEXT', 'X01_WRONG', 'X01_NEGATIVE']) ports.registerSecret(name);
  return { ...ports.environment, X01_LEGACY: ports.legacyUri, X01_CONTEXT: ports.contextUri, X01_WRONG: ports.badPasswordUri };
}
export async function installedX01Connected(ports: X01Ports, results: X01Result[]): Promise<void> {
  const env = connectedEnv(ports);
  for (const version of [1, 2] as const) {
    const file = path.join(ports.directory, 'probe-v' + version + '.json'); write(file, bytes(installedProbePlan(version)));
    const inventory = path.join(ports.directory, version === 1 ? 'inventory.json' : 'context-inventory.json');
    await invoke(ports, results, version === 1 ? 'K-X01-PROBE-V1' : 'K-X01-PROBE-V2', 'probe', ['probe', '--inventory', inventory, '--probe-plan', file, '--connection-env', version === 1 ? 'X01_LEGACY' : 'X01_CONTEXT', '--json'], 0,
      r => [fact('equal-count-disjoint', r.status === 'conformant' && hasCheck(r, 'probe-preflight') && array(r.findings).length === 0 && probeCases(r, version === 1 ? [0, 1] : [0, 1, 2, 3, 4], true)),
        fact('multiplicity-oracle', version === 2 || array(object(installedProbePlan(1)).cases).every(c => array(object(c).expectedA).length === array(object(c).expectedB).length)),
        fact('missing-before-after', hasCheck(r, 'probe-missing') && hasCheck(r, 'probe-missing-after'))], env);
  }
  const duplicate = path.join(ports.directory, 'probe-duplicate-stale.json');
  const base = object(installedProbePlan(1));
  write(duplicate, bytes({ ...base, cases: array(base.cases).map((c, i) => i === 0 ? { ...object(c), expectedA: [['A']], expectedB: [['B']] } : c) }));
  await invoke(ports, results, 'K-X01-DUPLICATES', 'probe', ['probe', '--inventory', path.join(ports.directory, 'inventory.json'), '--probe-plan', duplicate, '--connection-env', 'X01_LEGACY', '--json'], 4,
    r => [fact('multiplicity-oracle', hasCode(r, 'PROBE_ORACLE_MISMATCH') && hasCheck(r, 'probe-a') && r.status === 'inconclusive')], env);
  const insufficient = path.join(ports.directory, 'probe-insufficient.json');
  write(insufficient, bytes({ version: 1, cases: [{ tableIndex: 0, contextA: { tenant: 'CANARY_CONTEXT_A' }, contextB: { tenant: 'CANARY_CONTEXT_B' }, expectedA: [], expectedB: [] }] }));
  await invoke(ports, results, 'K-X01-INSUFFICIENT', 'probe', ['probe', '--inventory', path.join(ports.directory, 'inventory.json'), '--probe-plan', insufficient, '--connection-env', 'X01_LEGACY', '--json'], 4,
    r => [fact('insufficient-no-read', r.status !== 'conformant' && !hasCheck(r, 'probe-a') && !hasCheck(r, 'probe-b') && !hasCheck(r, 'probe-missing'))], env);
  await invoke(ports, results, 'K-X01-INDEX-PRESENT', 'indexes', ['indexes', '--inventory', path.join(ports.directory, 'inventory.json'), '--connection-env', 'X01_LEGACY', '--json'], 0,
    r => [fact('index-leading', r.status === 'conformant' && hasCheck(r, 'catalog-indexes') && array(object(r.details).recommendations).length === 0
      && [0, 1].every(tableIndex => array(object(r.details).observations).some(v => { const o = object(v); return o.tableIndex === tableIndex && o.bindingIndex === 0 && o.valid === true && o.ready === true && o.live === true && o.leading === true && o.method === 'btree' && o.partial === false && o.expression === false; })))], env);
  for (const [caseId, wrong] of [['K-X01-MIXED-3', true], ['K-X01-MIXED-4', false]] as const) {
    const targets = [
      { command: 'doctor', inventoryPath: 'inventory.json', connectionEnv: 'X01_LEGACY' },
      ...(wrong ? [{ command: 'doctor', inventoryPath: 'inventory.json', connectionEnv: 'X01_WRONG' }] : []),
      { command: 'probe', inventoryPath: 'inventory.json', connectionEnv: 'X01_LEGACY', probePlanPath: 'probe-insufficient.json' },
    ];
    const file = path.join(ports.directory, caseId + '.json'); write(file, bytes({ version: 1, concurrency: 2, deadlineMs: 30000, targets }));
    await invoke(ports, results, caseId, 'batch', ['batch', '--batch', file, '--json'], wrong ? 3 : 4,
      r => [fact('batch-complete', completeBatch(r, wrong ? [0, 3, 4] : [0, 4]))], env);
  }
}
function completeBatch(r: Record<string, unknown>, exits: readonly number[]): boolean {
  const d = object(r.details), targets = array(d.targets);
  return d.stopReason === 'none' && d.cleanup === 'complete' && targets.length === exits.length && targets.every((v, i) => { const t = object(v); return t.targetIndex === i && t.state === 'completed' && t.exitCode === exits[i] && t.report !== null; });
}
/** Called while the already-owned legacy negative fixture is alive. */
export async function installedX01Negative(ports: X01Ports, results: X01Result[], kind: 'drift' | 'unknown', uri: string): Promise<void> {
  const env = { ...connectedEnv(ports), X01_NEGATIVE: uri }; ports.registerSecret(uri);
  if (kind === 'unknown') {
    const file = path.join(ports.directory, 'unknown-probe.json'); write(file, bytes(installedProbePlan(2)));
    await invoke(ports, results, 'K-X01-UNKNOWN', 'probe', ['probe', '--inventory', path.join(ports.directory, 'context-inventory.json'), '--probe-plan', file, '--connection-env', 'X01_NEGATIVE', '--json'], 4,
      r => [fact('unknown-no-read', ['unsupported', 'inconclusive'].includes(String(r.status)) && !hasCheck(r, 'probe-a') && !hasCheck(r, 'probe-b') && !hasCheck(r, 'probe-missing') && array(object(r.details).cases).every(v => !array(object(v).checksExecuted).some(c => ['probe-a', 'probe-b', 'probe-missing', 'probe-missing-after'].includes(String(c)))))], env);
    await invoke(ports, results, 'K-X01-INDEX-UNSUPPORTED', 'indexes', ['indexes', '--inventory', path.join(ports.directory, 'context-inventory.json'), '--connection-env', 'X01_NEGATIVE', '--json'], 4,
      r => [fact('index-unsupported', ['unsupported', 'inconclusive'].includes(String(r.status)) && array(object(r.details).recommendations).length === 0)], env);
  } else {
    const file = path.join(ports.directory, 'mixed-finding.json');
    write(file, bytes({ version: 1, concurrency: 2, deadlineMs: 30000, targets: [
      { command: 'doctor', inventoryPath: 'inventory.json', connectionEnv: 'X01_LEGACY' },
      { command: 'doctor', inventoryPath: 'inventory.json', connectionEnv: 'X01_NEGATIVE' },
    ] }));
    await invoke(ports, results, 'K-X01-MIXED-1', 'batch', ['batch', '--batch', file, '--json'], 1,
      r => [fact('batch-complete', completeBatch(r, [0, 1]))], env);
  }
}

export const deferredX01Ids = ['K-X01-MISSING-AFTER', 'K-X01-INDEX-ADVISORY', 'K-X01-INDEX-CUSTOM', 'K-X01-INDEX-PARTIAL', 'K-X01-INDEX-INCLUDE', 'K-X01-DEADLINE', 'K-X01-CANCEL', 'K-X01-CLEANUP'] as const;
export type DeferredX01Id = typeof deferredX01Ids[number];
export const supportedX01ScenarioIds = ['K-X01-INDEX-ADVISORY', 'K-X01-INDEX-CUSTOM', 'K-X01-INDEX-PARTIAL', 'K-X01-INDEX-INCLUDE', 'K-X01-DEADLINE', 'K-X01-CANCEL', 'K-X01-MISSING-AFTER', 'K-X01-CLEANUP'] as const;
export type SupportedX01ScenarioId = typeof supportedX01ScenarioIds[number];
/** Integration contract for the PG owner's FINAL closed cases. No arbitrary SQL,
 * admin handle, product injection or public fault ENV. The host owns and verifies
 * all provisioning, readiness, sessions and cleanup in its own finally. */
export interface X01ScenarioEvidence {
  readonly authenticated: boolean;
  readonly signalDelivered: boolean;
  readonly sessionsAbsent: boolean;
  readonly cleanupComplete: boolean;
  readonly protectedReads: number;
  readonly customFunctionCalls: number;
  readonly faultKind: 'none' | 'missing-after' | 'rollback-root-fail';
  readonly faultApplied: boolean;
  readonly rootRollbackAttempts: number;
}
export interface X01Scenario {
  readonly command: 'probe' | 'indexes' | 'batch';
  readonly argv: readonly string[];
  readonly environment: NodeJS.ProcessEnv;
  // The same existing capture gets the authenticated readiness promise; no second
  // spawn loop/supervisor. It is NOT the inert startup witness of story014.
  readonly authenticatedReady?: Promise<void>;
}
export type X01ScenarioHost = (id: SupportedX01ScenarioId, work: (scenario: X01Scenario) => Promise<Readonly<{ authenticatedSignalDelivered: boolean }>>) => Promise<X01ScenarioEvidence>;
/** Eight closed scenarios, including two protocol/wire faults on the installed
 * process. Injected rows are NOT physical RLS leakage; a product rollback error
 * is NOT a failed harness/container cleanup. Actual teardown remains mandatory. */
export async function installedX01Scenarios(ports: X01Ports, results: X01Result[], host: X01ScenarioHost): Promise<void> {
  for (const caseId of supportedX01ScenarioIds) {
    const actual: X01Result[] = [];
    let delivered = false, calls = 0;
    const evidence = await host(caseId, async scenario => {
      if (++calls !== 1 || caseId === 'K-X01-CANCEL' && scenario.authenticatedReady === undefined) return fail();
      const expectedCommand = caseId === 'K-X01-MISSING-AFTER' ? 'probe' : caseId.startsWith('K-X01-INDEX-') ? 'indexes' : 'batch';
      if (scenario.command !== expectedCommand || scenario.argv[0] !== expectedCommand || !scenario.argv.includes('--json')) return fail();
      // Register ephemeral endpoint/credential values before any output retention.
      for (const [key, value] of Object.entries(scenario.environment)) if (value && /^postgres(?:ql)?:\/\//u.test(value)) { ports.registerSecret(key); ports.registerSecret(value); const url = new URL(value); ports.registerSecret(decodeURIComponent(url.password)); }
      const environment = { ...ports.environment, ...scenario.environment };
      const scenarioPorts: X01Ports = { ...ports, invoke: async (id, argv, env) => {
        const captured = await ports.invoke(id, argv, env, caseId === 'K-X01-CANCEL' ? scenario.authenticatedReady : undefined);
        delivered = captured.authenticatedSignalDelivered; return captured;
      } };
      const exit = caseId === 'K-X01-MISSING-AFTER' ? 1 : caseId === 'K-X01-CLEANUP' ? 3 : caseId === 'K-X01-DEADLINE' ? 6 : caseId === 'K-X01-CANCEL' ? 5 : 0;
      await invoke(scenarioPorts, actual, caseId, scenario.command, scenario.argv, exit, r => {
        const d = object(r.details);
        if (caseId === 'K-X01-MISSING-AFTER') {
          const cases = array(d.cases), c = cases[0] === undefined ? null : object(cases[0]);
          return [fact('missing-after-leak', r.status === 'findings' && r.summary === 'Declared checks found drift or unsafe configuration.'
            && hasCode(r, 'PROBE_LEAK') && hasCheck(r, 'probe-preflight') && ['probe-missing', 'probe-a', 'probe-b', 'probe-missing-after'].every(check => hasCheck(r, check))
            && cases.length === 1 && c !== null && c.caseIndex === 0 && c.tableIndex === 0 && c.status === 'findings' && hasCode(c, 'PROBE_LEAK')
            && ['probe-missing', 'probe-a', 'probe-b', 'probe-missing-after'].every(check => hasCheck(c, check)))];
        }
        if (scenario.command === 'indexes') {
          const recommendations = array(d.recommendations), observations = array(d.observations);
          const advisory = recommendations.some(o => object(o).tableIndex === 0 && object(o).bindingIndex === 0 && object(o).code === 'REVIEW_LEADING_INDEX');
          if (caseId === 'K-X01-INDEX-ADVISORY') return [fact('index-advisory', r.status === 'conformant' && advisory)];
          if (caseId === 'K-X01-INDEX-CUSTOM') return [fact('index-custom', advisory && observations.some(o => object(o).method === 'other'))];
          if (caseId === 'K-X01-INDEX-PARTIAL') return [fact('index-partial', advisory && observations.some(o => object(o).partial === true))];
          return [fact('index-include', advisory && observations.some(o => object(o).leading === false))];
        }
        const targets = array(d.targets), first = targets[0], interrupted = targets.some(t => object(t).state === 'interrupted'), unstarted = targets.some(t => object(t).state === 'not-started');
        const priorFinding = first !== undefined && object(first).state === 'completed' && object(first).exitCode === 1 && hasCode(object(object(first).report), 'CATALOG_DRIFT');
        const common = targets.length >= 3 && priorFinding && interrupted && unstarted;
        if (caseId === 'K-X01-DEADLINE') return [fact('batch-deadline', common && d.stopReason === 'deadline' && d.cleanup === 'complete' && hasCode(r, 'DEADLINE_EXCEEDED'))];
        if (caseId === 'K-X01-CLEANUP') {
          const probe = targets[1] === undefined ? null : object(targets[1]), held = targets[2] === undefined ? null : object(targets[2]), queued = targets[3] === undefined ? null : object(targets[3]);
          const local = probe === null || probe.report === null ? null : object(probe.report);
          return [fact('batch-cleanup', common && targets.length === 4 && r.status === 'execution-error' && r.summary === 'Execution failed; no conformance result is available.'
            && d.stopReason === 'deadline' && d.cleanup === 'failed' && hasCode(r, 'CLEANUP_FAILED') && object(first).command === 'doctor'
            && probe !== null && probe.command === 'probe' && probe.state === 'completed' && probe.exitCode === 3 && local !== null && local.status === 'execution-error'
            && ['probe-missing', 'probe-a', 'probe-b', 'probe-missing-after'].every(check => hasCheck(local, check))
            && held !== null && held.command === 'doctor' && held.state === 'interrupted' && held.exitCode === 5
            && object(held.report).status === 'cancelled' && hasCode(object(held.report), 'CANCELLED')
            && queued !== null && queued.command === 'indexes' && queued.state === 'not-started' && queued.exitCode === null && queued.report === null)];
        }
        return [fact('batch-cancel', common && d.stopReason === 'cancelled' && d.cleanup === 'complete')];
      }, environment);
      return { authenticatedSignalDelivered: delivered };
    });
    if (calls !== 1 || actual.length !== 1 || actual[0] === undefined) return fail();
    const result = actual[0];
    if (result.observations.kind !== 'observed') return fail();
    const wireFault = caseId === 'K-X01-MISSING-AFTER' || caseId === 'K-X01-CLEANUP';
    const expectedKind = caseId === 'K-X01-MISSING-AFTER' ? 'missing-after' : caseId === 'K-X01-CLEANUP' ? 'rollback-root-fail' : 'none';
    const witnessMatched = evidence.faultKind === expectedKind && evidence.faultApplied === wireFault
      && evidence.signalDelivered === (caseId === 'K-X01-CANCEL')
      && Number.isSafeInteger(evidence.rootRollbackAttempts) && evidence.rootRollbackAttempts >= (wireFault ? 1 : 0);
    const assertions = [...result.observations.value.assertions,
      ...(caseId === 'K-X01-DEADLINE' || caseId === 'K-X01-CANCEL' || caseId === 'K-X01-CLEANUP' ? [fact('authenticated-stop', evidence.authenticated && (caseId !== 'K-X01-CANCEL' || delivered && evidence.signalDelivered))] : []),
      ...(wireFault ? [fact('wire-fault', witnessMatched)] : []),
      fact('sessions-absent', evidence.authenticated && evidence.sessionsAbsent && evidence.cleanupComplete && evidence.customFunctionCalls === 0
        && witnessMatched && evidence.protectedReads === (wireFault ? 4 : 0))];
    results.push({ ...result, outcome: result.outcome === 'PASS' && assertions.every(a => a.matched) ? 'PASS' : 'FAIL',
      observations: { kind: 'observed', value: { ...result.observations.value, host: evidence, assertions } } });
  }
}
