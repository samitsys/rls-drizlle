# 014 — READY corrigido; falha real posterior em probes/CLOSED

**FAIL_INSTALLED_PROBES_AND_CLOSED_ACK_UNCERTAIN — F014-WR-01 OPEN.**
Consumer original terminou **UNCERTAIN/exit1**, não experimental-ready.
F014-NC-01 resolvido no escopo do produtor READY; restante do drain não aprovado.
Não há evidência de escape RLS nem TSC/G3/G5 strict PASS.

## Delta e rodada — 06/11/2026,06:31–06:40 UTC

Review somente dos dois deltas aab2: helper URL autocontido/injetado, campo READY,
sender async e duas regressões. Inversões recompõem3be37d/d664c4; validator deb800
intacto. Guard/porta80/protocolo/roles/oracles não foram relaxados. Reviews de
core/M4/tipos/driver e diagnóstico9f247 reutilizados, sem nova investigação desses temas.

| Execução, uma vez cada | Motivo/resultado |
| --- | --- |
| Node/npm `--version` | Toolchain requerida:0/0,26.13.0/11.20.0 |
| Prepare009 + focal sob lease/receipt/superviseRuntime originais | Delta novo:0/0,**60/60 PASS** |
| `npm run lint` | Código novo:**0**, zero warnings/errors |
| `npm run typecheck` | **native1**, quatro TS2420 exatos/zero locais/TS2307=0 |
| `npm test`, pretest original | **0**,**979/979 PASS**, fail/cancel/skipped/todo0 |
| `npm run build` + verifyReceipt | **0/0**,58 outputs/full1/target1/emitter2 |
| Consumer original sem artifact | Fresh pack/install/G5/IPC reais:**1/UNCERTAIN** |
| Recovery owned com NativeDocker original | Finding runtime:0, IDs desta execução somente |

Preparações focal/pretest/build mantiveram strict/EOPT/skipLibCheck:false e
removed16/repaired16 native1. Test67 outputs; build29 roots/grafo1049; full72/grafo1225.
Typecheck1/emitter2 autorizados continuam erros nativos, não compilação corrigida.

## G5 experimental e artefato correntes

Core/Nest install e ci0; core types/build/smoke0. Nest checker1/emitter2,
**EXACT_FOUR_WAIVER**, mesmo multiconjunto upstream; CLI herda a admissão, não runtime.

| Negativos instalados | Native removed/repaired | Diagnósticos completos |
| --- | --- | --- |
|23 legados |1/1 |27/27 =23+4 |
|11 contextuais |1/1 |15/15 =11+4 |

Repaired TS2578, códigos/tokens/posições, fonte6a0ab652 restaurada e proofs de
emissão/preimages/config/grafo/inventário conferidos no entry independente e raw.

PACK atual0: **SHA256 `08d00b5ad3a87d2e36f14ab374677f21dd169f1233849e60cec41536d0efecf2`**,
54322 bytes,59 membros:58 dist+package.json,0 maps, bin0755/quatro exports.
Bytes publicados medidos iguais ao08d0 anterior; **receipt/inputs/PackAuthority
frescos e diferentes**, sem empréstimo de sidecar antigo. SHA512/SRI/TAR conferidos.

## F014-WR-01 — probes não devolvem resultado; ACK/drain falham

O runtime **avançou sobre READY real até probesStarted**: os sete casos programáticos
INCONCLUSIVE são inseridos pelo ramo original `probesStarted && !probesReceived`,
e esse flag só é definido depois de `await worker.ready`. O parent original validou
identidade/URL/fase; não foi produzido pacote READY/ACK fictício pelo QA.

Worker PID66555: **nativeExit:null/SIGKILL**, forcedTermination:true; stdio vazio,
sem PROBES_DONE aceito e sem ACK CLOSED. O timeout observado é do fechamento/drain;
não se presume timeout45s dos probes nem sua causa. Outer PGID65116 groupEmpty:true,
childExit1, sem escalation/deadline externo. Primário WORK_FAILED; cleanup
DRAIN_FAILED/OWNERSHIP_FAILED. Dados de qual probe/erro falhou não foram retidos.

Core2 casos e PostgreSQL O-BASELINE18/O-COUNTERPROOFS PASS (três mutações
detectadas/restauradas). **Sete probes INCONCLUSIVE**; consultas que possam ter
ocorrido nessa fase não são classificadas como aprovadas. HTTP/CLI/after-final
oracles e exemplo **NOT_RUN**. Nenhuma garantia instalada foi inferida do unit PASS.

Remediação acionável: diagnosticar case/stage exato do worker e STOP/close usando
códigos bounded não secretos; corrigir a causa e comprovar PROBES_DONE/CLOSED/native0.
Preservar todos os casos, guard, limites e erros primário/cleanup. Não alterar RLS,
relaxar timeout/ACK ou ampliar waiver por suposição. O worker preservado contém o
helper atual e sender async; não se repetiu o microdiagnóstico nem o consumer.

## Supply-chain e cleanup

Três grafos atuais library/core/Nest e audits originais **0/0/0**, vulnerabilidades0;
nenhum audit manual duplicado. QA-D somente supply/artefato: runtime reprovado,
exemplo pendente; privado UNLICENSED não autoriza publicação ou legalPASS.

Recovery na mesma rodada: creation-chain authority→marker/owner/inodes→bindings,
ausência de PIDs/grupos e hashes de inputs root/instalados reconferidos. NativeDocker
original verificou daemon/IDs/labels/names/imagem/network/mounts antes de remover
**dois containers e duas networks próprios**, quatro ausências comprovadas.
Depois: transient ino110415868, authority/control ino110415867 e marcador removidos;
owner ino110415833 e lease ino110415832 removidos por último, não por token isolado.

Grupos/worker/lease/control/transient/staging ausentes; HOME/cache/config/TMP próprios
removidos por dev/ino. Retenção explícita: `014-run-rkZGbT` dev16777233/ino110415866
somente `retained/`, **48 arquivos intactos**, e novos reports/raw/journal/worker;
outputs test67/build58 e receipts originais mantidos. Outros runs/históricos intocados.
O report original continua UNCERTAIN; recovery não o converte em PASS. Sem zero
resíduos globais falso, receipt manual, sweep ou recurso de produção.

## Evidência e encerramento

[JSON](evidence/014-worker-ready-validation.json), SHA256
`19072cf822185c55bce0b4de741e1a4e1997d753a74515158c2f5aba4271f972`.
[Original final](evidence/014-worker-ready-consumerResources-014-run-rkZGbT-consumer-wrapper-final.json),
[worker preservado](evidence/014-worker-ready-installed-worker.mjs),
[recovery](evidence/014-worker-ready-owned-recovery-journal.json). Raw/hashs vinculados
uma vez no JSON; reanálise sem reexecutar produto. Zero retry/autofix/subagentes,
falha própria ou retrabalho de prompt nesta rodada. Critério: finding funcional real.

**Memória consultada: sim, reaproveitada** —c1d7/5bdf/9f247/ADR10/M4/6125.
Docs Node26 URL/fs/child_process/test, npm11/TS7.0.2 reutilizadas; sem API nova.
Sem source/manifest/config/lock/AGENTS/story/ledger/consumidor externo/remote/publish/push/PR writes.
