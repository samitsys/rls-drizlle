/** Narrow022 corpus and ports. No installer, process supervisor or pack authority. */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { isBuiltin } from 'node:module';
import { supportedSubpaths } from './supported-subpaths.js';
import type { CompilerCheck, Diagnostic, ProcessObservation } from './installed-consumer.js';

export const contextCoreCaseIds = ['C-CONTEXT-RUNTIME', 'C-CONTEXT-TYPES', 'C-CONTEXT-CLOSURE', 'C-EXPORT-BOUNDARY'] as const;
export type ContextCoreCaseId = typeof contextCoreCaseIds[number];
export const context022Negatives = [
  ['context022-missing-access', 'TS2741', 'principal'],
  ['context022-unknown-profile', 'TS2322', 'unknown'],
  ['context022-disallowed-dimension', 'TS2339', 'accounts'],
  ['context022-scalar-array', 'TS2322', 'string'],
  ['context022-readonly-values', 'TS2540', 'subject'],
  ['context022-readonly-array', 'TS2339', 'push'],
  ['context022-sync-callback', 'TS2322', 'Promise'],
  ['context022-result', 'TS2322', 'number'],
  ['context022-no-settings', 'TS2345', 'arguments'],
  ['context022-no-current', 'TS2339', 'current'],
] as const;
export const context022Scenarios = ['equal', 'contextual', 'legacy', 'denied', 'empty', 'copy', 'closed', 'fresh', 'mismatch'] as const;
type NegativeId022 = typeof context022Negatives[number][0];
export interface ContextRuntimeFacts022 {
  readonly exports: readonly string[]; readonly scenarios: readonly string[]; readonly workCalls: number;
  readonly authorizerCalls: number; readonly deniedWorkCalls: number; readonly emptyWorkCalls: number; readonly closedWorkCalls: number;
  readonly process: ProcessObservation; readonly physicalInventorySha256: string;
}
export interface ContextTypesFacts022 {
  readonly baseline: CompilerCheck; readonly restored: CompilerCheck; readonly sourceSha256: string; readonly restoredSourceSha256: string;
  readonly negatives: readonly Readonly<{ id: NegativeId022; statement: number; removed: CompilerCheck; diagnostic: Diagnostic }>[];
  readonly physicalInventorySha256: string;
}
export interface ClosureFacts022 {
  readonly entries: readonly Readonly<{ key: string; jsFiles: number; declarationFiles: number; sha256: string }>[];
  readonly physicalInventorySha256: string;
}
export interface BoundaryFacts022 {
  readonly denied: readonly Readonly<{ subpath: string; code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' }>[];
  readonly process: ProcessObservation; readonly physicalInventorySha256: string;
}
export interface ContextCoreFacts022 {
  readonly 'C-CONTEXT-RUNTIME': ContextRuntimeFacts022;
  readonly 'C-CONTEXT-TYPES': ContextTypesFacts022;
  readonly 'C-CONTEXT-CLOSURE': ClosureFacts022;
  readonly 'C-EXPORT-BOUNDARY': BoundaryFacts022;
}
const fail = (): never => { throw new Error('CONTEXT022_INSTALLED_INVALID'); };
const hash = (source: string | Buffer) => createHash('sha256').update(source).digest('hex');
export function decodeInstalledContext022(value: unknown): Omit<ContextRuntimeFacts022, 'process' | 'physicalInventorySha256'> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return fail();
  const fields = Object.fromEntries(Object.entries(value));
  const names = ['exports', 'scenarios', 'workCalls', 'authorizerCalls', 'deniedWorkCalls', 'emptyWorkCalls', 'closedWorkCalls'];
  if (Object.keys(fields).length !== names.length || names.some(name => !Object.hasOwn(fields, name))) return fail();
  if (!Array.isArray(fields.exports) || fields.exports.some(v => typeof v !== 'string')
    || JSON.stringify(fields.exports) !== JSON.stringify(['assertContextScopeEqual', 'createContextRuntime', 'createTenantRuntime'])
    || !Array.isArray(fields.scenarios) || JSON.stringify(fields.scenarios) !== JSON.stringify(context022Scenarios)
    || fields.workCalls !== 5 || fields.authorizerCalls !== 2 || fields.deniedWorkCalls !== 0 || fields.emptyWorkCalls !== 0 || fields.closedWorkCalls !== 0) return fail();
  return { exports: ['assertContextScopeEqual', 'createContextRuntime', 'createTenantRuntime'], scenarios: [...context022Scenarios],
    workCalls: 5, authorizerCalls: 2, deniedWorkCalls: 0, emptyWorkCalls: 0, closedWorkCalls: 0 };
}
function clean(check: CompilerCheck): void {
  if (check.kind !== 'checked' || check.source.kind !== 'command' || !check.diagnosticsComplete || check.diagnostics.length || check.process.kind !== 'started'
    || check.process.nativeExit !== 0 || check.process.signal !== null || !check.process.closed || check.process.spawnFailed
    || check.process.deadlineHit || check.process.outputLimitHit || check.process.pid.kind !== 'observed'
    || !check.options.strict || check.options.skipLibCheck || !check.options.exactOptionalPropertyTypes || !check.options.noUncheckedIndexedAccess
    || !check.options.noEmitOnError || check.options.module !== 'NodeNext' || check.options.moduleResolution !== 'NodeNext') fail();
}
export interface ContextNegativePorts022 {
  readonly read: () => string; readonly write: (source: string) => void;
  readonly compile: (restored: boolean) => Promise<CompilerCheck>;
}
/** One directive removed per compile; finally restores bytes even on cancellation/failure. */
export async function installedContextNegatives022(ports: ContextNegativePorts022, baseline: CompilerCheck,
  physicalInventorySha256: string): Promise<ContextTypesFacts022> {
  clean(baseline);
  const source = ports.read(), lines = source.split('\n'), sourceSha256 = hash(source);
  const negatives: ContextTypesFacts022['negatives'][number][] = [];
  const directives = lines.flatMap((line, index) => /\/\/ @ts-expect-error context022-/.test(line) ? [index] : []);
  if (directives.length !== context022Negatives.length) return fail();
  let restored: CompilerCheck | undefined;
  let primary: Readonly<{ present: false }> | Readonly<{ present: true; value: unknown }> = { present: false };
  const cleanup: unknown[] = [];
  try {
    for (const [index, [id, code]] of context022Negatives.entries()) {
      const directive = directives[index];
      if (directive === undefined || lines[directive]?.trim() !== '// @ts-expect-error ' + id || !lines[directive + 1]?.trim()) return fail();
      const changed = [...lines]; changed[directive] = ''; ports.write(changed.join('\n'));
      const removed = await ports.compile(false);
      if (removed.kind !== 'checked' || removed.source.kind !== 'command' || baseline.kind !== 'checked' || !removed.diagnosticsComplete || removed.process.kind !== 'started'
        || removed.process.nativeExit !== 1 || removed.process.signal !== null || !removed.process.closed || removed.process.spawnFailed
        || removed.process.deadlineHit || removed.process.outputLimitHit || removed.process.pid.kind !== 'observed'
        || JSON.stringify(removed.options) !== JSON.stringify(baseline.options) || removed.diagnostics.length !== 1) return fail();
      const diagnostic = removed.diagnostics[0];
      if (!diagnostic || diagnostic.code !== code || diagnostic.location.kind !== 'file'
        || diagnostic.location.fileLabel !== 'consumer/src/main.ts' || diagnostic.location.line !== directive + 2) return fail();
      negatives.push({ id, statement: directive + 2, removed, diagnostic });
      ports.write(source);
    }
  } catch (reason) {
    primary = { present: true, value: reason };
  } finally {
    try { ports.write(source); if (ports.read() !== source) fail(); } catch (reason) { cleanup.push(reason); }
    try {
      restored = await ports.compile(true); clean(restored);
      if (restored.kind !== 'checked' || baseline.kind !== 'checked' || restored.inputGraphSha256 !== baseline.inputGraphSha256) fail();
    } catch (reason) { cleanup.push(reason); }
  }
  const failures: unknown[] = primary.present ? [primary.value] : [];
  for (const reason of cleanup) if (!failures.some(value => Object.is(value, reason))) failures.push(reason);
  if (failures.length === 1) throw failures[0];
  if (failures.length) throw new AggregateError(failures, 'CONTEXT022_NEGATIVE_AND_RESTORATION_FAILED');
  if (!restored) return fail();
  return { baseline, restored, sourceSha256, restoredSourceSha256: hash(ports.read()), negatives, physicalInventorySha256 };
}

/** Walk actual installed JS AND declarations for every independently enumerated entry. */
export function inspectInstalledClosures022(directory: string, physicalInventorySha256: string): ClosureFacts022 {
  const read = (relative: string): Buffer => {
    const filename = path.join(directory, relative), stat = fs.lstatSync(filename);
    if (!stat.isFile() || stat.isSymbolicLink() || fs.realpathSync(filename) !== filename) return fail();
    return fs.readFileSync(filename);
  };
  const metadata: unknown = JSON.parse(read('package.json').toString('utf8'));
  if (typeof metadata !== 'object' || metadata === null || !('exports' in metadata)) return fail();
  if (typeof metadata.exports !== 'object' || metadata.exports === null || Array.isArray(metadata.exports)) return fail();
  const exports = Object.fromEntries(Object.entries(metadata.exports));
  if (JSON.stringify(Object.keys(exports).sort()) !== JSON.stringify(supportedSubpaths.map(d => d.key).sort())) return fail();
  const entries = supportedSubpaths.map(descriptor => {
    const entry: unknown = exports[descriptor.key];
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) return fail();
    const fields = Object.fromEntries(Object.entries(entry));
    if (Object.keys(fields).length !== 2 || fields.import !== descriptor.import || fields.types !== descriptor.types) return fail();
    const pending: string[] = [descriptor.import.slice(2), descriptor.types.slice(2)], seen = new Map<string, string>();
    const allowed: readonly string[] = descriptor.bare;
    while (pending.length) {
      const relative = pending.pop(); if (!relative || seen.has(relative)) continue;
      const bytes = read(relative); seen.set(relative, hash(bytes));
      for (const match of bytes.toString('utf8').matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|\brequire\s*\(\s*)['"]([^'"]+)['"]/g)) {
        const specifier = match[1]; if (!specifier) return fail();
        if (specifier.startsWith('.')) {
          const target = path.posix.normalize(path.posix.join(path.posix.dirname(relative), specifier));
          if (!target.startsWith('dist/') || !specifier.endsWith('.js')) return fail();
          read(target); // Both companions must physically exist.
          const declaration = target.slice(0, -3) + '.d.ts'; read(declaration);
          pending.push(relative.endsWith('.d.ts') ? declaration : target);
        } else if (!isBuiltin(specifier)) {
          const bare = specifier.startsWith('@') ? specifier.split('/').slice(0, 2).join('/') : specifier.split('/')[0];
          if (!bare || !allowed.includes(bare)) return fail();
        }
      }
    }
    return { key: descriptor.key, jsFiles: [...seen.keys()].filter(n => n.endsWith('.js')).length,
      declarationFiles: [...seen.keys()].filter(n => n.endsWith('.d.ts')).length, sha256: hash(JSON.stringify([...seen].sort())) };
  });
  return { entries, physicalInventorySha256 };
}
