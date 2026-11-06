// STAGED012: application fixture, never an authentication feature of the library.
import 'reflect-metadata';
import assert from 'node:assert/strict';
import { request, Server } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  BadRequestException, Catch, Controller, Get, HttpException, Inject, Module, Req,
  UnauthorizedException, UseGuards,
} from '@nestjs/common';
import type {
  ArgumentsHost, BeforeApplicationShutdown, CanActivate, ExceptionFilter,
  ExecutionContext, INestApplication,
} from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
// Static/public adapter import fails BEFORE the lane can acquire Docker if this
// future exact12.3.3 peer is missing. Never use Nest's default fatal loader.
import { ExpressAdapter } from '@nestjs/platform-express';
import { defineRelations, DrizzleQueryError, eq, sql } from 'drizzle-orm';
import { integer, pgSchema, primaryKey, text } from 'drizzle-orm/pg-core';
import { DatabaseError } from 'pg';
import type { Pool, PoolClient } from 'pg';
import { TenancyError } from '../../src/index.js';
import type { TenantAccessRequest, TenantAuthorizer } from '../../src/index.js';
import type { ContextDatabase, ContextDatabaseOptions, TenantDatabase, TenantDatabaseOptions } from '../../src/drizzle/index.js';
import { CONTEXT_DATABASE, TENANT_DATABASE, TenancyModule } from '../../src/nest/index.js';
import { ContextFixtureAuthorizer, fixtureContext } from './context-fixture.js';
import * as contextSchema from './context-test-schema.js';

const schema = pgSchema('Fixture Text');
export const parents = schema.table('parents', {
  tenantId: text('tenant_id').notNull(), id: integer('id').notNull(), value: text('value').notNull(),
}, table => [primaryKey({ columns: [table.tenantId, table.id] })]);
export const children = schema.table('children', {
  tenantId: text('tenant_id').notNull(), id: integer('id').notNull(),
  parentId: integer('parent_id').notNull(), value: text('value').notNull(),
}, table => [primaryKey({ columns: [table.tenantId, table.id] })]);
export const relations = defineRelations({ parents, children }, r => ({
  parents: { children: r.many.children({ from: [r.parents.tenantId, r.parents.id], to: [r.children.tenantId, r.children.parentId] }) },
  children: { parent: r.one.parents({ from: [r.children.tenantId, r.children.parentId], to: [r.parents.tenantId, r.parents.id], optional: false }) },
}));
export type AppDb = TenantDatabase<typeof relations>;
export type AppOptions = TenantDatabaseOptions<typeof relations>;
export const CANARY = 'CANARY_TOKEN CANARY_PRINCIPAL postgres://CANARY_DSN SELECT CANARY_SQL';
export const forbidden = /CANARY_(?:TOKEN|PRINCIPAL|DSN|SQL)|postgres(?:ql)?:\/\//i;
// Only public, typed Drizzle wrappers may lead to a native SQL error. Foreign
// causes and AggregateError remain opaque; neither messages nor code-shaped
// objects are SQLSTATE evidence. No recursion through arbitrary error graphs.
function nativeState(error: unknown): string | undefined {
  const seen = new Set<Error>();
  let current = error;
  for (let depth = 0; depth < 5; depth++) {
    if (!(current instanceof Error) || current instanceof AggregateError || seen.has(current)) return undefined;
    seen.add(current);
    if (current instanceof DatabaseError) return current.code;
    if (!(current instanceof DrizzleQueryError)) return undefined;
    current = current.cause;
  }
  return undefined;
}
export function redacted(error: unknown): boolean {
  if (!(error instanceof Error) || !error.message || /^(?:Fixture deadline:|FIXTURE_|UNEXPECTED_)/.test(error.message)) return false;
  if ('code' in error && ['ENOENT', 'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'EPIPE'].includes(String(error.code))) return false;
  const seen = new Set<object>();
  const safe = (value: unknown): boolean => {
    if (typeof value === 'string') return !forbidden.test(value);
    if (typeof value !== 'object' || value === null || seen.has(value)) return true;
    seen.add(value);
    if (value instanceof Error && (!safe(value.message) || !safe(value.stack))) return false;
    return Object.values(value).every(safe) && (!('cause' in value) || safe(value.cause));
  };
  return safe(error);
}
// Literal black-box error contract from FINAL012; no private class/testhook import.
const nestMessages = {
  TENANT_NEST_CONFIG_INVALID: 'Tenant Nest configuration is invalid.',
  TENANT_NEST_FACTORY_FAILED: 'Tenant Nest configuration factory failed.',
  TENANT_NEST_DUPLICATE_REGISTRATION: 'Tenant Nest configuration must be registered once per application.',
  TENANT_NEST_BINDING_INVALID: 'Tenant Nest registration cannot be bound.',
  TENANT_NEST_BOOTSTRAP_INCOMPLETE: 'Tenant Nest registration is incomplete at bootstrap.',
  TENANT_NEST_NOT_ACTIVE: 'Tenant Nest database is not active.',
  TENANT_NEST_CLOSED: 'Tenant Nest database is closed.',
} as const;
export function nestError(error: unknown, expected: keyof typeof nestMessages): boolean {
  return error instanceof Error && 'code' in error && error.code === expected
    && error.message === nestMessages[expected] && !('cause' in error) && redacted(error);
}
export function assertGate(db: AppDb, access: TenantAccessRequest, expected: 'TENANT_NEST_NOT_ACTIVE' | 'TENANT_NEST_CLOSED'): void {
  let workCalls = 0;
  assert.throws(() => {
    const unexpected = db.transaction(access, async () => { workCalls++; });
    void unexpected.catch(() => {}); // Observe a bad async refusal without accepting it.
  }, error => nestError(error, expected));
  assert.equal(workCalls, 0);
}
export function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(done => { resolve = done; });
  return { promise, resolve };
}
export async function bounded<T>(pending: Promise<T>, label: string, ms = 10_000): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try { return await Promise.race([pending, new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error(`Fixture deadline: ${label}`)), ms);
  })]); } finally { if (timer) clearTimeout(timer); }
}
export async function usingCleanup<T>(work: () => Promise<T>, cleanup: () => Promise<void>): Promise<T> {
  let outcome: { ok: true; value: T } | { ok: false; error: unknown };
  try { outcome = { ok: true, value: await work() }; }
  catch (error) { outcome = { ok: false, error }; }
  try { await cleanup(); }
  catch (error) {
    if (!outcome.ok) throw new AggregateError([outcome.error, error], 'Fixture work and cleanup failed');
    throw error;
  }
  if (!outcome.ok) throw outcome.error;
  return outcome.value;
}
export interface Row { tenantId: string; id: number; value: string; }
export interface Payload { rows: Row[]; tenant: string; pid: number; }
export interface WorkGate { entered: ReturnType<typeof deferred<void>>; release: ReturnType<typeof deferred<void>>; }
export type Slot = 'a' | 'b' | 'abort' | 'close';
type Action = 'read' | 'write' | 'erase' | 'cross' | 'rollback' | 'sql-error' | 'reject' | 'descendant' | 'slow' | 'peer';
type Trace = { phase: 'auth' | 'authorize' | 'acquire' | 'work' | 'sql-active' | 'settled'; tenant?: string };
type FixturePrincipal = Readonly<{ subject: 'fixture-a' | 'fixture-b' }>;
export type FaultAction = 'cross' | 'rollback' | 'sql-error' | 'reject';
interface FaultWitness {
  readonly action: FaultAction;
  readonly sentinel: Error;
  request: IncomingMessage | undefined;
  stage: 'armed' | 'entered' | 'cross-attempt' | 'written' | 'divide' | 'throw' | 'await-reject';
  inserted: boolean;
  sqlState: string | undefined;
  asyncAwaited: boolean;
  observedError: unknown;
  callbackObserved: boolean;
  transactionObserved: boolean;
  boundaryObserved: boolean;
}
const SQL_ACTIVE = 'NEST012_SQL_ACTIVE';

export class HttpState {
  httpQuiescent = true; // False throughout bootstrap/listener lifetime, including partial setup.
  private readonly faults = new Map<string, FaultWitness>();
  private readonly requestFaults = new WeakMap<IncomingMessage, FaultWitness>();
  private faultSequence = 0;
  armFault(action: FaultAction): string {
    const ticket = `fault-${++this.faultSequence}`;
    this.faults.set(ticket, { action, sentinel: new Error(CANARY), request: undefined,
      stage: 'armed', inserted: false, sqlState: undefined, asyncAwaited: false, observedError: undefined,
      callbackObserved: false, transactionObserved: false, boundaryObserved: false });
    return ticket;
  }
  enterFault(req: IncomingMessage, action: Action): FaultWitness | undefined {
    if (action !== 'cross' && action !== 'rollback' && action !== 'sql-error' && action !== 'reject') return undefined;
    const ticket = header(req, 'x-fault-ticket');
    const witness = ticket === undefined ? undefined : this.faults.get(ticket);
    assert(witness && witness.action === action && witness.request === undefined, 'FIXTURE_FAULT_REQUEST');
    witness.request = req; witness.stage = 'entered'; this.requestFaults.set(req, witness);
    return witness;
  }
  private matches(witness: FaultWitness, error: unknown): boolean {
    if (witness.action === 'cross') return witness.stage === 'cross-attempt' && nativeState(error) === '42501';
    if (witness.action === 'sql-error') return witness.inserted && witness.stage === 'divide' && nativeState(error) === '22012';
    return witness.inserted && error === witness.sentinel && (witness.action === 'rollback'
      ? witness.stage === 'throw' : witness.stage === 'await-reject' && witness.asyncAwaited);
  }
  observeCallback(witness: FaultWitness, error: unknown): void {
    witness.sqlState = nativeState(error); witness.callbackObserved = this.matches(witness, error);
    if (witness.callbackObserved) witness.observedError = error;
  }
  observeTransaction(witness: FaultWitness | undefined, error: unknown): void {
    if (witness) witness.transactionObserved = witness.callbackObserved && error === witness.observedError && this.matches(witness, error);
  }
  observeBoundary(req: IncomingMessage, error: unknown): void {
    const witness = this.requestFaults.get(req);
    if (witness) witness.boundaryObserved = witness.transactionObserved && error === witness.observedError && this.matches(witness, error);
  }
  assertFault(ticket: string, action: FaultAction): void {
    const witness = this.faults.get(ticket);
    // Booleans/static messages only: never expose the retained sentinel/SQL error.
    assert(witness && witness.action === action && witness.request !== undefined, 'FIXTURE_FAULT_NOT_REACHED');
    assert(witness.callbackObserved && witness.transactionObserved && witness.boundaryObserved, 'FIXTURE_FAULT_CAUSE');
    assert(witness.inserted === (action !== 'cross'), 'FIXTURE_FAULT_WRITE');
    assert(witness.sqlState === (action === 'cross' ? '42501' : action === 'sql-error' ? '22012' : undefined), 'FIXTURE_FAULT_SQLSTATE');
    assert(witness.asyncAwaited === (action === 'reject'), 'FIXTURE_FAULT_ASYNC');
    this.faults.delete(ticket);
  }
  readonly trace: Trace[] = [];
  readonly requests = new WeakMap<IncomingMessage, TenantAccessRequest>();
  readonly active = new Set<Promise<unknown>>();
  readonly gates = new Map<Slot, WorkGate>();
  readonly shutdownEntered = deferred<void>();
  readonly authorizeEntered = deferred<void>();
  readonly descendantStart = deferred<void>();
  readonly descendantOutcome = deferred<string>();
  readonly sqlActive = deferred<void>();
  sqlFinished = false;
  sqlState: string | undefined;
  peer: { db: AppDb; access: TenantAccessRequest } | undefined;
  peerRows: Row[] | undefined;
  peerTenant: string | undefined;
  readonly principalA = Object.freeze({ subject: 'fixture-a' });
  readonly principalB = Object.freeze({ subject: 'fixture-b' });
  readonly credentials = new Map<string, FixturePrincipal>([
    ['fixture-valid-a', this.principalA], ['fixture-valid-b', this.principalB],
  ]);
  readonly memberships = new Map<object, ReadonlySet<string>>([
    [this.principalA, new Set(['A'])], [this.principalB, new Set(['B'])],
  ]);
  authorizations = 0;
  works = 0;
  acquires = 0;
  releases = 0;
  settled = 0;
  allowedHost = '';
  authorizeGate: Promise<void> | undefined;
  authorizerFailure: unknown;
  readonly authorizer: TenantAuthorizer = { authorize: async access => {
    this.authorizations++;
    this.trace.push({ phase: 'authorize' });
    this.authorizeEntered.resolve();
    if (this.authorizeGate) await this.authorizeGate;
    if (this.authorizerFailure !== undefined) throw this.authorizerFailure;
    const principal = access.principal;
    if (typeof principal !== 'object' || principal === null) return null;
    const tenant = access.tenantId === 'alpha' ? 'A' : access.tenantId === 'beta' ? 'B' : access.tenantId;
    if (!this.memberships.get(principal)?.has(tenant)) return null;
    return { tenantId: tenant };
  } };
  constructor(readonly run: string) { assert.match(run, /^[a-f0-9]{32}$/); }
  options(pool: Pool): AppOptions {
    return { pool, relations, authorizer: this.authorizer, tenantIdType: 'text', settingKey: 'app.tenant_id' };
  }
  gate(slot: Slot): WorkGate {
    const existing = this.gates.get(slot);
    if (existing) return existing;
    const gate = { entered: deferred<void>(), release: deferred<void>() };
    this.gates.set(slot, gate); return gate;
  }
  unblock(): void {
    for (const gate of this.gates.values()) gate.release.resolve();
    this.descendantStart.resolve();
  }
  track<T>(pending: Promise<T>): Promise<T> {
    this.active.add(pending);
    const settled = () => { this.active.delete(pending); this.settled++; this.trace.push({ phase: 'settled' }); };
    void pending.then(settled, settled); // Both branches observed immediately; no detached .finally rejection.
    return pending;
  }
  async drain(): Promise<void> {
    while (this.active.size) await bounded(Promise.allSettled(this.active), 'server transaction settlement');
  }
}

function header(req: IncomingMessage, wanted: string): string | undefined {
  const values: string[] = [];
  for (let i = 0; i < req.rawHeaders.length; i += 2) {
    if (req.rawHeaders[i]?.toLowerCase() === wanted) {
      const value = req.rawHeaders[i + 1]; if (value !== undefined) values.push(value);
    }
  }
  if (values.length > 1 || values.some(value => value.includes(','))) throw new BadRequestException();
  return values[0];
}
function access(req: IncomingMessage, state: HttpState): TenantAccessRequest {
  const authenticated = state.requests.get(req);
  if (!authenticated) throw new UnauthorizedException();
  return authenticated;
}
const STATE = Symbol('HTTP012_FIXTURE_STATE'); // Application-only token, not a library export.
class FixtureGuard implements CanActivate {
  constructor(private readonly state: HttpState) {}
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<IncomingMessage>();
    if (header(req, 'host') !== this.state.allowedHost || /%|\\/.test(req.url ?? '')) throw new BadRequestException();
    const authorization = header(req, 'authorization');
    const token = authorization?.match(/^Bearer ([A-Za-z0-9-]+)$/)?.[1];
    const principal = token ? this.state.credentials.get(token) : undefined;
    if (!principal) throw new UnauthorizedException();
    const claimed = header(req, 'x-tenant');
    if (!claimed || !['A', 'B', 'alpha', 'beta'].includes(claimed)) throw new BadRequestException();
    this.state.requests.set(req, Object.freeze({ tenantId: claimed, principal }));
    this.state.trace.push({ phase: 'auth' });
    return true;
  }
}
Inject(STATE)(FixtureGuard, undefined, 0);

class SafeErrorBoundary implements ExceptionFilter {
  constructor(private readonly state: HttpState) {}
  catch(error: unknown, host: ArgumentsHost): void {
    this.state.observeBoundary(host.switchToHttp().getRequest<IncomingMessage>(), error);
    const response = host.switchToHttp().getResponse<ServerResponse>();
    const status = error instanceof HttpException ? error.getStatus()
      : error instanceof TenancyError && ['TENANT_ACCESS_DENIED', 'TENANT_ACCESS_REQUIRED'].includes(error.code) ? 403 : 500;
    if (!response.destroyed && !response.writableEnded) {
      response.writeHead(status, { 'content-type': 'application/json' });
      response.end(JSON.stringify({ error: 'REQUEST_FAILED' }));
    }
  }
}
Catch()(SafeErrorBoundary);

class DataController {
  constructor(private readonly db: AppDb, private readonly state: HttpState) {}
  rows(req: IncomingMessage) { return this.execute(req, 'read'); }
  write(req: IncomingMessage) { return this.execute(req, 'write'); }
  erase(req: IncomingMessage) { return this.execute(req, 'erase'); }
  cross(req: IncomingMessage) { return this.execute(req, 'cross'); }
  rollback(req: IncomingMessage) { return this.execute(req, 'rollback'); }
  sqlError(req: IncomingMessage) { return this.execute(req, 'sql-error'); }
  reject(req: IncomingMessage) { return this.execute(req, 'reject'); }
  descendant(req: IncomingMessage) { return this.execute(req, 'descendant'); }
  slow(req: IncomingMessage) { return this.execute(req, 'slow'); }
  peer(req: IncomingMessage) { return this.execute(req, 'peer'); }
  private execute(req: IncomingMessage, action: Action): Promise<Payload> {
    const allowed = access(req, this.state);
    const witness = this.state.enterFault(req, action);
    const pending = this.db.transaction(allowed, async (tx, tenant) => {
      this.state.works++; this.state.trace.push({ phase: 'work', tenant: tenant.tenantId });
      const identity = await tx.db.execute<{ tenant: string; pid: number }>(
        sql`select current_setting('app.tenant_id', true) as tenant, pg_backend_pid() as pid`, 'objects');
      const current = identity[0];
      if (!current || current.tenant !== tenant.tenantId || !Number.isSafeInteger(current.pid)) throw new Error('FIXTURE_IDENTITY');
      try {
        if (action === 'cross') {
          assert(witness, 'FIXTURE_FAULT_MISSING'); witness.stage = 'cross-attempt';
          await tx.db.insert(parents).values({ tenantId: 'B', id: 41, value: `${this.state.run}_http_temp` }).returning();
          throw new Error('UNEXPECTED_CROSS_WRITE');
        }
        if (['write', 'rollback', 'sql-error', 'reject'].includes(action)) {
          const inserted = await tx.db.insert(parents).values({ tenantId: tenant.tenantId,
            id: 41, value: `${this.state.run}_http_temp` }).returning();
          // Literal expected tuple, not derived from response/RETURNING payload.
          assert.deepEqual(inserted, [{ tenantId: 'A', id: 41, value: `${this.state.run}_http_temp` }]);
          if (witness) { witness.inserted = true; witness.stage = 'written'; }
        }
        if (action === 'rollback') {
          assert(witness, 'FIXTURE_FAULT_MISSING'); witness.stage = 'throw'; throw witness.sentinel;
        }
        if (action === 'reject') {
          assert(witness, 'FIXTURE_FAULT_MISSING'); witness.stage = 'await-reject';
          // Microtask rejection is awaited, and the exact private error identity
          // must survive callback, transaction and HTTP error boundary.
          await Promise.resolve().then(() => { witness.asyncAwaited = true; throw witness.sentinel; });
          throw new Error('UNEXPECTED_REJECT_SUCCESS');
        }
        if (action === 'sql-error') {
          assert(witness, 'FIXTURE_FAULT_MISSING'); witness.stage = 'divide';
          await tx.db.execute(sql`select 1 / 0`, 'objects');
          throw new Error('UNEXPECTED_DIVIDE_SUCCESS');
        }
      } catch (error) {
        if (witness) this.state.observeCallback(witness, error);
        throw error;
      }
      if (action === 'erase') await tx.db.delete(parents).where(eq(parents.id, 41));
      if (action === 'slow') {
        try {
          await tx.db.execute(sql`DO $nest012$ BEGIN RAISE NOTICE 'NEST012_SQL_ACTIVE'; PERFORM pg_catalog.pg_sleep(30); END $nest012$;`, 'objects');
          this.state.sqlState = 'UNEXPECTED_SUCCESS';
        } catch (error) {
          this.state.sqlState = nativeState(error) === '57014' ? '57014' : 'UNEXPECTED_ERROR';
          throw error;
        } finally { this.state.sqlFinished = true; }
      }
      if (action === 'descendant') {
        const follow = this.state.descendantStart.promise.then(async () => {
          try { await this.db.transaction(allowed, async () => { this.state.works++; }); return 'UNEXPECTED_SUCCESS'; }
          catch (error) { return error instanceof TenancyError ? error.code : 'UNEXPECTED_ERROR'; }
        });
        void follow.then(result => this.state.descendantOutcome.resolve(result));
        this.state.track(follow);
      }
      if (action === 'peer') {
        const peer = this.state.peer; if (!peer) throw new Error('FIXTURE_PEER_MISSING');
        // Different application/executor, invoked INSIDE A's native transaction.
        // A shared hidden ALS would wrongly classify this as same-executor reentry.
        const other = await peer.db.transaction(peer.access, async (native, metadata) => ({
          rows: await native.db.select().from(parents).orderBy(parents.id), tenant: metadata.tenantId,
        }));
        this.state.peerRows = other.rows; this.state.peerTenant = other.tenant;
      }
      const rows = await tx.db.select().from(parents).orderBy(parents.id);
      const requestedSlot = header(req, 'x-work-slot');
      if (requestedSlot !== undefined) {
        if (!['a', 'b', 'abort', 'close'].includes(requestedSlot)) throw new BadRequestException();
        const gate = [...this.state.gates.entries()].find(([key]) => key === requestedSlot)?.[1];
        if (!gate) throw new Error('FIXTURE_GATE_MISSING');
        gate.entered.resolve(); await bounded(gate.release.promise, 'work gate');
      }
      return { rows, tenant: tenant.tenantId, pid: current.pid };
    });
    return this.state.track(pending.catch(error => {
      this.state.observeTransaction(witness, error); throw error;
    }));
  }
}
Inject(TENANT_DATABASE)(DataController, undefined, 0);
Inject(STATE)(DataController, undefined, 1);
Controller()(DataController); UseGuards(FixtureGuard)(DataController);
for (const [key, route] of [
  ['rows', 'rows'], ['write', 'write'], ['erase', 'erase'], ['cross', 'cross'],
  ['rollback', 'rollback'], ['sqlError', 'sql-error'], ['reject', 'reject'], ['descendant', 'descendant'],
  ['slow', 'slow'],
  ['peer', 'peer'],
] as const) {
  const descriptor = Object.getOwnPropertyDescriptor(DataController.prototype, key);
  if (!descriptor) throw new Error('FIXTURE_ROUTE_MISSING');
  Get(route)(DataController.prototype, key, descriptor); Req()(DataController.prototype, key, 0);
}
class PublicController {
  constructor(private readonly db: AppDb, private readonly state: HttpState) {}
  public() { return { public: true }; }
  protectedAttempt() {
    return this.state.track(this.db.transaction({ tenantId: 'A', principal: undefined }, async () => {
      this.state.works++; return { unexpected: true };
    }));
  }
}
Inject(TENANT_DATABASE)(PublicController, undefined, 0); Inject(STATE)(PublicController, undefined, 1);
Controller('public')(PublicController);
for (const [key, route] of [['public', ''], ['protectedAttempt', 'protected']] as const) {
  const descriptor = Object.getOwnPropertyDescriptor(PublicController.prototype, key);
  if (!descriptor) throw new Error('FIXTURE_PUBLIC_ROUTE_MISSING');
  Get(route)(PublicController.prototype, key, descriptor);
}

export async function bootHttp(pool: Pool, state: HttpState) {
  class ShutdownBoundary implements BeforeApplicationShutdown {
    beforeApplicationShutdown(): void { state.shutdownEntered.resolve(); }
  }
  class FixtureApp {}
  Module({ imports: [TenancyModule.forRoot(state.options(pool))],
    providers: [{ provide: STATE, useValue: state }, FixtureGuard, ShutdownBoundary],
    controllers: [DataController, PublicController] })(FixtureApp);
  let app: INestApplication | undefined;
  let listenSettled = true;
  const adapter = new ExpressAdapter();
  const onAcquire = () => { state.acquires++; state.trace.push({ phase: 'acquire' }); };
  const onRelease = () => { state.releases++; };
  const noticed = new Set<PoolClient>();
  const notice = (message: unknown) => {
    if (typeof message === 'object' && message !== null && 'message' in message && message.message === SQL_ACTIVE) {
      state.trace.push({ phase: 'sql-active' }); state.sqlActive.resolve();
    }
  };
  const connect = (client: PoolClient) => { noticed.add(client); client.on('notice', notice); };
  const detach = () => {
    pool.off('acquire', onAcquire); pool.off('release', onRelease); pool.off('connect', connect);
    for (const client of noticed) client.off('notice', notice);
  };
  pool.on('acquire', onAcquire); pool.on('release', onRelease);
  pool.on('connect', connect);
  try {
    state.httpQuiescent = false;
    app = await NestFactory.create(FixtureApp, adapter, { logger: false, abortOnError: false });
    app.useGlobalFilters(new SafeErrorBoundary(state));
    const listening = app.listen(0, '127.0.0.1');
    listenSettled = false;
    void listening.then(() => { listenSettled = true; }, () => { listenSettled = true; });
    await bounded(listening, 'HTTP listen');
    const url = new URL(await app.getUrl());
    assert.equal(url.hostname, '127.0.0.1'); assert(Number(url.port) > 0);
    state.allowedHost = url.host;
    const application = app;
    const server: unknown = application.getHttpServer();
    assert(server instanceof Server, 'FIXTURE_HTTP_SERVER_TYPE');
    const listenerClosed = new Promise<void>(resolve => { server.once('close', resolve); });
    const confirmClosed = async (): Promise<void> => {
      await bounded(listenerClosed, 'public HTTP server close event');
      assert.equal(server.listening, false); assert.equal(server.address(), null);
      state.httpQuiescent = true;
    };
    let closing: Promise<void> | undefined;
    return { url, db: application.get<AppDb>(TENANT_DATABASE),
      close(): Promise<void> {
        closing ??= application.close().then(confirmClosed); return closing;
      },
      assertListenerClosed: confirmClosed,
      detach };
  } catch (primary) {
    const cleanup: unknown[] = [];
    if (app) try { await bounded(app.close(), 'partial HTTP close'); } catch (error) { cleanup.push(error); }
    // create() may reject before it returns an app reference. Retain the public
    // adapter ourselves: close a listening partial server, or establish that its
    // never-started server has no listener. No Nest/socket internals or fake app.
    try {
      const partial: unknown = adapter.getHttpServer();
      if (partial !== undefined && partial !== null) {
        assert(partial instanceof Server, 'FIXTURE_PARTIAL_HTTP_SERVER_TYPE');
        if (partial.listening) await bounded(Promise.resolve(adapter.close()), 'partial adapter close');
        assert.equal(partial.listening, false); assert.equal(partial.address(), null);
      }
      // A deadline never cancels listen(). A still-pending continuation may bind
      // later, so it must block Docker teardown even if the server is closed now.
      if (!listenSettled) cleanup.push(new Error('FIXTURE_LISTEN_RESIDUAL'));
      if (cleanup.length === 0) state.httpQuiescent = true;
    } catch (error) { cleanup.push(error); }
    detach();
    if (cleanup.length) throw new AggregateError([primary, ...cleanup], 'HTTP fixture setup and cleanup failed');
    throw primary;
  }
}

export interface HttpReply { status: number; body: string; }
export function http(url: URL, route: string, headers: readonly string[], signal?: AbortSignal): Promise<HttpReply> {
  assert.equal(url.hostname, '127.0.0.1');
  return new Promise((resolve, reject) => {
    let outcome: { ok: true; value: HttpReply } | { ok: false; error: unknown } | undefined;
    const client = request({ hostname: url.hostname, port: url.port, path: route, method: 'GET',
      headers: ['Host', url.host, ...headers], ...(signal ? { signal } : {}), agent: false }, response => {
      let body = '';
      response.setEncoding('utf8'); response.on('data', chunk => {
        body += String(chunk); if (body.length > 65_536) client.destroy(new Error('FIXTURE_OUTPUT_LIMIT'));
      });
      response.on('error', error => { outcome = { ok: false, error }; });
      response.on('end', () => { outcome ??= { ok: true, value: { status: response.statusCode ?? 0, body } }; });
    });
    client.on('error', error => { outcome = { ok: false, error }; });
    // Settlement includes the public request close event, not just response end
    // or error. Every caller therefore awaits its client/socket lifecycle too.
    client.once('close', () => {
      if (!outcome) reject(new Error('FIXTURE_HTTP_PREMATURE_CLOSE'));
      else if (outcome.ok) resolve(outcome.value);
      else reject(outcome.error);
    });
    client.setTimeout(10_000, () => client.destroy(new Error('FIXTURE_HTTP_DEADLINE'))); client.end();
  });
}
export function credentials(tenant: 'A' | 'B', claim: string = tenant): string[] {
  return ['Authorization', tenant === 'A' ? 'Bearer fixture-valid-a' : 'Bearer fixture-valid-b', 'X-Tenant', claim];
}
export function payload(reply: HttpReply): Payload {
  assert.equal(reply.status, 200); assert.equal(forbidden.test(reply.body), false);
  const value: unknown = JSON.parse(reply.body);
  if (typeof value !== 'object' || value === null || !('rows' in value) || !Array.isArray(value.rows)
    || !('tenant' in value) || typeof value.tenant !== 'string' || !('pid' in value) || typeof value.pid !== 'number') throw new Error('FIXTURE_RESPONSE_SHAPE');
  const rows: Row[] = [];
  for (const item of value.rows) {
    const row: unknown = item;
    if (typeof row !== 'object' || row === null || !('tenantId' in row) || typeof row.tenantId !== 'string'
      || !('id' in row) || typeof row.id !== 'number' || !('value' in row) || typeof row.value !== 'string') throw new Error('FIXTURE_ROW_SHAPE');
    rows.push({ tenantId: row.tenantId, id: row.id, value: row.value });
  }
  return { rows, tenant: value.tenant, pid: value.pid };
}

type ContextHttpDb = ContextDatabase<typeof contextSchema.contextRelations, typeof fixtureContext.dimensions, typeof fixtureContext.profiles>;
export function contextHttpState() {
  return { authority: new ContextFixtureAuthorizer(), trace: [] as string[], acquires: 0, works: 0,
    entered: deferred<void>(), authorizationGate: undefined as Promise<void> | undefined,
    pending: new Set<Promise<unknown>>(), quiescent: true };
}
export async function bootContextHttp(pool: Pool, state: ReturnType<typeof contextHttpState>, mode: 'sync' | 'async') {
  const principals = new WeakMap<IncomingMessage, object>();
  class ContextGuard implements CanActivate {
    canActivate(context: ExecutionContext): boolean {
      const req = context.switchToHttp().getRequest<IncomingMessage>();
      const credential = header(req, 'authorization');
      const principal = credential === 'Bearer fixture-valid-a' ? state.authority.principalA
        : credential === 'Bearer fixture-valid-b' ? state.authority.principalB : undefined;
      if (!principal) throw new UnauthorizedException();
      principals.set(req, principal); state.trace.push('auth'); return true;
    }
  }
  class ContextBoundary implements ExceptionFilter {
    catch(error: unknown, host: ArgumentsHost): void {
      const response = host.switchToHttp().getResponse<ServerResponse>();
      const status = error instanceof HttpException ? error.getStatus()
        : error instanceof TenancyError && ['CONTEXT_ACCESS_DENIED', 'CONTEXT_ACCESS_REQUIRED', 'CONTEXT_EMPTY_DENIED'].includes(error.code) ? 403 : 500;
      response.writeHead(status, { 'content-type': 'application/json' }); response.end(JSON.stringify({ error: 'REQUEST_FAILED' }));
    }
  }
  Catch()(ContextBoundary);
  class ContextController {
    constructor(readonly db: ContextHttpDb) {}
    accounts(req: IncomingMessage) { return this.execute(req, 'accounts_subject'); }
    identity(req: IncomingMessage) { return this.execute(req, 'identity'); }
    optional(req: IncomingMessage) { return this.execute(req, 'optional_allow'); }
    private execute(req: IncomingMessage, profile: 'accounts_subject' | 'identity' | 'optional_allow') {
      const principal = principals.get(req); if (!principal) throw new UnauthorizedException();
      const organization = header(req, 'x-organization'), account = header(req, 'x-account'), claimedProfile = header(req, 'x-profile');
      const candidates = { ...(organization === undefined ? {} : { organization }),
        ...(account === undefined ? {} : { accounts: account === 'none' ? [] : [account] }),
        ...(claimedProfile === undefined ? {} : { profile: claimedProfile }) };
      const operation = this.db.transaction({ profile, principal, candidates }, async tx => {
        state.works++; state.trace.push('work');
        const rows = profile === 'accounts_subject' ? await tx.db.select({ id: contextSchema.accounts.id }).from(contextSchema.accounts)
          : await tx.db.select({ id: contextSchema.identities.id }).from(contextSchema.identities);
        state.trace.push('sql');
        const pid = (await tx.db.execute<{ pid: number }>(sql`SELECT pg_backend_pid() AS pid`, 'objects'))[0]!.pid;
        return { profile, rows, pid };
      });
      state.pending.add(operation); void operation.then(() => state.pending.delete(operation), () => state.pending.delete(operation));
      return operation;
    }
  }
  Inject(CONTEXT_DATABASE)(ContextController, undefined, 0); Controller('context')(ContextController); UseGuards(ContextGuard)(ContextController);
  for (const method of ['accounts', 'identity', 'optional'] as const) {
    const descriptor = Object.getOwnPropertyDescriptor(ContextController.prototype, method); assert.ok(descriptor);
    Get(method)(ContextController.prototype, method, descriptor); Req()(ContextController.prototype, method, 0);
  }
  const options: ContextDatabaseOptions<typeof contextSchema.contextRelations, typeof fixtureContext.dimensions, typeof fixtureContext.profiles> = {
    pool, relations: contextSchema.contextRelations, context: fixtureContext,
    authorizer: { authorize: async request => {
      state.trace.push('authorize'); state.entered.resolve(); await state.authorizationGate; return state.authority.authorize(request);
    } },
  };
  class App {}
  Module({ imports: [mode === 'sync' ? TenancyModule.forContext(options)
    : TenancyModule.forContextAsync({ inject: [], useFactory: () => options })], controllers: [ContextController], providers: [ContextGuard] })(App);
  const adapter = new ExpressAdapter(); let app: INestApplication | undefined; let listenSettled = true;
  const acquired = () => { state.acquires++; state.trace.push('acquire'); }; pool.on('acquire', acquired);
  try {
    state.quiescent = false;
    app = await NestFactory.create(App, adapter, { logger: false, abortOnError: false }); app.useGlobalFilters(new ContextBoundary());
    const listening = app.listen(0, '127.0.0.1'); listenSettled = false;
    void listening.then(() => { listenSettled = true; }, () => { listenSettled = true; });
    await bounded(listening, 'context HTTP listen');
    const server: unknown = app.getHttpServer(); assert.ok(server instanceof Server);
    const closed = new Promise<void>(resolve => server.once('close', resolve));
    const application = app; let closing: Promise<void> | undefined;
    return { url: new URL(await app.getUrl()), db: app.get<ContextHttpDb>(CONTEXT_DATABASE),
      close(): Promise<void> {
        closing ??= usingCleanup(async () => {
          await bounded(Promise.allSettled(state.pending), 'context HTTP work drain');
          await bounded(application.close(), 'context HTTP close'); await bounded(closed, 'context HTTP listener closed');
          assert.equal(server.listening, false); assert.equal(server.address(), null); assert.equal(state.pending.size, 0);
          state.quiescent = true;
        }, async () => { pool.off('acquire', acquired); }); return closing;
      } };
  } catch (primary) {
    await usingCleanup(async () => { throw primary; }, async () => {
      try { if (app) await bounded(app.close(), 'partial context HTTP close');
        const server: unknown = adapter.getHttpServer();
        if (server instanceof Server) {
          if (server.listening) await bounded(Promise.resolve(adapter.close()), 'partial context adapter close');
          assert.equal(server.listening, false); assert.equal(server.address(), null);
        }
        assert.equal(listenSettled, true); assert.equal(state.pending.size, 0); state.quiescent = true;
      } finally { pool.off('acquire', acquired); }
    });
    throw primary;
  }
}
