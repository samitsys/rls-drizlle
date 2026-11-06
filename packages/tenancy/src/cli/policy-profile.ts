import { findContextPolicyIdentity, knownLegacyPolicyIdentities } from './policy-identities.js';
import type { ContextPolicyCatalogIdentity } from './policy-identities.js';

export interface PolicyDependency {
  readonly className: string;
  readonly objectOid: number;
  readonly subId: number;
  readonly namespace: string | null;
  readonly name: string | null;
  readonly implementationNamespace: string | null;
}

export interface CatalogPolicy {
  readonly oid: number;
  readonly command: string;
  readonly permissive: boolean;
  readonly roleOids: readonly number[];
  readonly usingExpression: string | null;
  readonly checkExpression: string | null;
  readonly dependencies: readonly PolicyDependency[];
}

export interface PolicyProfileInput {
  readonly profile: string;
  readonly serverVersionNum: number;
  readonly relationOid: number;
  readonly runtimeRoleOid: number;
  readonly tenantColumn: string;
  readonly tenantColumnNumber: number;
  readonly tenantColumnType: 'text' | 'uuid';
  readonly settingKey: string;
  readonly collationOid: number;
  readonly policies: readonly CatalogPolicy[];
  /** Optional for backwards-compatible callers; missing evidence cannot recognize. */
  readonly catalogIdentity?: PolicyCatalogIdentity;
}

export interface PolicyBuiltinFunction {
  readonly oid: number;
  readonly namespace: string;
  readonly name: string;
  readonly arguments: string;
  readonly returnTypeOid: number;
}

export interface PolicyBuiltinOperator {
  readonly oid: number;
  readonly namespace: string;
  readonly name: string;
  readonly leftTypeOid: number;
  readonly rightTypeOid: number;
  readonly implementationOid: number;
}

export interface PolicyCatalogIdentity {
  readonly serverBuild: string;
  readonly databaseCollation: string;
  readonly databaseCtype: string;
  readonly functions: readonly PolicyBuiltinFunction[];
  readonly operators: readonly PolicyBuiltinOperator[];
}

export type PolicyProfileReason = 'PROFILE_UNKNOWN' | 'SERVER_UNSUPPORTED' | 'POLICY_MISSING'
  | 'POLICY_EXTRA_PERMISSIVE' | 'POLICY_DECOMPOSITION_UNSUPPORTED' | 'POLICY_COMMAND_DRIFT'
  | 'POLICY_ROLE_DRIFT' | 'POLICY_RESTRICTIVE_UNSUPPORTED' | 'POLICY_CLAUSE_MISSING'
  | 'POLICY_CUSTOM_DEPENDENCY' | 'POLICY_DEPENDENCIES_UNSUPPORTED'
  | 'POLICY_OBSERVATION_MISSING' | 'POLICY_IDENTITIES_MISSING' | 'POLICY_IDENTITIES_UNSUPPORTED'
  | 'POLICY_EXPRESSION_UNRECOGNIZED' | 'POLICY_RECOGNIZED'
  | 'POLICY_BINDINGS_MISSING' | 'POLICY_PREDICATE_UNSUPPORTED' | 'POLICY_IDENTIFIER_UNSUPPORTED';

export interface PolicyProfileResult {
  readonly status: 'recognized' | 'finding' | 'unsupported' | 'inconclusive';
  readonly reason: PolicyProfileReason;
}

export interface PolicyMetadata {
  readonly oid: number;
  readonly command: string;
  readonly permissive: boolean;
  readonly roleOids: readonly number[];
  readonly usingPresent: boolean;
  readonly checkPresent: boolean;
  readonly dependencies: readonly PolicyDependency[];
}

export interface PolicyDeparseInput extends Omit<PolicyProfileInput, 'policies'> {
  readonly policies: readonly PolicyMetadata[];
  readonly columnTypeOid: number;
  readonly columnTypeNamespace: string;
  readonly columnTypeKind: string;
  readonly collationNamespace: string | null;
  readonly collationName: string | null;
  readonly collationDeterministic: boolean | null;
}

type Eligibility = { readonly status: 'eligible'; readonly reason: 'POLICY_DEPARSE_ELIGIBLE' }
  | { readonly status: 'finding' | 'unsupported' | 'inconclusive'; readonly reason: PolicyProfileReason };

interface ObservedTemplate {
  readonly serverVersionNum: number;
  readonly tenantColumn: string;
  readonly tenantColumnType: 'text' | 'uuid';
  readonly settingKey: string;
  readonly collationOid: number;
  readonly expression: string;
  readonly lane?: 'alpine186' | 'debian186';
}

/* Literal deparse from two independent PG18.6 sessions, frozen Data013 capture.
 * No renderer of arbitrary SQL: only these column/key/type slots were observed.
 * See docs/implementation/evidence/013-fixtures.json capture.deparse. The product
 * still requires its own connected counterproof lane before QA/Review. */
const observedTemplates: readonly ObservedTemplate[] = Object.freeze([
  { serverVersionNum: 180006, tenantColumn: 'tenant_id', tenantColumnType: 'text',
    settingKey: 'app.tenant_id', collationOid: 100,
    expression: "(tenant_id = NULLIF(current_setting('app.tenant_id'::text, true), ''::text))" },
  { serverVersionNum: 180006, tenantColumn: 'tenant_id', tenantColumnType: 'text',
    settingKey: 'app.fixture_tenant', collationOid: 100,
    expression: "(tenant_id = NULLIF(current_setting('app.fixture_tenant'::text, true), ''::text))" },
  { serverVersionNum: 180006, tenantColumn: 'Tenant ID', tenantColumnType: 'uuid',
    settingKey: 'app.tenant_id', collationOid: 0,
    expression: '("Tenant ID" = (NULLIF(current_setting(\'app.tenant_id\'::text, true), \'\'::text))::uuid)' },
]);

/* Q3 context_capture.organization_text/organization_uuid and context_fixture
 * organization_text/organizations, both independent sessions in both lanes.
 * No tenant_id template has been silently transferred to a new build. */
const contextTemplates: readonly ObservedTemplate[] = Object.freeze(
  (['alpine186', 'debian186'] as const).flatMap(lane => [
    { lane, serverVersionNum: 180006, tenantColumn: 'organization_id', tenantColumnType: 'text' as const,
      settingKey: 'app.tenant_id', collationOid: 100,
      expression: "(organization_id = NULLIF(current_setting('app.tenant_id'::text, true), ''::text))" },
    { lane, serverVersionNum: 180006, tenantColumn: 'organization_id', tenantColumnType: 'text' as const,
      settingKey: 'app.organization_text', collationOid: 100,
      expression: "(organization_id = NULLIF(current_setting('app.organization_text'::text, true), ''::text))" },
    { lane, serverVersionNum: 180006, tenantColumn: 'organization_id', tenantColumnType: 'uuid' as const,
      settingKey: 'app.organization_id', collationOid: 0,
      expression: "(organization_id = (NULLIF(current_setting('app.organization_id'::text, true), ''::text))::uuid)" },
    { lane, serverVersionNum: 180006, tenantColumn: 'organization_id', tenantColumnType: 'uuid' as const,
      settingKey: 'app.tenant_id', collationOid: 0,
      expression: "(organization_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)" },
  ].map(template => Object.freeze(template))),
);
function contextualIdentity(identity: PolicyCatalogIdentity): identity is ContextPolicyCatalogIdentity {
  return 'serverVersionNum' in identity && 'serverEncoding' in identity && 'clientEncoding' in identity
    && 'maxIdentifierLength' in identity && 'databaseLocaleProvider' in identity
    && 'databaseLocale' in identity && 'databaseIcuRules' in identity && 'databaseCollationVersion' in identity
    && 'types' in identity && Array.isArray(identity.types)
    && 'contextFunctions' in identity && Array.isArray(identity.contextFunctions)
    && 'casts' in identity && Array.isArray(identity.casts)
    && 'collations' in identity && Array.isArray(identity.collations);
}
function matchesTemplate(template: ObservedTemplate, input: Omit<PolicyProfileInput, 'policies'>): boolean {
  return template.serverVersionNum === input.serverVersionNum && template.tenantColumn === input.tenantColumn
    && template.tenantColumnType === input.tenantColumnType && template.settingKey === input.settingKey
    && template.collationOid === input.collationOid;
}

function metadataEligibility(input: Omit<PolicyProfileInput, 'policies'> & {
  readonly policies: readonly PolicyMetadata[];
}): Eligibility {
  if (input.profile !== 'pg18-rls-v1') return { status: 'unsupported', reason: 'PROFILE_UNKNOWN' };
  if (input.serverVersionNum !== 180006) return { status: 'unsupported', reason: 'SERVER_UNSUPPORTED' };
  if (input.policies.length === 0) return { status: 'finding', reason: 'POLICY_MISSING' };
  if (input.policies.length > 1) {
    const applicable = input.policies.filter(policy => policy.permissive
      && policy.roleOids.some(oid => oid === 0 || oid === input.runtimeRoleOid));
    const extraPermissive = ['r', 'a', 'w', 'd'].some(command => applicable.filter(policy =>
      policy.command === '*' || policy.command === command).length > 1);
    return extraPermissive ? { status: 'finding', reason: 'POLICY_EXTRA_PERMISSIVE' }
      : { status: 'unsupported', reason: 'POLICY_DECOMPOSITION_UNSUPPORTED' };
  }
  const policy = input.policies[0];
  if (policy === undefined) return { status: 'inconclusive', reason: 'POLICY_OBSERVATION_MISSING' };
  if (policy.command !== '*') return { status: 'finding', reason: 'POLICY_COMMAND_DRIFT' };
  if (policy.roleOids.length !== 1 || policy.roleOids[0] !== input.runtimeRoleOid) {
    return { status: 'finding', reason: 'POLICY_ROLE_DRIFT' };
  }
  if (!policy.permissive) return { status: 'unsupported', reason: 'POLICY_RESTRICTIVE_UNSUPPORTED' };
  if (!policy.usingPresent || !policy.checkPresent) {
    return { status: 'finding', reason: 'POLICY_CLAUSE_MISSING' };
  }
  for (const dependency of policy.dependencies) {
    if (dependency.className === 'pg_class') {
      if (dependency.objectOid !== input.relationOid
        || (dependency.subId !== 0 && dependency.subId !== input.tenantColumnNumber)) {
        return { status: 'unsupported', reason: 'POLICY_CUSTOM_DEPENDENCY' };
      }
    } else if (['pg_proc', 'pg_operator', 'pg_type', 'pg_collation'].includes(dependency.className)) {
      if (dependency.namespace !== 'pg_catalog'
        || (dependency.implementationNamespace !== null && dependency.implementationNamespace !== 'pg_catalog')) {
        return { status: 'unsupported', reason: 'POLICY_CUSTOM_DEPENDENCY' };
      }
    } else return { status: 'unsupported', reason: 'POLICY_DEPENDENCIES_UNSUPPORTED' };
  }
  const observations = observedTemplates.filter(template => template.serverVersionNum === input.serverVersionNum
    && template.tenantColumn === input.tenantColumn && template.tenantColumnType === input.tenantColumnType
    && template.settingKey === input.settingKey && template.collationOid === input.collationOid);
  const additions = contextTemplates.filter(template => matchesTemplate(template, input));
  if (observations.length === 0 && additions.length === 0) return { status: 'inconclusive', reason: 'POLICY_OBSERVATION_MISSING' };
  // Observed pg_depend MULTISET: own relation once, tenant column twice. Pinned
  // functions/operators are checked separately, never fabricated as dependency edges.
  if (policy.dependencies.length !== 3
    || policy.dependencies.filter(dependency => dependency.className === 'pg_class'
      && dependency.objectOid === input.relationOid && dependency.subId === 0).length !== 1
    || policy.dependencies.filter(dependency => dependency.className === 'pg_class'
      && dependency.objectOid === input.relationOid && dependency.subId === input.tenantColumnNumber).length !== 2) {
    return { status: 'unsupported', reason: 'POLICY_DEPENDENCIES_UNSUPPORTED' };
  }
  if (input.catalogIdentity === undefined) return { status: 'inconclusive', reason: 'POLICY_IDENTITIES_MISSING' };
  if (observations.length > 0) {
    if (!knownLegacyPolicyIdentities(input.catalogIdentity)) {
      // Preserve the old Alpine comparator. Debian is a separate full-Q3 lane,
      // whose required V1 subset and parameterized leaf bytes were observed;
      // a Debian label + the smaller historical identity is NOT sufficient.
      if (!contextualIdentity(input.catalogIdentity)
        || findContextPolicyIdentity(input.catalogIdentity)?.lane !== 'debian186') {
        return { status: 'unsupported', reason: 'POLICY_IDENTITIES_UNSUPPORTED' };
      }
    }
  } else {
    if (!contextualIdentity(input.catalogIdentity)) return { status: 'inconclusive', reason: 'POLICY_IDENTITIES_MISSING' };
    const identity = findContextPolicyIdentity(input.catalogIdentity);
    if (identity === undefined || !additions.some(template => template.lane === identity.lane)) {
      return { status: 'unsupported', reason: 'POLICY_IDENTITIES_UNSUPPORTED' };
    }
  }
  return { status: 'eligible', reason: 'POLICY_DEPARSE_ELIGIBLE' };
}

/** Metadata only. Eligibility is not recognition and never inspects expression text. */
export function policyDeparseEligibility(input: PolicyDeparseInput): Eligibility {
  if (input.relationOid <= 0 || input.runtimeRoleOid <= 0 || input.tenantColumnNumber <= 0
    || ![input.relationOid, input.runtimeRoleOid, input.tenantColumnNumber].every(Number.isSafeInteger)
    || input.columnTypeNamespace !== 'pg_catalog' || input.columnTypeKind !== 'b'
    || input.columnTypeOid !== (input.tenantColumnType === 'text' ? 25 : 2950)) {
    return { status: 'unsupported', reason: 'POLICY_DEPENDENCIES_UNSUPPORTED' };
  }
  if (input.tenantColumnType === 'text' ? (input.collationOid !== 100
    || input.collationNamespace !== 'pg_catalog' || input.collationName !== 'default'
    || input.collationDeterministic !== true) : (input.collationOid !== 0
    || input.collationNamespace !== null || input.collationName !== null || input.collationDeterministic !== null)) {
    return { status: 'unsupported', reason: 'POLICY_DEPENDENCIES_UNSUPPORTED' };
  }
  return metadataEligibility(input);
}

/** Closed byte comparator; no SQL parsing, normalization, regex equivalence or execution. */
export function recognizePolicyProfile(input: PolicyProfileInput): PolicyProfileResult {
  const gate = metadataEligibility({ ...input, policies: input.policies.map(policy => ({ ...policy,
    usingPresent: policy.usingExpression !== null && policy.usingExpression.length > 0,
    checkPresent: policy.checkExpression !== null && policy.checkExpression.length > 0,
  })) });
  if (gate.status !== 'eligible') return gate;
  const policy = input.policies[0];
  if (policy === undefined) return { status: 'inconclusive', reason: 'POLICY_OBSERVATION_MISSING' };
  const recognized = [...observedTemplates, ...contextTemplates].some(template => template.serverVersionNum === input.serverVersionNum
    && template.tenantColumn === input.tenantColumn && template.tenantColumnType === input.tenantColumnType
    && template.settingKey === input.settingKey && template.collationOid === input.collationOid
    && template.expression === policy.usingExpression && template.expression === policy.checkExpression);
  return recognized ? { status: 'recognized', reason: 'POLICY_RECOGNIZED' }
    : { status: 'unsupported', reason: 'POLICY_EXPRESSION_UNRECOGNIZED' };
}
