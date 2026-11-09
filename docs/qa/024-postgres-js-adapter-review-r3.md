# Story024 / X02-04 — QA independente R3

**FAIL — `deliveryApproved: false`.** Lint/typecheck/tooling **native0**;
`npm test` **native1**, **2190/2219 passaram,29 falharam**, cancelados/skipped/todo0.
Early stop antes de build, source SQL024, consumer e example. Nenhum witness real
source/instalado executado. Story permanece **Review**, sem edição QA de story/ledger.

Motivo novo: remediação **F024-R2-01** nos quatro paths de testes e candidato34 R3.
Não é rerun do mesmo código. R1 FAIL/37 e R2 FAIL/49 preservados integralmente.
Workdir exclusivo de todos os comandos:
`/Users/satanare/.local/share/opencode/worktree/a98b0a/x02`.
Provas: [`evidence/024-postgres-js-adapter/r3/`](evidence/024-postgres-js-adapter/r3/).

## F024-R3-01 — locality do validator exclui os14 negativos da fixture024

**Prioridade alta; blocker de validação/distribuição, não vazamento SQL medido.**
Os29 failed tests compartilham o mesmo stack nativo:
`R014_REPORT_REJECTED → sameSet → negativeLocals → checkPassedCase →
assertInstalledCase → checkedCaseData → makeScope → fullReportFixture`.
Falham ao construir o positivo sintético da lane postgres-js-esm, antes das
contraprovas dos respectivos testes. Lista nominal/locations e brutos em
`unit-finding-analysis.json`, `units-analysis.json`, `units.stdout.log`.

**Causalidade verificada por leitura dos mesmos inputs, sem segundo teste:**

1. `packages/tenancy/tests/installed-consumer.integration.ts:599` aplica
   `negativeLocals` ao removed/repaired de PJ04-INSTALLED.
2. Esse helper`:858–862` só considera local um diagnóstico de
   `consumer/.../contracts.types.ts`, preservando seu contrato legado.
3. A fixture nova declara os14 diagnósticos de `consumer/src/main.ts` em
   `packages/tenancy/tests/package-content.test.ts:960–964`; seu baseline é vazio.
4. Assim, **local0**, quatorze diagnósticos restantes comparados ao baseline0:
   `sameSet` rejeita. O próprio branch024`:604–606` exige `consumer/src/main.ts`,
   mas nunca chega a essa checagem para esse positivo.

Não é apenas um erro do catálogo sintético: por leitura, o mesmo selector também
rejeitaria os diagnósticos legítimos desse arquivo na instalação real. **Essa
instalação não foi executada**, portanto não reporto um erro instalado medido.
Não reabrir ou culpar as entregas antigas pelos nomes014/017/021/022 dos testes
afetados: a causa compartilhada é a nova composição024 do positive fixture.

Remediação bounded pelo autor em
`packages/tenancy/tests/installed-consumer.integration.ts` e contraprovas em
`packages/tenancy/tests/package-content.test.ts`: separar/parametrizar o path local
**exato e independente por lane**, reconhecendo `consumer/src/main.ts` só na024.
Preservar contratos antigos contracts.types.ts, baseline/dependency equality,
14 IDs/códigos/linhas/colunas/source hashes/process ordinals e removed/repaired.
Não generalizar todo prefixo consumer, ignorar diagnósticos, reduzir contagem ou
alterar baseline para autoaprovar o candidato. Exigir positivo coerente e negativos
de fonte/diagnóstico estranho. QA não aplicou correção nem repetiu produto.

## Findings anteriores e recortes medidos

- **F024-R2-01 fechado no sintoma reportado:** zero diagnósticos, native tsc0 e
  **CLEAN**, todos os145 da R2 desapareceram no checker global real. Não é suposição
  de cascata; não houve relaxamento de flags/patch novo ou fallback de waiver.
- **F024-R1-01:** lint0 permanece;18 unit tests do adapter/ownership passaram,
  incluindo presença de undefined, identidade/dedupe, ports de close/stats e gates.
  Não confundir esses ports com prova do cleanup SQL do corpus completo.
- **F024-R1-02 permanece OPEN/NOT_MEASURED** source e instalado. Os9 unit tests
  sintéticos do parser passaram: splits/bytewise/coalescing, C inteiro não enviado,
  suffix, canaries opacos, bounds/EOF/cstring, backpressure e terminal. **Não são
  tráfego PostgreSQL, outcome SQL, oracle ou prova de isolamento.**
- Três contraprovas unitárias PJ04-PACK de templates, ausências físicas sintéticas
  e peers/Drizzle passaram. PJ04-INSTALLED e retained022 falharam na construção do
  positivo acima; suas mutações de report posteriores **não foram aprovadas**.

A lista independente dos quatro witnesses/24 roots e seus oracles foi reutilizada
de `r2/wire-expectations-independent.json`, SHA256
`63802e1b9117eb75da5057ddcfc1af7e613f4069b0f13a367b0da5249e794b84`:
COMMIT-LOST-ACK, ROOT-ROLLBACK-ERROR, ROOT-ROLLBACK-UNDEFINED, CHILD-RECOVERY com
prefixo PJ04-WIRE-. Nenhum rodou. Target C12/14 bytes, zero enviado, pending no hold,
oracle commit1 ou rollback0+samePK probe, primário primeiro inclusive undefined,
secundário distinto/child taint, close/stats0/PID novo e ordem causal do§12 continuam
obrigatórios. Nenhuma aceitação artificial de NOT_MEASURED; API individual ACKs
continua NOT_EXPOSED e caller de COMMIT perdido continua unknown, mesmo com oracle.

## Freeze e evidências frescas

- Seção selecionada: **“Manifest candidato R3 — 34 inputs após F024-R2-01, não
  altera F02/R2”**.34/34 iguais antes/depois, agregado
  `de2cb41b1cc443bf04ce89a93aefffbff56ee1932dc2380642ef52c27aff0390`.
  Não foram usadas as tabelas32R1/34F02 como freeze atual.
- Exatamente quatro deltas de teste contraR2; **produção7 e core21 intocados**.
  Core digest `92ff7b0e15b02d96fefdc6c9ad108f7835bf094e2ac220703248d2ce8aa415e6`.
- Snapshot global184 inputs, incluindo docs024 pertinentes, antes/depois iguais:
  `db5d185a634e227f7d868fa22602ca3b110eeb3e2cbfe7c2104640be2513445b`.
- Dependências10012 arquivos iguais antes/depois:
  `9efab85ac9ffaad7261586e51e324b72cb1d8984f443da60a209d9feb868e954`.
  Patches020/022 existentes apenas inspecionados, não reaplicados no workspace.
- Checker fresco10173 inputs/1278 arquivos de grafo, strict/EOPT/noEmitOnError true,
  skipLibCheck false, NodeNext. **CLEAN/native0**; nenhum diagnóstico admitido.
- Pretest normal: full/target/emitter/wrapper native0/CLEAN, **108 arquivos emitidos**
  com hashes atuais conferidos; negativos source removed16/native1 e
  repaired16×TS2578/native1 preservados. Isso é preparo, **npm test continua FAIL**.
  Receipt test foi revogado pelo runner após runtime1; staging removido. Não
  reconstruí receipt nem executei .test-dist diretamente para avançar.
- Node26.13.0/npm11.20.0 medidos; pins físicos TypeScript7.0.2, DrizzleRC.5,
  postgres4.1.0, pg/@typespg8.23.1, Nest12.3.3, mysql2@3.24.6 preservados.
  Nenhum novo driver runtime/MySQL, install no workspace ou upgrade. Não alego
  ausência física de mysql2 na nova fixture nem ausência real dos peers sem instalação.

Provas: before/after-freeze/dependencies, `scope-analysis.json`,
`typecheck-analysis.json`, `pretest-analysis.json`. Build receipts copiados pelo
coletor são **históricos**, não build novo024. Receipts typecheck/pretest desta R3
são novos, não cópias promovidas de022/R2.

## Execuções — uma sequência por candidato

Coletor R2/cadeia selada R1–023–022 reutilizados, `superviseRuntime` existente.
Node/npm absolutos em `/Users/satanare/.nvm/versions/node/v26.13.0/bin/`, PATH
pinado, HOME/TMPDIR/cache/npmrc owned, env saneado sem DSN/secrets. Budget900000ms,
timeout externo0/background notificado, sem polling, timeout ou escalation.

| Comando | Motivo | UTC08/11/2026 | Native/child | PID=PGID |
| --- | --- | --- | --- | ---: |
| `node --version` | Runtime |06:04:26.961–27.052|0/0|19975|
| `npm --version` | npm |06:04:27.053–27.255|0/0|19977|
| `npm run lint` | Candidato remediado/F01 |06:04:32.834–33.465|0/0|20063|
| `npm run typecheck` | Verificar todos145/F024-R2-01 |06:04:33.522–35.965|0/0 CLEAN|20103|
| `npm run test:tooling` | Guards/recipes desta composição |06:04:36.008–06:06:06.322|0/0;29/29|20162|
| `npm test` | Primeira suíte unitária024 admitida |06:06:06.376–06:07:06.108|**1/1;2190/2219**|21187|

Inner runtime unitário PID=PGID **21332**, child/native1, signal/spawnError/stopReason
null, groupEmpty true. Não confundir esse erro com supervisão/coleta.
Compiler/pretest e suas contraprovas internas são preparações protocolares dos
runners, não invocações manuais duplicadas. Git diffcheck readonly dos quatro
paths0; leituras/snapshots/análise/seal não são reruns de produto.

**NOT_RUN:** build, test:postgres-js-adapter, test:consumer e example com mesmo
artifact. Não existe tgz R3/path/dev/ino/SRI novo ou installed validator/
checkRetainedEmissions/sentinela pg a aprovar. Sem replay B3/fullSQL023/HTTP.

Units stdout SHA256 `5398d76423344d70d341615b98624ea6397251d4e3489dec21fb8d9f06de3d0a`;
stderr `c8d50e49cb7e90fc965859c3470f28b63a2246d01d4f1f32a1c94b6f1757f24f`.
Todos argv/env/UTC/native exits/signals/raw hashes em `execution-summary.json` e
`*-launch/invocation/supervisor.json`; brutos integrais preservados.

Uma rodada por **finding/código novo**, zero rerun. **Falha própria de análise**:
primeira extração do spec reporter incluía cabeçalhos/detalhes repetidos e stdout
de resumo excessivo; leitor reduzido aos29 blocos finais test-at, conferidos com
contador nativo29. Resumos de metadados também foram limitados. Apenas análise dos
mesmos brutos, sem alterar raw/reexecutar produto. Sem retrabalho de prompt/delegação.

## AC01–AC18 — sem PASS integral

| AC | Estado independente R3 |
| --- | --- |
| AC01 TYPE | Source CLEAN/inferência/negativos preservados; **instalado pendente**, não AC completo. |
| AC02 CAPTURE | Unit capture/binding passou; matriz real source/instalado pendente. |
| AC03 AUTH | Unit denied/deferred-shutdown/empty passou; SQL acquire0/reentry/composição pendente. |
| AC04 SETUP | Unit ACK shape passou; preflight/resíduo/setters reais não executados. |
| AC05 DATA | BLOCKED: role/policies/oracles/CRUD024 não medidos. |
| AC06 PREPARE | BLOCKED: catálogo/wire true/false/reconnect024 não medidos. |
| AC07 NESTED | BLOCKED: savepoints/orphan/transitive drain reais não exercitados. |
| AC08 PRIMARY | Unit Object.is/undefined passou; fault/recovery causalF02 pendente. |
| AC09 FAULT | BLOCKED: disconnect/timeout/COMMIT/rollback reais não executados. |
| AC10 UNKNOWN | **NOT_MEASURED**: parser sintético não é COMMIT lost-ACK real. |
| AC11 OWN | Unit identity/tombstone/nonfresh passou; faults reais pendentes. |
| AC12 GATE | Unit ports quarantine/stats/FAULTED passou; callback/native race real pendente. |
| AC13 CONCURRENT | BLOCKED: dois Sqls SQL victim/witness não executados. |
| AC14 SHUTDOWN | Unit states/auth tardia passou; lifecycle SQL/consumer pendente. |
| AC15 SEMANTICS | BLOCKED: OIDs/raw/schema/codecs reais não medidos. |
| AC16 PACK | **FAIL validator/positivo de reportF024-R3-01**; build/instalação não executados. |
| AC17 CLEANUP | QA/unit process cleanup confirmado;24 roots SQL/oracle/close não medidos. |
| AC18 PG-SENTINEL | BLOCKED: core21 igual não substitui pacote instalado fresh. |

## Cleanup na mesma execução e retenção

Seis grupos externos **19975,19977,20063,20103,20162,21187** e inner **21332**
vazios pelo supervisor e novamente ausentes por readonly kill(-PGID,0)=ESRCH.
Seis launcher scratch roots/dev/ino e conteúdo efêmero ausentes; leases workspace/
patch e staging ausentes. IDs/paths e verificações em `cleanup-runtime.json` e
`cleanup-processes.json`. Não houve prefix prune ou cleanup de recurso alheio.

**Lanes SQL/instalação024 não iniciadas:**0 PostgreSQL backends024,0 containers,
0 networks,0 install roots,0 wire witnesses/pairs/listeners/roots do corpus real.
Os units024 criaram **sete Sql nativos lazy** em127.0.0.1:1 (seis adapter +um
ownership), sem aquisição SQL, com end awaited em finally; todos esses testes
passaram e processo/grupo não sobreviveu. Não relato “zero Sql” nem contagem zero
de todos sockets da suíte legada. Outros efêmeros de tooling/units ficaram sob
grupos/scratch owned encerrados; ausência de processo/árvore confirmada, sem
inventário nominal por objeto legado. **Não é prova de cleanup de24 pools SQL.**
Outputs normais e evidências persistem intencionalmente; nenhum resíduo owned aberto.

**HISTORY_RETAINED/NOT_REEXECUTED:** R1/R2 FAIL,022/R6 scoped,023 prepared source e
patches020/022. Não herdados como PASS024. Docs/contratos reaproveitados: design024§12,
ADR0015/emenda, Node net, README postgres4.1.0 versionado e PostgreSQL18 protocol
formats/flow via grounded-docs do coordenador. Pins locais confrontados; nenhuma
nova API externa implementada/consulta própria de docs alegada.
**Memória consultada: sim**, contexto/briefing/query e resumo do coordenador/R2
reutilizados, sem handoff antigo consumido ou reinvestigação B3/paridade.

**STOP:** FAIL independente com cleanup satisfeito e findingF024-R3-01 entregue
ao coordenador. Sem fixer/subagente, edição de produto/story/ledger, commit, merge,
push, PR ou publicação; nenhuma autoaprovação ou story Done.
