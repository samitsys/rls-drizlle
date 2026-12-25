// Explicit, owned real-PG focal lane. Not discovered by the global unit runner.
import assert from 'node:assert/strict';
import { localDocker, PostgresFixture, signalScope } from './support/postgres-harness.js';
import { ProbeDocker, probePostgresJs } from './support/postgres-js-feasibility.js';

const signals = signalScope();
const facts: Parameters<typeof probePostgresJs>[2] = [];
let local: Awaited<ReturnType<typeof localDocker>> | undefined;
let fixture: PostgresFixture | undefined;
let failure: unknown, failed = false;
let probeStarted = false;
try {
  assert.ok(Number(process.versions.node.split('.')[0]) >= 26);
  local = await localDocker();
  const docker = new ProbeDocker(local.docker);
  fixture = new PostgresFixture(docker, signals.signal, { environment: 'alpine186' });
  await fixture.preflight(); await fixture.acquire(); await fixture.ready(); await fixture.setupContext();
  probeStarted = true; await probePostgresJs(fixture, docker, facts);
} catch (error) { failed = true; failure = error; }
finally {
  try {
    if (fixture) {
      assert.ok(!probeStarted || facts.some(f => f.id === 'B3R-CLEANUP'), 'Unconfirmed pools; preserve owned fixture for remediation');
      await fixture.cleanup(); assert.equal(fixture.evidence.cleanup.containerAbsent, true); assert.equal(fixture.evidence.cleanup.networkAbsent, true);
    }
    await local?.dispose();
  } catch (cleanup) { failure = failed ? new AggregateError([failure, cleanup], 'Probe and cleanup failed') : cleanup; failed = true; }
  signals.dispose();
  console.log('POSTGRES_JS_FEASIBILITY ' + JSON.stringify({ facts, fixture: fixture?.evidence ?? null, failed }));
}
if (failed) { console.error(failure); process.exitCode = 1; }
