import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { tmpdir } from 'node:os';

test('diagnostic fail-closed oracles are independent of TypeScript admission', () => {
  const bootstrap = fileURLToPath(new URL('../../scripts/checked-tooling.test.mjs', import.meta.url));
  const result = spawnSync(process.execPath, ['--test', '--test-name-pattern=classifier:', bootstrap], {
    encoding: 'utf8', timeout: 30_000, maxBuffer: 16 * 1024 * 1024,
    env: { PATH: `${dirname(process.execPath)}:/usr/bin:/bin`, TMPDIR: tmpdir(), LANG: 'en_US.UTF-8', TZ: 'UTC' },
  });
  assert.equal(result.error, undefined);
  assert.equal(result.signal, null);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /exact four/);
});
