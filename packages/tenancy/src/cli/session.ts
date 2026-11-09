import { Socket } from 'node:net';
import type { Client, ClientConfig, QueryResult } from 'pg';
import { connectionTarget, inspectCatalog } from './doctor.js';
import { CatalogMetadataError } from './catalog.js';
import type { InventoryDocument } from './inventory-v2.js';
import type { CliCheck, CliFinding, CliLimitation, CliStatus, X01Check, X01Finding, X01Limitation } from './output.js';

export class SessionAckError extends Error { constructor() { super('CLI_ACK_INVALID'); } }
export interface ReadOnlySession {
  readonly client: Client;
  guard(): void;
  operation<T>(promise: Promise<T>): Promise<T>;
  metadata<T>(promise: Promise<T>): Promise<T>;
  ack(sql: string, command: string): Promise<void>;
  inspect(): Promise<CliStatus>;
}
export interface SessionResult<T> {
  readonly status: CliStatus; readonly value?: T; readonly checks: X01Check[];
  readonly findings: X01Finding[]; readonly limitations: X01Limitation[]; readonly cleanupFailed: boolean;
}
/** Private seam for product modules only. Not configuration, client injection or package export. */
export async function readOnlySession<T>(inventory: InventoryDocument, uri: string, signal: AbortSignal | undefined,
  work: (session: ReadOnlySession, checks: X01Check[], findings: X01Finding[]) => Promise<{ status: CliStatus; value: T }>): Promise<SessionResult<T>> {
  const checks: X01Check[] = [inventory.version === 2 ? 'inventory-v2' : 'inventory-v1'];
  const findings: X01Finding[] = [];
  const limitations: X01Limitation[] = [];
  let status: CliStatus = 'execution-error', value: T | undefined;
  const result = (cleanupFailed = false): SessionResult<T> => ({ status, ...(value === undefined ? {} : { value }), checks, findings, limitations, cleanupFailed });
  const target = connectionTarget(uri);
  if (target === null) { status = 'usage-error'; findings.push({ code: 'ARGV_INVALID' }); return result(); }
  if (signal?.aborted) { status = 'cancelled'; findings.push({ code: 'CANCELLED' }); return result(); }
  let driver: typeof import('pg');
  try { driver = await import('pg'); }
  catch { findings.push({ code: 'EXECUTION_FAILED' }); return result(); }
  const socket = new Socket();
  const closed = new Promise<void>(resolve => socket.once('close', () => resolve()));
  socket.on('error', () => {});
  const config: ClientConfig & { replication: string; binary: boolean } = {
    host: target.host, port: target.port, database: target.database, user: target.user,
    password: async () => target.password, ssl: target.tls ? { rejectUnauthorized: true } : false,
    sslnegotiation: 'postgres', options: '-c default_transaction_read_only=on -c client_encoding=UTF8', replication: 'false',
    client_encoding: 'UTF8', application_name: 'rls-drizzle-x01', fallback_application_name: 'rls-drizzle-x01',
    binary: false, pipeline: false, connectionTimeoutMillis: 5000, statement_timeout: 5000, lock_timeout: 2000,
    idle_in_transaction_session_timeout: 5000, query_timeout: 6000, keepAlive: true, stream: () => socket,
  };
  let client: Client;
  try { client = new driver.Client(config); }
  catch { socket.destroy(); await closed; findings.push({ code: 'EXECUTION_FAILED' }); return result(); }
  let ending: Promise<void> | undefined, stop: 'deadline' | 'cancelled' | undefined;
  let broken = false, cleanupFailed = false, begun = false, catalogPhase = false, operationalFailure = false;
  let rejectStop: (error: Error) => void = () => {};
  const stopped = new Promise<never>((_, reject) => { rejectStop = reject; });
  void stopped.catch(() => {});
  const pending = new Set<Promise<unknown>>();
  const endOnce = (): Promise<void> => ending ??= Promise.resolve().then(() => client.end());
  const interrupt = (reason: 'deadline' | 'cancelled'): void => {
    if (stop !== undefined) return;
    stop = reason; rejectStop(new Error('CLI_SESSION_INTERRUPTED'));
    socket.destroy(); void endOnce().catch(() => { cleanupFailed = true; });
  };
  const abort = (): void => interrupt('cancelled');
  const onError = (): void => { if (stop === undefined) broken = true; socket.destroy(); };
  client.on('error', onError);
  signal?.addEventListener('abort', abort, { once: true });
  const deadline = setTimeout(() => interrupt('deadline'), 15000);
  const guard = (): void => {
    if (signal?.aborted) interrupt('cancelled');
    if (stop !== undefined || broken) throw new Error('CLI_SESSION_INTERRUPTED');
  };
  const operation = async <R>(promise: Promise<R>): Promise<R> => {
    pending.add(promise);
    void promise.then(() => pending.delete(promise), () => pending.delete(promise));
    const output = await Promise.race([promise, stopped]); guard(); return output;
  };
  const metadata = async <R>(promise: Promise<R>): Promise<R> => {
    try { return await operation(promise); }
    catch (error: unknown) {
      if (error instanceof driver.DatabaseError && error.code === '42501') throw new CatalogMetadataError();
      throw error;
    }
  };
  const ack = async (sql: string, expected: string): Promise<void> => {
    guard(); const response: QueryResult = await operation(client.query(sql));
    if (response.command !== expected || response.rows.length !== 0) throw new SessionAckError();
  };
  const inspect = async (): Promise<CliStatus> => {
    const localFindings: CliFinding[] = [], localChecks: CliCheck[] = [], localLimitations = new Set<CliLimitation>();
    catalogPhase = true;
    try {
      const diagnosis = await inspectCatalog(client, inventory, guard, operation, localFindings, localChecks, localLimitations, true);
      return diagnosis.status;
    } catch (error: unknown) {
      if (error instanceof driver.DatabaseError && error.code === '42501') throw new CatalogMetadataError();
      throw error;
    } finally {
      findings.push(...localFindings);
      for (const check of localChecks) if (!checks.includes(check)) checks.push(check);
      for (const limitation of localLimitations) if (!limitations.includes(limitation)) limitations.push(limitation);
      catalogPhase = false;
    }
  };
  try {
    guard(); await operation(client.connect());
    // Mark lifecycle begun before ACK validation so malformed ACK still triggers root rollback.
    const begin = await operation(client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY'));
    begun = true;
    if (begin.command !== 'BEGIN' || begin.rows.length !== 0) throw new SessionAckError();
    await ack('SET LOCAL search_path = pg_catalog', 'SET');
    status = await inspect();
    if (status === 'conformant') {
      catalogPhase = false;
      const completed = await work({ client, guard, operation, metadata, ack, inspect }, checks, findings);
      value = completed.value; status = completed.status;
    }
    guard();
  } catch (error: unknown) {
    if (error instanceof SessionAckError) { operationalFailure = true; status = 'execution-error'; findings.push({ code: 'ACK_INVALID' }); }
    else if (stop === 'cancelled' || signal?.aborted) { status = 'cancelled'; findings.push({ code: 'CANCELLED' }); }
    else if (error instanceof CatalogMetadataError || (catalogPhase && error instanceof driver.DatabaseError && error.code === '42501')) {
      status = findings.some(item => item.code === 'CATALOG_DRIFT') ? 'findings' : 'inconclusive'; findings.push({ code: 'EVIDENCE_INSUFFICIENT' });
    } else { operationalFailure = true; status = 'execution-error'; findings.push({ code: 'EXECUTION_FAILED' }); }
  } finally {
    if (begun && stop === undefined && !broken) {
      try { await ack('ROLLBACK', 'ROLLBACK'); }
      catch { if (stop !== 'cancelled') cleanupFailed = true; }
    }
    const cleanupDeadline = setTimeout(() => { cleanupFailed = true; socket.destroy(); }, 2000);
    try { await endOnce(); }
    catch { cleanupFailed = true; socket.destroy(); }
    finally {
      await closed;
      await Promise.allSettled(pending);
      clearTimeout(cleanupDeadline); clearTimeout(deadline);
      signal?.removeEventListener('abort', abort); client.removeListener('error', onError);
    }
  }
  if (cleanupFailed || broken || stop === 'deadline' || operationalFailure) {
    status = 'execution-error';
    if (cleanupFailed || broken || stop === 'deadline') findings.push({ code: cleanupFailed ? 'CLEANUP_FAILED' : stop === 'deadline' ? 'DEADLINE_EXCEEDED' : 'EXECUTION_FAILED' });
  } else if (stop === 'cancelled' || signal?.aborted) { status = 'cancelled'; findings.push({ code: 'CANCELLED' }); }
  return result(cleanupFailed);
}
