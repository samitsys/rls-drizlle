import { policyDeparseEligibility, recognizePolicyProfile } from './policy-profile.js';
import type { PolicyDeparseInput, PolicyDependency, PolicyMetadata, PolicyProfileResult } from './policy-profile.js';
import { contextPolicyDeparseEligibility, recognizeContextPolicyProfile } from './context-policy-profile.js';
import type { ContextPolicyDeparseInput } from './context-policy-profile.js';

/* Fixed metadata queries only. Every caller-provided name/OID is a separate bind.
 * No business reads, regclass constructed from input, policy evaluation or SQL DDL. */
const queries = {
  session: `SELECT pg_catalog.current_setting('server_version_num') AS version,
    pg_catalog.current_setting('server_encoding') AS encoding,
    pg_catalog.current_setting('client_encoding') AS client_encoding,
    pg_catalog.current_setting('max_identifier_length') AS identifier_limit,
    pg_catalog.current_setting('transaction_read_only') AS readonly,
    pg_catalog.current_setting('transaction_isolation') AS isolation,
    pg_catalog.version() AS build, d.datcollate::text AS database_collation, d.datctype::text AS database_ctype,
    CURRENT_USER::text AS current_role, SESSION_USER::text AS session_role,
    r.oid::text AS role_oid, r.rolcanlogin AS login, r.rolsuper AS superuser,
    r.rolbypassrls AS bypass, r.rolcreaterole AS create_role,
    r.rolcreatedb AS create_db, r.rolreplication AS replication,
    d.datdba::text AS database_owner,
    ('pg_catalog.text'::pg_catalog.regtype)::oid::text AS text_oid,
    ('pg_catalog.uuid'::pg_catalog.regtype)::oid::text AS uuid_oid
    FROM pg_catalog.pg_database d
    LEFT JOIN pg_catalog.pg_roles r ON r.rolname = $1::text
    WHERE d.datname = pg_catalog.current_database()`,
  schemas: `SELECT n.oid::text AS oid, n.nspname::text AS name, n.nspowner::text AS owner,
    pg_catalog.has_schema_privilege($2::oid,n.oid,'USAGE') AS usage
    FROM pg_catalog.pg_namespace n WHERE n.nspname = ANY($1::text[]) ORDER BY n.oid`,
  memberships: `SELECT m.roleid::text AS oid, m.admin_option AS admin,
    pg_catalog.pg_has_role($1::oid,m.roleid,'USAGE') AS inherited,
    pg_catalog.pg_has_role($1::oid,m.roleid,'SET') AS settable,
    r.rolsuper AS superuser, r.rolbypassrls AS bypass, r.rolcreaterole AS create_role,
    r.rolcreatedb AS create_db, r.rolreplication AS replication
    FROM pg_catalog.pg_auth_members m JOIN pg_catalog.pg_roles r ON r.oid=m.roleid
    WHERE m.member=$1::oid ORDER BY m.roleid`,
  relations: `SELECT c.oid::text AS oid, n.nspname::text AS schema, c.relname::text AS name,
    c.relkind::text AS kind, c.relpersistence::text AS persistence,
    c.relowner::text AS owner, c.relrowsecurity AS rls, c.relforcerowsecurity AS force,
    c.relispartition AS partition,
    EXISTS(SELECT 1 FROM pg_catalog.pg_inherits i WHERE i.inhrelid=c.oid OR i.inhparent=c.oid) AS inheritance
    FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname=ANY($1::text[]) AND c.relkind IN ('r','p','v','m','f') ORDER BY c.oid`,
  column: `SELECT a.attnum::int AS number, a.atttypid::text AS type_oid,
    t.typname::text AS type_name, tn.nspname::text AS type_namespace, t.typtype::text AS type_kind,
    a.attnotnull AS not_null, a.attcollation::text AS collation_oid,
    co.collname::text AS collation_name, cn.nspname::text AS collation_namespace,
    co.collisdeterministic AS deterministic
    FROM pg_catalog.pg_attribute a JOIN pg_catalog.pg_type t ON t.oid=a.atttypid
    JOIN pg_catalog.pg_namespace tn ON tn.oid=t.typnamespace
    LEFT JOIN pg_catalog.pg_collation co ON co.oid=a.attcollation
    LEFT JOIN pg_catalog.pg_namespace cn ON cn.oid=co.collnamespace
    WHERE a.attrelid=$1::oid AND a.attname=$2::text AND a.attnum>0 AND NOT a.attisdropped`,
  grants: `SELECT pg_catalog.has_table_privilege($1::oid,$2::oid,'TRUNCATE') AS truncate,
    pg_catalog.has_table_privilege($1::oid,$2::oid,'SELECT') AS select_table,
    pg_catalog.has_table_privilege($1::oid,$2::oid,'INSERT') AS insert_table,
    pg_catalog.has_table_privilege($1::oid,$2::oid,'UPDATE') AS update_table,
    pg_catalog.has_table_privilege($1::oid,$2::oid,'DELETE') AS delete_table,
    pg_catalog.has_any_column_privilege($1::oid,$2::oid,'SELECT') AS select_column,
    pg_catalog.has_any_column_privilege($1::oid,$2::oid,'INSERT') AS insert_column,
    pg_catalog.has_any_column_privilege($1::oid,$2::oid,'UPDATE') AS update_column`,
  policies: `SELECT p.oid::text AS oid, p.polcmd::text AS command, p.polpermissive AS permissive,
    p.polroles::oid[]::text[] AS roles,
    p.polqual IS NOT NULL AS using_present, p.polwithcheck IS NOT NULL AS check_present
    FROM pg_catalog.pg_policy p WHERE p.polrelid=$1::oid ORDER BY p.oid`,
  dependencies: `SELECT CASE d.refclassid
    WHEN 'pg_catalog.pg_class'::pg_catalog.regclass THEN 'pg_class'
    WHEN 'pg_catalog.pg_proc'::pg_catalog.regclass THEN 'pg_proc'
    WHEN 'pg_catalog.pg_operator'::pg_catalog.regclass THEN 'pg_operator'
    WHEN 'pg_catalog.pg_type'::pg_catalog.regclass THEN 'pg_type'
    WHEN 'pg_catalog.pg_collation'::pg_catalog.regclass THEN 'pg_collation'
    ELSE 'unknown' END AS class_name, d.refobjid::text AS oid,
    d.refobjsubid::int AS sub_id,
    COALESCE(pn.nspname,onsp.nspname,tn.nspname,cn.nspname)::text AS namespace,
    COALESCE(p.proname,o.oprname,t.typname,co.collname,c.relname)::text AS name,
    impln.nspname::text AS implementation_namespace
    FROM pg_catalog.pg_depend d
     LEFT JOIN pg_catalog.pg_class rc ON rc.oid=d.refclassid
    LEFT JOIN pg_catalog.pg_proc p ON rc.relname='pg_proc' AND p.oid=d.refobjid
    LEFT JOIN pg_catalog.pg_namespace pn ON pn.oid=p.pronamespace
    LEFT JOIN pg_catalog.pg_operator o ON rc.relname='pg_operator' AND o.oid=d.refobjid
    LEFT JOIN pg_catalog.pg_namespace onsp ON onsp.oid=o.oprnamespace
    LEFT JOIN pg_catalog.pg_proc impl ON impl.oid=o.oprcode
    LEFT JOIN pg_catalog.pg_namespace impln ON impln.oid=impl.pronamespace
    LEFT JOIN pg_catalog.pg_type t ON rc.relname='pg_type' AND t.oid=d.refobjid
    LEFT JOIN pg_catalog.pg_namespace tn ON tn.oid=t.typnamespace
    LEFT JOIN pg_catalog.pg_collation co ON rc.relname='pg_collation' AND co.oid=d.refobjid
    LEFT JOIN pg_catalog.pg_namespace cn ON cn.oid=co.collnamespace
    LEFT JOIN pg_catalog.pg_class c ON rc.relname='pg_class' AND c.oid=d.refobjid
    WHERE d.classid='pg_catalog.pg_policy'::pg_catalog.regclass AND d.objid=$1::oid
    ORDER BY d.refclassid,d.refobjid,d.refobjsubid`,
  profileFunctions: `SELECT p.oid::text AS oid, n.nspname::text AS namespace, p.proname::text AS name,
    pg_catalog.pg_get_function_identity_arguments(p.oid) AS arguments, p.prorettype::text AS return_type
    FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
    WHERE p.oid IN (67,2077,2956,3294) ORDER BY p.oid`,
  profileOperators: `SELECT o.oid::text AS oid, n.nspname::text AS namespace, o.oprname::text AS name,
    o.oprleft::text AS left_type, o.oprright::text AS right_type, o.oprcode::oid::text AS implementation
    FROM pg_catalog.pg_operator o JOIN pg_catalog.pg_namespace n ON n.oid=o.oprnamespace
    WHERE o.oid IN (98,2972) ORDER BY o.oid`,
  contextSession: `SELECT d.datlocprovider::text AS locale_provider, d.datlocale::text AS locale,
    d.daticurules::text AS icu_rules, d.datcollversion::text AS collation_version
    FROM pg_catalog.pg_database d WHERE d.datname=pg_catalog.current_database()`,
  activeSession: `SELECT pg_catalog.current_setting('search_path') AS search_path`,
  contextTypes: `SELECT t.oid::text AS oid, n.nspname::text AS namespace, t.typname::text AS name,
    t.typtype::text AS kind, t.typelem::text AS element_type, t.typarray::text AS array_type,
    t.typbasetype::text AS base_type, t.typinput::oid::text AS input_function,
    t.typoutput::oid::text AS output_function, t.typreceive::oid::text AS receive_function,
    t.typsend::oid::text AS send_function, t.typcollation::text AS collation_oid,
    t.typreceive::text AS receive_name, t.typsend::text AS send_name
    FROM pg_catalog.pg_type t JOIN pg_catalog.pg_namespace n ON n.oid=t.typnamespace
    WHERE n.nspname='pg_catalog' AND t.typname IN ('bool','text','uuid','_uuid') ORDER BY t.oid`,
  contextFunctions: `SELECT p.oid::text AS oid, n.nspname::text AS namespace, p.proname::text AS name,
    p.proargtypes::oid[]::text[] AS argument_types, p.prorettype::text AS return_type,
    p.prolang::text AS language, p.prosrc::text AS source, p.prokind::text AS kind,
    p.provolatile::text AS volatility, p.proisstrict AS strict, p.prosecdef AS security_definer
    FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname='pg_catalog' AND p.proname IN
      ('current_setting','set_config','pg_get_expr','quote_ident','texteq','uuid_eq',
       'textin','textout','textrecv','textsend','uuid_in','uuid_out','uuid_recv','uuid_send',
       'array_in','array_out','array_recv','array_send','array_eq','boolin','boolout')
    ORDER BY p.oid`,
  contextCasts: `SELECT c.oid::text AS oid, c.castsource::text AS source_type,
    c.casttarget::text AS target_type, c.castfunc::text AS function_oid,
    c.castcontext::text AS context, c.castmethod::text AS method
    FROM pg_catalog.pg_cast c WHERE c.castsource IN (25,2950,2951)
    OR c.casttarget IN (25,2950,2951) ORDER BY c.oid`,
  contextCollations: `SELECT c.oid::text AS oid, n.nspname::text AS namespace,
    c.collname::text AS name, c.collprovider::text AS provider, c.collencoding::text AS encoding,
    c.collisdeterministic AS deterministic, c.colllocale::text AS locale,
    c.collcollate::text AS collate, c.collctype::text AS ctype, c.collicurules::text AS rules,
    c.collversion::text AS version FROM pg_catalog.pg_collation c
    JOIN pg_catalog.pg_namespace n ON n.oid=c.collnamespace
    WHERE n.nspname='pg_catalog' AND c.collname='default' ORDER BY c.oid`,
  readEligibility: `SELECT c.oid::text AS oid, n.nspname::text AS schema, c.relname::text AS name,
    c.relkind::text AS kind, c.relpersistence::text AS persistence, c.relispartition AS partition,
    c.relam::text AS am_oid, am.amname::text AS method, am.amhandler::oid::text AS handler,
    EXISTS(SELECT 1 FROM pg_catalog.pg_inherits x WHERE x.inhrelid=c.oid OR x.inhparent=c.oid) AS inheritance,
    EXISTS(SELECT 1 FROM pg_catalog.pg_attribute a JOIN pg_catalog.pg_type t ON t.oid=a.atttypid
      JOIN pg_catalog.pg_namespace tn ON tn.oid=t.typnamespace
      LEFT JOIN pg_catalog.pg_collation co ON co.oid=a.attcollation
      WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped AND
        (a.attgenerated<>'' OR tn.nspname<>'pg_catalog' OR t.typtype<>'b' OR a.atttypid>=16384
         OR (a.attcollation<>0 AND (a.attcollation<>100 OR co.collname<>'default' OR NOT co.collisdeterministic)))) AS unsafe_columns,
    hp.pronamespace::oid::text AS handler_namespace, hp.prolang::text AS handler_language,
    hp.prosrc::text AS handler_source, hp.prosecdef AS handler_definer
    FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
    LEFT JOIN pg_catalog.pg_am am ON am.oid=c.relam LEFT JOIN pg_catalog.pg_proc hp ON hp.oid=am.amhandler
    WHERE n.nspname=ANY($1::text[]) AND c.relkind IN ('r','p','v','m','f') ORDER BY c.oid`,
  indexes: `SELECT i.indrelid::text AS relation_oid, i.indexrelid::text AS index_oid,
    i.indisvalid AS valid, i.indisready AS ready, i.indislive AS live, i.indnkeyatts::int AS key_count,
    i.indkey::smallint[]::int[] AS columns, i.indpred IS NOT NULL AS partial, i.indexprs IS NOT NULL AS expression,
    am.oid::text AS am_oid, am.amname::text AS method,
    (am.oid=403 AND am.amhandler=330::oid AND hp.pronamespace='pg_catalog'::pg_catalog.regnamespace
      AND hp.prolang=12::oid AND hp.prosrc='bthandler' AND NOT hp.prosecdef
      AND NOT EXISTS(SELECT 1 FROM pg_catalog.unnest(i.indclass::oid[]) AS cl(oid)
        LEFT JOIN pg_catalog.pg_opclass oc ON oc.oid=cl.oid
        LEFT JOIN pg_catalog.pg_namespace ns ON ns.oid=oc.opcnamespace
        LEFT JOIN pg_catalog.pg_opfamily fam ON fam.oid=oc.opcfamily
        LEFT JOIN pg_catalog.pg_namespace fn ON fn.oid=fam.opfnamespace
        WHERE oc.oid IS NULL OR oc.oid>=16384 OR ns.nspname<>'pg_catalog' OR oc.opcmethod<>403
          OR fam.oid IS NULL OR fam.oid>=16384 OR fn.nspname<>'pg_catalog' OR fam.opfmethod<>403
          OR EXISTS(SELECT 1 FROM pg_catalog.pg_amproc ap LEFT JOIN pg_catalog.pg_proc p ON p.oid=ap.amproc
            WHERE ap.amprocfamily=fam.oid AND (p.oid IS NULL OR p.oid>=16384
              OR p.pronamespace<>'pg_catalog'::pg_catalog.regnamespace OR p.prolang<>12::oid OR p.prosecdef))
          OR EXISTS(SELECT 1 FROM pg_catalog.pg_amop ao LEFT JOIN pg_catalog.pg_operator op ON op.oid=ao.amopopr
            LEFT JOIN pg_catalog.pg_proc p ON p.oid=op.oprcode WHERE ao.amopfamily=fam.oid
              AND (op.oid IS NULL OR op.oid>=16384 OR op.oprnamespace<>'pg_catalog'::pg_catalog.regnamespace
                OR p.oid IS NULL OR p.oid>=16384 OR p.pronamespace<>'pg_catalog'::pg_catalog.regnamespace OR p.prolang<>12::oid OR p.prosecdef)))
      AND NOT EXISTS(SELECT 1 FROM pg_catalog.unnest(i.indcollation::oid[]) AS col(oid)
        WHERE col.oid NOT IN (0,100))) AS builtin_safe
    FROM pg_catalog.pg_index i JOIN pg_catalog.pg_class ic ON ic.oid=i.indexrelid
    JOIN pg_catalog.pg_am am ON am.oid=ic.relam LEFT JOIN pg_catalog.pg_proc hp ON hp.oid=am.amhandler
    WHERE i.indrelid=ANY($1::oid[]) ORDER BY i.indexrelid LIMIT 4097`,
} as const;

// Deliberately NOT a CatalogQuery: only catalogPolicies can reach this after its
// metadata gate. Same client/transaction, both relation and policy OIDs bound.
const policyExpressions = `SELECT p.oid::text AS oid,
  pg_catalog.pg_get_expr(p.polqual,p.polrelid,false) AS using_expression,
  pg_catalog.pg_get_expr(p.polwithcheck,p.polrelid,false) AS check_expression
  FROM pg_catalog.pg_policy p WHERE p.polrelid=$1::oid AND p.oid=$2::oid`;

export type CatalogRow = Record<string, unknown>;
export type CatalogQuery = keyof typeof queries;
export interface CatalogConnection {
  query(config: { text: string; values: unknown[] }): Promise<{ rows: CatalogRow[] }>;
}

/** Metadata shape failure, not a driver error; never retains returned values. */
export class CatalogMetadataError extends Error {
  constructor() { super('CATALOG_METADATA_INCOMPLETE'); }
}

export async function catalogRows(client: CatalogConnection, query: CatalogQuery, values: unknown[]): Promise<CatalogRow[]> {
  const result = await client.query({ text: queries[query], values });
  return result.rows;
}

export function text(row: CatalogRow, key: string): string {
  const value = row[key];
  if (typeof value !== 'string') throw new CatalogMetadataError();
  return value;
}

export function nullableText(row: CatalogRow, key: string): string | null {
  return row[key] === null ? null : text(row, key);
}

export function integer(row: CatalogRow, key: string): number {
  const value = row[key];
  if ((typeof value !== 'string' || !/^[0-9]+$/.test(value)) && typeof value !== 'number') {
    throw new CatalogMetadataError();
  }
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 0) throw new CatalogMetadataError();
  return number;
}

export function boolean(row: CatalogRow, key: string): boolean {
  const value = row[key];
  if (typeof value !== 'boolean') throw new CatalogMetadataError();
  return value;
}

export function single(rows: readonly CatalogRow[]): CatalogRow {
  const row = rows[0];
  if (rows.length !== 1 || row === undefined) throw new CatalogMetadataError();
  return row;
}

export interface CatalogPolicyResult {
  readonly policyCount: number;
  readonly decision: PolicyProfileResult;
}
export function catalogPolicies(client: CatalogConnection, relationOid: number,
  guard: () => void, context?: Omit<PolicyDeparseInput, 'policies'>): Promise<CatalogPolicyResult>;
export function catalogPolicies(client: CatalogConnection, relationOid: number,
  guard: () => void, context: Omit<ContextPolicyDeparseInput, 'policies'>): Promise<CatalogPolicyResult>;
export async function catalogPolicies(client: CatalogConnection, relationOid: number,
  guard: () => void, context?: Omit<PolicyDeparseInput, 'policies'>
    | Omit<ContextPolicyDeparseInput, 'policies'>): Promise<CatalogPolicyResult> {
  guard();
  const rows = await catalogRows(client, 'policies', [relationOid]);
  const policies: PolicyMetadata[] = [];
  for (const row of rows) {
    guard();
    const oid = integer(row, 'oid');
    const roles: unknown = row.roles;
    if (!Array.isArray(roles)) throw new CatalogMetadataError();
    const roleOids = roles.map((value: unknown) => integer({ value }, 'value'));
    const dependencies: PolicyDependency[] = (await catalogRows(client, 'dependencies', [oid])).map(dependency => ({
      className: text(dependency, 'class_name'), objectOid: integer(dependency, 'oid'),
      subId: integer(dependency, 'sub_id'), namespace: nullableText(dependency, 'namespace'),
      name: nullableText(dependency, 'name'), implementationNamespace: nullableText(dependency, 'implementation_namespace'),
    }));
    policies.push({ oid, command: text(row, 'command'), permissive: boolean(row, 'permissive'), roleOids,
      usingPresent: boolean(row, 'using_present'), checkPresent: boolean(row, 'check_present'), dependencies });
  }
  guard();
  if (context === undefined) return { policyCount: policies.length,
    decision: { status: 'inconclusive', reason: 'POLICY_OBSERVATION_MISSING' } };
  if (context.relationOid !== relationOid) throw new CatalogMetadataError();
  const gate = 'bindings' in context ? contextPolicyDeparseEligibility({ ...context, policies })
    : policyDeparseEligibility({ ...context, policies });
  if (gate.status !== 'eligible') return { policyCount: policies.length, decision: gate };
  const policy = policies[0];
  if (policy === undefined) throw new CatalogMetadataError();
  guard();
  const expression = single((await client.query({ text: policyExpressions, values: [relationOid, policy.oid] })).rows);
  guard();
  if (integer(expression, 'oid') !== policy.oid) throw new CatalogMetadataError();
  const observed = [{ ...policy,
    usingExpression: nullableText(expression, 'using_expression'), checkExpression: nullableText(expression, 'check_expression'),
  }];
  return { policyCount: policies.length, decision: 'bindings' in context
    ? recognizeContextPolicyProfile({ ...context, policies: observed })
    : recognizePolicyProfile({ ...context, policies: observed }) };
}
