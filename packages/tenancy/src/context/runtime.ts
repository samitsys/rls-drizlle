import type { ContextAuthorizer, ContextDimensions, ContextProfiles, RlsContextDefinition } from '../contracts.js';
import { captureRecord } from './config.js';
import { ContextScope } from './context-scope.js';
import type { ContextRuntime, ContextRuntimeOptions, TenantRuntime, TenantRuntimeOptions } from './runtime-contracts.js';
import { TenantScope } from './tenant-scope.js';

/** Explicit non-SQL boundary. Authorization/lifetime remain owned by the existing scope. */
export function createContextRuntime<const D extends ContextDimensions, const P extends ContextProfiles<D>>(
  options: ContextRuntimeOptions<D, P>,
): ContextRuntime<D, P> {
  const fields = captureRecord(options, 'CONTEXT_CONFIG_INVALID', ['context', 'authorizer'], ['context', 'authorizer']);
  // ContextScope validates/captures the definition and the opaque authorizer method.
  const scope = new ContextScope(fields.context as RlsContextDefinition<D, P>, fields.authorizer as ContextAuthorizer<D, P>);
  const run: ContextRuntime<D, P>['run'] = (access, work) => scope.execute(access,
    // Do not forward the private settings argument, or preempt reentry/closed validation.
    typeof work === 'function' ? metadata => work(metadata) : work);
  return Object.freeze({ get run() { return run; } });
}

export function createTenantRuntime(options: TenantRuntimeOptions): TenantRuntime {
  const fields = captureRecord(options, 'TENANT_CONFIG_INVALID', ['authorizer', 'tenantIdType'], ['authorizer', 'tenantIdType']);
  // TenantScope retains its own validation and the legacy resolution-getter exception.
  const scope = new TenantScope(fields as unknown as TenantRuntimeOptions);
  const run: TenantRuntime['run'] = (access, work) => scope.execute(access, work);
  return Object.freeze({ get run() { return run; } });
}
