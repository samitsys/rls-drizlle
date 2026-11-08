// Private focal probe only. This is not a production adapter or a SQL interception layer.
import assert from 'node:assert/strict';
import postgres from 'postgres';
import type { Sql } from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import type { PostgresJsTransaction } from 'drizzle-orm/postgres-js';
import { eq, sql } from 'drizzle-orm';
import { ContextScope } from '../../src/context/context-scope.js';
import type { ContextAccessRequest } from '../../src/contracts.js';
import { ContextFixtureAuthorizer, fixtureContext } from './context-fixture.js';
import { contextRelations, organizations, identities } from './context-test-schema.js';
import { CONTEXT_IDS as ids, CONTEXT_KEYS } from './context-fixture-cases.js';
import type { Command, Docker, PostgresFixture } from './postgres-harness.js';

const extraDDL = `CREATE SCHEMA probe022;
CREATE TABLE probe022.parent(id integer PRIMARY KEY);
CREATE TABLE probe022.deferred_child(id integer PRIMARY KEY,parent_id integer REFERENCES probe022.parent(id) DEFERRABLE INITIALLY DEFERRED);
GRANT USAGE ON SCHEMA probe022 TO fixture_app;
GRANT SELECT,INSERT,DELETE ON ALL TABLES IN SCHEMA probe022 TO fixture_app;`;

/** Closed actions on a command retained from THIS fixture's verified setup.
 * No public arbitrary SQL/admin callback. Password/command never enter evidence.
 * Existing harness remains byte-for-byte intact; these extra tables are probe-owned.
 */
export class ProbeDocker implements Docker {
  #admin: Command | undefined;
  constructor(private readonly delegate: Docker) {}
  async call(command: Command) {
    if (command.phase === 'query-admin' && command.input?.includes('CREATE ROLE fixture_app LOGIN PASSWORD')) {
      assert.equal(this.#admin, undefined); this.#admin = command;
      return this.delegate.call({ ...command, input: command.input + '\n' + extraDDL });
    }
    return this.delegate.call(command);
  }
  async action(fixture: PostgresFixture, kind: 'sessions' | 'deferred-oracle' | 'terminate', pid?: number): Promise<unknown> {
    await fixture.endpoint(); // ownership/container/endpoint revalidated before each action
    assert.ok(this.#admin);
    let query: string;
    if (kind === 'sessions') query = "SELECT COALESCE(json_agg(pid ORDER BY pid),'[]') FROM pg_stat_activity WHERE datname='fixture' AND usename='fixture_app';";
    else if (kind === 'deferred-oracle') query = 'SELECT count(*)::int FROM probe022.deferred_child;';
    else {
      assert.ok(Number.isSafeInteger(pid) && pid! > 0);
      query = `SELECT COALESCE(bool_and(pg_terminate_backend(pid)),false) FROM pg_stat_activity WHERE datname='fixture' AND usename='fixture_app' AND pid=${pid};`;
    }
    const result = await this.delegate.call({ ...this.#admin, input: query });
    assert.equal(result.exit, 0); return JSON.parse(result.stdout) as unknown;
  }
}

type Tx = PostgresJsTransaction<typeof contextRelations>;
type Profile = keyof typeof fixtureContext.profiles;
interface Fact { readonly id: string; readonly facts: Readonly<Record<string, unknown>>; }

export async function probePostgresJs(fixture: PostgresFixture, admin: ProbeDocker, facts: Fact[]): Promise<void> {
  const roots: Sql[] = [];
  try {
    const endpoint = await fixture.endpoint();
    const authorizer = new ContextFixtureAuthorizer();
    const scope = new ContextScope(fixtureContext, authorizer);
    const a = { profile: 'organization' as const, principal: authorizer.principalA };
    const b = { profile: 'organization' as const, principal: authorizer.principalB };
    for (const prepare of [true, false]) {
      const root = postgres({ host: endpoint.host, port: endpoint.port, database: endpoint.database, user: endpoint.user, password: endpoint.password,
        ssl: false, max: 1, idle_timeout: 0, max_lifetime: 0, connect_timeout: 2, query_timeout: 4, queue_timeout: 4,
        connection: { application_name: 'rls-private-022', search_path: 'pg_catalog', statement_timeout: 3000, lock_timeout: 2000, idle_in_transaction_session_timeout: 3000 }, onnotice: false, prepare });
      roots.push(root);
      await root`SELECT 1`; // Warm up driver's own type discovery before isolating Drizzle's mutations.
      const beforeParsers = { ...root.options.parsers }, beforeSerializers = { ...root.options.serializers };
      const db = drizzle({ client: root, relations: contextRelations });
      const changedParsers = Object.keys(root.options.parsers).filter(k => root.options.parsers[Number(k)] !== beforeParsers[Number(k)]).map(Number).sort((a, b) => a - b);
      const changedSerializers = Object.keys(root.options.serializers).filter(k => root.options.serializers[Number(k)] !== beforeSerializers[Number(k)]).map(Number).sort((a, b) => a - b);
      assert.deepEqual(changedParsers, [1082, 1083, 1114, 1184]); assert.deepEqual(changedSerializers, [1082, 1083, 1114, 1184]);
      const capturedParsers = { ...root.options.parsers }, capturedSerializers = { ...root.options.serializers };
      let protectedQueries = 0, transactions = 0, authorizationsAtEntry = 0;
      const clean = async () => {
        for (const key of CONTEXT_KEYS) {
          const rows = await root<{ value: string | null }[]>`SELECT NULLIF(pg_catalog.current_setting(${key},true),'') AS value`;
          assert.equal(rows.command, 'SELECT'); assert.equal(rows.count, 1); assert.equal(rows[0]!.value, null);
        }
      };
      const pidOf = async (tx: Tx) => {
        const rows = await tx.execute<{ pid: number }>(sql`SELECT pg_backend_pid() AS pid`, 'objects'); assert.equal(rows.length, 1); return rows[0]!.pid;
      };
      const run = <K extends Profile, T>(access: ContextAccessRequest<K>, work: (tx: Tx, pid: number) => Promise<T>, fault?: 'preflight' | 'last-setter') =>
        scope.execute(access, async (_metadata, settings) => {
          assert.ok(authorizer.calls > authorizationsAtEntry); authorizationsAtEntry = authorizer.calls; transactions++;
          return db.transaction(async tx => {
            const pid = await pidOf(tx);
            if (fault === 'preflight') await tx.execute(sql`SELECT pg_catalog.set_config('app.user_id',${ids.subjectB},true)`, 'raw');
            for (const key of CONTEXT_KEYS) {
              const rows = await tx.execute<{ value: string | null }>(sql`SELECT NULLIF(pg_catalog.current_setting(${key},true),'') AS value`, 'raw');
              assert.equal(rows.command, 'SELECT'); assert.equal(rows.count, 1); assert.equal(rows[0]!.value, null, 'PREFLIGHT_RESIDUE');
            }
            for (const [i, setting] of settings.entries()) {
              const key = fault === 'last-setter' && i === settings.length - 1 ? 'role' : setting.settingKey;
              const value = fault === 'last-setter' && i === settings.length - 1 ? 'probe022_role_does_not_exist' : setting.value;
              const rows = await tx.execute<{ value: string }>(sql`SELECT pg_catalog.set_config(${key},${value},true) AS value`, 'raw');
              assert.equal(rows.command, 'SELECT'); assert.equal(rows.count, 1); assert.equal(rows[0]!.value, setting.value);
            }
            assert.equal(await pidOf(tx), pid); return work(tx, pid);
          });
        });
      await clean();
      const role = await root<{ current: string; session: string; super: boolean; bypass: boolean }[]>`SELECT current_user AS current,session_user AS session,r.rolsuper AS super,r.rolbypassrls AS bypass FROM pg_roles r WHERE rolname=current_user`;
      assert.deepEqual(Array.from(role), [{ current: 'fixture_app', session: 'fixture_app', super: false, bypass: false }]);
      const seenPids: number[] = [], preparation: { command: string; name: string; prepared: number }[] = [];
      for (const [request, id] of [[a, 1], [b, 2]] as const) await run(request, async (tx, pid) => {
        protectedQueries++; assert.deepEqual(await tx.select({ id: organizations.id }).from(organizations), [{ id }]);
        const raw = await tx.execute<{ id: number; pid: number }>(sql`SELECT id,pg_backend_pid() AS pid FROM context_fixture.organizations`, 'raw');
        assert.deepEqual(Array.from(raw), [{ id, pid }]);
        const prepared = await tx.select({ id: organizations.id }).from(organizations).where(eq(organizations.id, id)).prepare('probe022_explicit').execute();
        assert.deepEqual(prepared, [{ id }]);
        const catalog = await tx.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM pg_prepared_statements WHERE statement LIKE '%organizations%'`, 'objects');
        preparation.push({ command: raw.command, name: raw.statement.name, prepared: catalog[0]!.n });
        // RC.5 execute() explicitly passes name:false; a named builder is a
        // separate path, and postgres4 pool prepare:false suppresses naming.
        assert.equal(raw.statement.name, '');
        if (prepare) assert.ok(catalog[0]!.n > 0);
        else assert.equal(catalog[0]!.n, 0);
        seenPids.push(pid); assert.equal(await pidOf(tx), pid);
      });
      // Observe wire/catalog behavior; a builder name is not a wire name.
      facts.push({ id: 'B3R-PREPARE', facts: { prepare, preparation, samePid: seenPids[0] === seenPids[1], changedParsers, changedSerializers } });
      let calls = 0;
      const beforeDenied = transactions, beforeQueries = protectedQueries;
      for (const access of [
        { profile: 'organization' as const, principal: null },
        { profile: 'organization' as const, principal: {} },
        { profile: 'organization' as const, principal: authorizer.principalA, candidates: { organization: ids.organizationB } },
        { profile: 'accounts' as const, principal: authorizer.principalA, candidates: { accounts: [] } },
      ]) await assert.rejects(run(access, async () => { calls++; }));
      assert.equal(calls, 0); assert.equal(transactions, beforeDenied); assert.equal(protectedQueries, beforeQueries);
      for (const candidates of [undefined, { accounts: [] }]) await run({ profile: 'optional_allow', principal: authorizer.principalA, ...(candidates === undefined ? {} : { candidates }) }, async tx => {
        assert.deepEqual(await tx.select({ id: identities.id }).from(identities), [{ id: 1 }]);
        assert.deepEqual(await tx.select().from(organizations), []);
      });
      await run(a, async (tx, pid) => {
        assert.deepEqual(await tx.insert(organizations).values({ organizationId: ids.organizationA, id: 100, value: 'probe022' }).returning({ id: organizations.id }), [{ id: 100 }]);
        assert.deepEqual(await tx.update(organizations).set({ value: 'probe022_updated' }).where(eq(organizations.id, 100)).returning({ id: organizations.id }), [{ id: 100 }]);
        assert.deepEqual(await tx.delete(organizations).where(eq(organizations.id, 100)).returning({ id: organizations.id }), [{ id: 100 }]);
        assert.equal(await pidOf(tx), pid);
        await tx.transaction(async child => {
          assert.equal(await pidOf(child), pid);
          await child.transaction(async grandchild => { assert.equal(await pidOf(grandchild), pid); });
          await assert.rejects(child.transaction(async grandchild => {
            await grandchild.insert(organizations).values({ organizationId: ids.organizationA, id: 102, value: 'probe022_nested_rollback' });
            throw new Error('CHILD_ROLLBACK');
          }), /CHILD_ROLLBACK/);
          assert.deepEqual(await child.select({ id: organizations.id }).from(organizations), [{ id: 1 }]);
        });
      });
      await fixture.oracleContext();
      const callbackReason = new Error('CALLBACK_ROLLBACK');
      await assert.rejects(run(a, async tx => {
        await tx.insert(organizations).values({ organizationId: ids.organizationA, id: 103, value: 'probe022_callback_rollback' }); throw callbackReason;
      }), e => e === callbackReason);
      await fixture.oracleContext(); await clean();
      // Crucial integrity oracle: swallowing a query rejection must NOT produce transaction success.
      let caught = false, successes = 0;
      await assert.rejects(run(a, async tx => {
        await tx.insert(organizations).values({ organizationId: ids.organizationA, id: 104, value: 'probe022_before_error' });
        try { await tx.execute(sql`SELECT 1/0`, 'raw'); } catch { caught = true; }
        return 'must-not-succeed';
      }).then(value => { successes++; return value; }));
      assert.equal(caught, true); assert.equal(successes, 0); await fixture.oracleContext(); await clean();
      const full = { profile: 'accounts_subject' as const, principal: authorizer.principalA };
      for (const fault of ['preflight', 'last-setter'] as const) {
        let callbacks = 0;
        await assert.rejects(run(full, async () => { callbacks++; }, fault)); assert.equal(callbacks, 0); await clean(); await fixture.oracleContext();
      }
      let commitCallbacks = 0;
      await assert.rejects(run(a, async tx => {
        commitCallbacks++; await tx.execute(sql`INSERT INTO probe022.deferred_child(id,parent_id) VALUES (1,999)`, 'raw'); return 'callback-completed';
      }));
      assert.equal(commitCallbacks, 1); assert.equal(await admin.action(fixture, 'deferred-oracle'), 0); await clean();
      let disconnectedCallbacks = 0, oldPid = 0;
      await assert.rejects(run(a, async (tx, pid) => {
        disconnectedCallbacks++; oldPid = pid; assert.equal(await admin.action(fixture, 'terminate', pid), true);
        await tx.execute(sql`SELECT 1`, 'raw'); return 'must-not-succeed';
      }));
      assert.equal(disconnectedCallbacks, 1);
      const newPid = await run(b, async (_tx, pid) => pid); assert.notEqual(newPid, oldPid); await clean(); await fixture.oracleContext();
      const dates = await run(a, tx => tx.execute<{ d: string; ts: string; tz: string; t: string }>(sql`SELECT DATE '2026-11-07' AS d,TIMESTAMP '2026-11-07 12:00:00' AS ts,TIMESTAMPTZ '2026-11-07 12:00:00+00' AS tz,TIME '12:00:00' AS t`, 'raw'));
      for (const v of Object.values(dates[0]!)) assert.equal(typeof v, 'string');
      // The public maps are proxies in postgres4; compare their captured own
      // entries/function identities, not proxy-versus-plain object brands.
      assert.deepEqual({ ...root.options.parsers }, capturedParsers);
      assert.deepEqual({ ...root.options.serializers }, capturedSerializers);
      facts.push({ id: 'B3R-SEMANTICS', facts: { prepare, protectedQueries, transactions, authorizations: authorizer.calls, deniedBeforeTransaction: true,
        caughtSqlRejected: true, serialTwoLevelSavepoints: true, deferredCommitRejected: true, disconnectedCallbacks, reconnection: newPid !== oldPid,
        callbackCommit: 'opaque', rollbackAck: 'opaque', lostAckWindow: 'not-measured', dateValues: Array.from(dates) } });
      await root.end({ timeout: 6 }); assert.deepEqual(root.stats, { connections: 0, opening: 0, idle: 0, leased: 0, waiting: 0 });
      assert.deepEqual(await admin.action(fixture, 'sessions'), []);
    }
  } finally {
    const closed = await Promise.allSettled(roots.map(root => root.end({ timeout: 6 })));
    assert.ok(closed.every(r => r.status === 'fulfilled'));
    for (const root of roots) assert.deepEqual(root.stats, { connections: 0, opening: 0, idle: 0, leased: 0, waiting: 0 });
    assert.deepEqual(await admin.action(fixture, 'sessions'), []);
    facts.push({ id: 'B3R-CLEANUP', facts: { poolsEnded: roots.length, sessionsAbsent: true } });
  }
}
