import type { TenantAccessRequest, TenantAuthorizer, TenantIdType, TenantMetadata } from '../contracts.js';
import { TenancyError } from '../errors.js';
import { captureMethod, captureRecord } from './config.js';
import { AuthorizationScope } from './context-scope.js';
import { isCanonicalUuid, isLegacyTenantId } from './values.js';

interface TenantScopeOptions {
  readonly authorizer: TenantAuthorizer;
  readonly tenantIdType: TenantIdType;
}

function captureLegacyResolution(resolution: unknown): unknown {
  try {
    if (typeof resolution !== 'object' || resolution === null) throw new Error();
    const prototype: unknown = Object.getPrototypeOf(resolution);
    if (prototype !== Object.prototype && prototype !== null) throw new Error();
    const keys = Reflect.ownKeys(resolution);
    if (keys.length !== 1 || keys[0] !== 'tenantId') throw new Error();
    const descriptor = Object.getOwnPropertyDescriptor(resolution, 'tenantId');
    if (descriptor === undefined || !descriptor.enumerable) throw new Error();
    if (Object.hasOwn(descriptor, 'value')) {
      const value: unknown = descriptor.value;
      return value;
    }
    // Sole compatibility exception: own scalar getter, invoked exactly once.
    if (typeof descriptor.get !== 'function') throw new Error();
    const value: unknown = descriptor.get.call(resolution);
    return value;
  } catch {
    throw new TenancyError('TENANT_RESOLUTION_INVALID');
  }
}

/** Legacy adapter of the common authorization frame; never a second ALS engine. */
export class TenantScope {
  readonly #scope: AuthorizationScope<TenantAccessRequest, Readonly<TenantMetadata>>;

  constructor(options: TenantScopeOptions) {
    const fields = captureRecord(options, 'TENANT_CONFIG_INVALID', ['authorizer', 'tenantIdType'], ['authorizer', 'tenantIdType']);
    const tenantIdType = fields.tenantIdType;
    if (tenantIdType !== 'text' && tenantIdType !== 'uuid') throw new TenancyError('TENANT_CONFIG_INVALID');
    const authorize = captureMethod<[TenantAccessRequest], ReturnType<TenantAuthorizer['authorize']>>(
      fields.authorizer, 'authorize', 'TENANT_CONFIG_INVALID',
    );
    this.#scope = new AuthorizationScope<TenantAccessRequest, Readonly<TenantMetadata>>({
      captureAccess: access => {
        const fields = captureRecord(access, 'TENANT_ACCESS_REQUIRED', ['tenantId', 'principal'], ['tenantId', 'principal']);
        const { tenantId, principal } = fields;
        if (!isLegacyTenantId(tenantId) || principal === null || principal === undefined) {
          throw new TenancyError('TENANT_ACCESS_REQUIRED');
        }
        return Object.freeze({ tenantId, principal });
      },
      authorize,
      resolve: resolution => {
        const tenantId = captureLegacyResolution(resolution);
        if (!isLegacyTenantId(tenantId) || (tenantIdType === 'uuid' && !isCanonicalUuid(tenantId))) {
          throw new TenancyError('TENANT_RESOLUTION_INVALID');
        }
        return Object.freeze({ tenantId });
      },
      denied: 'TENANT_ACCESS_DENIED',
      invalidWork: 'TENANT_CONFIG_INVALID',
    });
  }

  execute<TResult>(access: TenantAccessRequest, work: (tenant: Readonly<TenantMetadata>) => Promise<TResult>): Promise<TResult> {
    return this.#scope.execute(access, work);
  }
}
