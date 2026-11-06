# 014 — Projeção fechada do relatório instalado

**INSTALLED_REPORT_CONTRACT_READY_FOR_DELTA_QA**, 05/11/2026. Remediação apenas de
**B014-TEST-CONTRACT-01 — AUTHORED_PENDING_QA**; não é bug de produto, teste falho ou
fechamento pelo autor. Frente `local-candidate-installed-report-contract`.

Fontes imutáveis: base4297f243…, delta6c27ad02…, efeito anterior
`997d726390d083def82f4d21c6564041ddb9d7d586de638cf76fd8ea745d46e1`;
blocker [014-installed-tests.md](014-installed-tests.md), JSON
`b270625f4bf259b4d238586bf78b0fa4751a906eb191340d8efa71749dcfc27f`.
QA `e388a449c34ffbf7a189c19c096c3fb1c6ecac5c23dda0103f7fcb2e3b19043f`
fechou DESIGN01/02/03 no desenho: **reutilizado, não reaberto**. Story014 InProgress,
012/013 Done, templates11 aplicados; nenhuma transição feita nesta frente.

## 1. Uso e fronteira da projeção

O suporte retorna `Promise<RuntimeReport>`. O entry Test2 recebe o objeto como
`unknown`, verifica shape/chaves exatas e os invariantes abaixo, depois compara
fatos, não somente `status/caseIds`. Tipos são compartilhados dentro do suporte
já previsto; não há novo export de função, callback, endpoint, arquivo de código
ou pacote. O JSON conserva o UTF8 completo dos tipos e overrides reconstruíveis.
Tipos:65 linhas/15.546 bytes, SHA-256
`2e9c3730f07e9891ba060051236b39a94f70d860ce62b4dbef6265c39306a2ca`.
Novo efeito canônico: `2470b3754ec9b4452e64eeaafbd63e4e6bff3cf370de8cbf202ca03c4574e832`.
São hashes documentais, não tgz, compilação ou runtime.

Consumer tem exatamente lanes `core-only,nest-esm,cli`; example tem `example,cli`.
A lane cli usa o sandbox já instalado da lane Nest/exemplo correspondente e aponta
seu `installationScope`; não instala fixture/peers/tsconfig extra. Seus gates de
tipos/build copiam a evidência real desse scope, não simulam outro checker. Cada
invocação continua usando o mesmo tgz/bindings; não há novo modo público.

`Observation` distingue valor observado (inclusive false/zero) de ausência. null só
tem os significados explicitados nos tipos. Um caso obrigatório que não começou
permanece NOT_RUN com motivo; não recebe PID0, status HTTP0, exit0 ou PASS fictício.
Se types G5 falhar, aquele scope não emite nem executa; casos runtime dependentes
ficam NOT_RUN/G5_BLOCKED, gate/lane BLOCKED. Nenhum waiver G3 se aplica ao consumer.

### Contrato TypeScript somente de tipos

```ts
export type LaneId = 'core-only' | 'nest-esm' | 'example' | 'cli';
export type InstallScope = Exclude<LaneId, 'cli'>;
export type NotObservedReason = 'NOT_STARTED' | 'G5_BLOCKED' | 'UPSTREAM_BLOCKED' | 'CANCELLED' | 'DEADLINE' | 'SPAWN_FAILED' | 'PROCESS_FAILED' | 'OUTPUT_LIMIT' | 'PARSE_FAILED' | 'NOT_APPLICABLE' | 'OUTER_RUNTIME_ACTIVE' | 'ORACLE_REJECTED' | 'NO_RESPONSE' | 'NATIVE_PID_UNEXPOSED';
export type Observation<T> = Readonly<{ kind: 'observed'; value: T }> | Readonly<{ kind: 'not-observed'; reason: NotObservedReason }>;
export type CaseOutcome = 'PASS' | 'FAIL' | 'BLOCKED' | 'INCONCLUSIVE' | 'NOT_RUN' | 'NOT_APPLICABLE';
export type Signal = 'SIGINT' | 'SIGTERM' | 'SIGKILL' | 'SIGHUP' | 'SIGABRT' | 'SIGBUS' | 'SIGFPE' | 'SIGILL' | 'SIGPIPE' | 'SIGSEGV' | 'OTHER';
export type ProcessObservation = Readonly<{ kind: 'not-run'; reason: NotObservedReason }> | Readonly<{ kind: 'started'; pid: Observation<number>; nativeExit: number | null; signal: Signal | null; closed: boolean; spawnFailed: boolean; deadlineHit: boolean; outputLimitHit: boolean }>;
export type CommandId = 'PACK' | 'LIBRARY_TYPES' | 'LIBRARY_BUILD' | 'INSTALL' | 'CI' | 'TYPES' | 'BUILD' | 'NEGATIVE_REMOVED' | 'NEGATIVE_REPAIRED' | 'ROOT_SMOKE' | 'WORKER' | 'CLI' | 'AUDIT';
export interface CommandEvidence { readonly ordinal: number; readonly id: CommandId; readonly laneId: LaneId | 'library'; readonly caseId: CaseId | null; readonly sanitizedArgv: readonly string[]; readonly cwdLabel: LaneId | 'root'; readonly startedAt: Observation<string>; readonly endedAt: Observation<string>; readonly process: ProcessObservation; readonly signalDelivery: Observation<Readonly<{ signal: 'SIGINT' | 'SIGTERM'; delivered: boolean; targetPid: number; afterSpawn: boolean }>>; readonly sanitizedOutputSha256: Observation<string>; }
export type Diagnostic = Readonly<{ code: `TS${number}`; location: Readonly<{ kind: 'file'; fileLabel: string; line: number; column: number }> | Readonly<{ kind: 'global' }>; messageSha256: string }>;
export interface StrictOptions { readonly strict: boolean; readonly skipLibCheck: boolean; readonly exactOptionalPropertyTypes: boolean; readonly noUncheckedIndexedAccess: boolean; readonly noEmitOnError: boolean; readonly module: 'NodeNext' | 'OTHER'; readonly moduleResolution: 'NodeNext' | 'OTHER'; }
export type CompilerCheck = Readonly<{ kind: 'not-run'; reason: NotObservedReason }> | Readonly<{ kind: 'checked'; source: Readonly<{ kind: 'command'; ordinal: number }> | Readonly<{ kind: 'verified-receipt'; sha256: string }>; process: ProcessObservation; diagnostics: readonly Diagnostic[]; diagnosticsComplete: boolean; options: StrictOptions; inputGraphSha256: string }>;
export type NegativeId = 'column' | 'relation' | 'value' | 'selected-result' | 'readonly-metadata' | 'pg-owned-no-native-query-alias' | 'pg-owned-query-view-no-transaction' | 'pg-owned-query-view-no-client' | 'pg-owned-no-setTransaction' | 'pg-owned-readonly-db' | 'pg-owned-nested-options' | 'pg-owned-no-savepoint-alias' | 'missing-access' | 'access-shape' | 'result' | 'pool' | 'bypass' | 'snapshot' | 'required-setting-key' | 'async-inject-arity' | 'async-tuple-types' | 'unsupported-useClass' | 'unsupported-useExisting-even-undefined';
export type NegativeChecks = Readonly<{ kind: 'not-run'; reason: NotObservedReason }> | Readonly<{ kind: 'checked'; caseIds: readonly NegativeId[]; baseline: CompilerCheck; removed: CompilerCheck; repaired: CompilerCheck; expectedSourceSha256: string; restoredSourceSha256: string }>;
export type G3TupleId = 'singlestore-driver-8' | 'singlestore-driver-9' | 'singlestore-session-9' | 'cockroach-policy-14' | 'cockroach-role-7' | 'pg-policy-14' | 'pg-role-8';
export interface G5LaneGate { readonly laneId: LaneId; readonly installationScope: InstallScope; readonly installCommandOrdinals: readonly number[]; readonly typecheck: CompilerCheck; readonly build: CompilerCheck; readonly negatives: NegativeChecks; readonly status: 'PASS' | 'FAIL' | 'BLOCKED' | 'NOT_RUN'; }
export interface Gates { readonly libraryG3: Readonly<{ check: CompilerCheck; admission: 'CLEAN' | 'EXACT_SEVEN_WAIVER' | 'BLOCKED' | 'NOT_RUN'; matchedTupleIds: readonly G3TupleId[] }>; readonly installedG5: readonly G5LaneGate[]; }
export type ProgramCaseId = 'I-AUTH/CANON' | 'I-SQL' | 'I-TX' | 'I-REUSE' | 'I-CONCURRENT' | 'I-TIMEOUT/LIMIT';
export type CoreCaseId = 'C-ROOT-IMPORT' | 'C-OPTIONAL-CLOSURE';
export type HttpSingleCaseId = 'H-GET-A' | 'H-GET-B' | 'H-NO-BEARER' | 'H-FAKE-BEARER' | 'H-NO-CLAIM' | 'H-BAD-CLAIM' | 'H-SPOOF-A-B' | 'H-DUPLICATE-HEADER' | 'H-BODY-TENANT' | 'H-BODY-EXTRA' | 'H-BODY-TYPE' | 'H-BODY-ID' | 'H-BODY-LARGE' | 'H-POST-A101' | 'H-POST-B102' | 'H-DUPLICATE-PK' | 'H-DUPLICATE-VALUE' | 'H-AFTER-ERROR';
export type HttpCaseId = HttpSingleCaseId | 'H-PARALLEL' | 'H-ABORT';
export type OracleCaseId = 'O-BASELINE18' | 'O-AFTER-PROBES18' | 'O-FINAL20' | 'O-COUNTERPROOFS';
export type CliCaseId = 'K-BIN' | 'K-HELP' | 'K-INVENTORY' | 'K-BASELINE' | 'K-DRIFT' | 'K-USAGE' | 'K-WRONG-PASSWORD' | 'K-UNSUPPORTED' | 'K-CANCEL';
export type CaseId = CoreCaseId | ProgramCaseId | HttpCaseId | OracleCaseId | CliCaseId;
export type SqlState = '22012' | '23505' | '42501' | '57014' | '25P02' | 'OTHER';
export interface AuthFacts { readonly missingWorkCalls: number; readonly deniedWorkCalls: number; readonly canonicalWorkCalls: number; readonly canonicalIdentityMatched: boolean; readonly canonicalSettingMatched: boolean; readonly canonicalDatasetMatched: boolean; }
export type SqlScenario = 'SELECT_A' | 'SELECT_B' | 'RELATION_A' | 'RELATION_B' | 'RAW_A' | 'RAW_B' | 'MISSING_SETTING';
export interface SqlFacts { readonly scenarios: readonly Readonly<{ id: SqlScenario; rowCount: number; childCount: number | null; datasetMatched: boolean; settingMatched: boolean | null }>[]; readonly role: Readonly<{ sessionEqualsCurrent: boolean; appRoleMatched: boolean; superuser: boolean; bypassRls: boolean; memberships: number; ownsObjects: boolean }>; }
export interface TxFacts { readonly rootThrowRejected: boolean; readonly rootRollbackRejected: boolean; readonly primaryIdentityMatched: boolean; readonly childRollbackRejected: boolean; readonly parentContinued: boolean; readonly parentIdentityMatched: boolean; readonly sqlFailureRejected: boolean; readonly sqlState: Observation<SqlState>; }
export type ReuseFrame = 'reuse-1-A' | 'reuse-2-B' | 'reuse-3-A';
export interface ReuseFacts { readonly trace: readonly Readonly<{ frameId: ReuseFrame; ordinal: number; pid: number; rowCount: number; settingMatched: boolean; datasetMatched: boolean }>[]; readonly outsideTransactionRows: number; }
export type ConcurrentFrame = 'concurrent-A' | 'concurrent-B';
export type BarrierEvent = Readonly<{ kind: 'entered'; frameId: ConcurrentFrame; ordinal: number }> | Readonly<{ kind: 'pid-observed' | 'settled'; frameId: ConcurrentFrame; ordinal: number; pid: number }> | Readonly<{ kind: 'barrier-released'; ordinal: number }>;
export interface ConcurrentFacts { readonly events: readonly BarrierEvent[]; readonly results: readonly Readonly<{ frameId: ConcurrentFrame; pid: number; rowCount: number; settingMatched: boolean; datasetMatched: boolean }>[]; }
export interface LimitFacts { readonly timeoutRejected: boolean; readonly timeoutSqlState: Observation<SqlState>; readonly closedGetterRejected: boolean; readonly suspendedParentRejected: boolean; readonly nestingSerialMatched: boolean; readonly sqlCancellationPromised: false; }
export interface ProgramFacts { readonly 'I-AUTH/CANON': AuthFacts; readonly 'I-SQL': SqlFacts; readonly 'I-TX': TxFacts; readonly 'I-REUSE': ReuseFacts; readonly 'I-CONCURRENT': ConcurrentFacts; readonly 'I-TIMEOUT/LIMIT': LimitFacts; }
export interface RootFacts { readonly exports: readonly string[]; readonly errorCode: string; readonly process: ProcessObservation; }
export type OptionalCategory = 'NEST_COMMON' | 'NEST_CORE' | 'NEST_PLATFORM_EXPRESS' | 'REFLECT_METADATA' | 'RXJS' | 'OTEL' | 'CACHE' | 'BROKER' | 'EXTRA_DRIVER';
export interface OptionalFacts { readonly physicalInventorySha256: string; readonly categories: readonly Readonly<{ category: OptionalCategory; packageNames: readonly string[]; installedCount: number; resolvable: boolean }>[]; }
export interface RedactionFacts { readonly checked: boolean; readonly leakDetected: boolean; }
export interface DatasetFacts { readonly parentCount: number; readonly relatedParentCount: number; readonly childCount: number; readonly matched: boolean; }
export interface HttpFacts { readonly method: 'GET' | 'POST'; readonly route: '/parents'; readonly status: Observation<number>; readonly responseCompleted: boolean; readonly bodyShapeMatched: Observation<boolean>; readonly dataset: Observation<DatasetFacts>; readonly redaction: RedactionFacts; }
export type ParallelRequestId = 'p-a1' | 'p-b1' | 'p-a2' | 'p-b2' | 'p-a3' | 'p-b3' | 'p-a4' | 'p-b4';
export interface ParallelFacts { readonly requests: readonly Readonly<{ requestId: ParallelRequestId; response: HttpFacts }>[]; }
export interface AbortFacts { readonly method: 'GET'; readonly route: '/parents'; readonly socketOpened: boolean; readonly abortObserved: boolean; readonly requestClosed: boolean; readonly socketClosed: boolean; readonly responseStatus: Observation<number>; readonly followup: HttpFacts; readonly sqlCancellationPromised: false; }
export interface OracleFacts { readonly stage: 'baseline' | 'after-probes' | 'final'; readonly expectedRowCount: 18 | 20; readonly validatedRowCount: Observation<number>; readonly matched: boolean; readonly order: 'PROFILE_THEN_IDENTITY_LEXICAL'; }
export interface CounterproofFacts { readonly cases: readonly Readonly<{ kind: 'dataset' | 'missing-row' | 'policy'; detected: boolean; restored: boolean; validatedRowCount: Observation<number> }>[]; }
export type CliStatus = 'conformant' | 'findings' | 'usage-error' | 'execution-error' | 'inconclusive' | 'unsupported' | 'cancelled';
export type CliFinding = 'ARGV_INVALID' | 'INVENTORY_INVALID' | 'CATALOG_DRIFT' | 'EXECUTION_FAILED' | 'EVIDENCE_INSUFFICIENT' | 'SURFACE_UNSUPPORTED' | 'CANCELLED';
export type CliCheck = 'inventory-v1' | 'catalog-roles' | 'catalog-tables' | 'catalog-policies' | 'catalog-grants';
export interface CliFacts { readonly command: 'help' | 'inventory' | 'doctor'; readonly process: ProcessObservation; readonly jsonParsed: boolean; readonly jsonSchemaVersion: Observation<number>; readonly reportCommand: Observation<'inventory' | 'doctor' | null>; readonly reportStatus: Observation<CliStatus>; readonly findings: readonly CliFinding[]; readonly findingCount: Observation<number>; readonly checksExecuted: readonly CliCheck[]; readonly scope: Observation<Readonly<{ schemas: number; tables: number }>>; readonly helpTextMatched: Observation<boolean>; readonly redaction: RedactionFacts; }
export interface BinFacts { readonly process: ProcessObservation; readonly target: Observation<'dist/cli/main.js' | 'OTHER'>; readonly containedLink: boolean; readonly shebangMatched: boolean; readonly executable: boolean; readonly packageName: string; readonly packageVersion: string; readonly redaction: RedactionFacts; }
export type FactsFor<K extends CaseId> = K extends ProgramCaseId ? ProgramFacts[K] : K extends 'C-ROOT-IMPORT' ? RootFacts : K extends 'C-OPTIONAL-CLOSURE' ? OptionalFacts : K extends HttpSingleCaseId ? HttpFacts : K extends 'H-PARALLEL' ? ParallelFacts : K extends 'H-ABORT' ? AbortFacts : K extends 'O-COUNTERPROOFS' ? CounterproofFacts : K extends OracleCaseId ? OracleFacts : K extends 'K-BIN' ? BinFacts : CliFacts;
export type CaseResultFor<K extends CaseId> = Readonly<{ caseId: K; outcome: CaseOutcome; observations: Observation<FactsFor<K>> }>;
export type CaseResult = { readonly [K in CaseId]: CaseResultFor<K> }[CaseId];
export type ProgramCaseResult = { readonly [K in ProgramCaseId]: CaseResultFor<K> }[ProgramCaseId];
export interface ProbesDoneMessage { readonly protocolVersion: 1; readonly runId: string; readonly sequence: number; readonly kind: 'PROBES_DONE'; readonly cases: readonly ProgramCaseResult[]; }
export interface ChildCounts { readonly spawned: number; readonly closed: number; readonly activeAtEnd: number; readonly streamsOpenAtEnd: number; readonly forcedTermination: boolean; }
export interface LaneReport { readonly id: LaneId; readonly installationScope: InstallScope; readonly artifactSha256: Observation<string>; readonly artifactSha512: Observation<string>; readonly sri: Observation<string>; readonly installedContentManifestSha256: Observation<string>; readonly packageName: Observation<string>; readonly packageVersion: Observation<string>; readonly lockSha256: Observation<string>; readonly graphSha256: Observation<string>; readonly compilerExit: Observation<number>; readonly diagnostics: readonly Diagnostic[]; readonly caseIds: readonly CaseId[]; readonly caseResults: readonly CaseResult[]; readonly children: ChildCounts; readonly status: CaseOutcome; }
export interface CandidateIdentity { readonly schemaVersion: 1; readonly package: Readonly<{ name: string; version: string; private: true; license: 'UNLICENSED' }>; readonly artifact: Readonly<{ basename: string; sha256: string; sha512: string; sri: string; bytes: number }>; readonly inputsSha256: string; readonly buildReceiptSha256: string; readonly contentManifestSha256: string; readonly files: readonly Readonly<{ path: string; bytes: number; sha256: string; mode: number }>[]; readonly packAuthoritySha256: string; }
export type FailureCode = 'INPUT_INVALID' | 'IDENTITY_MISMATCH' | 'COMPILER_FAILED' | 'WORK_FAILED' | 'PROTOCOL_FAILED' | 'ORACLE_FAILED' | 'PROCESS_FAILED' | 'DRAIN_FAILED' | 'OWNERSHIP_FAILED' | 'CLEANUP_FAILED' | 'LEASE_FAILED' | 'CANCELLED' | 'DEADLINE';
export interface CleanupReport { readonly primaryPresent: boolean; readonly primaryCode: FailureCode | null; readonly cleanupCodes: readonly FailureCode[]; readonly cancelledSignal: Signal | null; readonly deadlineHit: boolean; readonly processGroupEmpty: Observation<boolean>; readonly closeAcknowledged: Observation<boolean>; readonly fixtureContainerId: Observation<string>; readonly fixtureNetworkId: Observation<string>; readonly fixtureRemoved: Observation<boolean>; readonly transientRemoved: Observation<boolean>; readonly uncertain: boolean; }
export interface SupervisorFacts { readonly pid: Observation<number>; readonly pgid: Observation<number>; readonly childExit: number | null; readonly childSignal: Signal | null; readonly groupEmpty: boolean; readonly escalated: boolean; readonly deadlineHit: boolean; readonly spawnFailed: boolean; }
export interface RetainedArtifact { readonly kind: 'tgz' | 'candidate-identity' | 'candidate-authority' | 'lane-result' | 'uncertain-control'; readonly pathLabel: string; readonly sha256: Observation<string>; readonly bytes: Observation<number>; }
export interface RuntimeReport { readonly schemaVersion: 1; readonly phase: 'entry-return' | 'wrapper-final'; readonly runId: string; readonly mode: 'consumer' | 'example'; readonly artifactIdentity: Observation<CandidateIdentity>; readonly inputFreezeSha256: string; readonly invocationBindingSha256: string; readonly packAuthoritySha256: string; readonly commands: readonly CommandEvidence[]; readonly lanes: readonly LaneReport[]; readonly gates: Gates; readonly cleanup: CleanupReport; readonly supervisor: Observation<SupervisorFacts>; readonly retainedArtifacts: readonly RetainedArtifact[]; readonly outcome: 'LOCAL_CANDIDATE_READY_FOR_QA' | 'BLOCKED_EXPERIMENTAL' | 'FAILED' | 'CANCELLED' | 'UNCERTAIN'; }
```

Todos os objetos/variantes têm `additionalProperties:false`; mapas acima são uniões
de keys literais, não `Record<string,unknown>`. Shape TS não valida JSON por si só.
Strings de digest são hex lowercase64/128 ou SRI SHA512 conforme campo; timestamps
RFC3339, ordinals/contadores inteiros seguros não negativos e PIDs/ordinals de eventos
positivos. Compiler009 não expõe necessariamente PID no record/receipt: usar
not-observed/NATIVE_PID_UNEXPOSED, não inventar PID nem descartar seu exit nativo real.
Subprocessos próprios CLI/worker e supervisor expõem PID quando criados; spawn
falho não ganha PID0. Status HTTP observado é100–599. Nenhum membro diagnóstico leva mensagem
bruta: `fileLabel` é relativo (`consumer/...`, `package/...`, `dependency/...`), sem
home/DSN; line/column positivos ou localização global explícita. messageSha256 vem
da mensagem sanitizada, nunca hash de segredo/SQL row. O classifier009 original usa
seu raw privado integral; normalização **só da projeção**, não aceite G5.

## 2. Quem mede, o que atravessa IPC e o que o entry compara

| Produtor | Fatos e transporte | Asserts independentes do entry |
| --- | --- | --- |
| Worker, queries/callbacks reais | PROBES_DONE.cases, copiado sem perda a lane.caseResults | IDs/tipos, PIDs, eventos/ordem e contadores; não aceita passed/PASS sem observações |
| Worker, dados/roles/causas privados | Comparações internas de datasets/metadata e Object.is; retorna somente flags/contagens/SQLSTATE whitelist | Compara flags e contagens ao contrato fixo; limite de confiança explícito, não reabre dados/erros |
| Parent, HTTP real | status/method/route, fechamento e comparações privadas do body | Compara status à tabela, contagens exatas/closure/redaction; nunca headers/token/body bruto |
| Parent, bin instalado/CLI real | nativeExit/signal, parse JSON/status/codes/checks/scope e redaction | Exits/status/codes/escopo, bin target/name/version contra artifact; não usa exit declarado pelo CLI |
| Parent, oracle010 fechado | await oracleRls/counterproofRls; cardinalidade validada só após resolução | 18 baseline/pós-probes,20 final e3 contraprovas restauradas; nenhum SQL admin novo |
| Parent, processos próprios | spawn/close/streams/forced reais por lane | Inteiros coerentes, activeAtEnd=streamsOpenAtEnd=0 e spawned=closed ao concluir |
| Wrapper após supervisor009 | Atualiza phase, supervisor/processGroupEmpty e cleanup pós-grupo | Wrapper/QA compara groupEmpty real; entry não exige prova impossível da própria saída futura |

`PROBES_DONE` conserva common keys version/run/sequence/kind, substitui o payload
antigo `cases[{id,passed}],reusePid,concurrentPids` por **somente cases tipados acima**.
Guard real valida exatamente seis IDs programáticos únicos, seus objetos/variantes
fechados, limites e estados herdados; protocolo continua<=32KiB. Sem field avulso,
novo callback, observer de driver, endpoint, raw rows ou alteração de actions/cleanup.
Conclusão controlada com falha pode emitir DONE com casos anteriores observados,
caso falho FAIL e posteriores NOT_RUN/UPSTREAM_BLOCKED; DONE não significa PASS.
Falha catastrófica usa FAILED herdado. Se RUN_PROBES foi enviado mas nenhum DONE
chegou, os seis outcomes são INCONCLUSIVE/PROCESS_FAILED: execução desconhecida,
não NOT_RUN fictício. NOT_RUN só quando não iniciou por fato conhecido. Preservar
fatos efetivamente recebidos, nunca inventar PID ou resultado de pacote perdido.

**I-REUSE:** exatamente reuse-1-A→reuse-2-B→reuse-3-A, ordinals estritamente
crescentes, pid seguro>0 e igual nos três frames; rowCount1/settings/dataset true;
outsideTransactionRows0. Slots/frameIds são labels fixos do teste, não identidades
de principal/tenant recebidas da aplicação.

**I-CONCURRENT:** sete eventos exatamente: entered+pid-observed+settled para cada
frame e um barrier-released. Um ordinal monotônico local avança no ponto real de
entrada, após await do PID, ao liberar a barreira e após trabalho settle. Para cada
frame: entered < pid-observed < release < settled; ambos pid-observed antes do mesmo
release. PIDs positivos distintos entre frames, iguais entre evento/result do mesmo
frame; dois resultados rowCount1/settingMatched/datasetMatched true. Não gerar trace
depois do fato a partir de booleans, sleeps ou sort que reordene a execução observada.

**Demais programáticos:** missingWorkCalls=deniedWorkCalls0, canonicalWorkCalls1 e
três flags canônicas true. SQL tem exatamente sete scenarios únicos; SELECT/RQB/raw
A/B rowCount1, relations childCount1, demais childCount null; missing rowCount0.
Role: equality/appRole true, superuser/bypass/ownsObjects false, memberships0.
TX exige flags de root/child/continuação/identidade/rejeição true e erro SQL conhecido
22012 (divisão por zero confiável, sem expor statement); timeout esperado57014 e
flags de getter/parent suspenso/nesting true, sqlCancellationPromised false.
Flags de dados/identidade correspondem aos asserts privados reais, não garantias
criptográficas sobre callbacks hostis. Eventos e números dão ao entry as distinções
que a projeção anterior perdia; não alegam reexecutar internals sem observá-los.

## 3. Expectativas fixas de lanes/casos

Core-only exige C-ROOT-IMPORT e C-OPTIONAL-CLOSURE. Root exports exatamente TenancyError,
errorCode TENANT_ACCESS_REQUIRED e processo real exit0/closed/sem sinal/deadline.
As nove categorias opcionais aparecem uma vez cada, installedCount0, packageNames
vazio/resolvable false e inventory hash observado; required pg/Drizzle/types e sua
closure normal não entram como drivers extras opcionais. Classificação física e
de resolução é medida, não só snippets.

Nest-esm/example exigem os seis I-*, todos H-* e os quatro O-*; cli exige todos K-*.
São nomes explícitos dos cenários já previstos, não rotas/capacidades novas. caseIds
é lista de todos os resultados requeridos, **não contagem de executados**; deve ser
idêntica à lista única de caseResults. Ausência/duplicata/extra é relatório inválido.
NOT_APPLICABLE não aprova caso obrigatório; PG/HTTP não entram na lista core-only.

| Casos HTTP | Método/status fixos para o entry |
| --- | --- |
| H-GET-A/B | GET200; parent/relatedParent/child counts1/1/1 e matched true |
| H-NO-BEARER/FAKE-BEARER | GET401 |
| H-NO-CLAIM/BAD-CLAIM | GET400; BAD inclui claim fora A/B/alias inválido |
| H-SPOOF-A-B | GET403 |
| H-DUPLICATE-HEADER | GET400 ou403, nunca leitura autorizada |
| H-BODY-TENANT/EXTRA/TYPE/ID | POST400 |
| H-BODY-LARGE | POST413 |
| H-POST-A101/B102 | POST201; returning privado exato, parentCount1; relations não aplicáveis ao returning |
| H-DUPLICATE-PK/VALUE | POST500 sanitizado |
| H-AFTER-ERROR | GET200 A, counts2/2/1 e matched true |
| H-PARALLEL | exatamente p-a1/b1/a2/b2/a3/b3/a4/b4, oito GET200 pré-writes, counts1/1/1 |
| H-ABORT | socket abriu, abort/close request/socket observados, followup GET200 A2/2/1; status do abort pode NO_RESPONSE; nunca promessa cancelSQL |

Todas as respostas recebidas exigem responseCompleted/bodyShapeMatched e redaction
checked=true/leakDetected=false. POST201 publica contagem do returning via dataset
parentCount1, relatedParentCount0/childCount0; comparação privada exata no parent.
Rejeições não têm dataset (not-observed/NOT_APPLICABLE). Se abort/sinal não foi
observado, INCONCLUSIVE e fatos reais, não sucesso forçado. A ordem prevista é
baseline/contraprovas → probes → oracle18 → GETs/parallel/negações → dois POSTs
válidos → erros/GET/abort → oracle20. Cada caseId aparece uma vez, não retry.

O-FINAL20 representa baseline18 + os dois writes HTTP explícitos. `validatedRowCount`
é cardinalidade **comprovada pela igualdade do oracle fechado**, não COUNT inventado:
ler evidence.oracleRows somente após o await correspondente resolver. Em rejeição,
matched=false e ORACLE_REJECTED, não reutilizar18/20 de chamada anterior. Ordenação
perfil text/uuid/override e identity lexicográfica continua interna ao oracle.
O-COUNTERPROOFS contém dataset/missing-row/policy, cada await detectou/restaurou e
novo oracle validou18; o boolean sticky do helper não substitui observar cada call.

| Caso CLI | Processo/JSON esperado |
| --- | --- |
| K-BIN | target dist/cli/main.js/link contido/shebang/executable; smoke help exit0; packageName/version observados iguais ao artifact |
| K-HELP | help exit0/text, helpTextMatched; JSON/scope/status not-observed/NOT_APPLICABLE |
| K-INVENTORY | inventory exit0/conformant, inventory-v1, scope1schema/2tables |
| K-BASELINE | doctor exit0/conformant, quatro catalog checks, scope1/2 |
| K-DRIFT | doctor exit1/findings com CATALOG_DRIFT |
| K-USAGE | exit2/usage-error com ARGV_INVALID ou INVENTORY_INVALID |
| K-WRONG-PASSWORD | mesmo target owned, exit3/execution-error com EXECUTION_FAILED |
| K-UNSUPPORTED | exit4/unsupported ou inconclusive, SURFACE_UNSUPPORTED ou EVIDENCE_INSUFFICIENT |
| K-CANCEL | sinal entregue/encerramento observado pelo parent, exit5/cancelled com CANCELLED; não143 como PASS |

Para cancel CLI, signal em ProcessObservation é **sinal de término**, não envio:
nativeExit5/signal null significa término tratado. O parent registra entrega no comando
ordinal CLI correspondente: signalDelivery.delivered é retorno real de child.kill,
afterSpawn observa spawn e targetPid deve coincidir com process.pid.value observado.
Sem inferir envio de exit5. Todo CLI exige redaction verificada e processo fechado;
casos JSON exigem schemaVersion1, enums/codes válidos, findingCount observado igual
ao comprimento de findings, counts/checks coerentes. Falha de parse/schema mantém
campos ausentes como not-observed/PARSE_FAILED, não findingCount0 fictício.
Não executar nova bateria013 nem inventar --version; campos derivam das invocações
instaladas existentes. Inventário/doctor continuam read-only, não prova RLS.

## 4. Compilador, gates, origem e finalização

Gates separa libraryG3 de installedG5. CLEAN exige native0/zero diagnósticos;
EXACT_SEVEN_WAIVER só os sete IDs/tuplas originais, native1, jamais G3/TSC PASS.
Cada gate G5 exige install/ci realmente exit0, types e build nativos0, diagnostics
completos/vazios, strict/EOPT/noUnchecked/noEmitOnError true e skipLibCheck false.
O override emissor009 segue só na biblioteca; nenhum consumer recebe essa exceção.
Lane.compilerExit/diagnostics são cópias do seu typecheck, não canal de evidências
diversas. Os23 negativos e hashes fonte restaurada permanecem obrigatórios somente
em nest-esm: baseline0, removed1/23 rejeições localizadas, repaired1/23 TS2578, sem
outros diagnósticos. Demais scopes usam negatives NOT_APPLICABLE, não execução fake.

`gates` não amplia triagem jurídica/audit: comandos AUDIT guardam processo/saída
sanitizada; políticas e evidências supply chain anteriores ficam próprias, sem
aprovação por exit/campo genérico. Primário falsy/cleanup/UNCERTAIN seguem os guards
aceitos; esta projeção não altera nenhum predicado de teardown.

Retorno do suporte é phase entry-return: supervisor/processGroupEmpty são
not-observed/OUTER_RUNTIME_ACTIVE, pois o entry ainda vive. Ele pode e deve exigir
children próprios drenados, ACKs, ausência de streams e fixture/transient removidos
quando aplicável. Wrapper-final só é escrito pelo wrapper após o supervisor original
retornar, usando PID/PGID/exit/groupEmpty/escalation reais e o mesmo run/bindings.
Não inventar groupEmpty=true dentro do grupo ativo; wrapper/QA valida esse estágio.
Erro de shape/fato incoerente não vira G5 PASS; limitar/redigir primeiro, preservar
resultado FAILED/UNCERTAIN com códigos fechados. Nenhum raw Error, row, SQL/params,
principal, token, credencial, env ou endpoint atravessa relatório/PROBES_DONE.

Fonte confiável é o worker/parent de testes admitido e o IPC próprio já definido,
não prova criptográfica contra código hostil do mesmo OS. Entry compara fatos
numéricos/ordens/exits e expectativas independentes; comparação semântica privada
de dados/causas permanece no owner que efetivamente os observou. Não introduzir
proxy, instrumentation de driver, callback ou API admin para fingir independência total.

## 5. Entrega delimitada

Execuções R1 leituras dirigidas blocker/base/delta/QA; R2 hashes/reconstrução997d;
R3 patches destes dois records; R4 readback/canonicalização/hash em RAM. Repetição
classificada **finding**, não retrabalho de prompt. Uma tentativa de patch final
usou contexto textual inexistente e foi recusada atomicamente; corrigido só o hunk,
**falha própria de edição**, não produto/teste. Sem código dos cinco targets,
Dev WIP/Test source, manifests/outputs/receipts ou recursos alheios lidos.
Sem npm/JS/TSC/test/build/pack/install/audit/rede/HTTP/PG/Docker. Sem TMP/children de
produto/Pool/socket/container/rede: cleanup0 por não alocação. DESIGN01/02/03 fechados
pelo QA anterior; B014 continua pendente de QA do delta. Metadados privados/UNLICENSED,
pins/G3/G5/licenças pendentes inalterados; tgzDigest:null. Memória consultada: sim,
contexto/records já consultados reutilizados, sem escrita. Parada nestes dois records.
