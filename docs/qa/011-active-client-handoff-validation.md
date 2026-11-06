# QA011 — revisão focal do candidato nativo de handoff

**STATIC_FINDINGS_BLOCK_PHASE2 — um finding MEDIUM de oracle.** Fase1 concluída;
fase2 **não iniciada**, conforme critério de parada. Não houve TSC, emissão,
execução SQL/PG, Docker ou repetição das26 units. Nenhum defeito novo de produção
foi demonstrado; a lacuna ACTIVE-CLIENT-HANDOFF continua pendente.

## Freeze e recorte

- Input FINAL: `docs/implementation/evidence/011-active-client-handoff-test.json`,
  SHA `09106df588abbb3a248144c174227087c35198942a54b27508692d579489d191`.
- Manifest do delta integration:
  `ec970420af2b84ab06ebb43c0fcd76d1d836e01a2765bcd4b89bf656d2d8a958`.
- Integration932: `d2e6272cc93b9621900adcc9dcae0638789fe9b759f50de7b414809bef995f7e`;
  parent658: `6baf9e21f5a27c998fa5c4ccb944983fa42752f89245c9e62142fcd7ed16ee4d`.
- Diff parent→novo:
  `8e9b5edf79e0749bdc318f7edf80bb26a70bc6b34090e874e5b40d480128e501`.

Revisados somente código novo, seleção/main e interação com `ownedPool` herdado.
Os20 corpos SQL, child188 e as26 units não foram reavaliados/executados. Preservação
dos corpos herdados, UTF-8/linhas/diff/manifest e cinco hashes de produção NEW
`b1d00b5…` conferidos mecanicamente. Targets continuam ausentes; nenhum materializado.
Unit26 `3e5ec995…` e validação `e3829d68…` são FINALs reutilizados, não reabertos.
WIP do parent e a outra revisão de params não foram consultados.

## Finding consolidado — TEST011-HANDOFF-01

**MEDIUM · Owner: TestAuthor e57237e.**

**Local:** `packages/tenancy/tests/sql-executor.integration.ts:637–638,816–819,843`
do `sourceUtf8` candidato.

**Esperado:** a comparação de listeners por identidade deve rejeitar qualquer
baseline esperado ausente, listener extra ou multiplicidade diferente. Em idle,
o requisito é **exatamente** o baseline conhecido + idle listener/caller, não
apenas comprimento igual e todas as referências atuais pertencentes ao esperado.

**Atual:** `sameListenerRefs` testa comprimento igual e
`actual.every(ref => expected.includes(ref))`. Isso não compara multiplicidades
nem exige a presença de cada referência esperada. Contraexemplo estático com três
funções distintas: expected `[H,C,I]`, actual `[C,I,I]` retorna true, embora H tenha
sumido e I esteja duplicado. Não foi executado código do candidato ou mutante para
demonstrar essa propriedade lógica.

**Aplicação concreta ao oracle novo:** H pode ser o handler error herdado de
`ownedPool:117`, C o caller error registrado em718 e I o idle listener identificado
em727–728. Após o último handoff de um client, `[C,I,I]` satisfaz a comparação idle
de817, e `callersPresent` continua true. Retirar C uma vez no cleanup também não
detecta a perda de H nem a duplicação de I. No caso max2 o client A já não é
reemprestado, portanto não há nova checagem ativa desse client que necessariamente
feche essa lacuna. Um run healthy sem erro emitido pode não acionar H/I.

Assim, `idleListenersRestored:true` pode superestimar o requisito de identidade
exata. As verificações separadas dos callers e observers são úteis, mas não tornam
essa comparação uma igualdade exata do baseline inteiro.

**Correção ao autor, sem alterar produção/helper/pipeline:** comparar multiconjuntos
por identidade e multiplicidade (por exemplo, consumir uma ocorrência correspondente
de uma cópia do esperado a cada referência atual). Se optar por igualdade de sets,
rejeitar duplicatas explicitamente e justificar o contrato de unicidade. Conferir
as chamadas da função usadas nos baselines error/end/release. Preservar todos os
demais bodies, lifetimes e limites de seleção; não corrigir/reexecutar aqui.

**Aceite esperado:** `[H,C,I]` versus `[C,I,I]` precisa ser recusado; igualdade
verdadeira não pode depender da ordem dos listeners, e diferenças de multiplicidade
não podem substituir listeners esperados. A remediação exige novo delta do autor
antes de considerar a admissão/runtime focal. Não é afirmação de que a produção
NEW remove H ou duplica I hoje.

## Demais fronteiras inspecionadas

| Superfície nova | Conclusão estática delimitada |
| --- | --- |
| MAX1 /740–800 | A lê dados A/PID/GUC e pausa; B é iniciado/enfileirado. Outra query A real aguardada precede waitingCount1 antes do callback retornar. Release/acquire observam ausência de refs A e aSettled=false, sem alegar instante de retorno de release. B exige mesmo objeto/PID, dados B e novos observers; dispatcher da factory por identidade. |
| MAX2 /769–805 | Dois objetos/PIDs distintos, ambos callbacks ativos, singleton dispatcher por identidade e B ainda protegido após release A. Quatro flags max1 não são critérios aplicáveis a max2. |
| Listeners /672–705 | Caller release/acquire callbacks só capturam flags/refs, sem assertions lançadas diretamente no evento; assertions de snapshots ficam no work aguardado. Não há error fake, patch, private Map, maxListeners ou global handler. O finding acima é sobre exatidão do baseline, não sobre usar eventos públicos. |
| Lifetime /706–847 + ownedPool95–170 | Units recebem handlers locais imediatamente; finally abre ambos gates e aguarda outcomes. Primário é distinguido por boolean de presença, motivos deduplicados por Object.is e aggregates externos ficam opacos. Só refs próprias são removidas. Pool.end/drain/remove balanceados continuam no helper herdado; residual guard impede teardown prematuro. Não foi observado cleanup nativo nesta revisão. |
| Diagnóstico /822–852 | failedStage do primário é guardado antes de mudar stage para DRAIN. Evidence novo contém IDs/stages constantes, counts e booleans; identidades/PIDs/causas ficam em RAM. Assertions e eventual falha nativa não foram executadas. |
| Seleção /865–932 | Apenas argv exato `--case ACTIVE-CLIENT-HANDOFF` chega aos dois calls max1→max2. Args inválidos são recusados antes de localDocker. Sem args conserva fluxo full, não autorizado aqui. complete e sqlSubsetCompleted não viram full-green; sucesso parcial mantém exit1 e requer os dois COMPLETE sem primary/cleanup. |

Nenhum outro finding impeditivo foi identificado no delta lido. Isso não aprova
os oracles em runtime: o finding de comparação acima impede avançar à fase2.
Warnings espúrios continuam motivo de falha/inconclusão futura, sem desabilitá-los.

## Execuções e recursos

| Execução própria | Motivo | Exit |
| --- | --- | ---: |
| R1 Node26 inline: schema/hash/diff/código novo | Primeiro review da lacuna nativa, sem executar fonte serializada |0|
| R2 Node26 inline: lifetime herdado/declarations/seleção | Conferir interação com ownedPool e contrato público |0|
| R3 Node26 inline: auditoria estática consolidada | Validar hashes/diff/preservação/refs/ausência e guardar evidência |0|
| R4 Node26 inline: selagem final | Conferir outputs próprios e inputs imutáveis, sem checker/runtime |0|

Não houve falha própria de parser, repetição de teste ou retrabalho de prompt.
O output extenso de R1 ficou retido pelo harness; R2 foi leitura dirigida do
lifetime necessário, não reexecução. **TMP0/aux0/filhos0/TSC0/emissão0/units0/SQL0/
DB0/Docker0/Pool0/socket0/HTTP0**; nenhum recurso owned a encerrar. Sem subagente,
MCP midtask, novo supervisor/monitor ou polling. Somente os dois novos arquivos QA
foram escritos; produção/candidatos/QA antigos/stories/gates/ledger permanecem intactos.

**Parada no finding consolidado ao TestAuthor e57237e.** Fase2 não foi tentada;
nenhuma expectativa de exit1 parcial foi confundida com falha runtime. HIGH fatal
OLD/NEW pertence a outra frente. G3 exact7/native1 não é tsc PASS; G4/G5 sem waiver;
AC3 hidden rollback sem aceite humano. Nenhuma mudança de lifecycle/apply/Done.

**Memória consultada: sim — prompt, FINALs, design e reviews anteriores reaproveitados.**
