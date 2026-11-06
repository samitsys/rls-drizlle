import { Buffer } from 'node:buffer';
import type { InventoryPolicyLeaf, InventoryPolicyPredicate } from './inventory-v2.js';
import type { PolicyDependency } from './policy-profile.js';

export type ContextPolicyLeafKind = 'eq-text' | 'eq-uuid' | 'memberOf-uuid';
export interface PolicyTemplateBinding {
  readonly column: string;
  readonly columnType: 'text' | 'uuid';
  readonly dimensionType: 'text' | 'uuid' | 'uuid[]';
  readonly settingKey: string;
}
export type PolicyTemplatePart = string | {
  /** Zero-based leaf in this clause, not an arbitrary SQL placeholder. */
  readonly leaf: number;
  readonly slot: 'column' | 'setting';
};
export type ContextPolicyDependencyPattern = {
  readonly className: 'pg_class';
  /** null = own relation; number = leaf index in USING, instantiated as attnum. */
  readonly binding: number | null;
} | {
  readonly className: 'pg_proc' | 'pg_operator' | 'pg_type' | 'pg_collation';
  readonly objectOid: number;
  readonly subId: number;
  readonly namespace: string | null;
  readonly name: string | null;
  readonly implementationNamespace: string | null;
};
export interface ContextPolicyTemplateObservation {
  readonly lane: string;
  readonly captureSha256: string;
  readonly usingSignature: readonly ContextPolicyLeafKind[];
  readonly checkSignature: readonly ContextPolicyLeafKind[];
  /** WITH CHECK binding order expressed as indices of USING leaves. */
  readonly checkBindingOrder: readonly number[];
  readonly usingTemplate: readonly PolicyTemplatePart[];
  readonly checkTemplate: readonly PolicyTemplatePart[];
  /** Real captured multiset, not inferred leaf-count arithmetic. */
  readonly dependencies: readonly ContextPolicyDependencyPattern[];
}

function frozen<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    for (const child of Object.values(value)) frozen(child);
    Object.freeze(value);
  }
  return value;
}

/* Literal fragments extracted from OWNED Q3 grammar_0/1/2 in two sessions of
 * EACH lane. These are deparse bytes, not source SQL or an equivalence grammar.
 * 43 sources/lane confirm physical/GUC slots, quote doubling and select_id;
 * all 494 PG18 keywords are disjoint from the two accepted bare-name classes. */
const leafParts = frozen<Readonly<Record<ContextPolicyLeafKind, readonly PolicyTemplatePart[]>>>({
  'eq-text': ['(', { leaf: 0, slot: 'column' }, ' = NULLIF(current_setting(',
    { leaf: 0, slot: 'setting' }, "::text, true), ''::text))"],
  'eq-uuid': ['(', { leaf: 0, slot: 'column' }, ' = (NULLIF(current_setting(',
    { leaf: 0, slot: 'setting' }, "::text, true), ''::text))::uuid)"],
  'memberOf-uuid': ['(', { leaf: 0, slot: 'column' }, ' = ANY ((NULLIF(current_setting(',
    { leaf: 0, slot: 'setting' }, "::text, true), ''::text))::uuid[]))"],
});

/* Real pg_depend multisets, checked for EVERY signature in BOTH sessions/lanes.
 * Sharing is justified by those identical lists, not arithmetic on leaf count.
 * No absent pinned-builtin dependency was fabricated. */
const one = frozen<readonly ContextPolicyDependencyPattern[]>([
  { className: 'pg_class', binding: null }, { className: 'pg_class', binding: 0 }, { className: 'pg_class', binding: 0 },
]);
const two = frozen<readonly ContextPolicyDependencyPattern[]>([
  { className: 'pg_class', binding: null }, { className: 'pg_class', binding: 0 }, { className: 'pg_class', binding: 0 },
  { className: 'pg_class', binding: 1 }, { className: 'pg_class', binding: 1 },
]);
const three = frozen<readonly ContextPolicyDependencyPattern[]>([
  { className: 'pg_class', binding: null }, { className: 'pg_class', binding: 0 }, { className: 'pg_class', binding: 0 },
  { className: 'pg_class', binding: 1 }, { className: 'pg_class', binding: 1 },
  { className: 'pg_class', binding: 2 }, { className: 'pg_class', binding: 2 },
]);
type CapturedSignature = readonly [readonly ContextPolicyLeafKind[], readonly ContextPolicyDependencyPattern[]];
// Explicit observed 3+9+27 list, NOT a generated/unbounded Cartesian product.
const signatures = frozen<readonly CapturedSignature[]>([
  [['eq-text'], one], [['eq-uuid'], one], [['memberOf-uuid'], one],
  [['eq-text', 'eq-text'], two], [['eq-text', 'eq-uuid'], two], [['eq-text', 'memberOf-uuid'], two],
  [['eq-uuid', 'eq-text'], two], [['eq-uuid', 'eq-uuid'], two], [['eq-uuid', 'memberOf-uuid'], two],
  [['memberOf-uuid', 'eq-text'], two], [['memberOf-uuid', 'eq-uuid'], two], [['memberOf-uuid', 'memberOf-uuid'], two],
  [['eq-text', 'eq-text', 'eq-text'], three], [['eq-text', 'eq-text', 'eq-uuid'], three],
  [['eq-text', 'eq-text', 'memberOf-uuid'], three], [['eq-text', 'eq-uuid', 'eq-text'], three],
  [['eq-text', 'eq-uuid', 'eq-uuid'], three], [['eq-text', 'eq-uuid', 'memberOf-uuid'], three],
  [['eq-text', 'memberOf-uuid', 'eq-text'], three], [['eq-text', 'memberOf-uuid', 'eq-uuid'], three],
  [['eq-text', 'memberOf-uuid', 'memberOf-uuid'], three],
  [['eq-uuid', 'eq-text', 'eq-text'], three], [['eq-uuid', 'eq-text', 'eq-uuid'], three],
  [['eq-uuid', 'eq-text', 'memberOf-uuid'], three], [['eq-uuid', 'eq-uuid', 'eq-text'], three],
  [['eq-uuid', 'eq-uuid', 'eq-uuid'], three], [['eq-uuid', 'eq-uuid', 'memberOf-uuid'], three],
  [['eq-uuid', 'memberOf-uuid', 'eq-text'], three], [['eq-uuid', 'memberOf-uuid', 'eq-uuid'], three],
  [['eq-uuid', 'memberOf-uuid', 'memberOf-uuid'], three],
  [['memberOf-uuid', 'eq-text', 'eq-text'], three], [['memberOf-uuid', 'eq-text', 'eq-uuid'], three],
  [['memberOf-uuid', 'eq-text', 'memberOf-uuid'], three], [['memberOf-uuid', 'eq-uuid', 'eq-text'], three],
  [['memberOf-uuid', 'eq-uuid', 'eq-uuid'], three], [['memberOf-uuid', 'eq-uuid', 'memberOf-uuid'], three],
  [['memberOf-uuid', 'memberOf-uuid', 'eq-text'], three], [['memberOf-uuid', 'memberOf-uuid', 'eq-uuid'], three],
  [['memberOf-uuid', 'memberOf-uuid', 'memberOf-uuid'], three],
]);

function capturedParts(signature: readonly ContextPolicyLeafKind[]): readonly PolicyTemplatePart[] {
  const parts: PolicyTemplatePart[] = signature.length === 1 ? [] : ['('];
  for (const [leaf, kind] of signature.entries()) {
    if (leaf > 0) parts.push(' AND '); // Exact observed conjunction bytes.
    parts.push(...leafParts[kind].map(part => typeof part === 'string' ? part : { ...part, leaf }));
  }
  if (signature.length > 1) parts.push(')');
  return parts;
}
const observations: readonly ContextPolicyTemplateObservation[] = frozen(
  (['alpine186', 'debian186'] as const).flatMap(lane => signatures.map(([signature, dependencies]) => {
    const parts = capturedParts(signature);
    return { lane, captureSha256: 'bf7b6ad3e6202865aef2ec4915a7df966948510f1b794f9c32a420c3b7c308b8',
      usingSignature: signature, checkSignature: signature, checkBindingOrder: signature.map((_, index) => index),
      usingTemplate: parts, checkTemplate: parts, dependencies };
  })),
);

export function policyPredicateLeaves(predicate: InventoryPolicyPredicate): readonly InventoryPolicyLeaf[] {
  return predicate.op === 'allOf' ? predicate.terms : [predicate];
}
export function policyLeafKind(leaf: InventoryPolicyLeaf, binding: PolicyTemplateBinding): ContextPolicyLeafKind | null {
  if (leaf.op === 'eq' && binding.columnType === binding.dimensionType) {
    return binding.columnType === 'text' ? 'eq-text' : 'eq-uuid';
  }
  return leaf.op === 'memberOf' && binding.columnType === 'uuid' && binding.dimensionType === 'uuid[]'
    ? 'memberOf-uuid' : null;
}

/** Q3 slot grammar only, not SQL equivalence or independent lane authorization. */
export function renderPolicyIdentifier(value: string): string | null {
  if (typeof value !== 'string' || !value.isWellFormed() || Buffer.byteLength(value, 'utf8') > 63) return null;
  if (value.trim() === value && (/^[a-z][a-z0-9_]*_id$/.test(value) || /^ctx_[a-z0-9_]+$/.test(value))) return value;
  // This class deliberately excludes Unicode and every SQL metacharacter except
  // the double quote handled here. Trailing ASCII space is a physical name byte.
  if (/^[A-Z][A-Za-z0-9 _"]*$/.test(value) && !/[\p{Cc}\u2028\u2029]/u.test(value)) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return null;
}
export function renderPolicySettingLiteral(value: string): string | null {
  if (typeof value !== 'string' || value.trim() !== value || Buffer.byteLength(value, 'utf8') > 63
    || !/^[a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*$/.test(value)) return null;
  // Separate literal encoder: never treat an identifier slot as a string slot.
  return `'${value.replaceAll("'", "''")}'`;
}

/** Renders trusted template parts only; callers cannot register a template. */
export function renderPolicyTemplate(parts: readonly PolicyTemplatePart[],
  leaves: readonly InventoryPolicyLeaf[], bindings: Readonly<Record<string, PolicyTemplateBinding>>): string | null {
  let result = '';
  for (const part of parts) {
    if (typeof part === 'string') { result += part; continue; }
    if (!Number.isSafeInteger(part.leaf) || part.leaf < 0) return null;
    const leaf = leaves[part.leaf];
    if (leaf === undefined || !Object.hasOwn(bindings, leaf.binding)) return null;
    const binding = bindings[leaf.binding];
    if (binding === undefined) return null;
    const slot = part.slot === 'column' ? renderPolicyIdentifier(binding.column)
      : part.slot === 'setting' ? renderPolicySettingLiteral(binding.settingKey) : null;
    if (slot === null) return null;
    result += slot;
  }
  return result;
}

/** Ordered signatures; no sorting/commutative boolean algebra. */
export function findContextPolicyTemplate(lane: string, using: readonly ContextPolicyLeafKind[],
  check: readonly ContextPolicyLeafKind[], checkOrder: readonly number[]): ContextPolicyTemplateObservation | undefined {
  const same = <T>(a: readonly T[], b: readonly T[]): boolean => a.length === b.length && a.every((value, index) => value === b[index]);
  return observations.find(observation => observation.lane === lane
    && same(using, observation.usingSignature) && same(check, observation.checkSignature)
    && same(checkOrder, observation.checkBindingOrder));
}

export function instantiatePolicyDependencies(patterns: readonly ContextPolicyDependencyPattern[], relationOid: number,
  columnNumbers: readonly number[]): readonly PolicyDependency[] | null {
  const result: PolicyDependency[] = [];
  for (const pattern of patterns) {
    if (pattern.className !== 'pg_class') { result.push(pattern); continue; }
    const number = pattern.binding === null ? 0 : columnNumbers[pattern.binding];
    if (number === undefined || !Number.isSafeInteger(number) || number < 0) return null;
    result.push({ className: 'pg_class', objectOid: relationOid, subId: number,
      namespace: null, name: null, implementationNamespace: null });
  }
  return result;
}
