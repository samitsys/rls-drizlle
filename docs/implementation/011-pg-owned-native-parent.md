# 011 — Parent privado pg-owned: autoria I/O dos dez cenários

**PARENT_PG_OWNED_READY_FOR_INDEPENDENT_ADMISSION.** Fonte concreta reconstruível,
**não executada/admitida, não QA nem prova de AC3**. Binding sucessor do child:
**PENDING_LINT_FIX_FINAL**; o binding original está congelado e sua execução está
bloqueada nos entrypoints de provision/admit/run até rebase explícito por FINAL.

## Entrega / ownership

Únicos outputs no repositório: este documento e
[`evidence/011-pg-owned-native-parent.json`](evidence/011-pg-owned-native-parent.json),
SHA-256 **`7ffcbc2cfcdfa6b204bc523b92f5bdac1adcebcb180fc6664e1a8529db11423c`**.
Não foram escritos produção, testes, helpers010, scripts009, manifests/configs,
AGENTS, story/plano, QA, coordenação ou FINALs anteriores. Frente autorizada:
`sql-pg-owned-native-parent-author`; registro é exclusivo do coordenador.

Parent MJS original privado de fixture-I/O: **911 linhas / 67794 bytes**, SHA-256
**`883ce500e3603da5714b5fb590d81847afec60f014499f9d8d2dec51d0d26f67`**.
Não é TS removido/transpilado, source de produto ou supervisor novo. Arquivado em
`artifacts[]`, `futurePath:null`, junto com `binding.mjs`, `provision.py`,
`launch.py`, `absence.py` e `archive-and-clean.py`. Cada um contém UTF-8, bytes,
linhas, hash e diff contextual contra seu instrumento validado de origem.

O JSON é autocontido: parent715 original, instrumentos originais/proveniência,
novos I/O, snapshots textuais completos `new`/`shared`, manifesto físico5715 de
dependências, bindings, matriz causal10, schemas/guards, receita de admissão,
rebinding e cleanup. Fontes de baseline arquivadas **não** são comandos para executar;
somente os artifacts explicitamente reconstruídos entram na receita futura.

## Inputs fechados e aviso superveniente

| Input | Identidade preservada |
| --- | --- |
| Desenho completo/§11B–12 | `9237645671f4bbb821cfa28e5fd8848a6c203006669393f51213f033be72cf08` |
| Dev6 FINAL | JSON `578b01922176af8057f7dc29418d26efbf48ff7684a4b0d1b28fc2e109681126`; manifest `f425510de86e2f2771d67b5af4e6c5f5197793302ce78adc3a7146e65f40f3fe` |
| Test8 FINAL | JSON `6ba69fdf76696781aae72b180c3f41c454e938509615211f758e031b3461bdeb`; manifest `da3b8a035f7678d15f87bc4c14a90d71983c76cbfa2af483862eb812b8723d0c` |
| Child **original desta autoria** | `540dd5ce033aa12575eb09317ccaa320839997dc9297aa6aca0bc3894740bbd7`, protocolo `pg-owned-v1`, 323 linhas lidas integralmente antes de escrever |
| Full14 original | `c185d79391d4561b054f1cb3ae7ca8efd2a093922ed74621e0747546c95177b4`; SHA256 UTF-8 do JSON compacto de pares `[path,afterHash]` ordenados, sem newline |
| Parent715 / record | Source `4b7ab7d35e4cd4ae239e8031e11a463202669d077ba7ae4794387308a25c7c95`; JSON `d7b189edb649d0f8ebb6e8a311b55d0945270fd6c4d11b1eff52734ccd8a2304` |
| QA de transporte/binding | `4f82bfb5f3969d30fad6e397ab5453fb77907b698e8ce682326b8d46c6549a5d`; 252 entradas de archive conferidas, sem executar seus scripts |
| Hold-ROLLBACK upstream | `07f0c9ddba8b1327b0ae082cc9cd6c353e4686fd14e34801c221410b1153a5b3`; apenas reuso, sem probe/calibração repetidos |

Dev6 é record de **metadados `files[].afterSha256`, não um array de sources**:
seus seis UTF-8 foram obtidos do root somente após hash coincidir com o FINAL.
Test8 veio integralmente de `sources[].sourceUtf8` do JSON imutável. Demais inputs
do grafo vieram dos bytes arquivados aprovados; conferiram com os paths/hashes
não14 do root antes do aviso, sem ler receipts/outputs da QA concorrente.

**Superveniência recebida:** QA FINAL6cec0fce encontrou três MEDIUM lint, sem
unidades/SQL; dois são throw lexical em finally dos children e o terceiro é
readonly negative de tipos. É **finding novo de QA**, não falha deste instrumento
ou retrabalho por lacuna de prompt. Não foi lido WIP da remediação nem adotado
child novo. Mudança legítima desses paths no root **não é** um falso finding de
hash divergente contra o snapshot540: os bytes originais permanecem no Test8.

### Slot de binding sucessor, bloqueador de execução atual

`executionBinding` conserva binding original e slots explícitos
`newChildSha256:null`, `newFull14Sha256:null`, `lintFixFinalRecordSha256:null`, com
`newBindingChild:PENDING_LINT_FIX_FINAL`. Não são stubs de protocolo: o instrumento
está implementado, mas não há autorização para inventar o próximo hash.

O futuro executor de admissão deve receber o **novo FINAL** `011-pg-owned-lint-fixes.md/json`,
validar hash/delta/paths autorizados e preservar este record imutável. Num **novo
record de binding**, substituir apenas seus três leaves FINAL, conferir que IPC/
matrix10/semântica não mudaram, atualizar os hashes exatos `EXPECTED.new` e
`EXPECTED.childSha256` do parent e o literal full14 do provision, recomputar sources/
artifacts/diffs/full14 e preencher os slots. Só então marcar esse novo binding
`FINAL_EXPLICIT_REBASE_AFTER_LINT_FIX` e admitir o **novo** grafo/receipt.

Receita completa em `executionBinding.requiredRebaseRecipe`. Não desabilitar hash,
verificador, negativo ou mismatch; não executar o snapshot/recibo antigo nem
contornar o guard importando parent diretamente. Diferença real de protocolo exige
blocker/revisão, não adaptação unilateral. Nada dessa remediação foi antecipado aqui.

## Delta mínimo de transporte / causalidade

Oito blocos conferidos **byte a byte** com os inputs aceitos: `bounded`,
`backendAbsent`, `proxy.close`, leitores de paths/grafo, estado/ledger de ownership
e identidades do parent, verificações de admissão, backpressure e bounds do framer.
O corpo `verifiedProof` do binding009 é idêntico ao original: chama os verifiers/
classificador/receipts reais, não devolve booleans como substituto da prova.

Mudanças necessárias: reconhecer somente os comandos simples fechados emitidos
pelo produto novo (`BEGIN/COMMIT/ROLLBACK`, SAVEPOINT/RTO/RELEASE `tenant_sp_1`),
rastrear ACK/Ready por geração, bridge IPC `pg-owned-v1`, hold/restore e COMMIT ACK
oculto, witnesses nos dois gates e oracle18/19. Nenhum hook/patch de driver/produto,
SQL admin arbitrário, interceptação de ORM ou evento/erro/query falsificado.

- Auth/ROW/Bind/extended SQL continuam opacos. Só se extraem framing/tipos, authOk,
  PID público e tags/Ready fechados; cancel secret/params/payloads não são extraídos
  como metadata nem persistidos. Notice/notification/frame desconhecido/TLS ou
  pipeline ambíguo invalidam o caso.
- Herdados **por conexão**: frame64KiB, pending256KiB/direção, total1MiB,2048frames,
  socket8s. Cada caso tem no máximo128 eventos/Ready por geração e24 eventos IPC.
  Streams stdout/stderr só geram contagens/hashes, limite256KiB e sucesso exige0.
- Apenas `commit-unknown` permite **segunda geração sequencial**, após primeira
  fechada, PID ausente e canário confirmado, para cleanup autorizado. Sem overlap/
  rotação/fault extra; cada geração retém seu PID wire, sem aplicar PID inicial à
  conexão nova. Uma segunda geração tem seu próprio budget herdado, não budget
  ilimitado por caso.
- Deadline do parent100s →240s para dez cenários; launcher aceito150s →300s no modo
  run, mantendo start_new_session/TERM60/KILL10. Não é novo supervisor/monitor;
  deadlines invalidam execução, nunca são usados como erro secundário SQL.

### Restauração de frame: diferença intencional frente ao spike antigo

Após CHILD_REJECTED, faults nested restauram **uma vez o frame original RTO/RELEASE**
retido, confirmam CommandComplete + Ready T e só então RESUME. Não é replay de work,
novo comando fabricado ou retry transacional. O secundário já entregue por pg ao
child continua preservado; sucesso tardio no servidor não limpa taint/erro do root.
Root-rollback-fault e combo **não** encaminham o frame retido.

Leitura pontual de pg8.23.1, com hashes conferidos contra o manifesto físico:
`client.js:101,702–731` mantém a query já enviada ativa no modo não-pipeline após
rejeitar por query_timeout e torna seu callback tardio no-op;
`client.js:373–395,616–639` libera a fila ao ReadyForQuery;
`query.js:122–149` recebe a conclusão tardia. O child não habilita pipeline e o env
é fechado. Isso sustenta **viabilidade estática**, não execução/prova nativa. Nenhum
instrumento acessa esses internals em runtime. Não surgiu blocker protocolar concreto.

## Matriz causal implementada — todos NOT_RUN

| Cenário | Gate/ação e checagens independentes |
| --- | --- |
| root-rollback-healthy | WORK_THROW_READY; P opaco; ROLLBACK encaminhado/ACK; exatamente P no child; canário desfeito. |
| root-rollback-fault | Mesmo gate, reter ROLLBACK real; rejeição nativa4s, descarte; `[P,R,...E]` por oracles RAM do child, nunca timeout do parent. |
| savepoint-recovery-healthy | CHILD_THROW_READY; RTO+RELEASE ACK; CHILD_REJECTED/RESUME; COMMIT outer160, não inner161. |
| rollback-to-fault | RTO retido; CHILD_REJECTED; restaurar original/ACK/Ready T; RESUME; root ROLLBACK, zero COMMIT. |
| release-fault | CHILD_RETURN_READY; RELEASE retido; restaurar após rejeição/ACK/Ready T; root rollback e mesma ref S preservada pelo child. |
| release-after-rollback-fault | RTO confirmado; RELEASE retido/restaurado após rejeição; root rollback e P/S preservados. |
| child-root-rollback-combo | RTO retido; após CHILD_REJECTED cortar par owned; CLIENT_END com callback ativa antes de RESUME; root query em client fechado rejeita sem frame wire; dois secundários SQL distintos antes dos eventos. |
| commit-healthy | COMMIT_READY; COMMIT/ACK; TResult e outer160 confirmados. |
| commit-unknown | Encaminhar COMMIT, observar C/Ready I reais e ocultá-los do client; rejeição nativa, sem replay/ROLLBACK; oracle19 confirma efeito, sem reclassificar a incerteza do caller. |
| commit-tag-rollback | SQL22012 real/Ready E; não alterar ACK; COMMIT recebe tag ROLLBACK e COMMAND_UNCONFIRMED, sem TResult/retry. |

As matrizes completas de campos/counters/transporte estão no JSON. Antes de armar:
queries anteriores settled no wire, BEGIN/(SAVEPOINT quando pertinente) confirmados,
Ready T (E só no SQL22012), pending0, auth/PID/socket únicos e gate/source concordantes.
READY, gates, fases únicas RESUME, CLIENT_END por geração, UNIT_RESULT,
CLEANUP_DONE e END têm schemas/chaves/enum/tipos fechados e ordem estrita. END.ok
sozinho não basta; facts de identidade/opacidade/ordem são comparados em RAM **pelo
child**, sem alegar identidade de objetos entre processos.

## Witnesses e cleanup fail-safe

Em **UNIT_RESULT/verify-unit**, antes de permitir Pool.end do caller:

- Fault/error com descarte: fechar par e confirmar ausente o PID derivado do wire,
  não adotar PID IPC como autoridade. Healthy: backend fica legitimamente idle
  até Pool.end; não exigir ausência prematura.
- Inspecionar somente canários160/161 por consulta **fechada**, app role e transação
  read-only/GUC LOCAL próprio; depois `fixture.oracleRls` original compara18 ou19
  **tuplas exatas** e catálogo. Outer permitido é TEXT parent160/A/
  `${run}_pg_owned_outer`; inner161 nunca pode sobreviver. Nenhuma row é persistida.
- Se committed, RESUME autoriza o child a limpar160 via sua factory real. Em
  **CLEANUP_DONE/verify-cleanup**, confirmar oracle18 antes de RESUME/Pool.end.
  Unknown pode usar novo client/PID; ambos entram nos witnesses finais.

Depois de END: reap/streams/grupo child → proxy/listener/ambas as pontas → ausência
de **todos os PIDs wire** + oracle18/catálogo, tentados separadamente → metadata
Pool.end → fixture.cleanup. A última oportunidade externa de witness é finita e
ocorre antes do Pool.end de metadata; falha anterior não é apagada se recuperar.
UNCERTAIN bloqueia destruição/completed e retém fixture/home/ownership exatos.

Primary discriminado inclusive falsy, cleanup distinto/ordenado por Object.is e
Aggregate final após cleanup permanecem; nunca finally substituindo o primário.
Valores de erro ficam privados. Classificação usa WeakMap/whitelist sem acessar
getters/message/stack/cause/DSN; JSON guarda só campos fechados/hashes/classificações.
Fechar Docker não substitui witness de backend/oracle. No caso inválido, não apagar
o banco para forçar baseline verde ou remover staging com resíduo incerto.

## Receita futura e integridade, não autorização de execução agora

Após FINAL lint/rebase explícito/review: criar TMP **novo** prefixo
`011-pg-owned-native-`, reconstruir artifacts verificados e novo record como
`parent-record.json`. `provision.py` materializa fontes66/24 e dependências físicas
hash-matched, sem symlinks/install/outputs compartilhados. `launch.py admit` usa
009 original no snapshot `new` e shared pg-only rigoroso; `launch.py run` usa só
JS emitido/admitido, child/factory/helpers de paths fixos. Sem TS direto/stripping.

Env allowlisted: PATH/HOME/TMPDIR próprios, LANG/LC_ALL=C, TZ=UTC, NO_COLOR=1;
sem NODE_OPTIONS, PG*, DATABASE_URL ou credenciais herdadas. Recibos/inputs/outputs
reverificados antes/depois de cada caso e shared antes/depois da execução.
`absence.py` faz auditoria readonly de IDs/portas/grupos owned. `archive-and-clean.py`
arquiva/hash-confere antes de remover **somente o staging/inode owned**, e só com
cleanup e ausência independentes confirmados; falha mantém staging. Não emite QA.

Os paths concretos de receipts/verifiers e argv estão nos sources/receita do JSON;
não cabe ao futuro QA inventar o instrumento, novo checker ou callback permissivo.
G3 **exact7/native1** continua não TSC PASS; Node26.13/TS7/RC.5/pg-types8.23.1,
strict/EOPT/skipLibCheck:false intactos, shared native0 e G4/G5 sem waiver.

## Ledger desta autoria / parada

1. Leitura integral do child/protocolo e fontes FINAL, hashes/proveniência.
2. Reconstrução stdlibPython dos instrumentos/252 entradas aprovadas em TMP próprio.
3. Leitura pg pontual para a nova restauração; **sem reprobe**.
4. Patches do delta I/O; montagens textuais intermediárias acompanharam mudanças
   reais de fonte antes do freeze (schema/resume/error e PID wire), não testes.
5. Aviso lint superveniente incorporado como binding PENDING, sem ler WIP/fix novo.
6. Selagem UTF-8/diffs/manifestos e **28 guards textuais**; cleanup na mesma execução.

Sem falha de parser/selagem, retrabalho de prompt, teste ou checker repetido. Nenhum
JS/Node --check/import/função, npm/install/lint/TSC/emissão/build/unidade/child/SQL/
DB/Docker/TCP/sinal foi executado. Os seis instrumentos de runtime futuro **não**
foram invocados; Python executado aqui tratou somente texto/hash/arquivo/cleanup.

TMP `011-pg-owned-parent-author-u8c3w59c` removido **depois de persistir sources e
diffs**, ausência confirmada; recursos runtime0, PIDs/PGIDs nativos gerenciados0,
resíduos próprios0. Não inventados PIDs das ferramentas foreground. Seis inputs
FINAL permaneceram intactos. Nenhum novo agente, MCP, monitor, supervisor ou polling.

**Parada atingida:** instrumento congelado para revisão/admissão independente,
com **novo bindingChild PENDING_LINT_FIX_FINAL** e guard bloqueando o original.
Não se fecha AC3, QA ou Done; disponibilidade/handoff/sinais são lanes separadas,
não ampliadas aqui. Memória consultada: **sim — contexto/FINALs reaproveitados**.
