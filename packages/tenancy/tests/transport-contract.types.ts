// Type-only consumer. Must be checked, never emitted/executed as a suite.
import type { TenantAccessRequest, TenantAuthorizer, TenantResolution } from '../src/contracts.js';
import type { TenantTransportAdapter } from '../src/transport/contracts.js';
import { deliverWithAuthorization, TenantTransportError } from '../src/transport/dispatch.js';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Assert<T extends true> = T;
type NotAny<T> = 0 extends (1 & T) ? false : true;

interface KafkaEnvelope { readonly key: string; readonly value: string; }

// Consumer-only: extractContext present, injectContext omitted entirely — not
// a stub, not `undefined` assigned, simply absent from the object literal.
// If either method were required, omitting the other would fail to compile.
const consumerOnly: TenantTransportAdapter<KafkaEnvelope> = {
  extractContext: envelope => ({ tenantId: envelope.key, principal: { subject: 'kafka-header' } }),
};
// Producer-only: the inverse, extractContext entirely omitted.
const producerOnly: TenantTransportAdapter<KafkaEnvelope> = {
  injectContext: (envelope, resolution) => ({ ...envelope, value: `${resolution.tenantId}:${envelope.value}` }),
};
// Both directions on the same adapter.
const both: TenantTransportAdapter<KafkaEnvelope> = { ...consumerOnly, ...producerOnly };
// Neither direction is also a structurally valid (if useless) adapter.
const neither: TenantTransportAdapter<KafkaEnvelope> = {};

declare const authorizer: TenantAuthorizer;
declare const envelope: KafkaEnvelope;
declare const wrongEnvelope: { readonly unrelated: number };
const handle = async (_envelope: KafkaEnvelope, _resolution: TenantResolution): Promise<void> => {};

// Positive: deliverWithAuthorization accepts a partial (consumer-only) adapter.
void deliverWithAuthorization(consumerOnly, authorizer, envelope, handle);
void deliverWithAuthorization(both, authorizer, envelope, handle);

// @ts-expect-error negative=unchecked-optional-call: extractContext is typed
// as possibly undefined; calling it without a guard/narrowing is a type
// error, not silently widened to `any`.
const uncheckedExtract: TenantAccessRequest = producerOnly.extractContext(envelope);

// @ts-expect-error negative=wrong-envelope-type: an adapter typed for a
// different envelope shape must not satisfy this dispatcher call.
void deliverWithAuthorization(consumerOnly, authorizer, wrongEnvelope, handle);

// @ts-expect-error negative=unknown-adapter-property: the contract is closed
// to the two documented methods; a typo/extra property is rejected, not
// silently accepted as an extension point.
const typoAdapter: TenantTransportAdapter<KafkaEnvelope> = { extractCotnext: () => undefined };

type _AssertErrorCodeNotAny = Assert<NotAny<InstanceType<typeof TenantTransportError>['code']>>;
type _AssertErrorCodeIsNarrow = Assert<Equal<InstanceType<typeof TenantTransportError>['code'],
  'TENANT_TRANSPORT_CONTEXT_MISSING' | 'TENANT_TRANSPORT_UNAUTHORIZED'>>;

void [neither, both, uncheckedExtract, typoAdapter];
