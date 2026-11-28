// DATA COLLECTION ONLY. No product context API/renderer/matcher imports.
// Execution must be admitted by compile-checked + run-tests context-capture.
import assert from 'node:assert/strict';
import { executeContextCapture, localDocker, PostgresFixture, safeCode, signalScope, HarnessError } from './support/postgres-harness.js';
import type { ContextCatalogCapture, ContextCaptureRunResult, RunEvidence } from './support/postgres-harness.js';
import { fixtureEnvironment } from './support/fixture-environments.js';

const lanes = ['alpine186', 'debian186'] as const;
const captures: { data: ContextCatalogCapture; lifecycle: RunEvidence }[] = [];
const lifecycles: { environment: typeof lanes[number]; lifecycle: RunEvidence; primary: string | undefined; cleanupFailure: string | undefined }[] = [];
const signals = signalScope();
let primary: string | undefined;
let cleanupFailure: string | undefined;
let docker: Awaited<ReturnType<typeof localDocker>> | undefined;
try {
  if (process.argv.length !== 2) throw new HarnessError('UNSUPPORTED_ARGUMENT');
  if (!(Number(process.versions.node.split('.')[0]) >= 26)) throw new HarnessError('REQUIRED_NODE_VERSION');
  // Fail before acquiring ANY resources when a required lane lacks a real pin.
  if (lanes.some(lane => fixtureEnvironment(lane) === undefined)) throw new HarnessError('FIXTURE_ENVIRONMENT_BLOCKED');
  docker = await localDocker();
  for (const environment of lanes) {
    const fixture = new PostgresFixture(docker.docker, signals.signal, { environment });
    const result: ContextCaptureRunResult = await executeContextCapture(fixture);
    const { data, lifecycle } = result;
    lifecycles.push({ environment, lifecycle, primary: result.primary, cleanupFailure: result.cleanupFailure });
    primary ??= result.primary; cleanupFailure ??= result.cleanupFailure;
    if (primary || cleanupFailure) break;
    assert.ok(data);
    assert.equal(data.sessions.length, 2);
    assert.notEqual(data.sessions[0]?.catalog.backendPid, data.sessions[1]?.catalog.backendPid);
    assert.deepEqual(fixture.evidence.cleanup, { containerAbsent: true, networkAbsent: true });
    captures.push({ data, lifecycle: fixture.evidence });
  }
} catch (error) { primary ??= safeCode(error); }
finally {
  try { await docker?.dispose(); } catch (error) { cleanupFailure ??= safeCode(error); }
  signals.dispose();
}
if (signals.received()) primary ??= 'CANCELLED';
const completed = primary === undefined && cleanupFailure === undefined && captures.length === lanes.length;
// QA owns writing doctor-context-captures.json from this REAL output. We never
// write the reserved evidence file, and do not turn this collection into PASS.
console.log(JSON.stringify({ kind: 'context-capture-data', format: 1, completed, primary, cleanupFailure,
  captures, lifecycles, commands: docker?.commands ?? [] }));
process.exitCode = completed ? 0 : signals.received() === 'SIGINT' ? 130 : signals.received() === 'SIGTERM' ? 143 : 1;
