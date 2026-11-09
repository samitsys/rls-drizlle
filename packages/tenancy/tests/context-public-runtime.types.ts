// Compile-only public contract022. No runtime discovery or ambient overload.
import { defineRlsContext } from '../src/index.js';
import type { ContextAuthorizer, ContextMetadata, TenantAuthorizer } from '../src/contracts.js';
import * as api from '../src/context/index.js';
import type { ContextRuntime, ContextRuntimeOptions, TenantRuntime, TenantRuntimeOptions } from '../src/context/index.js';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Assert<T extends true> = T;
type NotAny<T> = 0 extends (1 & T) ? false : true;
const context = defineRlsContext({
  dimensions: { subject: { settingKey: 'app.user_id', type: 'uuid' }, organization: { settingKey: 'app.tenant_id', type: 'text' }, accounts: { settingKey: 'app.account_scope', type: 'uuid[]' } },
  profiles: {
    identity: { allowed: ['subject'], required: ['subject'], empty: {} },
    organization: { allowed: ['organization'], required: ['organization'], empty: {} },
    optional: { allowed: ['subject', 'accounts'], required: ['subject'], empty: { accounts: 'allow' } },
  },
});
type D = typeof context.dimensions;
type P = typeof context.profiles;
declare const authorizer: ContextAuthorizer<D, P>;
declare const tenantAuthorizer: TenantAuthorizer;
declare const identity: ContextMetadata<D, P, 'identity'>;
declare const organization: ContextMetadata<D, P, 'organization'>;
const options: ContextRuntimeOptions<D, P> = { context, authorizer };
const runtime = api.createContextRuntime(options);
const tenantOptions: TenantRuntimeOptions = { tenantIdType: 'text', authorizer: tenantAuthorizer };
const tenant = api.createTenantRuntime(tenantOptions);
const shapes: [Assert<Equal<typeof runtime, ContextRuntime<D, P>>>, Assert<Equal<typeof tenant, TenantRuntime>>,
  Assert<Equal<keyof typeof api, 'createContextRuntime' | 'createTenantRuntime' | 'assertContextScopeEqual'>>] = [true, true, true]; void shapes;
api.assertContextScopeEqual(context, identity, identity);
api.assertContextScopeEqual(context, identity, organization); // independent profiles: valid call, runtime mismatch
const helperReturnsVoid: Assert<Equal<ReturnType<typeof api.assertContextScopeEqual>, void>> = true; void helperReturnsVoid;
async function inference() {
  const result = await runtime.run({ profile: 'identity', principal: {} }, async metadata => {
    const exact: [Assert<Equal<typeof metadata, ContextMetadata<D, P, 'identity'>>>, Assert<NotAny<typeof metadata>>, Assert<NotAny<typeof metadata.values.subject>>] = [true, true, true]; void exact;
    api.assertContextScopeEqual(context, metadata, identity);
    // @ts-expect-error negative=public022-disallowed-dimension
    void metadata.values.organization;
    // @ts-expect-error negative=public022-readonly-values
    metadata.values.subject = 'mutation';
    // @ts-expect-error negative=public022-no-principal
    void metadata.principal;
    // @ts-expect-error negative=public022-no-metadata-settings
    void metadata.settings;
    return { subject: metadata.values.subject, count: 1 };
  });
  const resultExact: Assert<Equal<typeof result, { subject: string; count: number }>> = true; void resultExact;
  await runtime.run({ profile: 'optional', principal: {} }, async metadata => {
    const values: readonly string[] | undefined = metadata.values.accounts; void values;
    // @ts-expect-error negative=public022-readonly-array
    metadata.values.accounts?.push('mutation');
    // @ts-expect-error negative=public022-scalar-array
    const wrong: string = metadata.values.accounts;
    void wrong;
  });
  const legacy = await tenant.run({ tenantId: 'candidate', principal: {} }, async metadata => {
    const exact: Assert<Equal<typeof metadata, Readonly<{ tenantId: string }>>> = true; void exact;
    // @ts-expect-error negative=public022-legacy-readonly
    metadata.tenantId = 'mutation';
    return metadata.tenantId.length;
  });
  const legacyResult: Assert<Equal<typeof legacy, number>> = true; void legacyResult;
}
void inference;
// @ts-expect-error negative=public022-missing-access
runtime.run(async () => 1);
// @ts-expect-error negative=public022-unknown-profile
runtime.run({ profile: 'unknown', principal: {} }, async () => 1);
// @ts-expect-error negative=public022-missing-principal
runtime.run({ profile: 'identity' }, async () => 1);
// @ts-expect-error negative=public022-sync-callback
runtime.run({ profile: 'identity', principal: {} }, () => 1);
// @ts-expect-error negative=public022-result
runtime.run<'identity', string>({ profile: 'identity', principal: {} }, async () => 1);
// @ts-expect-error negative=public022-no-settings-argument
runtime.run({ profile: 'identity', principal: {} }, async (_metadata, _settings) => 1);
// @ts-expect-error negative=public022-no-current
runtime.current();
// @ts-expect-error negative=public022-no-bypass
runtime.withoutTenant();
// @ts-expect-error negative=public022-no-db
void runtime.db;
// @ts-expect-error negative=public022-legacy-missing-access
tenant.run(async () => 1);
// @ts-expect-error negative=public022-legacy-sync
tenant.run({ tenantId: 'A', principal: {} }, () => 1);
// @ts-expect-error negative=public022-legacy-result
tenant.run<string>({ tenantId: 'A', principal: {} }, async () => 1);
// @ts-expect-error negative=public022-helper-invalid-scalar-array
api.assertContextScopeEqual(context, { profile: 'optional', values: { subject: 's', accounts: 'not-array' } }, identity);
// @ts-expect-error negative=public022-helper-disallowed-value
api.assertContextScopeEqual(context, { profile: 'identity', values: { subject: 's', organization: 'o' } }, identity);
// @ts-expect-error negative=public022-helper-required
api.assertContextScopeEqual(context, { profile: 'identity', values: {} }, identity);
// @ts-expect-error negative=public022-context-config-extras
api.createContextRuntime({ context, authorizer, settings: [] });
// @ts-expect-error negative=public022-tenant-config-explicit
api.createTenantRuntime({ authorizer: tenantAuthorizer });
