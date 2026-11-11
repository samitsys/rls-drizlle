import type { Job } from 'bullmq';
import type { TenantAccessRequest, TenantAuthorizer, TenantResolution } from '../contracts.js';
import type { TenantTransportAdapter } from './contracts.js';
import { deliverWithAuthorization } from './dispatch.js';

/**
 * BullMQ has no adapter-registration system of its own beyond `new
 * Worker(queueName, processorFn)` — this fixed job-data shape, plus
 * `withTenantAuthorization`, is the "adapter" (ADR0018 pattern, same as the
 * Temporal adapter in `./temporal.ts`).
 */
export interface TenantJobData<TPayload> {
  readonly access: TenantAccessRequest;
  readonly payload: TPayload;
}

/** Single canonical construction point for the producer side, when enqueuing
 * a job from an already-authenticated principal's claim. */
export function tenantJobData<TPayload>(access: TenantAccessRequest, payload: TPayload): TenantJobData<TPayload> {
  return { access, payload };
}

function bullmqConsumerAdapter<TPayload>(): TenantTransportAdapter<Job<TenantJobData<TPayload>>> {
  return { extractContext: job => job.data.access };
}

/**
 * Wraps a BullMQ Worker processor so it never runs without a fresh
 * `authorizer.authorize()` call for this exact attempt — including every
 * retry. A job may be retried arbitrarily long after it was enqueued; a
 * principal revoked between enqueue and this attempt is denied, never served
 * from the job's original (possibly stale) claim. Does not implement retry,
 * backoff, or idempotency itself (ADR0018, decision 1) — that remains
 * BullMQ's own retry/backoff policy plus the application's own idempotency
 * key design.
 */
export function withTenantAuthorization<TPayload, TResult>(
  authorizer: TenantAuthorizer,
  processor: (payload: TPayload, resolution: TenantResolution, job: Job<TenantJobData<TPayload>>) => Promise<TResult>,
): (job: Job<TenantJobData<TPayload>>) => Promise<TResult> {
  return async job => {
    let result: TResult;
    await deliverWithAuthorization(bullmqConsumerAdapter<TPayload>(), authorizer, job, async (resolvedJob, resolution) => {
      result = await processor(resolvedJob.data.payload, resolution, resolvedJob);
    });
    return result!;
  };
}
