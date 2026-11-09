import { constants } from 'node:fs';
import { open } from 'node:fs/promises';
import { isX01Command, parseCliArgv, recognizedX01Command } from './argv.js';
import type { CliArguments, X01Command } from './argv.js';
import type { CliCommand } from './argv.js';
import { connectionTarget, runDoctor } from './doctor.js';
import { InventoryCleanupError, readInventoryAndClose } from './inventory-cleanup.js';
import { parseInventoryDocumentJson } from './inventory-v2.js';
import { formatCliHelp, formatCliOutput } from './output.js';
import type { CliCheck, CliFindingCode, CliOutput, CliStatus } from './output.js';
import { emptyX01Details, formatX01Output } from './output.js';
import type { X01FindingCode } from './output.js';
import { InputDocumentError, runCheck, runInit, strictJson } from './artifacts.js';
import { LocalFileError, readLocalDocument } from './artifact-files.js';
import { parseProbePlan, runProbe } from './probe.js';
import { runIndexes } from './indexes.js';
import { prepareBatch, runBatch } from './batch.js';

const maxInventoryBytes = 2 * 1024 * 1024;

class InventoryFileError extends Error {
  constructor() { super('INVENTORY_FILE_INVALID'); }
}

/** Regular non-symlink JSON file only; bounded read, no config import/execution. */
async function inventoryText(path: string, signal?: AbortSignal): Promise<string> {
  const file = await open(path, constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW).catch((error: unknown) => {
    if (error instanceof Error && 'code' in error && typeof error.code === 'string'
      && ['ENOENT', 'ENOTDIR', 'ELOOP', 'ENAMETOOLONG'].includes(error.code)) throw new InventoryFileError();
    throw error;
  });
  return readInventoryAndClose(async () => {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size > maxInventoryBytes) throw new InventoryFileError();
    const buffer = Buffer.alloc(maxInventoryBytes + 1);
    let offset = 0;
    while (offset < buffer.length) {
      if (signal?.aborted) throw new Error('CLI_CANCELLED');
      const { bytesRead } = await file.read(buffer, offset, buffer.length - offset, null);
      if (bytesRead === 0) break;
      offset += bytesRead;
    }
    if (offset > maxInventoryBytes) throw new InventoryFileError();
    try { return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buffer.subarray(0, offset)); }
    catch { throw new InventoryFileError(); }
  }, () => file.close());
}

/** Private source entrypoint, without execution on import or package exports. */
export async function runCli(argv: readonly string[], signal?: AbortSignal): Promise<CliOutput> {
  const parsed = parseCliArgv(argv);
  const x01 = recognizedX01Command(argv);
  if (x01 !== undefined) {
    if (!parsed.ok) return x01Error(x01, argv.includes('--json'), 'usage-error', 'ARGV_INVALID', 0, 0, argv.includes('--dry-run'));
    if (parsed.kind === 'help') return formatCliHelp(parsed.command);
    if (isX01Command(parsed.args.command)) return runX01(parsed.args as Extract<CliArguments, { command: X01Command }>, signal);
  }
  let command: CliCommand | null = null;
  let json = argv.includes('--json');
  let schemas = 0, tables = 0;
  let reportVersion: 1 | 2 = 1;
  let checksExecuted: readonly CliCheck[] = [];
  const errorOutput = (status: CliStatus, code: CliFindingCode): CliOutput => formatCliOutput({
    command, status, json, scope: { schemas, tables }, checksExecuted,
    findings: [{ code }], limitations: [], reportVersion,
  });
  if (!parsed.ok) return errorOutput('usage-error', 'ARGV_INVALID');
  if (parsed.kind === 'help') return formatCliHelp(parsed.command);
  command = parsed.args.command;
  json = parsed.args.json;
  try {
    if (parsed.args.command !== 'inventory' && parsed.args.command !== 'doctor') return errorOutput('usage-error', 'ARGV_INVALID');
    if (signal?.aborted) return errorOutput('cancelled', 'CANCELLED');
    let source: string;
    try { source = await inventoryText(parsed.args.inventoryPath, signal); }
    catch (error: unknown) {
      if (error instanceof InventoryCleanupError) return errorOutput('execution-error', 'EXECUTION_FAILED');
      if (signal?.aborted) return errorOutput('cancelled', 'CANCELLED');
      return error instanceof InventoryFileError ? errorOutput('usage-error', 'INVENTORY_INVALID')
        : errorOutput('execution-error', 'EXECUTION_FAILED');
    }
    const inventory = parseInventoryDocumentJson(source);
    if (!inventory.ok) return errorOutput('usage-error', 'INVENTORY_INVALID');
    schemas = inventory.inventory.schemas.length;
    tables = inventory.inventory.tables.length;
    reportVersion = inventory.inventory.version;
    // Preserve V1's exact historical error projection, including its empty
    // checks list; a valid V2 stays schema2 even on cancellation/missing DSN.
    if (reportVersion === 2) checksExecuted = ['inventory-v2'];
    if (signal?.aborted) return errorOutput('cancelled', 'CANCELLED');
    if (parsed.args.command === 'inventory') return formatCliOutput({ command, status: 'conformant', json,
      scope: { schemas, tables }, checksExecuted: [reportVersion === 2 ? 'inventory-v2' : 'inventory-v1'],
      findings: [], limitations: [], reportVersion });
    // Legacy explicit environment selection. Never read PG*,
    // DATABASE_URL implicitly or .env; pg receives only the derived fixed subset.
    if (parsed.args.command !== 'doctor') return errorOutput('usage-error', 'ARGV_INVALID');
    const connectionUri = process.env[parsed.args.connectionEnv];
    if (connectionUri === undefined || connectionUri.length === 0) return errorOutput('usage-error', 'ARGV_INVALID');
    return await runDoctor(inventory.inventory, connectionUri, json, signal);
  } catch {
    return signal?.aborted ? errorOutput('cancelled', 'CANCELLED')
      : errorOutput('execution-error', 'EXECUTION_FAILED');
  }
}

function x01Error(command: X01Command, json: boolean, status: CliStatus, code: X01FindingCode,
  schemas = 0, tables = 0, dryRun = false): CliOutput {
  return formatX01Output({ command, json, status, scope: { schemas, tables }, checksExecuted: [],
    findings: [{ code }], limitations: [], details: emptyX01Details(command, dryRun) });
}
async function runX01(args: Extract<CliArguments, { command: X01Command }>, signal?: AbortSignal): Promise<CliOutput> {
  let schemas = 0, tables = 0;
  const dryRun = args.command === 'init' && args.dryRun;
  const error = (status: CliStatus, code: X01FindingCode): CliOutput => x01Error(args.command, args.json, status, code, schemas, tables, dryRun);
  try {
    if (signal?.aborted) return error('cancelled', 'CANCELLED');
    if (args.command === 'batch') return await runBatch(await prepareBatch(args.batchPath, signal), args.json, signal);
    const input = await readLocalDocument(args.inventoryPath, maxInventoryBytes, false, signal);
    strictJson(input.text);
    const parsed = parseInventoryDocumentJson(input.text);
    if (!parsed.ok) return error('usage-error', 'INVENTORY_INVALID');
    const inventory = parsed.inventory;
    schemas = inventory.schemas.length; tables = inventory.tables.length;
    if (signal?.aborted) return error('cancelled', 'CANCELLED');
    if (args.command === 'init') return await runInit(inventory, input, args.outDir, args.dryRun, args.overwrite, args.json, signal);
    if (args.command === 'check') return await runCheck(inventory, args.artifactsDir, args.json, signal);
    const plan = args.command === 'probe'
      ? parseProbePlan((await readLocalDocument(args.probePlanPath, maxInventoryBytes, true, signal)).text, inventory) : undefined;
    if (signal?.aborted) return error('cancelled', 'CANCELLED');
    if (args.command === 'probe' && plan !== undefined && !plan.sufficient) return await runProbe(inventory, plan, '', args.json, signal);
    // All argv/documents are validated before this explicit, sole-secret selection.
    const uri = process.env[args.connectionEnv];
    if (uri === undefined || connectionTarget(uri) === null) return error('usage-error', 'ARGV_INVALID');
    if (args.command === 'probe' && plan !== undefined) return await runProbe(inventory, plan, uri, args.json, signal);
    if (args.command === 'indexes') return await runIndexes(inventory, uri, args.json, signal);
    return error('usage-error', 'ARGV_INVALID');
  } catch (failure: unknown) {
    if (failure instanceof LocalFileError && failure.cleanupFailed) return error('execution-error', 'CLEANUP_FAILED');
    if (signal?.aborted) return error('cancelled', 'CANCELLED');
    if (failure instanceof InputDocumentError) return error('usage-error', failure.code);
    if (failure instanceof LocalFileError) return failure.kind === 'unsupported' ? error('unsupported', 'SURFACE_UNSUPPORTED')
      : failure.kind === 'usage' ? error('usage-error', 'INVENTORY_INVALID') : error('execution-error', 'EXECUTION_FAILED');
    return error('execution-error', 'EXECUTION_FAILED');
  }
}
