import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Single source of the private host profile used by tooling, installed-consumer
// fences and their tests. `.mjs` scripts import this file through Node's native
// type stripping; compiled tests import `.test-dist/tests/support/host-profile.js`.
// Values come from platform + passwd (os.userInfo), never from HOME/TMPDIR/execPath:
// probes overwrite those variables, and deriving the pin from execPath would make
// `realpath(execPath) === realpath(pinnedNode)` tautological.

// Any Node >=26 is accepted; the pinned runtime is the one executing this harness.
export const pinnedNodeVersion = process.version;

type HostPlatform = 'darwin' | 'linux';
function hostPlatform(platform: string = process.platform): HostPlatform {
  if (platform !== 'darwin' && platform !== 'linux') throw new Error(`HOST_PROFILE_UNSUPPORTED_PLATFORM: ${platform}`);
  return platform;
}

/** Account home from passwd; independent of a (possibly overwritten) HOME. */
function accountHome(): string {
  const home = os.userInfo().homedir;
  if (!path.isAbsolute(home) || path.normalize(home) !== home) throw new Error('HOST_PROFILE_UNSAFE_HOME');
  return home;
}

/** nvm Node matching the running version (>=26) for the current account (Darwin value unchanged from the observed profile). */
export function pinnedNode(): string {
  return path.join(accountHome(), '.nvm/versions/node', pinnedNodeVersion, 'bin/node');
}
export function pinnedNpm(): string {
  return path.join(path.dirname(pinnedNode()), 'npm');
}
/** Closed child PATH: pinned Node first, then the fixed system directories. */
export function closedChildPath(): string {
  return [path.dirname(pinnedNode()), '/usr/bin', '/bin', '/usr/sbin', '/sbin'].join(path.delimiter);
}

const observedDarwinTemporary = '/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode';
/**
 * Private temporary root. Patch/lease guards reject sticky or setid ancestors
 * (e.g. Linux /tmp) and the installed consumer rejects node_modules ancestors, so
 * Linux uses an account-owned 0700 directory under the passwd home instead of tmpdir.
 */
export function privateTemporaryRoot(platform: string = process.platform): string {
  return hostPlatform(platform) === 'darwin' ? observedDarwinTemporary
    : path.join(accountHome(), '.cache/rls-drizzle-tenancy-tmp');
}

/** Returns the root, creating it (0700, account-owned) only on Linux; never repairs foreign state. */
export function ensurePrivateTemporaryRoot(): string {
  const root = privateTemporaryRoot();
  if (hostPlatform() === 'linux') {
    try { fs.mkdirSync(root, { mode: 0o700 }); } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    }
  }
  const stat = fs.lstatSync(root);
  const uid = process.getuid?.();
  if (!stat.isDirectory() || stat.isSymbolicLink() || stat.uid !== uid || (stat.mode & 0o7022) !== 0
    || fs.realpathSync(root) !== root) throw new Error(`HOST_PROFILE_UNSAFE_TEMPORARY_ROOT: ${root}`);
  return root;
}

/** Exact observed Darwin profile, not a universal encoding parser. */
export function isInstalledDarwinTextEncoding(platform: string, uid: number, value: unknown): boolean {
  return platform === 'darwin' && Number.isSafeInteger(uid) && uid >= 0
    && value === `0x${uid.toString(16).toUpperCase()}:0x0:0x47`;
}
/**
 * Host text-encoding fence for the installed entry: Darwin injects the exact
 * __CF_USER_TEXT_ENCODING; Linux must not carry the variable at all.
 */
export function isInstalledHostTextProfile(platform: string, uid: number, value: unknown): boolean {
  if (platform === 'darwin') return isInstalledDarwinTextEncoding(platform, uid, value);
  return platform === 'linux' && Number.isSafeInteger(uid) && uid >= 0 && value === undefined;
}
