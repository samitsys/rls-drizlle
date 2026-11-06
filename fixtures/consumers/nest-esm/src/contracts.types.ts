// Compile-only consumer: never import/execute this module as an E2E or data probe.
import type { Pool } from 'pg';
import type { TenantAccessRequest, TenantAuthorizer, TenantMetadata } from '@rls-drizzle/tenancy-internal';
import type { TenantDatabaseOptions, TenantQueryDatabase, TenantTransaction } from '@rls-drizzle/tenancy-internal/drizzle';
import { createTenantDatabase } from '@rls-drizzle/tenancy-internal/drizzle';
import { TenancyModule } from '@rls-drizzle/tenancy-internal/nest';
import type { AsyncTenancyOptions } from '@rls-drizzle/tenancy-internal/nest';
import { parents, relations } from './main.js';
import type { AppDb } from './main.js';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Assert<T extends true> = T;
type NotAny<T> = 0 extends (1 & T) ? false : true;
const APP_POOL = Symbol('TYPE_POOL'), APP_AUTHORIZER = Symbol('TYPE_AUTHORIZER');

async function positiveContracts(db: AppDb, pool: Pool, authorizer: TenantAuthorizer) {
  const access: TenantAccessRequest = { tenantId: 'A', principal: { authenticatedElsewhere: true } };
  const options: TenantDatabaseOptions<typeof relations> = {
    pool, relations, authorizer, tenantIdType: 'text', settingKey: 'app.tenant_id',
  };
  const created = createTenantDatabase(options);
  const factoryCheck: Assert<Equal<typeof created, AppDb>> = true;
  void factoryCheck;
  const asyncOptions: AsyncTenancyOptions<typeof relations, [Pool, TenantAuthorizer]> = {
    inject: [APP_POOL, APP_AUTHORIZER],
    useFactory: (owned: Pool, policy: TenantAuthorizer): TenantDatabaseOptions<typeof relations> => ({
      pool: owned, relations, authorizer: policy, tenantIdType: 'text', settingKey: 'app.tenant_id',
    }),
  };
  void TenancyModule.forRoot(options);
  void TenancyModule.forRootAsync(asyncOptions);
  const result = await db.transaction(access, async (tx, tenant) => {
    const rows = await tx.db.select().from(parents);
    const returning = await tx.db.insert(parents).values({ id: 1001, tenantId: tenant.tenantId, value: 'type-only' })
      .returning({ id: parents.id, tenantId: parents.tenantId });
    const related = await tx.db.query.parents.findMany({ with: { children: true } });
    const nested = await tx.transaction(async (inner, canonical) => {
      const childChecks: [Assert<Equal<typeof inner, TenantTransaction<typeof relations>>>,
        Assert<Equal<typeof canonical, Readonly<TenantMetadata>>>] = [true, true];
      void childChecks;
      return inner.db.select({ id: parents.id }).from(parents);
    });
    type PgOwnedChecks = [Assert<Equal<typeof tx, TenantTransaction<typeof relations>>>,
      Assert<Equal<typeof tx.db, TenantQueryDatabase<typeof relations>>>, Assert<NotAny<typeof tx.db>>,
      Assert<Equal<keyof typeof tx, 'db' | 'transaction' | 'rollback'>>,
      Assert<Equal<typeof nested, { id: number }[]>>, Assert<Equal<typeof tx.rollback, () => never>>];
    const pgOwnedChecks: PgOwnedChecks = [true, true, true, true, true, true];
    void pgOwnedChecks;
    type Checks = [Assert<NotAny<typeof tx>>, Assert<NotAny<typeof rows>>, Assert<NotAny<(typeof rows)[number]>>,
      Assert<Equal<(typeof rows)[number], { tenantId: string; id: number; value: string }>>,
      Assert<Equal<typeof returning, { id: number; tenantId: string }[]>>,
      Assert<NotAny<(typeof related)[number]['children'][number]>>,
      Assert<Equal<(typeof related)[number]['children'][number]['value'], string>>,
      Assert<Equal<typeof tenant, Readonly<TenantMetadata>>>];
    const checks: Checks = [true, true, true, true, true, true, true, true];
    void checks;
    return rows;
  });
  const resultCheck: Assert<Equal<typeof result, { tenantId: string; id: number; value: string }[]>> = true;
  const resultNotAny: Assert<NotAny<typeof result>> = true;
  void resultCheck;
  void resultNotAny;
}

async function negativeContracts(db: AppDb, pool: Pool, authorizer: TenantAuthorizer) {
  const access: TenantAccessRequest = { tenantId: 'A', principal: null };
  const options: TenantDatabaseOptions<typeof relations> = {
    pool, relations, authorizer, tenantIdType: 'text', settingKey: 'app.tenant_id',
  };
  await db.transaction(access, async (tx, tenant) => {
    // @ts-expect-error negative=column
    tx.db.select({ wrong: parents.missing });
    // @ts-expect-error negative=relation
    tx.db.query.parents.findMany({ with: { missing: true } });
    // @ts-expect-error negative=value
    tx.db.insert(parents).values({ id: 'wrong', tenantId: tenant.tenantId, value: 'type-only' });
    const first = (await tx.db.select({ id: parents.id }).from(parents))[0];
    if (first !== undefined) {
      // @ts-expect-error negative=selected-result
      const wrong: string = first.id;
      void wrong;
    }
    // @ts-expect-error negative=readonly-metadata
    tenant.tenantId = 'B';
    // @ts-expect-error negative=pg-owned-no-native-query-alias
    tx.select().from(parents);
    // @ts-expect-error negative=pg-owned-query-view-no-transaction
    void tx.db.transaction;
    // @ts-expect-error negative=pg-owned-query-view-no-client
    void tx.db.$client;
    // @ts-expect-error negative=pg-owned-no-setTransaction
    void tx.setTransaction;
    // @ts-expect-error negative=pg-owned-readonly-db
    tx.db = tx.db;
    // @ts-expect-error negative=pg-owned-nested-options
    tx.transaction(async inner => inner.db.select().from(parents), { isolationLevel: 'serializable' });
    // @ts-expect-error negative=pg-owned-no-savepoint-alias
    void tx.savepoint;
    return 1;
  });
  // @ts-expect-error negative=missing-access
  db.transaction(async () => 1);
  // @ts-expect-error negative=access-shape
  db.transaction({ tenantId: 'A' }, async () => 1);
  // @ts-expect-error negative=result
  db.transaction<string>(access, async () => 1);
  // @ts-expect-error negative=pool
  void db.pool;
  // @ts-expect-error negative=bypass
  void db.withoutTenant;
  // @ts-expect-error negative=snapshot
  db.transaction(access, async () => 1, { snapshot: 'not-supported' });
  // @ts-expect-error negative=required-setting-key
  const incomplete: TenantDatabaseOptions<typeof relations> = { pool, relations, authorizer, tenantIdType: 'text' };
  void incomplete;
  // @ts-expect-error negative=async-inject-arity
  TenancyModule.forRootAsync<typeof relations, [Pool, TenantAuthorizer]>({ inject: [APP_POOL], useFactory: (p: Pool, a: TenantAuthorizer) => ({ ...options, pool: p, authorizer: a }) });
  // @ts-expect-error negative=async-tuple-types
  TenancyModule.forRootAsync<typeof relations, [Pool, TenantAuthorizer]>({ inject: [APP_POOL, APP_AUTHORIZER], useFactory: (p: Pool, wrong: string) => { void wrong; return { ...options, pool: p }; } });
  // @ts-expect-error negative=unsupported-useClass
  TenancyModule.forRootAsync<typeof relations, []>({ inject: [], useFactory: () => options, useClass: class Unsupported {} });
  // @ts-expect-error negative=unsupported-useExisting-even-undefined
  TenancyModule.forRootAsync<typeof relations, []>({ inject: [], useFactory: () => options, useExisting: undefined });
}
void positiveContracts;
void negativeContracts;

// 017: additive contracts. Original 23 directives/statements above keep their
// exact lines and independent mutation oracle; these are not counted as those 23.
import { defineRlsContext } from '@rls-drizzle/tenancy-internal';
import type { ContextAuthorizer, ContextMetadata } from '@rls-drizzle/tenancy-internal';
import { createContextDatabase } from '@rls-drizzle/tenancy-internal/drizzle';
import type { ContextDatabase, ContextDatabaseOptions, ContextQueryDatabase, ContextTransaction } from '@rls-drizzle/tenancy-internal/drizzle';
import { CONTEXT_DATABASE } from '@rls-drizzle/tenancy-internal/nest';
import type { FactoryProvider, InjectionToken } from '@nestjs/common';
import { sql } from 'drizzle-orm';

const typedContext = defineRlsContext({
  dimensions: {
    organization: { settingKey: 'app.tenant_id', type: 'uuid' },
    subject: { settingKey: 'app.user_id', type: 'uuid' },
    accounts: { settingKey: 'app.account_scope', type: 'uuid[]' },
  },
  profiles: {
    identity: { allowed: ['subject'], required: ['subject'], empty: {} },
    organization: { allowed: ['organization'], required: ['organization'], empty: {} },
    accounts: { allowed: ['organization', 'accounts', 'subject'], required: ['organization', 'accounts'], empty: { accounts: 'deny' } },
    accounts_subject: { allowed: ['organization', 'accounts', 'subject'], required: ['organization', 'accounts', 'subject'], empty: { accounts: 'deny' } },
    identity_optional_accounts: { allowed: ['subject', 'accounts'], required: ['subject'], empty: { accounts: 'allow' } },
  },
});
type Dimensions = typeof typedContext.dimensions;
type Profiles = typeof typedContext.profiles;
type ContextDb = ContextDatabase<typeof relations, Dimensions, Profiles>;
type Options = ContextDatabaseOptions<typeof relations, Dimensions, Profiles>;

async function contextContracts(pool: Pool, authorizer: ContextAuthorizer<Dimensions, Profiles>) {
  const options: Options = { pool, relations, context: typedContext, authorizer };
  const db = createContextDatabase(options);
  const factoryCheck: Assert<Equal<typeof db, ContextDb>> = true;
  void factoryCheck;
  const token: InjectionToken<ContextDb> = CONTEXT_DATABASE;
  const provider: FactoryProvider<{ readonly db: ContextDb }> = {
    provide: 'CONTEXT_SERVICE', inject: [token], useFactory: (injected: ContextDb) => ({ db: injected }),
  };
  void provider;
  void TenancyModule.forContext(options);
  void TenancyModule.forContextAsync<typeof relations, Dimensions, Profiles, [Pool, ContextAuthorizer<Dimensions, Profiles>]>({
    inject: [APP_POOL, APP_AUTHORIZER],
    useFactory: (owned: Pool, policy: ContextAuthorizer<Dimensions, Profiles>): Options => ({ ...options, pool: owned, authorizer: policy }),
  });
  const result = await db.transaction({ profile: 'identity', principal: {} }, async (tx, metadata) => {
    type Checks = [Assert<Equal<typeof metadata, ContextMetadata<Dimensions, Profiles, 'identity'>>>,
      Assert<Equal<typeof tx, ContextTransaction<typeof relations, ContextMetadata<Dimensions, Profiles, 'identity'>>>>,
      Assert<Equal<typeof tx.db, ContextQueryDatabase<typeof relations>>>, Assert<NotAny<typeof tx.db>>];
    const checks: Checks = [true, true, true, true]; void checks;
    const subject: string = metadata.values.subject; void subject;
    const selected = await tx.db.select({ id: parents.id }).from(parents);
    const prepared = tx.db.select({ id: parents.id }).from(parents).prepare('context_types');
    const preparedRows = await prepared.execute();
    const related = await tx.db.query.parents.findMany({ with: { children: true } });
    const written = await tx.db.insert(parents).values({ tenantId: subject, id: 1002, value: 'compile-only' }).returning({ id: parents.id });
    const raw = await tx.db.execute(sql`select ${subject}::text as subject`, 'objects');
    const nested = await tx.transaction(async (child, snapshot) => {
      const sameType: Assert<Equal<typeof snapshot, typeof metadata>> = true; void sameType;
      return child.db.select({ id: parents.id }).from(parents);
    });
    const inference: [Assert<Equal<typeof selected, { id: number }[]>>, Assert<Equal<typeof preparedRows, { id: number }[]>>,
      Assert<Equal<typeof written, { id: number }[]>>, Assert<Equal<typeof nested, { id: number }[]>>,
      Assert<NotAny<typeof raw>>, Assert<NotAny<(typeof related)[number]['children'][number]>>] = [true, true, true, true, true, true];
    void inference;
    // @ts-expect-error context-negative=identity-no-organization
    void metadata.values.organization;
    // @ts-expect-error context-negative=readonly-subject
    metadata.values.subject = 'changed';
    // @ts-expect-error context-negative=readonly-profile
    metadata.profile = 'identity';
    // @ts-expect-error context-negative=no-native-client
    void tx.db.$client;
    // @ts-expect-error context-negative=nested-no-access
    tx.transaction({ profile: 'organization', principal: {} }, async () => 1);
    return selected;
  });
  const resultCheck: Assert<Equal<typeof result, { id: number }[]>> = true; void resultCheck;
  await db.transaction({ profile: 'accounts', principal: {} }, async (_tx, metadata) => {
    const accounts: readonly string[] = metadata.values.accounts;
    const subject: string | undefined = metadata.values.subject; void accounts; void subject;
    // @ts-expect-error context-negative=readonly-accounts
    metadata.values.accounts.push('changed');
    return metadata.values.organization;
  });
  // @ts-expect-error context-negative=unknown-profile
  db.transaction({ profile: 'client_selected_admin', principal: {} }, async () => 1);
  // @ts-expect-error context-negative=no-legacy-top-level-options
  createContextDatabase({ ...options, settingKey: 'app.tenant_id' });
  // @ts-expect-error context-negative=context-async-arity
  TenancyModule.forContextAsync<typeof relations, Dimensions, Profiles, [Pool, ContextAuthorizer<Dimensions, Profiles>]>({ inject: [APP_POOL], useFactory: () => options });
  // @ts-expect-error context-negative=context-no-useClass
  TenancyModule.forContextAsync<typeof relations, Dimensions, Profiles, []>({ inject: [], useFactory: () => options, useClass: class Unsupported {} });
  // @ts-expect-error context-negative=context-no-useExisting
  TenancyModule.forContextAsync<typeof relations, Dimensions, Profiles, []>({ inject: [], useFactory: () => options, useExisting: undefined });
}
void contextContracts;
