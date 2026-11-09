import type {
  ContextAccessRequest, ContextAuthorizer, ContextDimensions, ContextMetadata, ContextProfiles,
  RlsContextDefinition, TenantAccessRequest, TenantAuthorizer, TenantIdType, TenantMetadata,
} from '../contracts.js';

export interface ContextRuntimeOptions<D extends ContextDimensions, P extends ContextProfiles<D>> {
  readonly context: RlsContextDefinition<D, P>;
  readonly authorizer: ContextAuthorizer<D, P>;
}

export interface ContextRuntime<D extends ContextDimensions, P extends ContextProfiles<D>> {
  run<K extends keyof P & string, TResult>(
    access: ContextAccessRequest<K>,
    work: (metadata: ContextMetadata<D, P, K>) => Promise<TResult>,
  ): Promise<TResult>;
}

export interface TenantRuntimeOptions {
  readonly authorizer: TenantAuthorizer;
  readonly tenantIdType: TenantIdType;
}

export interface TenantRuntime {
  run<TResult>(
    access: TenantAccessRequest,
    work: (metadata: Readonly<TenantMetadata>) => Promise<TResult>,
  ): Promise<TResult>;
}
