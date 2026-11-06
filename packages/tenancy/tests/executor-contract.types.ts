import { defineRelations, sql } from 'drizzle-orm';
import { integer, pgTable, text } from 'drizzle-orm/pg-core';
import type { Pool } from 'pg';
import type { TenantDatabase, TenantDatabaseOptions, TenantTransactionOptions } from '@rls-drizzle/tenancy-internal/drizzle';
import type { TenantAuthorizer } from '../src/contracts.js';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Assert<T extends true> = T;
type NotAny<T> = 0 extends (1 & T) ? false : true;

const users = pgTable('users', { id: integer().primaryKey(), tenantId: text().notNull(), name: text().notNull() });
const posts = pgTable('posts', { id: integer().primaryKey(), userId: integer().notNull(), title: text().notNull() });
const relations = defineRelations({ users, posts }, r => ({
  users: { posts: r.many.posts({ from: r.users.id, to: r.posts.userId }) },
  posts: { author: r.one.users({ from: r.posts.userId, to: r.users.id, optional: false }) },
}));
declare const db: TenantDatabase<typeof relations>;
declare const pool: Pool;
declare const authorizer: TenantAuthorizer;
const access = { tenantId: 'claimed', principal: { subject: 'authenticated' } };
const options: TenantDatabaseOptions<typeof relations> = { pool, relations, authorizer, tenantIdType: 'text', settingKey: 'app.tenant_id' };
const txOptions: TenantTransactionOptions = { isolationLevel: 'serializable', accessMode: 'read write', deferrable: false };
void options;

async function inference() {
  const selected = await db.transaction(access, async (tx, tenant) => {
    const rows = await tx.db.select().from(users);
    const inserted = await tx.db.insert(users).values({ id: 1, tenantId: tenant.tenantId, name: 'name' }).returning({ id: users.id });
    const related = await tx.db.query.users.findMany({ with: { posts: true } });
    const raw = await tx.db.execute<{ id: number }>(sql`select ${users.id} from ${users} where ${users.tenantId} = ${tenant.tenantId}`);
    const prepared = await tx.db.select({ id: users.id }).from(users).prepare('contract_select').execute();
    const nested = await tx.transaction(async inner => inner.db.select({ id: users.id }).from(users));
    type Checks = [Assert<NotAny<typeof rows>>, Assert<NotAny<(typeof rows)[number]>>,
      Assert<Equal<(typeof rows)[number], { id: number; tenantId: string; name: string }>>,
      Assert<Equal<typeof inserted, { id: number }[]>>, Assert<Equal<(typeof related)[number]['posts'][number]['title'], string>>,
      Assert<NotAny<(typeof related)[number]['posts'][number]>>, Assert<Equal<(typeof raw)['rows'][number]['id'], number>>,
      Assert<NotAny<(typeof raw)['rows'][number]>>, Assert<Equal<typeof prepared, { id: number }[]>>,
      Assert<Equal<typeof nested, { id: number }[]>>, Assert<Equal<typeof tenant.tenantId, string>>];
    const checks: Checks = [true, true, true, true, true, true, true, true, true, true, true];
    void checks;
    return rows;
  }, txOptions);
  type Result = Assert<Equal<typeof selected, { id: number; tenantId: string; name: string }[]>>;
  const result: Result = true;
  void result;
}
void inference;

// The private checker verifies removal and repaired-mutation contraproofs for EVERY directive.
db.transaction(access, async ({ db: tx }, tenant) => {
  // @ts-expect-error negative=column
  tx.select({ invalid: users.missing });
  // @ts-expect-error negative=relation
  tx.query.users.findMany({ with: { missing: true } });
  // @ts-expect-error negative=value
  tx.insert(users).values({ id: 'wrong', tenantId: 'a', name: 'n' });
  // @ts-expect-error negative=return
  const wrong: string = (await tx.select({ id: users.id }).from(users))[0]!.id;
  void wrong;
  // @ts-expect-error negative=metadata
  tenant.tenantId = 'another';
  void tenant;
  return 1;
});
// @ts-expect-error negative=access
db.transaction(async () => 1);
// @ts-expect-error negative=access-type
db.transaction('tenant-only', async () => 1);
// @ts-expect-error negative=sync
db.transaction(access, () => 1);
// @ts-expect-error negative=result
db.transaction<string>(access, async () => 1);
// @ts-expect-error negative=isolation
db.transaction(access, async () => 1, { isolationLevel: 'invented' });
// @ts-expect-error negative=snapshot
db.transaction(access, async () => 1, { snapshot: 'not-supported' });
// @ts-expect-error negative=pool
void db.pool;
// @ts-expect-error negative=bypass
void db.withoutTenant;
// @ts-expect-error negative=run
void db.run;
// @ts-expect-error negative=factory-db
const arbitrary: TenantDatabaseOptions<typeof relations> = { pool, relations, authorizer, tenantIdType: 'text', settingKey: 'app.tenant_id', db: {} };
void arbitrary;
// @ts-expect-error negative=factory-cache
const cached: TenantDatabaseOptions<typeof relations> = { pool, relations, authorizer, tenantIdType: 'text', settingKey: 'app.tenant_id', cache: {} };
void cached;
