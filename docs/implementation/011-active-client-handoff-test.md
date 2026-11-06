# 011 — Candidato nativo healthy de handoff e dispatcher

**NATIVE_HANDOFF_CANDIDATE_FROZEN_PENDING_QA_RUNTIME. Autoria somente.** Dois casos
finitos para a lacuna já registrada `ACTIVE-CLIENT-HANDOFF`, não finding novo ou
contraprova executada. Nenhum DB/TSC/runtime/emissão/instalação nesta tarefa.

## Inputs e ownership

- Base exclusiva da integration: `011-observer-test-candidate.json`, SHA
  `efbd33fac9913e8fe75bcd55565fe059b7935f0150699d8fa03aacbdd8554667`, manifest
  `6f5a68c9417bb45c4aadf8e92eddd4b159cddd02bb41400fd385fd100105bbd1`.
- Contrato reaproveitado: `011-active-client-error-design.md:101–122,134–146`, SHA
  `85155a1dc38e275be90a79885fc22708900ff8a3029a6b598aff7d4af42c8aa5`; lacuna em
  `011-observer-tests-review.md:112–121`. Não se redescobriu arquitetura.
- **26 units já aprovadas:** validação independente SHA
  `e3829d685a2be71fb509c95cc830fff6b7c940b0488308cfd133b9467d405a50`, PASS_FOCAL26;
  TEST011-OBS-01 fechado para `1c2563b7…`. Resultado reaproveitado, sem reabertura,
  reexecução ou alteração de units. O overlay atual é **somente integration**.
- Produção NEW `b1d00b5…`: cinco hashes root conferidos e preservados. Parent nativo
  FINAL `1669b181…`, child `955eead9…` e setter são outras frentes: nenhum WIP,
  protocolo, record ou fonte deles foi alterado.

Únicos writes no checkout: este relatório e
[`evidence/011-active-client-handoff-test.json`](evidence/011-active-client-handoff-test.json).
Target futuro `packages/tenancy/tests/sql-executor.integration.ts` somente em TMP
próprio; **baseline ausente / SHA null**, sem apply. JSON preserva parent/novo
UTF-8 integrais, diff, manifest de um target, fontes auxiliares por referência,
inputs/hashes, mapa de oracles e cleanup. Não substitui os targets das units.

| Objeto | SHA-256 |
| --- | --- |
| Parent integration6f5, 43.825 bytes / 658 linhas | `6baf9e21f5a27c998fa5c4ccb944983fa42752f89245c9e62142fcd7ed16ee4d` |
| Novo candidato, 61.901 bytes / 932 linhas | `d2e6272cc93b9621900adcc9dcae0638789fe9b759f50de7b414809bef995f7e` |
| Diff parent → candidato | `8e9b5edf79e0749bdc318f7edf80bb26a70bc6b34090e874e5b40d480128e501` |

Os vinte corpos/assertions/oracles anteriores, inclusive setter, `ownedPool`,
`armNativeDiscard`, absence e blockers, permanecem byte-idênticos. O bloco de work
full também permanece intacto: a nova seleção retorna antes dele. As 274 linhas
adicionadas são os dois testes/lifetime local e seleção/report, **não o coletor
de triagem setter**. Schema/types/child continuam os sources congelados do parent.

## Seleção finita e limites do report

`--case ACTIVE-CLIENT-HANDOFF` executará **somente**, nesta ordem:

1. `ACTIVE-CLIENT-HANDOFF-MAX1-RECHECKOUT`;
2. `ACTIVE-CLIENT-HANDOFF-MAX2-DISPATCHER`.

Args desconhecidos/extras/incompletos falham antes de Docker. **Sem args conserva
o fluxo full original**, não autorizado por esta entrega. O executor focal futuro
deve encaminhar exatamente a seleção acima ao artefato fresco admitido, sob
lease/receipt/supervise009 existentes, sem alterar runner.

`selectedCases` e `notExecuted` explicitam a seleção. Os vinte IDs originais ficam
não executados no modo handoff; corpos e tipos continuam no grafo. `complete:false`,
`sqlSubsetCompleted:false` nesse modo e exit não zero impedem full-matrix green.
`handoffSubsetCompleted` só pode indicar os dois casos próprios concluídos, nunca
G4. O blocker herdado do parent no report full não foi reescrito como novo status
do parent1669; sua outra frente continua independente.
`notExecuted` lista exclusões da seleção; `handoffEvidence` e `records` mostram
quais selecionados foram iniciados/concluídos se o primeiro caso interromper a lane.

## Oracles futuros — source line map

Cada subcaso usa uma factory **real** NEW por Pool dedicado, login runtime via
endpoint owned verificado pelo helper e fixture TEXT. Não há driver fake,
NodePgTransaction simulado, patch ou hook público novo. Baselines de listeners
são capturados num borrow público antes da factory; após release desse borrow,
a única identidade adicional de error fica registrada como idle listener do pin.
Nenhuma identidade é inferida apenas de `listenerCount`.

| Linhas / caso | Oracle exigido |
| --- | --- |
| 709–729 / ambos | Login fixture_app/PID público seguro e distinto quando max2; snapshots ativos/idle e handlers caller próprios por identidade. |
| 692–705 / ambos | Work captura exatamente um error/end novo e um dispatcher extra sobre os baselines conhecidos; idle listener ausente durante work; caller/base preservados. |
| 740–759 / max1 | A lê tupla A positiva exata e PID/contexto corretos, fica atrás de barreira; B é iniciado antes de A terminar. Após retomar, A faz outra query positiva real e exige **waitingCount1 antes de retornar o callback**. Não há sleep, polling ou retry. |
| 672–690,797–800 / max1 | No release A e no acquire B, refs do observer A estão ausentes. Captura release A observado antes do acquire B e `aSettled=false` nesse acquire. |
| 769–779 / max1 | B usa o mesmo client/PID, vê tupla B positiva exata, contexto B e observer error/end **novo**, não A; dispatcher é a mesma identidade da factory reanexada. |
| 778–785 / max2 | A/B têm clients/PIDs distintos, callbacks simultaneamente ativos, observers próprios distintos e **um** dispatcher extra com mesma identidade para ambos. |
| 677–681,801–805 / max2 | Após liberar só A, observer A saiu, observer B continua ativo e dispatcher permanece até B terminar. |
| 808–821 / ambos | Resultados A/B exatos; acquire2/release2/auth2, três leituras positivas, work/request0, sem error/end caller prematuros. Idle restaura exatamente os listeners conhecidos, caller error/end/release preservados e dispatcher ausente. |
| 824–847 / ambos | Finalmente abre ambas barreiras, aguarda todas unidades observadas; só então remove refs **do teste**. Primário, erros das unidades e cleanup são preservados, sem flatten de aggregates. |
| 849–852 / ambos | `ownedPool` já confirmou Pool.end/remove/lease balance antes do oracle18 final e marcador de conclusão. Oracle18 também precede cada subcaso. |

**Precisão de ordering:** o oracle observa eventos públicos e a flag do resultado
da unidade A, não o instante de retorno de `client.release()`, uma stack privada
ou um hook nessa função. O handoff esperado é do pin pg8.23.1/pg-pool3.14.0;
nenhuma garantia de outros pins/runtimes é inferida.

Os quatro flags de fila/ordering/acquire antigo são específicos de max1 e ficam
false/não aplicáveis em max2; não se exige indiscriminadamente todo boolean true.
O JSON lista expectativas por caso. PIDs/refs/functions, erros, SQL, params e
payloads ficam fora do novo `handoffEvidence`: somente IDs/stages constantes,
counts e booleans próprios. O report/secure error boundary herdado continua igual.
`failedStage` guarda a falha antes de o stage mudar para cleanup; não tenta
classificar causas desconhecidas ou serializar AssertionError.actual/expected.

### Falsificabilidade delimitada

- OLD sem observers/dispatcher não satisfaz o snapshot ativo de exatamente uma
  identidade adicional para cada papel; isso não pressupõe crash neste teste healthy.
- Reter observer A contradiz ausência por identidade em release/acquire e a
  cardinalidade/identidade do novo observer B, ainda que nenhum error seja emitido.
- Dispatcher por client contradiz singleton durante max2; dispatcher permanente
  ou observer acumulado contradiz o baseline idle exato.
- Remover listener caller contradiz sua identidade durante work/idle, não apenas
  uma contagem compensada por idle/observer.

**Nenhum mutante, OLD ou caso novo foi executado.** São assertions concretas do
candidato para revisão e runtime independente, não resultado experimental.

## Segurança, lifetime e próxima admissão

Reutiliza `localDocker`/`signalScope`/`executeRlsFixture` e `ownedPool` sem mudar
helper010. Preparo e queries são aguardados; todas unidades recebem imediatamente
handlers locais de sucesso/rejeição. Cleanup abre gates mesmo se assertion falhar,
aguarda todas unidades e só remove seus handlers após drain. Pool.end pertence
ao caller/helper, antes de Docker; o guard de Pool residual permanece bloqueador.
Nenhum DSN herdado, admin SQL genérico, TLS claim, `client.emit`, substituição de
connect/release/query, acesso a Map/campos privados, removeAllListeners, alteração
de maxListeners, timer de cancelamento, global handler ou novo supervisor.

**Warnings nativos não podem ser ignorados:** a futura execução supervisionada deve
falhar/inconcluir diante de warning espúrio; não se adicionou handler global para
ocultá-lo ou desabilitou warnings. Admitir grafo completo e artefatos frescos sob
Node26.13.0/TS7/RC.5/pg-types8.23.1, strict/EOPT/skipLibCheck:false, com os receipts
existentes. Units26 podem integrar o grafo por seu FINAL aprovado, **sem rerun**.
Drift exige reconciliação pelo owner, nunca overwrite. Este record não autoriza
execução, apply, mudança do parent/proxy ou repetição de setter/AUTH/CTX.

## Execuções desta autoria

| Execução | Motivo / resultado |
| --- | --- |
| Inputs e materialização | Lacuna útil previamente pendente; hashes FINAL/QA/design/produção e baseline; um TMP próprio. |
| Autoria nativa | Dois subcasos finitos e seleção; APIs/eventos públicos e oracles por identidade. |
| Conferência textual | Hash/diff, funções/full flow/blockers byte-idênticos, fontes e mapa de oracles; não parser TS, checker ou QA. |
| Primeira selagem / reparo | **Falha própria de instrumentação:** keyword Python `finally` usada como campo; parse exit1 antes de executar/escrever JSON ou limpar TMP. Raw/source do coletor preservados, campo renomeado; candidato e auditoria textual inalterados. |
| Selagem/cleanup | UTF-8 e evidências preservados antes de remover somente TMP owned e conferir ausência. |

O reparo/repetição foi somente do coletor de metadados, **não finding de produto**.
Sem repetição de teste/checker ou retrabalho de prompt.
**DB/DO/probe/TSC/noEmit/JS/emissão/runtime/install/root gates = zero.**
Sem MCP midtask, subagente, supervisor, monitor, polling ou processos nativos/
background. Nenhum PID/PGID foreground foi inventado. Nenhum recurso alheio limpo.

G3 exact7/native1 não é PASS. AC3 oculto não aceito, HIGH e G4/G5 continuam pendentes.
Não há conclusão própria de QA/runtime, compatibilidade nova ou full RLS proof.
Memória consultada: **sim — prompt e FINALs reaproveitados; sem novo MCP**.
