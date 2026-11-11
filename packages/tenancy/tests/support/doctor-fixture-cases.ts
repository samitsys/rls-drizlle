// Private test-only capability names. No SQL, target, identifiers or credentials exported.
export const DOCTOR_FIXTURE_CASES = Object.freeze([
  'baseline', 'policy-true', 'policy-wrong-key', 'policy-wrong-column',
  'policy-wrong-cast', 'policy-missing-ok-false', 'policy-missing-with-check',
  'policy-or-true', 'policy-public', 'policy-other-role', 'policy-permissive-extra',
  'policy-restrictive-extra', 'policy-command-select', 'rls-off', 'force-off',
  'runtime-truncate', 'runtime-bypass', 'runtime-owner', 'membership-set',
  'membership-inherit-owner', 'membership-admin', 'membership-benign', 'membership-reverse',
  'unclassified-table', 'view', 'view-security-invoker', 'materialized-view', 'partition', 'inheritance', 'domain', 'citext', 'nullable-tenant',
  'missing-table', 'catalog-policy-denied', 'catalog-dependency-denied',
  'shadow-function', 'shadow-operator', 'shadow-cast', 'custom-collation',
] as const);

export type DoctorFixtureCase = typeof DOCTOR_FIXTURE_CASES[number];

export function isDoctorFixtureCase(value: unknown): value is DoctorFixtureCase {
  return typeof value === 'string' && DOCTOR_FIXTURE_CASES.some(kind => kind === value);
}
