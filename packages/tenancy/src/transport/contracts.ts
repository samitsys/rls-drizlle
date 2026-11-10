import type { TenantAccessRequest, TenantResolution } from '../contracts.js';

/**
 * Minimal, segregated transport contract (ADR0018, decision 1). Each adapter
 * implements only the direction it needs: a consumer-only adapter provides
 * `extractContext`, a producer-only adapter provides `injectContext`, neither
 * is required to stub the other. No fail-closed guarantee lives here — it
 * lives in `deliverWithAuthorization`, the single dispatcher every adapter
 * must pass through.
 */
export interface TenantTransportAdapter<TEnvelope = unknown> {
  /** Extracts the tenant/principal claim from an inbound envelope. Absent return = no context. */
  extractContext?(envelope: TEnvelope): TenantAccessRequest | undefined;
  /** Injects the resolved tenant into an outbound envelope (producer side). */
  injectContext?(envelope: TEnvelope, resolution: TenantResolution): TEnvelope;
}
