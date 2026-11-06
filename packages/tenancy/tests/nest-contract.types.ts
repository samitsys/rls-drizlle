// STAGED012 type-only consumer. Must be checked, never emitted/executed as a suite.
import type { DynamicModule } from '@nestjs/common';
import type { Pool } from 'pg';
import { sql } from 'drizzle-orm';
import type { TenantAuthorizer } from '../src/index.js';
import type { TenantDatabase, TenantDatabaseOptions, TenantQueryDatabase, TenantTransaction } from '../src/drizzle/index.js';
import { TENANT_DATABASE, TenancyModule } from '../src/nest/index.js';
import type { AsyncTenancyOptions } from '../src/nest/index.js';
// @ts-expect-error negative=nest-not-root: optional Nest is not a root export
import { TenancyModule as RootNest } from '../src/index.js';
import { children, parents, relations } from './support/nest-http-app.js';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Assert<T extends true> = T;
type NotAny<T> = 0 extends (1 & T) ? false : true;
declare const pool: Pool;
declare const authorizer: TenantAuthorizer;
declare const db: TenantDatabase<typeof relations>;
const POOL = Symbol('consumer-pool'), AUTHORIZER = Symbol('consumer-authorizer');
const access = { tenantId: 'A', principal: { subject: 'verified-by-app' } };
const options: TenantDatabaseOptions<typeof relations> = { pool, authorizer, relations,
  tenantIdType: 'text', settingKey: 'app.tenant_id' };

const sync: DynamicModule = TenancyModule.forRoot(options);
const asyncConfig: AsyncTenancyOptions<typeof relations, [Pool, TenantAuthorizer]> = {
  inject: [POOL, AUTHORIZER], useFactory: async (injectedPool: Pool, injectedAuthorizer: TenantAuthorizer) => ({
    ...options, pool: injectedPool, authorizer: injectedAuthorizer,
  }),
};
const asyncModule: DynamicModule = TenancyModule.forRootAsync(asyncConfig);
const inferred: DynamicModule = TenancyModule.forRootAsync({ inject: [POOL, AUTHORIZER],
  useFactory: (injectedPool: Pool, injectedAuthorizer: TenantAuthorizer) => ({ ...options, pool: injectedPool, authorizer: injectedAuthorizer }) });
// Symbols are intentionally weak InjectionTokens. Swapping them is a POSITIVE
// compile control, not a fictitious nominal/order safety guarantee.
const swappedSymbols: DynamicModule = TenancyModule.forRootAsync({ inject: [AUTHORIZER, POOL],
  useFactory: (injectedPool: Pool, injectedAuthorizer: TenantAuthorizer) => ({ ...options, pool: injectedPool, authorizer: injectedAuthorizer }) });
class Consumer { constructor(readonly database: TenantDatabase<typeof relations>) {} }
const typedProvider = { provide: Consumer, inject: [TENANT_DATABASE],
  useFactory: (database: TenantDatabase<typeof relations>) => new Consumer(database) };
void [sync, asyncModule, inferred, swappedSymbols, typedProvider, RootNest];

async function inference() {
  const result = await db.transaction(access, async (tx, tenant) => {
    const context: TenantTransaction<typeof relations> = tx;
    const queryDb: TenantQueryDatabase<typeof relations> = tx.db;
    const rows = await tx.db.select().from(parents);
    const related = await tx.db.query.parents.findMany({ with: { children: true } });
    const inserted = await tx.db.insert(children).values({ tenantId: tenant.tenantId, id: 71, parentId: 1, value: 'explicit-tenant' }).returning({ id: children.id });
    const raw = await tx.db.execute<{ id: number }>(sql`select ${parents.id} from ${parents}`, 'objects');
    type Checks = [Assert<Equal<typeof tx, typeof context>>, Assert<Equal<typeof tx.db, typeof queryDb>>, Assert<NotAny<typeof rows>>,
      Assert<Equal<(typeof rows)[number], { tenantId: string; id: number; value: string }>>,
      Assert<NotAny<(typeof related)[number]['children'][number]>>,
      Assert<Equal<(typeof related)[number]['children'][number]['parentId'], number>>,
      Assert<Equal<typeof inserted, { id: number }[]>>, Assert<Equal<(typeof raw)[number]['id'], number>>];
    const checks: Checks = [true, true, true, true, true, true, true, true]; void checks;
    // @ts-expect-error negative=metadata: canonical metadata is readonly
    tenant.tenantId = 'B';
    return rows;
  });
  const exact: Assert<Equal<typeof result, { tenantId: string; id: number; value: string }[]>> = true; void exact;
}
void inference;

TenancyModule.forRootAsync<typeof relations, [Pool, TenantAuthorizer]>({
  // @ts-expect-error negative=inject-arity: NoInfer tuple has exactly two dependencies
  inject: [POOL], useFactory: (p: Pool, a: TenantAuthorizer) => ({ ...options, pool: p, authorizer: a }),
});
TenancyModule.forRootAsync<typeof relations, [Pool]>({ inject: [POOL],
  // @ts-expect-error negative=callback: callback annotations must agree with explicit tuple
  useFactory: (a: TenantAuthorizer) => ({ ...options, authorizer: a }),
});
TenancyModule.forRootAsync<typeof relations, []>({ inject: [],
  // @ts-expect-error negative=return: no permissive fallback for missing authorizer/options
  useFactory: () => ({ pool, relations, tenantIdType: 'text', settingKey: 'app.tenant_id' }),
});
TenancyModule.forRootAsync<typeof relations, []>({ inject: [],
  // @ts-expect-error negative=null: runtime null needs a JS caller, not a valid typed factory
  useFactory: () => null,
});
// @ts-expect-error negative=missing-inject: explicit inject is required even with no dependencies
TenancyModule.forRootAsync({ useFactory: () => options });
TenancyModule.forRootAsync({ inject: [], useFactory: () => options,
  // @ts-expect-error negative=useClass: useFactory is the only selector
  useClass: Consumer,
});
TenancyModule.forRootAsync({ inject: [], useFactory: () => options,
  // @ts-expect-error negative=useExisting: no alternative-selector precedence
  useExisting: POOL,
});
// @ts-expect-error negative=useClass-undefined: EOPT disallows present undefined for never
TenancyModule.forRootAsync({ inject: [], useFactory: () => options, useClass: undefined });
TenancyModule.forRootAsync({ inject: [], useFactory: () => options,
  // @ts-expect-error negative=unknown-selector: reject unexplained extra configuration
  unknownSelector: true,
});
// @ts-expect-error negative=setting-required: no default setting key
TenancyModule.forRoot({ pool, relations, authorizer, tenantIdType: 'text' });
db.transaction(access, async ({ db: tx }) => {
  // @ts-expect-error negative=relation: concrete relation graph retained
  tx.query.parents.findMany({ with: { missing: true } });
  // @ts-expect-error negative=column: native schema has no arbitrary columns
  tx.select({ invalid: parents.missing });
  // @ts-expect-error negative=value: native insert types retained
  tx.insert(parents).values({ tenantId: 'A', id: 'wrong', value: 'wrong' });
  return 1;
});
// @ts-expect-error negative=no-access: there is no ambient tenant transaction overload
db.transaction(async () => 1);
// @ts-expect-error negative=principal-only: access shape cannot be reduced to a string
db.transaction('A', async () => 1);
// @ts-expect-error negative=generic-result: TResult is not erased to unknown/any
db.transaction<string>(access, async () => 1);
// @ts-expect-error negative=native-callback: a Promise callback is mandatory
db.transaction(access, () => 1);
// @ts-expect-error negative=no-pool: injected tenant provider is not a root Pool
void db.pool;
// @ts-expect-error negative=no-bypass: no implicit public bypass capability
void db.withoutTenant;
