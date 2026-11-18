# 014 — Delta validado; falha real de runtime/closure instalada

**FAIL_INSTALLED_WORKER_RUNTIME_AND_DRAIN_UNCERTAIN — F014-NC-01 OPEN.**
O worker instalado saiu1 sem READY/probes/ACK CLOSED. O resultado original é
**UNCERTAIN**, não experimental-ready. Não há evidência de escape RLS, mas a
confiabilidade do bootstrap/closure do candidato não foi demonstrada.

## Escopo e gates — 06/11/2026,05:40–05:49 UTC

Frente `local-candidate-negative-codes-cleanup-validation`. Reviewf3b0 reutilizado
fora dos três deltas c1d7. Hashes after e inversões before conferiram exatamente.
Códigos8/13 alinhados ao raw anterior; tokens/posições/restauração/repaired/11
contextuais preservados. Cleanup passa o primário opaco/falhas distintas ao helper
existente sem relaxar ownership/promoção; accepted=true continua sem cleanup.

| Execução, uma vez cada | Resultado |
| --- | --- |
| Node/npm `--version` | 0/0,26.13.0/11.20.0 |
| Prepare009 test + focal sob lease/receipt/supervisor originais | 0/0,**58/58 PASS** |
| `npm run lint` | **0**, zero warnings/errors; warning anterior resolvido sem supressão |
| `npm run typecheck` | **native1**, quatro TS2420 exatos/zero locais/TS2307=0 |
| `npm test`, pretest original | **0**,**977/977 PASS**, sem fail/cancel/skipped/todo |
| `npm run build` + verifyReceipt | 0/0,58 outputs/full1/target1/emitter2 |
| Consumer original sem `--artifact` | **1**, original final **UNCERTAIN** |

Nova regressão do helper real executada no focal/full: identidade do primário,
opaque AggregateError, ordem/dedup e cleanup-only. Três preparações009 mantiveram
removed16/repaired16 native1 e flags rigorosos; test67 outputs. Nenhum G3/TSC PASS.

## G5 instalado avançou corretamente com quatro

Install/ci core e Nest0; core types/build/smoke0. Nest baseline1/emitter2,
**EXACT_FOUR_WAIVER**; mesmo status propagado à lane CLI, sem tipos strict PASS.

| Contraprova instalada | Native | Local + upstream |
| --- | --- | --- |
|23 legados removed/repaired | 1/1 |27/27 =23+4 |
|11 contextuais removed/repaired | 1/1 |15/15 =11+4 |

Tuplas/messages exatos, repaired TS2578, source6a0ab652 restaurado. Proofs de emissão
core/Nest, preimages/config/grafo/inventário e texto nativo foram verificados pelo
entry independente original e reanalisados. **F014-F05-T02 CLOSED**.
Não se parou por codes/waiver/metadados; o runtime posterior realmente falhou.

## F014-NC-01 — bootstrap/ACK/drain do worker instalado

Worker PID65880: native1, streams/child fechados, bytes inesperados em stdio,
sem ACK CLOSED; o timeout local de fechamento foi registrado. Outer PGID64224:
childExit1/groupEmpty:true, sem escalation/deadline externo.
Primário **WORK_FAILED**, cleanup **DRAIN_FAILED/OWNERSHIP_FAILED**.

Core2 casos PASS; PostgreSQL real em duas fixtures: O-BASELINE18 e
O-COUNTERPROOFS PASS (dataset/missing-row/policy detectados/restaurados).
Nenhum READY/resultado de probes retornado. I-CONTEXT/programáticos, HTTP e CLI
não executados; exemplo não iniciado. Não inferir proteção instalada desses casos.

Locais para remediação: `support/installed-consumer.ts:2032–2126`,2652–2679 e
2953–2965. O collector observa o exit/ausência de ACK, mas o worker descarta stdio
por privacidade (2052–2056); o primário concreto não está demonstrado.
Diagnósticos novos delimitados: `node --check` do worker preservado0 e import-only
das oito linhas originais0, **sem bootstrap/IPC/probes/DB**. Não são retries do
consumer nem prova da causa do startup. Corrigir a causa/ACK real com stage/error
codes bounded não secretos; nunca retirar guard/ACK ou fabricar aprovação.

## Fresh pack e QA-D parcial

PACK atual0: SHA256 **`08d00b5ad3a87d2e36f14ab374677f21dd169f1233849e60cec41536d0efecf2`**,
54322 bytes/59 membros:58 dist+package.json,0 maps, bin0755/quatro exports.
Bytes publicados medidos iguais ao08d0 anterior, mas **build receipt, inputs e
PackAuthority novos e diferentes**; nenhuma attestation antiga foi emprestada.
SHA512/SRI/TAR/inventário corrente conferidos. O exemplo não reutilizou pacote.

Três grafos atuais library/core/Nest e audits originais **0/0/0**, vulnerabilidades0;
sem audit manual duplicado. QA-D limitado a supply-chain/artefato: runtime reprovado,
sem suporte geral/publicação/legalPASS; pacote continua privado UNLICENSED.

## Cleanup e retenções — original não foi reescrito como sucesso

Original reteve duas fixtures/transient/control/lease por closure incerta.
Recuperação separada, na mesma rodada, via **NativeDocker original**, daemon local
verificado e os IDs exatos registrados: labels/names/imagem/network/ausência de
foreign members e host mounts conferidos antes da remoção. **Dois containers e
duas networks removidos, quatro IDs ausentes verificados**. Sem SQL administrativo,
recursos novos ou descoberta/sweep global. Tokens privados não foram divulgados.

Worker e grupos próprios ausentes; HOME/cache/TMP dos coletores/diagnósticos e
Docker config temporária próprios removidos por ownership, ausência verificada.
Lease `.checked-lease` dev16777233/ino110358646 **retido**, não liberado por token.
Retidos por identidade: `014-control-T6XEq6` e `014-run-LbhxRk` (incluindo transient,
marcador, worker/proofs), outputs test67/build58 e receipts originais, reports/raw.
Nenhum staging checked remanescente. Não se alega zero resíduos globais ou closure
original correta; a recuperação Docker não converte o resultado UNCERTAIN em PASS.

## Evidências e fechamento

[JSON](evidence/014-negative-codes-cleanup-validation.json), SHA256
`5bdfd03569e0e959d9e5c1a41d5d727e5d080a2103be058a73ce6c30e05e1564`.
[Original final](evidence/014-negative-codes-consumerResources-014-run-LbhxRk-consumer-wrapper-final.json),
[worker preservado](evidence/014-negative-codes-installed-worker.mjs),
[journal de recovery](evidence/014-negative-codes-owned-recovery-journal.json).
Raw de negativos/proofs/audits/execuções vinculado uma vez no JSON.

Execuções: delta novo → focal/gates/build/consumer; finding real → syntax/import-only
diagnostics e recovery dos quatro IDs. Zero rerun/autofix/subagentes; sem falha
própria de parser/coleta nesta rodada. Sem source/manifest/lock/config/ledger/story,
consumidor NestJS externo, recursos remotos, push/PR/publicação. Critério de parada: finding real
acionável de funcionamento/closure, não gate artificial de tipos.

**Memória consultada: sim, reaproveitada** — ADR10/M4/6125/b62f/f3b0/c1d7.
Docs da tarefa reutilizadas: Node26 fs/test/child_process, npm11.20/TS7.0.2;
nenhuma API externa nova ou alteração de pins/política.
