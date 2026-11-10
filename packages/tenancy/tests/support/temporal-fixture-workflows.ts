// Deterministic Workflow code: no Node.js APIs, no direct Activity imports —
// only the Activity's type, per the Temporal TypeScript SDK sandbox rules.
import { proxyActivities } from '@temporalio/workflow';
import type { createFixtureActivities, GreetingPayload, OrderPayload, OrderRecord } from './temporal-fixture-activities.js';
import { temporalWorkflowInput } from '../../src/transport/temporal.js';
import type { TenantActivityEnvelope } from '../../src/transport/temporal.js';

const { doWork, validateOrder, recordOrder } = proxyActivities<ReturnType<typeof createFixtureActivities>>({
  startToCloseTimeout: '10 seconds',
  retry: { maximumAttempts: 1 },
});

export async function greetingWorkflow(envelope: TenantActivityEnvelope<GreetingPayload>): Promise<string> {
  return doWork(envelope);
}

/**
 * Multi-step pipeline (schedule-triggered or direct): each Activity is
 * reauthorized independently via the SAME original access claim carried in
 * the top-level envelope — a later step never trusts an earlier step's
 * already-resolved authorization.
 */
export async function multiStepOrderWorkflow(envelope: TenantActivityEnvelope<OrderPayload>): Promise<OrderRecord> {
  const validated = await validateOrder(envelope);
  return recordOrder(temporalWorkflowInput(envelope.access, validated));
}
