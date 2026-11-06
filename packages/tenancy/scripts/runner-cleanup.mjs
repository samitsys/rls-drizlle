// Private test-driver utilities. No logging, I/O, global handlers or error mutation.
export async function captureOutcome(work) {
  try { return { status: 'fulfilled', value: await work() }; }
  catch (reason) { return { status: 'rejected', reason }; }
}

/** Attempt every owned action, including after rejection with undefined/null. */
export async function collectCleanupFailures(actions) {
  const failures = [];
  for (const action of actions) {
    const outcome = await captureOutcome(action);
    if (outcome.status === 'rejected') failures.push(outcome.reason);
  }
  return failures;
}

/** Primary first, then distinct observable cleanup reasons in action order. */
export function settleOutcome(execution, cleanupFailures) {
  const reasons = execution.status === 'rejected' ? [execution.reason] : [];
  for (const reason of cleanupFailures) {
    if (!reasons.some(previous => Object.is(previous, reason))) reasons.push(reason);
  }
  if (reasons.length === 1) throw reasons[0];
  if (reasons.length > 1) throw new AggregateError(reasons, 'Owned work and cleanup failed');
  return execution.value;
}
