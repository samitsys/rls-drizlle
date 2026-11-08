// Story023 T01: compile-only, consumed by the existing tests/**/*.ts pipeline.
import { sql } from 'drizzle-orm';
import type { Pool } from 'pg';
import { createTenantDatabase } from '../src/drizzle/index.js';
import type { TenantAuthorizer } from '../src/contracts.js';
import { RLS_PROFILES } from './support/rls-fixture.js';
import { sqlTestSchema } from './support/sql-test-schema.js';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Assert<T extends true> = T;
declare const pool: Pool;
declare const authorizer: TenantAuthorizer;
const schema = sqlTestSchema(RLS_PROFILES[0]);
const db = createTenantDatabase({ pool, authorizer, relations: schema.relations, tenantIdType: 'text', settingKey: 'app.tenant_id' });
async function preparedTypes() {
  const rows = await db.transaction({ tenantId: 'A', principal: {} }, async tx => {
    const query = tx.db.select({ id: schema.parents.id }).from(schema.parents)
      .where(sql`${schema.parents.id} = ${sql.placeholder('id')}`).prepare('x023_types');
    const positive = await query.execute({ id: 1 });
    type Exact = Assert<Equal<typeof positive, { id: number }[]>>;
    const exact: Exact = true; void exact;
    type Params = Assert<Equal<Parameters<typeof query.execute>[0], Record<string, unknown> | undefined>>;
    const params: Params = true; void params;
    // RC.5 accepts these statically: not a claim of validated runtime params.
    const acceptedMissing = () => query.execute({});
    const acceptedWrongType = () => query.execute({ id: 'not-a-number' });
    void acceptedMissing; void acceptedWrongType;
    // @ts-expect-error negative=pg-prepared-number-not-string
    const wrong: string = positive[0]!.id;
    void wrong;
    return positive;
  });
  type Result = Assert<Equal<typeof rows, { id: number }[]>>;
  const result: Result = true; void result;
}
void preparedTypes;
