// Private installed-artifact test. Never reads .env or receives administrator credentials.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import pg from 'pg';
import { defineRlsContext, TenancyError } from '@rls-drizzle/tenancy-internal';
import { createContextDatabase } from '@rls-drizzle/tenancy-internal/drizzle';
import { defineRelations, sql, eq } from 'drizzle-orm';
import { pgSchema, integer, text, uuid } from 'drizzle-orm/pg-core';

assert.equal(process.version, 'v26.13.0');
assert(!Object.keys(process.env).some(key => key.startsWith('PG') || key === 'DATABASE_URL'));

const CASES = ['ROLE', 'OUTSIDE', 'IDENTITY', 'ORGANIZATION', 'ACCOUNTS_A', 'ACCOUNTS_B',
  'HEALTHY_REUSE', 'CROSS_WRITE', 'CRUD_ROLLBACK', 'EMPTY_DENY', 'CONCURRENT',
  'native-second', 'native-last', 'ack-second', 'ack-last', 'CLEAN_FINAL'];
const I = { oa: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', ob: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  sa: '11111111-1111-4111-8111-111111111111', sb: '22222222-2222-4222-8222-222222222222',
  aa: '33333333-3333-4333-8333-333333333333', ab: '44444444-4444-4444-8444-444444444444' };
const KEYS = ['app.account_scope', 'app.tenant_id', 'app.user_id'];
const PREFLIGHT = "SELECT NULLIF(pg_catalog.current_setting($1, true), '') AS tenant_context";
const SETTER = 'SELECT pg_catalog.set_config($1, $2, true) AS tenant_context';
const schema = pgSchema('rls017');
const users = schema.table('users', { id: integer('id').primaryKey(), subjectId: uuid('subject_id').notNull(), label: text('label').notNull() });
const organizations = schema.table('organizations', { id: integer('id').primaryKey(), organizationId: uuid('organization_id').notNull(), label: text('label').notNull() });
const contacts = schema.table('contacts', { id: integer('id').primaryKey(), organizationId: uuid('organization_id').notNull(),
  accountId: uuid('account_id').notNull(), subjectId: uuid('subject_id').notNull(), label: text('label').notNull() });
const relations = defineRelations({ users, organizations, contacts });
const context = defineRlsContext({ dimensions: {
  accounts: { settingKey: KEYS[0], type: 'uuid[]' }, organization: { settingKey: KEYS[1], type: 'uuid' }, subject: { settingKey: KEYS[2], type: 'uuid' },
}, profiles: {
  identity: { allowed: ['subject'], required: ['subject'], empty: {} },
  organization: { allowed: ['organization', 'subject'], required: ['organization'], empty: {} },
  accounts: { allowed: ['accounts', 'organization', 'subject'], required: ['accounts', 'organization', 'subject'], empty: { accounts: 'deny' } },
} });
const a = Object.freeze({ key: 'A' }), b = Object.freeze({ key: 'B' }), empty = Object.freeze({ key: 'EMPTY' }), organizationOnly = Object.freeze({ key: 'ORG_ONLY' });
const authorizer = { async authorize(request) {
  const who = request.principal;
  if (![a, b, empty, organizationOnly].includes(who) || who === organizationOnly && request.profile !== 'organization') return null;
  const subject = who === b ? I.sb : I.sa, organization = who === b ? I.ob : I.oa;
  return { profile: request.profile, values: request.profile === 'identity' ? { subject }
    : request.profile === 'organization' ? who === organizationOnly ? { organization } : { organization, subject }
      : { accounts: who === empty ? [] : [who === b ? I.ab : I.aa], organization, subject } };
} };
const access = (profile, principal = a) => ({ profile, principal });
const canon = x => x === null || typeof x !== 'object' ? JSON.stringify(x)
  : Array.isArray(x) ? '[' + x.map(canon).join(',') + ']' : '{' + Object.keys(x).sort().map(k => JSON.stringify(k) + ':' + canon(x[k])).join(',') + '}';
const sha = x => createHash('sha256').update(x).digest('hex');
const exact = (x, keys) => { assert(x && Object.getPrototypeOf(x) === Object.prototype); assert.deepEqual(Object.keys(x).sort(), [...keys].sort()); };
function state(error) { for (let i = 0; error && i < 6; i++, error = error.cause) if (['22012', '42501'].includes(error.code)) return error.code; return null; }
function failures(primary, cleanup) {
  const all = primary.present ? [primary.value] : [];
  for (const e of cleanup) if (!all.some(x => Object.is(x, e))) all.push(e);
  if (all.length === 1) throw all[0]; if (all.length) throw new AggregateError(all, 'PRIVATE_FAILURE');
}
const resources = new Set(); let created = 0, ended = 0;
// Same corrected pattern as014, locally defined (no test-internal/runtime imports).
function ownPool(uri, max = 1) {
  const p = new pg.Pool({ connectionString: uri, max, connectionTimeoutMillis: 5000, query_timeout: 5000,
    statement_timeout: 5000, lock_timeout: 2000, idleTimeoutMillis: 0, application_name: 'rls017-runtime' });
  const clients = new Set(); let errors = 0, emptyWaiter, closing;
  p.on('connect', c => clients.add(c)); p.on('error', () => { errors++; });
  p.on('remove', c => { if (clients.delete(c) && clients.size === 0) { const done = emptyWaiter; emptyWaiter = undefined; done?.(); } });
  const resource = { p, close() {
    closing ??= Promise.resolve().then(async () => {
      let primary = { present: false };
      try { await p.end(); } catch (error) { primary = { present: true, value: error }; }
      if (clients.size) await new Promise(resolve => { emptyWaiter = resolve; });
      failures(primary, []);
      assert.equal(p.totalCount, 0); assert.equal(p.waitingCount, 0); assert.equal(clients.size, 0); assert.equal(errors, 0);
      resources.delete(resource); ended++;
    }); return closing;
  } }; created++; resources.add(resource); return resource;
}
const settings = "SELECT pg_backend_pid() AS pid,NULLIF(current_setting('app.account_scope',true),'') AS accounts,NULLIF(current_setting('app.tenant_id',true),'') AS organization,NULLIF(current_setting('app.user_id',true),'') AS subject";
async function clean(pool) {
  const row = (await pool.query(settings)).rows[0]; assert(row); assert.equal(row.accounts, null); assert.equal(row.organization, null); assert.equal(row.subject, null); return row.pid;
}
async function txSettings(tx, principal, profile) {
  const row = (await tx.db.execute(sql.raw(settings), 'objects'))[0];
  assert.equal(row.subject, principal === organizationOnly ? null : principal === b ? I.sb : I.sa);
  assert.equal(row.organization, profile === 'identity' ? null : principal === b ? I.ob : I.oa);
  assert.equal(row.accounts, profile === 'accounts' ? '{' + (principal === b ? I.ab : I.aa) + '}' : null); return row.pid;
}
const ids = rows => rows.map(row => row.id).sort((x, y) => x - y);
let init, sequence = 0, parentSequence = 0, pending;
async function send(payload) {
  const body = { protocol: 1, runId: init.runId, binding: init.binding, sequence: ++sequence, ...payload };
  const message = { ...body, digest: sha(canon(body)) };
  await new Promise((resolve, reject) => process.send(message, error => error ? reject(new Error('PRIVATE_IPC')) : resolve()));
}
async function record(id, outcome, facts) {
  const continued = new Promise((resolve, reject) => { pending = { id, resolve, reject }; });
  void continued.catch(() => {}); await send({ kind: 'CASE', id, outcome, facts }); await continued;
}
async function fault(pool, db, id) {
  const target = id.endsWith('second') ? 2 : 3, native = id.startsWith('native');
  const client = await pool.connect(), original = client.query, descriptor = Object.getOwnPropertyDescriptor(client, 'query');
  const before = (await client.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
  let removed = 0, clientEnded = 0, works = 0, called = 0, confirmed = 0, rollback = 0, rollbackAck = 0, commit = 0;
  const events = [], preflights = [], setterKeys = [];
  let removeDone, endDone;
  const removedPromise = new Promise(resolve => { removeDone = resolve; }), endedPromise = new Promise(resolve => { endDone = resolve; });
  const onRemove = c => { if (c === client) { removed++; removeDone(); } };
  const onEnd = () => { clientEnded++; endDone(); };
  pool.on('remove', onRemove); client.once('end', onEnd);
  Object.defineProperty(client, 'query', { configurable: true, writable: true, value: (...args) => {
    const command = typeof args[0] === 'string' ? args[0] : '', values = Array.isArray(args[1]) ? args[1] : [];
    if (command === PREFLIGHT) { preflights.push(KEYS.indexOf(values[0])); events.push('preflight'); }
    else if (command === SETTER) { called++; setterKeys.push(KEYS.indexOf(values[0])); events.push('setter'); }
    else if (command === 'BEGIN') events.push('begin');
    else if (command === 'ROLLBACK') { rollback++; events.push('rollback'); }
    else if (command === 'COMMIT') commit++;
    if (command === SETTER && called === target && native) return Reflect.apply(original, client, ['SELECT 1/0']);
    const result = Reflect.apply(original, client, args);
    if (command !== SETTER && command !== 'ROLLBACK') return result;
    assert(result instanceof Promise);
    const ordinal = called;
    return result.then(reply => {
      if (command === 'ROLLBACK') { assert.equal(reply.command, 'ROLLBACK'); rollbackAck++; return reply; }
      assert.equal(reply.command, 'SELECT'); assert.equal(reply.rowCount, 1);
      assert.deepEqual(reply.fields.map(f => f.name), ['tenant_context']); assert.deepEqual(reply.rows, [{ tenant_context: String(values[1]) }]); confirmed++;
      return !native && ordinal === target ? { ...reply, rows: [{ tenant_context: 'WRONG_ACK' }] } : reply;
    });
  } });
  client.release(); let primary = { present: false }, observed, facts;
  const cleanup = [];
  try {
    try { await db.transaction(access('accounts'), async () => { works++; }); assert.fail('PRIVATE_EXPECTED_FAULT'); }
    catch (error) { observed = native ? state(error) : error instanceof TenancyError ? error.code : null; }
    assert.equal(observed, native ? '22012' : 'TENANT_TRANSACTION_COMMAND_UNCONFIRMED');
    await Promise.all([removedPromise, endedPromise]);
    assert.equal(works, 0); assert.equal(called, target); assert.equal(confirmed, native ? target - 1 : target);
    assert.deepEqual(preflights, [0, 1, 2]); assert.deepEqual(setterKeys, [0, 1, 2].slice(0, target)); assert.equal(events.indexOf('setter'), 4);
    assert.equal(rollback, 1); assert.equal(rollbackAck, 1); assert.equal(commit, 0); assert.equal(removed, 1); assert.equal(clientEnded, 1);
    const after = await clean(pool); assert.notEqual(after, before);
    facts = { target, native, sqlstate: native ? '22012' : null, code: native ? null : observed, works, called, confirmed,
      preflights, setterKeys, firstSetterIndex: 4, rollback, rollbackAck, commit, removed, clientEnded, before, after, clean: true };
  } catch (error) { primary = { present: true, value: error }; }
  finally {
    try {
      pool.removeListener('remove', onRemove); client.removeListener('end', onEnd);
      if (descriptor) Object.defineProperty(client, 'query', descriptor); else assert(Reflect.deleteProperty(client, 'query'));
      assert.equal(client.query, original); assert.deepEqual(Object.getOwnPropertyDescriptor(client, 'query'), descriptor);
    } catch (error) { cleanup.push(error); }
  }
  failures(primary, cleanup); return facts;
}
async function run() {
  const serial = ownPool(init.uri), parallel = ownPool(init.uri, 2), pool = serial.p;
  const db = createContextDatabase({ pool, relations, context, authorizer });
  const pdb = createContextDatabase({ pool: parallel.p, relations, context, authorizer });
  let failed = false;
  for (const id of CASES) {
    if (failed) { await record(id, 'NOT_RUN', {}); continue; }
    try {
      let facts;
      if (id === 'ROLE') {
        const row = (await pool.query("SELECT r.oid::int AS oid,session_user=current_user AS same,rolsuper,rolbypassrls,rolcreatedb,rolcreaterole,rolinherit,rolreplication,(SELECT count(*)::int FROM pg_auth_members WHERE member=r.oid OR roleid=r.oid) AS memberships,(EXISTS(SELECT FROM pg_class WHERE relowner=r.oid) OR EXISTS(SELECT FROM pg_namespace WHERE nspowner=r.oid) OR EXISTS(SELECT FROM pg_database WHERE datdba=r.oid)) AS owns FROM pg_roles r WHERE rolname=current_user")).rows[0];
        assert.deepEqual(row, { oid: init.roleOid, same: true, rolsuper: false, rolbypassrls: false, rolcreatedb: false, rolcreaterole: false, rolinherit: false, rolreplication: false, memberships: 0, owns: false }); facts = row;
      } else if (id === 'OUTSIDE' || id === 'CLEAN_FINAL') {
        const pid = await clean(pool), counts = [];
        for (const table of ['users', 'organizations', 'contacts']) counts.push((await pool.query('SELECT id FROM rls017.' + table)).rowCount);
        assert.deepEqual(counts, [0, 0, 0]); facts = { pid, counts, absent: 3 };
      } else if (['IDENTITY', 'ORGANIZATION', 'ACCOUNTS_A', 'ACCOUNTS_B'].includes(id)) {
        const principal = id === 'ACCOUNTS_B' ? b : a, profile = id === 'IDENTITY' ? 'identity' : id === 'ORGANIZATION' ? 'organization' : 'accounts';
        facts = await db.transaction(access(profile, principal), async tx => {
          const pid = await txSettings(tx, principal, profile);
          const u = ids(await tx.db.select({ id: users.id }).from(users)), o = ids(await tx.db.select({ id: organizations.id }).from(organizations));
          const c = id === 'ACCOUNTS_B' ? ids(await tx.db.select({ id: contacts.id }).from(contacts).prepare('external_contacts_b').execute())
            : ids(await tx.db.query.contacts.findMany());
          assert.deepEqual(u, [principal === b ? 2 : 1]); assert.deepEqual(o, profile === 'identity' ? [] : [principal === b ? 2 : 1]);
          assert.deepEqual(c, profile === 'accounts' ? [principal === b ? 3 : 1] : []);
          if (profile === 'accounts') assert.deepEqual(await tx.db.execute(sql`SELECT id FROM ${contacts} ORDER BY id`, 'objects'), c.map(n => ({ id: n })));
          return { pid, users: u, organizations: o, contacts: c, settings: profile === 'identity' ? 1 : profile === 'organization' ? 2 : 3 };
        });
        if (id === 'ORGANIZATION') {
          await db.transaction(access('organization', organizationOnly), async tx => {
            await txSettings(tx, organizationOnly, 'organization');
            assert.deepEqual(ids(await tx.db.select({ id: organizations.id }).from(organizations)), [1]);
            assert.deepEqual(await tx.db.select({ id: users.id }).from(users), []);
            assert.deepEqual(await tx.db.select({ id: contacts.id }).from(contacts), []);
          }); facts.optionalSubjectAbsent = true;
        }
      } else if (id === 'HEALTHY_REUSE') {
        const pids = [await clean(pool)];
        for (const principal of [a, b, a]) { pids.push(await db.transaction(access('accounts', principal), tx => txSettings(tx, principal, 'accounts'))); assert.equal(await clean(pool), pids[0]); }
        const client = await pool.connect();
        try { await client.query('BEGIN'); for (const [key, value] of [[KEYS[0], '{' + I.aa + '}'], [KEYS[1], I.oa], [KEYS[2], I.sa]]) await client.query('SELECT set_config($1,$2,true)', [key, value]);
          assert.equal((await client.query('ROLLBACK')).command, 'ROLLBACK'); } finally { client.release(); }
        pids.push(await clean(pool)); assert.equal(new Set(pids).size, 1); facts = { pids, units: 3, rollback: 1, absent: 3 };
      } else if (id === 'CROSS_WRITE') {
        let cause = null;
        await assert.rejects(db.transaction(access('accounts'), tx => tx.db.insert(contacts).values({ id: 90, organizationId: I.oa, subjectId: I.sa, accountId: I.ab, label: 'DENIED' })), error => {
          cause = error?.cause?.code; return error instanceof Error && cause === '42501';
        }); facts = { sqlstate: cause, causeDepth: 1, inserted: 0 };
      } else if (id === 'CRUD_ROLLBACK') {
        await db.transaction(access('accounts'), async tx => {
          assert.deepEqual(await tx.db.insert(contacts).values({ id: 91, organizationId: I.oa, accountId: I.aa, subjectId: I.sa, label: 'TEMP' }).returning({ id: contacts.id }), [{ id: 91 }]);
          assert.deepEqual(await tx.db.update(contacts).set({ label: 'UPDATED' }).where(eq(contacts.id, 91)).returning({ id: contacts.id }), [{ id: 91 }]);
          assert.deepEqual(await tx.db.delete(contacts).where(eq(contacts.id, 91)).returning({ id: contacts.id }), [{ id: 91 }]);
        });
        const sentinel = new Error('PRIVATE_ROLLBACK');
        await assert.rejects(db.transaction(access('accounts'), async tx => { await tx.db.update(contacts).set({ label: 'ROLLED_BACK' }); throw sentinel; }), error => Object.is(error, sentinel));
        facts = { inserted: 1, updated: 1, deleted: 1, rollbackIdentity: true };
      } else if (id === 'EMPTY_DENY') {
        let acquired = 0, works = 0; const onAcquire = () => { acquired++; }; pool.on('acquire', onAcquire);
        try { await assert.rejects(db.transaction(access('accounts', empty), async () => { works++; }), error => error instanceof TenancyError && error.code === 'CONTEXT_EMPTY_DENIED'); }
        finally { pool.removeListener('acquire', onAcquire); }
        assert.equal(acquired, 0); assert.equal(works, 0); facts = { acquired, works, code: 'CONTEXT_EMPTY_DENIED' };
      } else if (id === 'CONCURRENT') {
        let entered = 0, release, both; const pids = [], matches = [];
        const barrier = new Promise(resolve => { release = resolve; }), arrived = new Promise(resolve => { both = resolve; });
        const operations = [a, b].map(principal => pdb.transaction(access('accounts', principal), async tx => {
          pids.push(await txSettings(tx, principal, 'accounts')); if (++entered === 2) both(); await barrier;
          const found = ids(await tx.db.select({ id: contacts.id }).from(contacts)); assert.deepEqual(found, [principal === a ? 1 : 3]); matches.push(...found);
        }).catch(error => { both(); throw error; }));
        const settled = Promise.allSettled(operations); for (const operation of operations) void operation.catch(() => {});
        try { await arrived; assert.equal(entered, 2); assert.equal(new Set(pids).size, 2); } finally { release(); await settled; }
        assert((await settled).every(x => x.status === 'fulfilled')); assert.deepEqual(matches.sort(), [1, 3]); facts = { entered, pids, contacts: matches };
      } else facts = await fault(pool, db, id);
      await record(id, 'PASS', facts);
    } catch (error) { failed = true; await record(id, 'FAIL', { code: 'CASE_FAILED', sqlstate: state(error) }); }
  }
  const errors = []; for (const resource of [...resources]) try { await resource.close(); } catch (error) { errors.push(error); }
  failures({ present: false }, errors); assert.equal(resources.size, 0);
  await send({ kind: 'CLOSED', facts: { created, ended, total: 0, waiting: 0, tracked: 0, errors: 0 } });
  process.exitCode = failed ? 1 : 0; process.disconnect();
}
process.on('message', message => {
  try {
    if (!init) {
      exact(message, ['kind', 'protocol', 'runId', 'binding', 'sequence', 'uri', 'roleOid']);
      assert.equal(message.kind, 'INIT'); assert.equal(message.protocol, 1); assert.equal(message.sequence, 1);
      assert.match(message.runId, /^[a-f0-9]{32}$/); assert.match(message.binding, /^[a-f0-9]{64}$/); assert(Number.isSafeInteger(message.roleOid));
      const uri = new URL(message.uri); assert.match(decodeURIComponent(uri.username), /^rls017r_[a-f0-9]{24}$/); assert.match(uri.pathname, /^\/rls017_[a-f0-9]{24}$/);
      init = message; parentSequence = 1;
      void run().catch(async () => {
        const cleanup = []; for (const resource of [...resources]) try { await resource.close(); } catch (error) { cleanup.push(error); }
        try { await send({ kind: 'FAILED', facts: { code: 'WORKER_FAILED', cleanupFailed: cleanup.length > 0 } }); } finally { process.exitCode = 1; process.disconnect(); }
      }).catch(() => { process.exitCode = 1; if (process.connected) process.disconnect(); });
    } else {
      exact(message, ['kind', 'runId', 'binding', 'sequence', 'id']);
      assert.equal(message.kind, 'CONTINUE'); assert.equal(message.runId, init.runId); assert.equal(message.binding, init.binding); assert.equal(message.sequence, ++parentSequence);
      assert(pending && message.id === pending.id); const next = pending; pending = undefined; next.resolve();
    }
  } catch { pending?.reject(new Error('PRIVATE_PROTOCOL')); process.exitCode = 1; if (process.connected) process.disconnect(); }
});
process.on('disconnect', () => { pending?.reject(new Error('PRIVATE_DISCONNECT')); });
process.send({ kind: 'HELLO', protocol: 1, workerSha256: sha(readFileSync(new URL(import.meta.url))) }, error => { if (error) process.exitCode = 1; });
