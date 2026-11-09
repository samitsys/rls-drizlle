// Compile-only CJS declaration graph, not a CommonJS runtime support claim.
import driver = require('drizzle-orm/postgres-js');
import orm = require('drizzle-orm');
import pg = require('drizzle-orm/pg-core');
import type { Sql, TransactionSql, ReservedSql, ISql } from 'postgres';
import type { ContextMetadata } from '../src/contracts.js' with { 'resolution-mode': 'import' };

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Assert<T extends true> = T;
type NotAny<T> = 0 extends (1 & T) ? false : true;
type D = { readonly subject: { readonly settingKey: 'app.user_id'; readonly type: 'uuid' } };
type P = { readonly identity: { readonly allowed: readonly ['subject']; readonly required: readonly ['subject']; readonly empty: {} } };
declare const metadata: ContextMetadata<D, P, 'identity'>;
declare const client: Sql;
declare const reserved: ReservedSql;
declare const transaction: TransactionSql;
const identities = pg.pgTable('identities', { userId: pg.uuid('user_id').notNull(), id: pg.integer('id').notNull(), value: pg.text('value').notNull() });
const children = pg.pgTable('children', { parentId: pg.integer('parent_id').notNull(), id: pg.integer('id').notNull() });
const relations = orm.defineRelations({ identities, children }, r => ({ identities: { children: r.many.children({ from: r.identities.id, to: r.children.parentId }) } }));
const db = driver.drizzle({ client, relations });
type RootSession = driver.PostgresJsSession<Sql, typeof relations>;
type TransactionSession = driver.PostgresJsSession<TransactionSql, typeof relations>;
const sessions: [Assert<Equal<RootSession['client'], Sql>>, Assert<Equal<TransactionSession['client'], TransactionSql>>] = [true, true];
// @ts-expect-error negative=session-isql
type InvalidISql = driver.PostgresJsSession<ISql, typeof relations>;
// @ts-expect-error negative=session-object
type InvalidObject = driver.PostgresJsSession<object, typeof relations>;
// @ts-expect-error negative=session-reserved
type InvalidReserved = driver.PostgresJsSession<ReservedSql, typeof relations>;
// @ts-expect-error negative=driver-reserved
driver.drizzle({ client: reserved, relations });
// @ts-expect-error negative=driver-transaction
driver.drizzle({ client: transaction, relations });
async function inference() {
  const result = await db.transaction(async tx => {
    const rows = await tx.select().from(identities);
    const inserted = await tx.insert(identities).values({ userId: metadata.values.subject, id: 10, value: 'v' }).returning({ id: identities.id });
    const raw = await tx.execute<{ id: number }>(orm.sql`SELECT ${identities.id} FROM ${identities}`, 'objects');
    const prepared = await tx.select({ id: identities.id }).from(identities).prepare('types022').execute();
    const related = await tx.query.identities.findMany({ with: { children: true } });
    const checks: [Assert<NotAny<typeof tx>>, Assert<NotAny<typeof rows>>, Assert<Equal<(typeof rows)[number]['userId'], string>>,
      Assert<Equal<typeof inserted, { id: number }[]>>, Assert<Equal<(typeof raw)[number]['id'], number>>,
      Assert<Equal<typeof prepared, { id: number }[]>>, Assert<NotAny<(typeof related)[number]['children'][number]>>,
      Assert<Equal<(typeof related)[number]['children'][number]['parentId'], number>>] = [true, true, true, true, true, true, true, true];
    // @ts-expect-error negative=wrong-column
    tx.select({ bad: identities.unknown });
    // @ts-expect-error negative=wrong-insert
    tx.insert(identities).values({ userId: metadata.values.subject, id: 'wrong', value: 'v' });
    // @ts-expect-error negative=wrong-result
    const wrong: string = inserted[0]!.id;
    // @ts-expect-error negative=readonly-metadata
    metadata.values.subject = 'mutate';
    void [checks, wrong]; return { count: rows.length, profile: metadata.profile };
  });
  const exact: Assert<Equal<typeof result, { count: number; profile: 'identity' }>> = true; void exact;
}
void [sessions, inference];
export type NegativeSessionBounds = [InvalidISql, InvalidObject, InvalidReserved];
