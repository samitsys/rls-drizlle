import { Buffer } from 'node:buffer';

/** Private declarative contract. Parsing never recognizes a catalog policy. */
export type InventoryTenantIdType = 'text' | 'uuid';

interface PhysicalTable {
  readonly schema: string;
  readonly name: string;
}

export interface TenantInventoryTable extends PhysicalTable {
  readonly scope: 'tenant';
  readonly tenantColumn: string;
  readonly tenantColumnType: InventoryTenantIdType;
  readonly requireNotNull: boolean;
  readonly forceRls: boolean;
  /** Opaque reference only; the connected phase must check actual support. */
  readonly policyProfile: string;
}

export interface SharedInventoryTable extends PhysicalTable {
  readonly scope: 'shared';
  readonly justification: string;
}

export type InventoryTable = TenantInventoryTable | SharedInventoryTable;

export interface InventoryV1 {
  readonly version: 1;
  readonly settingKey: string;
  readonly tenantIdType: InventoryTenantIdType;
  readonly runtimeRole: string;
  readonly schemas: readonly string[];
  readonly emptyIntent: boolean;
  readonly tables: readonly InventoryTable[];
}

export type InventoryErrorCode =
  | 'INVENTORY_JSON_INVALID'
  | 'INVENTORY_DUPLICATE_FIELD'
  | 'INVENTORY_FIELDS_INVALID'
  | 'INVENTORY_VERSION_UNSUPPORTED'
  | 'INVENTORY_SETTING_INVALID'
  | 'INVENTORY_TYPE_INVALID'
  | 'INVENTORY_IDENTIFIER_INVALID'
  | 'INVENTORY_SCHEMAS_INVALID'
  | 'INVENTORY_EMPTY_INTENT_INVALID'
  | 'INVENTORY_TABLE_INVALID'
  | 'INVENTORY_TABLE_DUPLICATE'
  | 'INVENTORY_SCHEMA_UNDECLARED'
  | 'INVENTORY_COLUMN_TYPE_CONFLICT'
  | 'INVENTORY_POLICY_REFERENCE_INVALID'
  | 'INVENTORY_JUSTIFICATION_INVALID';

export type InventoryParseResult =
  | { readonly ok: true; readonly inventory: InventoryV1 }
  | { readonly ok: false; readonly code: InventoryErrorCode };

const rootFields = ['version', 'settingKey', 'tenantIdType', 'runtimeRole',
  'schemas', 'emptyIntent', 'tables'] as const;
const tenantFields = ['schema', 'name', 'scope', 'tenantColumn', 'tenantColumnType',
  'requireNotNull', 'forceRls', 'policyProfile'] as const;
const sharedFields = ['schema', 'name', 'scope', 'justification'] as const;

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function exactFields(value: Record<string, unknown>, fields: readonly string[]): boolean {
  const keys = Object.keys(value);
  return keys.length === fields.length && fields.every(key => Object.hasOwn(value, key));
}

/** Exact physical names, not SQL quoting syntax; no normalization or splitting.
 * UTF-8, standard PostgreSQL NAMEDATALEN=64 (63 usable bytes) only. Other builds
 * require a separate profile. Controls and line separators are outside this subset. */
function identifier(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.isWellFormed()
    && Buffer.byteLength(value, 'utf8') <= 63 && !/[\p{Cc}\u2028\u2029]/u.test(value);
}

function tenantType(value: unknown): value is InventoryTenantIdType {
  return value === 'text' || value === 'uuid';
}

function failure(code: InventoryErrorCode): InventoryParseResult {
  return { ok: false, code };
}

/* JSON.parse has already validated syntax. Scan only structural tokens/strings to
 * reject duplicate members (including escaped aliases) before accepting its value.
 * Each object gets its own key set; arrays do not share key namespaces. */
function duplicateMember(source: string): boolean {
  const stack: (Set<string> | null)[] = [];
  const tokens = /"(?:[^"\\]|\\.)*"|[{}[\]]/g;
  for (const token of source.matchAll(tokens)) {
    const text = token[0];
    if (text === '{') stack.push(new Set<string>());
    else if (text === '[') stack.push(null);
    else if (text === '}' || text === ']') stack.pop();
    else {
      const end = token.index + text.length;
      if (!/^\s*:/.test(source.slice(end))) continue;
      const keys = stack.at(-1);
      const key: unknown = JSON.parse(text);
      if (keys && typeof key === 'string') {
        if (keys.has(key)) return true;
        keys.add(key);
      }
    }
  }
  return false;
}

/** Accept JSON text, not an executable object/config; errors never echo input. */
export function parseInventoryJson(source: string): InventoryParseResult {
  if (typeof source !== 'string') return failure('INVENTORY_JSON_INVALID');
  let input: unknown;
  try {
    input = JSON.parse(source);
  } catch {
    return failure('INVENTORY_JSON_INVALID');
  }
  if (duplicateMember(source)) return failure('INVENTORY_DUPLICATE_FIELD');
  if (!record(input) || !exactFields(input, rootFields)) return failure('INVENTORY_FIELDS_INVALID');
  if (input.version !== 1) return failure('INVENTORY_VERSION_UNSUPPORTED');
  if (typeof input.settingKey !== 'string' || input.settingKey.trim() !== input.settingKey
    || !/^[a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*$/.test(input.settingKey)) {
    return failure('INVENTORY_SETTING_INVALID');
  }
  if (!tenantType(input.tenantIdType)) return failure('INVENTORY_TYPE_INVALID');
  if (!identifier(input.runtimeRole)) return failure('INVENTORY_IDENTIFIER_INVALID');
  if (!Array.isArray(input.schemas) || input.schemas.length === 0) {
    return failure('INVENTORY_SCHEMAS_INVALID');
  }
  const schemas: string[] = [];
  for (const schema of input.schemas) {
    if (!identifier(schema)) return failure('INVENTORY_IDENTIFIER_INVALID');
    if (schemas.includes(schema)) return failure('INVENTORY_SCHEMAS_INVALID');
    schemas.push(schema);
  }
  if (!Array.isArray(input.tables)) return failure('INVENTORY_TABLE_INVALID');
  if (typeof input.emptyIntent !== 'boolean'
    || (input.tables.length === 0) !== input.emptyIntent) {
    return failure('INVENTORY_EMPTY_INTENT_INVALID');
  }
  const tables: InventoryTable[] = [];
  const identities = new Set<string>();
  for (const table of input.tables) {
    if (!record(table) || (table.scope !== 'tenant' && table.scope !== 'shared')) {
      return failure('INVENTORY_TABLE_INVALID');
    }
    if (!exactFields(table, table.scope === 'tenant' ? tenantFields : sharedFields)) {
      return failure('INVENTORY_FIELDS_INVALID');
    }
    if (!identifier(table.schema) || !identifier(table.name)) {
      return failure('INVENTORY_IDENTIFIER_INVALID');
    }
    if (!schemas.includes(table.schema)) return failure('INVENTORY_SCHEMA_UNDECLARED');
    // NUL is forbidden in physical names; this key cannot alias another pair.
    const identity = `${table.schema}\0${table.name}`;
    if (identities.has(identity)) return failure('INVENTORY_TABLE_DUPLICATE');
    identities.add(identity);
    if (table.scope === 'tenant') {
      if (!identifier(table.tenantColumn)) return failure('INVENTORY_IDENTIFIER_INVALID');
      if (!tenantType(table.tenantColumnType)) return failure('INVENTORY_TYPE_INVALID');
      if (table.tenantColumnType !== input.tenantIdType) {
        return failure('INVENTORY_COLUMN_TYPE_CONFLICT');
      }
      if (typeof table.requireNotNull !== 'boolean' || typeof table.forceRls !== 'boolean') {
        return failure('INVENTORY_TABLE_INVALID');
      }
      if (typeof table.policyProfile !== 'string' || table.policyProfile.trim() !== table.policyProfile
        || !/^[a-z][a-z0-9-]{0,62}$/.test(table.policyProfile)) {
        return failure('INVENTORY_POLICY_REFERENCE_INVALID');
      }
      tables.push(Object.freeze({ schema: table.schema, name: table.name, scope: 'tenant',
        tenantColumn: table.tenantColumn, tenantColumnType: table.tenantColumnType,
        requireNotNull: table.requireNotNull, forceRls: table.forceRls, policyProfile: table.policyProfile }));
    } else {
      if (typeof table.justification !== 'string' || table.justification.trim().length === 0
        || table.justification.trim() !== table.justification
        || [...table.justification].some(character => {
          const code = character.charCodeAt(0);
          return code <= 31 || code === 127;
        })) {
        return failure('INVENTORY_JUSTIFICATION_INVALID');
      }
      tables.push(Object.freeze({ schema: table.schema, name: table.name,
        scope: 'shared', justification: table.justification }));
    }
  }
  return { ok: true, inventory: Object.freeze({ version: 1, settingKey: input.settingKey,
    tenantIdType: input.tenantIdType, runtimeRole: input.runtimeRole,
    schemas: Object.freeze(schemas), emptyIntent: input.emptyIntent, tables: Object.freeze(tables) }) };
}
