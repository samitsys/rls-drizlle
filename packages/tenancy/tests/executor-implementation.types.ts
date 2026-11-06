// Compile-only pg-owned API; checked with the FINAL real implementation, never a stub.
import { sql } from 'drizzle-orm';
import type { NodePgDatabase, NodePgTransaction } from 'drizzle-orm/node-postgres';
import type { Pool } from 'pg';
import { createTenantDatabase } from '../src/drizzle/index.js';
import type { TenantDatabase, TenantDatabaseOptions, TenantTransactionOptions, TenantTransaction, TenantQueryDatabase } from '../src/drizzle/contracts.js';
import type { TenantAuthorizer, TenantMetadata } from '../src/contracts.js';
import { TenancyError } from '../src/errors.js';
import { RLS_PROFILES } from './support/rls-fixture.js';
import { sqlTestSchema } from './support/sql-test-schema.js';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Assert<T extends true> = T;
type NotAny<T> = 0 extends (1 & T) ? false : true;
type QueryKeys = 'query' | 'select' | 'selectDistinct' | 'selectDistinctOn' | 'insert' | 'update' | 'delete'
  | 'execute' | '$with' | 'with' | '$count' | 'refreshMaterializedView';
declare const pool: Pool;
declare const authorizer: TenantAuthorizer;
const schema = sqlTestSchema(RLS_PROFILES[0]);
const options: TenantDatabaseOptions<typeof schema.relations> = {
  pool, relations: schema.relations, authorizer, tenantIdType: 'text', settingKey: 'app.tenant_id',
};
const db = createTenantDatabase(options);
const access = { tenantId: 'candidate', principal: { subject: 'synthetic' } };
type Factory = Assert<Equal<typeof db, TenantDatabase<typeof schema.relations>>>;
const factory: Factory = true;
void factory;
type ExactSurface = [Assert<Equal<TenantQueryDatabase<typeof schema.relations>, Pick<NodePgDatabase<typeof schema.relations>, QueryKeys>>>,
  Assert<Equal<keyof TenantTransaction<typeof schema.relations>, 'db' | 'transaction' | 'rollback'>>];
const exactSurface: ExactSurface = [true, true]; void exactSurface;

async function inference() {
  const value = await db.transaction(access, async (tx, metadata) => {
    const rows = await tx.db.select().from(schema.parents);
    const related = await tx.db.query.parents.findMany({ with: { children: true } });
    const inserted = await tx.db.insert(schema.parents).values({ tenantId: metadata.tenantId, id: 101, value: 'v' }).returning({ id: schema.parents.id });
    const raw = await tx.db.execute<{ id: number }>(sql`select ${schema.parents.id} from ${schema.parents}`);
    const objects = await tx.db.execute<{ id: number }>(sql`select ${schema.parents.id} from ${schema.parents}`, 'objects');
    const nested = await tx.transaction(async inner => inner.db.select({ id: schema.parents.id }).from(schema.parents));
    type Checks = [Assert<Equal<typeof tx, TenantTransaction<typeof schema.relations>>>,
      Assert<Equal<typeof metadata, Readonly<TenantMetadata>>>, Assert<NotAny<typeof rows>>,
      Assert<NotAny<(typeof rows)[number]>>, Assert<Equal<(typeof rows)[number]['id'], number>>,
      Assert<Equal<(typeof rows)[number]['tenantId'], string>>, Assert<Equal<(typeof rows)[number]['value'], string>>,
      Assert<Equal<(typeof related)[number]['children'][number]['parentId'], number>>,
      Assert<NotAny<(typeof related)[number]['children'][number]>>, Assert<Equal<typeof inserted, { id: number }[]>>,
      Assert<NotAny<(typeof raw)['rows'][number]>>, Assert<Equal<(typeof raw)['rows'][number]['id'], number>>,
      Assert<Equal<(typeof objects)[number]['id'], number>>, Assert<Equal<typeof nested, { id: number }[]>>];
    const checks: Checks = [true, true, true, true, true, true, true, true, true, true, true, true, true, true];
    void checks;
    return { id: metadata.tenantId, count: rows.length };
  }, { isolationLevel: 'serializable', accessMode: 'read write', deferrable: false });
  type Result = Assert<Equal<typeof value, { id: string; count: number }>>;
  const result: Result = true;
  void result;
}
void inference;

// Every directive needs removal AND repaired-mutation contraproofs at future G3.
db.transaction(access, async (tx, metadata) => {
  // @ts-expect-error negative=implementation-column
  tx.db.select({ invalid: schema.parents.missing });
  // @ts-expect-error negative=implementation-relation
  tx.db.query.parents.findMany({ with: { missing: true } });
  // @ts-expect-error negative=implementation-insert-value
  tx.db.insert(schema.parents).values({ tenantId: 'A', id: 'wrong', value: 'v' });
  // @ts-expect-error negative=implementation-no-auto-tenant
  tx.db.insert(schema.parents).values({ id: 101, value: 'v' });
  // @ts-expect-error negative=implementation-return
  const wrong: string = (await tx.db.select({ id: schema.parents.id }).from(schema.parents))[0]!.id;
  void wrong;
  // @ts-expect-error negative=implementation-readonly-metadata
  metadata.tenantId = 'B';
  return 1;
});
// @ts-expect-error negative=implementation-access-required
db.transaction(async () => 1);
// @ts-expect-error negative=implementation-access-shape
db.transaction('A', async () => 1);
// @ts-expect-error negative=implementation-sync-work
db.transaction(access, () => 1);
// @ts-expect-error negative=implementation-generic-result
db.transaction<string>(access, async () => 1);
// @ts-expect-error negative=implementation-setting-required
createTenantDatabase({ pool, relations: schema.relations, authorizer, tenantIdType: 'text' });
// @ts-expect-error negative=implementation-setting-undefined
createTenantDatabase({ ...options, settingKey: undefined });
// @ts-expect-error negative=implementation-no-cache
createTenantDatabase({ ...options, cache: {} });
// @ts-expect-error negative=implementation-no-driver-hooks
createTenantDatabase({ ...options, control: {} });
// @ts-expect-error negative=implementation-no-base-db
void db.pool;
// @ts-expect-error negative=implementation-no-run
void db.run;
// @ts-expect-error negative=implementation-no-bypass
void db.withoutTenant;
// @ts-expect-error negative=implementation-no-snapshot
const unsupported: TenantTransactionOptions = { snapshot: 'x' };
void unsupported;
// @ts-expect-error negative=implementation-no-override
db.transaction(access, async () => 1, { settingKey: 'app.other' });
// @ts-expect-error negative=implementation-isolation
db.transaction(access, async () => 1, { isolationLevel: 'invented' });
const safe = new TenancyError('TENANT_SESSION_CONTEXT_PRESENT');
type SafeCode = Assert<Equal<typeof safe.code, ConstructorParameters<typeof TenancyError>[0]>>;
const safeCode: SafeCode = true;
void safeCode;
// @ts-expect-error negative=implementation-error-code
new TenancyError('invented');

async function pgOwnedInference() {
  return db.transaction<{ count: number }>(access, async (tx, tenant) => {
    const view: TenantQueryDatabase<typeof schema.relations> = tx.db;
    type Native = NodePgDatabase<typeof schema.relations>;
    type Methods = [Assert<Equal<typeof view.select, Native['select']>>,
      Assert<Equal<typeof view.execute, Native['execute']>>, Assert<Equal<typeof view.query, Native['query']>>];
    const methods: Methods = [true, true, true]; void methods;
    const cte = view.$with('pg_owned_cte').as(view.select({ id: schema.parents.id }).from(schema.parents));
    const cteRows = await view.with(cte).select().from(cte);
    const prepared = await view.select({ id: schema.parents.id }).from(schema.parents).prepare('pg_owned_types').execute();
    const arrays = await view.execute<[number, string]>(sql`select 1,'x'`, 'arrays');
    const objects = await view.execute<{ id: number }>(sql`select 1 as id`, 'objects');
    const raw = await view.execute<{ id: number }>(sql`select 1 as id`, 'raw');
    const generic = await tx.transaction<string>(async (child, metadata) => {
      const grandchildren = await child.transaction(async grandchild => grandchild.db.selectDistinct({ id: schema.parents.id }).from(schema.parents));
      type ChildChecks = [Assert<Equal<typeof metadata, Readonly<TenantMetadata>>>,
        Assert<Equal<typeof grandchildren, { id: number }[]>>, Assert<NotAny<typeof child.db>>];
      const childChecks: ChildChecks = [true, true, true]; void childChecks;
      return metadata.tenantId;
    });
    type Checks = [Assert<NotAny<typeof view>>, Assert<Equal<typeof cteRows, { id: number }[]>>,
      Assert<Equal<typeof prepared, { id: number }[]>>, Assert<Equal<typeof arrays, [number, string][]>>,
      Assert<Equal<typeof objects, { id: number }[]>>, Assert<Equal<(typeof raw)['rows'][number], { id: number }>>,
      Assert<Equal<typeof generic, string>>, Assert<Equal<typeof tenant, Readonly<TenantMetadata>>>];
    const checks: Checks = [true, true, true, true, true, true, true, true]; void checks;
    return { count: cteRows.length };
  });
}
void pgOwnedInference;
declare const replacementQueryView: TenantQueryDatabase<typeof schema.relations>;
db.transaction(access, async (tx, tenant) => {
  // @ts-expect-error negative=pg-owned-old-query-api
  tx.select();
  // @ts-expect-error negative=pg-owned-no-native-lifecycle
  tx.db.transaction(async () => 1);
  // @ts-expect-error negative=pg-owned-no-db-rollback
  tx.db.rollback();
  // @ts-expect-error negative=pg-owned-no-client
  void tx.db.$client;
  // @ts-expect-error negative=pg-owned-no-internals
  void tx.db._;
  // @ts-expect-error negative=pg-owned-no-cache
  void tx.db.$cache;
  // @ts-expect-error negative=pg-owned-no-set-transaction
  tx.db.setTransaction({ accessMode: 'read only' });
  // @ts-expect-error negative=pg-owned-no-context-set-transaction
  tx.setTransaction({ accessMode: 'read only' });
  // @ts-expect-error negative=pg-owned-readonly-view
  tx.db = replacementQueryView;
  // @ts-expect-error negative=pg-owned-readonly-metadata
  tenant.tenantId = 'other';
  // @ts-expect-error negative=pg-owned-no-child-options
  tx.transaction(async () => 1, { accessMode: 'read only' });
  // @ts-expect-error negative=pg-owned-no-child-snapshot
  tx.transaction(async () => 1, { snapshot: 'x' });
  // @ts-expect-error negative=pg-owned-no-child-sync
  tx.transaction(() => 1);
  // @ts-expect-error negative=pg-owned-no-native-transaction-assignment
  const native: NodePgTransaction<typeof schema.relations> = tx;
  void native;
  // @ts-expect-error negative=pg-owned-no-rollback-argument
  tx.rollback(new Error('reason'));
  return 1;
});
