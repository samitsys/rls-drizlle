import assert from 'node:assert/strict';
import * as adapter from '../src/postgres-js/index.js';
import * as contextRuntime from '../src/context/index.js';
import { localDocker, PostgresFixture, signalScope } from './support/postgres-harness.js';
import { PostgresJsAdapterDocker, postgresJsAdapterCases, createPostgresJsProgress024 } from './support/postgres-js-adapter-cases.js';
import { assertPostgresJsResult024 } from './support/postgres-js-adapter-installed.js';
import { createBackendFrameGate, createPostgresJsWireWitness } from './support/postgres-js-wire-witness.js';

let signals: ReturnType<typeof signalScope> | undefined;
let local: Awaited<ReturnType<typeof localDocker>> | undefined;
let fixture: PostgresFixture | undefined;
let docker: PostgresJsAdapterDocker | undefined;
let result: Awaited<ReturnType<typeof postgresJsAdapterCases>> | undefined;
const reasons: unknown[] = [];
const progress = createPostgresJsProgress024();
try {
  progress.begin('runtime', 'NONE');
  assert.ok(Number(process.versions.node.split('.')[0]) >= 26);
  progress.begin('signals-init'); signals = signalScope();
  progress.begin('local-docker');
  local = await localDocker();
  progress.begin('fixture-create');
  docker = new PostgresJsAdapterDocker(local.docker);
  fixture = new PostgresFixture(docker, signals.signal, { environment: 'alpine186' });
  progress.begin('fixture-preflight'); await fixture.preflight();
  progress.begin('fixture-acquire'); await fixture.acquire();
  progress.begin('fixture-ready'); await fixture.ready();
  progress.begin('fixture-setup'); await fixture.setupContext();
  progress.begin('fixture-oracle');
  await fixture.oracleContext('baseline');
  progress.begin('deferred-oracle');
  await docker.oracleDeferred(fixture);
  progress.begin('endpoint');
  const endpoint = await fixture.endpoint();
  result = await postgresJsAdapterCases(adapter, endpoint, contextRuntime, { gate: createBackendFrameGate, witness: createPostgresJsWireWitness }, progress);
  progress.begin('helper-validation', 'NONE');
  assertPostgresJsResult024(result);
  progress.begin('post-oracle');
  await fixture.oracleContext('baseline');
  progress.begin('post-deferred');
  await docker.oracleDeferred(fixture);
} catch (reason) { progress.fail(reason, 'lane'); reasons.push(reason); }
finally {
  try {
    if (fixture) {
      progress.begin('fixture-cleanup', 'NONE');
      await fixture.cleanup();
      assert.equal(fixture.evidence.cleanup.containerAbsent, true);
      assert.equal(fixture.evidence.cleanup.networkAbsent, true);
    }
  } catch (reason) { progress.fail(reason, 'cleanup'); reasons.push(reason); }
  try { progress.begin('local-dispose', 'NONE'); await local?.dispose(); } catch (reason) { progress.fail(reason, 'cleanup'); reasons.push(reason); }
  try { progress.begin('signals-dispose', 'NONE'); signals?.dispose(); } catch (reason) { progress.fail(reason, 'cleanup'); reasons.push(reason); }
  console.log('POSTGRES_JS_ADAPTER ' + JSON.stringify({ result: result ?? null, fixture: fixture?.evidence ?? null, failed: reasons.length > 0,
    ...(reasons.length ? { failure: progress.snapshot() } : {}) }));
}
if (reasons.length) { console.error('POSTGRES_JS_ADAPTER_FAILED'); process.exitCode = 1; }
