// Compile-only public root-client route; never executed and no client impersonation.
import postgres from 'postgres';
import type { Sql, TransactionSql, ReservedSql, ISql } from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import type { PostgresJsSession } from 'drizzle-orm/postgres-js';
import { sql } from 'drizzle-orm';
import type { ContextMetadata } from '../src/contracts.js';
import { contextRelations as relations, identities } from './support/context-test-schema.js';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Assert<T extends true> = T;
type NotAny<T> = 0 extends (1 & T) ? false : true;
type D = { readonly subject: { readonly settingKey: 'app.user_id'; readonly type: 'uuid' } };
type P = { readonly identity: { readonly allowed: readonly ['subject']; readonly required: readonly ['subject']; readonly empty: {} } };
declare const metadata: ContextMetadata<D, P, 'identity'>;
declare const reserved: ReservedSql;
declare const transaction: TransactionSql;
const client = postgres({ max: 1 });
const db = drizzle({ client, relations });
type RootSession = PostgresJsSession<Sql, typeof relations>;
type TransactionSession = PostgresJsSession<TransactionSql, typeof relations>;
const sessions: [Assert<Equal<RootSession['client'], Sql>>, Assert<Equal<TransactionSession['client'], TransactionSql>>] = [true, true];
// @ts-expect-error negative=session-isql
type InvalidISql = PostgresJsSession<ISql, typeof relations>;
// @ts-expect-error negative=session-object
type InvalidObject = PostgresJsSession<object, typeof relations>;
// @ts-expect-error negative=session-reserved
type InvalidReserved = PostgresJsSession<ReservedSql, typeof relations>;
// @ts-expect-error negative=driver-reserved
drizzle({ client: reserved, relations });
// @ts-expect-error negative=driver-transaction
drizzle({ client: transaction, relations });
async function inference() {
  const result = await db.transaction(async tx => {
    const rows = await tx.select().from(identities);
    const inserted = await tx.insert(identities).values({ userId: metadata.values.subject, id: 10, value: 'v' }).returning({ id: identities.id });
    const raw = await tx.execute<{ id: number }>(sql`SELECT ${identities.id} FROM ${identities}`, 'objects');
    const prepared = await tx.select({ id: identities.id }).from(identities).prepare('types022').execute();
    const related = await tx.query.accounts.findMany({ with: { children: true } });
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
