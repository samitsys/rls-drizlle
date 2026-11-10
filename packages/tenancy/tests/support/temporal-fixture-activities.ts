// Activities run in a normal Node.js process; separate file from Workflows.
import type { TenantAuthorizer, TenantResolution } from '../../src/contracts.js';
import { withTenantAuthorization } from '../../src/transport/temporal.js';

export interface GreetingPayload { readonly name: string; }
export interface OrderPayload { readonly sku: string; readonly quantity: number; }
export interface OrderRecord { readonly tenantId: string; readonly sku: string; readonly quantity: number; readonly validated: boolean; }

export async function rawGreetActivity(payload: GreetingPayload, resolution: TenantResolution): Promise<string> {
  return `tenant:${resolution.tenantId}:hello:${payload.name}`;
}

/** Two-step pipeline: validate() then record(), each independently
 * reauthorized — a later step is never allowed to trust an earlier step's
 * authorization result from the same Workflow run. */
export async function rawValidateOrderActivity(payload: OrderPayload, resolution: TenantResolution): Promise<OrderPayload & { readonly tenantId: string }> {
  if (payload.quantity <= 0) throw new Error('ORDER_QUANTITY_INVALID');
  return { ...payload, tenantId: resolution.tenantId };
}
export async function rawRecordOrderActivity(payload: OrderPayload & { readonly tenantId: string }, resolution: TenantResolution): Promise<OrderRecord> {
  if (payload.tenantId !== resolution.tenantId) throw new Error('ORDER_TENANT_MISMATCH');
  return { tenantId: resolution.tenantId, sku: payload.sku, quantity: payload.quantity, validated: true };
}

/** Dependency-injection factory (Temporal's documented pattern): the
 * authorizer is closed over per Worker, never passed through Workflow input. */
export const createFixtureActivities = (authorizer: TenantAuthorizer) => ({
  doWork: withTenantAuthorization<GreetingPayload, string>(authorizer, rawGreetActivity),
  validateOrder: withTenantAuthorization<OrderPayload, OrderPayload & { readonly tenantId: string }>(authorizer, rawValidateOrderActivity),
  recordOrder: withTenantAuthorization<OrderPayload & { readonly tenantId: string }, OrderRecord>(authorizer, rawRecordOrderActivity),
});
