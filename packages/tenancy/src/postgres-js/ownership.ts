import type { Sql } from 'postgres';
import { TenancyError } from '../errors.js';
import type { TenancyErrorCode } from '../errors.js';
import { PostgresJsAdapterError, addReason } from './errors.js';

type State = 'constructing' | 'ready' | 'active' | 'quarantining' | 'faulted' | 'closed';
interface Claim { state: State; token: object | undefined }
const claims = new WeakMap<Sql, Claim>();
const counters = ['connections', 'opening', 'idle', 'leased', 'waiting'] as const;

/** Private fault ports, not a fake Sql and not public factory configuration. */
export interface OwnershipPorts {
  readonly close: () => Promise<void>;
  readonly stats: () => unknown;
}

function zeroStats(value: unknown): boolean {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const keys = Reflect.ownKeys(value);
  if (keys.length !== counters.length || keys.some(key => typeof key !== 'string' || !counters.includes(key as typeof counters[number]))) return false;
  const snapshot = counters.map(key => Reflect.get(value, key) as unknown);
  return snapshot.every(count => typeof count === 'number' && Number.isSafeInteger(count) && count === 0);
}

function refused(state: State): never {
  switch (state) {
    case 'active': throw new PostgresJsAdapterError('POSTGRES_JS_BUSY');
    case 'quarantining': throw new PostgresJsAdapterError('POSTGRES_JS_QUARANTINING');
    case 'closed': throw new PostgresJsAdapterError('POSTGRES_JS_CLOSED');
    default: throw new PostgresJsAdapterError('POSTGRES_JS_FAULTED');
  }
}

export function assertUnclaimed(sql: Sql): void {
  if (claims.has(sql)) throw new PostgresJsAdapterError('POSTGRES_JS_SQL_ALREADY_CLAIMED');
}

/** One identity claim; no callbacks between the final check and WeakMap.set. */
export function claimSql(sql: Sql, ports: OwnershipPorts, code: TenancyErrorCode) {
  assertUnclaimed(sql);
  try { if (!zeroStats(ports.stats())) throw new Error(); }
  catch { throw new TenancyError(code); }
  assertUnclaimed(sql);
  const claim: Claim = { state: 'constructing', token: undefined };
  claims.set(sql, claim);
  return createOwnership(claim, ports);
}

/** State machine extracted only for private port-level counterproofs. */
export function createOwnership(claim: Claim, ports: OwnershipPorts) {
  function requireToken(token: object): void {
    if (claim.token !== token) throw new PostgresJsAdapterError('POSTGRES_JS_FAULTED');
  }
  return Object.freeze({
    constructed(): void { if (claim.state !== 'constructing') refused(claim.state); claim.state = 'ready'; },
    constructionFailed(): void { claim.state = 'faulted'; claim.token = undefined; },
    admit(): object {
      if (claim.state !== 'ready') refused(claim.state);
      const token = Object.freeze({});
      claim.token = token;
      claim.state = 'active';
      return token;
    },
    assertActive(token: object): void {
      requireToken(token);
      if (claim.state !== 'active') throw new TenancyError('TENANT_SCOPE_CLOSED');
    },
    quarantine(token: object): void { requireToken(token); claim.state = 'quarantining'; },
    success(token: object): void {
      requireToken(token);
      if (claim.state !== 'active') refused(claim.state);
      claim.token = undefined;
      claim.state = 'ready';
    },
    async cleanup(token: object): Promise<readonly unknown[]> {
      requireToken(token);
      if (claim.state !== 'quarantining') refused(claim.state);
      const reasons: unknown[] = [];
      let closed = false;
      try { await ports.close(); closed = true; } catch (reason) { addReason(reasons, reason); }
      let zero = false;
      try { zero = zeroStats(ports.stats()); }
      catch (reason) { addReason(reasons, reason); }
      if (!zero) addReason(reasons, new PostgresJsAdapterError('POSTGRES_JS_CLEANUP_UNCONFIRMED'));
      claim.state = closed && zero ? 'ready' : 'faulted';
      claim.token = undefined;
      return Object.freeze(reasons);
    },
    async shutdown(): Promise<void> {
      if (claim.state === 'closed') return;
      if (claim.state !== 'ready') refused(claim.state);
      claim.state = 'closed';
    },
  });
}

export type Ownership = ReturnType<typeof createOwnership>;
