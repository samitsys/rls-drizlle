import type { TenantAccessRequest, TenantAuthorizer, TenantResolution } from '../contracts.js';
import type { TenantTransportAdapter } from './contracts.js';
import { deliverWithAuthorization } from './dispatch.js';

/**
 * Temporal has no adapter-registration system of its own: Workflows and
 * Activities are just functions. This fixed envelope shape, plus
 * `withTenantAuthorization`, is the "adapter" for Temporal (ADR0018/0019) —
 * there is nothing to register with a Worker beyond a normal Activity.
 */
export interface TenantActivityEnvelope<TPayload> {
  readonly access: TenantAccessRequest;
  readonly payload: TPayload;
}

/**
 * Single canonical construction point for Workflow/Activity input. Used on
 * the producer side, when starting a Workflow from a Temporal Client with an
 * already-authenticated principal's claim.
 */
export function temporalWorkflowInput<TPayload>(access: TenantAccessRequest, payload: TPayload): TenantActivityEnvelope<TPayload> {
  return { access, payload };
}

function temporalConsumerAdapter<TPayload>(): TenantTransportAdapter<TenantActivityEnvelope<TPayload>> {
  return { extractContext: envelope => envelope.access };
}

/**
 * Wraps a Temporal Activity function so it never runs without a fresh
 * `authorizer.authorize()` call for this exact execution attempt — including
 * every retry. Temporal may retry an Activity arbitrarily long after the
 * Workflow started; a principal revoked between start and this attempt is
 * denied, never served from the Workflow's original (possibly stale) claim.
 * This does not implement retry/idempotency itself (ADR0018, decision 1) —
 * that remains Temporal's own retry policy plus the application's own
 * idempotency key design.
 */
export function withTenantAuthorization<TPayload, TResult>(
  authorizer: TenantAuthorizer,
  activity: (payload: TPayload, resolution: TenantResolution) => Promise<TResult>,
): (envelope: TenantActivityEnvelope<TPayload>) => Promise<TResult> {
  return async envelope => {
    let result: TResult;
    await deliverWithAuthorization(temporalConsumerAdapter<TPayload>(), authorizer, envelope, async (resolvedEnvelope, resolution) => {
      result = await activity(resolvedEnvelope.payload, resolution);
    });
    return result!;
  };
}
