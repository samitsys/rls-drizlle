import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawn, spawnSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { tmpdir } from 'node:os';

// The original 002 oracles now execute in the independent Node/ESM bootstrap:
// stale suites/renames, zero suites, all four deleted build artifacts, symlinks
// and the protected sentinel are still asserted, with fresh-receipt checks added.
test('output regression oracles remain executable outside admitted TS artifacts', () => {
  const bootstrap = fileURLToPath(new URL('../../scripts/checked-tooling.test.mjs', import.meta.url));
  const result = spawnSync(process.execPath, ['--test', '--test-name-pattern=output regression', bootstrap], {
    encoding: 'utf8', timeout: 180_000, maxBuffer: 64 * 1024 * 1024,
    env: { PATH: `${dirname(process.execPath)}:/usr/bin:/bin`, TMPDIR: tmpdir(), LANG: 'en_US.UTF-8', TZ: 'UTC' },
  });
  assert.equal(result.error, undefined);
  assert.equal(result.signal, null);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /output regression: stale suites/);
});

// Private ESM bootstrap, without TS imports/suppressions or changes to the
// admitted test graph. IPC carries only exact groups owned by this child.
test('installed launcher bootstrap regression is included in the unit flow', async () => {
  const bootstrap = fileURLToPath(new URL('../../scripts/installed-launcher.test.mjs', import.meta.url));
  const child = spawn(process.execPath, [bootstrap], {
    detached: true, stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
    env: { PATH: `${dirname(process.execPath)}:/usr/bin:/bin`, TMPDIR: tmpdir(), LANG: 'en_US.UTF-8', TZ: 'UTC' },
  });
  const groups = new Set<number>();
  if (child.pid !== undefined) groups.add(child.pid);
  let output = '', bytes = 0, fault: Error | undefined;
  const signal = (pid: number, name: NodeJS.Signals): void => {
    try { process.kill(-pid, name); }
    catch (error) { if (!(error instanceof Error && 'code' in error && error.code === 'ESRCH')) fault ??= new Error('LAUNCHER_BRIDGE_SIGNAL_UNCERTAIN', { cause: error }); }
  };
  const alive = (pid: number): boolean => {
    try { process.kill(-pid, 0); return true; }
    catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ESRCH') return false;
      fault ??= new Error('LAUNCHER_BRIDGE_GROUP_UNCERTAIN', { cause: error }); return true;
    }
  };
  child.on('message', message => {
    if (typeof message !== 'object' || message === null || !('launcherGroup' in message) || !('phase' in message)) return;
    const pid = message.launcherGroup;
    if (typeof pid !== 'number' || !Number.isSafeInteger(pid) || pid <= 1 || pid === process.pid || pid === child.pid) return;
    if (message.phase === 'owned') groups.add(pid);
    if (message.phase === 'drained' && !alive(pid)) groups.delete(pid);
  });
  const stop = (): void => {
    fault ??= new Error('LAUNCHER_BRIDGE_INTERRUPTED');
    for (const pid of groups) signal(pid, 'SIGTERM');
  };
  process.on('SIGTERM', stop); process.on('SIGINT', stop);
  const capture = (chunk: Buffer): void => {
    bytes += chunk.length;
    if (bytes <= 1024 * 1024) output += chunk.toString('utf8');
    else { fault ??= new Error('LAUNCHER_BRIDGE_OUTPUT_LIMIT'); for (const pid of groups) signal(pid, 'SIGTERM'); }
  };
  child.stdout?.on('data', capture); child.stderr?.on('data', capture);
  const closed = new Promise<{ code: number | null; signal: NodeJS.Signals | null }>(resolve => {
    child.once('error', error => { fault ??= error; });
    child.once('close', (code, exitSignal) => resolve({ code, signal: exitSignal }));
  });
  const result = await Promise.race([closed, delay(240_000, 'deadline' as const, { ref: false })]);
  if (result === 'deadline') {
    fault ??= new Error('LAUNCHER_BRIDGE_TIMEOUT');
    for (const pid of groups) signal(pid, 'SIGTERM');
    await Promise.race([closed, delay(4_000, undefined, { ref: false })]);
  }
  // Even a normal exit is not proof that npm's descendants/streams drained.
  for (const pid of groups) if (alive(pid)) {
    fault ??= new Error(`LAUNCHER_BRIDGE_GROUP_REMAINED: ${pid}`); signal(pid, 'SIGKILL');
  }
  const until = Date.now() + 3_000;
  while ([...groups].some(alive) && Date.now() < until) await delay(20);
  const groupRemains = [...groups].some(alive);
  const final = await Promise.race([closed, delay(1_000, 'unclosed' as const, { ref: false })]);
  process.off('SIGTERM', stop); process.off('SIGINT', stop);
  assert.equal(groupRemains, false, 'launcher owned process group remains; retain fixture');
  assert.notEqual(final, 'unclosed', 'launcher streams/child remain open; retain fixture');
  assert.equal(fault, undefined, output);
  assert.notEqual(result, 'deadline');
  if (final === 'unclosed') throw new Error('LAUNCHER_BRIDGE_UNCLOSED');
  assert.equal(final.signal, null); assert.equal(final.code, 0, output);
  assert.match(output, /installed launcher bootstrap: real npm lifecycle/u);
});
