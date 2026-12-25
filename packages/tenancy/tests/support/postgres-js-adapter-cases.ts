import type * as Adapter from '../../src/postgres-js/index.js';
import type * as ContextRuntime from '../../src/context/index.js';
import type { Command, Docker, PostgresFixture, PrivateEndpoint } from './postgres-harness.js';
import type { FrameGateFactory, WireFactory } from './postgres-js-wire-witness.js';

export type PostgresJsFailureNode024 = { identity: number | 'UNKNOWN'; repeated: boolean; kind: string; category: string; code: string; truncated: boolean;
  causePresent: boolean; causeAccessor: boolean; cause?: PostgresJsFailureNode024; aggregatePresent: boolean; aggregateAccessor: boolean;
  aggregateCount: number | 'UNKNOWN'; errors: { index: number; present: boolean; accessor: boolean; reason?: PostgresJsFailureNode024 }[];
  assertion: { operator: string; actualPresent: boolean; expectedPresent: boolean; comparable: boolean; objectIs: boolean | 'UNKNOWN'; actualReason?: PostgresJsFailureNode024 } };

/** TEST-ONLY failure channel. No raw reason, message, stack, query or endpoint.
 * Descriptor reads never invoke error getters. Bounds:64 identities,32 nodes per
 * failure, depth4,8 aggregate slots,64 failures/roots,8 transports,128 facts.
 * UNKNOWN is not zero, completion, or a causal conclusion. */
export function createPostgresJsProgress024() {
  const stages = ['runtime', 'signals-init', 'local-docker', 'fixture-create', 'fixture-preflight', 'fixture-acquire', 'fixture-ready', 'fixture-setup',
    'fixture-oracle', 'deferred-oracle', 'endpoint', 'helper-import', 'helper-schema', 'construction', 'authorization',
    'transaction', 'query', 'assertion', 'nested', 'gate', 'shutdown', 'transport', 'wire-baseline', 'wire-create',
    'wire-running', 'wire-held', 'wire-oracle', 'wire-gate', 'wire-drop', 'wire-outcome', 'wire-reuse', 'wire-restore',
    'wire-close', 'wire-drain', 'root-end', 'root-stats', 'helper-validation', 'post-oracle', 'post-deferred',
    'fixture-cleanup', 'local-dispose', 'signals-dispose', 'complete'];
  const cases = ['NONE', 'PJ04-SEMANTICS', 'PJ04-AUTH', 'PJ04-DATA', 'PJ04-PREPARE', 'PJ04-NESTED', 'PJ04-PRIMARY',
    'PJ04-GATE', 'PJ04-SETUP', 'PJ04-CAPTURE', 'PJ04-FAULT', 'PJ04-CONCURRENT', 'PJ04-WIRE-COMMIT-LOST-ACK',
    'PJ04-WIRE-ROOT-ROLLBACK-ERROR', 'PJ04-WIRE-ROOT-ROLLBACK-UNDEFINED', 'PJ04-WIRE-CHILD-RECOVERY'];
  const codes = ['ERR_ASSERTION', '57014', '23503', '23505', '42501', 'ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT',
    'CONNECTION_CLOSED', 'CONNECTION_DESTROYED', 'CONNECT_TIMEOUT', 'TENANT_ACCESS_DENIED', 'CONTEXT_ACCESS_DENIED',
    'CONTEXT_EMPTY_DENIED', 'TENANT_SCOPE_CLOSED', 'TENANT_TRANSACTION_ROLLBACK', 'TENANT_TRANSACTION_BUSY',
    'TENANT_TRANSACTION_REENTRY', 'TENANT_TRANSACTION_COMMAND_UNCONFIRMED', 'TENANT_SESSION_CONTEXT_PRESENT',
    'POSTGRES_JS_BUSY', 'POSTGRES_JS_CLOSED', 'POSTGRES_JS_QUARANTINING', 'POSTGRES_JS_SQL_ALREADY_CLAIMED'];
  const identities: unknown[] = [];
  const own = (value: unknown, key: PropertyKey): { present: boolean; accessor: boolean; value: unknown } => {
    if ((typeof value !== 'object' || value === null) && typeof value !== 'function') return { present: false, accessor: false, value: undefined };
    try {
      const d = Object.getOwnPropertyDescriptor(value, key);
      return { present: d !== undefined, accessor: d !== undefined && !Object.hasOwn(d, 'value'), value: d !== undefined && Object.hasOwn(d, 'value') ? d.value : undefined };
    } catch { return { present: true, accessor: true, value: undefined }; }
  };
  const label = (value: unknown, allowed: readonly string[]) => typeof value === 'string' && allowed.includes(value) ? value : 'UNKNOWN';
  const number = (value: unknown): number | 'UNKNOWN' => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= 1000000 ? value : 'UNKNOWN';
  const array = (value: unknown): value is readonly unknown[] => { try { return Array.isArray(value); } catch { return false; } };
  type Node = PostgresJsFailureNode024;
  const failures: { ordinal: number; present: true; stage: string; caseId: string; step: number; role: string; reason: Node }[] = [];
  const rejections: { ordinal: number; stage: string; caseId: string; step: number; reason: Node; expectedPresent: boolean;
    directObjectIs: boolean | 'UNKNOWN'; firstSlotPresent: boolean; firstSlotObjectIs: boolean | 'UNKNOWN' }[] = [];
  let stage = 'UNKNOWN', caseId = 'NONE', step = 0, failureCount = 0, truncated = false;
  const roots: { root: number; end: string; statsStep: number | 'UNKNOWN'; stats: { connections: number | 'UNKNOWN'; opening: number | 'UNKNOWN'; idle: number | 'UNKNOWN'; leased: number | 'UNKNOWN'; waiting: number | 'UNKNOWN' }; workSettlement: string }[] = [];
  const wires: { wire: number; acceptedPairs: number | 'UNKNOWN'; livePairs: number | 'UNKNOWN'; listenerListening: boolean | 'UNKNOWN'; failed: boolean | 'UNKNOWN'; pairDropCount: number | 'UNKNOWN'; drain: string }[] = [];
  let facts: { id: string; ordinal: number }[] = [];
  let witnesses: { id: string; ordinal: number; frameBytes: number | 'UNKNOWN'; targetForwardedBytes: number | 'UNKNOWN';
    oracleHeldCount: number | 'UNKNOWN'; secondaryCount: number | 'UNKNOWN'; serverOutcome: string; apiOutcome: string }[] = [];
  const events: { caseId: string; event: string; ordinal: number }[] = [];
  const history: { stage: string; caseId: string; step: number }[] = [];
  let historyDropped = 0;
  let factsKnown = false, rootsKnown = false, wiresKnown = false;
  const project = (input: unknown): Node => {
    let nodes = 0;
    const path: unknown[] = [];
    const visit = (reason: unknown, depth: number): Node => {
      const index = identities.findIndex(value => Object.is(value, reason));
      const repeated = path.some(value => Object.is(value, reason));
      if (index < 0 && identities.length < 64) identities.push(reason);
      const identity = index >= 0 ? index + 1 : identities.findIndex(value => Object.is(value, reason)) + 1;
      const cause = own(reason, 'cause'), errors = own(reason, 'errors'), code = label(own(reason, 'code').value, codes);
      const actual = own(reason, 'actual'), expected = own(reason, 'expected');
      const comparable = actual.present && expected.present && !actual.accessor && !expected.accessor;
      nodes++;
      const node: Node = { identity: identity > 0 ? identity : 'UNKNOWN', repeated,
        kind: reason === undefined ? 'undefined' : reason === null ? 'null' : typeof reason,
        category: code === 'ERR_ASSERTION' ? 'ASSERTION' : code !== 'UNKNOWN' ? 'ALLOWLISTED_CODE' : typeof reason === 'object' && reason !== null ? 'OPAQUE_OBJECT' : 'PRIMITIVE',
        code, truncated: repeated || depth >= 4 || nodes >= 32 || identity < 1, causePresent: cause.present, causeAccessor: cause.accessor,
        aggregatePresent: errors.present, aggregateAccessor: errors.accessor, aggregateCount: 'UNKNOWN', errors: [],
        assertion: { operator: label(own(reason, 'operator').value, ['strictEqual', 'notStrictEqual', 'deepStrictEqual', 'notDeepStrictEqual', '==', 'rejects', 'throws', 'fail']),
          actualPresent: actual.present, expectedPresent: expected.present, comparable, objectIs: comparable ? Object.is(actual.value, expected.value) : 'UNKNOWN' } };
      if (node.truncated) return node;
      path.push(reason);
      if (code === 'ERR_ASSERTION' && actual.present && !actual.accessor && typeof actual.value === 'object' && actual.value !== null) node.assertion.actualReason = visit(actual.value, depth + 1);
      if (cause.present && !cause.accessor) {
        if (nodes < 32) node.cause = visit(cause.value, depth + 1); else node.truncated = true;
      }
      if (!errors.accessor && array(errors.value)) {
        const count = number(own(errors.value, 'length').value); node.aggregateCount = count;
        if (typeof count === 'number') {
          if (count > 8) node.truncated = true;
          for (let i = 0; i < Math.min(count, 8) && nodes < 32; i++) {
            const entry = own(errors.value, String(i));
            node.errors.push({ index: i, present: entry.present, accessor: entry.accessor,
              ...(entry.present && !entry.accessor ? { reason: visit(entry.value, depth + 1) } : {}) });
          }
          if (node.errors.length < Math.min(count, 8)) node.truncated = true;
        }
      }
      path.pop(); return node;
    };
    return visit(input, 0);
  };
  return {
    begin(next: unknown, id: unknown = caseId) {
      stage = label(next, stages); caseId = label(id, cases); step = Math.min(step + 1, 1000000);
      if (history.length >= 256) { history.shift(); historyDropped++; }
      history.push({ stage, caseId, step });
    },
    fail(reason: unknown, role: 'body' | 'cleanup' | 'lane' = 'body') {
      failureCount++;
      if (failures.length < 64) failures.push({ ordinal: failureCount, present: true, stage, caseId, step, role, reason: project(reason) });
      else truncated = true;
    },
    rejection(reason: unknown, expected?: { value: unknown }) {
      if (rejections.length >= 16) { truncated = true; return; }
      const primary = own(expected, 'value'), errors = own(reason, 'errors');
      const first = own(errors.value, '0'), comparable = primary.present && !primary.accessor;
      rejections.push({ ordinal: rejections.length + 1, stage, caseId, step, reason: project(reason), expectedPresent: primary.present,
        directObjectIs: comparable ? Object.is(reason, primary.value) : 'UNKNOWN', firstSlotPresent: first.present,
        firstSlotObjectIs: comparable && first.present && !first.accessor ? Object.is(first.value, primary.value) : 'UNKNOWN' });
    },
    inventoryKnown() { rootsKnown = true; wiresKnown = true; },
    event(id: unknown, event: unknown) {
      if (events.length >= 128) { truncated = true; return; }
      events.push({ caseId: label(id, cases), event: label(event, ['armed', 'frame-held', 'oracle-confirmed', 'gate-denied',
        'pair-dropped', 'api-rejected', 'stats-zero', 'next-tenant-clean', 'baseline-restored', 'witness-closed']), ordinal: events.length + 1 });
    },
    root(root: number, end: 'UNKNOWN' | 'PENDING' | 'FULFILLED' | 'REJECTED', stats?: unknown, workSettlement?: string) {
      if (!Number.isInteger(root) || root < 1 || root > 64) { truncated = true; return; }
      rootsKnown = true;
      const previous = roots.find(item => item.root === root);
      const data: (typeof roots)[number] = { root, end: end === 'UNKNOWN' && previous ? previous.end : end, statsStep: stats === undefined ? previous?.statsStep ?? 'UNKNOWN' : step,
        stats: stats === undefined && previous ? previous.stats : { connections: number(own(stats, 'connections').value), opening: number(own(stats, 'opening').value),
        idle: number(own(stats, 'idle').value), leased: number(own(stats, 'leased').value), waiting: number(own(stats, 'waiting').value) },
        workSettlement: workSettlement === undefined && previous ? previous.workSettlement : label(workSettlement, ['UNKNOWN', 'PENDING', 'FULFILLED', 'REJECTED']) };
      const index = roots.findIndex(item => item.root === root); if (index < 0) roots.push(data); else roots[index] = data;
    },
    wire(wire: number, snapshot: unknown, drain = 'UNKNOWN') {
      if (!Number.isInteger(wire) || wire < 1 || wire > 8) { truncated = true; return; }
      wiresKnown = true;
      const boolean = (key: string): boolean | 'UNKNOWN' => { const v = own(snapshot, key).value; return typeof v === 'boolean' ? v : 'UNKNOWN'; };
      const data = { wire, acceptedPairs: number(own(snapshot, 'acceptedPairs').value), livePairs: number(own(snapshot, 'livePairs').value),
        listenerListening: boolean('listenerListening'), failed: boolean('failed'), pairDropCount: number(own(snapshot, 'pairDropCount').value), drain: label(drain, ['UNKNOWN', 'FULFILLED', 'REJECTED']) };
      const index = wires.findIndex(item => item.wire === wire); if (index < 0) wires.push(data); else wires[index] = data;
    },
    partial(knownFacts: readonly { id: string }[], knownWitnesses: readonly { id: string }[]) {
      factsKnown = true;
      facts = knownFacts.slice(0, 128).map((item, index) => ({ id: label(own(item, 'id').value, cases), ordinal: index + 1 }));
      witnesses = knownWitnesses.slice(0, 4).map((item, index) => ({ id: label(own(item, 'id').value, cases), ordinal: index + 1,
        frameBytes: number(own(item, 'frameBytes').value), targetForwardedBytes: number(own(item, 'targetForwardedBytes').value),
        oracleHeldCount: number(own(item, 'oracleHeldCount').value), secondaryCount: number(own(item, 'secondaryCount').value),
        serverOutcome: label(own(item, 'serverOutcome').value, ['COMMITTED', 'CHILD_ROLLED_BACK', 'ROOT_ROLLED_BACK']),
        apiOutcome: label(own(item, 'apiOutcome').value, ['REJECTED_COMMIT_UNKNOWN', 'REJECTED_PRIMARY_AND_SECONDARY']) }));
      if (knownFacts.length > 128 || knownWitnesses.length > 4) truncated = true;
    },
    snapshot() { return { format: 1, status: 'PARTIAL_NOT_PASS', stageMeaning: 'LAST_ENTERED_NOT_ROOT_CAUSE', stage, caseId, step,
      history: history.map(item => ({ ...item })), historyDropped: number(historyDropped), failureCount: number(failureCount), truncated,
      failures: failures.slice(), rejections: rejections.slice(), factsKnown, facts: facts.slice(), protocolWitnesses: witnesses.slice(), events: events.map(item => ({ ...item })),
      rootsKnown, roots: roots.map(item => ({ ...item, stats: { ...item.stats } })), wiresKnown, wires: wires.map(item => ({ ...item })),
      inventoryMeaning: 'OBSERVED_RETURNED_HANDLES_ONLY', unreturnedFactoryResources: 'UNKNOWN',
      adapterDrain: 'UNKNOWN', adapterShutdown: 'UNKNOWN' }; },
  };
}

/** Owned setup extension, not a generic SQL/admin capability or a driver patch. */
export class PostgresJsAdapterDocker implements Docker {
  #setup: Command | undefined;
  constructor(private readonly delegate: Docker) {}
  async call(command: Command) {
    if (command.phase === 'query-admin' && command.input?.includes('CREATE ROLE fixture_app LOGIN PASSWORD')) {
      if (this.#setup !== undefined) throw new Error('POSTGRES_JS_024_DUPLICATE_SETUP');
      this.#setup = command;
      return this.delegate.call({ ...command, input: command.input + `
CREATE SCHEMA adapter024;
CREATE TABLE adapter024.deferred_parent(id integer PRIMARY KEY);
CREATE TABLE adapter024.deferred_child(id integer PRIMARY KEY,parent_id integer REFERENCES adapter024.deferred_parent(id) DEFERRABLE INITIALLY DEFERRED);
CREATE TABLE adapter024.codecs(d date NOT NULL,t time NOT NULL,ts timestamp NOT NULL,tz timestamptz NOT NULL);
INSERT INTO adapter024.codecs VALUES('2026-01-02','03:04:05','2026-01-02 03:04:05','2026-01-02 03:04:05+00');
GRANT USAGE ON SCHEMA adapter024 TO fixture_app;
GRANT SELECT,INSERT,DELETE ON ALL TABLES IN SCHEMA adapter024 TO fixture_app;` });
    }
    return this.delegate.call(command);
  }
  async oracleDeferred(fixture: PostgresFixture): Promise<void> {
    await fixture.endpoint();
    if (this.#setup === undefined) throw new Error('POSTGRES_JS_024_MISSING_SETUP');
    const container = fixture.evidence.container;
    if (typeof container !== 'string' || !this.#setup.args.includes(container)) throw new Error('POSTGRES_JS_024_ORACLE_OWNER_MISMATCH');
    const result = await this.delegate.call({ ...this.#setup, input: 'SELECT count(*)::int FROM adapter024.deferred_child;' });
    if (result.exit !== 0 || result.stdout.trim() !== '0') throw new Error('POSTGRES_JS_024_DEFERRED_ORACLE_FAILED');
  }
}

/** Closed, serializable case body. Dynamic imports resolve in the physical caller
 * sandbox when this body is materialized for the installed lane. No checkout alias. */
export async function postgresJsAdapterCases(adapter: typeof Adapter, endpoint: PrivateEndpoint, contextRuntime: typeof ContextRuntime,
  wireFactories: { gate: FrameGateFactory; witness: WireFactory }, progress?: ReturnType<typeof createPostgresJsProgress024>) {
  progress?.begin('helper-import', 'NONE');
  const assert: typeof import('node:assert/strict') = (await import('node:assert/strict')).default;
  const { setTimeout: delay } = await import('node:timers/promises');
  const { createServer, connect } = await import('node:net');
  const { default: postgres } = await import('postgres');
  const { defineRelations, sql, eq } = await import('drizzle-orm');
  const { pgSchema, integer, uuid, text, date, time, timestamp } = await import('drizzle-orm/pg-core');
  progress?.begin('helper-schema', 'NONE');
  const organizations = pgSchema('context_fixture').table('organizations', {
    organizationId: uuid('organization_id').notNull(), id: integer('id').notNull(), value: text('value').notNull(),
  });
  const codecs = pgSchema('adapter024').table('codecs', {
    d: date('d', { mode: 'date' }).notNull(), t: time('t').notNull(), ts: timestamp('ts', { mode: 'date' }).notNull(), tz: timestamp('tz', { withTimezone: true, mode: 'date' }).notNull(),
  });
  const accounts = pgSchema('context_fixture').table('accounts', {
    organizationId: uuid('organization_id').notNull(), subjectId: uuid('subject_id').notNull(), accountId: uuid('account_id').notNull(),
    id: integer('id').notNull(), value: text('value').notNull(),
  });
  const children = pgSchema('context_fixture').table('children', {
    organizationId: uuid('organization_id').notNull(), subjectId: uuid('subject_id').notNull(), accountId: uuid('account_id').notNull(),
    id: integer('id').notNull(), parentId: integer('parent_id').notNull(), value: text('value').notNull(),
  });
  const relations = defineRelations({ organizations, codecs, accounts, children }, r => ({
    accounts: { children: r.many.children({ from: [r.accounts.organizationId, r.accounts.accountId, r.accounts.subjectId, r.accounts.id],
      to: [r.children.organizationId, r.children.accountId, r.children.subjectId, r.children.parentId] }) },
    children: { account: r.one.accounts({ from: [r.children.organizationId, r.children.accountId, r.children.subjectId, r.children.parentId],
      to: [r.accounts.organizationId, r.accounts.accountId, r.accounts.subjectId, r.accounts.id], optional: false }) },
  }));
  const a = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', b = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const facts: Readonly<{ id: string; variant: string; pids: readonly number[] }>[] = [];
  const roots: import('postgres').Sql[] = [];
  const closedRoots: { root: number; connections: number; opening: number; idle: number; leased: number; waiting: number }[] = [];
  const protocolWitnesses: {
    id: string; targetTag: string; frameBytes: number; targetForwardedBytes: 0; heldSuffixBytes: number; pairId: number;
    oldPid: number; newPid: number; publicPendingAtHold: true; gateDeniedBeforeDrop: true; pairDropCount: number;
    oracleBeforeCount: number; oracleHeldCount: number; oracleAfterRestoreCount: number; conflictProbe: string;
    serverOutcome: string; apiOutcome: string; publicFulfilledCount: number; primaryIdentity: string; secondaryDistinct: boolean; secondaryCount: number;
    rootCallbackCount: number; pairsBeforeExplicitReuse: number; pairsAfterExplicitReuse: number; statsAfterFault: ReturnType<typeof zero>;
    nextTenantClean: true; baselineRestored: true; witnessClosed: true; events: string[];
  }[] = [];
  progress?.inventoryKnown();
  const step = (stage: string, caseId?: string) => { progress?.begin(stage, caseId); progress?.partial(facts, protocolWitnesses); };
  const cleanupObserved = <T>(promise: Promise<T>): Promise<T> => progress ? promise.catch(reason => { progress.fail(reason, 'cleanup'); throw reason; }) : promise;
  const sampleRoots = () => {
    if (!progress) return;
    for (const [index, client] of roots.entries()) {
      try { progress?.root(index + 1, 'UNKNOWN', client.stats); }
      catch { progress?.root(index + 1, 'UNKNOWN'); }
    }
  };
  // Presence is independent of the reason: throwing undefined is still a failure.
  let primary: { reason: unknown } | undefined;
  const cleanupFailures: unknown[] = [];
  const transportStop = Object.freeze({}); // Private control only, never reported as a failure.
  const append = (failures: unknown[], reason: unknown): void => {
    if (!failures.some(value => Object.is(value, reason))) failures.push(reason);
  };
  const ownership = 'exclusive-consumer-owned-close-on-fault' as const;
  const code = (expected: string) => (reason: unknown): boolean => typeof reason === 'object' && reason !== null && 'code' in reason && reason.code === expected;
  const fastReject = async (promise: Promise<unknown>, expected: string): Promise<void> => {
    const deadline = Promise.withResolvers<never>();
    const timer = setTimeout(() => deadline.reject(new Error('POSTGRES_JS_024_ADMISSION_DID_NOT_FAIL_FAST')), 1000);
    try { await Promise.race([assert.rejects(promise, code(expected)), deadline.promise]); }
    finally { clearTimeout(timer); }
  };
  const zero = () => ({ connections: 0, opening: 0, idle: 0, leased: 0, waiting: 0 });
  const nativeState = (input: unknown): unknown => {
    let reason = input;
    for (let depth = 0; depth < 8; depth++) {
      if (typeof reason !== 'object' || reason === null) return undefined;
      if ('code' in reason && typeof reason.code === 'string') return reason.code;
      if (!('cause' in reason)) return undefined;
      reason = reason.cause;
    }
    return undefined;
  };
  function root(prepare: boolean, connection: Record<string, string | number> = {}, onQuery?: (query: string) => void,
    valueTransform?: (value: unknown) => unknown, port = endpoint.port) {
    step('construction');
    const client = postgres({ host: endpoint.host, port, database: endpoint.database, user: endpoint.user, password: endpoint.password,
      ssl: false, prepare, max: 1, idle_timeout: 0, max_lifetime: 0, connect_timeout: 3, query_timeout: 5, queue_timeout: 5,
      connection: { application_name: 'rls-private-024', statement_timeout: 4000, lock_timeout: 2000, ...connection }, onnotice: false,
      ...(valueTransform === undefined ? {} : { transform: { value: valueTransform } }),
      debug: (_connection, query) => { onQuery?.(query); } });
    roots.push(client); progress?.root(roots.length, 'UNKNOWN'); return client;
  }
  const authorizer = { calls: 0, async authorize(access: { tenantId: string; principal: unknown }) {
    this.calls++; return access.principal === access.tenantId ? { tenantId: access.tenantId } : null;
  } };
  const access = (tenantId: string) => ({ tenantId, principal: tenantId });
  const context = { dimensions: {
    organization: { settingKey: 'app.tenant_id', type: 'uuid' }, subject: { settingKey: 'app.user_id', type: 'uuid' },
    accounts: { settingKey: 'app.account_scope', type: 'uuid[]' },
  }, profiles: {
    organization: { allowed: ['organization'], required: ['organization'], empty: {} },
    subject: { allowed: ['subject'], required: ['subject'], empty: {} },
    accounts: { allowed: ['organization', 'subject', 'accounts'], required: ['organization', 'subject', 'accounts'], empty: { accounts: 'deny' } },
    optional: { allowed: ['organization', 'accounts'], required: ['organization'], empty: { accounts: 'allow' } },
  } } as const;
  const contextualAuthorizer = { async authorize(request: { profile: 'organization' | 'subject' | 'accounts' | 'optional'; principal: unknown; candidates?: unknown }) {
    if (request.principal !== a && request.principal !== b) return null;
    const account = request.principal === a ? '33333333-3333-4333-8333-333333333333' : '44444444-4444-4444-8444-444444444444';
    const subject = request.principal === a ? '11111111-1111-4111-8111-111111111111' : '22222222-2222-4222-8222-222222222222';
    let scope = [account];
    if (request.candidates !== undefined) {
      if (typeof request.candidates !== 'object' || request.candidates === null) return null;
      if ('organization' in request.candidates && request.candidates.organization !== request.principal) return null;
      if ('accounts' in request.candidates) {
        if (!Array.isArray(request.candidates.accounts) || request.candidates.accounts.some((value: unknown) => value !== account)) return null;
        scope = [...request.candidates.accounts];
      }
    }
    switch (request.profile) {
      case 'organization': return { profile: 'organization' as const, values: { organization: request.principal } };
      case 'subject': return { profile: 'subject' as const, values: { subject } };
      case 'accounts': return { profile: 'accounts' as const, values: { organization: request.principal, subject, accounts: scope } };
      case 'optional': return { profile: 'optional' as const, values: { organization: request.principal, ...(request.candidates === undefined ? {} : { accounts: scope }) } };
    }
  } };
  type Tx = Adapter.PostgresJsTransaction<typeof relations>;
  const pid = async (tx: Pick<Tx, 'db'>) => {
    const rows = await tx.db.execute<{ pid: number }>(sql`SELECT pg_backend_pid() AS pid`, 'objects');
    assert.equal(rows.length, 1); return rows[0]!.pid;
  };
  let cleanupConfirmed = false;
  try {
    for (const prepare of [true, false]) {
      step('construction', 'PJ04-SEMANTICS');
      let begins = 0;
      const client = root(prepare, {}, query => { if (/^begin\b/i.test(query)) begins++; });
      const beforeParsers = { ...client.options.parsers }, beforeSerializers = { ...client.options.serializers };
      const db = adapter.createPostgresJsTenantDatabase({ sql: client, relations, ownership, authorizer,
        settingKey: 'app.tenant_id', tenantIdType: 'uuid' });
      assert.deepEqual(Object.keys(client.options.parsers).filter(key => beforeParsers[Number(key)] !== client.options.parsers[Number(key)]).map(Number).sort((x, y) => x - y), [1082, 1083, 1114, 1184]);
      assert.deepEqual(Object.keys(client.options.serializers).filter(key => beforeSerializers[Number(key)] !== client.options.serializers[Number(key)]).map(Number).sort((x, y) => x - y), [1082, 1083, 1114, 1184]);
      facts.push({ id: 'PJ04-SEMANTICS', variant: `legacy/prepare=${prepare}/construction`, pids: [] });
      let callbacks = 0;
      step('authorization', 'PJ04-AUTH');
      await assert.rejects(db.transaction({ tenantId: a, principal: b }, async () => { callbacks++; }), code('TENANT_ACCESS_DENIED'));
      assert.equal(callbacks, 0); assert.equal(begins, 0); assert.deepEqual(client.stats, zero());
      const pids: number[] = [];
      for (const [tenant, expected] of [[a, 1], [b, 2], [a, 1]] as const) {
        step('transaction', 'PJ04-DATA');
        await db.transaction(access(tenant), async tx => {
          step('query', 'PJ04-SEMANTICS');
          const currentPid = await pid(tx); pids.push(currentPid);
          step('query', 'PJ04-SEMANTICS');
          const rawCodecs = await tx.db.execute<{ d: string; t: string; ts: string; tz: string }>(sql`SELECT d,t,ts,tz FROM adapter024.codecs`, 'objects');
          assert.equal(rawCodecs.length, 1); assert(Object.values(rawCodecs[0]!).every(value => typeof value === 'string'));
          step('query', 'PJ04-SEMANTICS');
          const schemaCodecs = (await tx.db.select().from(codecs))[0]!;
          step('assertion', 'PJ04-SEMANTICS');
          assert.equal(schemaCodecs.d.toISOString(), '2026-01-02T00:00:00.000Z');
          step('assertion', 'PJ04-SEMANTICS');
          assert.equal(schemaCodecs.t, '03:04:05');
          step('assertion', 'PJ04-SEMANTICS');
          assert.equal(schemaCodecs.ts.toISOString(), '2026-01-02T03:04:05.000Z');
          step('assertion', 'PJ04-SEMANTICS');
          assert.equal(schemaCodecs.tz.toISOString(), '2026-01-02T03:04:05.000Z');
          step('query', 'PJ04-SEMANTICS');
          assert.deepEqual(await tx.db.select().from(codecs).prepare('adapter024_codecs').execute(), [schemaCodecs]);
          step('query', 'PJ04-SETUP');
          const roles = await tx.db.execute<{ super: boolean; bypass: boolean; own: boolean; force: boolean; rls: boolean }>(sql`SELECT r.rolsuper AS super,r.rolbypassrls AS bypass,c.relowner=r.oid AS own,c.relforcerowsecurity AS force,c.relrowsecurity AS rls FROM pg_roles r CROSS JOIN pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE r.rolname=current_user AND n.nspname='context_fixture' AND c.relname='organizations'`, 'objects');
          assert.deepEqual(roles, [{ super: false, bypass: false, own: false, force: true, rls: true }]);
          step('query', 'PJ04-DATA');
          assert.deepEqual(await tx.db.select({ id: organizations.id }).from(organizations), [{ id: expected }]);
          step('query', 'PJ04-DATA');
          assert.deepEqual(await tx.db.query.organizations.findMany({ columns: { id: true } }), [{ id: expected }]);
          step('query', 'PJ04-DATA');
          const raw = await tx.db.execute<{ id: number; pid: number; setting: string }>(sql`SELECT id,pg_backend_pid() AS pid,current_setting('app.tenant_id') AS setting FROM context_fixture.organizations`, 'raw');
          assert.deepEqual(Array.from(raw), [{ id: expected, pid: currentPid, setting: tenant }]);
          assert.equal(raw.statement.name, ''); assert.equal(raw.state.pid, currentPid);
          const query = tx.db.select({ id: organizations.id }).from(organizations).where(eq(organizations.id, sql.placeholder('id')));
          const prepared = query.prepare('adapter024_placeholder');
          step('query', 'PJ04-PREPARE');
          assert.deepEqual(await prepared.execute({ id: expected }), [{ id: expected }]);
          step('query', 'PJ04-PREPARE');
          const catalog = await tx.db.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM pg_prepared_statements WHERE statement LIKE '%context_fixture%' AND statement LIKE '%organizations%'`, 'objects');
          assert.equal(catalog[0]!.n > 0, prepare);
          step('query', 'PJ04-PREPARE');
          const names = await tx.db.execute<{ name: string }>(sql`SELECT name FROM pg_prepared_statements WHERE statement LIKE '%context_fixture%' AND statement LIKE '%organizations%'`, 'objects');
          assert(names.every(row => row.name.length > 0 && row.name !== 'adapter024_placeholder'));
          step('query', 'PJ04-DATA');
          await tx.db.insert(organizations).values({ organizationId: tenant, id: 9024, value: 'adapter024-temporary' });
          step('query', 'PJ04-DATA');
          await tx.db.update(organizations).set({ value: 'adapter024-updated' }).where(eq(organizations.id, 9024));
          step('query', 'PJ04-DATA');
          assert.equal((await tx.db.delete(organizations).where(eq(organizations.id, 9024)).returning()).length, 1);
          step('nested', 'PJ04-NESTED');
          await assert.rejects(db.transaction(access(tenant), async () => 1), code('TENANT_TRANSACTION_REENTRY'));
          await fastReject(db.shutdown(), 'POSTGRES_JS_BUSY');
          await tx.transaction(async child => {
            assert.equal(await pid(child), currentPid);
            await child.transaction(async grandchild => { assert.equal(await pid(grandchild), currentPid); });
          });
          await assert.rejects(tx.transaction(async child => {
            await child.db.insert(organizations).values({ organizationId: tenant, id: 9028, value: 'adapter024-child-rollback' });
            try { child.rollback(); } catch { /* Must still abort. */ }
          }), code('TENANT_TRANSACTION_ROLLBACK'));
          assert.deepEqual(await tx.db.select().from(organizations).where(eq(organizations.id, 9028)), []);
          assert.equal(await pid(tx), currentPid);
        });
      }
      assert.equal(new Set(pids).size, 1);
      facts.push({ id: 'PJ04-DATA', variant: `legacy/prepare=${prepare}/A-B-A/raw-crud-relations`, pids });
      facts.push({ id: 'PJ04-PREPARE', variant: `legacy/prepare=${prepare}/placeholder-catalog`, pids });
      facts.push({ id: 'PJ04-NESTED', variant: `legacy/prepare=${prepare}/serial-two-level-recovered-child`, pids });
      step('transaction', 'PJ04-PRIMARY');
      const marker = new Error('adapter024-work-primary');
      await assert.rejects(db.transaction(access(a), async tx => {
        await tx.db.insert(organizations).values({ organizationId: a, id: 9026, value: 'adapter024-work-fault' }); throw marker;
      }), reason => Object.is(reason, marker));
      assert.deepEqual(client.stats, zero());
      let nextPid = 0;
      step('transaction', 'PJ04-PRIMARY');
      await db.transaction(access(b), async tx => { nextPid = await pid(tx); });
      assert.notEqual(nextPid, pids[0]);
      assert.throws(() => adapter.createPostgresJsTenantDatabase({ sql: client, relations, ownership, authorizer, settingKey: 'app.tenant_id', tenantIdType: 'uuid' }), code('POSTGRES_JS_SQL_ALREADY_CLAIMED'));
      facts.push({ id: 'PJ04-PRIMARY', variant: `legacy/prepare=${prepare}/work-primary-reconnect`, pids: [pids[0]!, nextPid] });
      step('transaction', 'PJ04-PRIMARY');
      await assert.rejects(db.transaction(access(a), async () => { throw undefined; }), reason => reason === undefined);
      assert.deepEqual(client.stats, zero());
      step('transaction', 'PJ04-PRIMARY');
      await assert.rejects(db.transaction(access(a), async tx => { try { tx.rollback(); } catch { /* Cannot neutralize root abort. */ } }), code('TENANT_TRANSACTION_ROLLBACK'));
      assert.deepEqual(client.stats, zero());
      for (const collision of ['getter', 'sibling']) {
        step('nested', 'PJ04-NESTED');
        await assert.rejects(db.transaction(access(a), async tx => {
        const enteredChild = Promise.withResolvers<void>(), releaseChild = Promise.withResolvers<void>();
        const child = tx.transaction(async () => { enteredChild.resolve(); await releaseChild.promise; });
        try {
          await Promise.race([enteredChild.promise, child.then(() => { throw new Error('POSTGRES_JS_024_CHILD_SIGNAL_MISSING'); }, reason => { throw reason; })]);
          if (collision === 'getter') assert.throws(() => tx.db, code('TENANT_TRANSACTION_BUSY'));
          else await fastReject(tx.transaction(async () => 1), 'TENANT_TRANSACTION_BUSY');
        } finally { releaseChild.resolve(); await child.catch(() => undefined); }
        }), code('TENANT_TRANSACTION_BUSY'));
      }
      assert.deepEqual(client.stats, zero());
      const orphanEntered = Promise.withResolvers<void>(), orphanRelease = Promise.withResolvers<void>();
      step('nested', 'PJ04-NESTED');
      let rootSettled = false;
      const incomplete = db.transaction(access(a), async tx => {
        const nested = tx.transaction(async child => {
          await child.db.insert(organizations).values({ organizationId: a, id: 9025, value: 'adapter024-orphan' });
          await child.transaction(async () => { orphanEntered.resolve(); await orphanRelease.promise; });
        });
        await Promise.race([orphanEntered.promise, nested.then(() => { throw new Error('POSTGRES_JS_024_ORPHAN_SIGNAL_MISSING'); }, reason => { throw reason; })]);
      });
      void incomplete.then(() => { rootSettled = true; }, () => { rootSettled = true; });
      try {
        await Promise.race([orphanEntered.promise, incomplete.then(() => { throw new Error('POSTGRES_JS_024_ROOT_SIGNAL_MISSING'); }, reason => { throw reason; })]);
        assert.equal(rootSettled, false);
      } catch (reason) { progress?.fail(reason); throw reason; }
      finally {
        orphanRelease.resolve();
        await cleanupObserved(assert.rejects(incomplete));
      }
      assert.deepEqual(client.stats, zero());
      facts.push({ id: 'PJ04-NESTED', variant: `legacy/prepare=${prepare}/busy-orphan-transitive-drain-caught-root-rollback-undefined`, pids: [] });
      step('transaction', 'PJ04-FAULT');
      await assert.rejects(db.transaction(access(a), async tx => {
        await tx.db.insert(organizations).values({ organizationId: a, id: 9027, value: 'adapter024-swallowed' });
        try { await tx.db.execute(sql`SELECT 1/0`, 'raw'); } catch { /* Driver must reject the root anyway. */ }
      }));
      assert.deepEqual(client.stats, zero());
      step('transaction', 'PJ04-FAULT');
      await assert.rejects(db.transaction(access(a), async tx => {
        await tx.db.insert(organizations).values({ organizationId: b, id: 9024, value: 'adapter024-spoof' });
      }));
      assert.deepEqual(client.stats, zero());

      const entered = Promise.withResolvers<void>(), release = Promise.withResolvers<void>();
      step('gate', 'PJ04-GATE');
      let settled = false;
      const pending = db.transaction(access(a), async tx => { await pid(tx); entered.resolve(); await release.promise; });
      void pending.then(() => { settled = true; }, () => { settled = true; });
      let contender: Promise<number> | undefined;
      try {
        await Promise.race([entered.promise, pending.then(() => { throw new Error('POSTGRES_JS_024_BUSY_SIGNAL_MISSING'); }, reason => { throw reason; })]);
        const beforeBegins = begins, beforeAuthorizations = authorizer.calls;
        contender = db.transaction(access(b), async () => 1);
        await fastReject(contender, 'POSTGRES_JS_BUSY');
        assert.equal(authorizer.calls, beforeAuthorizations + 1); assert.equal(begins, beforeBegins); assert.equal(client.stats.waiting, 0);
        assert.equal(settled, false);
      } catch (reason) { progress?.fail(reason); throw reason; }
      finally {
        release.resolve();
        try { await cleanupObserved(pending); }
        finally { await contender?.catch(() => undefined); }
      }
      facts.push({ id: 'PJ04-GATE', variant: `legacy/prepare=${prepare}/busy-no-queue`, pids: [] });
      const lateRelease = Promise.withResolvers<void>();
      step('authorization', 'PJ04-AUTH');
      const late: { pending: Promise<number> | undefined } = { pending: undefined };
      try {
        await db.transaction(access(a), async () => { late.pending = lateRelease.promise.then(() => db.transaction(access(a), async () => 1)); });
        const beforeLate = authorizer.calls;
        lateRelease.resolve(); assert(late.pending !== undefined);
        await assert.rejects(late.pending, code('TENANT_SCOPE_CLOSED')); assert.equal(authorizer.calls, beforeLate);
      } finally { lateRelease.resolve(); await late.pending?.catch(() => undefined); }
      facts.push({ id: 'PJ04-AUTH', variant: `legacy/prepare=${prepare}/late-closed-no-reauthorization`, pids: [] });
      step('shutdown', 'PJ04-GATE');
      await db.shutdown(); await db.shutdown();
      await assert.rejects(db.transaction(access(a), async () => 1), code('POSTGRES_JS_CLOSED'));

      const contextualSql = root(prepare);
      step('construction', 'PJ04-DATA');
      const contextual = adapter.createPostgresJsContextDatabase({ sql: contextualSql, relations, ownership, context, authorizer: contextualAuthorizer });
      step('authorization', 'PJ04-AUTH');
      await assert.rejects(contextual.transaction({ profile: 'organization', principal: a, candidates: { organization: b } }, async () => { callbacks++; }), code('CONTEXT_ACCESS_DENIED'));
      step('authorization', 'PJ04-AUTH');
      await assert.rejects(contextual.transaction({ profile: 'accounts', principal: a, candidates: { accounts: [] } }, async () => { callbacks++; }), code('CONTEXT_EMPTY_DENIED'));
      assert.equal(callbacks, 0); assert.deepEqual(contextualSql.stats, zero());
      step('transaction', 'PJ04-DATA');
      for (const [tenant, expected] of [[a, 1], [b, 2], [a, 1]] as const) await contextual.transaction({ profile: 'organization', principal: tenant }, async tx => {
        assert.deepEqual(await tx.db.select({ id: organizations.id }).from(organizations), [{ id: expected }]);
      });
      for (const [tenant, expected, child] of [[a, 1, 11], [b, 2, 12]] as const) await contextual.transaction({ profile: 'accounts', principal: tenant }, async (tx, metadata) => {
        step('query', 'PJ04-DATA');
        assert(Object.isFrozen(metadata.values.accounts));
        const rows = await tx.db.query.accounts.findMany({ with: { children: true } });
        assert.deepEqual(rows.map(row => ({ id: row.id, children: row.children.map(item => item.id) })), [{ id: expected, children: [child] }]);
      });
      for (const empty of [false, true]) await contextual.transaction({ profile: 'optional', principal: a, ...(empty ? { candidates: { accounts: [] } } : {}) }, async (tx, metadata) => {
        step('query', 'PJ04-DATA');
        assert.equal(Object.hasOwn(metadata.values, 'accounts'), empty);
        if (empty) { assert.deepEqual(metadata.values.accounts, []); assert(Object.isFrozen(metadata.values.accounts)); }
        const guc = await tx.db.execute<{ value: string | null }>(sql`SELECT NULLIF(current_setting('app.account_scope',true),'') AS value`, 'objects');
        assert.equal(guc[0]!.value, empty ? '{}' : null);
        assert.deepEqual(await tx.db.select({ id: organizations.id }).from(organizations), [{ id: 1 }]);
      });
      step('shutdown', 'PJ04-DATA'); await contextual.shutdown();
      facts.push({ id: 'PJ04-DATA', variant: `context/prepare=${prepare}/A-B-A`, pids: [] });
      facts.push({ id: 'PJ04-DATA', variant: `context/prepare=${prepare}/relations-array-optional-empty-omitted`, pids: [] });

      const dirtySql = root(prepare, { 'app.user_id': '22222222-2222-4222-8222-222222222222' });
      step('construction', 'PJ04-SETUP');
      const dirty = adapter.createPostgresJsContextDatabase({ sql: dirtySql, relations, ownership, context, authorizer: contextualAuthorizer });
      let dirtyCallbacks = 0;
      step('transaction', 'PJ04-SETUP');
      await assert.rejects(dirty.transaction({ profile: 'organization', principal: a }, async () => { dirtyCallbacks++; }), code('TENANT_SESSION_CONTEXT_PRESENT'));
      assert.equal(dirtyCallbacks, 0); assert.deepEqual(dirtySql.stats, zero()); await dirty.shutdown();
      facts.push({ id: 'PJ04-SETUP', variant: `context/prepare=${prepare}/real-session-residue-omitted-dimension`, pids: [] });
    }

    const compositionSql = root(true);
    step('construction', 'PJ04-AUTH');
    let resourceCalls = 0, databaseCalls = 0, matchedQueries = 0, mismatchedQueries = 0, deniedQueries = 0, revoked = false;
    const resource = contextRuntime.createContextRuntime({ context, authorizer: {
      async authorize(request) { resourceCalls++; return contextualAuthorizer.authorize(request); },
    } });
    const composition = adapter.createPostgresJsContextDatabase({ sql: compositionSql, relations, ownership, context, authorizer: {
      async authorize(request) { databaseCalls++; return revoked ? null : contextualAuthorizer.authorize(request); },
    } });
    step('authorization', 'PJ04-AUTH');
    await resource.run({ profile: 'organization', principal: a }, async metadata => {
      step('transaction', 'PJ04-AUTH');
      await composition.transaction({ profile: 'organization', principal: a }, async (tx, databaseMetadata) => {
        contextRuntime.assertContextScopeEqual(context, metadata, databaseMetadata);
        matchedQueries++; assert.deepEqual(await tx.db.select({ id: organizations.id }).from(organizations), [{ id: 1 }]);
      });
      step('transaction', 'PJ04-AUTH');
      await assert.rejects(composition.transaction({ profile: 'organization', principal: b }, async (tx, databaseMetadata) => {
        contextRuntime.assertContextScopeEqual(context, metadata, databaseMetadata); mismatchedQueries++;
        await tx.db.select().from(organizations);
      }), code('CONTEXT_SCOPE_MISMATCH'));
      revoked = true;
      step('authorization', 'PJ04-AUTH');
      await assert.rejects(composition.transaction({ profile: 'organization', principal: a }, async () => { deniedQueries++; }), code('CONTEXT_ACCESS_DENIED'));
    });
    assert.equal(resourceCalls, 1); assert.equal(databaseCalls, 3); assert.equal(matchedQueries, 1); assert.equal(mismatchedQueries, 0); assert.equal(deniedQueries, 0);
    assert.deepEqual(compositionSql.stats, zero()); await composition.shutdown();
    facts.push({ id: 'PJ04-AUTH', variant: 'context/resource-to-database/reauthorize-equality-mismatch-revocation-before-query', pids: [] });

    const captureSql = root(true), authorized = Promise.withResolvers<{ tenantId: string }>();
    step('construction', 'PJ04-CAPTURE');
    const capturedOptions = { sql: captureSql, relations, ownership, authorizer: { authorize: () => authorized.promise }, settingKey: 'app.tenant_id', tenantIdType: 'uuid' as const };
    const captured = adapter.createPostgresJsTenantDatabase(capturedOptions);
    const transactionOptions: { accessMode: 'read only' | 'read write' } = { accessMode: 'read only' };
    step('transaction', 'PJ04-CAPTURE');
    const checking = captured.transaction(access(a), async (tx, metadata) => {
      assert(Object.isFrozen(metadata)); assert.equal(metadata.tenantId, a);
      const readonly = await tx.db.execute<{ mode: string }>(sql`SELECT current_setting('transaction_read_only') AS mode`, 'objects');
      assert.equal(readonly[0]!.mode, 'on'); assert.deepEqual(await tx.db.select({ id: organizations.id }).from(organizations), [{ id: 1 }]);
    }, transactionOptions);
    try {
      assert.deepEqual(captureSql.stats, zero());
      capturedOptions.settingKey = 'pg.invalid'; transactionOptions.accessMode = 'read write';
    } catch (reason) { progress?.fail(reason); throw reason; }
    finally {
      authorized.resolve({ tenantId: a });
      await cleanupObserved(checking);
    }
    await captured.shutdown();
    facts.push({ id: 'PJ04-CAPTURE', variant: 'legacy/options-and-config-captured-before-authorizer-settlement/read-only', pids: [] });

    for (const faulty of [0, 1, 2]) {
      step('construction', 'PJ04-SETUP');
      const client = root(true, {});
      const dimensions = Object.fromEntries(['a', 'b', 'c'].map((name, index) => [name, { settingKey: index === faulty ? 'adapter024_invalid' : `app.adapter024_${name}`, type: 'text' as const }]));
      assert.throws(() => adapter.createPostgresJsContextDatabase({ sql: client, relations, ownership,
        context: { dimensions, profiles: { faults: { allowed: ['a', 'b', 'c'], required: ['a', 'b', 'c'], empty: {} } } },
        authorizer: { async authorize() { return { profile: 'faults', values: { a: 'A', b: 'A', c: 'A' } }; } } }), code('CONTEXT_CONFIG_INVALID'));
      assert.deepEqual(client.stats, zero());
      facts.push({ id: 'PJ04-SETUP', variant: `context/invalid-setting-key-rejected-at-construction-${faulty + 1}-of-3`, pids: [] });
    }

    for (const faulty of [0, 1, 2]) {
      step('construction', 'PJ04-SETUP');
      const setters: string[] = []; let callbacks = 0;
      const expected = ['ACK_A', 'ACK_B', 'ACK_C'][faulty];
      const client = root(true, {}, query => { if (query.includes('pg_catalog.set_config(')) setters.push(query); }, value => value === expected ? 'WRONG_ACK' : value);
      const db = adapter.createPostgresJsContextDatabase({ sql: client, relations, ownership,
        context: { dimensions: { a: { settingKey: 'app.adapter024_a', type: 'text' }, b: { settingKey: 'app.adapter024_b', type: 'text' }, c: { settingKey: 'app.adapter024_c', type: 'text' } },
          profiles: { faults: { allowed: ['a', 'b', 'c'], required: ['a', 'b', 'c'], empty: {} } } },
        authorizer: { async authorize() { return { profile: 'faults', values: { a: 'ACK_A', b: 'ACK_B', c: 'ACK_C' } }; } } });
      step('transaction', 'PJ04-SETUP');
      await assert.rejects(db.transaction({ profile: 'faults', principal: a }, async () => { callbacks++; }), code('TENANT_TRANSACTION_COMMAND_UNCONFIRMED'));
      // One statement writes all three values; the mismatch is detected at each position.
      assert.deepEqual(setters, ['SELECT pg_catalog.set_config($1, $2, true) AS c0, pg_catalog.set_config($3, $4, true) AS c1, pg_catalog.set_config($5, $6, true) AS c2']);
      assert.equal(callbacks, 0); assert.deepEqual(client.stats, zero()); await db.shutdown();
      facts.push({ id: 'PJ04-SETUP', variant: `context/public-value-transform-ack-mismatch-${faulty + 1}-of-3`, pids: [] });
    }

    step('transaction', 'PJ04-FAULT');
    const faultSql = root(true), faultDb = adapter.createPostgresJsTenantDatabase({ sql: faultSql, relations, ownership, authorizer,
      settingKey: 'app.tenant_id', tenantIdType: 'uuid' });
    let commitWorkFinished = false;
    await assert.rejects(faultDb.transaction(access(a), async tx => {
      await tx.db.execute(sql`INSERT INTO adapter024.deferred_child(id,parent_id) VALUES(24,9999)`, 'raw');
      commitWorkFinished = true;
    }));
    assert.equal(commitWorkFinished, true); assert.deepEqual(faultSql.stats, zero()); await faultDb.shutdown();
    facts.push({ id: 'PJ04-FAULT', variant: 'legacy/deferred-constraint-at-commit/independent-admin-oracle-required', pids: [] });

    step('transaction', 'PJ04-FAULT');
    const timeoutSql = root(true, { statement_timeout: 200 });
    const timeoutDb = adapter.createPostgresJsTenantDatabase({ sql: timeoutSql, relations, ownership, authorizer, settingKey: 'app.tenant_id', tenantIdType: 'uuid' });
    await assert.rejects(timeoutDb.transaction(access(a), async tx => { await tx.db.execute(sql`SELECT pg_sleep(1)`, 'raw'); }), reason => nativeState(reason) === '57014');
    assert.deepEqual(timeoutSql.stats, zero()); await timeoutDb.shutdown();
    facts.push({ id: 'PJ04-FAULT', variant: 'legacy/native-statement-timeout/no-retry', pids: [] });

    // Opaque byte transport only: no PostgreSQL framing, ACK fabrication, driver
    // monkeypatch or SQL in the debug callback. Its one signal is consumed outside it.
    const sockets = new Set<import('node:net').Socket>();
    step('transport', 'PJ04-FAULT');
    let transportAccepted = 0;
    let transportPrimary: { reason: unknown } | undefined;
    const transportFailures: unknown[] = [];
    const transport = createServer(front => {
      transportAccepted++;
      const back = connect({ host: endpoint.host, port: endpoint.port });
      for (const socket of [front, back]) {
        sockets.add(socket); socket.on('error', () => {}); socket.once('close', () => sockets.delete(socket));
      }
      front.pipe(back); back.pipe(front);
    });
    transport.on('error', reason => { append(transportFailures, reason); });
    let transportPending: Promise<void> | undefined;
    const drop = async () => {
      const results = await Promise.allSettled([...sockets].map(socket => new Promise<void>(resolve => {
        if (socket.closed) { resolve(); return; }
        socket.once('close', () => resolve()); socket.destroy();
      })));
      for (const result of results) if (result.status === 'rejected') append(transportFailures, result.reason);
    };
    try {
      await new Promise<void>((resolve, reject) => {
        transport.once('error', reject); transport.listen({ host: '127.0.0.1', port: 0 }, () => { transport.off('error', reject); resolve(); });
      });
      const address = transport.address(); assert(address !== null && typeof address !== 'string');
      progress?.wire(1, { acceptedPairs: transportAccepted, listenerListening: transport.listening });
      const setupSent = Promise.withResolvers<void>();
      const client = root(true, {}, query => { if (query.startsWith('SELECT NULLIF(pg_catalog.current_setting(')) setupSent.resolve(); }, undefined, address.port);
      const db = adapter.createPostgresJsTenantDatabase({ sql: client, relations, ownership, authorizer, settingKey: 'app.tenant_id', tenantIdType: 'uuid' });
      let callbacks = 0;
      step('transaction', 'PJ04-FAULT');
      const pending = db.transaction(access(a), async () => { callbacks++; });
      transportPending = pending; void pending.catch(() => undefined);
      await Promise.race([setupSent.promise, pending.then(() => { throw new Error('POSTGRES_JS_024_SETUP_SIGNAL_MISSING'); }, reason => { throw reason; })]);
      assert(sockets.size >= 2);
      step('transport', 'PJ04-FAULT');
      await drop();
      if (transportFailures.length > 0) throw transportStop;
      await assert.rejects(pending); assert.equal(callbacks, 0); assert.deepEqual(client.stats, zero());
      let replacement = 0;
      await db.transaction(access(b), async tx => {
        replacement = await pid(tx); assert.deepEqual(await tx.db.select({ id: organizations.id }).from(organizations), [{ id: 2 }]);
      });
      await db.shutdown(); await client.end({ timeout: 2 }); assert.deepEqual(client.stats, zero());
      facts.push({ id: 'PJ04-FAULT', variant: 'legacy/setup-opaque-transport-drop/work0-next-tenant-clean', pids: [replacement] });
    } catch (reason) { if (reason !== transportStop) { progress?.fail(reason); transportPrimary = { reason }; } }
    finally {
      // Each owned step is attempted even if a previous step rejects. A pending
      // transaction's rejection was expected/checked by the body; only drain it.
      try { await drop(); } catch (reason) { append(transportFailures, reason); }
      try { await transportPending?.then(() => undefined, () => undefined); }
      catch (reason) { append(transportFailures, reason); }
      try {
        if (transport.listening) await new Promise<void>((resolve, reject) => transport.close(reason => reason === undefined ? resolve() : reject(reason)));
      } catch (reason) { append(transportFailures, reason); }
      try { assert.equal(transport.listening, false); } catch (reason) { append(transportFailures, reason); }
      try { assert.equal(sockets.size, 0); } catch (reason) { append(transportFailures, reason); }
      progress?.wire(1, { acceptedPairs: transportAccepted, listenerListening: transport.listening });
      for (const reason of transportFailures) progress?.fail(reason, 'cleanup');
    }
    if (transportPrimary !== undefined || transportFailures.length > 0) {
      // Defer the single decision until Sql teardown too, rather than nesting a
      // transport AggregateError in place of the original body reason.
      primary = transportPrimary;
      for (const reason of transportFailures) append(cleanupFailures, reason);
      throw transportStop;
    }

    // An independent Sql is the witness; no unowned backend IDs or driver monkeypatch.
    const victimSql = root(true), witnessSql = root(true);
    step('transaction', 'PJ04-CONCURRENT');
    const make = (client: import('postgres').Sql) => adapter.createPostgresJsTenantDatabase({ sql: client, relations, ownership, authorizer,
      settingKey: 'app.tenant_id', tenantIdType: 'uuid' });
      const victim = make(victimSql), witness = make(witnessSql);
    await witness.transaction(access(b), async tx => { assert.deepEqual(await tx.db.select({ id: organizations.id }).from(organizations), [{ id: 2 }]); });
    const sleeping = Promise.withResolvers<number>();
    let cancellationReason: { reason: unknown } | undefined;
    const cancellation = victim.transaction(access(a), async tx => {
      sleeping.resolve(await pid(tx));
      try { await tx.db.execute(sql`SELECT pg_sleep(10)`, 'raw'); }
      catch (reason) { cancellationReason = { reason }; throw reason; }
    });
    void cancellation.then(() => undefined, () => undefined);
    let canceledPid = 0;
    try {
      canceledPid = await Promise.race([sleeping.promise, cancellation.then(() => { throw new Error('POSTGRES_JS_024_CANCEL_SIGNAL_MISSING'); }, reason => { throw reason; })]);
      await witness.transaction(access(b), async tx => {
        let delivered = false;
        const deadline = Date.now() + 3500;
        while (!delivered && Date.now() < deadline) {
          await tx.db.execute(sql`SELECT pg_stat_clear_snapshot()`, 'objects');
          const rows = await tx.db.execute<{ canceled: boolean }>(sql`SELECT pg_cancel_backend(pid) AS canceled FROM pg_stat_activity WHERE pid=${canceledPid} AND usename=current_user AND wait_event='PgSleep'`, 'objects');
          delivered = rows.length === 1 && rows[0]!.canceled;
          if (!delivered) await delay(5);
        }
        assert.equal(delivered, true);
        assert.deepEqual(await tx.db.select({ id: organizations.id }).from(organizations), [{ id: 2 }]);
      });
    } finally { await cancellation.then(() => undefined, () => undefined); }
    await assert.rejects(cancellation, reason => cancellationReason !== undefined && Object.is(reason, cancellationReason.reason) && nativeState(reason) === '57014');
    assert.deepEqual(victimSql.stats, zero());
    let cancelReplacement = 0;
    await victim.transaction(access(b), async tx => { cancelReplacement = await pid(tx); assert.deepEqual(await tx.db.select({ id: organizations.id }).from(organizations), [{ id: 2 }]); });
    assert.notEqual(canceledPid, cancelReplacement);
    facts.push({ id: 'PJ04-FAULT', variant: 'legacy/native-cancel-via-owned-witness/identity-next-tenant-clean', pids: [canceledPid, cancelReplacement] });
    const entered = Promise.withResolvers<number>(), release = Promise.withResolvers<void>();
    let completed = false;
    const disconnectPrimary = new Error('adapter024-work-after-disconnect');
    const pending = victim.transaction(access(a), async tx => {
      entered.resolve(await pid(tx)); await release.promise;
      assert.throws(() => tx.db, code('TENANT_SCOPE_CLOSED')); throw disconnectPrimary;
    });
    void pending.then(() => { completed = true; }, () => { completed = true; });
    let oldPid = 0;
    try {
      oldPid = await Promise.race([entered.promise, pending.then(() => { throw new Error('POSTGRES_JS_024_DISCONNECT_SIGNAL_MISSING'); }, reason => { throw reason; })]);
      await witness.transaction(access(b), async tx => {
        const result = await tx.db.execute<{ killed: boolean }>(sql`SELECT pg_terminate_backend(${oldPid}) AS killed`, 'objects');
        assert.equal(result[0]!.killed, true);
        assert.deepEqual(await tx.db.select({ id: organizations.id }).from(organizations), [{ id: 2 }]);
      });
      const deadline = Date.now() + 4000;
      while (victimSql.stats.connections !== 0 && Date.now() < deadline) await delay(5);
      assert.equal(victimSql.stats.connections, 0); assert.equal(completed, false);
      await fastReject(victim.transaction(access(b), async () => 1), 'POSTGRES_JS_QUARANTINING');
    } catch (reason) { progress?.fail(reason); throw reason; }
    finally {
      release.resolve();
      await cleanupObserved(assert.rejects(pending, reason => reason instanceof AggregateError && reason.errors[0] === disconnectPrimary));
    }
    assert.deepEqual(victimSql.stats, zero());
    let newPid = 0;
    await victim.transaction(access(b), async tx => { newPid = await pid(tx); });
    assert.notEqual(oldPid, newPid); assert(witnessSql.stats.connections > 0);
    await victim.shutdown(); await witness.shutdown();
    facts.push({ id: 'PJ04-FAULT', variant: 'legacy/disconnect-during-work/drain-before-reuse/independent-witness', pids: [oldPid, newPid] });
    facts.push({ id: 'PJ04-CONCURRENT', variant: 'two-dedicated-Sql/fault-isolation', pids: [oldPid, newPid] });

    // Four closed protocol cases; five new native pools, not a shadow adapter.
    const wireRoot = (port: number, oracle = false) => {
      step('construction');
      const client = postgres({ host: endpoint.host, port, database: endpoint.database, user: endpoint.user, password: endpoint.password,
        ssl: false, prepare: true, max: 1, idle_timeout: 0, max_lifetime: 0, connect_timeout: 3, queue_timeout: 3, query_timeout: 20,
        onnotice: false, connection: { application_name: 'rls-private-024-wire', statement_timeout: oracle ? 1500 : 4000, lock_timeout: oracle ? 500 : 2000 } });
      roots.push(client); progress?.root(roots.length, 'UNKNOWN'); return client;
    };
    const oracle = wireRoot(endpoint.port, true);
    const oracleDeadline = async <T>(operation: Promise<T>): Promise<T> => {
      void operation.catch(() => undefined);
      let timer: ReturnType<typeof setTimeout> | undefined;
      try { return await Promise.race([operation, new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('PJ04_WIRE_ORACLE_TIMEOUT')), 2000); })]); }
      finally { clearTimeout(timer); }
    };
    const readMarker = (id: number) => oracleDeadline(oracle.begin(async tx => {
      await tx`SELECT set_config('app.tenant_id',${a},true)`;
      return tx<{ value: string }[]>`SELECT value FROM context_fixture.organizations WHERE organization_id=${a} AND id=${id}`;
    }));
    const readBaseline = async () => {
      for (const [tenant, expected] of [[a, 1], [b, 2]] as const) await oracleDeadline(oracle.begin(async tx => {
        await tx`SELECT set_config('app.tenant_id',${tenant},true)`;
        const rows = await tx<{ id: number }[]>`SELECT id FROM context_fixture.organizations ORDER BY id`;
        assert.deepEqual(Array.from(rows), [{ id: expected }]);
      }));
    };
    const restoreCommit = async (required: boolean) => {
      await oracleDeadline(oracle.begin(async tx => {
        await tx`SELECT set_config('app.tenant_id',${a},true)`;
        const rows = await tx<{ id: number }[]>`DELETE FROM context_fixture.organizations WHERE organization_id=${a} AND id=904101 AND value='pj04-wire-commit' RETURNING id`;
        if (required) assert.equal(rows.length, 1);
        else assert(rows.length <= 1);
      }));
      assert.equal((await readMarker(904101)).length, 0);
    };
    const rollbackProbe = async (id: number) => {
      const marker = new Error('PJ04_WIRE_ORACLE_PROBE_ROLLBACK');
      await assert.rejects(oracleDeadline(oracle.begin(async tx => {
        await tx`SELECT set_config('app.tenant_id',${a},true)`;
        await tx`INSERT INTO context_fixture.organizations(organization_id,id,value) VALUES(${a},${id},'pj04-wire-oracle-probe')`;
        throw marker;
      })), reason => Object.is(reason, marker));
      assert.equal((await readMarker(id)).length, 0);
    };
    for (const [index, id, value, mode] of [
      [0, 904101, 'pj04-wire-commit', 'COMMIT'], [1, 904102, 'pj04-wire-root-error', 'ERROR'],
      [2, 904103, 'pj04-wire-root-undefined', 'UNDEFINED'], [3, 904104, 'pj04-wire-child-error', 'CHILD'],
    ] as const) {
      const wireCase = ['PJ04-WIRE-COMMIT-LOST-ACK', 'PJ04-WIRE-ROOT-ROLLBACK-ERROR', 'PJ04-WIRE-ROOT-ROLLBACK-UNDEFINED', 'PJ04-WIRE-CHILD-RECOVERY'][index]!;
      step('wire-baseline', wireCase);
      const events: string[] = [], emit = (event: string) => { events.push(event); progress?.event(wireCase, event); };
      const sentinel = mode === 'UNDEFINED' ? undefined : new Error('PJ04_WIRE_WORK_PRIMARY');
      let scenarioPrimary: { reason: unknown } | undefined;
      const scenarioCleanup: unknown[] = [];
      let wire: Awaited<ReturnType<WireFactory>> | undefined;
      const sampleWire = (drain = 'UNKNOWN') => {
        if (!progress || !wire) return;
        try { progress.wire(index + 2, wire.snapshot(), drain); }
        catch { progress.wire(index + 2, {}, drain); }
      };
      let db: Adapter.PostgresJsTenantDatabase<typeof relations> | undefined;
      let running: Promise<unknown> | undefined;
      let contender: Promise<unknown> | undefined, reuse: Promise<unknown> | undefined;
      let restored = false;
      const deadline = Promise.withResolvers<never>(); void deadline.promise.catch(() => undefined);
      const watchdog = setTimeout(() => deadline.reject(new Error('PJ04_WIRE_SCENARIO_TIMEOUT')), 12000);
      const watch = async <T>(operation: Promise<T>): Promise<T> => {
        void operation.catch(() => undefined); return Promise.race([operation, deadline.promise]);
      };
      try {
        step('wire-baseline', wireCase);
        await watch(readBaseline());
        step('wire-oracle', wireCase);
        const before = await watch(readMarker(id)); assert.equal(before.length, 0);
        assert.equal(endpoint.host, '127.0.0.1');
        step('wire-create', wireCase);
        wire = await wireFactories.witness({ host: '127.0.0.1', port: endpoint.port }, wireFactories.gate);
        sampleWire();
        const currentWire = wire, client = wireRoot(wire.port);
        db = adapter.createPostgresJsTenantDatabase({ sql: client, relations, ownership, authorizer, settingKey: 'app.tenant_id', tenantIdType: 'uuid' });
        const armed = Promise.withResolvers<ReturnType<typeof currentWire.arm>>();
        void armed.promise.catch(() => undefined);
        let old = 0, rootCalls = 0, publicSettled = false, fulfilled = 0, childSettled = false;
        const targetTag = mode === 'COMMIT' ? 'COMMIT' : 'ROLLBACK';
        const arm = () => { const target = currentWire.arm(targetTag); emit('armed'); armed.resolve(target); };
        step('wire-running', wireCase);
        progress?.root(roots.length, 'UNKNOWN', undefined, 'PENDING');
        running = db.transaction(access(a), async tx => {
          rootCalls++; old = await pid(tx);
          if (mode === 'CHILD') {
            const child = tx.transaction(async nested => {
              await nested.db.insert(organizations).values({ organizationId: a, id, value }); arm(); throw sentinel;
            });
            void child.then(() => { childSettled = true; }, () => { childSettled = true; });
            await assert.rejects(child, reason => Object.is(reason, sentinel));
            return 'parent-attempted-success';
          }
          await tx.db.insert(organizations).values({ organizationId: a, id, value }); arm();
          if (mode !== 'COMMIT') throw sentinel;
          return 'work-returned';
        });
        const currentRoot = roots.length;
        const settled = running.then(result => { publicSettled = true; fulfilled++; progress?.root(currentRoot, 'UNKNOWN', undefined, 'FULFILLED'); return { ok: true as const, result }; }, reason => {
          publicSettled = true; progress?.root(currentRoot, 'UNKNOWN', undefined, 'REJECTED');
          progress?.rejection(reason, mode === 'COMMIT' ? undefined : { value: sentinel });
          return { ok: false as const, reason: reason as unknown };
        });
        step('wire-held', wireCase);
        const target = await watch(Promise.race([armed.promise, settled.then(() => { throw new Error('PJ04_WIRE_NOT_ARMED'); })]));
        const held = await watch(Promise.race([target.held, settled.then(() => { throw new Error('PJ04_WIRE_NOT_PENDING'); })]));
        assert.equal(held.frameBytes, mode === 'COMMIT' ? 12 : 14); assert.equal(held.targetForwardedBytes, 0);
        emit('frame-held'); assert.equal(publicSettled, false);
        if (mode === 'CHILD') assert.equal(childSettled, false);
        sampleWire();
        step('wire-oracle', wireCase);
        const heldRows = await watch(readMarker(id));
        assert.deepEqual(Array.from(heldRows), mode === 'COMMIT' ? [{ value }] : []);
        if (mode !== 'COMMIT') await watch(rollbackProbe(id));
        emit('oracle-confirmed'); assert.equal(publicSettled, false);
        const expectedGate = mode === 'ERROR' || mode === 'UNDEFINED' ? 'POSTGRES_JS_QUARANTINING' : 'POSTGRES_JS_BUSY';
        step('wire-gate', wireCase);
        contender = db.transaction(access(b), async () => { throw new Error('PJ04_WIRE_UNEXPECTED_GATE_ENTRY'); });
        await watch(fastReject(contender, expectedGate));
        emit('gate-denied'); assert.equal(publicSettled, false);
        if (mode === 'CHILD') assert.equal(childSettled, false);
        const beforeReuse = currentWire.snapshot().acceptedPairs; assert.equal(beforeReuse, 1);
        step('wire-drop', wireCase);
        await watch(target.drop()); emit('pair-dropped');
        sampleWire();
        step('wire-outcome', wireCase);
        const outcome = await watch(settled); assert.equal(outcome.ok, false);
        if (outcome.ok) throw new Error('PJ04_WIRE_FALSE_FULFILLMENT');
        let secondaryCount = 0;
        if (mode !== 'COMMIT') {
          assert(outcome.reason instanceof AggregateError);
          const reasons: readonly unknown[] = outcome.reason.errors;
          assert(reasons.length >= 2 && Object.hasOwn(reasons, '0') && Object.is(reasons[0], sentinel));
          assert(reasons.every((reason, i) => reasons.findIndex(other => Object.is(other, reason)) === i));
          assert(reasons.slice(1).every(reason => !Object.is(reason, sentinel)));
          assert(reasons.slice(1).some(reason => reason instanceof Error
            && !['TenancyError', 'PostgresJsAdapterError', 'AssertionError'].includes(reason.name)));
          secondaryCount = reasons.length - 1;
        }
        emit('api-rejected'); assert.equal(rootCalls, 1); assert.equal(fulfilled, 0);
        const stats = { ...client.stats }; assert.deepEqual(stats, zero()); emit('stats-zero');
        assert.equal(currentWire.snapshot().acceptedPairs, 1);
        let next = 0;
        step('wire-reuse', wireCase);
        reuse = db.transaction(access(b), async tx => {
          next = await pid(tx); assert.notEqual(next, old);
          assert.deepEqual(await tx.db.select({ id: organizations.id }).from(organizations), [{ id: 2 }]);
          const guc = await tx.db.execute<{ tenant: string }>(sql`SELECT current_setting('app.tenant_id') AS tenant`, 'objects');
          assert.equal(guc[0]!.tenant, b);
        });
        await watch(reuse);
        const afterReuse = currentWire.snapshot().acceptedPairs; assert.equal(afterReuse, 2); emit('next-tenant-clean');
        step('wire-restore', wireCase);
        if (mode === 'COMMIT') await watch(restoreCommit(true));
        else assert.equal((await watch(readMarker(id))).length, 0);
        await watch(readBaseline()); restored = true; emit('baseline-restored');
        step('shutdown', wireCase);
        await watch(db.shutdown()); await watch(client.end({ timeout: 2 }));
        step('wire-close', wireCase);
        await watch(currentWire.close()); const end = currentWire.snapshot();
        progress?.wire(index + 2, end);
        assert.equal(end.listenerListening, false); assert.equal(end.livePairs, 0); assert.equal(end.failed, false); assert.equal(end.pairDropCount, 1);
        emit('witness-closed');
        protocolWitnesses.push({ id: ['PJ04-WIRE-COMMIT-LOST-ACK', 'PJ04-WIRE-ROOT-ROLLBACK-ERROR', 'PJ04-WIRE-ROOT-ROLLBACK-UNDEFINED', 'PJ04-WIRE-CHILD-RECOVERY'][index]!,
          targetTag, ...held, pairId: target.pairId, oldPid: old, newPid: next, publicPendingAtHold: true, gateDeniedBeforeDrop: true, pairDropCount: end.pairDropCount,
          oracleBeforeCount: before.length, oracleHeldCount: heldRows.length, oracleAfterRestoreCount: 0, conflictProbe: mode === 'COMMIT' ? 'NOT_APPLICABLE' : 'INSERT_ROLLED_BACK',
          serverOutcome: mode === 'COMMIT' ? 'COMMITTED' : mode === 'CHILD' ? 'CHILD_ROLLED_BACK' : 'ROOT_ROLLED_BACK',
          apiOutcome: mode === 'COMMIT' ? 'REJECTED_COMMIT_UNKNOWN' : 'REJECTED_PRIMARY_AND_SECONDARY', publicFulfilledCount: fulfilled,
          primaryIdentity: mode === 'COMMIT' ? 'NOT_APPLICABLE' : mode === 'UNDEFINED' ? 'UNDEFINED_PRESERVED' : 'ERROR_PRESERVED',
          secondaryDistinct: mode !== 'COMMIT', secondaryCount, rootCallbackCount: rootCalls, pairsBeforeExplicitReuse: beforeReuse, pairsAfterExplicitReuse: afterReuse,
          statsAfterFault: stats, nextTenantClean: true, baselineRestored: true, witnessClosed: true, events });
      } catch (reason) { progress?.fail(reason); scenarioPrimary = { reason }; }
      finally {
        clearTimeout(watchdog);
        // Abort owned transport before awaiting potentially still-pending work.
        step('wire-close', wireCase);
        try { await wire?.close(); } catch (reason) { progress?.fail(reason, 'cleanup'); append(scenarioCleanup, reason); }
        sampleWire();
        let drainTimer: ReturnType<typeof setTimeout> | undefined;
        step('wire-drain', wireCase);
        try {
          await Promise.race([Promise.allSettled([running, contender, reuse]), new Promise<never>((_, reject) => {
            drainTimer = setTimeout(() => reject(new Error('PJ04_WIRE_DRAIN_TIMEOUT')), 4000);
          })]);
          if (running !== undefined || contender !== undefined || reuse !== undefined) sampleWire('FULFILLED');
        } catch (reason) { sampleWire('REJECTED'); progress?.fail(reason, 'cleanup'); append(scenarioCleanup, reason); }
        finally { clearTimeout(drainTimer); }
        step('shutdown', wireCase);
        try { await db?.shutdown(); } catch (reason) { progress?.fail(reason, 'cleanup'); append(scenarioCleanup, reason); }
        if (mode === 'COMMIT' && !restored) {
          step('wire-restore', wireCase);
          try { await restoreCommit(false); } catch (reason) { progress?.fail(reason, 'cleanup'); append(scenarioCleanup, reason); }
        }
      }
      if (scenarioPrimary !== undefined || scenarioCleanup.length) {
        primary = scenarioPrimary;
        for (const reason of scenarioCleanup) append(cleanupFailures, reason);
        throw transportStop;
      }
    }
  } catch (reason) { if (reason !== transportStop) { progress?.fail(reason); primary = { reason }; } }
  finally {
    progress?.partial(facts, protocolWitnesses); sampleRoots();
    for (const client of roots) {
      let ended = false;
      step('root-end'); progress?.root(roots.indexOf(client) + 1, 'PENDING');
      try { await client.end({ timeout: 2 }); ended = true; progress?.root(roots.indexOf(client) + 1, 'FULFILLED'); }
      catch (reason) { progress?.root(roots.indexOf(client) + 1, 'REJECTED'); progress?.fail(reason, 'cleanup'); append(cleanupFailures, reason); }
      try {
        step('root-stats');
        const snapshot = client.stats;
        progress?.root(roots.indexOf(client) + 1, ended ? 'FULFILLED' : 'REJECTED', snapshot);
        assert.deepEqual(snapshot, zero());
        if (ended) closedRoots.push({ root: roots.indexOf(client) + 1, ...snapshot });
      } catch (reason) { progress?.fail(reason, 'cleanup'); append(cleanupFailures, reason); }
    }
    cleanupConfirmed = cleanupFailures.length === 0 && closedRoots.length === roots.length;
  }
  const reasons: unknown[] = [];
  if (primary !== undefined) append(reasons, primary.reason);
  for (const reason of cleanupFailures) append(reasons, reason);
  if (reasons.length === 1) throw reasons[0];
  if (reasons.length > 1) throw new AggregateError(reasons, 'Postgres.js owned consumer cleanup failed.');
  step('helper-validation', 'NONE');
  assert.equal(protocolWitnesses.length, 4); assert.equal(roots.length, 24); assert.equal(closedRoots.length, 24);
  // A future invocation reaches this literal only after all four real witnesses.
  return { facts, cleanupConfirmed, lostAck: 'COMMIT_ACK_LOSS_MEASURED' as const, individualLifecycleAcks: 'NOT_EXPOSED' as const,
    resources: { created: roots.length, closed: closedRoots }, protocolWitnesses };
}
