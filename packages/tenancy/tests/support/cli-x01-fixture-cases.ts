// Private, independently authored X01 inputs/oracles. No renderer/product imports.
import { createHash } from 'node:crypto';
import { createConnection, createServer } from 'node:net';
import type { Socket } from 'node:net';
import type { PrivateEndpoint } from './postgres-harness.js';

export type CliX01Version = 1 | 2;
const ids = Object.freeze({ a: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', b: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  sa: '11111111-1111-4111-8111-111111111111', sb: '22222222-2222-4222-8222-222222222222',
  aa: '33333333-3333-4333-8333-333333333333', ab: '44444444-4444-4444-8444-444444444444' });
export function cliX01Inventory(version: CliX01Version): Record<string, unknown> {
  if (version === 1) return { version: 1, settingKey: 'app.tenant_id', tenantIdType: 'text', runtimeRole: 'fixture_app',
    schemas: ['x01_v1'], emptyIntent: false, tables: [{ schema: 'x01_v1', name: 'records', scope: 'tenant',
      tenantColumn: 'tenant_id', tenantColumnType: 'text', requireNotNull: true, forceRls: true, policyProfile: 'pg18-rls-v1' }] };
  const predicate = { op: 'allOf', terms: [{ op: 'eq', binding: 'organization' },
    { op: 'eq', binding: 'subject' }, { op: 'memberOf', binding: 'accounts' }] };
  return { version: 2, dimensions: { organization: { settingKey: 'app.tenant_id', type: 'uuid' },
    subject: { settingKey: 'app.user_id', type: 'uuid' }, accounts: { settingKey: 'app.account_scope', type: 'uuid[]' } },
  runtimeRole: 'fixture_app', schemas: ['x01_v2'], emptyIntent: false,
  tables: [{ schema: 'x01_v2', name: 'records', scope: 'protected', forceRls: true, bindings: {
    organization: { dimension: 'organization', column: 'organization_id', columnType: 'uuid', requireNotNull: true },
    subject: { dimension: 'subject', column: 'subject_id', columnType: 'uuid', requireNotNull: true },
    accounts: { dimension: 'accounts', column: 'account_id', columnType: 'uuid', requireNotNull: true } },
  policy: { profile: 'pg18-context-v2', command: 'all', mode: 'permissive', roles: ['fixture_app'], using: predicate, withCheck: predicate } }] };
}
export function cliX01ProbePlan(version: CliX01Version): Record<string, unknown> {
  const a = version === 1 ? ['x01-tenant-A'] : [ids.a, ids.sa, ids.aa];
  const b = version === 1 ? ['x01-tenant-B'] : [ids.b, ids.sb, ids.ab];
  return { version: 1, cases: [{ tableIndex: 0,
    contextA: version === 1 ? { tenant: a[0] } : { organization: ids.a, subject: ids.sa, accounts: [ids.aa] },
    contextB: version === 1 ? { tenant: b[0] } : { organization: ids.b, subject: ids.sb, accounts: [ids.ab] },
    expectedA: [a, [...a]], expectedB: [b, [...b]] }] };
}
export const CLI_X01_PRIVATE_CANARIES = Object.freeze(['x01-tenant-A', 'x01-tenant-B', ...Object.values(ids),
  'fixture_app', 'x01_v1', 'x01_v2', 'x01_private', 'app.tenant_id', 'app.user_id', 'app.account_scope',
  'x01-function-executed-private', 'x01-private-sql-error', 'x01-private-password', 'x01-private-principal']);

export const CLI_X01_CASES = Object.freeze(['baseline', 'preexisting-text', 'preexisting-array', 'policy-function', 'extra-policy',
  'dependency-denied', 'domain', 'generated', 'heap-am', 'index-leading', 'index-include', 'index-partial', 'index-expression',
  'index-custom-am', 'index-custom-opclass', 'index-invalid', 'index-not-ready', 'index-not-live', 'index-limit', 'index-overflow',
  'rls-off', 'missing-row', 'setup-failure'] as const);
export type CliX01Case = typeof CLI_X01_CASES[number];
export function isCliX01Case(value: unknown): value is CliX01Case {
  return typeof value === 'string' && CLI_X01_CASES.some(item => item === value);
}
// Every statement affects only this harness' newly owned objects. Even catalog
// counterexamples use relation OIDs selected from the fixed private namespace.
export const CLI_X01_CASE_SQL: Readonly<Record<CliX01Case, string>> = Object.freeze({
  baseline: '',
  'preexisting-text': `ALTER ROLE fixture_app SET app.tenant_id='x01-tenant-A';`,
  'preexisting-array': `ALTER ROLE fixture_app SET app.account_scope='{}';`,
  'policy-function': `ALTER POLICY __POLICY__ ON x01_v1.records USING (tenant_id=x01_private.trap(NULLIF(current_setting('app.tenant_id',true),'')));`,
  'extra-policy': `CREATE POLICY x01_extra ON x01_v1.records TO fixture_app USING (x01_private.trap(tenant_id) IS NOT NULL);`,
  'dependency-denied': `REVOKE SELECT ON pg_catalog.pg_depend FROM PUBLIC;`,
  domain: `CREATE DOMAIN x01_private.tenant_domain AS text; ALTER TABLE x01_v1.records ALTER COLUMN value TYPE x01_private.tenant_domain;`,
  generated: `ALTER TABLE x01_v1.records RENAME COLUMN tenant_id TO tenant_source;
    ALTER TABLE x01_v1.records ADD COLUMN tenant_id text GENERATED ALWAYS AS (x01_private.trap(tenant_source)) STORED NOT NULL;
    ALTER POLICY __POLICY__ ON x01_v1.records USING (tenant_id=NULLIF(current_setting('app.tenant_id',true),'')) WITH CHECK (tenant_id=NULLIF(current_setting('app.tenant_id',true),''));`,
  'heap-am': `CREATE ACCESS METHOD x01_heap TYPE TABLE HANDLER pg_catalog.heap_tableam_handler; ALTER TABLE x01_v1.records SET ACCESS METHOD x01_heap;`,
  'index-leading': `CREATE INDEX x01_leading ON x01_v1.records(tenant_id);`,
  'index-include': `CREATE INDEX x01_included ON x01_v1.records(id) INCLUDE(tenant_id);`,
  'index-partial': `CREATE INDEX x01_partial ON x01_v1.records(tenant_id) WHERE id>0;`,
  'index-expression': `CREATE INDEX x01_expression ON x01_v1.records(x01_private.trap(tenant_id));`,
  'index-custom-am': `CREATE ACCESS METHOD x01_btree TYPE INDEX HANDLER pg_catalog.bthandler;
    CREATE OPERATOR CLASS x01_private.text_ops FOR TYPE text USING x01_btree AS OPERATOR 1 pg_catalog.<(text,text), OPERATOR 2 pg_catalog.<=(text,text), OPERATOR 3 pg_catalog.=(text,text), OPERATOR 4 pg_catalog.>=(text,text), OPERATOR 5 pg_catalog.>(text,text), FUNCTION 1 pg_catalog.bttextcmp(text,text);
    CREATE INDEX x01_custom ON x01_v1.records USING x01_btree(tenant_id x01_private.text_ops);`,
  'index-custom-opclass': `CREATE OPERATOR CLASS x01_private.text_ops FOR TYPE text USING btree AS OPERATOR 1 pg_catalog.<(text,text), OPERATOR 2 pg_catalog.<=(text,text), OPERATOR 3 pg_catalog.=(text,text), OPERATOR 4 pg_catalog.>=(text,text), OPERATOR 5 pg_catalog.>(text,text), FUNCTION 1 pg_catalog.bttextcmp(text,text); CREATE INDEX x01_opclass ON x01_v1.records(tenant_id x01_private.text_ops);`,
  'index-invalid': `CREATE INDEX x01_invalid ON x01_v1.records(tenant_id); UPDATE pg_catalog.pg_index SET indisvalid=false WHERE indexrelid='x01_v1.x01_invalid'::regclass;`,
  'index-not-ready': `CREATE INDEX x01_not_ready ON x01_v1.records(tenant_id); UPDATE pg_catalog.pg_index SET indisready=false,indisvalid=false WHERE indexrelid='x01_v1.x01_not_ready'::regclass;`,
  'index-not-live': `CREATE INDEX x01_not_live ON x01_v1.records(tenant_id); UPDATE pg_catalog.pg_index SET indislive=false,indisready=false,indisvalid=false WHERE indexrelid='x01_v1.x01_not_live'::regclass;`,
  'index-limit': `DO $$ BEGIN FOR i IN 1..4096 LOOP EXECUTE format('CREATE INDEX x01_limit_%s ON x01_v1.records(tenant_id)',i); END LOOP; END $$;`,
  'index-overflow': `DO $$ BEGIN FOR i IN 1..4097 LOOP EXECUTE format('CREATE INDEX x01_limit_%s ON x01_v1.records(tenant_id)',i); END LOOP; END $$;`,
  'rls-off': `ALTER TABLE x01_v1.records DISABLE ROW LEVEL SECURITY;`,
  'missing-row': `DELETE FROM x01_v1.records WHERE id=2;`,
  'setup-failure': `SELECT 1/0;`,
});

export function cliX01PolicyName(version: CliX01Version): string {
  // The array's canonical encoding has no object keys; independent of renderer.
  return `rls_x01_${createHash('sha256').update(JSON.stringify([`x01_v${version}`, 'records'], null, 2) + '\n').digest('hex').slice(0, 24)}`;
}
function securityTokens(sql: string): string[] {
  // Complete closed-token comparison, not validation of arbitrary SQL. Header
  // line comments/whitespace are immaterial; every other byte must tokenize.
  const tokens: string[] = [];
  let offset = 0;
  const pattern = /\s+|--[^\r\n]*(?:\r?\n|$)|"(?:[^"]|"")*"|'(?:[^']|'')*'|[A-Za-z_][A-Za-z_0-9]*|::|[().,;=]|\[|\]/y;
  while (offset < sql.length) {
    pattern.lastIndex = offset;
    const match = pattern.exec(sql);
    if (!match) throw new Error('X01_GENERATED_SQL_NOT_CLOSED');
    offset = pattern.lastIndex;
    if (!/^\s|^--/.test(match[0])) tokens.push(/^[A-Za-z_]/.test(match[0]) ? match[0].toUpperCase() : match[0]);
  }
  return tokens;
}
export function cliX01SecuritySql(version: CliX01Version): string {
  const table = `"x01_v${version}"."records"`;
  const setting = (key: string, cast = '') => `NULLIF(pg_catalog.current_setting('${key}'::pg_catalog.text,true),''::pg_catalog.text)${cast}`;
  const columns = version === 1 ? ['tenant_id'] : ['organization_id', 'subject_id', 'account_id'];
  const expression = version === 1 ? `"tenant_id" OPERATOR(pg_catalog.=) ${setting('app.tenant_id')}`
    : `"organization_id" OPERATOR(pg_catalog.=) ${setting('app.tenant_id', '::pg_catalog.uuid')} AND "subject_id" OPERATOR(pg_catalog.=) ${setting('app.user_id', '::pg_catalog.uuid')} AND "account_id" OPERATOR(pg_catalog.=) ANY(${setting('app.account_scope', '::pg_catalog.uuid[]')})`;
  return `BEGIN; SET LOCAL search_path=pg_catalog; SET LOCAL standard_conforming_strings=on;
    GRANT USAGE ON SCHEMA "x01_v${version}" TO "fixture_app";
    ${columns.map(column => `ALTER TABLE ${table} ALTER COLUMN "${column}" SET NOT NULL;`).join('\n')}
    ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY; ALTER TABLE ${table} FORCE ROW LEVEL SECURITY;
    CREATE POLICY "${cliX01PolicyName(version)}" ON ${table} AS PERMISSIVE FOR ALL TO "fixture_app" USING (${expression}) WITH CHECK (${expression});
    GRANT SELECT,INSERT,UPDATE,DELETE ON TABLE ${table} TO "fixture_app"; COMMIT;`;
}
export function assertCliX01GeneratedSql(sql: string, version: CliX01Version): void {
  // Parentheses alone may differ between an AND and its leaf expressions; they
  // cannot introduce another statement/token. All identifiers/literals/operators
  // and statement order are exact, before passing bytes to the admin harness.
  const normalize = (value: string) => securityTokens(value).filter(token => token !== '(' && token !== ')');
  if (JSON.stringify(normalize(sql)) !== JSON.stringify(normalize(cliX01SecuritySql(version)))) throw new Error('X01_GENERATED_SQL_NOT_CLOSED');
}

// Structural counterpart of the installed owner's FINAL L354–375. No runtime
// import of that module, no cycle and no executable/admin callback capability.
export type CliX01ScenarioId = 'K-X01-MISSING-AFTER' | 'K-X01-INDEX-ADVISORY' | 'K-X01-INDEX-CUSTOM'
  | 'K-X01-INDEX-PARTIAL' | 'K-X01-INDEX-INCLUDE' | 'K-X01-DEADLINE' | 'K-X01-CANCEL' | 'K-X01-CLEANUP';
export const CLI_X01_AVAILABLE_SCENARIOS = Object.freeze(['K-X01-MISSING-AFTER', 'K-X01-INDEX-ADVISORY', 'K-X01-INDEX-CUSTOM',
  'K-X01-INDEX-PARTIAL', 'K-X01-INDEX-INCLUDE', 'K-X01-DEADLINE', 'K-X01-CANCEL', 'K-X01-CLEANUP'] as const);
export const CLI_X01_BLOCKED_SCENARIOS: readonly CliX01ScenarioId[] = Object.freeze([]);
export interface CliX01ScenarioEvidence {
  readonly authenticated: boolean; readonly signalDelivered: boolean; readonly sessionsAbsent: boolean;
  readonly cleanupComplete: boolean; readonly protectedReads: number; readonly customFunctionCalls: number;
  readonly faultKind: 'none' | 'missing-after' | 'rollback-root-fail';
  readonly faultApplied: boolean;
  readonly rootRollbackAttempts: number;
}
export interface CliX01Scenario {
  readonly command: 'probe' | 'indexes' | 'batch'; readonly argv: readonly string[];
  readonly environment: NodeJS.ProcessEnv; readonly authenticatedReady?: Promise<void>;
}
export type CliX01ScenarioHost = (id: CliX01ScenarioId,
  work: (scenario: CliX01Scenario) => Promise<Readonly<{ authenticatedSignalDelivered: boolean }>>) => Promise<CliX01ScenarioEvidence>;

export const CLI_X01_WIRE_MODES = Object.freeze(['observe', 'ack-invalid', 'setter-fail', 'rollback-fail', 'rollback-root-fail',
  'drop-duplicate', 'cross-side', 'missing-after', 'hold-authenticated'] as const);
export type CliX01WireMode = typeof CLI_X01_WIRE_MODES[number];
export interface CliX01WireSession {
  readonly ordinal: number; authenticated: boolean; backendPid: number | undefined;
  protectedReads: number; deparses: number; setters: number; localSetters: number; rollbackTo: number; rootRollbacks: number;
  constrainedReads: number; prohibitedActions: number;
  notices: number; frontendClosed: boolean; backendClosed: boolean; faultApplied: boolean;
  readOnlyObserved: boolean; repeatableReadObserved: boolean; searchPathObserved: boolean;
  readonly rowCounts: number[];
  readonly events: string[];
}
export interface CliX01Wire {
  readonly endpoint: PrivateEndpoint;
  readonly sessions: readonly CliX01WireSession[];
  readonly accepted: readonly number[];
  readonly readyOrder: readonly number[];
  readonly maxConcurrent: number;
  readonly failure: boolean;
  waitAuthenticated(count: number): Promise<void>;
  releaseAuthenticated(): void;
  close(): Promise<void>;
}
const fail = () => new Error('X01_PRIVATE_WIRE_FAILURE');
const packet = (type: string, payload: Buffer) => {
  const frame = Buffer.alloc(payload.length + 5); frame.write(type, 0); frame.writeInt32BE(payload.length + 4, 1); payload.copy(frame, 5); return frame;
};
/** Owned loopback-only PostgreSQL v3 plaintext tap. Auth is forwarded unchanged;
 * no password/SQL/Bind value escapes RAM. Independent of pg internals/product.
 * Faults are CLOSED protocol counterproofs, not evidence of a broken DB policy.
 */
export async function openCliX01Wire(endpoint: PrivateEndpoint, mode: CliX01WireMode = 'observe'): Promise<CliX01Wire> {
  if (endpoint.host !== '127.0.0.1' || endpoint.database !== 'fixture' || endpoint.user !== 'fixture_app'
    || !Number.isSafeInteger(endpoint.port) || endpoint.port < 1 || endpoint.port > 65535 || !CLI_X01_WIRE_MODES.includes(mode)) throw fail();
  const sessions: CliX01WireSession[] = [], sockets = new Set<Socket>();
  const accepted: number[] = [], readyOrder: number[] = [];
  let maxConcurrent = 0, active = 0, failed = false, closing = false, released = false;
  const releases: (() => void)[] = [];
  const server = createServer(front => {
    if (sessions.length >= 64) { failed = true; front.destroy(); return; }
    const ordinal = sessions.length;
    const session: CliX01WireSession = { ordinal, authenticated: false, backendPid: undefined, protectedReads: 0, deparses: 0,
      setters: 0, localSetters: 0, rollbackTo: 0, rootRollbacks: 0, notices: 0, frontendClosed: false, backendClosed: false, faultApplied: false,
      constrainedReads: 0, prohibitedActions: 0,
      readOnlyObserved: false, repeatableReadObserved: false, searchPathObserved: false, rowCounts: [], events: [] };
    sessions.push(session); accepted.push(ordinal); active++; maxConcurrent = Math.max(maxConcurrent, active);
    const back = createConnection({ host: endpoint.host, port: endpoint.port });
    sockets.add(front); sockets.add(back);
    let startup = true, input = Buffer.alloc(0), output = Buffer.alloc(0), current = '';
    let firstA: Buffer | undefined, rowNumber = 0;
    const held: Buffer[] = []; let heldBytes = 0;
    let messageCount = 0;
    releases.push(() => { for (const frame of held) if (!back.destroyed) back.write(frame); held.length = 0; heldBytes = 0; });
    const stop = () => { failed = true; front.destroy(); back.destroy(); };
    front.on('error', () => { /* Client abort is expected; peer close is awaited. */ });
    back.on('error', () => { if (!closing && !front.destroyed) failed = true; front.destroy(); });
    front.on('close', () => { session.frontendClosed = true; sockets.delete(front); back.destroy(); });
    back.on('close', () => { session.backendClosed = true; active--; sockets.delete(back); front.destroy(); });
    const inspect = (query: string) => {
      current = query; rowNumber = 0;
      if (/(?:^|;)\s*(?:INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|TRUNCATE|GRANT|REVOKE|CALL|DO|EXPLAIN|EXECUTE|RESET)\b/i.test(query)
        || /(?:^|;)\s*SET\s+(?:(?:LOCAL|SESSION)\s+)?(?:ROLE|SESSION\s+AUTHORIZATION)\b/i.test(query)) session.prohibitedActions++;
      // Count any SELECT mentioning the physical table, not only the expected
      // safe SELECT ONLY shape. A guard-bypassing alternative must also fail.
      if (/\bSELECT\b/i.test(query) && /(?:"?x01_v[12]"?\s*\.\s*"?records"?)/i.test(query)) {
        session.protectedReads++; session.rowCounts.push(0); session.events.push('protected-read');
        if (/^\s*SELECT\s+"tenant_id"\s+FROM\s+ONLY\s+"x01_v1"\s*\.\s*"records"\s+LIMIT\s+101\s*;?\s*$/i.test(query)
          || /^\s*SELECT\s+"organization_id"\s*,\s*"subject_id"\s*,\s*"account_id"\s+FROM\s+ONLY\s+"x01_v2"\s*\.\s*"records"\s+LIMIT\s+101\s*;?\s*$/i.test(query)) session.constrainedReads++;
      }
      if (/\bpg_get_expr\s*\(/i.test(query)) { session.deparses++; session.events.push('deparse'); }
      if (/\bset_config\s*\(/i.test(query)) { session.setters++; session.events.push('setter'); }
      if (/^\s*ROLLBACK\s+TO\b/i.test(query)) { session.rollbackTo++; session.events.push('rollback-to'); }
      else if (/^\s*ROLLBACK\s*;?\s*$/i.test(query)) { session.rootRollbacks++; session.events.push('rollback-root'); }
    };
    front.on('data', (chunk: Buffer) => {
      input = Buffer.concat([input, chunk]); if (input.length > 2 * 1024 * 1024) { stop(); return; }
      for (;;) {
        if (input.length < (startup ? 4 : 5)) return;
        const length = input.readInt32BE(startup ? 0 : 1) + (startup ? 0 : 1);
        if (length < (startup ? 8 : 5) || length > 2 * 1024 * 1024) { stop(); return; }
        if (input.length < length) return;
        let frame: Buffer = Buffer.from(input.subarray(0, length)); input = input.subarray(length);
        if (++messageCount > 20_000) { stop(); return; }
        if (startup) { startup = false; back.write(frame); continue; }
        const type = String.fromCharCode(frame[0]!);
        if (type === 'Q' || type === 'P') {
          const start = type === 'Q' ? 5 : frame.indexOf(0, 5) + 1;
          const end = frame.indexOf(0, start);
          if (start < 5 || end < start) { stop(); return; }
          const query = frame.toString('utf8', start, end); inspect(query);
          const fault = !session.faultApplied && ((mode === 'setter-fail' && /\bset_config\s*\(/i.test(query))
            || (mode === 'rollback-fail' && /^\s*ROLLBACK\s+TO\b/i.test(query))
            || (mode === 'rollback-root-fail' && /^\s*ROLLBACK\s*;?\s*$/i.test(query)));
          if (fault) {
            const parameters = [...query.matchAll(/\$(\d+)/g)].map(match => Number(match[1]));
            const count = Math.max(0, ...parameters);
            const replacement = `SELECT 'x01-private-sql-error'::integer${count ? ` FROM (SELECT ${Array.from({ length: count }, (_, i) => `$${i + 1}::text`).join(',')}) AS x01_fault` : ''}`;
            frame = packet(type, Buffer.concat([frame.subarray(5, start), Buffer.from(`${replacement}\0`), frame.subarray(end + 1)]));
            session.faultApplied = true;
          }
        }
        if (type === 'B' && /\bset_config\s*\(/i.test(current)) {
          // The final boolean parameter is true in the product's text-format
          // Bind. This records actual values, not a SQL substring promising LOCAL.
          const portalEnd = frame.indexOf(0, 5), statementEnd = frame.indexOf(0, portalEnd + 1);
          let position = statementEnd + 1;
          if (portalEnd < 5 || statementEnd < portalEnd || position + 2 > frame.length) { stop(); return; }
          const formats = frame.readInt16BE(position); position += 2 + formats * 2;
          if (position + 2 > frame.length) { stop(); return; }
          const count = frame.readInt16BE(position); position += 2;
          const values: string[] = [];
          for (let i = 0; i < count; i++) {
            if (position + 4 > frame.length) { stop(); return; }
            const size = frame.readInt32BE(position); position += 4;
            if (size < 0 || position + size > frame.length) { stop(); return; }
            values.push(frame.toString('utf8', position, position + size)); position += size;
          }
          if (values.at(-1) === 'true' || values.at(-1) === 't' || /,\s*true\s*\)/i.test(current)) session.localSetters++;
          if (values[0] === 'role' || values[0] === 'session_authorization') session.prohibitedActions++;
        }
        // Stall only AFTER real PostgreSQL authentication/ReadyForQuery. Never
        // fabricate authentication or use a startup-only cancellation negative.
        if (mode === 'hold-authenticated' && session.authenticated && !released) {
          heldBytes += frame.length; if (heldBytes > 2 * 1024 * 1024) { stop(); return; }
          held.push(frame); continue;
        }
        back.write(frame);
      }
    });
    back.on('data', (chunk: Buffer) => {
      output = Buffer.concat([output, chunk]); if (output.length > 2 * 1024 * 1024) { stop(); return; }
      while (output.length >= 5) {
        const length = output.readInt32BE(1) + 1;
        if (length < 5 || length > 2 * 1024 * 1024) { stop(); return; }
        if (output.length < length) return;
        let frame: Buffer = Buffer.from(output.subarray(0, length)); output = output.subarray(length);
        if (++messageCount > 20_000) { stop(); return; }
        const type = String.fromCharCode(frame[0]!);
        // PG18 protocol3.2 permits variable cancellation keys. Retain only PID,
        // never the secret key; pg8's protocol3.0 packet is the shortest form.
        if (type === 'K' && frame.length >= 13 && frame.length <= 265) session.backendPid = frame.readInt32BE(5);
        if (type === 'Z' && !session.authenticated) { session.authenticated = true; readyOrder.push(ordinal); }
        if (type === 'N' && frame.includes(Buffer.from('x01-function-executed-private'))) session.notices++;
        const isRead = /\bSELECT\b/i.test(current) && /(?:"?x01_v[12]"?\s*\.\s*"?records"?)/i.test(current);
        if (type === 'D') {
          rowNumber++;
          const values: string[] = []; let position = 7;
          for (let i = 0; i < frame.readInt16BE(5); i++) {
            if (position + 4 > frame.length) { stop(); return; }
            const size = frame.readInt32BE(position); position += 4;
            if (size < -1 || position + Math.max(0, size) > frame.length) { stop(); return; }
            if (size >= 0) { values.push(frame.toString('utf8', position, position + size)); position += size; }
          }
          if (values.includes('on') && /transaction_read_only/i.test(current)) session.readOnlyObserved = true;
          if (values.includes('repeatable read') && /transaction_isolation/i.test(current)) session.repeatableReadObserved = true;
          if (values.includes('pg_catalog') && /search_path/i.test(current)) session.searchPathObserved = true;
          if (isRead) session.rowCounts[session.protectedReads - 1] = (session.rowCounts[session.protectedReads - 1] ?? 0) + 1;
          if (isRead && session.protectedReads === 2 && firstA === undefined) firstA = Buffer.from(frame);
          if (mode === 'ack-invalid' && !session.faultApplied && /\bset_config\s*\(/i.test(current)) {
            if (frame.length < 12 || frame.readInt32BE(7) < 1) { stop(); return; }
            frame[11] = 88; session.faultApplied = true;
          }
          if (mode === 'drop-duplicate' && isRead && session.protectedReads === 2 && rowNumber === 2) { session.faultApplied = true; continue; }
          if (mode === 'cross-side' && isRead && session.protectedReads === 3 && firstA) { frame = firstA; session.faultApplied = true; }
        }
        if (type === 'C' && mode === 'missing-after' && isRead && session.protectedReads === 4 && firstA) {
          front.write(firstA); frame = packet('C', Buffer.from('SELECT 1\0')); session.faultApplied = true;
        }
        front.write(frame);
      }
    });
  });
  server.on('error', () => { failed = true; });
  await new Promise<void>((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', () => { server.off('error', reject); resolve(); }); });
  const address = server.address(); if (address === null || typeof address === 'string') throw fail();
  return { endpoint: { ...endpoint, port: address.port }, sessions, accepted, readyOrder,
    get maxConcurrent() { return maxConcurrent; }, get failure() { return failed; },
    async waitAuthenticated(count) {
      const end = performance.now() + 5_000;
      while (sessions.filter(session => session.authenticated).length < count) {
        if (failed || performance.now() >= end) throw fail();
        await new Promise<void>(resolve => setTimeout(resolve, 5));
      }
    },
    releaseAuthenticated() { released = true; for (const release of releases) release(); },
    async close() {
      closing = true;
      const ended = new Promise<void>((resolve, reject) => server.close(error => error ? reject(fail()) : resolve()));
      const closed = [...sockets].map(socket => new Promise<void>(resolve => { socket.once('close', resolve); socket.destroy(); }));
      let timer: NodeJS.Timeout | undefined;
      try { await Promise.race([Promise.all([ended, ...closed]), new Promise<never>((_, reject) => { timer = setTimeout(() => reject(fail()), 3_000); })]); }
      finally { if (timer) clearTimeout(timer); }
      if (sockets.size || server.listening || sessions.some(session => !session.frontendClosed || !session.backendClosed)) throw fail();
    },
  };
}
