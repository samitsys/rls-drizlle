// Compile-only source consumer015. No runtime entrypoint, no permissive stubs.
import { sql } from 'drizzle-orm';
import type { FactoryProvider, InjectionToken, DynamicModule } from '@nestjs/common';
import type { Pool } from 'pg';
import { defineRlsContext } from '../src/index.js';
import type { Allowed, Required, ContextValues, ContextMetadata, ContextResolution, ContextAuthorizer, ContextProfile, ContextAccessRequest } from '../src/index.js';
import { createContextDatabase, createTenantDatabase } from '../src/drizzle/index.js';
import type { ContextDatabase, ContextDatabaseOptions, ContextTransaction, ContextQueryDatabase } from '../src/drizzle/index.js';
import { CONTEXT_DATABASE, TenancyModule } from '../src/nest/index.js';
import type { AsyncContextTenancyOptions } from '../src/nest/index.js';
import { contextRelations as relations, identities, accounts } from './support/context-test-schema.js';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Assert<T extends true> = T;
type NotAny<T> = 0 extends (1 & T) ? false : true;
declare const pool: Pool;
const context = defineRlsContext({
  dimensions: {
    organization: { settingKey: 'app.tenant_id', type: 'uuid' },
    subject: { settingKey: 'app.user_id', type: 'uuid' },
    accounts: { settingKey: 'app.account_scope', type: 'uuid[]' },
  },
  profiles: {
    identity: { allowed: ['subject'], required: ['subject'], empty: {} },
    accounts: { allowed: ['organization', 'accounts', 'subject'], required: ['organization', 'accounts'], empty: { accounts: 'deny' } },
  },
});
type D = typeof context.dimensions;
type P = typeof context.profiles;
type Db = ContextDatabase<typeof relations, D, P>;
const authorizer: ContextAuthorizer<D, P> = {
  async authorize(request): Promise<ContextResolution<D, P> | null> {
    if (request.profile === 'identity') return { profile: 'identity', values: { subject: 'canonical-subject' } };
    return { profile: 'accounts', values: { organization: 'canonical-organization', accounts: ['canonical-account'] } };
  },
};
const options: ContextDatabaseOptions<typeof relations, D, P> = { pool, relations, context, authorizer };
const database = createContextDatabase(options);
const exactFactory: Assert<Equal<typeof database, Db>> = true;
type Aliases = [Assert<Equal<Allowed<D, P, 'identity'>, 'subject'>>,
  Assert<Equal<Required<D, P, 'accounts'>, 'organization' | 'accounts'>>,
  Assert<Equal<ContextValues<D, P, 'identity'>, Readonly<{ subject: string }>>>,
  Assert<Equal<ContextValues<D, P, 'accounts'>['accounts'], readonly string[]>>,
  Assert<Equal<ContextValues<D, P, 'accounts'>['subject'], string | undefined>>];
const aliases: Aliases = [true, true, true, true, true]; void [exactFactory, aliases];

async function inference() {
  const result = await database.transaction({ profile: 'identity', principal: { authenticated: true } }, async (tx, metadata) => {
    const literalProfile: Assert<Equal<typeof metadata.profile, 'identity'>> = true; void literalProfile;
    const transaction: ContextTransaction<typeof relations, D, P, ContextMetadata<D, P, 'identity'>> = tx;
    const query: ContextQueryDatabase<typeof relations> = transaction.db;
    const rows = await tx.db.select().from(identities);
    const inserted = await tx.db.insert(identities).values({ userId: metadata.values.subject, id: 10, value: 'v' }).returning({ id: identities.id });
    const raw = await tx.db.execute<{ id: number }>(sql`SELECT ${identities.id} FROM ${identities}`);
    const prepared = await tx.db.select({ id: identities.id }).from(identities).prepare('context_types').execute();
    const relationsResult = await tx.db.query.accounts.findMany({ with: { children: true } });
    const nested = await tx.transaction(async (child, childMetadata) => {
      const exactMetadata: Assert<Equal<typeof childMetadata, ContextMetadata<D, P, 'identity'>>> = true; void exactMetadata;
      return child.db.select({ id: identities.id }).from(identities);
    });
    const checks: [Assert<NotAny<typeof rows>>, Assert<NotAny<(typeof rows)[number]>>,
      Assert<Equal<(typeof rows)[number]['userId'], string>>, Assert<Equal<typeof inserted, { id: number }[]>>,
      Assert<NotAny<(typeof raw)['rows'][number]>>, Assert<Equal<(typeof raw)['rows'][number]['id'], number>>,
      Assert<Equal<typeof prepared, { id: number }[]>>, Assert<NotAny<(typeof relationsResult)[number]['children'][number]>>,
      Assert<Equal<(typeof relationsResult)[number]['children'][number]['parentId'], number>>,
      Assert<Equal<typeof nested, { id: number }[]>>] = [true, true, true, true, true, true, true, true, true, true];
    void [query, checks];
    // @ts-expect-error negative=context-profile-isolation
    void metadata.values.organization;
    // @ts-expect-error negative=context-no-tenant-alias
    void metadata.tenantId;
    // @ts-expect-error negative=context-readonly-metadata
    metadata.values.subject = 'mutate';
    // @ts-expect-error negative=context-native-transaction-escape
    tx.db.transaction(async () => 1);
    // @ts-expect-error negative=context-no-client
    void tx.db.$client;
    // @ts-expect-error negative=context-no-nested-options
    tx.transaction(async () => 1, { accessMode: 'read only' });
    // @ts-expect-error negative=context-no-nested-access
    tx.transaction({ profile: 'accounts', principal: {} }, async () => 1);
    // @ts-expect-error negative=context-invalid-relation
    tx.db.query.accounts.findMany({ with: { unknown: true } });
    // @ts-expect-error negative=context-invalid-column
    tx.db.select({ invalid: identities.unknown });
    // @ts-expect-error negative=context-invalid-insert
    tx.db.insert(identities).values({ userId: metadata.values.subject, id: 'wrong', value: 'v' });
    // @ts-expect-error negative=context-returning-preserves-number
    const wrongReturning: string = inserted[0]!.id;
    // @ts-expect-error negative=context-prepared-preserves-number
    const wrongPrepared: string = prepared[0]!.id;
    // @ts-expect-error negative=context-raw-preserves-number
    const wrongRaw: string = raw.rows[0]!.id;
    void [wrongReturning, wrongPrepared, wrongRaw];
    return { id: metadata.values.subject, count: rows.length };
  });
  const exact: Assert<Equal<typeof result, { id: string; count: number }>> = true; void exact;
  await database.transaction({ profile: 'accounts', principal: {} }, async (_tx, metadata) => {
    const required: readonly string[] = metadata.values.accounts;
    const optional: string | undefined = metadata.values.subject;
    // @ts-expect-error negative=context-array-readonly
    metadata.values.accounts.push('mutate');
    // @ts-expect-error negative=context-array-not-scalar
    const scalar: string = metadata.values.accounts;
    void [required, optional, scalar]; return metadata.values.organization;
  });
}
void inference;
// @ts-expect-error negative=context-required-values
const missing: ContextValues<D, P, 'accounts'> = { organization: 'missing-accounts' };
// @ts-expect-error negative=context-present-undefined-EOPT
const undefinedOptional: ContextValues<D, P, 'accounts'> = { organization: 'o', accounts: [], subject: undefined };
// @ts-expect-error negative=context-unknown-profile
database.transaction({ profile: 'admin', principal: {} }, async () => 1);
// @ts-expect-error negative=context-principal-required
database.transaction({ profile: 'identity' }, async () => 1);
// @ts-expect-error negative=context-work-promise
database.transaction({ profile: 'identity', principal: {} }, () => 1);
// @ts-expect-error negative=context-factory-legacy-key
createContextDatabase({ ...options, settingKey: 'app.key' });
// @ts-expect-error negative=context-factory-legacy-type
createContextDatabase({ ...options, tenantIdType: 'uuid' });
// @ts-expect-error negative=context-no-base-db
void database.pool;
// @ts-expect-error negative=context-no-public-setter
void database.setContext;
// @ts-expect-error negative=context-no-legacy-context-option
createTenantDatabase({ pool, relations, authorizer: { authorize: async () => null }, settingKey: 'app.tenant_id', tenantIdType: 'uuid', context });
void [missing, undefinedOptional, accounts];

const token: InjectionToken<Db> = CONTEXT_DATABASE;
const provider: FactoryProvider<{ readonly db: Db }> = { provide: 'CONTEXT_CONSUMER', inject: [token], useFactory: (db: Db) => ({ db }) };
const sync: DynamicModule = TenancyModule.forContext(options);
const asyncOptions: AsyncContextTenancyOptions<typeof relations, D, P, [Pool, ContextAuthorizer<D, P>]> = {
  inject: [Symbol('POOL'), Symbol('AUTHORIZER')],
  useFactory: async (injectedPool: Pool, injectedAuthorizer: ContextAuthorizer<D, P>): Promise<ContextDatabaseOptions<typeof relations, D, P>> => ({
    pool: injectedPool, authorizer: injectedAuthorizer, context, relations,
  }),
};
const asyncModule: DynamicModule = TenancyModule.forContextAsync(asyncOptions);
TenancyModule.forContextAsync<typeof relations, D, P, [Pool]>({
  // @ts-expect-error negative=context-nest-inject-arity
  inject: [], useFactory: (p: Pool) => ({ ...options, pool: p }),
});
// @ts-expect-error negative=context-nest-useClass-undefined-EOPT
TenancyModule.forContextAsync({ inject: [], useFactory: () => options, useClass: undefined });
void [provider, sync, asyncModule];

const profile: ContextProfile<D> = { allowed: ['subject'], required: ['subject'], empty: {
  // @ts-expect-error negative=context-empty-only-array-dimensions
  subject: 'deny',
} };
const invalidProfile: ContextProfile<D> = {
  // @ts-expect-error negative=context-allowed-only-known-dimensions
  allowed: ['nonexistent'], required: ['subject'], empty: {},
};
const request: ContextAccessRequest<'identity'> = { profile: 'identity', principal: {} };
// @ts-expect-error negative=context-bootstrap-dimension-readonly
context.dimensions.subject.settingKey = 'app.changed';
// @ts-expect-error negative=context-bootstrap-profile-list-readonly
context.profiles.identity.allowed.push('subject');
// @ts-expect-error negative=context-access-profile-readonly
request.profile = 'identity';
// @ts-expect-error negative=context-nest-explicit-inject-required
TenancyModule.forContextAsync({ useFactory: () => options });
TenancyModule.forContextAsync({ inject: [], useFactory: () => options,
  // @ts-expect-error negative=context-nest-no-useExisting
  useExisting: Symbol('not-supported'),
});
TenancyModule.forContextAsync<typeof relations, D, P, []>({ inject: [],
  // @ts-expect-error negative=context-nest-factory-needs-context
  useFactory: () => ({ pool, relations, authorizer }),
});
void [profile, invalidProfile, request];
