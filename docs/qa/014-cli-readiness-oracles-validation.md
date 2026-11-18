# 014 — focal bloqueado por fixture positiva antiga

**FAIL_FOCAL_STALE_T014_R05_POSITIVE_FIXTURE — F014-CR-01 OPEN.**
Focal original: **68/69**, exit1. Os **cinco grupos novos passaram**.
Falha pontual de fixture privada; não é falha comprovada do witness, CLI ou RLS.

## Causa e remediação

`packages/tenancy/tests/package-content.test.ts:771` ainda declara o baseline
positivo T014-R05 com apenas `catalog-roles/tables/policies/grants`, sem
`inventory-v1`. O primeiro `admits` em **772** é rejeitado pelo validator agora
correto, que exige exatamente os cinco checks em
`packages/tenancy/tests/installed-consumer.integration.ts:416`.
O contrato real já inicia com inventory em `src/cli/doctor.ts:62`.

Raw: **T014_UNEXPECTED_REJECTION**, emitted
`package-content.test.js:986:5`, test declarado em982. A execução para nesse
primeiro positivo; o restante do T014-R05 não foi alcançado.

O loteB atualizou `fullReportFixture`, support e validator, mas omitiu esse
literal separado. **Autor deve atualizar somente a fixture positiva para
inventory-v1+quatro checks**, preservando negativos, scopes, native exits,
redaction e validator estrito. Sem autofix, skip ou retry nesta QA.

## Review e execuções — 06/11/2026,07:59:41–07:59:55 UTC

Review somente CF0f/A+B+C. As três inversões recuperaram exatamente os baselines
5210cb2b/deb80031/5b0f28f8; atuais9f03d714/56c01f51/0429fc5a. Fontes de contrato
read-only conferidas. Core/drain/waiver/driver/M4 anteriores reutilizados.
Witness/onePID/close e validator foram revisados sem executar uma reprodução extra.

| Execução, uma vez cada | Motivo / resultado |
| --- | --- |
|Node/npm `--version` |Toolchain requerida:0/0,26.13.0/11.20.0 |
|prepare009 original |Código novo:0; native full1/target1/emitter2, quatro TS2420 exatos |
|focal original sob lease/receipt/superviseRuntime |**exit1:68 PASS/1 FAIL**, cancelled/skipped/todo0 |
|análise do mesmo raw/source/frame |Causa exata, hashes e cleanup; zero chamadas de produto |

Prepare preservou strict/EOPT/skipLibCheck:false, negativos16 removed/repaired,
67 outputs. **Não é TSC/G3 PASS**; os quatro upstream não causaram a parada.
Sem falha própria de instrumentação/retrabalho de prompt/retry/subagentes.

Passaram os cinco grupos: parser bounded/fragmentado; witness loopback real e
close/refused reconnect; invalid/overflow/múltiplas conexões sem sinal; gate sem
entrega tardia/segundo PID; validator independente de readiness/checks/drift.
São testes de helpers/fixtures; PIDs sintéticos não comprovam sinal em CLI nativo.

**NOT_RUN:** lint/typecheck standalone/full test/build, pack/proof, instalação/G5,
worker/CLI instalado, oracles finais, exemplo e audits/QA-D correntes.
Nenhum digest foi medido neste freeze; **08d0 histórico não foi readmitido**.
Não se reapresentaram983/64/worker da98e5 como resultado desta rodada.

## Cleanup e retenção

Focal saiu naturalmente1, sem sinal/escalation/deadline; grupo35358 e todos os
grupos próprios ausentes. Testes loopback concluíram seus closes aguardados;
caso válido verificou refused reconnect. Sem enumeração independente de portas.
Não houve instalação/worker consumidor/CLI nativo/fixture PostgreSQL nesta QA.

Runner original **revogou o receipt de teste após falha**; não foi recriado.
Lease/staging ausentes. HOME/cache/config/TMP owned dev16777233/ino110515745
removidos após arquivar raw; nenhum novo diretório residual de unit fixtures.
67 outputs e last/preparation originais retidos, verificáveis pelo receipt
arquivado somente para evidência — não autorização de execução. Raw/scripts/diffs
QA são retenções deliberadas. Outros runs/builds/proofs históricos intocados;
sem sweep ou alegação de zero resíduos globais.

## Evidência e limites

[JSON](evidence/014-cli-readiness-oracles-validation.json), SHA256
`c2aee0c0577a2db6f9ee448df3dc5e79230316c6a8d64051af7f9e68a5107576`;
[focal raw](evidence/014-cli-readiness-focal-package-content.stdout).
Comandos/exits/frames/diffs/hashes/flags e cleanup vinculados no JSON.
Critério de parada: finding pontual de fixture do novo lote, conforme despacho.
Nenhum requisito de RLS reaberto ou candidato/tipos/legalPASS concedido.

**Memória consultada: sim** —CF0f/98e5/98f2/2cca/19072/ADR0010/M4/6125 reutilizados.
Docs MCP Node26 net/child_process/fs/signals e pg8.23.1/pg-pool3.14.0 reutilizadas;
startup conferido no pg8.23.1/serializer pg-protocol1.16.1, sem imports extras.
Pins preservados. Sem source/manifests/lock/config/story/ledger/AGENTS edits,
rootinstall/consumidor externo/remotos/push/PR/publish.
