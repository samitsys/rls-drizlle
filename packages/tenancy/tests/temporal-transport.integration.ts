// Explicit real Temporal lane, NOT a node:test entrypoint. Downloads/starts
// the official time-skipping test server (@temporalio/testing), a real
// Worker and a real Workflow execution — not a mock of the SDK.
import { fileURLToPath } from 'node:url';
import { TestWorkflowEnvironment } from '@temporalio/testing';
import { Worker } from '@temporalio/worker';
import { WorkflowFailedError } from '@temporalio/client';
import { randomUUID } from 'node:crypto';
import type { TenantAuthorizer } from '../src/contracts.js';
import { temporalWorkflowInput } from '../src/transport/temporal.js';
import { createFixtureActivities } from './support/temporal-fixture-activities.js';
import { greetingWorkflow, multiStepOrderWorkflow } from './support/temporal-fixture-workflows.js';

function assert(value: unknown, message: string): asserts value { if (!value) throw new Error(message); }

const workflowsPath = fileURLToPath(new URL('./support/temporal-fixture-workflows.js', import.meta.url));

async function main(): Promise<void> {
  // createTimeSkipping()'s lite server does not implement ScheduleService
  // (CreateSchedule is unimplemented there); createLocal() runs the full
  // server binary, which Case D (ScheduleClient) requires.
  const testEnv = await TestWorkflowEnvironment.createLocal();
  const results: Record<string, unknown> = {};
  try {
    const taskQueue = `temporal-transport-${randomUUID()}`;

    // Case A: authorizer allows — the Activity reauthorizes via the real
    // TenantAuthorizer contract and the Workflow completes with its result.
    const allow: TenantAuthorizer = { authorize: async request => ({ tenantId: request.tenantId }) };
    const allowWorker = await Worker.create({
      connection: testEnv.nativeConnection, taskQueue,
      workflowsPath, activities: createFixtureActivities(allow),
    });
    const allowed = await allowWorker.runUntil(testEnv.client.workflow.execute(greetingWorkflow, {
      workflowId: `allow-${randomUUID()}`, taskQueue,
      args: [temporalWorkflowInput({ tenantId: 'A', principal: { subject: 'temporal-actor' } }, { name: 'World' })],
    }));
    assert(allowed === 'tenant:A:hello:World', `unexpected allowed result: ${allowed}`);
    results.allowed = allowed;

    // Case B: authorizer denies/revokes — the Activity must fail closed with
    // TENANT_TRANSPORT_UNAUTHORIZED, never silently succeed or hang.
    const deny: TenantAuthorizer = { authorize: async () => null };
    const denyWorker = await Worker.create({
      connection: testEnv.nativeConnection, taskQueue,
      workflowsPath, activities: createFixtureActivities(deny),
    });
    let denied: { failed: boolean; causeName?: string | undefined; causeMessage?: string | undefined } = { failed: false };
    try {
      await denyWorker.runUntil(testEnv.client.workflow.execute(greetingWorkflow, {
        workflowId: `deny-${randomUUID()}`, taskQueue,
        args: [temporalWorkflowInput({ tenantId: 'A', principal: { subject: 'temporal-actor' } }, { name: 'World' })],
      }));
    } catch (error) {
      assert(error instanceof WorkflowFailedError, `expected WorkflowFailedError, got ${String(error)}`);
      const cause = error.cause;
      denied = { failed: true,
        causeName: cause !== null && typeof cause === 'object' && 'name' in cause ? String((cause as { name: unknown }).name) : undefined,
        causeMessage: cause !== null && typeof cause === 'object' && 'message' in cause ? String((cause as { message: unknown }).message) : undefined };
    }
    assert(denied.failed, 'expected the Workflow to fail closed on denied authorization');
    results.denied = denied;

    // Case C: multi-step pipeline — each Activity reauthorizes independently
    // via the same original access claim, chained across two real Activities.
    const multiStepWorker = await Worker.create({
      connection: testEnv.nativeConnection, taskQueue,
      workflowsPath, activities: createFixtureActivities(allow),
    });
    const record = await multiStepWorker.runUntil(testEnv.client.workflow.execute(multiStepOrderWorkflow, {
      workflowId: `multistep-${randomUUID()}`, taskQueue,
      args: [temporalWorkflowInput({ tenantId: 'A', principal: { subject: 'temporal-actor' } }, { sku: 'WIDGET', quantity: 3 })],
    }));
    assert(record.tenantId === 'A' && record.sku === 'WIDGET' && record.quantity === 3 && record.validated === true,
      `unexpected multi-step record: ${JSON.stringify(record)}`);
    results.multiStep = record;

    // Case D: ScheduleClient — the same action is replayed by the Schedule on
    // every trigger, carrying the same baked-in access claim each time. The
    // second trigger must still be denied once authorization is revoked,
    // proving a Schedule cannot smuggle a stale authorization across replays.
    let scheduleAuthorized = true;
    const scheduleAuthorizer: TenantAuthorizer = { authorize: async request => scheduleAuthorized ? { tenantId: request.tenantId } : null };
    const scheduleWorker = await Worker.create({
      connection: testEnv.nativeConnection, taskQueue,
      workflowsPath, activities: createFixtureActivities(scheduleAuthorizer),
    });
    const scheduleResult = await scheduleWorker.runUntil(async () => {
      const handle = await testEnv.client.schedule.create({
        scheduleId: `schedule-${randomUUID()}`,
        action: { type: 'startWorkflow', workflowType: greetingWorkflow, taskQueue,
          args: [temporalWorkflowInput({ tenantId: 'A', principal: { subject: 'schedule-actor' } }, { name: 'Scheduled' })] },
        spec: { intervals: [{ every: '1d' }] }, // long enough it never fires on its own; triggered manually below.
      });
      try {
        async function triggerAndAwait(previousActionCount: number): Promise<{ ok: boolean; resultOrCode: unknown }> {
          await handle.trigger();
          let description = await handle.describe();
          const deadline = Date.now() + 15_000;
          while (description.info.recentActions.length <= previousActionCount) {
            assert(Date.now() < deadline, 'schedule trigger did not register in time');
            await new Promise(resolve => setTimeout(resolve, 200));
            description = await handle.describe();
          }
          const action = description.info.recentActions.at(-1);
          assert(action !== undefined, 'missing recent schedule action');
          const workflowHandle = testEnv.client.workflow.getHandle(action.action.workflow.workflowId, action.action.workflow.firstExecutionRunId);
          try { return { ok: true, resultOrCode: await workflowHandle.result() }; }
          catch (error) {
            assert(error instanceof WorkflowFailedError, `expected WorkflowFailedError from schedule run, got ${String(error)}`);
            const cause = error.cause;
            return { ok: false, resultOrCode: cause !== null && typeof cause === 'object' && 'name' in cause ? (cause as { name: unknown }).name : undefined };
          }
        }
        const first = await triggerAndAwait(0);
        scheduleAuthorized = false;
        const second = await triggerAndAwait(1);
        return { first, second };
      } finally { await handle.delete(); }
    });
    assert(scheduleResult.first.ok === true && scheduleResult.first.resultOrCode === 'tenant:A:hello:Scheduled',
      `unexpected first schedule trigger result: ${JSON.stringify(scheduleResult.first)}`);
    assert(scheduleResult.second.ok === false && scheduleResult.second.resultOrCode === 'ActivityFailure',
      `expected second schedule trigger to fail closed: ${JSON.stringify(scheduleResult.second)}`);
    results.schedule = scheduleResult;

    process.stdout.write(`${JSON.stringify({ schemaVersion: 1,
      claim: 'real-temporal-sdk-reauthorization-not-mocked', results })}\n`);
  } finally {
    await testEnv.teardown();
  }
}

try {
  await main();
} catch (error) {
  process.stderr.write(`${JSON.stringify({ ok: false, error: error instanceof Error ? { name: error.name, message: error.message } : String(error) })}\n`);
  process.exitCode = 1;
}
