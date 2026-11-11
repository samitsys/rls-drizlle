import type { Job } from 'bull';
import type { TenantAccessRequest, TenantAuthorizer, TenantResolution } from '../contracts.js';
import type { TenantTransportAdapter } from './contracts.js';
import { deliverWithAuthorization } from './dispatch.js';

/**
 * Separate adapter/binding lane from BullMQ (TSV X03-03: "not inferred from
 * BullMQ"). Bull classic has its own `Job`/`Queue.process` types, distinct
 * package, distinct internal Redis client — nothing here is shared code with
 * `./bullmq.ts` beyond the generic `TenantTransportAdapter`/
 * `deliverWithAuthorization` contract (story028).
 */
export interface TenantJobData<TPayload> {
  readonly access: TenantAccessRequest;
  readonly payload: TPayload;
}

/** Single canonical construction point for the producer side. */
export function tenantJobData<TPayload>(access: TenantAccessRequest, payload: TPayload): TenantJobData<TPayload> {
  return { access, payload };
}

function bullConsumerAdapter<TPayload>(): TenantTransportAdapter<Job<TenantJobData<TPayload>>> {
  return { extractContext: job => job.data.access };
}

/**
 * Wraps a Bull classic process callback so it never runs without a fresh
 * `authorizer.authorize()` call for this exact attempt — including every
 * retry. Bull classic's `ProcessPromiseFunction` returns `Promise<void>`
 * (no typed return value, unlike BullMQ) — this is the real, documented
 * surface, not a narrowing invented here.
 */
export function withTenantAuthorization<TPayload>(
  authorizer: TenantAuthorizer,
  processor: (payload: TPayload, resolution: TenantResolution, job: Job<TenantJobData<TPayload>>) => Promise<void>,
): (job: Job<TenantJobData<TPayload>>) => Promise<void> {
  return async job => {
    await deliverWithAuthorization(bullConsumerAdapter<TPayload>(), authorizer, job, async (resolvedJob, resolution) => {
      await processor(resolvedJob.data.payload, resolution, resolvedJob);
    });
  };
}
