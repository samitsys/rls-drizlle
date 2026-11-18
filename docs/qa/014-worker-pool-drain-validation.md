# 014 — drain validado; cancelamento CLI não comprovado

**POOL_DRAIN_VALIDATED_CLI_CANCELLATION_UNPROVEN.** F014-WR-01 resolvido no
escopo instalado; novo **F014-PD-01 OPEN**. Consumer original **exit1/UNCERTAIN**;
sem candidato experimental final, exemplo ou TSC/G3/G5 strict PASS.

## Delta e gates frescos — 06/11/2026

Review somente98f2: helper real autocontido `createWorkerPoolClose`, serialização
em ownPool e quatro regressões EventEmitter. Inversão dos dois arquivos recompôs
9fe47ebe/8fa53a98; atuais5210cb2b/5b0f28f8, validator deb80031 intacto.
Guard/READY/sender/Pool options/casos SQL/closeAll/asserts/admissão não mudaram.
Reviews19072/5bdf/c1d7/aab2/M4 e diagnóstico2cca reutilizados, não reexecutados.

| Execução, uma vez cada | Motivo / resultado |
| --- | --- |
|Node/npm `--version` |Toolchain requerida:0/0,26.13.0/11.20.0 |
|prepare009 + focal original |Código novo:0/0; **64/64**, incluindo quatro regressões reais |
|`npm run lint` |Código novo:**0**, sem warnings/errors |
|`npm run typecheck` |**native1**, quatro TS2420 exatos, zero locais/TS2307 |
|`npm test`, pretest009 original |**0**, **983/983**, fail/cancel/skipped/todo0 |
|`npm run build` + verifyReceipt |**0/0**,58 outputs; checker1/1, emitter2 condicionado |
|consumer original, sem `--artifact` |Fresh PACK/install/G5/worker/HTTP/CLI:**1/UNCERTAIN** |
|recovery owned original |Finding CLI/cleanup atual:0, somente IDs desta rodada |
|análise de raw/proofs/frames |Mesmo raw, zero chamadas de produto; sem rerun |

Preparações focal/pretest/build: strict/EOPT/skipLibCheck:false, negativos16
removed/repaired preservados. Test67 outputs; build58. Native1/emitter2 autorizados
continuam erros nativos, não tipos corrigidos. Zero retry, autofix ou subagentes;
falhas próprias0/retrabalho de prompt0. Nenhum source/config/manifest/lock alterado.

## Artefato e instalação correntes

Fresh PACK0, **SHA256 `08d00b5ad3a87d2e36f14ab374677f21dd169f1233849e60cec41536d0efecf2`**,
54322 bytes/59 membros/58 dist/0 maps/bin0755/quatro exports, SHA512/SRI conferidos.
Mesmo digest publicado medido, **proofs novos**, não sidecar emprestado:
inputs51c83fd6, buildReceiptbf632b04, packAuthority8461b7d6.

Core install/ci/types/build/smoke0. Nest install/ci0, **EXACT_FOUR_WAIVER**,
checker1/emitter2, emissão/preimages/config/grafos/inventário conferidos.
Negativos legados23 e contextuais11: removed/repaired native1/1, **27/27 e15/15**
diagnósticos completos; códigos/tokens/posições/TS2578/fonte6a0ab652 restaurada.
Três audits originais de grafos distintos library/core/Nest: **0/0/0**, vulns0.
QA-D supply delimitado, não aprovação final/legalPASS ou publicação.

## F014-WR-01 resolvido — IPC real, sem overlay

Worker65140: **07:23:52.136–07:23:56.184 UTC**, **native0/signal:null**,
deadline:false, stdio0, forcedTermination:false, streams/active0.
READY → RUN_PROBES → PROBES_DONE aceito → STOP → **CLOSED aceito**, fechamento natural.
Helper novo presente no worker emitido preservado; nenhum `socketsClosed` antigo.

Core2 PASS. Nest: **30 PASS/0 FAIL**, incluindo sete probes, todos os20 casos HTTP,
O-BASELINE18/O-AFTER-PROBES18/O-COUNTERPROOFS. I-CONTEXT:17 cenários,9 HTTP,
oracles before/after verdadeiros. H-ABORT comprovou request/socket close e followup200.
**O-FINAL20 NOT_RUN** após a frente CLI; Nest final permanece INCONCLUSIVE por isso.
Não se transforma esse sucesso operacional em suporte geral ou tipos PASS.

## F014-PD-01 — cancelamento instalado e cleanup final

**K-CANCEL**, comando34, PID65839,07:24:06.643–07:24:06.665 UTC:
SIGINT entregue ao próprio PID com afterSpawn:true; **nativeExit:null/SIGINT**,
sem JSON/relatório cancelado/exit5. Captura original: **forced:false**,
deadline:false, streams fechados, descendantsEmpty:true. Não houve SIGKILL nesse CLI.

O helper envia SIGINT no `spawn` do processo + `setImmediate`, sem witness de
readiness da aplicação (`captureInstalledCommand`849–856). Isso **não comprova**
registro dos handlers ou entrada em doctor; não afirmar que o CLI ignora SIGINT
depois de pronto nem que abriu SQL. A projeção marca qualquer signal como unsafe
(1536–1553), impedindo oracles finais/cleanup (2739–2755). O resultado real foi
INCONCLUSIVE e retenção de duas fixtures/lease, não apenas contador incorreto.

Remediação: tornar a entrega de cancelamento dependente de readiness real e
comprovar saída tratada5/CANCELLED + oracles/cleanup final, sem sleep, exit fake,
supressão de sinais ou relaxamento do guard. Nenhuma correção ou tentativa nesta QA.

**Divergências privadas separadas, não tratadas como bugs funcionais do CLI:**

- K-BASELINE/K-CONTEXT-V2: native0/conformant/findings0 corretos; checker privado
  espera quatro checks, mas o resultado também inclui inventory-v1/v2, total5.
- K-DRIFT: fixture policy-true retornou4/unsupported/SURFACE_UNSUPPORTED; o teste
  existente `doctor.integration.ts:503` já classifica essa expressão como
  unrecognized. Expectativa privada1/CATALOG_DRIFT diverge desse contrato.

CLI original:8 PASS/3 FAIL/1 INCONCLUSIVE. Essas divergências de expectativa não
foram usadas isoladamente para parar, nem convertidas artificialmente em PASS.
O bloqueio operacional adicional é cancelamento tratado/fechamento final não
comprovados. Sem regressão de isolamento estabelecida; exemplo não autorizado a
partir de consumer UNCERTAIN. Primário WORK_FAILED/cleanup OWNERSHIP_FAILED mantidos.

## Cleanup — mesma rodada, sem tocar históricos

Cinco fixtures PostgreSQL criadas. Três extras CLI já tinham oracle/ownership e
container/network ausentes pelo helper original. As duas principais foram
recuperadas por **IDs/daemon/imagem/labels/names/network/mounts**, com quatro
ausências verificadas. Total: **cinco containers e cinco networks ausentes**.

Todos os PIDs de comandos/worker/entry e grupos próprios ausentes; outer63651
groupEmpty:true, sem escalation/deadline. Worker CLOSED/native0 encerrou seus
listeners legacy/context; não se inventou uma sondagem TCP independente.
Requests/sockets HTTP têm evidência própria de fechamento. Recovery não transforma
o report UNCERTAIN original em PASS nem substitui os oracles finais faltantes.

Creation-chain authority→marker/owner/devino/bindings e inputs root/instalados
reconferidos. Transient ino110474377/control110474376/marcador removidos; owner
ino110474349/lease110474348 por último. HOME/cache/config/TMP owned removidos.
Retenção explícita: `014-run-WZX7l8`, dev16777233/ino110474374, só `retained/`,
**60 arquivos intactos**, mais os novos QA raw/scripts; outputs test67/build58 e
receipts originais mantidos. Sem sweep/receipt manual ou zero resíduos globais falso.

## Evidência

[JSON](evidence/014-worker-pool-drain-validation.json), SHA256
`98e5e350b12f56bcad473d613041638f5f4073772a91314b29a52395e3c8d830`;
[original final](evidence/014-worker-pool-drain-consumerResources-014-run-WZX7l8-consumer-wrapper-final.json),
[worker](evidence/014-worker-pool-drain-installed-worker.mjs),
[recovery](evidence/014-worker-pool-drain-owned-recovery-journal.json).
Raw/tuplas/proofs/audits/diffs autorais vinculados por hash no JSON.

**Memória consultada: sim** —98f2/2cca/19072/5bdf/c1d7/ADR0010/M4/6125 reutilizados.
Docs MCP pg8.23.1/pg-pool3.14.0 end/remove/events e Node26.13.0/fs/IPC/test/URL
reutilizadas; nenhuma API externa nova. Pins TS7.0.2/Nest12.3.3/DrizzleRC.5/mysql2@3.24.6
mantidos. Sem rootinstall/consumidor externo/remotos/publish/push/PR/story/ledger writes.
