# QA011 — novos testes do observer e child nativo

**FINDINGS_PENDING_RUNTIME — um finding MEDIUM de cobertura/oracle.** Primeiro
review independente do código novo; não é repetição do review V4. Nenhum teste,
compiler, emissão, child ou conexão foi executado. HIGH de produção permanece
RUNTIME UNPROVEN; não há autorização de apply/Ready/Done/G4/G5.

## Input e preservação

Input: `docs/implementation/evidence/011-observer-test-candidate.json`, SHA-256
`efbd33fac9913e8fe75bcd55565fe059b7935f0150699d8fa03aacbdd8554667`.
Manifest: `6f5a68c9417bb45c4aadf8e92eddd4b159cddd02bb41400fd385fd100105bbd1`.

Conferidos UTF-8, bytes/linhas, hashes, manifest e reconstrução dos diffs dos cinco
targets, sem materializá-los. Ausência dos targets e ancestrais sem symlinks são
registradas no JSON próprio. Produção NEW aplicada coincide com as cinco fontes
do manifest `b1d00b5d72b6dc5d3bd0d310c36dfbba6c88c48979ec068c4aa2794cb875d6ab`.

Reutilizado o aceite estático V4, não refeito:
`docs/qa/011-overlay-v4-review.md` e evidência
`fb4506a9f3d68a0bd4a12d142067d6fcba36ea17d380328e9b2af3ba45e0ac3e`.
O prefixo completo de **11096 bytes/214 linhas**, incluindo os 14 grupos antigos,
é idêntico ao V4; o delta tem 11 grupos O01–O11. Os dois candidatos de tipos/schema
são idênticos ao V4. Integration difere apenas pela linha de blocker explícito do
parent ausente; removê-la recupera integralmente o body V4. Nenhum corpo SQL/setter
herdado foi reavaliado por inércia ou tratado como novo resultado.

Child lido integralmente como texto: `tests/support/active-client-fault.ts`,
**188 linhas**, SHA `955eead9aed0df195a647f49f5297f319af6cd06e4fbf63574969392d8bc0949`.
As linhas referidas abaixo pertencem aos bodies serializados, não a targets aplicados.

## Finding consolidado — TEST011-OBS-01

**MEDIUM · Owner: TestAuthor011 (autor dos testes do observer).**

**Local:** `packages/tenancy/tests/sql-executor.test.ts:266–282,297–325`.

**Esperado:** oracle independente que proíba release enquanto a Promise de
`control.transaction` ainda está pendente, inclusive quando o callback/work já
terminou. O design FINAL83–95 exige settlement **de ambos**, sem Promise.race.

**Atual:** O05 e O08 observam somente `workSettled` no release. O08 cobre a direção
inversa: transaction já rejeitada, callback ainda em voo. Em O07, a transaction
acrescenta o evento e retorna logo após `await run(tx)`; não há barreira que retenha
seu settlement depois do callback. Os demais grupos também não mantêm essa janela
explicitamente aberta. Assim, o teste não oferece oracle específico para distinguir
“work terminou” de “a transaction terminou” nesse intervalo. Não é defeito novo
demonstrado no produto: `lease.ts:62–87` atualmente aguarda ambos corretamente.

**Correção solicitada, somente autoria:** acrescentar/estender contraprova com
barreira separada após o callback e antes do settlement de `control.transaction`.
Com work já settled e transaction ainda retida, exigir releases0 e resultado da
unidade ainda pendente; release deve conferir uma flag `transactionSettled` além
de `workSettled`. Liberar a barreira, verificar resultado/rejeição e release único.
Opcionalmente usar evento tardio nessa janela para exigir discard. Observar a
Promise da unidade imediatamente e liberar a barreira em cleanup do próprio teste;
sem sleeps, Promise.race, novo supervisor ou simulação apresentada como SQL real.
Preservar os 14 grupos V4. Não executar o candidato por causa deste review.

**Validação de aceite futura:** remover o await da transaction ou liberar no fim
do callback, antes da barreira de transaction, deve contrariar uma assertion
explícita. Não foi executado mutation test nem afirmado que todos os 25 grupos
passariam sob um mutante específico.

## Matriz de inspeção dos 11 grupos novos

| Grupo / linhas | Oracle estático e limite |
| --- | --- |
| O01 /227–235 | Wrapper de rejeição preserva undefined/null/false/0/-0/NaN; exige nenhuma transaction/setup/work e discard único. Getter puro representa seen por presença, não truthiness. |
| O02 /237–245 | Evento inserido pelo controle antes de chamar callback; setup/work fail se invocados e motivo deve ser o observado. Não prova janela do callback público de Pool.connect. |
| O03 /247–256 | Barreira de setup aguardada, work0/release0 antes do resume e work0 depois do erro. |
| O04 /258–264 | Primário de setup antes dos motivos, dedupe e undefined/null preservados. |
| O05 /266–283 | Work pausado não deve ser cancelado/liberado por evento; finally do work precede release e commit simulado não ocorre. Falta a segunda fronteira: TEST011-OBS-01. |
| O06 /285–295 | Contador de commit do controle só cresce se callback retorna saudável; evento deve impedir esse retorno. Não é COMMIT PostgreSQL observado. |
| O07 /297–304 | Resolução nominal do controle com evento tardio não vira sucesso e exige discard. Não retém settlement da transaction por barreira. |
| O08 /306–326 | Rejeição precoce do controle não libera callback pendente; motivos esperados e finally do work são conferidos. Rejeição de `running` é observada localmente, não por handler global. |
| O09 /328–343 | Ordem primário→transaction→observer→release→cleanup; Object.is global preserva -0/0 distintos e deduplica NaN. Inclui motivo inserido durante release. |
| O10 /345–358 | Última leitura após release captura erro/cleanup falsy; uma release normal já escolhida não é repetida. Não exercita detach/end nativos. |
| O11 /360–369 | TResult saudável por identidade; AggregateError externo continua opaco e único. |

`rejection` herdado retorna wrapper, portanto rejeitar undefined não parece
resolução. `orderedReasons` compara comprimento e identidade/Object.is; não aceita
qualquer erro. As operações pendentes recebem observação de rejeição imediatamente.
Getter novo só copia arrays: não emite evento em leitura nem usa driver/tx falso.
Não há Promise.race/timer nos novos grupos. São controles genéricos do helper real,
**não provas de listener pg, crash, isolamento RLS ou COMMIT/rollback reais**.

## Child e protocolo especificado

| Trecho do child | Inspeção / obrigação preservada |
| --- | --- |
| 3–30,65–74,188 | Import estático da factory real compilada da árvore OLD/NEW; CONFIG IPC fechado, flag fixa, runtime loopback e fixture_app. Nenhum caminho de executor/DSN CLI, custom driver ou JS reimplementado. Formato não comprova ownership. |
| 75–94 | Pool.error apenas contabiliza idle; client tem somente observador externo de end. Nenhum client.error/errorMonitor/uncaughtException/unhandledRejection externo mascara OLD. Contagens vêm de acquire/release/remove/end públicos e do client identificado. |
| 95–119 | Login/versão/PID, factory real e SELECT A exato; probe nativo concluído antes de PAUSED. `created===1`/client único e listenerCount são flags, não prova independente do wire. |
| 118–126 | Callback pausa por IPC depois das duas queries e retorna nominalmente no RESUME; não há query pós-CUT ou throw fabricado. Timer só marca protocolFailed e libera a espera; não é fault válido. |
| 127–152 | Registra resolução/rejeição, callback versus unidade, release precoce e discard true único. Fault aguarda end/remove/client ausente antes do Pool.end do caller. |
| 154–185 | Drena callback antes do Pool.end; condição terminal atual usa sets/contagens e prazo. END só depois do finally, com flags sanitizadas, sem causa/config/SQL/credenciais serializados pelo código. Cleanup falho não produz ok. |

**END.ok/exit isolados não são oracle suficiente.** Rejeição por precondição pode
ocorrer antes de PAUSED; o parent deve exigir PAUSED + queries/Ready T/pending0
independentes + socket/PID único + CUT próprio antes de classificar um fault.
No NEW fault, RESUME somente após CLIENT_END; saudáveis sem CUT. O parent precisa
validar todas as contagens/flags e os quatro controles OLD/NEW healthy/fault,
não apenas a rejeição do child. OLD fatal nonzero sem END só constitui reprodução
com todas as fronteiras válidas; sobrevivência/precondição falha é inconclusiva.

O protocolo especifica admission receipts/hashes de fontes/deps/child nas duas
árvores, env fechado, parser bounded e cleanup de filhos/sockets/IDs mesmo com OLD
morto. Stderr fatal do Node pode conter material privado: o futuro parent deve
drenar bounded sem persistir payload bruto. Nenhum desses controles foi executado.

### Lacunas já registradas — não findings novos

- `ACTIVE-CLIENT-ERROR-OLD-NEW`: parent/proxy/framer/orquestração/rescue ainda não
  autorados neste input. A linha nova da integration conserva o blocker, sem
  converter child isolado em cenário nativo completo.
- `ACTIVE-CLIENT-HANDOFF`: recheckout síncrono sem contaminação de lease anterior,
  dispatcher por factory e preservação de listeners alheios **não são cobertos
  pelos 11 controles genéricos**. Continuam explicitamente pendentes no JSON e
  design, não foram marcados como critérios atendidos por esta revisão. Não se
  duplicou essa lacuna conhecida como finding novo ou pedido de supervisor aqui.
- AC3 rollback oculto continua BLOCKED/humano não aceitou mudança; setter/sinais
  pertencem às outras frentes. Não foram lidos seus WIP/TMP nem pedido progresso.

## Feedback existente, integridade e execução

Raw do autor reaproveitado por hash, sem novo checker: node/showConfig exits0 e
um noEmit **native1**, com sete tuplas completas exatas e grafo636. Flags strict,
EOPT/noEmit/noEmitOnError e skipLibCheck:false preservados; alias focal de tipos
preexistente não é consumidor instalado. Nenhum novo diagnóstico local/TS2578 foi
apresentado como observado por este QA. Isso não é tsc PASS/G3 integral ou emissão.
Inventário, comparação de raw e hashes completos estão no JSON próprio.

| Execução própria | Motivo | Exit |
| --- | --- | ---: |
| Q1 Node inline: shape/hash/inventário/protocolo | Localizar campos reais do novo FINAL |0|
| Q2 Node inline: delta O01–O11 e child188 | Ler código novo integralmente sem executar |0|
| Q3 Node inline: seam herdado/metadados | Entender helpers usados pelos novos oracles, sem refazer V4 |0|
| Q4 Node inline: shape dos raw/config | Preparar leitura dos records existentes, não invocar TSC |0|
| Q5 Node inline: títulos/constructs do prefixo | Verificar se finding de settlement já tinha oracle herdado; não reavaliar14 bodies |0|
| Q6 Node inline: auditoria mecânica | Hash/diff/preservação/ausência/produção/raw e registrar coleta |0|
| Q7 Node inline: selagem | Conferir outputs próprios, inputs e recursos finais |0|

Nenhum teste repetido, falha própria de instrumentação ou retrabalho de prompt
nesta frente. Leituras dirigidas e skill QA não criaram agentes. **TMP0/aux0,
compiler0/emissão0/npm0/pack0/tests0/child0/DB0/Pool0/socket0/HTTP0**; zero recurso
owned a limpar. Apenas os dois novos arquivos deste review foram escritos.
Sem alteração de produção/candidato/story/gate/ledger ou reabertura de QA014.

**Parada:** um finding consolidado ao owner dos testes; execução nativa e HIGH
continuam pendentes. Novo review exige delta/finding pertinente. G3 exact7/native1
não é PASS; G4/G5 sem waiver. Nenhuma decisão humana foi substituída.

**Memória consultada: sim — prompt, FINALs e reviews existentes reaproveitados.**
