import assert from 'node:assert/strict';
import * as adapter from '@rls-drizzle/tenancy-internal/postgres-js';
import { defineRlsContext } from '@rls-drizzle/tenancy-internal';
import { defineRelations, sql } from 'drizzle-orm';
import { integer, pgTable, text } from 'drizzle-orm/pg-core';
import type { ReservedSql, Sql, TransactionSql } from 'postgres';
// @ts-expect-error pj024-no-pg-peer
import type { Pool as AbsentPgPeer } from 'pg';
// @ts-expect-error pj024-no-nest-peer
import type { ModuleMetadata as AbsentNestPeer } from '@nestjs/common';

const items = pgTable('items', { id: integer('id').notNull(), tenant: text('tenant').notNull() });
const relations = defineRelations({ items });
type NotAny<T> = 0 extends (1 & T) ? false : true;

/** Compiled from the installed package, never called to perform SQL at import. */
function installedTypes(client: Sql, reserved: ReservedSql, native: TransactionSql) {
  const options = { sql: client, relations, ownership: 'exclusive-consumer-owned-close-on-fault' as const,
    tenantIdType: 'text' as const, settingKey: 'app.tenant_id', authorizer: { async authorize() { return { tenantId: 'A' }; } } };
  const db = adapter.createPostgresJsTenantDatabase(options);
  const shutdown: Promise<void> = db.shutdown();
  const result: Promise<number> = db.transaction({ tenantId: 'A', principal: {} }, async (tx, metadata) => {
    const rows = await tx.db.select({ id: items.id }).from(items);
    const notAny: NotAny<typeof rows> = true;
    const id: number = rows[0]!.id;
    const prepared = await tx.db.select().from(items).where(sql`${items.id} = ${sql.placeholder('id')}`).prepare('installed024').execute({ id: 1 });
    const raw = await tx.db.execute<{ id: number }>(sql`SELECT 1 AS id`, 'raw');
    const nativeRowList: NotAny<typeof raw> = true;
    const count: number = raw.count;
    const rawId: number = raw[0]!.id;
    const wireName: string = raw.statement.name;
    const related = await tx.db.query.items.findMany();
    const relationRowNotAny: NotAny<typeof related[number]> = true;
    const relatedId: number = related[0]!.id;
    // @ts-expect-error pj024-column
    void items.unknown;
    // @ts-expect-error pj024-value
    void tx.db.insert(items).values({ id: 'wrong', tenant: 'A' });
    // @ts-expect-error pj024-client
    void tx.db.$client;
    // @ts-expect-error pj024-native-transaction
    void tx.db.transaction;
    // @ts-expect-error pj024-readonly
    metadata.tenantId = 'B';
    // @ts-expect-error pj024-result
    const wrong: string = rows[0]!.id;
    void notAny; void nativeRowList; void prepared; void wrong; void count; void rawId; void wireName; void relationRowNotAny; void relatedId;
    return id;
  });
  // @ts-expect-error pj024-sync
  void db.transaction({ tenantId: 'A', principal: {} }, () => 1);
  // @ts-expect-error pj024-reserved
  adapter.createPostgresJsTenantDatabase({ ...options, sql: reserved });
  // @ts-expect-error pj024-native-sql
  adapter.createPostgresJsTenantDatabase({ ...options, sql: native });
  // @ts-expect-error pj024-ownership
  adapter.createPostgresJsTenantDatabase({ ...options, ownership: true });
  const context = defineRlsContext({ dimensions: { tenant: { settingKey: 'app.tenant_id', type: 'text' } },
    profiles: { tenant: { allowed: ['tenant'], required: ['tenant'], empty: {} } } });
  const contextual = adapter.createPostgresJsContextDatabase({ sql: client, relations, context,
    ownership: 'exclusive-consumer-owned-close-on-fault', authorizer: { async authorize() { return { profile: 'tenant', values: { tenant: 'A' } }; } } });
  // @ts-expect-error pj024-profile
  void contextual.transaction({ profile: 'wrong', principal: {} }, async () => 1);
  // @ts-expect-error pj024-promise-result
  const wrongPromise: Promise<string> = result;
  void shutdown; void wrongPromise;
}
void installedTypes;
// Absence imports are type-only negative witnesses, never runtime fallbacks.

export function inspectPostgresJs() {
  const exports = Object.keys(adapter).sort();
  assert.deepEqual(exports, ['PostgresJsAdapterError', 'createPostgresJsContextDatabase', 'createPostgresJsTenantDatabase']);
  return { exports, code: new adapter.PostgresJsAdapterError('POSTGRES_JS_CLOSED').code };
}
