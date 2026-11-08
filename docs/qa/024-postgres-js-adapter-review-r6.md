# Story024 / X02-04 — QA independente R6

**FAIL — `deliveryApproved: false`.** Lint/typecheck/tooling/units/build native0;
**2224/2224 units**, incluindo quatro contraprovas de projection, build CLEAN.
Source real native1, `result:null`, agora com envelope parcial útil. Novo blocker
**F024-R6-01**: primeira expectativa de rejeição do native-setter fault não passa.
Consumer/example **NOT_RUN**; quatro witnesses F02 não alcançados nesta execução.
Story continua **Review**; nenhum status/ledger alterado pela QA.

Workdir exclusivo: `/Users/satanare/.local/share/opencode/worktree/a98b0a/x02`.
Evidências: [`evidence/024-postgres-js-adapter/r6/`](evidence/024-postgres-js-adapter/r6/).
Motivo da rodada: três test paths novos por F024-R5-01, não repetição do mesmo código.
R1–R5 preservados e selados:37/49/76/73/111 arquivos.

## F024-R6-01 — expectativa native-setter rejection falha no primeiro caso

**Alta, blocker de validação runtime/oracle; não breach de isolamento demonstrado.**
Local: `packages/tenancy/tests/support/postgres-js-adapter-cases.ts:587–602`,
em especial **`:599`**, primeiro `faulty=0`.

Evidência real do envelope:
- History222 entries, steps1–222, dropped0, truncated false.
- Últimos steps de corpo199/200 construction/PJ04-SETUP,201 transaction/PJ04-SETUP.
  Isso segue o fact24/PJ04-CAPTURE, e precede todo o restante do corpus.
- Failure ordinal1, present true, role body, step201: `ERR_ASSERTION`, categoria
  ASSERTION, operator `rejects`, actual/expected presentes, comparable true,
  objectIs true, sem cause/aggregate. Nenhum erro nativo PostgreSQL exposto.
- Failure ordinal2, role lane, step219/root-stats: **mesma identity1**. Não são
  duas falhas independentes. Não houve failure cleanup nem rejections projetadas.
- Root9 é o primeiro client do loop native-setter, após oito roots anteriores;
  não existe novo fact de sucesso desse loop. Asserts de preflights/setters/
  callbacks`:600` e próximos loops não foram alcançados após a falha`:599`.

O caso constrói três dimensions e pretende falha no setter com
`settingKey: 'pg.adapter024_invalid'`, primeiro índice. A expectativa
`assert.rejects(db.transaction(...))` não foi satisfeita. **Não concluir que essa
chave força erro PostgreSQL no ambiente real apenas pelo nome “invalid”.** A
projection não publica message, primitive actual/expected, command result ou SQLSTATE;
o motivo exato da divergência entre fault injection e comportamento permanece
**UNKNOWN**. O envelope é compatível com rejeição esperada ausente, mas não usamos
essa interpretação para inventar resultado SQL, callback count ou causa do driver.

Classificação: mismatch real entre oracle do teste e execução. Não é falha própria
de coletor/parser/compiler; também não prova que um erro nativo efetivamente
ocorrido foi engolido pelo adapter. Não alterar produto por essa suposição.

Próximo escopo bounded recomendado ao autor, **não executado pela QA**: verificar
o pressuposto da fixture de native-setter fault com evidência documentada e oracle
real; se necessário corrigir a fixture para uma falha nativa determinística no
setter-alvo, mantendo os três índices, contadores, callback0, rollback e cleanup.
Separar erro injetado de ACK inválido e de preflight; não remover `assert.rejects`,
reduzir a matriz ou afrouxar o resultado para passar. Admitir alteração de produto
somente se evidência provar defeito nele. Novo runtime exige mudança/finding
reconciliado; este parecer não autoriza replay idêntico para diagnóstico.

Provas: `source-lane-report.json`, `failure-envelope-analysis.json`, raws completos.
Stdout SHA256 `1893f36964d58967b73dfed372afe5a41010f8e1292c0e0399e4d933f8851aab`;
stderr SHA256 `6a9beebc895f66d08217a91de75875fb275424b4d0320bde0b063b723bec534e`.

## F024-R5-01 — fechado no escopo de instrumentação, não fix causal

Quatro contraprovas executadas: undefined/aggregate index/order/identity/cycles;
descriptor-only/getters/canaries; setup-before-case/partial cleanup; bounds/deep/
wide/sparse/accessor/repetition. Todos PASS. Projection bounded64 identities,
32 nodes/depth4/8 aggregate slots,64 failures, history256,16 rejections. Fonte
inspecionada e envelope real sem message/stack/query/params/auth/credenciais.
Setup pré-corpus tem stages próprios; unit prova retenção de failure nesse caminho,
mas **esta lane não falhou no setup pré-corpus**. Não promover cenário unit a SQL real.

Agora preserva history, primeiro failure, identity entre catches,24 facts parciais,
nove roots/end/stats e UNKNOWN explícitos sem depender de fulfillment do result.
Isso resolve o gap diagnosticável R5. Não identifica ainda causa nativa/oracle.
`failure.stage=signals-dispose` significa LAST_ENTERED_NOT_ROOT_CAUSE. Tampouco
`root-stats` do segundo catch é causa. O primeiro catch já estava antes do teardown.

**Identity não é primário do adapter:** objectIs true aqui compara campos da
assertion; identity1 liga a assertion entre catches. Não representa prova de
undefined em AggregateError index0, primário original preservado ou erro secundário
distinto. Não houve reason do adapter projetado nesse caso.

Limite estático mantido: finally de orphan/busy/capture/disconnect pode substituir
body error ao aguardar cleanup; observações separadas não corrigem propagação.
O catch externo só projeta o reason que recebeu. Não declarar preservado um
primário já perdido. **Mas esse mascaramento não foi observado neste caminho**:
a assertion do native-setter chega ao catch de corpo e ao lane com mesma identity.
Sem novo finding causal especulativo de produção ou replay desses outros casos.

## F02 e findings anteriores

F024-R1-02 continua **OPEN/NOT_DEMONSTRATED**. Corpus falhou antes do bloco wire;
protocolWitnesses/events/wires/rejections vazios, com inventory conhecido para
handles retornados. Nenhum dos quatro witnesses reais foi alcançado aqui:
`PJ04-WIRE-COMMIT-LOST-ACK`, `PJ04-WIRE-ROOT-ROLLBACK-ERROR`,
`PJ04-WIRE-ROOT-ROLLBACK-UNDEFINED`, `PJ04-WIRE-CHILD-RECOVERY`.
24 facts parciais contêm somente id/ordinal, sem variants/PIDs/completude; não
aprovam ACs inteiros ou distinguem por si os modos prepare/context.

Oracle independenteR2 reutilizado, SHA256
`63802e1b9117eb75da5057ddcfc1af7e613f4069b0f13a367b0da5249e794b84`.
Continuam exigidos§12: C12/14 inteiro retido antes de qualquer byte forward0 e
suffix contido; pending causal durante hold; oracle commit1 ou rollback0+samePK;
primary Object.is/undefined index0 presente+secondary distinto; child taint que
parent catch não neutraliza; armed/frame-held/oracle-confirmed/gate-denied/
pair-dropped/api-rejected/stats-zero/next-tenant-clean/baseline-restored/witness-closed;
24 roots19+4+1 por lane **completa**, fechamento/drain/stats0/novoPID/tenant limpo.
Nada disso é inferido das units ou dos nove roots desta falha. Sem waiver/ownership
repeat. Individual public ACKs NOT_EXPOSED; caller lost-COMMIT UNKNOWN mesmo com
futuro oracle confirmando commit.

F024-R2-01 resolvido/CLEAN0; F024-R3-01 locality e F024-R4-01 retained022 framing
continuam passando no conjunto2224. Seus paths não mudaram versusR5. Positivos,
14 negativos024/codes/IDs/lines/columns/source hashes/ordinais/restoration/equality,
legados23/11 e bound8MiB/oneLF/two-file transform/020022 order permanecem sob os
mesmos contratos. Isso não é receipt instalado real. R1–R5 mantêm seus verdicts.

## Freeze, versões e emissão

Manifest selecionado: **“Manifest candidato R6 — 34 inputs após F024-R5-01”**.
34/34 antes/depois iguais; agregado
`e88010187b5be1d2243a531abdd8456b6c95f2cb1a65fa35fcc4578945fae307`.
Somente três deltas autorizados contraR5; produção7/core21/deps preservados.
Core digest `92ff7b0e15b02d96fefdc6c9ad108f7835bf094e2ac220703248d2ce8aa415e6`.
Whole184 inputs iguais, SHA256
`264c7d876be59cd489287b9052b73d8da6ea45570aa840a41b502a95d3beea00`.
Snapshots físicos de deps antes/depois iguais; sem install/upgrade/repatch workspace.

Node26.13.0/npm11.20.0 absolutos medidos; TypeScript7.0.2, Drizzle1.0.0-rc.5,
postgres4.1.0, pg/@types8.23.1, Nest12.3.3 e mysql2@3.24.6 preservados.
PostgreSQL18.6/Docker29.6.1/linux-arm64, image postgres:18.6-alpine digest
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.
Ambiente owned saneado, PATH pinado, HOME/TMP/cache/npmrc sem DSN/secret herdado.
Não declarar suporte instalado por versões ou execução local.

Typecheck zero diagnostics/CLEAN/native0,1278 arquivos no grafo; strict/EOPT/
noEmitOnError true, skipLibCheck false. Units/source pretest108 outputs cada;
build94. Full/target/emitter/wrapper de cada preparação native0; negativos16
diagnósticos/native1 e repaired16×TS2578/native1 mantidos. Hashes emitidos atuais
conferidos, staging ausente e receipt test revogado após source1. Sem waiver,
supressão, compiler alternativo, receipt antigo copiado ou .test-dist direto.
Leitor readonly de ausência importa só harness emitido pelo caminho validado023/R5.

Provas: before/after-freeze/dependencies, `scope-analysis.json`,
`typecheck-analysis.json`, `preparations-analysis.json`, `execution-summary.json`.

## Execuções — sequência única e STOP no blocker

Todos em08/11/2026 UTC, cwd exclusivo acima. Node/npm em
`/Users/satanare/.nvm/versions/node/v26.13.0/bin/`. Coletores/leitores/supervisor
selados reutilizados,900000ms budgets, outer timeout0/background notificado;
sem polling, timeout, signals, escalation ou replay diagnóstico de produto.

| Execução | Motivo | UTC início–fim | Native/child | PID=PGID |
| --- | --- | --- | --- | ---: |
| `node --version` | Identidade |07:09:08.783–09.092|0/0|58133|
| `npm --version` | Identidade |07:09:09.094–09.295|0/0|58137|
| `npm run lint` | Código novo |07:09:43.976–44.867|0/0|58526|
| `npm run typecheck` | Admissão source |07:09:44.915–48.927|0/0 CLEAN|58568|
| `npm run test:tooling` | Guards/recipes |07:09:48.965–07:11:19.435|0/0;29/29|58653|
| `npm test` | Contraprovas+regressões |07:11:19.479–07:12:20.511|0/0;2224/2224|59807|
| `npm run build` | Artefatos fresh |07:12:20.553–27.671|0/0 CLEAN|60855|
| `npm run test:postgres-js-adapter` | Novo diagnóstico causal R6 |07:12:27.704–38.991|**1/1**|60972|
| `node R6/verify-absence.mjs` | Docker ls readonly IDs owned |07:12:54.422–54.790|0/0|61382|

Inner units59944/native0 e source61079/native1, groupEmpty/signal null.
Argv, UTCs, raw hashes/exits íntegros preservados. Leitura/finalize/scan/seal são
análise de evidências, não reruns SQL. **Zero falhas próprias de instrumentação e
zero retrabalho de prompt nesta R6.** Gates repetidos versusR5 têm motivo código
novo/findingF024-R5-01, não duplicação desta rodada.

Consumer/example NOT_RUN: sem artifact TGZ fresh, dev/ino/hash/SRI compartilhado,
instalações/receipts/emission validators ou sentinela instalada para aprovar.
Nenhum fullSQL023/HTTP/B3 replay, recursos remotos ou workspace install.

## AC01–AC18

| AC | Estado R6 |
| --- | --- |
| AC01 TYPE | Source CLEAN/negativos mantidos; instalado pendente. |
| AC02 CAPTURE | Unit+fact parcial presentes; não corpus completo/installed. |
| AC03 AUTH | Facts parciais; sem variantes/PIDs completos para aprovação. |
| AC04 SETUP | **FAIL** primeira expectativa native-setter reject; demais faults não alcançados. |
| AC05 DATA | Facts parciais; baseline fixture10, não oracle final/completude. |
| AC06 PREPARE | Facts parciais; não herdar023 ou aprovar installed. |
| AC07 NESTED | Facts parciais; não certifica todos os casos/drain. |
| AC08 PRIMARY | Units/facts parciais; assertion identity não adapter primary/F02. |
| AC09 FAULT | Restante corpus de faults não alcançado. |
| AC10 UNKNOWN | Quatro witnesses reais não alcançados; NOT_DEMONSTRATED. |
| AC11 OWN | Nove handles retornados; total lane24 não executado. |
| AC12 GATE | Fact parcial/unit; sem conjunto completo real+installed. |
| AC13 CONCURRENT | Bloco real posterior ao blocker não alcançado. |
| AC14 SHUTDOWN | End dos nove observado; adapterShutdown UNKNOWN. |
| AC15 SEMANTICS | Facts parciais; sem resultado completo+installed. |
| AC16 PACK | Build/unit validators PASS, pacote instalado NOT_RUN. |
| AC17 CLEANUP | Físico confirmado; nove end/stats0; work/drain UNKNOWN, não PASS integral. |
| AC18 PG-SENTINEL | Core21 retido, fresh installed NOT_RUN. |

## Cleanup na mesma execução

Nove roots retornados observados, **nove client.end fulfilled**, stats com todos
os cinco campos zero nos steps203,205,207,209,211,213,215,217,219. Isso é avanço
de evidência sobre R5, **não** simples inferência pela ausência do container.
Porém workSettlement de cada root, adapterDrain/adapterShutdown e recursos de
factory não retornados seguem UNKNOWN. Nenhum PASS global de cleanup do adapter.
Wire handles retornados0 e bloco wire não alcançado; não presumir tentativas de
factory invisíveis0. Instalações0. Units com Sql lazy preservam end awaited.

Fixture run `bd0159d63eb46f4fe332f053c3a1c8b6`: um container e uma network owned,
removidos pelo harness e **ausência independente** por IDs completos:
- Container `f7da49425fcc875da95321dc26e1230aa03117e959e3ee5a2674facb3cbbad40`.
- Network `a231f5e422dc1219d0036646096aee0f18599e63c78e7ad6c22da9a6299e5ce6`.

Ambos Docker ls native0/saída vazia. Nove grupos externos e dois inner acima
groupEmpty e readonly kill(-PGID,0)=ESRCH; nove scratches owned dev/ino ausentes,
staging/leases ausentes, scratch do leitor Docker disposed em finally.
Não restaram recursos físicos desses owners; sem prune amplo/ID desconhecido/
cleanup adicional contra banco não descartável. Logs preservados antes de seal;
outputs normais/evidências intencionalmente retidos. Provas em cleanup-processes,
cleanup-runtime e independent-resource-absence JSONs.

Memória consultada: **sim**, contexto briefing/query/observations dos QAs e
coordenador reaproveitado; sem consumir handoff antigo ou redescobrir B3/paridade.
Documentação externa reaproveitada do contexto autorizado: PostgreSQL18 protocol
formats/flow, README postgres4.1.0 e Node net via grounded-docs do coordenador;
contratos locais e pin DrizzleRC.5. Nenhuma API externa de produto implementada,
nem nova consulta própria alegada. A hipótese da chave setter não foi promovida
a contrato PostgreSQL sem prova; é precisamente o limite registrado no finding.

**STOP:** FAIL independente+cleanup físico confirmado. Sem subagentes/fixer,
alteração de source/tests/story/ledger/deps/históricos, commits/push/merge/PR/
publicação ou autoaprovação. Somente relatório/evidênciasR6 e outputs normais.
