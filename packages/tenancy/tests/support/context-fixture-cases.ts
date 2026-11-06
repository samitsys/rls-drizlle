// Independent SQL sources/oracles. NO product imports (in particular no renderer).
export const CONTEXT_DOCTOR_CASES = Object.freeze([
  'baseline', 'wrong-key', 'wrong-column', 'or-true', 'missing-check',
  'extra-permissive', 'rls-off', 'force-off', 'runtime-truncate',
  'metadata-denied', 'shadow-function', 'custom-collation',
] as const);
export type ContextDoctorCase = typeof CONTEXT_DOCTOR_CASES[number];
export function isContextDoctorCase(value: unknown): value is ContextDoctorCase {
  return typeof value === 'string' && CONTEXT_DOCTOR_CASES.some(item => item === value);
}
export const CONTEXT_IDS = Object.freeze({
  organizationA: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  organizationB: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  subjectA: '11111111-1111-4111-8111-111111111111',
  subjectB: '22222222-2222-4222-8222-222222222222',
  accountA: '33333333-3333-4333-8333-333333333333',
  accountB: '44444444-4444-4444-8444-444444444444',
});
export const CONTEXT_KEYS = Object.freeze(['app.account_scope', 'app.organization_text', 'app.tenant_id', 'app.user_id'] as const);
export type ContextOracleStage = 'baseline' | 'after-crud';
export type ContextOracleRow = readonly [string, string, string, string, string, string];
export function contextExpectedRows(run: string, stage: ContextOracleStage): readonly ContextOracleRow[] {
  if (!/^[a-f0-9]{32}$/.test(run) || (stage !== 'baseline' && stage !== 'after-crud')) throw new Error('INVALID_CONTEXT_ORACLE');
  const i = CONTEXT_IDS;
  // Closed seed definition, NOT a SELECT used to construct expected from actual.
  return [
    ['accounts', '1', i.organizationA, i.subjectA, i.accountA, `${run}_account_A`],
    ['accounts', '2', i.organizationB, i.subjectB, i.accountB, `${run}_account_B`],
    ['children', '11', i.organizationA, i.subjectA, i.accountA, `${run}_child_A`],
    ['children', '12', i.organizationB, i.subjectB, i.accountB, `${run}_child_B`],
    ['identities', '1', '', i.subjectA, '', `${run}_identity_A`],
    ['identities', '2', '', i.subjectB, '', `${run}_identity_B`],
    ['organization_text', '1', 'org_A', '', '', `${run}_text_A`],
    ['organization_text', '2', 'org_B', '', '', `${run}_text_B`],
    ['organizations', '1', i.organizationA, '', '', `${run}_${stage === 'after-crud' ? 'updated' : 'organization'}_A`],
    ['organizations', '2', i.organizationB, '', '', `${run}_organization_B`],
  ];
}
export const CONTEXT_ROWS_SQL = `SELECT COALESCE(json_agg(json_build_array(kind,id::text,organization,subject,account,value) ORDER BY kind COLLATE "C",id),'[]') FROM (
 SELECT 'accounts' AS kind,id,organization_id::text AS organization,subject_id::text AS subject,account_id::text AS account,value FROM context_fixture.accounts
 UNION ALL SELECT 'children',id,organization_id::text,subject_id::text,account_id::text,value FROM context_fixture.children
 UNION ALL SELECT 'identities',id,'',user_id::text,'',value FROM context_fixture.identities
 UNION ALL SELECT 'organization_text',id,organization_id,'','',value FROM context_fixture.organization_text
 UNION ALL SELECT 'organizations',id,organization_id::text,'','',value FROM context_fixture.organizations
) AS owned_context_rows;`;

export type CaptureLeaf = 'text' | 'uuid' | 'member';
export interface CaptureColumn { readonly name: string; readonly kind: CaptureLeaf; readonly key: string; }
export interface CaptureSource { readonly name: string; readonly signature: string; readonly columns: readonly CaptureColumn[]; }
const kinds = ['text', 'uuid', 'member'] as const;
const keys = {
  text: ['app.organization_text', 'app.department_id', 'app.project_id'],
  uuid: ['app.tenant_id', 'app.user_id', 'app.organization_id'],
  member: ['app.account_scope', 'app.other_accounts', 'app.third_accounts'],
} as const;
const column = { text: 'organization_id', uuid: 'subject_id', member: 'account_id' } as const;
function source(signature: readonly CaptureLeaf[], index: number): CaptureSource {
  return Object.freeze({ name: `grammar_${index}`, signature: signature.join('+'), columns: Object.freeze(signature.map((kind, position) =>
    Object.freeze({ name: `ctx_${position}_${column[kind]}`, kind, key: keys[kind][position]! }))) });
}
// Exactly 3 single leaves + 9 ordered pairs + 27 ordered triples in ONE batch.
const signatures: CaptureLeaf[][] = [
  ...kinds.map(a => [a]), ...kinds.flatMap(a => kinds.map(b => [a, b])),
  ...kinds.flatMap(a => kinds.flatMap(b => kinds.map(c => [a, b, c]))),
];
export const CONTEXT_CAPTURE_SOURCES: readonly CaptureSource[] = Object.freeze([
  ...signatures.map(source),
  // Slot counterexamples are separate from the 39 grammar signatures.
  Object.freeze({ name: 'organization_text', signature: 'text', columns: Object.freeze([Object.freeze({ name: 'organization_id', kind: 'text', key: 'app.tenant_id' } as const)]) }),
  Object.freeze({ name: 'organization_uuid', signature: 'uuid', columns: Object.freeze([Object.freeze({ name: 'organization_id', kind: 'uuid', key: 'app.organization_id' } as const)]) }),
  Object.freeze({ name: 'quoted_slots', signature: 'text+uuid+member', columns: Object.freeze([
    Object.freeze({ name: 'Organization "ID', kind: 'text', key: 'custom.organization' } as const),
    Object.freeze({ name: 'Subject ID', kind: 'uuid', key: 'custom.subject' } as const),
    Object.freeze({ name: 'Account ID', kind: 'member', key: 'custom.accounts' } as const),
  ]) }),
  Object.freeze({ name: 'keyword_near', signature: 'text', columns: Object.freeze([Object.freeze({ name: 'select_id', kind: 'text', key: 'app.keyword_scope' } as const)]) }),
]);
const quote = (value: string) => `"${value.replaceAll('"', '""')}"`;
// Fixture-owned canonical INPUT SQL only. Its output is NOT expected deparse.
export const CONTEXT_CAPTURE_DDL = CONTEXT_CAPTURE_SOURCES.map(item => {
  const expression = item.columns.map(binding => {
    const setting = `NULLIF(pg_catalog.current_setting('${binding.key}',true),'')`;
    return binding.kind === 'member' ? `${quote(binding.name)} = ANY(${setting}::uuid[])`
      : `${quote(binding.name)} = ${setting}${binding.kind === 'uuid' ? '::uuid' : ''}`;
  }).join(' AND ');
  return `CREATE TABLE context_capture.${quote(item.name)} (${item.columns.map(binding => `${quote(binding.name)} ${binding.kind === 'text' ? 'text' : 'uuid'} NOT NULL`).join(',')});
ALTER TABLE context_capture.${quote(item.name)} ENABLE ROW LEVEL SECURITY;
ALTER TABLE context_capture.${quote(item.name)} FORCE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON context_capture.${quote(item.name)} TO fixture_app;
CREATE POLICY context_isolation ON context_capture.${quote(item.name)} FOR ALL TO fixture_app USING (${expression}) WITH CHECK (${expression});`;
}).join('\n');

export const CONTEXT_CASE_SQL: Readonly<Record<ContextDoctorCase, string>> = Object.freeze({
  baseline: '',
  'wrong-key': `ALTER POLICY context_isolation ON context_fixture.identities USING (user_id=NULLIF(pg_catalog.current_setting('app.wrong_user',true),'')::uuid);`,
  'wrong-column': `ALTER POLICY context_isolation ON context_fixture.accounts USING (organization_id=NULLIF(pg_catalog.current_setting('app.user_id',true),'')::uuid);`,
  'or-true': `ALTER POLICY context_isolation ON context_fixture.accounts USING ((account_id=ANY(NULLIF(pg_catalog.current_setting('app.account_scope',true),'')::uuid[])) OR true);`,
  'missing-check': `DROP POLICY context_isolation ON context_fixture.identities; CREATE POLICY context_isolation ON context_fixture.identities TO fixture_app USING (user_id=NULLIF(pg_catalog.current_setting('app.user_id',true),'')::uuid);`,
  'extra-permissive': 'CREATE POLICY context_extra ON context_fixture.accounts TO fixture_app USING (true) WITH CHECK (true);',
  'rls-off': 'ALTER TABLE context_fixture.identities DISABLE ROW LEVEL SECURITY;',
  'force-off': 'ALTER TABLE context_fixture.identities NO FORCE ROW LEVEL SECURITY;',
  'runtime-truncate': 'GRANT TRUNCATE ON context_fixture.identities TO fixture_app;',
  'metadata-denied': 'REVOKE SELECT ON pg_catalog.pg_depend FROM PUBLIC;',
  'shadow-function': `CREATE SCHEMA context_shadow;
CREATE FUNCTION context_shadow.current_setting(text,boolean) RETURNS text LANGUAGE sql STABLE AS 'SELECT NULL::text';
ALTER POLICY context_isolation ON context_fixture.identities USING (user_id=NULLIF(context_shadow.current_setting('app.user_id',true),'')::uuid);`,
  'custom-collation': `CREATE COLLATION context_fixture.custom (provider=libc,locale='C');
CREATE TABLE context_fixture.custom_collated(organization_id text COLLATE context_fixture.custom NOT NULL);`,
});

// One JSON value per independent READ ONLY session. No row data, arbitrary SQL,
// target expression or application-supplied function enters this allowlist.
export const CONTEXT_CAPTURE_SQL = `BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog;
SELECT json_build_object(
 'backendPid',pg_backend_pid(),'backendStart',(SELECT backend_start FROM pg_stat_activity WHERE pid=pg_backend_pid()),
 'sessionUser',session_user,'currentUser',current_user,
 'role',(SELECT json_build_object('superuser',rolsuper,'bypassRls',rolbypassrls,'createDb',rolcreatedb,'createRole',rolcreaterole,
   'memberships',(SELECT count(*) FROM pg_auth_members WHERE member=r.oid),
    'ownsObjects',(EXISTS(SELECT FROM pg_class WHERE relowner=r.oid) OR EXISTS(SELECT FROM pg_namespace WHERE nspowner=r.oid) OR EXISTS(SELECT FROM pg_database WHERE datdba=r.oid))) FROM pg_roles r WHERE rolname=current_user),
 'settings',json_build_object('version',version(),'serverVersion',current_setting('server_version'),
   'serverVersionNum',current_setting('server_version_num'),'encoding',current_setting('server_encoding'),
    'maxIdentifierLength',current_setting('max_identifier_length'),'lcCollate',(SELECT datcollate FROM pg_database WHERE datname=current_database()),
    'lcCtype',(SELECT datctype FROM pg_database WHERE datname=current_database()),'searchPath',current_setting('search_path'),
   'readOnly',current_setting('transaction_read_only'),'isolation',current_setting('transaction_isolation')),
 'database',(SELECT to_jsonb(d)-'datacl' FROM pg_database d WHERE datname=current_database()),
 'catalogClasses',(SELECT json_agg(json_build_object('oid',c.oid,'name',c.relname) ORDER BY c.oid) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='pg_catalog' AND c.relname IN ('pg_policy','pg_class','pg_proc','pg_operator','pg_type','pg_collation','pg_cast','pg_authid')),
 'collations',(SELECT json_agg(to_jsonb(c) ORDER BY c.oid) FROM pg_collation c JOIN pg_namespace n ON n.oid=c.collnamespace WHERE n.nspname='pg_catalog' AND c.collname IN ('default','C','POSIX','ucs_basic','unicode')),
 'functions',(SELECT json_agg(json_build_object('oid',p.oid,'namespace',n.nspname,'name',p.proname,'argTypes',p.proargtypes::text,
   'returnType',p.prorettype,'language',p.prolang,'kind',p.prokind,'volatility',p.provolatile,'securityDefiner',p.prosecdef,
   'strict',p.proisstrict,'source',p.prosrc,'binary',p.probin) ORDER BY p.oid)
   FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='pg_catalog' AND p.proname IN
   ('current_setting','set_config','pg_get_expr','quote_ident','texteq','uuid_eq','textin','textout','textrecv','textsend',
    'uuid_in','uuid_out','uuid_recv','uuid_send','array_in','array_out','array_recv','array_send','array_eq','boolin','boolout')),
 'types',(SELECT json_agg(to_jsonb(t) ORDER BY t.oid) FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace WHERE n.nspname='pg_catalog' AND t.typname IN ('text','uuid','_uuid','bool','int4','oid','pg_node_tree')),
 'operators',(SELECT json_agg(to_jsonb(o) ORDER BY o.oid) FROM pg_operator o JOIN pg_namespace n ON n.oid=o.oprnamespace WHERE n.nspname='pg_catalog' AND o.oprname='=' AND o.oprleft IN ('text'::regtype,'uuid'::regtype)),
 'casts',(SELECT COALESCE(json_agg(to_jsonb(c) ORDER BY c.oid),'[]') FROM pg_cast c WHERE c.castsource IN ('text'::regtype,'uuid'::regtype,'uuid[]'::regtype) OR c.casttarget IN ('text'::regtype,'uuid'::regtype,'uuid[]'::regtype)),
 'keywords',(SELECT json_agg(json_build_object('word',word,'category',catcode) ORDER BY word) FROM pg_get_keywords()),
 'quotes',(SELECT json_agg(json_build_object('name',attname,'quoted',quote_ident(attname)) ORDER BY attname) FROM
   (SELECT DISTINCT attname FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='context_capture' AND a.attnum>0 AND NOT a.attisdropped) names),
 'policies',(SELECT json_agg(json_build_object('oid',p.oid,'relationOid',c.oid,'schema',n.nspname,'table',c.relname,
   'name',p.polname,'command',p.polcmd,'permissive',p.polpermissive,'roles',p.polroles,
   'owner',c.relowner,'rls',c.relrowsecurity,'force',c.relforcerowsecurity,
   'using',pg_get_expr(p.polqual,p.polrelid),'withCheck',pg_get_expr(p.polwithcheck,p.polrelid),
   'columns',(SELECT json_agg(json_build_object('name',a.attname,'attnum',a.attnum,'typeOid',a.atttypid,'typeMod',a.atttypmod,'notNull',a.attnotnull,'collationOid',a.attcollation) ORDER BY a.attnum) FROM pg_attribute a WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
   'dependencies',(SELECT COALESCE(json_agg(json_build_object('classId',d.classid,'objectId',d.objid,'objectSubId',d.objsubid,
     'refClassId',d.refclassid,'refObjectId',d.refobjid,'refObjectSubId',d.refobjsubid,'type',d.deptype) ORDER BY d.classid,d.objid,d.objsubid,d.refclassid,d.refobjid,d.refobjsubid,d.deptype),'[]')
     FROM pg_depend d WHERE d.classid='pg_policy'::regclass AND d.objid=p.oid)) ORDER BY n.nspname,c.relname,p.oid)
   FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN ('context_fixture','context_capture'))
);
ROLLBACK;`;
