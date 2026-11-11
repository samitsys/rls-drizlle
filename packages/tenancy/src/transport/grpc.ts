import { Metadata, status as grpcStatus } from '@grpc/grpc-js';
import type { sendUnaryData, ServerUnaryCall } from '@grpc/grpc-js';
import type { TenantAccessRequest, TenantAuthorizer, TenantResolution } from '../contracts.js';
import type { TenantTransportAdapter } from './contracts.js';
import { deliverWithAuthorization, TenantTransportError } from './dispatch.js';
import type { TenantTransportErrorCode } from './dispatch.js';

const HEADER = 'x-tenant-access';

const GRPC_STATUS: Record<TenantTransportErrorCode, number> = {
  TENANT_TRANSPORT_CONTEXT_MISSING: grpcStatus.UNAUTHENTICATED,
  TENANT_TRANSPORT_UNAUTHORIZED: grpcStatus.PERMISSION_DENIED,
};

/**
 * gRPC carries the tenant claim in call metadata (same posture as the
 * header-based adapters: Kafka/NATS), set on the producer/client side
 * before the call is made.
 */
export function tenantMetadata(access: TenantAccessRequest, existing?: Metadata): Metadata {
  const md = existing ?? new Metadata();
  md.set(HEADER, JSON.stringify(access));
  return md;
}

function readAccess<Req, Res>(call: ServerUnaryCall<Req, Res>): TenantAccessRequest | undefined {
  const raw = call.metadata.get(HEADER)[0];
  if (raw === undefined) return undefined;
  try {
    const parsed: unknown = JSON.parse(typeof raw === 'string' ? raw : raw.toString('utf8'));
    if (typeof parsed !== 'object' || parsed === null || !('tenantId' in parsed)) return undefined;
    return parsed as TenantAccessRequest;
  } catch { return undefined; }
}

function grpcUnaryAdapter<Req, Res>(): TenantTransportAdapter<ServerUnaryCall<Req, Res>> {
  return { extractContext: readAccess };
}

/**
 * Wraps a unary handler so it never runs without a fresh
 * `authorizer.authorize()` call for this exact call — concurrent calls each
 * get their own independent authorization; a principal revoked mid-flight
 * denies any call that has not finished authorizing yet (ADR0018). Deadline
 * and cancellation remain gRPC's own mechanism (`call.cancelled`, deadline
 * propagation) — this wrapper does not reimplement them, it only maps a
 * denial to the closest standard gRPC status (`UNAUTHENTICATED` for a
 * missing/malformed claim, `PERMISSION_DENIED` for a denied/revoked one).
 */
export function withTenantAuthorization<Req, Res>(
  authorizer: TenantAuthorizer,
  handler: (request: Req, resolution: TenantResolution, call: ServerUnaryCall<Req, Res>) => Promise<Res>,
): (call: ServerUnaryCall<Req, Res>, callback: sendUnaryData<Res>) => void {
  return (call, callback) => {
    deliverWithAuthorization(grpcUnaryAdapter<Req, Res>(), authorizer, call, async (resolvedCall, resolution) => {
      callback(null, await handler(resolvedCall.request, resolution, resolvedCall));
    }).catch((error: unknown) => {
      const code = error instanceof TenantTransportError ? GRPC_STATUS[error.code] : grpcStatus.UNKNOWN;
      callback({ code, message: error instanceof Error ? error.message : String(error) });
    });
  };
}
