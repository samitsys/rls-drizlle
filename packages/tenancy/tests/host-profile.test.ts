import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { closedChildPath, ensurePrivateTemporaryRoot, isInstalledHostTextProfile, pinnedNode, pinnedNpm, privateTemporaryRoot } from './support/host-profile.js';

test('host profile: Darwin keeps the observed temporary root; Linux uses a private passwd-home root, never tmpdir', () => {
  assert.equal(privateTemporaryRoot('darwin'), '/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode');
  const linux = privateTemporaryRoot('linux');
  assert.equal(linux, path.join(os.userInfo().homedir, '.cache/rls-drizzle-tenancy-tmp'));
  assert.equal(linux.startsWith('/tmp/') || linux.startsWith(fs.realpathSync(os.tmpdir()) + '/'), false);
  for (const platform of ['win32', 'freebsd', 'aix']) assert.throws(() => privateTemporaryRoot(platform), /HOST_PROFILE_UNSUPPORTED_PLATFORM/);
});

test('host profile: pinned Node/npm and closed PATH come from passwd home, not HOME or execPath', () => {
  const node = path.join(os.userInfo().homedir, '.nvm/versions/node', process.version, 'bin/node');
  const saved = process.env.HOME;
  process.env.HOME = '/nonexistent-overwritten-home';
  try {
    assert.equal(pinnedNode(), node);
    assert.equal(pinnedNpm(), path.join(path.dirname(node), 'npm'));
    assert.equal(closedChildPath(), [path.dirname(node), '/usr/bin', '/bin', '/usr/sbin', '/sbin'].join(':'));
  } finally { if (saved === undefined) delete process.env.HOME; else process.env.HOME = saved; }
});

test('host profile: ensured root is an account-owned plain directory without group/other write or setid bits', () => {
  const root = ensurePrivateTemporaryRoot();
  const stat = fs.lstatSync(root);
  assert.equal(stat.isDirectory() && !stat.isSymbolicLink(), true);
  assert.equal(stat.uid, process.getuid?.());
  assert.equal(stat.mode & 0o7022, 0);
  assert.equal(fs.realpathSync(root), root);
});

test('host profile: text fence is exact per platform', () => {
  const uid = 501, darwin = '0x1F5:0x0:0x47';
  assert.equal(isInstalledHostTextProfile('darwin', uid, darwin), true);
  assert.equal(isInstalledHostTextProfile('darwin', uid, undefined), false);
  assert.equal(isInstalledHostTextProfile('linux', uid, undefined), true);
  assert.equal(isInstalledHostTextProfile('linux', uid, darwin), false);
  assert.equal(isInstalledHostTextProfile('linux', -1, undefined), false);
  assert.equal(isInstalledHostTextProfile('win32', uid, undefined), false);
});
