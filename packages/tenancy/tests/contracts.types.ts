import type { TenantAccessRequest, TenantMetadata, TenantResolution } from '../src/index.js';
import * as api from '../src/index.js';
import type { TenantScope } from '../src/context/tenant-scope.js';

async function verifyContracts(
  scope: TenantScope,
  request: TenantAccessRequest,
  resolution: TenantResolution,
  metadata: TenantMetadata,
): Promise<void> {
  // @ts-expect-error request is read-only
  request.tenantId = 'other';
  // @ts-expect-error resolution is read-only
  resolution.tenantId = 'other';
  // @ts-expect-error metadata is read-only
  metadata.tenantId = 'other';
  // @ts-expect-error opaque principal must be validated by the application
  const subject: string = request.principal.subject;
  void subject;
  // @ts-expect-error candidate must be a string
  const invalid: TenantAccessRequest = { tenantId: 42, principal: {} };
  void invalid;
  // @ts-expect-error callback must return a Promise
  await scope.execute(request, () => 42);
  // @ts-expect-error no public scope/run export
  void api.TenantScope;

  const result = await scope.execute(request, async tenant => ({ id: tenant.tenantId, count: 42 }));
  const expected: { id: string; count: number } = result;
  void expected;
  // @ts-expect-error result preserves the callback's numeric field
  const wrong: string = result.count;
  void wrong;
}

void verifyContracts;
