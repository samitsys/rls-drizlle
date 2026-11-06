import { Buffer } from 'node:buffer';
import { parseInventoryJson } from './inventory.js';
import type { InventoryErrorCode, InventoryV1, SharedInventoryTable } from './inventory.js';

/** JSON intention only. None of these declarations constitutes catalog evidence. */
export type InventoryContextValueType = 'text' | 'uuid' | 'uuid[]';
export interface InventoryDimension {
  readonly settingKey: string;
  readonly type: InventoryContextValueType;
}
export interface InventoryBinding {
  readonly dimension: string;
  readonly column: string;
  readonly columnType: 'text' | 'uuid';
  readonly requireNotNull: boolean;
}
export interface InventoryPolicyLeaf {
  readonly op: 'eq' | 'memberOf';
  readonly binding: string;
}
export type InventoryPolicyPredicate = InventoryPolicyLeaf | {
  readonly op: 'allOf';
  readonly terms: readonly InventoryPolicyLeaf[];
};
export interface InventoryContextPolicy {
  readonly profile: 'pg18-context-v2';
  readonly command: 'all';
  readonly mode: 'permissive';
  readonly roles: readonly [string];
  readonly using: InventoryPolicyPredicate;
  readonly withCheck: InventoryPolicyPredicate;
}
export interface ProtectedInventoryTable {
  readonly schema: string;
  readonly name: string;
  readonly scope: 'protected';
  readonly bindings: Readonly<Record<string, InventoryBinding>>;
  readonly forceRls: boolean;
  readonly policy: InventoryContextPolicy;
}
export interface InventoryV2 {
  readonly version: 2;
  readonly dimensions: Readonly<Record<string, InventoryDimension>>;
  readonly runtimeRole: string;
  readonly schemas: readonly string[];
  readonly emptyIntent: boolean;
  readonly tables: readonly (ProtectedInventoryTable | SharedInventoryTable)[];
}
export type InventoryDocument = InventoryV1 | InventoryV2;
export type InventoryV2ErrorCode = InventoryErrorCode | 'INVENTORY_LIMIT_EXCEEDED'
  | 'INVENTORY_DIMENSION_INVALID' | 'INVENTORY_BINDING_INVALID' | 'INVENTORY_PREDICATE_INVALID';
export type InventoryV2ParseResult =
  | { readonly ok: true; readonly inventory: InventoryV2 }
  | { readonly ok: false; readonly code: InventoryV2ErrorCode };
export type InventoryDocumentParseResult =
  | { readonly ok: true; readonly inventory: InventoryDocument }
  | { readonly ok: false; readonly code: InventoryV2ErrorCode };

const maxDocumentBytes = 2 * 1024 * 1024;
const rootFields = ['version', 'dimensions', 'runtimeRole', 'schemas', 'emptyIntent', 'tables'];
const protectedFields = ['schema', 'name', 'scope', 'bindings', 'forceRls', 'policy'];
const sharedFields = ['schema', 'name', 'scope', 'justification'];

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function exact(value: Record<string, unknown>, fields: readonly string[]): boolean {
  return Object.keys(value).length === fields.length && fields.every(key => Object.hasOwn(value, key));
}
function logical(value: string): boolean {
  return value.trim() === value && /^[a-z][a-z0-9_]{0,47}$/.test(value)
    && value !== 'constructor' && value !== 'prototype';
}
function physical(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.isWellFormed()
    && Buffer.byteLength(value, 'utf8') <= 63 && !/[\p{Cc}\u2028\u2029]/u.test(value);
}
function scalar(value: unknown): value is 'text' | 'uuid' { return value === 'text' || value === 'uuid'; }
function setting(value: unknown): value is string {
  return typeof value === 'string' && value.trim() === value && Buffer.byteLength(value, 'utf8') <= 63
    && /^[a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*$/.test(value);
}

/* Syntax is checked first. Decode every member token so escaped aliases share a
 * key space. Iterative and bounded; never recurse into an attacker's JSON tree. */
function duplicateMember(source: string): boolean {
  const stack: (Set<string> | null)[] = [];
  for (const token of source.matchAll(/"(?:[^"\\]|\\.)*"|[{}[\]]/g)) {
    const value = token[0];
    if (value === '{') stack.push(new Set<string>());
    else if (value === '[') stack.push(null);
    else if (value === '}' || value === ']') stack.pop();
    else {
      let next = token.index + value.length;
      while (next < source.length && /[\t\n\r ]/.test(source.charAt(next))) next++;
      if (source.charAt(next) !== ':') continue;
      const keys = stack.at(-1);
      const key: unknown = JSON.parse(value);
      if (keys && typeof key === 'string') {
        if (keys.has(key)) return true;
        keys.add(key);
      }
    }
  }
  return false;
}

type Decoded = { readonly ok: true; readonly value: unknown }
  | { readonly ok: false; readonly code: InventoryV2ErrorCode };
function decode(source: string): Decoded {
  if (typeof source !== 'string' || !source.isWellFormed()) return { ok: false, code: 'INVENTORY_JSON_INVALID' };
  if (Buffer.byteLength(source, 'utf8') > maxDocumentBytes) return { ok: false, code: 'INVENTORY_LIMIT_EXCEEDED' };
  let value: unknown;
  try { value = JSON.parse(source); }
  catch { return { ok: false, code: 'INVENTORY_JSON_INVALID' }; }
  if (duplicateMember(source)) return { ok: false, code: 'INVENTORY_DUPLICATE_FIELD' };
  return { ok: true, value };
}

function predicate(value: unknown, bindings: Readonly<Record<string, InventoryBinding>>,
  dimensions: Readonly<Record<string, InventoryDimension>>): InventoryPolicyPredicate | null {
  if (!record(value)) return null;
  const all = value.op === 'allOf';
  if (all && (!exact(value, ['op', 'terms']) || !Array.isArray(value.terms)
    || value.terms.length < 2 || value.terms.length > 16)) return null;
  const values: readonly unknown[] = all ? value.terms as unknown[] : [value];
  const leaves: InventoryPolicyLeaf[] = [];
  const used = new Set<string>();
  for (const leaf of values) {
    if (!record(leaf) || !exact(leaf, ['op', 'binding']) || (leaf.op !== 'eq' && leaf.op !== 'memberOf')
      || typeof leaf.binding !== 'string' || !Object.hasOwn(bindings, leaf.binding) || used.has(leaf.binding)) return null;
    const binding = bindings[leaf.binding];
    if (binding === undefined) return null;
    const dimension = dimensions[binding.dimension];
    if (dimension === undefined || (leaf.op === 'eq' ? dimension.type !== binding.columnType
      : dimension.type !== 'uuid[]' || binding.columnType !== 'uuid')) return null;
    used.add(leaf.binding);
    leaves.push(Object.freeze({ op: leaf.op, binding: leaf.binding }));
  }
  if (used.size !== Object.keys(bindings).length) return null;
  const first = leaves[0];
  if (first === undefined) return null;
  return all ? Object.freeze({ op: 'allOf', terms: Object.freeze(leaves) }) : first;
}

function validate(input: unknown): InventoryV2ParseResult {
  const fail = (code: InventoryV2ErrorCode): InventoryV2ParseResult => ({ ok: false, code });
  if (!record(input) || !exact(input, rootFields)) return fail('INVENTORY_FIELDS_INVALID');
  if (input.version !== 2) return fail('INVENTORY_VERSION_UNSUPPORTED');
  if (!record(input.dimensions) || Object.keys(input.dimensions).length === 0) return fail('INVENTORY_DIMENSION_INVALID');
  if (Object.keys(input.dimensions).length > 16) return fail('INVENTORY_LIMIT_EXCEEDED');
  const dimensions: Record<string, InventoryDimension> = {};
  const keys = new Set<string>();
  for (const [name, dimension] of Object.entries(input.dimensions)) {
    if (!logical(name) || !record(dimension) || !exact(dimension, ['settingKey', 'type'])) return fail('INVENTORY_DIMENSION_INVALID');
    if (!setting(dimension.settingKey) || keys.has(dimension.settingKey)) return fail('INVENTORY_SETTING_INVALID');
    if (!scalar(dimension.type) && dimension.type !== 'uuid[]') return fail('INVENTORY_TYPE_INVALID');
    keys.add(dimension.settingKey);
    dimensions[name] = Object.freeze({ settingKey: dimension.settingKey, type: dimension.type });
  }
  if (!physical(input.runtimeRole)) return fail('INVENTORY_IDENTIFIER_INVALID');
  if (!Array.isArray(input.schemas) || input.schemas.length === 0) return fail('INVENTORY_SCHEMAS_INVALID');
  if (input.schemas.length > 64) return fail('INVENTORY_LIMIT_EXCEEDED');
  const schemas: string[] = [];
  for (const schema of input.schemas) {
    if (!physical(schema)) return fail('INVENTORY_IDENTIFIER_INVALID');
    if (schemas.includes(schema)) return fail('INVENTORY_SCHEMAS_INVALID');
    schemas.push(schema);
  }
  if (!Array.isArray(input.tables)) return fail('INVENTORY_TABLE_INVALID');
  if (input.tables.length > 1024) return fail('INVENTORY_LIMIT_EXCEEDED');
  if (typeof input.emptyIntent !== 'boolean' || (input.tables.length === 0) !== input.emptyIntent) {
    return fail('INVENTORY_EMPTY_INTENT_INVALID');
  }
  const tables: (ProtectedInventoryTable | SharedInventoryTable)[] = [];
  const identities = new Set<string>();
  for (const table of input.tables) {
    if (!record(table) || (table.scope !== 'protected' && table.scope !== 'shared')) return fail('INVENTORY_TABLE_INVALID');
    if (!exact(table, table.scope === 'shared' ? sharedFields : protectedFields)) return fail('INVENTORY_FIELDS_INVALID');
    if (!physical(table.schema) || !physical(table.name)) return fail('INVENTORY_IDENTIFIER_INVALID');
    if (!schemas.includes(table.schema)) return fail('INVENTORY_SCHEMA_UNDECLARED');
    const identity = `${table.schema}\0${table.name}`;
    if (identities.has(identity)) return fail('INVENTORY_TABLE_DUPLICATE');
    identities.add(identity);
    if (table.scope === 'shared') {
      if (typeof table.justification !== 'string' || !table.justification.isWellFormed()
        || table.justification.trim().length === 0 || table.justification.trim() !== table.justification
        || /[\p{Cc}\u2028\u2029]/u.test(table.justification)) return fail('INVENTORY_JUSTIFICATION_INVALID');
      if (Buffer.byteLength(table.justification, 'utf8') > 1024) return fail('INVENTORY_LIMIT_EXCEEDED');
      tables.push(Object.freeze({ schema: table.schema, name: table.name, scope: 'shared', justification: table.justification }));
      continue;
    }
    if (typeof table.forceRls !== 'boolean' || !record(table.bindings)
      || Object.keys(table.bindings).length === 0) return fail('INVENTORY_BINDING_INVALID');
    if (Object.keys(table.bindings).length > 16) return fail('INVENTORY_LIMIT_EXCEEDED');
    const bindings: Record<string, InventoryBinding> = {};
    const columns = new Set<string>(), usedDimensions = new Set<string>();
    for (const [name, binding] of Object.entries(table.bindings)) {
      if (!logical(name) || !record(binding) || !exact(binding, ['dimension', 'column', 'columnType', 'requireNotNull'])
        || typeof binding.dimension !== 'string' || !Object.hasOwn(dimensions, binding.dimension)
        || usedDimensions.has(binding.dimension) || typeof binding.requireNotNull !== 'boolean') return fail('INVENTORY_BINDING_INVALID');
      if (!physical(binding.column)) return fail('INVENTORY_IDENTIFIER_INVALID');
      if (columns.has(binding.column)) return fail('INVENTORY_BINDING_INVALID');
      if (!scalar(binding.columnType)) return fail('INVENTORY_TYPE_INVALID');
      const dimension = dimensions[binding.dimension];
      if (dimension === undefined || (dimension.type === 'uuid[]' ? binding.columnType !== 'uuid'
        : dimension.type !== binding.columnType)) return fail('INVENTORY_COLUMN_TYPE_CONFLICT');
      columns.add(binding.column); usedDimensions.add(binding.dimension);
      bindings[name] = Object.freeze({ dimension: binding.dimension, column: binding.column,
        columnType: binding.columnType, requireNotNull: binding.requireNotNull });
    }
    const policy = table.policy;
    if (!record(policy) || !exact(policy, ['profile', 'command', 'mode', 'roles', 'using', 'withCheck'])
      || policy.profile !== 'pg18-context-v2' || policy.command !== 'all' || policy.mode !== 'permissive'
      || !Array.isArray(policy.roles) || policy.roles.length !== 1 || policy.roles[0] !== input.runtimeRole) {
      return fail('INVENTORY_POLICY_REFERENCE_INVALID');
    }
    const using = predicate(policy.using, bindings, dimensions), withCheck = predicate(policy.withCheck, bindings, dimensions);
    if (using === null || withCheck === null) return fail('INVENTORY_PREDICATE_INVALID');
    tables.push(Object.freeze({ schema: table.schema, name: table.name, scope: 'protected',
      bindings: Object.freeze(bindings), forceRls: table.forceRls,
      policy: Object.freeze({ profile: 'pg18-context-v2', command: 'all', mode: 'permissive',
        roles: Object.freeze([input.runtimeRole] as [string]), using, withCheck }) }));
  }
  return { ok: true, inventory: Object.freeze({ version: 2, dimensions: Object.freeze(dimensions),
    runtimeRole: input.runtimeRole, schemas: Object.freeze(schemas), emptyIntent: input.emptyIntent,
    tables: Object.freeze(tables) }) };
}

export function parseInventoryV2Json(source: string): InventoryV2ParseResult {
  const decoded = decode(source);
  return decoded.ok ? validate(decoded.value) : decoded;
}

/** Explicit version dispatch, never trial parsing/fallback. V1 parser is unchanged. */
export function parseInventoryDocumentJson(source: string): InventoryDocumentParseResult {
  const decoded = decode(source);
  if (!decoded.ok) return decoded;
  if (!record(decoded.value)) return { ok: false, code: 'INVENTORY_FIELDS_INVALID' };
  if (decoded.value.version === 1) return parseInventoryJson(source);
  if (decoded.value.version === 2) return validate(decoded.value);
  return { ok: false, code: 'INVENTORY_VERSION_UNSUPPORTED' };
}
