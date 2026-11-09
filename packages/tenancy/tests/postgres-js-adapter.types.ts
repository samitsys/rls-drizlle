import { defineRelations, sql } from 'drizzle-orm';
import { integer, pgTable, text } from 'drizzle-orm/pg-core';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { Pool } from 'pg';
import type { ReservedSql, Sql, TransactionSql } from 'postgres';
import { defineRlsContext } from '../src/index.js';
import { createPostgresJsContextDatabase, createPostgresJsTenantDatabase } from '../src/postgres-js/index.js';
import type { PostgresJsAdapterErrorCode, PostgresJsTenantDatabaseOptions } from '../src/postgres-js/index.js';

const items = pgTable('items', { id: integer('id').notNull(), tenant: text('tenant').notNull() });
const relations = defineRelations({ items });
type IsAny<T> = 0 extends (1 & T) ? true : false;
type NotAny<T> = IsAny<T> extends false ? true : false;

function types(client: Sql, reserved: ReservedSql, native: TransactionSql, pool: Pool, nodePg: NodePgDatabase<typeof relations>) {
  const options = { sql: client, relations, ownership: 'exclusive-consumer-owned-close-on-fault' as const,
    tenantIdType: 'text' as const, settingKey: 'app.tenant_id', authorizer: { async authorize() { return { tenantId: 'A' }; } } };
  const db = createPostgresJsTenantDatabase(options);
  const shutdown: Promise<void> = db.shutdown();
  const result: Promise<number> = db.transaction({ tenantId: 'A', principal: {} }, async (tx, metadata) => {
    const rows = await tx.db.select({ id: items.id }).from(items);
    const id: number = rows[0]!.id;
    const selected: NotAny<typeof rows> = true;
    const nested: number = await tx.transaction(async child => (await child.db.select().from(items))[0]!.id);
    const raw = await tx.db.execute<{ id: number }>(sql`select 1 as id`, 'raw');
    const rawNotAny: NotAny<typeof raw> = true;
    const count: number = raw.count;
    const rawId: number = raw[0]!.id;
    const wireName: string = raw.statement.name;
    const queried = await tx.db.query.items.findMany();
    const queryNotAny: NotAny<typeof queried> = true;
    const queryRowNotAny: NotAny<typeof queried[number]> = true;
    const queriedId: number = queried[0]!.id;
    const prepared = await tx.db.select().from(items).where(sql`${items.id} = ${sql.placeholder('id')}`).prepare('typed024').execute({ id: 1 });
    const preparedNotAny: NotAny<typeof prepared> = true;
    // @ts-expect-error pj04-column
    void items.unknown;
    // @ts-expect-error pj04-insert
    void tx.db.insert(items).values({ id: 'wrong', tenant: 'A' });
    // @ts-expect-error pj04-result
    const wrong: string = rows[0]!.id;
    // @ts-expect-error pj04-readonly
    metadata.tenantId = 'B';
    // @ts-expect-error pj04-client
    void tx.db.$client;
    // @ts-expect-error pj04-native-transaction
    void tx.db.transaction;
    // @ts-expect-error pj04-set-transaction
    void tx.db.setTransaction;
    // @ts-expect-error pj04-readonly-db
    tx.db = nodePg;
    void selected; void rawNotAny; void queryNotAny; void queryRowNotAny; void preparedNotAny; void wrong;
    void count; void rawId; void wireName; void queriedId;
    return id + nested;
  });
  // @ts-expect-error pj04-sync
  void db.transaction({ tenantId: 'A', principal: {} }, () => 1);
  // @ts-expect-error pj04-promise-result
  const wrongResult: Promise<string> = result;
  // @ts-expect-error pj04-reserved
  createPostgresJsTenantDatabase({ ...options, sql: reserved });
  // @ts-expect-error pj04-native-sql
  createPostgresJsTenantDatabase({ ...options, sql: native });
  // @ts-expect-error pj04-pool
  createPostgresJsTenantDatabase({ ...options, sql: pool });
  // @ts-expect-error pj04-node-pg
  createPostgresJsTenantDatabase({ ...options, sql: nodePg });
  const { ownership: omitted, ...withoutOwnership } = options;
  // @ts-expect-error pj04-ownership-omitted
  createPostgresJsTenantDatabase(withoutOwnership);
  // @ts-expect-error pj04-ownership-boolean
  createPostgresJsTenantDatabase({ ...options, ownership: true });
  // @ts-expect-error pj04-ownership-literal
  createPostgresJsTenantDatabase({ ...options, ownership: 'shared' });
  const context = defineRlsContext({ dimensions: {
    tenant: { settingKey: 'app.tenant_id', type: 'text' }, accounts: { settingKey: 'app.accounts', type: 'uuid[]' },
  }, profiles: { scoped: { allowed: ['tenant', 'accounts'], required: ['tenant'], empty: { accounts: 'allow' } } } });
  const contextual = createPostgresJsContextDatabase({ sql: client, relations, context,
    ownership: 'exclusive-consumer-owned-close-on-fault', authorizer: { async authorize() { return { profile: 'scoped', values: { tenant: 'A', accounts: [] } }; } } });
  void contextual.transaction({ profile: 'scoped', principal: {} }, async (_tx, metadata) => {
    const tenant: string = metadata.values.tenant;
    // @ts-expect-error pj04-scalar-array
    const scalar: string = metadata.values.accounts;
    // @ts-expect-error pj04-array-readonly
    metadata.values.accounts?.push('x');
    // @ts-expect-error pj04-profile-readonly
    metadata.profile = 'scoped';
    void tenant; void scalar;
  });
  // @ts-expect-error pj04-profile
  void contextual.transaction({ profile: 'missing', principal: {} }, async () => 1);
  const typed: PostgresJsTenantDatabaseOptions<typeof relations> = options;
  const errorCode: PostgresJsAdapterErrorCode = 'POSTGRES_JS_CLOSED';
  void typed; void errorCode; void shutdown; void wrongResult; void omitted;
}
void types;
