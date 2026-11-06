import { constants } from 'node:fs';
import { open } from 'node:fs/promises';
import { parseCliArgv } from './argv.js';
import type { CliCommand } from './argv.js';
import { runDoctor } from './doctor.js';
import { InventoryCleanupError, readInventoryAndClose } from './inventory-cleanup.js';
import { parseInventoryDocumentJson } from './inventory-v2.js';
import { formatCliHelp, formatCliOutput } from './output.js';
import type { CliCheck, CliFindingCode, CliOutput, CliStatus } from './output.js';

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
    // This is the sole environment lookup in application code. Never read PG*,
    // DATABASE_URL implicitly or .env; pg receives only the derived fixed subset.
    const connectionUri = process.env[parsed.args.connectionEnv];
    if (connectionUri === undefined || connectionUri.length === 0) return errorOutput('usage-error', 'ARGV_INVALID');
    return await runDoctor(inventory.inventory, connectionUri, json, signal);
  } catch {
    return signal?.aborted ? errorOutput('cancelled', 'CANCELLED')
      : errorOutput('execution-error', 'EXECUTION_FAILED');
  }
}
