import type { TenantAuthorizer, TenantResolution } from '../contracts.js';
import type { TenantTransportAdapter } from './contracts.js';

const messages = {
  TENANT_TRANSPORT_CONTEXT_MISSING: 'No tenant context could be extracted from the transport envelope.',
  TENANT_TRANSPORT_UNAUTHORIZED: 'Tenant authorization was denied or revoked for this delivery.',
} as const;

export type TenantTransportErrorCode = keyof typeof messages;

export class TenantTransportError extends Error {
  readonly code: TenantTransportErrorCode;

  constructor(code: TenantTransportErrorCode) {
    super(messages[code]);
    this.name = 'TenantTransportError';
    this.code = code;
  }
}

/**
 * The single point every transport adapter must pass through (ADR0018). No
 * adapter can reach `handle` without a fresh `authorize()` call for this
 * exact delivery — a revoked principal between extraction and delivery is
 * denied, not served from a cached prior authorization. Deliberately does
 * not implement retry, batching, or idempotency: those remain an explicit,
 * domain-owned policy decision (ADR0018, decision 1).
 */
export async function deliverWithAuthorization<TEnvelope>(
  adapter: TenantTransportAdapter<TEnvelope>,
  authorizer: TenantAuthorizer,
  envelope: TEnvelope,
  handle: (envelope: TEnvelope, resolution: TenantResolution) => Promise<void>,
): Promise<void> {
  const access = adapter.extractContext?.(envelope);
  if (!access) throw new TenantTransportError('TENANT_TRANSPORT_CONTEXT_MISSING');
  const resolution = await authorizer.authorize(access);
  if (!resolution) throw new TenantTransportError('TENANT_TRANSPORT_UNAUTHORIZED');
  await handle(envelope, resolution);
}
