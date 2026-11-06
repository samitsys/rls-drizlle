import type { InventoryBinding, InventoryPolicyPredicate } from './inventory-v2.js';
import { findContextPolicyIdentity, hasContextPolicyIdentityObservations } from './policy-identities.js';
import type { ContextPolicyCatalogIdentity } from './policy-identities.js';
import type { CatalogPolicy, PolicyDependency, PolicyMetadata, PolicyProfileReason, PolicyProfileResult } from './policy-profile.js';
import { findContextPolicyTemplate, instantiatePolicyDependencies, policyLeafKind, policyPredicateLeaves,
  renderPolicyIdentifier, renderPolicySettingLiteral, renderPolicyTemplate } from './policy-template.js';
import type { ContextPolicyLeafKind, ContextPolicyTemplateObservation, PolicyTemplateBinding } from './policy-template.js';

export interface ContextPolicyBinding extends InventoryBinding, PolicyTemplateBinding {
  readonly columnNumber: number;
  readonly columnTypeOid: number;
  readonly columnTypeNamespace: string;
  readonly columnTypeKind: string;
  readonly collationOid: number;
  readonly collationNamespace: string | null;
  readonly collationName: string | null;
  readonly collationDeterministic: boolean | null;
}
export interface ContextPolicyProfileInput {
  readonly profile: string;
  readonly serverVersionNum: number;
  readonly relationOid: number;
  readonly runtimeRoleOid: number;
  readonly bindings: Readonly<Record<string, ContextPolicyBinding>>;
  readonly using: InventoryPolicyPredicate;
  readonly withCheck: InventoryPolicyPredicate;
  readonly policies: readonly CatalogPolicy[];
  readonly catalogIdentity?: ContextPolicyCatalogIdentity;
}
export interface ContextPolicyDeparseInput extends Omit<ContextPolicyProfileInput, 'policies'> {
  readonly policies: readonly PolicyMetadata[];
}
export type ContextPolicyEligibility =
  | { readonly status: 'eligible'; readonly reason: 'POLICY_DEPARSE_ELIGIBLE' }
  | { readonly status: 'finding' | 'unsupported' | 'inconclusive'; readonly reason: PolicyProfileReason };

const decision = (status: PolicyProfileResult['status'], reason: PolicyProfileReason): PolicyProfileResult => ({ status, reason });

function structuralEligibility(input: ContextPolicyDeparseInput): ContextPolicyEligibility {
  if (input.profile !== 'pg18-context-v2') return { status: 'unsupported', reason: 'PROFILE_UNKNOWN' };
  if (input.serverVersionNum !== 180006) return { status: 'unsupported', reason: 'SERVER_UNSUPPORTED' };
  if (![input.relationOid, input.runtimeRoleOid].every(value => Number.isSafeInteger(value) && value > 0)) {
    return { status: 'inconclusive', reason: 'POLICY_OBSERVATION_MISSING' };
  }
  if (input.policies.length === 0) return { status: 'finding', reason: 'POLICY_MISSING' };
  if (input.policies.length > 1) {
    const applicable = input.policies.filter(policy => policy.permissive
      && policy.roleOids.some(oid => oid === 0 || oid === input.runtimeRoleOid));
    const extra = ['r', 'a', 'w', 'd'].some(command => applicable.filter(policy =>
      policy.command === '*' || policy.command === command).length > 1);
    return extra ? { status: 'finding', reason: 'POLICY_EXTRA_PERMISSIVE' }
      : { status: 'unsupported', reason: 'POLICY_DECOMPOSITION_UNSUPPORTED' };
  }
  const policy = input.policies[0];
  if (policy === undefined) return { status: 'inconclusive', reason: 'POLICY_OBSERVATION_MISSING' };
  if (policy.command !== '*') return { status: 'finding', reason: 'POLICY_COMMAND_DRIFT' };
  if (policy.roleOids.length !== 1 || policy.roleOids[0] !== input.runtimeRoleOid) return { status: 'finding', reason: 'POLICY_ROLE_DRIFT' };
  if (!policy.permissive) return { status: 'unsupported', reason: 'POLICY_RESTRICTIVE_UNSUPPORTED' };
  if (!policy.usingPresent || !policy.checkPresent) return { status: 'finding', reason: 'POLICY_CLAUSE_MISSING' };
  if (input.bindings === undefined || input.bindings === null || Object.keys(input.bindings).length === 0) return { status: 'inconclusive', reason: 'POLICY_BINDINGS_MISSING' };
  if (Object.keys(input.bindings).length > 16) return { status: 'unsupported', reason: 'POLICY_PREDICATE_UNSUPPORTED' };
  const columns = new Set<number>(), dimensions = new Set<string>(), names = new Set<string>();
  for (const binding of Object.values(input.bindings)) {
    if (!Number.isSafeInteger(binding.columnNumber) || binding.columnNumber <= 0
      || columns.has(binding.columnNumber) || dimensions.has(binding.dimension) || names.has(binding.column)
      || binding.columnTypeNamespace !== 'pg_catalog' || binding.columnTypeKind !== 'b'
      || binding.columnTypeOid !== (binding.columnType === 'text' ? 25 : 2950)) {
      return { status: 'unsupported', reason: 'POLICY_DEPENDENCIES_UNSUPPORTED' };
    }
    columns.add(binding.columnNumber); dimensions.add(binding.dimension); names.add(binding.column);
    if (binding.columnType === 'text' ? (binding.collationOid !== 100 || binding.collationNamespace !== 'pg_catalog'
      || binding.collationName !== 'default' || binding.collationDeterministic !== true)
      : (binding.collationOid !== 0 || binding.collationNamespace !== null
        || binding.collationName !== null || binding.collationDeterministic !== null)) {
      return { status: 'unsupported', reason: 'POLICY_DEPENDENCIES_UNSUPPORTED' };
    }
    if (renderPolicyIdentifier(binding.column) === null || renderPolicySettingLiteral(binding.settingKey) === null) {
      return { status: 'unsupported', reason: 'POLICY_IDENTIFIER_UNSUPPORTED' };
    }
  }
  for (const predicate of [input.using, input.withCheck]) {
    if (predicate === undefined || predicate === null
      || (predicate.op !== 'eq' && predicate.op !== 'memberOf' && predicate.op !== 'allOf')
      || (predicate.op === 'allOf' && !Array.isArray(predicate.terms))) {
      return { status: 'unsupported', reason: 'POLICY_PREDICATE_UNSUPPORTED' };
    }
    const leaves = policyPredicateLeaves(predicate);
    if (leaves.length !== columns.size || leaves.length > 3 || (predicate.op === 'allOf' && leaves.length < 2)) {
      return { status: 'unsupported', reason: 'POLICY_PREDICATE_UNSUPPORTED' };
    }
    const seen = new Set<string>();
    for (const leaf of leaves) {
      if (leaf === null || typeof leaf !== 'object' || typeof leaf.binding !== 'string'
        || (leaf.op !== 'eq' && leaf.op !== 'memberOf')) {
        return { status: 'unsupported', reason: 'POLICY_PREDICATE_UNSUPPORTED' };
      }
      const binding = Object.hasOwn(input.bindings, leaf.binding) ? input.bindings[leaf.binding] : undefined;
      if (binding === undefined || seen.has(leaf.binding) || policyLeafKind(leaf, binding) === null) {
        return { status: 'unsupported', reason: 'POLICY_PREDICATE_UNSUPPORTED' };
      }
      seen.add(leaf.binding);
    }
  }
  // Q3 observed mirrored clauses only. Do not turn a reordered WITH CHECK into
  // an algebraically equivalent clause or infer an unobserved binding order.
  const using = policyPredicateLeaves(input.using), check = policyPredicateLeaves(input.withCheck);
  if (using.some((leaf, index) => leaf.binding !== check[index]?.binding || leaf.op !== check[index]?.op)) {
    return { status: 'unsupported', reason: 'POLICY_PREDICATE_UNSUPPORTED' };
  }
  for (const dependency of policy.dependencies) {
    if (dependency.className === 'pg_class') {
      if (dependency.objectOid !== input.relationOid || (dependency.subId !== 0 && !columns.has(dependency.subId))) {
        return { status: 'unsupported', reason: 'POLICY_CUSTOM_DEPENDENCY' };
      }
    } else if (['pg_proc', 'pg_operator', 'pg_type', 'pg_collation'].includes(dependency.className)) {
      if (dependency.namespace !== 'pg_catalog' || (dependency.implementationNamespace !== null
        && dependency.implementationNamespace !== 'pg_catalog')) return { status: 'unsupported', reason: 'POLICY_CUSTOM_DEPENDENCY' };
    } else return { status: 'unsupported', reason: 'POLICY_DEPENDENCIES_UNSUPPORTED' };
  }
  return { status: 'eligible', reason: 'POLICY_DEPARSE_ELIGIBLE' };
}

function templateFor(input: Omit<ContextPolicyProfileInput, 'policies'>, lane: string): ContextPolicyTemplateObservation | undefined {
  const using = policyPredicateLeaves(input.using), check = policyPredicateLeaves(input.withCheck);
  const signature = (leaves: typeof using): ContextPolicyLeafKind[] => leaves.flatMap(leaf => {
    const binding = input.bindings[leaf.binding];
    const kind = binding === undefined ? null : policyLeafKind(leaf, binding);
    return kind === null ? [] : [kind];
  });
  return findContextPolicyTemplate(lane, signature(using), signature(check),
    check.map(leaf => using.findIndex(candidate => candidate.binding === leaf.binding)));
}

function exactDependencies(actual: readonly PolicyDependency[], expected: readonly PolicyDependency[]): boolean {
  const remaining = [...actual];
  for (const edge of expected) {
    const index = remaining.findIndex(value => value.className === edge.className && value.objectOid === edge.objectOid
      && value.subId === edge.subId && (edge.className === 'pg_class' || (value.namespace === edge.namespace
        && value.name === edge.name && value.implementationNamespace === edge.implementationNamespace)));
    if (index < 0) return false;
    remaining.splice(index, 1);
  }
  return remaining.length === 0;
}

/** All type/I/O/cast/identity/dependency checks precede any expression request. */
export function contextPolicyDeparseEligibility(input: ContextPolicyDeparseInput): ContextPolicyEligibility {
  const structure = structuralEligibility(input);
  if (structure.status !== 'eligible') return structure;
  if (input.catalogIdentity === undefined) return { status: 'inconclusive', reason: 'POLICY_IDENTITIES_MISSING' };
  if (!Array.isArray(input.catalogIdentity.types) || !Array.isArray(input.catalogIdentity.contextFunctions)
    || !Array.isArray(input.catalogIdentity.casts) || !Array.isArray(input.catalogIdentity.functions)
    || !Array.isArray(input.catalogIdentity.operators) || !Array.isArray(input.catalogIdentity.collations)) {
    return { status: 'inconclusive', reason: 'POLICY_IDENTITIES_MISSING' };
  }
  if (input.catalogIdentity.types.length === 0 || input.catalogIdentity.contextFunctions.length === 0
    || input.catalogIdentity.functions.length === 0 || input.catalogIdentity.operators.length === 0
    || input.catalogIdentity.collations.length === 0) {
    return { status: 'inconclusive', reason: 'POLICY_IDENTITIES_MISSING' };
  }
  if (!hasContextPolicyIdentityObservations()) return { status: 'inconclusive', reason: 'POLICY_OBSERVATION_MISSING' };
  const identity = findContextPolicyIdentity(input.catalogIdentity);
  if (identity === undefined || input.catalogIdentity.serverVersionNum !== input.serverVersionNum) {
    return { status: 'unsupported', reason: 'POLICY_IDENTITIES_UNSUPPORTED' };
  }
  const template = templateFor(input, identity.lane);
  if (template === undefined) return { status: 'inconclusive', reason: 'POLICY_OBSERVATION_MISSING' };
  const columns = policyPredicateLeaves(input.using).map(leaf => input.bindings[leaf.binding]?.columnNumber ?? -1);
  const expected = instantiatePolicyDependencies(template.dependencies, input.relationOid, columns);
  const policy = input.policies[0];
  if (expected === null || policy === undefined || !exactDependencies(policy.dependencies, expected)) {
    return { status: 'unsupported', reason: 'POLICY_DEPENDENCIES_UNSUPPORTED' };
  }
  return { status: 'eligible', reason: 'POLICY_DEPARSE_ELIGIBLE' };
}

/** Closed byte comparison only, never parse/normalize expressions from the target. */
export function recognizeContextPolicyProfile(input: ContextPolicyProfileInput): PolicyProfileResult {
  const gate = contextPolicyDeparseEligibility({ ...input, policies: input.policies.map(policy => ({ ...policy,
    usingPresent: policy.usingExpression !== null && policy.usingExpression.length > 0,
    checkPresent: policy.checkExpression !== null && policy.checkExpression.length > 0,
  })) });
  if (gate.status !== 'eligible') return gate;
  const identity = input.catalogIdentity === undefined ? undefined : findContextPolicyIdentity(input.catalogIdentity);
  const template = identity === undefined ? undefined : templateFor(input, identity.lane);
  if (template === undefined) return decision('inconclusive', 'POLICY_OBSERVATION_MISSING');
  const using = renderPolicyTemplate(template.usingTemplate, policyPredicateLeaves(input.using), input.bindings);
  const check = renderPolicyTemplate(template.checkTemplate, policyPredicateLeaves(input.withCheck), input.bindings);
  if (using === null || check === null) return decision('unsupported', 'POLICY_IDENTIFIER_UNSUPPORTED');
  const policy = input.policies[0];
  return policy !== undefined && using === policy.usingExpression && check === policy.checkExpression
    ? decision('recognized', 'POLICY_RECOGNIZED') : decision('unsupported', 'POLICY_EXPRESSION_UNRECOGNIZED');
}
