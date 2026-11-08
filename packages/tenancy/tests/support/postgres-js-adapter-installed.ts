import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { postgresJsAdapterCases } from './postgres-js-adapter-cases.js';
import { createBackendFrameGate, createPostgresJsWireWitness } from './postgres-js-wire-witness.js';
import type { CompilerCheck, ProcessObservation } from './installed-consumer.js';

export const postgresJsTemplates024 = Object.freeze({
  'fixtures/consumers/postgres-js-esm/package.json': '5a988439f8cf1013e2e8d977e1c5bf9e45e17db41e153dbf3097deba9f90c745',
  'fixtures/consumers/postgres-js-esm/tsconfig.json': 'b1d88a2a07237ca63deb9d622ce84bcb68df6bdd77c934f01d3438d2327fbc17',
  'fixtures/consumers/postgres-js-esm/src/main.ts': '561654dc0c2aef81af5eda7f16df82793d768ecdd2d255b9d678f3a4e844f032',
});
export const postgresJsNegativeCodes024 = [
  ['pj024-no-pg-peer', 'TS2307'], ['pj024-no-nest-peer', 'TS2307'],
  ['pj024-column', 'TS2339'], ['pj024-value', 'TS2769'], ['pj024-client', 'TS2339'],
  ['pj024-native-transaction', 'TS2339'], ['pj024-readonly', 'TS2540'], ['pj024-result', 'TS2322'],
  ['pj024-sync', 'TS2322'], ['pj024-reserved', 'TS2322'], ['pj024-native-sql', 'TS2322'],
  ['pj024-ownership', 'TS2322'], ['pj024-profile', 'TS2322'], ['pj024-promise-result', 'TS2322'],
] as const;

export interface PostgresJsInstalledFacts024 {
  readonly artifactSha256: string;
  readonly physicalInventorySha256: string;
  readonly sourceSha256: string;
  readonly restoredSourceSha256: string;
  readonly baseline: CompilerCheck;
  readonly removed: CompilerCheck;
  readonly repaired: CompilerCheck;
  readonly process: ProcessObservation;
  readonly result: Awaited<ReturnType<typeof postgresJsAdapterCases>>;
  readonly oracleBefore: boolean;
  readonly oracleAfter: boolean;
}

/** Independent absence contract: recursive physical inventory AND isolated resolution. */
export function inspectDriverAbsence024(directory: string, lane: 'core-only' | 'postgres-js-esm' | 'nest-esm' | 'example'): string {
  const fail = (): never => { throw new Error('POSTGRES_JS_024_INSTALLATION_INVALID'); };
  const inventory: [string, string, string][] = [];
  const scan = (folder: string): void => {
    for (const item of fs.readdirSync(folder, { withFileTypes: true })) {
      if (item.name === '.bin') continue;
      const file = path.join(folder, item.name);
      if (item.isSymbolicLink()) return fail();
      if (item.isDirectory()) scan(file);
      else if (item.name === 'package.json') {
        const bytes = fs.readFileSync(file), metadata: unknown = JSON.parse(bytes.toString('utf8'));
        if (typeof metadata !== 'object' || metadata === null) return fail();
        if (!('name' in metadata)) continue;
        if (typeof metadata.name !== 'string') return fail();
        inventory.push([path.relative(directory, file), metadata.name, createHash('sha256').update(bytes).digest('hex')]);
      }
    }
  };
  scan(path.join(directory, 'node_modules'));
  const absent = lane === 'core-only' ? ['pg', '@types/pg', 'postgres', '@nestjs/common', '@nestjs/core', '@nestjs/platform-express']
    : lane === 'postgres-js-esm' ? ['pg', '@types/pg', '@nestjs/common', '@nestjs/core', '@nestjs/platform-express'] : ['postgres'];
  const resolve = createRequire(path.join(directory, 'package.json')).resolve;
  for (const name of absent) {
    if (inventory.some(entry => entry[1] === name || (name === '@nestjs/common' && entry[1].startsWith('@nestjs/')))) return fail();
    try { resolve(name); return fail(); }
    catch (reason) { if (!(reason instanceof Error) || !('code' in reason) || reason.code !== 'MODULE_NOT_FOUND') throw reason; }
  }
  if (lane === 'postgres-js-esm') {
    for (const [name, version] of [['postgres', '4.1.0'], ['mysql2', '3.24.6']] as const) {
      if (inventory.filter(entry => entry[1] === name).length !== 1) return fail();
      const file = path.join(directory, 'node_modules', name, 'package.json');
      const metadata: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (typeof metadata !== 'object' || metadata === null || !('version' in metadata) || metadata.version !== version) return fail();
    }
    const fixture: unknown = JSON.parse(fs.readFileSync(path.join(directory, 'package.json'), 'utf8'));
    if (typeof fixture !== 'object' || fixture === null || !('devDependencies' in fixture) || typeof fixture.devDependencies !== 'object'
      || fixture.devDependencies === null || !('mysql2' in fixture.devDependencies) || fixture.devDependencies.mysql2 !== '3.24.6') return fail();
  }
  return createHash('sha256').update(JSON.stringify(inventory.sort())).digest('hex');
}

/** Generated worker is owned by the existing supervisor and imports the physical artifact. */
export function postgresJsInstalledProgram024(): string {
  return `import fs from 'node:fs';import assert from 'node:assert/strict';import{createRequire}from'node:module';
import * as adapter from '@rls-drizzle/tenancy-internal/postgres-js';import * as contextRuntime from '@rls-drizzle/tenancy-internal/context';import{inspectPostgresJs}from'./dist/main.js';
try {
const endpoint=JSON.parse(fs.readFileSync(new URL('./postgres-js-endpoint.json',import.meta.url),'utf8'));
const run=${postgresJsAdapterCases.toString()};
const frameGate=${createBackendFrameGate.toString()};const wireWitness=${createPostgresJsWireWitness.toString()};
const require=createRequire(import.meta.url);const denied=[];
for(const name of ['@rls-drizzle/tenancy-internal/postgres-js','@rls-drizzle/tenancy-internal/unknown','@rls-drizzle/tenancy-internal/postgres-js/executor']){
try{require(name);assert.fail('REQUIRE_OR_PRIVATE_EXPORT_VISIBLE');}catch(reason){assert.equal(reason.code,'ERR_PACKAGE_PATH_NOT_EXPORTED');denied.push(name);}}
const inspected=inspectPostgresJs();const result=await run(adapter,endpoint,contextRuntime,{gate:frameGate,witness:wireWitness});process.stdout.write(JSON.stringify({inspected,denied,result}));
} catch {process.stderr.write('PJ04_WIRE_WORKER_FAILED\\n');process.exitCode=1;}`;
}

export function assertPostgresJsResult024(value: unknown): asserts value is Awaited<ReturnType<typeof postgresJsAdapterCases>> {
  const fail = (): never => { throw new Error('POSTGRES_JS_024_RESULT_INVALID'); };
  const data = (value: object, keys: readonly string[]): void => {
    const prototype: unknown = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) return fail();
    if (Reflect.ownKeys(value).length !== keys.length || keys.some(key => !Object.hasOwn(value, key))) return fail();
    for (const key of keys) {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (descriptor === undefined || !Object.hasOwn(descriptor, 'value') || !descriptor.enumerable) return fail();
    }
  };
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return fail();
  data(value, ['facts', 'cleanupConfirmed', 'lostAck', 'individualLifecycleAcks', 'resources', 'protocolWitnesses']);
  if (!('facts' in value) || !Array.isArray(value.facts)
    || !('cleanupConfirmed' in value) || value.cleanupConfirmed !== true
    || !('lostAck' in value) || value.lostAck !== 'COMMIT_ACK_LOSS_MEASURED'
    || !('individualLifecycleAcks' in value) || value.individualLifecycleAcks !== 'NOT_EXPOSED') return fail();
  if (!('resources' in value) || typeof value.resources !== 'object' || value.resources === null) return fail();
  data(value.resources, ['created', 'closed']);
  if (!('created' in value.resources) || value.resources.created !== 24 || !('closed' in value.resources)
    || !Array.isArray(value.resources.closed) || value.resources.closed.length !== 24) return fail();
  for (let index = 0; index < value.resources.closed.length; index++) {
    const resource: unknown = value.resources.closed[index];
    if (typeof resource !== 'object' || resource === null) return fail();
    data(resource, ['root', 'connections', 'opening', 'idle', 'leased', 'waiting']);
    if (!('root' in resource) || resource.root !== index + 1) return fail();
    for (const key of ['connections', 'opening', 'idle', 'leased', 'waiting']) if (Reflect.get(resource, key) !== 0) return fail();
  }
  if (!('protocolWitnesses' in value) || !Array.isArray(value.protocolWitnesses) || value.protocolWitnesses.length !== 4) return fail();
  const wireIds = ['PJ04-WIRE-COMMIT-LOST-ACK', 'PJ04-WIRE-ROOT-ROLLBACK-ERROR', 'PJ04-WIRE-ROOT-ROLLBACK-UNDEFINED', 'PJ04-WIRE-CHILD-RECOVERY'];
  for (let i = 0; i < 4; i++) {
    const entry: unknown = value.protocolWitnesses[i];
    if (typeof entry !== 'object' || entry === null) return fail();
    data(entry, ['id', 'targetTag', 'frameBytes', 'targetForwardedBytes', 'heldSuffixBytes', 'pairId', 'oldPid', 'newPid', 'publicPendingAtHold',
      'gateDeniedBeforeDrop', 'pairDropCount', 'oracleBeforeCount', 'oracleHeldCount', 'oracleAfterRestoreCount', 'conflictProbe', 'serverOutcome', 'apiOutcome',
      'publicFulfilledCount', 'primaryIdentity', 'secondaryDistinct', 'secondaryCount', 'rootCallbackCount', 'pairsBeforeExplicitReuse', 'pairsAfterExplicitReuse',
      'statsAfterFault', 'nextTenantClean', 'baselineRestored', 'witnessClosed', 'events']);
    const get = (key: string): unknown => Reflect.get(entry, key);
    const exact = (key: string, expected: unknown) => { if (get(key) !== expected) return fail(); };
    exact('id', wireIds[i]); exact('targetTag', i === 0 ? 'COMMIT' : 'ROLLBACK'); exact('frameBytes', i === 0 ? 12 : 14); exact('targetForwardedBytes', 0);
    exact('oracleBeforeCount', 0); exact('oracleHeldCount', i === 0 ? 1 : 0); exact('oracleAfterRestoreCount', 0);
    exact('conflictProbe', i === 0 ? 'NOT_APPLICABLE' : 'INSERT_ROLLED_BACK');
    exact('serverOutcome', i === 0 ? 'COMMITTED' : i === 3 ? 'CHILD_ROLLED_BACK' : 'ROOT_ROLLED_BACK');
    exact('apiOutcome', i === 0 ? 'REJECTED_COMMIT_UNKNOWN' : 'REJECTED_PRIMARY_AND_SECONDARY');
    exact('primaryIdentity', i === 0 ? 'NOT_APPLICABLE' : i === 2 ? 'UNDEFINED_PRESERVED' : 'ERROR_PRESERVED'); exact('secondaryDistinct', i !== 0);
    for (const key of ['publicPendingAtHold', 'gateDeniedBeforeDrop', 'nextTenantClean', 'baselineRestored', 'witnessClosed']) exact(key, true);
    for (const key of ['pairDropCount', 'rootCallbackCount', 'pairsBeforeExplicitReuse']) exact(key, 1);
    exact('pairsAfterExplicitReuse', 2); exact('publicFulfilledCount', 0);
    const positive = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v > 0;
    if (!positive(get('pairId')) || !positive(get('oldPid')) || !positive(get('newPid')) || get('oldPid') === get('newPid')) return fail();
    const suffix = get('heldSuffixBytes'), secondary = get('secondaryCount');
    if (typeof suffix !== 'number' || !Number.isSafeInteger(suffix) || suffix < 0 || suffix > 262144) return fail();
    if (i === 0 ? secondary !== 0 : !positive(secondary)) return fail();
    const stats = get('statsAfterFault'); if (typeof stats !== 'object' || stats === null) return fail();
    data(stats, ['connections', 'opening', 'idle', 'leased', 'waiting']);
    for (const key of ['connections', 'opening', 'idle', 'leased', 'waiting']) if (Reflect.get(stats, key) !== 0) return fail();
    const events = get('events'), order = ['armed', 'frame-held', 'oracle-confirmed', 'gate-denied', 'pair-dropped', 'api-rejected', 'stats-zero', 'next-tenant-clean', 'baseline-restored', 'witness-closed'];
    if (!Array.isArray(events) || events.length !== order.length || events.some((event, ordinal) => event !== order[ordinal])) return fail();
  }
  const expected: [string, string][] = [];
  for (const mode of ['true', 'false']) expected.push(
    ['PJ04-SEMANTICS', `legacy/prepare=${mode}/construction`],
    ['PJ04-DATA', `legacy/prepare=${mode}/A-B-A/raw-crud-relations`],
    ['PJ04-PREPARE', `legacy/prepare=${mode}/placeholder-catalog`],
    ['PJ04-NESTED', `legacy/prepare=${mode}/serial-two-level-recovered-child`],
    ['PJ04-PRIMARY', `legacy/prepare=${mode}/work-primary-reconnect`],
    ['PJ04-NESTED', `legacy/prepare=${mode}/busy-orphan-transitive-drain-caught-root-rollback-undefined`],
    ['PJ04-GATE', `legacy/prepare=${mode}/busy-no-queue`],
    ['PJ04-AUTH', `legacy/prepare=${mode}/late-closed-no-reauthorization`],
    ['PJ04-DATA', `context/prepare=${mode}/A-B-A`],
    ['PJ04-DATA', `context/prepare=${mode}/relations-array-optional-empty-omitted`],
    ['PJ04-SETUP', `context/prepare=${mode}/real-session-residue-omitted-dimension`],
  );
  expected.push(['PJ04-AUTH', 'context/resource-to-database/reauthorize-equality-mismatch-revocation-before-query'],
    ['PJ04-CAPTURE', 'legacy/options-and-config-captured-before-authorizer-settlement/read-only'],
    ['PJ04-SETUP', 'context/invalid-setting-key-rejected-at-construction-1-of-3'], ['PJ04-SETUP', 'context/invalid-setting-key-rejected-at-construction-2-of-3'],
    ['PJ04-SETUP', 'context/invalid-setting-key-rejected-at-construction-3-of-3'],
    ['PJ04-SETUP', 'context/public-value-transform-ack-mismatch-1-of-3'], ['PJ04-SETUP', 'context/public-value-transform-ack-mismatch-2-of-3'],
    ['PJ04-SETUP', 'context/public-value-transform-ack-mismatch-3-of-3'],
    ['PJ04-FAULT', 'legacy/deferred-constraint-at-commit/independent-admin-oracle-required'],
    ['PJ04-FAULT', 'legacy/native-statement-timeout/no-retry'],
    ['PJ04-FAULT', 'legacy/setup-opaque-transport-drop/work0-next-tenant-clean'],
    ['PJ04-FAULT', 'legacy/native-cancel-via-owned-witness/identity-next-tenant-clean'],
    ['PJ04-FAULT', 'legacy/disconnect-during-work/drain-before-reuse/independent-witness'], ['PJ04-CONCURRENT', 'two-dedicated-Sql/fault-isolation']);
  if (value.facts.length !== expected.length) return fail();
  for (let index = 0; index < expected.length; index++) {
    const fact: unknown = value.facts[index], pair = expected[index]!;
    if (typeof fact === 'object' && fact !== null) data(fact, ['id', 'variant', 'pids']);
    if (typeof fact !== 'object' || fact === null || Reflect.ownKeys(fact).length !== 3 || !('id' in fact) || fact.id !== pair[0]
      || !('variant' in fact) || fact.variant !== pair[1] || !('pids' in fact) || !Array.isArray(fact.pids)
      || fact.pids.some((pid: unknown) => typeof pid !== 'number' || !Number.isSafeInteger(pid) || pid <= 0)) return fail();
    const variant = pair[1];
    const requiredPids = variant.endsWith('/A-B-A/raw-crud-relations') || variant.endsWith('/placeholder-catalog') || variant.endsWith('/serial-two-level-recovered-child') ? 3
      : variant.endsWith('/work-primary-reconnect')
        || variant.includes('/identity-next-tenant-clean') || variant.includes('/drain-before-reuse/') || pair[0] === 'PJ04-CONCURRENT' ? 2
      : variant.endsWith('/work0-next-tenant-clean') ? 1 : 0;
    if (fact.pids.length !== requiredPids) return fail();
    if (requiredPids === 2 && fact.pids[0] === fact.pids[1]) return fail();
  }
}
