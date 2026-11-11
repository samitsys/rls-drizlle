import type { TenantAccessRequest, TenantAuthorizer, TenantResolution } from '../contracts.js';
import type { TenantTransportAdapter } from './contracts.js';
import { deliverWithAuthorization } from './dispatch.js';

const HEADER = 'x-tenant-access';

/**
 * `@nats-io/nats-core`/`@nats-io/jetstream` 3.4.0 ship a self-inconsistent
 * declaration: `MsgImpl`/`NatsConnectionImpl` return `X | undefined` for
 * `headers`/`info`, while the `Msg`/`NatsConnection` interfaces they
 * implement declare that same property as `X` (optional, not explicitly
 * `| undefined`) — under this project's `exactOptionalPropertyTypes: true`
 * + `skipLibCheck: false`, that is a real TS2420 in the library's own
 * `.d.ts`, confirmed to fire from a single unrelated named import (it pulls
 * the whole declaration graph into the checked program, not just the
 * symbol used). Per explicit instruction, accepted as-is rather than
 * patched: this module never statically imports either package and
 * describes only the minimal structural shape it actually consumes. Real
 * `JsMsg`/`MsgHdrs` instances satisfy this shape by structure at runtime
 * (duck typing), proven by the real integration lane, not by matching the
 * library's own broken public types.
 */
export interface TenantJetStreamHeaders {
  has(key: string): boolean;
  get(key: string): string;
  set(key: string, value: string): void;
}
export interface TenantJetStreamMessage {
  readonly headers: TenantJetStreamHeaders | undefined;
  readonly data: Uint8Array;
  ack(): void;
  nak(millis?: number): void;
}

/** Sets the tenant claim on an already-created `MsgHdrs` (from the real `headers()` factory). */
export function tenantPublishHeaders(access: TenantAccessRequest, h: TenantJetStreamHeaders): TenantJetStreamHeaders {
  h.set(HEADER, JSON.stringify(access));
  return h;
}

function readAccess(msg: TenantJetStreamMessage): TenantAccessRequest | undefined {
  if (!msg.headers?.has(HEADER)) return undefined;
  try {
    const parsed: unknown = JSON.parse(msg.headers.get(HEADER));
    if (typeof parsed !== 'object' || parsed === null || !('tenantId' in parsed)) return undefined;
    return parsed as TenantAccessRequest;
  } catch { return undefined; }
}

function jetstreamConsumerAdapter<TMessage extends TenantJetStreamMessage>(): TenantTransportAdapter<TMessage> {
  return { extractContext: readAccess };
}

/**
 * Wraps a JetStream message handler so it never runs without a fresh
 * `authorizer.authorize()` call for this exact delivery — including every
 * redelivery the JetStream server performs for a message the handler never
 * acked. On success the message is acked here (implicit commit, same
 * posture as the Kafka adapter's auto-committed offset); on authorization
 * denial or handler failure the message is left unacked, so the server's
 * own ack_wait/redelivery policy decides what happens next (ADR0018,
 * decision1) — this adapter does not implement retry/backoff itself.
 */
export function withTenantAuthorization<TMessage extends TenantJetStreamMessage, TResult>(
  authorizer: TenantAuthorizer,
  handler: (data: Uint8Array, resolution: TenantResolution, msg: TMessage) => Promise<TResult>,
): (msg: TMessage) => Promise<TResult> {
  return async msg => {
    let result: TResult;
    await deliverWithAuthorization(jetstreamConsumerAdapter<TMessage>(), authorizer, msg, async (resolvedMsg, resolution) => {
      result = await handler(resolvedMsg.data, resolution, resolvedMsg);
      resolvedMsg.ack();
    });
    return result!;
  };
}
