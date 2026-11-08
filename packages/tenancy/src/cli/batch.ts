import { dirname, resolve } from 'node:path';
import { fileGuard, readLocalDocument } from './artifact-files.js';
import { exact, InputDocumentError, object, strictJson } from './artifacts.js';
import { connectionTarget, runDoctor } from './doctor.js';
import type { InventoryDocument } from './inventory-v2.js';
import { parseInventoryDocumentJson } from './inventory-v2.js';
import { runIndexes } from './indexes.js';
import { parseProbePlan, runProbe } from './probe.js';
import type { ProbePlan } from './probe.js';
import { emptyX01Details, formatCliOutput, formatX01Output } from './output.js';
import type { BatchTargetReport, CliOutput, X01Finding, X01Status } from './output.js';

interface PreparedTarget { readonly command: 'doctor' | 'probe' | 'indexes'; readonly inventory: InventoryDocument;
  readonly connectionEnv: string; readonly uri: string; readonly plan?: ProbePlan; }
export interface PreparedBatch { readonly concurrency: number; readonly deadlineMs: number; readonly targets: readonly PreparedTarget[]; }
type BatchStopReason = 'none' | 'deadline' | 'cancelled';
function pathValue(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.trim() === value && value.isWellFormed()
    && !/[\p{Cc}]/u.test(value) && !/[a-z][a-z0-9+.-]*:\/\//i.test(value)
    && !/(?:^|\s)(?:host|hostaddr|port|user|password|dbname|service)\s*=/i.test(value);
}
/** Load and validate EVERY referenced document before ANY secret lookup or connection. */
export async function prepareBatch(path: string, signal?: AbortSignal): Promise<PreparedBatch> {
  const document = await readLocalDocument(path, 2 * 1024 * 1024, false, signal);
  const input = strictJson(document.text);
  if (!object(input) || !exact(input, ['version', 'concurrency', 'deadlineMs', 'targets']) || input.version !== 1
    || typeof input.concurrency !== 'number' || !Number.isInteger(input.concurrency) || input.concurrency < 1 || input.concurrency > 4
    || typeof input.deadlineMs !== 'number' || !Number.isInteger(input.deadlineMs) || input.deadlineMs < 1000 || input.deadlineMs > 120000
    || !Array.isArray(input.targets) || input.targets.length < 1 || input.targets.length > 16) throw new InputDocumentError();
  const declarations: { command: 'doctor' | 'probe' | 'indexes'; inventoryPath: string; connectionEnv: string; probePlanPath?: string }[] = [];
  const used = new Set<string>();
  for (const target of input.targets) {
    if (!object(target) || (target.command !== 'doctor' && target.command !== 'probe' && target.command !== 'indexes')
      || !exact(target, target.command === 'probe' ? ['command', 'inventoryPath', 'connectionEnv', 'probePlanPath']
        : ['command', 'inventoryPath', 'connectionEnv']) || !pathValue(target.inventoryPath)
      || typeof target.connectionEnv !== 'string' || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(target.connectionEnv)
      || (target.command === 'probe' && !pathValue(target.probePlanPath))) throw new InputDocumentError();
    const inventoryPath = resolve(dirname(document.path), target.inventoryPath);
    const probePlanPath = target.command === 'probe' ? resolve(dirname(document.path), target.probePlanPath as string) : undefined;
    const identity = JSON.stringify([target.command, inventoryPath, probePlanPath ?? null, target.connectionEnv]);
    if (used.has(identity)) throw new InputDocumentError();
    used.add(identity);
    declarations.push({ command: target.command, inventoryPath, connectionEnv: target.connectionEnv,
      ...(probePlanPath === undefined ? {} : { probePlanPath }) });
  }
  let bytes = 0;
  const pending: Omit<PreparedTarget, 'uri'>[] = [];
  for (const target of declarations) {
    fileGuard(signal);
    const source = await readLocalDocument(target.inventoryPath, 2 * 1024 * 1024, false, signal);
    bytes += source.bytes;
    if (bytes > 16 * 1024 * 1024) throw new InputDocumentError();
    strictJson(source.text);
    const parsed = parseInventoryDocumentJson(source.text);
    if (!parsed.ok) throw new InputDocumentError();
    let plan: ProbePlan | undefined;
    if (target.probePlanPath !== undefined) {
      const secret = await readLocalDocument(target.probePlanPath, 2 * 1024 * 1024, true, signal);
      bytes += secret.bytes;
      if (bytes > 16 * 1024 * 1024) throw new InputDocumentError();
      plan = parseProbePlan(secret.text, parsed.inventory);
    }
    pending.push({ command: target.command, inventory: parsed.inventory, connectionEnv: target.connectionEnv,
      ...(plan === undefined ? {} : { plan }) });
  }
  const targets: PreparedTarget[] = [];
  for (const target of pending) {
    const uri = process.env[target.connectionEnv];
    if (uri === undefined || connectionTarget(uri) === null) throw new InputDocumentError('ARGV_INVALID');
    targets.push({ ...target, uri });
  }
  return { concurrency: input.concurrency, deadlineMs: input.deadlineMs, targets };
}
function outputReport(output: CliOutput): unknown {
  // Only a target formatter's JSON, never raw stdout from a process or server.
  return JSON.parse(output.stdout) as unknown;
}
function cleanupFailed(report: unknown): boolean {
  return object(report) && Array.isArray(report.findings) && report.findings.some((finding: unknown) =>
    object(finding) && finding.code === 'CLEANUP_FAILED');
}
export async function runBatch(batch: PreparedBatch, json: boolean, signal?: AbortSignal): Promise<CliOutput> {
  const targets: BatchTargetReport[] = batch.targets.map((target, targetIndex) => ({ targetIndex, command: target.command,
    state: 'not-started', exitCode: null, report: null }));
  const findings: X01Finding[] = [];
  const controller = new AbortController();
  let stopReason: BatchStopReason = 'none', next = 0, cleanup: 'complete' | 'failed' = 'complete';
  const terminalState = (): { stopReason: BatchStopReason; cleanup: 'complete' | 'failed' } => ({ stopReason, cleanup });
  const stop = (reason: 'deadline' | 'cancelled'): void => {
    // Human cancellation outranks an aggregate deadline, including during cleanup.
    if (reason === 'cancelled' || stopReason === 'none') stopReason = reason;
    controller.abort();
  };
  const abort = (): void => stop('cancelled');
  signal?.addEventListener('abort', abort, { once: true });
  if (signal?.aborted) abort();
  const deadline = setTimeout(() => stop('deadline'), batch.deadlineMs);
  const worker = async (): Promise<void> => {
    while (!controller.signal.aborted) {
      const index = next++;
      const prepared = batch.targets[index], target = targets[index];
      if (prepared === undefined || target === undefined) return;
      try {
        const lifecycle = { cleanupFailed: false };
        const output = prepared.command === 'doctor' ? await runDoctor(prepared.inventory, prepared.uri, true, controller.signal, lifecycle)
          : prepared.command === 'indexes' ? await runIndexes(prepared.inventory, prepared.uri, true, controller.signal)
          : prepared.plan === undefined ? undefined : await runProbe(prepared.inventory, prepared.plan, prepared.uri, true, controller.signal);
        if (output === undefined) throw new InputDocumentError();
        target.exitCode = output.exitCode; target.report = outputReport(output);
        target.state = controller.signal.aborted ? 'interrupted' : 'completed';
        if (lifecycle.cleanupFailed || cleanupFailed(target.report)) cleanup = 'failed';
      } catch {
        // A target implementation throwing is operational failure, not an erased or unstarted result.
        target.exitCode = 3; target.state = controller.signal.aborted ? 'interrupted' : 'completed';
        const scope = { schemas: prepared.inventory.schemas.length, tables: prepared.inventory.tables.length };
        const output = prepared.command === 'doctor' ? formatCliOutput({ command: 'doctor', status: 'execution-error', json: true, scope,
          reportVersion: prepared.inventory.version, checksExecuted: [prepared.inventory.version === 1 ? 'inventory-v1' : 'inventory-v2'],
          findings: [{ code: 'EXECUTION_FAILED' }], limitations: [] }) : formatX01Output({ command: prepared.command, status: 'execution-error',
          json: true, scope, checksExecuted: [], findings: [{ code: 'EXECUTION_FAILED' }], limitations: [], details: emptyX01Details(prepared.command) });
        target.report = outputReport(output); findings.push({ code: 'EXECUTION_FAILED', targetIndex: index });
      }
    }
  };
  try { await Promise.all(Array.from({ length: batch.concurrency }, () => worker())); }
  finally { clearTimeout(deadline); signal?.removeEventListener('abort', abort); }
  const terminal = terminalState();
  const completed = targets.filter(target => target.state === 'completed');
  let status: X01Status;
  if (terminal.cleanup === 'failed') { status = 'execution-error'; findings.push({ code: 'CLEANUP_FAILED' }); }
  else if (terminal.stopReason === 'cancelled') { status = 'cancelled'; findings.push({ code: 'CANCELLED' }); }
  else if (terminal.stopReason === 'deadline' && completed.length < targets.length) {
    status = completed.length > 0 ? 'partial' : 'execution-error'; findings.push({ code: 'DEADLINE_EXCEEDED' });
  } else status = targets.some(target => target.exitCode === 3 || target.exitCode === 2) ? 'execution-error'
    : targets.some(target => target.exitCode === 1) ? 'findings' : targets.some(target => target.exitCode === 4) ? 'inconclusive'
    : targets.some(target => target.exitCode === 5) ? 'cancelled' : 'conformant';
  // Root findings identify targets only. Local table/case findings stay local.
  for (const target of targets) {
    if (target.exitCode !== null && target.exitCode !== 0 && object(target.report) && Array.isArray(target.report.findings)) {
      for (const finding of target.report.findings) {
        if (object(finding) && typeof finding.code === 'string') findings.push({ code: finding.code as X01Finding['code'], targetIndex: target.targetIndex });
      }
    }
  }
  const scope = batch.targets.reduce((sum, target) => ({ schemas: sum.schemas + target.inventory.schemas.length,
    tables: sum.tables + target.inventory.tables.length }), { schemas: 0, tables: 0 });
  return formatX01Output({ command: 'batch', status, json, scope, checksExecuted: ['batch-dispatch'], findings,
    limitations: [], details: { targets, stopReason: terminal.stopReason, cleanup: terminal.cleanup } });
}
