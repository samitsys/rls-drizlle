import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import * as core from '@rls-drizzle/tenancy-internal';
import type { TenantAccessRequest } from '@rls-drizzle/tenancy-internal';
import type { ContextMetadata } from '@rls-drizzle/tenancy-internal';
import * as contextRuntime from '@rls-drizzle/tenancy-internal/context';

/** Explicit invocation only; imports no /drizzle, Nest, driver or source alias. */
export function inspectInstalledRoot() {
  assert.deepEqual(Object.keys(core).sort(), ['TenancyError', 'defineRlsContext']);
  const error = new core.TenancyError('TENANT_ACCESS_REQUIRED');
  assert.equal(error.code, 'TENANT_ACCESS_REQUIRED');
  const typeOnlyAccess: TenantAccessRequest = { tenantId: 'A', principal: null };
  void typeOnlyAccess; // Shape only, NOT authenticated access or an authorization proof.
  const context = core.defineRlsContext({
    dimensions: { subject: { settingKey: 'app.user_id', type: 'uuid' } },
    profiles: { identity: { allowed: ['subject'], required: ['subject'], empty: {} } },
  });
  assert.equal(context.dimensions.subject.type, 'uuid');
  assert.deepEqual(context.profiles.identity.required, ['subject']);
  // Principal-only has no tenant dimension and requires no ORM/Nest import.
  const resolve = createRequire(import.meta.url).resolve;
  const optionalDependenciesPresent: string[] = [];
  for (const name of ['@nestjs/common', '@nestjs/core', '@nestjs/platform-express', 'drizzle-orm', 'pg', '@types/pg', 'postgres']) {
    try { resolve(name); optionalDependenciesPresent.push(name); }
    catch (reason: unknown) {
      if (!(reason instanceof Error) || !('code' in reason) || reason.code !== 'MODULE_NOT_FOUND') throw reason;
    }
  }
  // A future runner must audit physical installation/peer auto-install as well.
  // Presence is reported, not silently treated as proof of an optional-free root.
  return { exports: Object.keys(core).sort(), errorCode: error.code, optionalDependenciesPresent };
}

const definition022 = core.defineRlsContext({
  dimensions: {
    subject: { settingKey: 'app.user_id', type: 'uuid' },
    accounts: { settingKey: 'app.account_ids', type: 'uuid[]' },
  },
  profiles: {
    identity: { allowed: ['subject'], required: ['subject'], empty: {} },
    accounts: { allowed: ['subject', 'accounts'], required: ['subject', 'accounts'], empty: { accounts: 'deny' } },
  },
});
const subject022 = '10000000-0000-4000-8000-000000000001';
const account022 = '20000000-0000-4000-8000-000000000001';
const principal022 = Object.freeze({ authenticated: true });
const makeRuntime022 = () => contextRuntime.createContextRuntime({ context: definition022, authorizer: {
  async authorize(access) {
    if (access.principal !== principal022) return null;
    return access.profile === 'identity' ? { profile: 'identity', values: { subject: subject022 } }
      : { profile: 'accounts', values: { subject: subject022, accounts: [account022] } };
  },
} });

/** Type-only corpus. Never invoked by the installed smoke. One directive per statement. */
function negativeContext022(
  runtime: ReturnType<typeof makeRuntime022>,
  identity: ContextMetadata<typeof definition022.dimensions, typeof definition022.profiles, 'identity'>,
  accounts: ContextMetadata<typeof definition022.dimensions, typeof definition022.profiles, 'accounts'>,
) {
  // @ts-expect-error context022-missing-access
  void runtime.run({ profile: 'identity' }, async () => 1);
  // @ts-expect-error context022-unknown-profile
  void runtime.run({ profile: 'unknown', principal: principal022 }, async () => 1);
  // @ts-expect-error context022-disallowed-dimension
  void identity.values.accounts;
  // @ts-expect-error context022-scalar-array
  const scalar: string = accounts.values.accounts;
  // @ts-expect-error context022-readonly-values
  identity.values.subject = subject022;
  // @ts-expect-error context022-readonly-array
  accounts.values.accounts.push(account022);
  // @ts-expect-error context022-sync-callback
  void runtime.run({ profile: 'identity', principal: principal022 }, () => 1);
  // @ts-expect-error context022-result
  const result: Promise<number> = runtime.run({ profile: 'identity', principal: principal022 }, async () => 'string');
  // @ts-expect-error context022-no-settings
  void runtime.run({ profile: 'identity', principal: principal022 }, async (_metadata: unknown, _settings: unknown) => 1);
  // @ts-expect-error context022-no-current
  void runtime.current;
  void scalar; void result;
}
void negativeContext022;

/** Runs only from the existing installed core-only lane, without SQL or optional peers. */
export async function inspectInstalledContext() {
  const exports = Object.keys(contextRuntime).sort();
  assert.deepEqual(exports, ['assertContextScopeEqual', 'createContextRuntime', 'createTenantRuntime']);
  const scenarios: string[] = [];
  const mark = (name: string) => { scenarios.push(name); };
  let workCalls = 0, authorizerCalls = 0, deniedWorkCalls = 0, emptyWorkCalls = 0, closedWorkCalls = 0;
  const runtime = makeRuntime022();
  const result = await runtime.run({ profile: 'identity', principal: principal022 }, async metadata => {
    workCalls++; assert.equal(metadata.values.subject, subject022);
    assert(Object.isFrozen(metadata) && Object.isFrozen(metadata.values));
    contextRuntime.assertContextScopeEqual(definition022, metadata, { profile: 'identity', values: { subject: subject022 } });
    mark('equal'); return 41;
  });
  assert.equal(result, 41); mark('contextual');
  const legacy = contextRuntime.createTenantRuntime({ tenantIdType: 'text', authorizer: {
    async authorize(access) { authorizerCalls++; return access.principal === principal022 ? { tenantId: access.tenantId } : null; },
  } });
  assert.equal(await legacy.run({ tenantId: 'A', principal: principal022 }, async metadata => {
    workCalls++; assert.equal(metadata.tenantId, 'A'); assert(Object.isFrozen(metadata)); return 'legacy';
  }), 'legacy'); mark('legacy');
  const code = (expected: string) => (error: unknown) => error instanceof core.TenancyError && error.code === expected;
  await assert.rejects(runtime.run({ profile: 'identity', principal: {} }, async () => { deniedWorkCalls++; }), code('CONTEXT_ACCESS_DENIED'));
  await assert.rejects(legacy.run({ tenantId: 'A', principal: {} }, async () => { deniedWorkCalls++; }), code('TENANT_ACCESS_DENIED'));
  mark('denied');
  const empty = contextRuntime.createContextRuntime({ context: definition022, authorizer: {
    async authorize() { return { profile: 'accounts', values: { subject: subject022, accounts: [] } }; },
  } });
  await assert.rejects(empty.run({ profile: 'accounts', principal: principal022 }, async () => { emptyWorkCalls++; }), code('CONTEXT_EMPTY_DENIED')); mark('empty');
  const values = [account022];
  const copied = contextRuntime.createContextRuntime({ context: definition022, authorizer: {
    async authorize() { return { profile: 'accounts', values: { subject: subject022, accounts: values } }; },
  } });
  await copied.run({ profile: 'accounts', principal: principal022 }, async metadata => {
    workCalls++; values.length = 0; assert.deepEqual(metadata.values.accounts, [account022]);
    assert(Object.isFrozen(metadata.values.accounts));
  }); mark('copy');
  let release!: () => void;
  const barrier = new Promise<void>(resolve => { release = resolve; });
  let late: Promise<void> | undefined;
  await runtime.run({ profile: 'identity', principal: principal022 }, async () => {
    workCalls++;
    late = (async () => { await barrier;
      await assert.rejects(runtime.run({ profile: 'identity', principal: principal022 }, async () => { closedWorkCalls++; }), code('TENANT_SCOPE_CLOSED'));
    })();
  });
  release(); await late; mark('closed');
  await runtime.run({ profile: 'identity', principal: principal022 }, async () => { workCalls++; }); mark('fresh');
  assert.throws(() => contextRuntime.assertContextScopeEqual(definition022,
    { profile: 'identity', values: { subject: subject022 } },
    { profile: 'identity', values: { subject: '10000000-0000-4000-8000-000000000002' } }), code('CONTEXT_SCOPE_MISMATCH'));
  mark('mismatch');
  assert.equal(workCalls, 5); assert.equal(authorizerCalls, 2);
  assert.equal(deniedWorkCalls + emptyWorkCalls + closedWorkCalls, 0);
  return { exports, scenarios, workCalls, authorizerCalls, deniedWorkCalls, emptyWorkCalls, closedWorkCalls };
}
