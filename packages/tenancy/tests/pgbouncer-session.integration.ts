// Explicit Docker lane, NOT a node:test entrypoint. Lane source: Story025 §Allowlist.
// NOT executed by this authoring round (story025 "Allowlist futura exata e DAG":
// implementação test-only primeiro, preprovisionamento/execução real depois, com
// nova aprovação explícita). Compiles and is wired into run-tests.mjs so a future
// authorized round can run it unchanged.
import {
  HarnessError, localDocker, PostgresFixture, RLS_PROFILES, rlsBaseline, safeCode, signalScope,
} from './support/postgres-harness.js';
import type { LocalDocker } from './support/postgres-harness.js';
import { PoolerFixture, poolerSafeCode } from './support/pgbouncer-fixture.js';
import { runSessionCase, SESSION_CASE_IDS } from './support/pgbouncer-cases.js';
import type { SessionCaseId } from './support/pgbouncer-cases.js';
import { buildPoolerReport } from './support/pgbouncer-report.js';
import type { PoolerCaseEvidence } from './support/pgbouncer-report.js';

function assert(value: unknown, code: string): asserts value { if (!value) throw new HarnessError(code); }

async function main(): Promise<void> {
  const scope = signalScope();
  let local: LocalDocker | undefined;
  let pg: PostgresFixture | undefined;
  let pooler: PoolerFixture | undefined;
  try {
    assert(process.argv.length === 2, 'UNSUPPORTED_ARGUMENT');
    assert(process.version === 'v26.13.0', 'REQUIRED_NODE_VERSION');
    // Pré-condição explícita, nunca inventada: o ID local confirmado só existe
    // após o preprovisionamento autorizado (ADR0016 §Pins; story025 §Fontes).
    const imageId = process.env.X02_PGBOUNCER_IMAGE_ID;
    assert(typeof imageId === 'string' && /^sha256:[a-f0-9]{64}$/.test(imageId), 'UNEXPECTED_IMAGE');
    local = await localDocker();
    const profile = RLS_PROFILES.find(candidate => candidate.name === 'text');
    assert(profile, 'UNSUPPORTED_ARGUMENT');
    pg = new PostgresFixture(local.docker, scope.signal);
    await pg.preflight(); await pg.acquire(); await pg.ready(); await pg.setupRls();
    for (const kind of ['dataset', 'missing-row', 'policy'] as const) await pg.counterproofRls(kind);
    const endpoint = await pg.endpoint();
    const snapshot = { network: pg.evidence.network, pgContainer: pg.evidence.container };
    pooler = new PoolerFixture(local.docker, scope.signal, snapshot, endpoint.password, 'S-BASE', { imageId });
    await pooler.preflight(); await pooler.acquire(); await pooler.ready();
    const poolerEndpoint = await pooler.endpoint();
    const baseline = rlsBaseline(pg.evidence.run);
    const cases: PoolerCaseEvidence[] = [];
    for (const caseId of SESSION_CASE_IDS as readonly SessionCaseId[]) {
      cases.push(await runSessionCase(caseId, {
        endpoint: poolerEndpoint, profile, baseline,
        showConfig: () => pooler!.showConfig(), reconnect: () => pooler!.reconnect(), actionDeadlineMs: 10_000,
      }));
    }
    await pooler.cleanup();
    await pg.oracleRls();
    const report = buildPoolerReport({
      run: pg.evidence.run, poolMode: 'session', variant: 'S-BASE', configHash: pooler.evidence.configHash,
      pgImage: { tag: pg.evidence.image.tag, id: pg.evidence.image.id },
      poolerImage: { tag: pooler.evidence.image.tag, id: pooler.evidence.image.id,
        indexDigest: pooler.evidence.image.repoDigests[0] ?? '', platformManifestDigest: pooler.evidence.image.platform },
    }, cases, { companionAbsent: pooler.evidence.cleanup.containerAbsent, pgAbsent: pg.evidence.cleanup.containerAbsent && pg.evidence.cleanup.networkAbsent },
    SESSION_CASE_IDS);
    await pg.cleanup();
    process.stdout.write(`${JSON.stringify(report)}\n`);
  } catch (error) {
    const code = error instanceof HarnessError ? safeCode(error) : poolerSafeCode(error);
    try { await pooler?.cleanup(); } catch { /* preserved in primary error above */ }
    try { await pg?.cleanup(); } catch { /* preserved in primary error above */ }
    process.stderr.write(`${JSON.stringify({ ok: false, code })}\n`);
    process.exitCode = scope.received() === 'SIGINT' ? 130 : scope.received() === 'SIGTERM' ? 143 : 1;
  } finally {
    if (local) await local.dispose();
    scope.dispose();
  }
}
await main();
