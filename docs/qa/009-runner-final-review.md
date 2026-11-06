# QA009 — revisão final do componente runner

**COMPONENT_ACCEPTED_BY_HASH — 9/9 regressões independentes passaram.**
Resolvidos **neste componente congelado** `SEC009-RUNNER-SIGNAL-01` (HIGH) e
`REG009-STALE-RECEIPT-01`. Não é Done009, QA-A global, aprovação010 ou G3/G4/G5.

Revisor independente dos autores dos dois fixes009 e de `runner-signals.test.mjs`.
Este revisor foi autor das regressões host010: **não está aprovando010 nem QA-A**.
Nenhum código, teste, expectativa, record autoral ou lifecycle foi alterado.

## Freeze e evidência

| Arquivo | SHA256 conferido antes/depois |
| --- | --- |
| `packages/tenancy/scripts/run-tests.mjs` | `3b9be5766f2a328ab96274528de8c03cae019b46be07d0f28d79fc0ea1abb496` |
| `packages/tenancy/scripts/compile-checked.mjs` | `bdd3556f3ac332976caab5236f6045be5d916dffcecdfe8d80939f0affd8b588` |
| `packages/tenancy/scripts/runner-signals.test.mjs` | `38049d8d080b92f4ebc0e793d1fdd3674040dae80c465a1ea3bb25c3b097576b` |

Evidência própria: `docs/qa/evidence/009-runner-final-review.json`, SHA256
`fc6c00e3a08198218df731b7ccaf6b8c830281d437e69798b51238adb1d2eef5`.
Contém raw stdout/stderr, argv/env/cwd/exits, sources e 22 hashes de entrada,
diff D→final, registros de processos, instrumentos próprios e archive sem perda
de **18.203.203 bytes** com as nove evidências completas de preparação.

Referências conferidas e reutilizadas, **não reatribuídas ao novo runtime**:

- QA bootstrap estático: `0e5afbff2e0ac5c3eb4252a69c6ed283b5f91f53ee1f53ae5637151584fc8f57`.
- Regressão autoral anterior: `790e89672cf5ca0fe7fd8ffc3e8e9e6db573ba29dd53aeb38db3ba97e135d822`,
  **8/9 FAIL** no runner D `6b5f751…`; preservada como histórico.
- Fix stale: `0e728a3a3b63844d612eda3bd7f38b3ecbe5d4f68e7fd3365a279bd9f304caef`,
  8/8 autorais e nove preparações. Archive/hash decodificado e conferido read-only.
- Fase D: archive SHA256
  `c13534ab3b01400071a1f1ece0dea03f7b485260c06ccea8c2e6e959930b16bd`,
  com sources anteriores e provas autorais 14+4, startup143 e lease1/1.
  `compile-checked.mjs` atual é byte a byte igual ao source D preservado.

## Revisão estática do delta e dos controles

### SEC009-RUNNER-SIGNAL-01 — resolvido por hash

O antigo `spawnSync` detached sem encaminhamento foi substituído por supervisor
assíncrono POSIX (`run-tests.mjs:18–114,148–205`). Handlers SIGINT/SIGTERM são
instalados antes do lease; falha na revogação não impede encaminhar o sinal ao
grupo derivado exclusivamente do child criado pelo runner.

O supervisor espera `close` do child e ausência do grupo. Descendentes após saída
do leader recebem teardown; há grace/escalada SIGKILL/espera limitada. Falha de
teardown retém lease e não vira sucesso. O resultado distingue `childExit`,
`childSignal`, `spawnError`, motivo de parada e exit operacional; saída natural
não zero não é substituída por sucesso ao encerrar descendentes.

**Prova independente nova:** quatro sinais após handshake runtime, inclusive
worker/grandchild resistentes; exits130/143 consistentes, `groupEmpty:true`,
escalada observada nos dois resistentes, recibo revogado e lease ausente. O driver
exige ausência **antes** do cleanup de emergência; nenhum resgate foi necessário.

### REG009-STALE-RECEIPT-01 — resolvido por hash

Delta D→final limitado ao revogador e à sua instalação
(`run-tests.mjs:117–145,159–162`):

1. `receiptRevoker(pkg, owned)` é estabelecido **antes** de `verifyReceipt`.
2. Cleanup exige lease próprio, recibo/evidência regulares sem symlink, token
   correspondente à última preparação test bem-sucedida, `identity.pkg` exato e
   admissão compatível. Um token legível isolado não autoriza unlink.
3. Antes da remoção, reconfirma parents físicos, inode/dev do pacote/recibo,
   token e ownership do lease. Recibo foreign/ownership incerto é recusado e
   preservado. O revogador não limpa a árvore de outputs.
4. `verifyReceipt` continua obrigatório antes e depois do runtime, comparando
   identidade do compilador e inventários/hashes de inputs/outputs.

Assim, falha de freshness já encontra o revogador instalado, mas a autorização
de limpeza não admite execução. **O nono teste inalterado agora passa:** source
owned alterado causa recusa não zero, nenhuma suíte iniciada, recibo revogado e
lease liberado. Outputs/recibos foreign e links detalhados: revisão de source e
provas autorais8/8, **não oito novos casos independentes executados aqui**.

### Lease assíncrono e falhas de finalização

`compile-checked.mjs:28–88` aguarda `work(owned)` antes de liberar; release exige
inode/dev/token do diretório e owner, sem seguir symlink ou roubar lease existente.
Work rejeitado e release falho são preservados em `AggregateError`; teardown
incerto (`retainLease`) conserva o lease. `run-tests.mjs:183–201` agrega erro
primário/cleanup e revoga admissão em falha de finalização, sem retornar sucesso.

As quatro preparações concorrentes foram recusadas enquanto o runtime ainda
mantinha o lease, sem alterar recibo/output/lease. O nonzero natural e os sinais
preservaram resultados observáveis. Faults simultâneos de finalizer, substituições
posteriores à captura e mutação após work foram **inspecionados/contextualizados**,
não acrescentados como novos testes runtime desta rodada.

## Execução independente: uma invocação, todos os nove casos

Em cwd `/Users/satanare/dev/rls-drizzle/packages/tenancy`, com Node26 absoluto e
primeiro no PATH, HOME/TMP próprios e env allowlist sem configs/flags herdados:

```sh
RLS_009_RUNNER_SHA256=3b9be5766f2a328ab96274528de8c03cae019b46be07d0f28d79fc0ea1abb496 RLS_009_COMPILER_SHA256=bdd3556f3ac332976caab5236f6045be5d916dffcecdfe8d80939f0affd8b588 /Users/satanare/.nvm/versions/node/v26.13.0/bin/node --test scripts/runner-signals.test.mjs
```

**2026-11-04T23:38:07.928Z–23:39:16.162Z**, native exit**0**, signal/spawn error
ausentes. Reporter observado: **spec**, summary **10 tests /10 pass /0 fail**,
incluindo o parent; **9 casos funcionais**, zero skip/cancelled/todo no programa.

| Caso existente, não editado | Resultado independente |
| --- | --- |
| SIGINT após handshake | PASS, runner130; recibo/lease ausentes e grupo vazio. |
| SIGTERM após handshake | PASS, runner143; mesmo cleanup. |
| SIGINT resistente | PASS, runner130, worker/grandchild confirmados, escalada verdadeira. |
| SIGTERM resistente | PASS, runner143, worker/grandchild confirmados, escalada verdadeira. |
| Natural zero | PASS, runner0 real, lease liberado. |
| Natural nonzero | PASS, runner1, falha intencional da suíte preservada; recibo revogado. |
| Timeout `node:test` | PASS, runner1 e `test timed out after 1500ms`; não é deadline interno300s. |
| Lease/output foreign | PASS, recusa nativa não zero, nenhuma suíte; bytes preservados. |
| Input alterado | PASS, recusa nativa não zero, nenhuma suíte; recibo e lease ausentes. |

O driver imprime sete registros `RUNTIME_RESULT`; todos têm grupo vazio e
spawnError nulo. Os dois casos de recusa verificam native nonzero/signal nulo e
ausência de suíte, mas **não imprimem o valor numérico exato nem seus streams
internos**. Não atribuir um exit1 específico a esses dois casos sem outro registro.

Stdout externo integral: **27.379 bytes**, SHA256
`d59c77f5e1c87c200978c3b08a3d80a7d5b7ee98b41db6973a642e7f14ae5b2d`;
stderr externo vazio. Falhas/cancelamentos esperados dentro da fixture são os
negativos do teste, não falhas do programa externo.

## Preparações: native FAIL mantido

O driver foi inspecionado antes de executar: copia fisicamente somente o inventário
selado009/core/contratos/fixture, preserva configs/includes e valida dependências
contra lock/versões/bytes, sem alias de workspace. Não varre o source atual inteiro.
Não inclui código010/013 ou usa `.test-dist`, receipts ou leases compartilhados.

Cada cenário altera a fixture e exige recibo novo. As **nove preparações** do
próprio driver passaram operacionalmente; suas evidências foram capturadas
read-only antes da remoção e reanalisadas sem recompilar:

- full checker**1**, target checker**1**, emitter**2**, wrapper operacional**0**;
- **sete tuplas completas exatas**, comparadas ao oracle independente preservado;
- strict/EOPT=true, skipLibCheck=false, sem noCheck; noEmitOnError=false **somente
  no emissor**, conforme ADR0006/0007;
- negativos mandatórios do preparo16+16. **Nenhuma campanha extra de 32 oracles**
  foi executada para código inalterado.

**Não é tsc PASS. G3 permanece waiver parcial de sete; G4/G5 sem waiver.**

## Cleanup e ledger desta revisão

O driver confirmou ausência antes de emergência nos nove casos, fechou os sockets
e removeu sua raiz marker-verified `009-sig-IygVQP`. Observador externo registrou
**154 PIDs /107 PGIDs** por descendência/path owned e reconferiu ausência na análise
e na selagem final. São identidades conhecidas, **não total de todos os processos
efêmeros criados**. Zero órfãos antes de rescue; nenhuma recuperação executada.

Após preservar as provas, removida exclusivamente a raiz auxiliar
`QA009runnerfinal-cs4pq4vo`; ausência confirmada. Recibos/leases/outputs próprios
estavam nas raízes removidas. Nenhum recurso ou output compartilhado foi tocado.

| Execução | Motivo / classificação | Resultado |
| --- | --- | --- |
| Python: hashes/shapes/Git marker | Conferir freeze/referências sem WIP | 0; Git ausente, não inicializado |
| Node26: archives/source D/provas autorais | Conferir integridade e localizar delta; sem executar autores | 0 |
| Python: inventário focal/criação TMP | Conferir allowlist e ownership | 0 |
| Node26 `audit.mjs` → driver existente | Novo código após findings + revisão independente exigida | **Driver0; auxiliar1 por parsing próprio** |
| Python: leitura do raw salvo | Diagnosticar formato, sem repetir testes | 0 |
| Node26 `analyze.mjs` | Corrigir somente análise read-only do mesmo stdout e das nove preparações | 0, 9/9 e native statuses conferidos |
| Python: diff D→final/contagens | Materializar delta exato e conferir resultados | 0 |
| Node26 `finalize.mjs` | Revalidar hashes/PIDs/PGIDs, arquivar raw e remover TMP owned | 0 |
| Verificação documental final read-only | JSON/hashes/archive/fences/whitespace/PIDs/PGIDs/TMP; 23:44:25.043Z | 0, sem nova execução runtime |

**Falha própria, não finding:** o auxiliar esperava summary TAP (`# tests`), mas
o Node emitiu `spec` (`ℹ tests`). O programa nativo já havia terminado0, com10/10.
O falso negativo e o código original estão preservados. Corrigida a interpretação
**dos mesmos bytes**, sem rerun do driver, mudança de oracle ou máscara de cleanup.
Nenhum retrabalho de prompt ou repetição de teste no mesmo hash.

## Limites e reuso no fan-in

Aceite limitado a POSIX e aos hashes registrados. Escape deliberado de grupo/session
está fora do contrato. Checks inode/dev/token são path-based: **não constituem
garantia atômica contra filesystem hostil concorrente**. Substituição após captura
foi inspeção, não contraprova runtime nova.

Timeout interno300s/spawn error, startup143, mutação após work e faults detalhados
de finalização/symlinks têm source/provas autorais como contexto; não integram os
nove casos independentes. Sem inferir cobertura geral desses interleavings.

Não executados root lint/typecheck/test/build, checked-tooling completo, install/ci,
DB/Docker ou gates globais. CLI013 em escrita não foi lido. Staged candidates JSON
não foram aplicados. Nenhum subagente, MCP midtask, publicação ou mudança de story.
`RTK.md` herdado continua ausente; nenhum substituto foi criado.

QA-A futuro pode **reaproveitar esta matriz9 por hashes e contrato de ambiente
iguais**, evitando nova rodada gratuita. Gates integrados continuam pendentes do
freeze de todos os writers. Este parecer não aprova o trabalho host010 deste autor.

**Memória consultada: sim — resumo do coordenador/conversa, ADRs e artefatos009
reaproveitados; sem MCP midtask.**
