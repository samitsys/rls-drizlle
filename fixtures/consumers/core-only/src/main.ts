import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import * as core from '@rls-drizzle/tenancy-internal';
import type { TenantAccessRequest } from '@rls-drizzle/tenancy-internal';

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
  for (const name of ['@nestjs/common', '@nestjs/core', '@nestjs/platform-express', 'drizzle-orm', 'pg']) {
    try { resolve(name); optionalDependenciesPresent.push(name); }
    catch (reason: unknown) {
      if (!(reason instanceof Error) || !('code' in reason) || reason.code !== 'MODULE_NOT_FOUND') throw reason;
    }
  }
  // A future runner must audit physical installation/peer auto-install as well.
  // Presence is reported, not silently treated as proof of an optional-free root.
  return { exports: Object.keys(core).sort(), errorCode: error.code, optionalDependenciesPresent };
}
