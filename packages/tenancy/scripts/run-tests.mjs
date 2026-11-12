import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { constants } from 'node:os';
import { setImmediate as yieldTurn } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { packageRoot, requireThat, walk, plainParents, json } from './type-diagnostics.mjs';
import { fixedPaths, leaseAsync, verifyReceipt } from './compile-checked.mjs';

const lanes = Object.freeze({
  'harness': 'postgres-harness.integration.js',
  'redis-harness': 'redis-harness.integration.js',
  'temporal': 'temporal-transport.integration.js',
  'rls-fixtures': 'rls-fixtures.integration.js',
  'sql': 'sql-executor.integration.js',
  'sql-context': 'sql-executor.integration.js',
  'http': 'nest-http.integration.js',
  'doctor': 'doctor.integration.js',
  'context-capture': 'context-capture.integration.js',
  'postgres-js-adapter': 'postgres-js-adapter.integration.js',
  'pg-bouncer-session': 'pgbouncer-session.integration.js',
  'pg-bouncer-transaction': 'pgbouncer-transaction.integration.js',
  'pg-bouncer-tenancy-runtime': 'pgbouncer-tenancy-runtime.integration.js',
  'postgres-js-nest': 'postgres-js-nest.integration.js',
  'batch-pipeline': 'batch-pipeline.integration.js',
  'relational-query-shapes': 'relational-query-shapes.integration.js',
  'views-sql-objects': 'views-sql-objects.integration.js',
  'bullmq-transport': 'bullmq-transport.integration.js',
  'bull-classic-transport': 'bull-classic-transport.integration.js',
  'kafka-transport': 'kafka-transport.integration.js',
  'nats-jetstream-transport': 'nats-jetstream-transport.integration.js',
  'grpc-transport': 'grpc-transport.integration.js',
  'cache-adapter': 'cache-adapter.integration.js',
  'cache-sql-composition': 'cache-sql-composition.integration.js',
  'search-postgres-fts': 'search-postgres-fts.integration.js',
  'context-child-scope': 'context-child-scope.integration.js',
  'context-query': 'context-query.integration.js',
});
const canceledExit = signal => signal === 'SIGINT' ? 130 : 143;
function cancellation() {
  return { signal: undefined, stop: undefined, revoke: undefined, error: undefined,
    request(signal) {
      this.signal ??= signal;
      // Signal callbacks never throw into the global event loop. Work observes
      // failures after teardown; forwarding must still happen if revocation fails.
      try { this.revoke?.(); } catch (error) { this.error ??= error; }
      this.stop?.(this.signal);
    },
  };
}
function groupExists(pgid) {
  if (!pgid) return false;
  try { process.kill(-pgid, 0); return true; }
  catch (error) { if (error.code === 'ESRCH') return false; if (error.code === 'EPERM') return true; throw error; }
}

/** POSIX group ownership comes only from our detached child, never a supplied PID.
 * A process deliberately escaping that group/session is outside this contract.
 */
export async function superviseRuntime(command, args, { cwd, timeoutMs = 300_000,
  graceMs = 1_000, killWaitMs = 5_000 } = {}, cancel = cancellation()) {
  requireThat(['darwin', 'linux'].includes(process.platform), 'Runtime supervision requires POSIX process groups; platform unsupported');
  for (const n of [timeoutMs, graceMs, killWaitMs]) requireThat(Number.isSafeInteger(n) && n > 0, 'Invalid runtime deadline');
  const result = { pid: undefined, pgid: undefined, childExit: null, childSignal: null,
    spawnError: null, stopReason: null, canceledSignal: null, escalated: false, groupEmpty: false };
  let child;
  let closed = false;
  let stopAt;
  let killedAt;
  let signalingError;
  function signalGroup(signal) {
    if (!result.pgid) return;
    try { process.kill(-result.pgid, signal); }
    catch (error) { if (error.code !== 'ESRCH') signalingError ??= error; }
  }
  function stop(reason, signal) {
    result.stopReason ??= reason;
    stopAt ??= performance.now();
    signalGroup(signal);
  }
  cancel.stop = signal => {
    result.canceledSignal ??= signal;
    stop('parent-canceled', signal);
  };
  if (cancel.signal) cancel.stop(cancel.signal);
  // Listeners are installed before the child can emit error/exit/close. The
  // parent's signal handlers are installed by runTests before lease acquisition.
  try {
    child = spawn(command, args, { cwd, stdio: 'inherit', detached: true });
    result.pid = child.pid; result.pgid = child.pid;
    child.on('error', error => { result.spawnError = error.message; stop('spawn-error', 'SIGTERM'); });
    child.once('spawn', () => {
      if (cancel.signal) cancel.stop(cancel.signal); // Forward pending startup cancellation.
    });
    child.once('close', (code, signal) => {
      result.childExit = code; result.childSignal = signal; closed = true;
    });
  } catch (error) { result.spawnError = error.message; closed = true; }
  const timeout = setTimeout(() => stop('timeout', 'SIGTERM'), timeoutMs);
  let poll;
  try {
    await new Promise((resolve, reject) => {
      function inspect() {
        try {
          const alive = groupExists(result.pgid);
          if (closed && !alive) { result.groupEmpty = true; resolve(); return; }
          if (closed && alive && !result.stopReason) stop('descendants-after-exit', 'SIGTERM');
          if (stopAt !== undefined && performance.now() - stopAt >= graceMs && killedAt === undefined) {
            result.escalated = true; killedAt = performance.now(); signalGroup('SIGKILL');
          }
          if (killedAt !== undefined && performance.now() - killedAt >= killWaitMs) {
            reject(new Error('Owned runtime group teardown deadline exceeded; lease retained')); return;
          }
          poll = setTimeout(inspect, 20);
        } catch (error) { reject(error); }
      }
      inspect();
    });
    // Closing the child reaps it; the group-empty check covers inherited workers
    // and descendants even when the group leader exited before them.
    if (signalingError) throw signalingError;
    result.canceledSignal = cancel.signal ?? result.canceledSignal;
    result.exit = result.canceledSignal ? canceledExit(result.canceledSignal)
      : result.stopReason === 'timeout' ? 124
      : result.spawnError ? 1
      : result.childSignal ? 128 + (constants.signals[result.childSignal] ?? 0)
      : result.stopReason === 'descendants-after-exit' && result.childExit === 0 ? 1
      : Number.isInteger(result.childExit) && result.childExit >= 0 ? result.childExit : 1;
  } catch (error) {
    error.runtime = result;
    error.retainLease = !result.groupEmpty;
    throw error;
  } finally {
    clearTimeout(timeout); clearTimeout(poll); cancel.stop = undefined;
  }
  return result;
}

function receiptRevoker(pkg, owned) {
  owned.assertOwner();
  const { receipt: file, evidence } = fixedPaths(pkg, 'test');
  const original = fs.lstatSync(file);
  const originalPackage = fs.lstatSync(pkg);
  requireThat(original.isFile() && !original.isSymbolicLink(), 'Unsafe receipt');
  const evidenceStat = fs.lstatSync(evidence);
  requireThat(evidenceStat.isFile() && !evidenceStat.isSymbolicLink(), 'Unsafe preparation evidence; refusing receipt cleanup');
  const receipt = json(file);
  const preparation = json(evidence);
  // Claim cleanup independently of freshness, but only for this package's last
  // successful preparation. A readable token alone is not proof of ownership.
  // This does not admit execution: verifyReceipt still checks every input/output.
  requireThat(receipt.format === 1 && receipt.target === 'test' && typeof receipt.token === 'string'
    && receipt.token.length > 0 && preparation.token === receipt.token && preparation.target === 'test'
    && preparation.identity?.pkg === pkg && preparation.wrapperExitCode === 0
    && ['CLEAN', 'WAIVER_APPLIED'].includes(preparation.admission)
    && preparation.admission === receipt.admission, 'Uncertain receipt ownership; refusing cleanup');
  return () => {
    plainParents(pkg);
    const currentPackage = fs.lstatSync(pkg);
    requireThat(currentPackage.ino === originalPackage.ino && currentPackage.dev === originalPackage.dev, 'Package identity changed; refusing receipt cleanup');
    let stat;
    try { stat = fs.lstatSync(file); } catch (error) { if (error.code === 'ENOENT') return; throw error; }
    owned.assertOwner();
    requireThat(stat.isFile() && !stat.isSymbolicLink() && stat.ino === original.ino && stat.dev === original.dev
      && json(file).token === receipt.token, 'Receipt ownership changed; refusing cleanup');
    fs.unlinkSync(file);
  };
}

export async function runTests(pkg = packageRoot, lane, timing) {
  const cancel = cancellation();
  const onInterrupt = () => cancel.request('SIGINT');
  const onTerminate = () => cancel.request('SIGTERM');
  process.on('SIGINT', onInterrupt); process.on('SIGTERM', onTerminate);
  let revoke;
  let successful = false;
  let runtime;
  try {
    requireThat(['darwin', 'linux'].includes(process.platform), 'Runtime supervision requires POSIX process groups; platform unsupported');
    requireThat(lane === undefined || Object.hasOwn(lanes, lane), 'Unknown test lane');
    const code = await leaseAsync(pkg, async owned => {
      async function consume() {
        revoke = receiptRevoker(pkg, owned); cancel.revoke = revoke;
        const receipt = verifyReceipt(pkg, 'test');
        const directory = path.join(pkg, '.test-dist/tests');
        const files = lane === undefined ? (fs.existsSync(directory) ? walk(directory).filter(f => f.endsWith('.test.js')).sort() : [])
          : [path.join(directory, lanes[lane])];
        requireThat(files.length > 0, 'No compiled runtime tests found.');
        for (const file of files) requireThat(fs.existsSync(file) && Object.hasOwn(receipt.files, path.relative(path.join(pkg, '.test-dist'), file)), `Missing compiled lane: ${lane}`);
        await yieldTurn(); // Deliver pending startup signals before spawning a runtime.
        if (cancel.signal) return canceledExit(cancel.signal);
        const fixedArgs = lane === 'sql-context' ? ['--case', 'CONTEXT015']
          : lane === 'http' ? ['--012-http-runtime-authorized'] : [];
        const args = lane === undefined ? ['--test', ...files] : [...files, ...fixedArgs];
        runtime = await superviseRuntime(process.execPath, args, { cwd: pkg, ...timing }, cancel);
        if (cancel.error) throw cancel.error;
        if (runtime.exit !== 0) return runtime.exit;
        verifyReceipt(pkg, 'test');
        await yieldTurn(); // Pending cancellation during synchronous hash verification is not success.
        if (cancel.signal) return canceledExit(cancel.signal);
        if (cancel.error) throw cancel.error;
        successful = true;
        return 0;
      }
      let result;
      let failure;
      try { result = await consume(); } catch (error) { failure = error; }
      if (!successful) {
        try { revoke?.(); } catch (error) {
          const combined = failure ? new AggregateError([failure, error], 'Runtime and receipt cleanup failed') : error;
          combined.retainLease = failure?.retainLease === true;
          failure = combined;
        }
      }
      if (failure) throw failure;
      return result;
    });
    if (runtime) console.log(`RUNTIME_RESULT ${JSON.stringify(runtime)}`);
    return cancel.signal ? canceledExit(cancel.signal) : code;
  } catch (error) {
    successful = false;
    // Includes lease-release failure after otherwise successful runtime. Do not
    // follow a replaced receipt or remove a foreign lease/output directory.
    try { revoke?.(); } catch (cleanupError) { throw new AggregateError([error, cleanupError], 'Runtime and receipt cleanup failed'); }
    throw error;
  } finally {
    cancel.stop = undefined; cancel.revoke = undefined;
    process.off('SIGINT', onInterrupt); process.off('SIGTERM', onTerminate);
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    requireThat(process.argv.length <= 3, 'Expected at most one exact test lane');
    process.exitCode = await runTests(packageRoot, process.argv[2]);
  } catch (error) { console.error(error); process.exitCode = 1; }
}
