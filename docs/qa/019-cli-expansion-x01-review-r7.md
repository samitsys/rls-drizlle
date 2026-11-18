# QA019/X01 — R7 e recuperação da execução interrompida

**Veredito: FAIL / entrega bloqueada na finalização do validator independente.**
**`deliveryApproved=false`.** Não há caso funcional FAIL: o consumidor produziu
**77 PASS**, incluindo **32/32 X01 e12/12 legados CLI**. X01-R6-01 está resolvido
funcionalmente e passou pelo validator independente de report. Entretanto, o
processo instalado não terminou normalmente: wrapper **CANCELLED**, deadline,
escalation e SIGKILL. A verificação independente das emissões não concluiu.

**Exemplo NOT_RUN** no bloqueio real, não por lacuna aceita. Não se declara
native0 do consumidor, readiness global ou prova dos dois modos. Story preservada
em Review; históricos R5 CONCERNS e R6 FAIL intocados. Sem fix QA ou waiver novo.

## Autorização, delta e gates já concluídos

WT exclusivo: `/workspace/operator/.local/share/opencode/worktree/a98b0a/x01-cli`.
Lido `docs/implementation/019-installed-fault-expectation-fix.md`. Motivo R7:
**finding real X01-R6-01 +três deltas pequenos de teste**, não retry de parser.
Helper/validator/sintético agora exigem `[1,3,5,null]`, held cancelled/CANCELLED;
mutante internamente coerente exit3/execution-error deve ser rejeitado. A inversão
dos três deltas reproduziu os SHA completos R6, sem remover outras assertivas.

Freeze31 **`c337f23ff9855ad1ef64cd36abdb80640b8e8fe3655f669d2b3d978e861d923e`**:
28 arquivos iguais à R6, três deltas exatamente autorizados. Produto/PG/wire/facts
fechados intactos. **554 arquivos históricos**,11 evidências de reuso e37 arquivos
R7 anteriores à recuperação preservados com hashes.597/598 arquivos do snapshot
do checkout intactos; única diferença é `.aiox/integrated-execution.json`, escrita
externa do coordenador autorizada na retomada, não alteração QA.

| Execução ANTES da interrupção | Native / resultado preservado |
| --- | --- |
| `npm run lint` | **0**, zero warnings/errors |
| `npm run typecheck` | **1**, exatos quatro TS2420 admitidos, unexpected0 |
| `npm test` | **0;1044/1044**, fail/cancel/skip0 |
| `npm run build` | **0 wrapper; full1/target1/emitter2** condicionados |
| `npm run test:consumer` | Outer exit **não capturado**; npm log registra143; wrapper CANCELLED/SIGKILL |

**Nenhum dos quatro gates foi repetido na recuperação.** Strict/EOPTtrue e
skipLibCheckfalse preservados, somente admissão ADR0010/exatos quatro. Não é
TSC/G3 strict PASS.16 negativos locais e **23+11 negativos instalados** preservados;
removed/repaired/source hash registrados. Core-only checker/emitter0; Nest1/2.
CLI referencia esse gate, não duplica a execução dos negativos.

Node26.13.0/npm11.20.0/TS7.0.2/pg8.23.1/Nest12.3.3/DrizzleRC.5/
mysql2dev3.24.6/PG18.6. Sem novo pin, instalação WT ou API de produto.

Doctor **162/162** e source PG X01 **53/53** são provas **R4 reutilizadas**, não
contagens R7. Prova compilada R6 de corpos legados, SQL/canonical e modos wire
byte-idênticos reaproveitada por hash; não foi reextraída nem executada novamente.
Host dos oito cenários recebeu runtime instalado R7 efetivo.

## Recuperação: o que foi encontrado, sem fabricar recibo

O erro posterior do provedor `getaddrinfo ENOTFOUND auth.openai.com` interrompeu
a continuidade do agente; **não é verdict QA nem prova da causa do timeout**.
O shell original excedeu1100000ms. `consumer.log` tem somente20 linhas/erro143;
`consumer-runtime.json` e `consumer-invocation.json` não foram produzidos e
**continuam ausentes**. Nenhum recibo original foi inventado ou restaurado.

Auditoria somente leitura localizou o root exato `014-run-2gQ6Zp` e o coletor
`019-qa-r7-consumer-uvo255eh`. Ownership foi reconciliado por dev/inode/uid,
runId `7436ed6700ffea43f3261f8dc2021baf`, invocation binding, authority/receipt
atuais, command-drain entryPid e logs npm com o cwd/comando/cache exatos. Nomes
por prefixo, isoladamente, não autorizaram remoção. Outros014 roots intocados.

Relatórios recuperados:

- **Entry:** `EXPERIMENTAL_READY_FOR_QA`; core2/Nest31/CLI44 PASS; nenhum FAIL,
  BLOCKED ou NOT_RUN. Esse é resultado produzido, não aprovação QA.
- **Wrapper:** `CANCELLED`, primaryCode CANCELLED, SIGTERM recebido; supervisor
  do entry registrou PID/PGID43919, childExit null, **childSignal SIGKILL**,
  deadlineHittrue, escalatedtrue, groupEmptytrue. Sem converter isso em exit0/143
  observado do outer collector.143 é informação do log npm.
- CleanupCodes[], uncertainfalse, transientRemoved/closeAcknowledgedtrue. PID e
  grupo43919 já ausentes na retomada, lease ausente; nenhum sinal enviado a eles.
- Dez consultas diretas somente pelos container/network IDs completos dos cinco
  fixtures registrados confirmaram ausência no daemon local. Nenhum DB/DDL/remove.

Brutos e proveniência: `r7/recovery1/interrupted-audit.json`. Metadados dev/inode
foram **observados na recuperação**, não apresentados como captura original perdida.

## Novo finding X01-R7-01 — HIGH

**Validator independente de emissões não finaliza dentro dos budgets observados.**
Owner: autor do validator instalado/coordenador. Categoria: tooling de validação/
confiabilidade da entrega, não vazamento RLS ou falha do root rollback esperado.

Uma única execução **offline/somente leitura**, sem pack/install/PG/testes,
importou o validator atual após `verifyReceipt(test/build)` normal. Usou os
relatórios/preimages preservados, env fechado e supervisor009 existente:

1. `CURRENT_RECEIPTS_VALID` observado.
2. `assertInstalledReport` **concluiu**: marcador AFTER presente.
3. `checkRetainedEmissions` **não concluiu em30000ms**: marcador AFTER ausente.
4. Supervisor encerrou o diagnóstico com SIGTERM, **exit124/groupEmptytrue**,
   sem escalation. Nenhuma mudança no validator, dados ou resultado.

Isso localiza o bloqueio na checagem de emissões, não nos dois faults ou no schema
do report. A execução original também não finalizou e foi morta pelo supervisor;
o diagnóstico30s não pretende medir o seu tempo total/CPU ou provar loop infinito.

Fonte focal: `tests/installed-consumer.integration.ts:1074–1159`.
`canonical` em324–333 chama `field` para cada chave; `field` em25–30 reexecuta
`record` em16–23 sobre todas as chaves do objeto. Essa composição contém trabalho
quadrático para os mapas reais de inputs: **5771 chaves core-only e10051 Nest**.
É evidência de desenho/custo compatível com o bloqueio, **não perfil de CPU nem
identificação medida da linha mais quente**. Não se atribui causalidade ao DNS.

Impacto: independência das provas emitidas e término normal do entry permanecem
pendentes. Não substituir a checagem por hashes próprios, diminuir sua cobertura,
forçar exit0, editar receipt ou reexecutar consumidor/exemplo com timeout maior.
Brutos já bastam para o finding; exemplo percorreria o mesmo validator. A autorização
de uma retomada consumer era condicional à insuficiência de provas, não obrigação
de repetir faults completos contra bloqueio agora identificado. **0 consumer reruns.**

## Faults reais — consumidor completo, exemplo não executado

| Modo/caso | Resultado/exit | Kind/applied | ROOT / protectedReads | Auth / ausência sessões / cleanup físico |
| --- | --- | --- | --- | --- |
| Consumer MISSING-AFTER | **PASS/1 PROBE_LEAK** | missing-after/true | **1 /4** | true/true/true |
| Consumer CLEANUP | **PASS/3 CLEANUP_FAILED** | rollback-root-fail/true | **2 /4** | true/true/true |
| Example MISSING-AFTER | **NOT_RUN** | Não observado | Não observado | Não observado |
| Example CLEANUP | **NOT_RUN** | Não observado | Não observado | Não observado |

Cleanup vector real `[1,3,5,null]`, states completed/completed/interrupted/not-started;
held report cancelled/CANCELLED, global3/cleanup failed e probe3 preservados.
Todas as assertivas dos dois casos são true e o validator independente de report
os aceitou offline. **X01-R6-01 resolvido funcionalmente**, sem editar o FAIL R6.

Host exige em RAM os frames reais/quatro leituras constrained, rowCounts físicos
`[0,2,2,0]`, savepoints/ROOT em ordem, READ ONLY/repeatable read/search_path/LOCAL,
PID autenticado e oracle baseline intacto. Root2 do cleanup é agregado dos wires;
não significa duas falhas injetadas. CustomCalls0; seis outros hosts none/false,
ROOT1 medido, zero protectedReads. Cancel autenticado/signal delivery próprios.
Frames/SQL/params/rows/PID de backend não serializados em logs.

**Fault wire não é policy DB vazando; report.cleanup failed é o erro de rollback
do produto, não falha do teardown final do harness.** Não se afirma cancelamento
de SQL já executando nem remoção de container falha.

## Candidato atual preservado

Fresh pack original R7, pacote privado/UNLICENSED,78612 bytes/71 membros,
70 outputs e bin0755, hashes/modos confrontados com identidade atual:

- SHA256 **`9bb79db53155b8befdde6af56760fd05e4a8ec7977848ac7a327c37b11379291`**.
- Build receipt `5e9760244db1df37aaf7ac3810e3935aaec1d3ce4b1a3d58eaac3d117fcc7a8d`.
- Authority `ca6ccb3041504bd7cdb90e7e0396e0013e6d6fa1a0e84998a8b31f340703b350`.
- Inputs `2a08c1b2d11f2f6659961ee91b0671726ab80873a6f26dd294e9e038c6a84922`.

Produto inalterado explica SHA igual; receipt/authority são próprios R7. Não se
reusou08d0, recompilou ou empacotou outra vez na recuperação. TgZ preservado em
`r7/recovery1/interrupted-run-retained/retained/`. Instalação/bin externo realmente
executados no consumidor; **não há correlação de mesmo arquivo em exemplo R7**.
Hashes de integridade conferidos pela análise não substituem a checagem independente
de emissões que está bloqueada.

## AC1–10 e decisão

| AC | Evidência e limite R7 |
| --- | --- |
| **1** | Funcional verificado:1044 units,12 legados CLI,mesmo bin/produto; doctor162 R4 reutilizado. Finalização instalada bloqueada. |
| **2** | Units/usage scope0/inputs/redaction instalados; pré-validação zero sessões R4. Sem novo requisito. |
| **3** | Init dry/write/check V1/V2 e bytes/goldens independentes no consumidor; SQL aplicado só por harness na prova R4. |
| **4** | Units/FS e provas R4; conflito/overwrite/symlink instalados reais. Sem afirmar todos faults FS no bin. |
| **5** | Check positivo/tamper com hash atualizado/outra intenção reais e source FS R4. |
| **6** | Positivos e fault missing-after instalado consumer PASS com witnesses; R4 LOCAL/guards/multisets. Exemplo fault pendente, sem leak físico alegado. |
| **7** | Fault cleanup consumer agora PASS/global3/vector1,3,5,null; mistos/deadline/cancel reais. Exemplo pendente. |
| **8** | Índices instalados e12 subcasos PG R4, advisory, sem DDL/performance universal. |
| **9** | Lifecycle dos comandos/hosts/cleanup físico e outputs corretos; **FAIL da finalização independente do entry** X01-R7-01. |
| **10** | **FAIL/deliveryApprovedfalse**: consumer77 PASS funcionais, mas wrapper CANCELLED, emissão independente incompleta e exemplo ausente. |

## Cleanup e prestação de contas

Quatro grupos dos gates verdes nas provas próprias. Grupo original43919 confirmado
ausente e groupEmpty no wrapper; grupo do diagnóstico offline também encerrado.
Outer collector original não teve runtime metadata, limitação mantida.44 filhos
CLI fechados/zero ativos/streams. Oito hosts encerraram sessões/backend sockets/
wires/listeners/timers/roots e verificaram oracle/ausência por IDs capturados antes
de retornar cleanupComplete; IDs de cenários não serializados, limite preservado.

**92 arquivos do run +406 arquivos do coletor original** preservados por cópia
hash/bytes, incluindo logs/cache. Depois removidos somente arquivos regulares e
diretórios capturados, revalidando dev/inode/uid/hash e conjunto fechado. Ambos
roots temporários ausentes; oito ausências locais verificadas; lease ausente.
Nenhum kill durante a auditoria, recurso desconhecido ou014 root alheio removido.
Relatório em `recovery1/retention-cleanup.json`. Os37 brutos R7 originais intactos.

Execuções anteriores: quatro gates e um consumer. Reuso nesta recuperação: todos
os gates/receipts/provas source/funcionais. Execução nova: **um diagnóstico offline
read-only**, sem protocol/DB replay. Auditoria por10 IDs e retenção não são testes.
0 consumer reruns,0 example runs,0 source PG reruns,0 subagentes/fixes QA.
Interrupção externa classificada **INFRA**; novo bloqueio de validator é finding
do tooling, não RLS. Duas falhas próprias pré-interrupção de inversão por indentação
e uma leitura com offset fora do arquivo na retomada foram erros de análise/coleta,
sem reteste ou impacto no produto. Retrabalho de prompt0.

**Memória consultada: sim**, contexto da tarefa e relato atual do coordenador
reutilizados, não autoridade histórica para executar. Docs grounded da mesma tarefa:
Node26.13.0/pg8.23.1/PostgreSQL18/runtime18.6/protocolo; sem API externa nova.
Story/ledger/configs/pins/source/tests não escritos pela QA, parent018/consumidor externo/origem
intocados. Sem publicação/instalação WT/commit/push/PR/merge ou mudança de modelo.
Rodada encerrada no bloqueio real, com report e riscos honestos, não aprovação.
