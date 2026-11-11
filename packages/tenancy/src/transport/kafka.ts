import type { EachMessagePayload, ProducerRecord } from 'kafkajs';
import type { TenantAccessRequest, TenantAuthorizer, TenantResolution } from '../contracts.js';
import type { TenantTransportAdapter } from './contracts.js';
import { deliverWithAuthorization } from './dispatch.js';

const HEADER = 'x-tenant-access';

/**
 * Kafka carries the tenant claim in a message HEADER (TSV X03-04: "Real
 * producer/consumer headers"), separate from the message value/payload —
 * unlike the queue adapters (BullMQ/Bull), which embed `access` inside a
 * single structured job-data object. Kafka has no per-message
 * attempts/retry of its own: each message in the stream gets its own fresh
 * authorization, there is no cached claim carried across messages.
 */
export function tenantProducerRecord(topic: string, access: TenantAccessRequest, value: Buffer | string): ProducerRecord {
  return { topic, messages: [{ value, headers: { [HEADER]: JSON.stringify(access) } }] };
}

function readAccess(payload: EachMessagePayload): TenantAccessRequest | undefined {
  const raw = payload.message.headers?.[HEADER];
  if (raw === undefined || Array.isArray(raw)) return undefined;
  try {
    const parsed: unknown = JSON.parse(raw.toString());
    if (typeof parsed !== 'object' || parsed === null || !('tenantId' in parsed)) return undefined;
    return parsed as TenantAccessRequest;
  } catch { return undefined; }
}

function kafkaConsumerAdapter(): TenantTransportAdapter<EachMessagePayload> {
  return { extractContext: readAccess };
}

/**
 * Wraps an `eachMessage` handler so it never runs without a fresh
 * `authorizer.authorize()` call for this exact message — including every
 * message in the stream, not just the first. Does not implement retry,
 * offset management, or exactly-once semantics itself (ADR0018, decision1)
 * — that remains the consumer's own `eachMessage`/`eachBatch` configuration
 * and the application's own idempotency key design.
 */
export function withTenantAuthorization<TResult>(
  authorizer: TenantAuthorizer,
  handler: (value: Buffer | null, resolution: TenantResolution, payload: EachMessagePayload) => Promise<TResult>,
): (payload: EachMessagePayload) => Promise<TResult> {
  return async payload => {
    let result: TResult;
    await deliverWithAuthorization(kafkaConsumerAdapter(), authorizer, payload, async (resolvedPayload, resolution) => {
      result = await handler(resolvedPayload.message.value, resolution, resolvedPayload);
    });
    return result!;
  };
}
