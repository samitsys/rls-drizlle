import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { inspectAncestors, publishArtifacts, readArtifact } from './artifact-files.js';
import type { LocalDocument } from './artifact-files.js';
import type { InventoryDocument, InventoryPolicyPredicate } from './inventory-v2.js';
import { parseInventoryDocumentJson } from './inventory-v2.js';
import { policyLeafKind, policyPredicateLeaves, renderPolicyIdentifier, renderPolicySettingLiteral } from './policy-template.js';
import { emptyX01Details, formatX01Output } from './output.js';
import type { CliOutput, X01Check, X01Status } from './output.js';

export class InputDocumentError extends Error {
  constructor(readonly code: 'INVENTORY_INVALID' | 'ARGV_INVALID' = 'INVENTORY_INVALID') { super('CLI_DOCUMENT_INVALID'); }
}
export function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}
export function exact(value: Record<string, unknown>, fields: readonly string[]): boolean {
  return Object.keys(value).length === fields.length && fields.every(key => Object.hasOwn(value, key));
}
/** Bounded structural scan catches escaped duplicate members before accepting JSON.parse's result. */
export function strictJson(source: string, limit = 2 * 1024 * 1024): unknown {
  if (!source.isWellFormed() || Buffer.byteLength(source) > limit) throw new InputDocumentError();
  let value: unknown;
  try { value = JSON.parse(source) as unknown; } catch { throw new InputDocumentError(); }
  const stack: (Set<string> | null)[] = [];
  for (const token of source.matchAll(/"(?:[^"\\]|\\.)*"|[{}[\]]/g)) {
    const part = token[0];
    if (part === '{') stack.push(new Set<string>());
    else if (part === '[') stack.push(null);
    else if (part === '}' || part === ']') stack.pop();
    else {
      let next = token.index + part.length;
      while (/[\t\n\r ]/.test(source.charAt(next)) && next < source.length) next++;
      if (source.charAt(next) !== ':') continue;
      const key: unknown = JSON.parse(part);
      const keys = stack.at(-1);
      if (typeof key !== 'string' || !keys || keys.has(key)
        || ['__proto__', 'prototype', 'constructor'].includes(key)) throw new InputDocumentError();
      keys.add(key);
    }
    if (stack.length > 64) throw new InputDocumentError();
  }
  return value;
}
/** Code-unit key ordering, including numeric-looking keys. No normalization. */
export function canonicalJson(value: unknown): string {
  function encode(item: unknown, depth: number): string {
    if (depth > 64) throw new InputDocumentError();
    if (Array.isArray(item)) {
      if (item.length === 0) return '[]';
      return `[\n${item.map(child => `${'  '.repeat(depth + 1)}${encode(child, depth + 1)}`).join(',\n')}\n${'  '.repeat(depth)}]`;
    }
    if (object(item)) {
      const keys = Object.keys(item).sort();
      if (keys.length === 0) return '{}';
      return `{\n${keys.map(key => `${'  '.repeat(depth + 1)}${JSON.stringify(key)}: ${encode(item[key], depth + 1)}`).join(',\n')}\n${'  '.repeat(depth)}}`;
    }
    if (item === null || typeof item === 'string' || typeof item === 'boolean' || (typeof item === 'number' && Number.isFinite(item))) return JSON.stringify(item);
    throw new InputDocumentError();
  }
  return `${encode(value, 0)}\n`;
}
export const sha256 = (source: string): string => createHash('sha256').update(source, 'utf8').digest('hex');
export function quoteIdentifier(value: string): string {
  if (value.length === 0 || !value.isWellFormed() || Buffer.byteLength(value) > 63 || /[\p{Cc}\u2028\u2029]/u.test(value)) throw new InputDocumentError();
  return `"${value.replaceAll('"', '""')}"`;
}
export interface ProbeBinding {
  readonly dimension: string; readonly column: string; readonly columnType: 'text' | 'uuid';
  readonly type: 'text' | 'uuid' | 'uuid[]'; readonly settingKey: string; readonly requireNotNull: boolean;
}
/** Fixed projection order is USING leaf order, never object-key or catalog order. */
export function tableBindings(inventory: InventoryDocument, tableIndex: number): readonly ProbeBinding[] {
  const table = inventory.tables[tableIndex];
  if (table === undefined || table.scope === 'shared') throw new InputDocumentError();
  if (table.scope === 'tenant') {
    if (inventory.version !== 1) throw new InputDocumentError();
    return [{ dimension: 'tenant', column: table.tenantColumn, columnType: table.tenantColumnType,
      type: table.tenantColumnType, settingKey: inventory.settingKey, requireNotNull: table.requireNotNull }];
  }
  if (inventory.version !== 2) throw new InputDocumentError();
  return policyPredicateLeaves(table.policy.using).map(leaf => {
    const binding = table.bindings[leaf.binding];
    if (binding === undefined) throw new InputDocumentError();
    const dimension = inventory.dimensions[binding.dimension];
    if (dimension === undefined) throw new InputDocumentError();
    return { ...binding, type: dimension.type, settingKey: dimension.settingKey };
  });
}
export type ArtifactPlan = { readonly ok: true; readonly sql: string; readonly manifest: string }
  | { readonly ok: false; readonly status: 'unsupported' | 'inconclusive' };
export function renderArtifacts(inventory: InventoryDocument): ArtifactPlan {
  const protectedTables = inventory.tables.filter(table => table.scope !== 'shared');
  if (protectedTables.length === 0) return { ok: false, status: 'inconclusive' };
  const lines = ['-- X01 security scaffold; review before external application.', 'BEGIN;',
    'SET LOCAL search_path = pg_catalog;', 'SET LOCAL standard_conforming_strings = on;'];
  const role = quoteIdentifier(inventory.runtimeRole);
  const policies = new Set<string>();
  for (const schema of inventory.schemas) {
    if (!protectedTables.some(table => table.schema === schema)) continue;
    lines.push(`GRANT USAGE ON SCHEMA ${quoteIdentifier(schema)} TO ${role};`);
    for (const [index, table] of inventory.tables.entries()) {
      if (table.scope === 'shared' || table.schema !== schema) continue;
      const bindings = tableBindings(inventory, index);
      if (table.scope === 'tenant') {
        const knownSlot = (table.tenantColumn === 'tenant_id' && table.tenantColumnType === 'text'
          && ['app.tenant_id', 'app.fixture_tenant'].includes(bindings[0]?.settingKey ?? ''))
          || (table.tenantColumn === 'Tenant ID' && table.tenantColumnType === 'uuid' && bindings[0]?.settingKey === 'app.tenant_id')
          || (table.tenantColumn === 'organization_id'
            && (table.tenantColumnType === 'text' ? ['app.tenant_id', 'app.organization_text'] : ['app.tenant_id', 'app.organization_id'])
              .includes(bindings[0]?.settingKey ?? ''));
        if (table.policyProfile !== 'pg18-rls-v1' || !knownSlot) return { ok: false, status: 'unsupported' };
      } else {
        if (canonicalJson(table.policy.using) !== canonicalJson(table.policy.withCheck) || bindings.length > 3
          || bindings.some(binding => renderPolicyIdentifier(binding.column) === null
            || renderPolicySettingLiteral(binding.settingKey) === null)) return { ok: false, status: 'unsupported' };
        for (const leaf of policyPredicateLeaves(table.policy.using)) {
          const binding = table.bindings[leaf.binding];
          const dimension = binding === undefined || inventory.version !== 2 ? undefined : inventory.dimensions[binding.dimension];
          if (binding === undefined || dimension === undefined || policyLeafKind(leaf, { ...binding, dimensionType: dimension.type,
            settingKey: dimension.settingKey }) === null) return { ok: false, status: 'unsupported' };
        }
      }
      if (bindings.some(binding => renderPolicySettingLiteral(binding.settingKey) === null)) return { ok: false, status: 'unsupported' };
      const name = `rls_x01_${sha256(canonicalJson([table.schema, table.name])).slice(0, 24)}`;
      if (policies.has(name)) return { ok: false, status: 'unsupported' };
      policies.add(name);
      const qualified = `${quoteIdentifier(table.schema)}.${quoteIdentifier(table.name)}`;
      for (const binding of bindings) if (binding.requireNotNull) lines.push(`ALTER TABLE ${qualified} ALTER COLUMN ${quoteIdentifier(binding.column)} SET NOT NULL;`);
      lines.push(`ALTER TABLE ${qualified} ENABLE ROW LEVEL SECURITY;`);
      if (table.forceRls) lines.push(`ALTER TABLE ${qualified} FORCE ROW LEVEL SECURITY;`);
      const predicate = sourcePredicate(bindings, table.scope === 'protected' ? table.policy.using : undefined);
      lines.push(`CREATE POLICY ${quoteIdentifier(name)} ON ${qualified} AS PERMISSIVE FOR ALL TO ${role}`,
        `  USING (${predicate})`, `  WITH CHECK (${predicate});`,
        `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE ${qualified} TO ${role};`);
    }
  }
  lines.push('COMMIT;');
  const sql = `${lines.join('\n')}\n`;
  const manifest = canonicalJson({ version: 1, profile: 'x01-security-v1', inventoryVersion: inventory.version, inventory,
    inventorySha256: sha256(canonicalJson(inventory)), sql: { file: 'rls.sql', sha256: sha256(sql) }, defaults: 'none', grants: 'protected-crud' });
  return Buffer.byteLength(sql) > 2 * 1024 * 1024 || Buffer.byteLength(manifest) > 4 * 1024 * 1024
    ? { ok: false, status: 'unsupported' } : { ok: true, sql, manifest };
}
function sourcePredicate(bindings: readonly ProbeBinding[], predicate?: InventoryPolicyPredicate): string {
  const leaves = predicate === undefined ? undefined : policyPredicateLeaves(predicate);
  const parts = bindings.map((binding, index) => {
    const literal = renderPolicySettingLiteral(binding.settingKey);
    if (literal === null) throw new InputDocumentError();
    const raw = `NULLIF(pg_catalog.current_setting(${literal}::pg_catalog.text,true),''::pg_catalog.text)`;
    const context = binding.type === 'text' ? raw : `${raw}::pg_catalog.${binding.type}`;
    const leaf = `${quoteIdentifier(binding.column)} OPERATOR(pg_catalog.=) ${leaves?.[index]?.op === 'memberOf' ? `ANY(${context})` : context}`;
    return bindings.length === 1 ? leaf : `(${leaf})`;
  });
  return parts.join(' AND ');
}
export async function runInit(inventory: InventoryDocument, input: LocalDocument, dir: string,
  dryRun: boolean, overwrite: boolean, json: boolean, signal?: AbortSignal): Promise<CliOutput> {
  const scope = { schemas: inventory.schemas.length, tables: inventory.tables.length };
  const plan = renderArtifacts(inventory);
  if (!plan.ok) return formatX01Output({ command: 'init', status: plan.status, json, scope, checksExecuted: ['artifact-plan'],
    findings: [{ code: plan.status === 'unsupported' ? 'SURFACE_UNSUPPORTED' : 'EVIDENCE_INSUFFICIENT' }], limitations: [], details: emptyX01Details('init', dryRun) });
  const result = await publishArtifacts(dir, plan.sql, plan.manifest, [input], dryRun, overwrite, signal);
  return formatX01Output({ command: 'init', status: result.status, json, scope,
    checksExecuted: result.attemptedWrite ? ['artifact-plan', 'artifact-write'] : ['artifact-plan'],
    findings: [...(result.code === undefined ? [] : [{ code: result.code }]),
      ...(result.cleanup === 'failed' && result.code !== 'CLEANUP_FAILED' ? [{ code: 'CLEANUP_FAILED' as const }] : [])], limitations: [],
    details: { mode: dryRun ? 'dry-run' : 'write', files: result.files, cleanup: result.cleanup } });
}
export async function runCheck(inventory: InventoryDocument, dir: string, json: boolean, signal?: AbortSignal): Promise<CliOutput> {
  const scope = { schemas: inventory.schemas.length, tables: inventory.tables.length };
  const checks: X01Check[] = ['artifact-plan'];
  const plan = renderArtifacts(inventory);
  const output = (status: X01Status, artifacts: { artifact: 'sql' | 'manifest'; state: 'match' | 'missing' | 'mismatch' }[],
    code?: 'ARTIFACT_MISMATCH' | 'SURFACE_UNSUPPORTED' | 'EVIDENCE_INSUFFICIENT'): CliOutput => formatX01Output({
    command: 'check', status, json, scope, checksExecuted: checks, findings: code === undefined ? [] : [{ code }], limitations: [], details: { artifacts },
  });
  if (!plan.ok) return output(plan.status, [], plan.status === 'unsupported' ? 'SURFACE_UNSUPPORTED' : 'EVIDENCE_INSUFFICIENT');
  const absolute = resolve(dir);
  await inspectAncestors(absolute);
  const sql = await readArtifact(join(absolute, 'rls.sql'), 2 * 1024 * 1024, signal);
  const manifestBytes = await readArtifact(join(absolute, 'rls.manifest.json'), 4 * 1024 * 1024, signal);
  let manifest: string | null = null;
  if (manifestBytes !== null) {
    try { manifest = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(manifestBytes); }
    catch { throw new InputDocumentError(); }
  }
  checks.push('artifact-check');
  if (manifest !== null) {
    const decoded = strictJson(manifest, 4 * 1024 * 1024);
    if (!object(decoded) || !exact(decoded, ['version', 'profile', 'inventoryVersion', 'inventory', 'inventorySha256', 'sql', 'defaults', 'grants'])
      || decoded.version !== 1 || typeof decoded.profile !== 'string' || (decoded.inventoryVersion !== 1 && decoded.inventoryVersion !== 2)
      || typeof decoded.inventorySha256 !== 'string' || !/^[a-f0-9]{64}$/.test(decoded.inventorySha256)
      || !object(decoded.sql) || !exact(decoded.sql, ['file', 'sha256']) || decoded.sql.file !== 'rls.sql'
      || typeof decoded.sql.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(decoded.sql.sha256)
      || decoded.defaults !== 'none' || decoded.grants !== 'protected-crud') throw new InputDocumentError();
    const embedded = parseInventoryDocumentJson(canonicalJson(decoded.inventory));
    if (!embedded.ok || embedded.inventory.version !== decoded.inventoryVersion) throw new InputDocumentError();
    if (decoded.profile !== 'x01-security-v1') return output('unsupported', [], 'SURFACE_UNSUPPORTED');
  }
  const artifacts = [
    { artifact: 'sql' as const, state: sql === null ? 'missing' as const : sql.equals(Buffer.from(plan.sql, 'utf8')) ? 'match' as const : 'mismatch' as const },
    { artifact: 'manifest' as const, state: manifest === null ? 'missing' as const : manifest === plan.manifest ? 'match' as const : 'mismatch' as const },
  ];
  return artifacts.every(item => item.state === 'match') ? output('conformant', artifacts) : output('findings', artifacts, 'ARTIFACT_MISMATCH');
}
