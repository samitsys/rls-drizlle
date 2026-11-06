import type { PolicyBuiltinFunction, PolicyBuiltinOperator, PolicyCatalogIdentity } from './policy-profile.js';

/* Literal Data013 identities, moved without widening their accepted set. */
const functions: readonly PolicyBuiltinFunction[] = Object.freeze([
  { oid: 67, namespace: 'pg_catalog', name: 'texteq', arguments: 'text, text', returnTypeOid: 16 },
  { oid: 2077, namespace: 'pg_catalog', name: 'current_setting', arguments: 'text', returnTypeOid: 25 },
  { oid: 2956, namespace: 'pg_catalog', name: 'uuid_eq', arguments: 'uuid, uuid', returnTypeOid: 16 },
  { oid: 3294, namespace: 'pg_catalog', name: 'current_setting', arguments: 'text, boolean', returnTypeOid: 25 },
]);
const operators: readonly PolicyBuiltinOperator[] = Object.freeze([
  { oid: 98, namespace: 'pg_catalog', name: '=', leftTypeOid: 25, rightTypeOid: 25, implementationOid: 67 },
  { oid: 2972, namespace: 'pg_catalog', name: '=', leftTypeOid: 2950, rightTypeOid: 2950, implementationOid: 2956 },
]);

export function knownLegacyPolicyIdentities(identity: PolicyCatalogIdentity): boolean {
  return identity.serverBuild === 'PostgreSQL 18.6 on aarch64-unknown-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit'
    && identity.databaseCollation === 'en_US.utf8' && identity.databaseCtype === 'en_US.utf8'
    && identity.functions.length === functions.length && identity.operators.length === operators.length
    && functions.every(expected => identity.functions.filter(actual => actual.oid === expected.oid
      && actual.namespace === expected.namespace && actual.name === expected.name
      && actual.arguments === expected.arguments && actual.returnTypeOid === expected.returnTypeOid).length === 1)
    && operators.every(expected => identity.operators.filter(actual => actual.oid === expected.oid
      && actual.namespace === expected.namespace && actual.name === expected.name
      && actual.leftTypeOid === expected.leftTypeOid && actual.rightTypeOid === expected.rightTypeOid
      && actual.implementationOid === expected.implementationOid).length === 1);
}

export interface ContextPolicyTypeIdentity {
  readonly oid: number;
  readonly namespace: string;
  readonly name: string;
  readonly kind: string;
  readonly elementTypeOid: number;
  readonly arrayTypeOid: number;
  readonly baseTypeOid: number;
  readonly inputFunctionOid: number;
  readonly outputFunctionOid: number;
  /** Binary transport OIDs are required for text/uuid/_uuid. Q3 recorded bool's
   * regproc names but not their OIDs; never invent those missing observations. */
  readonly receiveFunctionOid?: number;
  readonly sendFunctionOid?: number;
  readonly receiveFunctionName?: string;
  readonly sendFunctionName?: string;
  readonly collationOid: number;
}
export interface ContextPolicyFunctionIdentity {
  readonly oid: number;
  readonly namespace: string;
  readonly name: string;
  readonly argumentTypeOids: readonly number[];
  readonly returnTypeOid: number;
  readonly language: string;
  readonly source: string;
  readonly kind: string;
  readonly volatility: string;
  readonly strict: boolean;
  readonly securityDefiner: boolean;
}
export interface ContextPolicyCastIdentity {
  readonly oid: number;
  readonly sourceTypeOid: number;
  readonly targetTypeOid: number;
  readonly functionOid: number;
  readonly context: string;
  readonly method: string;
}
export interface ContextPolicyCollationIdentity {
  readonly oid: number;
  readonly namespace: string;
  readonly name: string;
  readonly provider: string;
  readonly encoding: number;
  readonly deterministic: boolean;
  readonly locale: string | null;
  readonly collate: string | null;
  readonly ctype: string | null;
  readonly rules: string | null;
  readonly version: string | null;
}
export interface ContextPolicyCatalogIdentity extends PolicyCatalogIdentity {
  readonly serverVersionNum: number;
  readonly serverEncoding: string;
  readonly clientEncoding: string;
  readonly maxIdentifierLength: number;
  readonly databaseLocaleProvider: string;
  readonly databaseLocale: string | null;
  readonly databaseIcuRules: string | null;
  readonly databaseCollationVersion: string | null;
  readonly types: readonly ContextPolicyTypeIdentity[];
  readonly contextFunctions: readonly ContextPolicyFunctionIdentity[];
  /** Includes an observed empty set when casts use PostgreSQL's generic I/O rule. */
  readonly casts: readonly ContextPolicyCastIdentity[];
  readonly collations?: readonly ContextPolicyCollationIdentity[];
}

export interface ContextPolicyIdentityObservation {
  readonly lane: string;
  /** SHA-256 receipt of independent owned capture, not supplied by a CLI caller. */
  readonly captureSha256: string;
  readonly sessionSha256?: readonly [string, string];
  readonly imageDigest?: string;
  readonly identity: ContextPolicyCatalogIdentity;
}

/** Own constants only. Not a freezer/validator for caller configuration. */
function frozen<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    for (const child of Object.values(value)) frozen(child);
    Object.freeze(value);
  }
  return value;
}

/* Q3 owned two-session capture, exact artifact bytes. No runtime JSON loader.
 * Functions are the 23 observed required tuples, not a guessed larger list.
 * language is the captured pg_language OID string, not a language-name guess. */
const capturedFunctions: readonly ContextPolicyFunctionIdentity[] = frozen(([
  [46, 'textin', [2275], 25, 'textin', 'i', true],
  [47, 'textout', [25], 2275, 'textout', 'i', true],
  [67, 'texteq', [25, 25], 16, 'texteq', 'i', true],
  [744, 'array_eq', [2277, 2277], 16, 'array_eq', 'i', true],
  [750, 'array_in', [2275, 26, 23], 2277, 'array_in', 's', true],
  [751, 'array_out', [2277], 2275, 'array_out', 's', true],
  [1242, 'boolin', [2275], 16, 'boolin', 'i', true],
  [1243, 'boolout', [16], 2275, 'boolout', 'i', true],
  [1282, 'quote_ident', [25], 25, 'quote_ident', 'i', true],
  [1716, 'pg_get_expr', [194, 26], 25, 'pg_get_expr', 's', true],
  [2077, 'current_setting', [25], 25, 'show_config_by_name', 's', true],
  [2078, 'set_config', [25, 25, 16], 25, 'set_config_by_name', 'v', false],
  [2400, 'array_recv', [2281, 26, 23], 2277, 'array_recv', 's', true],
  [2401, 'array_send', [2277], 17, 'array_send', 's', true],
  [2414, 'textrecv', [2281], 25, 'textrecv', 's', true],
  [2415, 'textsend', [25], 17, 'textsend', 's', true],
  [2509, 'pg_get_expr', [194, 26, 16], 25, 'pg_get_expr_ext', 's', true],
  [2952, 'uuid_in', [2275], 2950, 'uuid_in', 'i', true],
  [2953, 'uuid_out', [2950], 2275, 'uuid_out', 'i', true],
  [2956, 'uuid_eq', [2950, 2950], 16, 'uuid_eq', 'i', true],
  [2961, 'uuid_recv', [2281], 2950, 'uuid_recv', 'i', true],
  [2962, 'uuid_send', [2950], 17, 'uuid_send', 'i', true],
  [3294, 'current_setting', [25, 16], 25, 'show_config_by_name_missing_ok', 's', true],
] as const).map(([oid, name, argumentTypeOids, returnTypeOid, source, volatility, strict]) => ({
  oid, namespace: 'pg_catalog', name, argumentTypeOids, returnTypeOid, source,
  language: '12', kind: 'f', volatility, strict, securityDefiner: false,
})));

const capturedTypes = frozen<readonly ContextPolicyTypeIdentity[]>([
  { oid: 16, namespace: 'pg_catalog', name: 'bool', kind: 'b', elementTypeOid: 0,
    arrayTypeOid: 1000, baseTypeOid: 0, inputFunctionOid: 1242, outputFunctionOid: 1243,
    receiveFunctionName: 'boolrecv', sendFunctionName: 'boolsend', collationOid: 0 },
  { oid: 25, namespace: 'pg_catalog', name: 'text', kind: 'b', elementTypeOid: 0,
    arrayTypeOid: 1009, baseTypeOid: 0, inputFunctionOid: 46, outputFunctionOid: 47,
    receiveFunctionOid: 2414, sendFunctionOid: 2415, collationOid: 100 },
  { oid: 2950, namespace: 'pg_catalog', name: 'uuid', kind: 'b', elementTypeOid: 0,
    arrayTypeOid: 2951, baseTypeOid: 0, inputFunctionOid: 2952, outputFunctionOid: 2953,
    receiveFunctionOid: 2961, sendFunctionOid: 2962, collationOid: 0 },
  { oid: 2951, namespace: 'pg_catalog', name: '_uuid', kind: 'b', elementTypeOid: 2950,
    arrayTypeOid: 0, baseTypeOid: 0, inputFunctionOid: 750, outputFunctionOid: 751,
    receiveFunctionOid: 2400, sendFunctionOid: 2401, collationOid: 0 },
]);

/* All observed casts touching text/uuid/uuid[], including an empty direct
 * text->uuid/uuid[] subset. No cast function is invoked by catalog inspection. */
const capturedCasts: readonly ContextPolicyCastIdentity[] = frozen(([
  [10109, 25, 2205, 1079, 'i', 'f'], [10125, 25, 1042, 0, 'i', 'b'],
  [10126, 25, 1043, 0, 'i', 'b'], [10127, 1042, 25, 401, 'i', 'f'],
  [10129, 1043, 25, 0, 'i', 'b'], [10131, 18, 25, 946, 'i', 'f'],
  [10134, 19, 25, 406, 'i', 'f'], [10137, 25, 18, 944, 'a', 'f'],
  [10140, 25, 19, 407, 'i', 'f'], [10151, 194, 25, 0, 'i', 'b'],
  [10153, 3361, 25, 0, 'i', 'i'], [10155, 3402, 25, 0, 'i', 'i'],
  [10157, 5017, 25, 0, 'i', 'i'], [10195, 650, 25, 730, 'a', 'f'],
  [10196, 869, 25, 730, 'a', 'f'], [10197, 16, 25, 2971, 'a', 'f'],
  [10198, 142, 25, 0, 'a', 'b'], [10199, 25, 142, 2896, 'e', 'f'],
] as const).map(([oid, sourceTypeOid, targetTypeOid, functionOid, context, method]) => ({
  oid, sourceTypeOid, targetTypeOid, functionOid, context, method,
})));
const capturedCollations = frozen<readonly ContextPolicyCollationIdentity[]>([
  { oid: 100, namespace: 'pg_catalog', name: 'default', provider: 'd', encoding: -1,
    deterministic: true, locale: null, collate: null, ctype: null, rules: null, version: null },
]);
const commonIdentity = frozen({ serverVersionNum: 180006, serverEncoding: 'UTF8', clientEncoding: 'UTF8',
  maxIdentifierLength: 63, databaseCollation: 'en_US.utf8', databaseCtype: 'en_US.utf8',
  databaseLocaleProvider: 'c', databaseLocale: null, databaseIcuRules: null,
  functions, operators, types: capturedTypes, contextFunctions: capturedFunctions,
  casts: capturedCasts, collations: capturedCollations });
const captureSha256 = 'bf7b6ad3e6202865aef2ec4915a7df966948510f1b794f9c32a420c3b7c308b8';
const contextIdentityObservations = frozen<readonly ContextPolicyIdentityObservation[]>([
  { lane: 'alpine186', captureSha256,
    sessionSha256: ['523896472df23cd523225d1f8c33038b36156c605b62de66a58df24f307b0c2e',
      'b62b982f07409da69c370faca4ad4f1f8102f4be837c19c6f66200b8b452bc13'],
    imageDigest: 'sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5',
    identity: { ...commonIdentity,
      serverBuild: 'PostgreSQL 18.6 on aarch64-unknown-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit',
      databaseCollationVersion: null } },
  { lane: 'debian186', captureSha256,
    sessionSha256: ['5a1455f0f3fcda9d958493fb512a5149ed7e8bb5b7aec62f0fc97d61e6227e3f',
      '63113d15ad34f70048b53227382f0434037806053b95e4fc55080a535b12f51a'],
    imageDigest: 'sha256:f1ea2a1a4fb7b68d4836be1fdcb8a6466a89b072158bf9d97663600538c294c5',
    identity: { ...commonIdentity,
      serverBuild: 'PostgreSQL 18.6 (Debian 18.6-1.pgdg12+2) on aarch64-unknown-linux-gnu, compiled by gcc (Debian 12.2.0-14+deb12u1) 12.2.0, 64-bit',
      databaseCollationVersion: '2.36' } },
]);

function sameMultiset<T>(left: readonly T[], right: readonly T[], equal: (a: T, b: T) => boolean): boolean {
  const remaining = [...right];
  for (const item of left) {
    const index = remaining.findIndex(candidate => equal(item, candidate));
    if (index < 0) return false;
    remaining.splice(index, 1);
  }
  return remaining.length === 0;
}
function sameObject<T extends object>(left: T, right: T): boolean {
  const keys = Object.keys(left) as (keyof T)[];
  return keys.length === Object.keys(right).length && keys.every(key => left[key] === right[key]);
}
function sameIdentity(a: ContextPolicyCatalogIdentity, b: ContextPolicyCatalogIdentity): boolean {
  return a.serverBuild === b.serverBuild && a.serverVersionNum === b.serverVersionNum
    && a.serverEncoding === b.serverEncoding && a.clientEncoding === b.clientEncoding
    && a.maxIdentifierLength === b.maxIdentifierLength && a.databaseCollation === b.databaseCollation
    && a.databaseCtype === b.databaseCtype && a.databaseLocaleProvider === b.databaseLocaleProvider
    && a.databaseLocale === b.databaseLocale && a.databaseIcuRules === b.databaseIcuRules
    && a.databaseCollationVersion === b.databaseCollationVersion
    && sameMultiset(a.functions, b.functions, sameObject) && sameMultiset(a.operators, b.operators, sameObject)
    && sameMultiset(a.types, b.types, sameObject) && sameMultiset(a.casts, b.casts, sameObject)
    && a.collations !== undefined && b.collations !== undefined && sameMultiset(a.collations, b.collations, sameObject)
    && sameMultiset(a.contextFunctions, b.contextFunctions, (left, right) => {
      const { argumentTypeOids: l, ...lf } = left, { argumentTypeOids: r, ...rf } = right;
      return sameObject(lf, rf) && l.length === r.length && l.every((oid, index) => oid === r[index]);
    });
}

export function findContextPolicyIdentity(identity: ContextPolicyCatalogIdentity): ContextPolicyIdentityObservation | undefined {
  return contextIdentityObservations.find(observation => sameIdentity(identity, observation.identity));
}
/** Existence of closed observations, never an approval of a caller's identity. */
export function hasContextPolicyIdentityObservations(): boolean { return contextIdentityObservations.length !== 0; }
