import type { EventEmitter } from 'node:events';
import { Observable } from 'rxjs';
import type { Subscription } from 'rxjs';
import type { TenantAccessRequest, TenantAuthorizer, TenantResolution } from '../contracts.js';
import type { TenantTransportAdapter } from './contracts.js';
import { deliverWithAuthorization } from './dispatch.js';

export interface TenantEnvelope<T> {
  readonly access: TenantAccessRequest;
  readonly payload: T;
}

function envelopeAdapter<T>(): TenantTransportAdapter<TenantEnvelope<T>> {
  return { extractContext: envelope => envelope.access };
}

/**
 * Hot sources (EventEmitter, RxJS Subject) push to every subscriber
 * attached at emission time — there is no per-subscriber replay or
 * backpressure to lean on, so each subscriber must get its own fresh,
 * independent authorization for every single emission (ADR0018): two
 * subscribers (A/B) to the same emitter never share a resolution, and a
 * principal revoked between two emissions denies only the next one for
 * that specific subscriber, not retroactively and not for any other
 * subscriber. A denied/malformed emission is silently dropped for that
 * subscriber only — fail-closed per item, not fail-closed for the whole
 * stream (an unrelated subscriber keeps receiving values; one bad item
 * does not kill everyone's subscription). Wrapping only the
 * next/listener callback is NOT enough: `error`/`complete` from the
 * source still propagate unchanged, and unsubscribing (EventEmitter
 * `off`, RxJS teardown) must actually stop future authorization work for
 * that subscriber — both handled explicitly below.
 */

/** RxJS Observable/Subject variant. */
export function withTenantAuthorizationObservable<T>(
  source: Observable<TenantEnvelope<T>>,
  authorizer: TenantAuthorizer,
): Observable<{ payload: T; resolution: TenantResolution }> {
  return new Observable(subscriber => {
    const adapter = envelopeAdapter<T>();
    let closed = false;
    const subscription: Subscription = source.subscribe({
      next: envelope => {
        void deliverWithAuthorization(adapter, authorizer, envelope, async (resolved, resolution) => {
          if (!closed) subscriber.next({ payload: resolved.payload, resolution });
        }).catch(() => { /* denied/malformed: dropped for this subscriber only */ });
      },
      error: error => { closed = true; subscriber.error(error); },
      complete: () => { closed = true; subscriber.complete(); },
    });
    return () => { closed = true; subscription.unsubscribe(); };
  });
}

/** Node EventEmitter variant: one named event, one listener per call. */
export function withTenantAuthorizationEmitter<T>(
  emitter: EventEmitter,
  event: string,
  authorizer: TenantAuthorizer,
  onEach: (payload: T, resolution: TenantResolution) => void,
): () => void {
  const adapter = envelopeAdapter<T>();
  let closed = false;
  const listener = (envelope: TenantEnvelope<T>): void => {
    void deliverWithAuthorization(adapter, authorizer, envelope, async (resolved, resolution) => {
      if (!closed) onEach(resolved.payload, resolution);
    }).catch(() => { /* denied/malformed: dropped for this listener only */ });
  };
  emitter.on(event, listener);
  return () => { closed = true; emitter.off(event, listener); };
}
