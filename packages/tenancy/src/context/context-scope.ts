import { AsyncLocalStorage } from 'node:async_hooks';
import type {
  ContextAccessRequest, ContextAuthorizer, ContextDimensions, ContextMetadata, ContextProfiles, RlsContextDefinition,
} from '../contracts.js';
import { TenancyError } from '../errors.js';
import type { TenancyErrorCode } from '../errors.js';
import { captureContextAuthorizer, captureRecord, defineRlsContext } from './config.js';
import { captureResolution } from './values.js';
import type { CapturedResolution, ContextSetting } from './values.js';

interface Frame<TMetadata extends object> {
  state: 'authorizing' | 'active' | 'closed';
  metadata: TMetadata | undefined;
}

interface ScopeAdapter<TAccess, TMetadata extends object> {
  readonly captureAccess: (access: TAccess) => TAccess;
  readonly authorize: (access: TAccess) => Promise<unknown>;
  readonly resolve: (resolution: unknown, access: TAccess) => TMetadata;
  readonly denied: TenancyErrorCode;
  readonly invalidWork: TenancyErrorCode;
  readonly authorizationFailed?: TenancyErrorCode;
}

/** The only ALS/authorization lifecycle, shared by contextual and legacy adapters. */
export class AuthorizationScope<TAccess, TMetadata extends object> {
  readonly #storage = new AsyncLocalStorage<Frame<TMetadata>>();

  constructor(readonly adapter: ScopeAdapter<TAccess, TMetadata>) {}

  async execute<TResult>(access: TAccess, work: (metadata: TMetadata) => Promise<TResult>): Promise<TResult> {
    const inherited = this.#storage.getStore();
    if (inherited !== undefined) {
      throw new TenancyError(inherited.state === 'closed' ? 'TENANT_SCOPE_CLOSED' : 'TENANT_TRANSACTION_REENTRY');
    }
    const request = this.adapter.captureAccess(access);
    if (typeof work !== 'function') throw new TenancyError(this.adapter.invalidWork);
    const frame: Frame<TMetadata> = { state: 'authorizing', metadata: undefined };
    return this.#storage.run(frame, async () => {
      try {
        let resolution: unknown;
        try { resolution = await this.adapter.authorize(request); }
        catch (reason) {
          if (this.adapter.authorizationFailed !== undefined) throw new TenancyError(this.adapter.authorizationFailed);
          throw reason; // Explicit legacy contract: retain original rejection identity.
        }
        if (resolution === null) throw new TenancyError(this.adapter.denied);
        const metadata = this.adapter.resolve(resolution, request);
        frame.metadata = metadata;
        frame.state = 'active';
        return await work(metadata);
      } finally {
        frame.state = 'closed';
        frame.metadata = undefined;
      }
    });
  }
}

/** Private typed adapter. No database or SQL lifecycle is owned here. */
export class ContextScope<D extends ContextDimensions, P extends ContextProfiles<D>> {
  readonly #scope: AuthorizationScope<ContextAccessRequest<keyof P & string>, CapturedResolution<ContextMetadata<D, P, keyof P & string>>>;

  constructor(definition: RlsContextDefinition<D, P>, authorizer: ContextAuthorizer<D, P>) {
    const context = defineRlsContext(definition);
    const { authorize } = captureContextAuthorizer(authorizer);
    this.#scope = new AuthorizationScope<
      ContextAccessRequest<keyof P & string>, CapturedResolution<ContextMetadata<D, P, keyof P & string>>
    >({
      captureAccess: access => {
        const fields = captureRecord(access, 'CONTEXT_ACCESS_REQUIRED', ['profile', 'principal', 'candidates'], ['profile', 'principal']);
        const { profile, principal, candidates } = fields;
        if (typeof profile !== 'string' || !Object.hasOwn(context.profiles, profile) || principal === null || principal === undefined) {
          throw new TenancyError('CONTEXT_ACCESS_REQUIRED');
        }
        return Object.freeze({ profile: profile as keyof P & string, principal,
          ...(Object.hasOwn(fields, 'candidates') ? { candidates } : {}) });
      },
      authorize,
      resolve: (resolution, access) => captureResolution(context, access.profile, resolution),
      denied: 'CONTEXT_ACCESS_DENIED',
      invalidWork: 'CONTEXT_CONFIG_INVALID',
      authorizationFailed: 'CONTEXT_AUTHORIZATION_FAILED',
    });
  }

  execute<K extends keyof P & string, TResult>(
    access: ContextAccessRequest<K>,
    work: (metadata: ContextMetadata<D, P, K>, settings: readonly ContextSetting[]) => Promise<TResult>,
  ): Promise<TResult> {
    if (typeof work !== 'function') {
      // Let the common frame enforce reentry before input/work validation.
      return this.#scope.execute(access, work as unknown as (value: CapturedResolution<ContextMetadata<D, P, keyof P & string>>) => Promise<TResult>);
    }
    return this.#scope.execute(access, captured => {
      // resolve() checked equality to this exact requested K before constructing metadata.
      return work(captured.metadata as unknown as ContextMetadata<D, P, K>, captured.settings);
    });
  }
}
