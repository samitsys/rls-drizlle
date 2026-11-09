import { constants } from 'node:fs';
import * as fs from 'node:fs/promises';
import type { Stats } from 'node:fs';
import { dirname, join, parse, resolve } from 'node:path';
import type { ArtifactFileState, X01FindingCode, X01Status } from './output.js';

/** Internal classification only: never retain a path, error or server payload. */
export class LocalFileError extends Error {
  constructor(readonly kind: 'usage' | 'execution' | 'unsupported' | 'missing', readonly cleanupFailed = false) {
    super('CLI_LOCAL_FILE_FAILURE');
  }
}
const missing = (error: unknown): boolean => error instanceof Error && 'code' in error && error.code === 'ENOENT';
const badPath = (error: unknown): boolean => error instanceof Error && 'code' in error
  && ['ENOENT', 'ENOTDIR', 'ELOOP', 'ENAMETOOLONG'].includes(String(error.code));
function primitives(): void {
  if (typeof constants.O_NOFOLLOW !== 'number' || constants.O_NOFOLLOW <= 0
    || typeof constants.O_NONBLOCK !== 'number' || constants.O_NONBLOCK <= 0) throw new LocalFileError('unsupported');
}
export function fileGuard(signal?: AbortSignal): void {
  if (signal?.aborted) throw new Error('CLI_CANCELLED');
}
/** No openat/CAS claim: a trusted local directory without concurrent writers is required. */
export async function inspectAncestors(path: string): Promise<void> {
  primitives();
  const absolute = resolve(path), root = parse(absolute).root;
  const ancestors: string[] = [];
  for (let current = absolute; current !== root; current = dirname(current)) ancestors.push(current);
  ancestors.push(root);
  for (const current of ancestors.reverse()) {
    let stat: Stats;
    try { stat = await fs.lstat(current); }
    catch (error: unknown) { throw new LocalFileError(badPath(error) ? 'usage' : 'execution'); }
    if (stat.isSymbolicLink() || !stat.isDirectory()) throw new LocalFileError('usage');
  }
}
export interface LocalDocument { readonly text: string; readonly path: string; readonly stat: Stats; readonly bytes: number; }
export async function readLocalDocument(path: string, maxBytes = 2 * 1024 * 1024,
  privatePlan = false, signal?: AbortSignal): Promise<LocalDocument> {
  primitives(); fileGuard(signal);
  const absolute = resolve(path);
  let file: fs.FileHandle;
  try {
    await inspectAncestors(dirname(absolute));
    file = await fs.open(absolute, constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW);
  } catch (error: unknown) {
    if (error instanceof LocalFileError) throw error;
    throw new LocalFileError(badPath(error) ? 'usage' : 'execution');
  }
  let result: LocalDocument | undefined;
  let failure: unknown;
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size > maxBytes || (privatePlan
      && (stat.nlink !== 1 || (process.platform !== 'win32' && (stat.mode & 0o077) !== 0)))) throw new LocalFileError('usage');
    const buffer = Buffer.alloc(maxBytes + 1);
    let offset = 0;
    while (offset < buffer.length) {
      fileGuard(signal);
      const { bytesRead } = await file.read(buffer, offset, buffer.length - offset, null);
      if (bytesRead === 0) break;
      offset += bytesRead;
    }
    if (offset > maxBytes) throw new LocalFileError('usage');
    let text: string;
    try { text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buffer.subarray(0, offset)); }
    catch { throw new LocalFileError('usage'); }
    result = { path: absolute, text, stat, bytes: offset };
  } catch (error: unknown) { failure = error; }
  try { await file.close(); }
  catch { throw new LocalFileError('execution', true); }
  if (failure !== undefined) throw failure;
  if (result === undefined) throw new LocalFileError('execution');
  return result;
}
export async function readArtifact(path: string, maxBytes: number, signal?: AbortSignal): Promise<Buffer | null> {
  primitives(); fileGuard(signal);
  let file: fs.FileHandle;
  try {
    await inspectAncestors(dirname(resolve(path)));
    file = await fs.open(path, constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW);
  } catch (error: unknown) {
    if (missing(error)) return null;
    if (error instanceof LocalFileError) throw error;
    throw new LocalFileError(badPath(error) ? 'usage' : 'execution');
  }
  let buffer: Buffer | undefined, failure: unknown;
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.nlink !== 1) throw new LocalFileError('usage');
    if (stat.size > maxBytes) throw new LocalFileError('unsupported');
    buffer = Buffer.alloc(maxBytes + 1);
    let offset = 0;
    while (offset < buffer.length) {
      fileGuard(signal);
      const result = await file.read(buffer, offset, buffer.length - offset, null);
      if (result.bytesRead === 0) break;
      offset += result.bytesRead;
    }
    if (offset > maxBytes) throw new LocalFileError('unsupported');
    buffer = buffer.subarray(0, offset);
  } catch (error: unknown) { failure = error; }
  try { await file.close(); } catch { throw new LocalFileError('execution', true); }
  if (failure !== undefined) throw failure;
  if (buffer === undefined) throw new LocalFileError('execution');
  return buffer;
}
interface Destination { readonly path: string; readonly before: Stats | null; readonly content: string; readonly same: boolean; }
export interface PublicationResult {
  readonly status: X01Status; readonly code?: X01FindingCode; readonly files: ArtifactFileState[];
  readonly cleanup: 'complete' | 'failed'; readonly attemptedWrite: boolean;
}
async function destination(path: string, content: string, inputs: readonly LocalDocument[],
  overwrite: boolean, signal?: AbortSignal): Promise<Destination> {
  if (inputs.some(input => input.path === path)) throw new LocalFileError('usage');
  let before: Stats | null;
  try { before = await fs.lstat(path); }
  catch (error: unknown) { if (!missing(error)) throw error; before = null; }
  if (before !== null) {
    if (!before.isFile() || before.isSymbolicLink() || before.nlink !== 1 || inputs.some(input =>
      input.stat.ino === before.ino && input.stat.dev === before.dev)) throw new LocalFileError('usage');
    if (!overwrite) throw new LocalFileError('usage');
    // Bounded equality check. Larger files may still be explicitly replaced.
    if (before.size <= Buffer.byteLength(content)) {
      const existing = await readArtifact(path, Math.max(1, Buffer.byteLength(content)), signal);
      if (existing === null) throw new LocalFileError('usage');
      return { path, content, before, same: existing.equals(Buffer.from(content, 'utf8')) };
    }
  }
  return { path, content, before, same: false };
}
async function recheckDestination(item: Destination): Promise<void> {
  await inspectAncestors(dirname(item.path));
  let current: Stats | null;
  try { current = await fs.lstat(item.path); }
  catch (error: unknown) { if (!missing(error)) throw error; current = null; }
  if (item.before === null ? current !== null : current === null || !current.isFile() || current.isSymbolicLink()
    || current.nlink !== 1 || current.ino !== item.before.ino || current.dev !== item.before.dev) throw new LocalFileError('usage');
}

/** Publication order is SQL then manifest; the pair is deliberately NOT atomic. */
export async function publishArtifacts(dir: string, sql: string, manifest: string,
  inputs: readonly LocalDocument[], dryRun: boolean, overwrite: boolean, signal?: AbortSignal): Promise<PublicationResult> {
  const files: ArtifactFileState[] = [{ artifact: 'sql', state: 'not-attempted' }, { artifact: 'manifest', state: 'not-attempted' }];
  let stage: string | undefined;
  const owned = new Set<string>();
  let published = 0, attemptedWrite = false, cleanupFailed = false;
  let status: X01Status = 'conformant', code: X01FindingCode | undefined;
  let active: number | undefined;
  try {
    fileGuard(signal);
    const absolute = resolve(dir);
    await inspectAncestors(absolute);
    const dirBefore = await fs.lstat(absolute);
    await fs.access(absolute, constants.W_OK);
    const planned: Destination[] = [];
    for (const [name, content] of [['rls.sql', sql], ['rls.manifest.json', manifest]] as const) {
      planned.push(await destination(join(absolute, name), content, inputs, overwrite, signal));
    }
    planned.forEach((item, index) => { files[index]!.state = item.same ? 'unchanged' : 'planned'; });
    if (dryRun || planned.every(item => item.same)) {
      fileGuard(signal);
      return { status, files, cleanup: 'complete', attemptedWrite };
    }
    fileGuard(signal);
    await inspectAncestors(absolute);
    const dirNow = await fs.lstat(absolute);
    if (dirNow.dev !== dirBefore.dev || dirNow.ino !== dirBefore.ino) throw new LocalFileError('usage');
    stage = await fs.mkdtemp(join(absolute, '.rls-x01-'));
    attemptedWrite = true;
    await fs.chmod(stage, 0o700);
    for (const [index, item] of planned.entries()) {
      if (item.same) continue;
      fileGuard(signal); active = index;
      const scratch = join(stage, index === 0 ? 'sql' : 'manifest');
      const file = await fs.open(scratch, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600);
      owned.add(scratch);
      let closeFailed = false;
      try { await file.writeFile(item.content, 'utf8'); await file.sync(); }
      catch { throw new LocalFileError('execution'); }
      finally {
        try { await file.close(); }
        catch { cleanupFailed = true; closeFailed = true; }
      }
      if (closeFailed) throw new LocalFileError('execution', true);
      active = undefined;
    }
    for (const [index, item] of planned.entries()) {
      if (item.same) continue;
      fileGuard(signal); active = index;
      await recheckDestination(item);
      fileGuard(signal);
      const scratch = join(stage, index === 0 ? 'sql' : 'manifest');
      if (overwrite) await fs.rename(scratch, item.path);
      else await fs.link(scratch, item.path);
      // Record immediately after the visible operation, before cleanup can fail.
      files[index]!.state = 'written'; published++;
      if (overwrite) owned.delete(scratch);
      active = undefined;
    }
    active = undefined;
  } catch (error: unknown) {
    if (active !== undefined && files[active]?.state !== 'written') files[active]!.state = 'failed';
    for (const file of files) if (file.state === 'planned') file.state = 'not-attempted';
    if (error instanceof LocalFileError && error.cleanupFailed) cleanupFailed = true;
    status = cleanupFailed ? 'execution-error' : signal?.aborted ? 'cancelled'
      : error instanceof LocalFileError && error.kind === 'unsupported' ? 'unsupported'
      : error instanceof LocalFileError && error.kind === 'usage' ? 'usage-error' : 'execution-error';
    code = status === 'cancelled' ? 'CANCELLED' : status === 'unsupported' ? 'SURFACE_UNSUPPORTED'
      : status === 'usage-error' ? 'DESTINATION_CONFLICT' : 'EXECUTION_FAILED';
  } finally {
    for (const path of owned) {
      try { await fs.unlink(path); }
      catch { cleanupFailed = true; }
    }
    if (stage !== undefined) {
      try { await fs.rmdir(stage); }
      catch { cleanupFailed = true; }
    }
  }
  const complete = files.every(file => file.state === 'written' || file.state === 'unchanged');
  if (published > 0 && (!complete || cleanupFailed)) { status = 'partial'; code = 'PARTIAL_WRITE'; }
  else if (cleanupFailed) { status = 'execution-error'; code = 'CLEANUP_FAILED'; }
  else if (signal?.aborted) { status = 'cancelled'; code = 'CANCELLED'; }
  return { status, ...(code === undefined ? {} : { code }), files, cleanup: cleanupFailed ? 'failed' : 'complete', attemptedWrite };
}
