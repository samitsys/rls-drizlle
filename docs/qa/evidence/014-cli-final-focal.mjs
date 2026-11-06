import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { constants } from 'node:os';
import { setImmediate as yieldTurn } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { packageRoot, requireThat, walk, plainParents, json } from 'file:///Users/satanare/dev/rls-drizzle/packages/tenancy/scripts/type-diagnostics.mjs';
import { fixedPaths, leaseAsync, verifyReceipt } from 'file:///Users/satanare/dev/rls-drizzle/packages/tenancy/scripts/compile-checked.mjs';

import { superviseRuntime } from 'file:///Users/satanare/dev/rls-drizzle/packages/tenancy/scripts/run-tests.mjs';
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
    requireThat(lane === undefined, 'Focal only');
    const code = await leaseAsync(pkg, async owned => {
      async function consume() {
        revoke = receiptRevoker(pkg, owned); cancel.revoke = revoke;
        const fresh = fs.lstatSync(fixedPaths(pkg, 'test').receipt);
        requireThat(json(fixedPaths(pkg, 'test').receipt).token === process.argv[2] && String(fresh.dev) === process.argv[3] && String(fresh.ino) === process.argv[4], 'Focal preparation ownership changed');
        const receipt = verifyReceipt(pkg, 'test');
        const directory = path.join(pkg, '.test-dist/tests');
        const files = [path.join(directory, 'package-content.test.js')];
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

try { process.exitCode = await runTests(packageRoot); } catch (error) { console.error(error); process.exitCode = 1; }
