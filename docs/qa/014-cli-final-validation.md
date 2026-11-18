# 014 — candidato local experimental validado

**QA_D_EXPERIMENTAL_LOCAL_CANDIDATE_VALIDATED_WITH_NOTES.** Consumer e exemplo
originais: **exit0/EXPERIMENTAL_READY_FOR_QA**, mesmo tgz/proof corrente,
**88/88 casos instalados PASS**, cleanup completo. F014-CR-01/F014-PD-01 resolvidos.
**Não é TSC/G3/G5 strict PASS, suporte geral, aprovação jurídica ou publicação.**

## Freeze e execuções — 06/11/2026,08:05:31–08:11:55 UTC

Review somente de `inventory-v1` adicionado ao baseline R05. Inversão recuperou
0429fc5a; atualc3f5abae. Support9f03d714/validator56c01f51 e restoCF0f estáveis.
ReviewCF0f/c2aee/98e5/M4 reutilizado; nenhuma reabertura de core/driver/waiver.

| Execução, uma vez cada | Motivo / resultado |
| --- | --- |
|Node/npm `--version` |Toolchain requerida:0/0,26.13.0/11.20.0 |
|prepare009 + focal originais |Finding R05 corrigido:**0/0,69/69**, incluindo cinco gruposCF0f |
|`npm run lint` |Novo freeze:**0**, sem warnings/errors |
|`npm run typecheck` |**native1**, quatro TS2420 exatos/zero inesperados |
|`npm test`, pretest009 original |**0,988/988**, fail/cancel/skipped/todo0 |
|`npm run build` + verifyReceipt |**0/0**,58 outputs; full1/target1/emitter2 condicionado |
|consumer original sem artifact |Fresh pack/install/G5/runtime/CLI/oracles:**0** |
|exemplo original `--artifact ABS` |Mesmo tgz/proof, sem rebuild/repack/input edits:**0** |
|análise de raw/TAR/proofs/audits/docs |Mesmo raw, nenhuma nova chamada de produto/audit |

Focal repetido por **finding corrigido**, não retry cego: falha anterior era dado
positivo de autoria, não RLS ou waiver. Full gates ainda não tinham sido executados
paraCF0f. Falhas próprias de instrumentação0/retrabalho de prompt0/autofix0/subagentes0.

## Artefato e tipos instalados

Fresh PACK único0: **SHA256 `08d00b5ad3a87d2e36f14ab374677f21dd169f1233849e60cec41536d0efecf2`**,
54322 bytes/59 membros/58 dist/0 maps/bin0755/quatro exports; SHA512/SRI/TAR conferidos.
Mesmo digest publicado **medido**, não prova histórica emprestada. Proof corrente:
inputs23ac8295, buildReceiptc5beaafe, packAuthority416f39d8; identidade integral
idêntica no exemplo. Seals estáveis antes/depois de todas as lanes.

Core install/ci/types/build/smoke0. Nest e exemplo install/ci0, **EXACT_FOUR_WAIVER**,
checker1/emitter2; strict/EOPT/skipLibCheck:false preservados, sem supressões novas.
Emissões originais verificadas por inputs, grafo, preimages e inventário.
23 negativos legados +11 contextuais removed/repaired: native1/1,
**27/27 e15/15 diagnósticos completos**, códigos/posições/TS2578 e fonte restaurados.
Admissão/emissão autorizadas pelo ADR0010 não corrigem os quatro erros upstream.

## Runtime real — consumer e exemplo

| Lane | Casos PASS | Evidência |
| --- | --- | --- |
|Consumer core |2 |Root import e optional closure |
|Consumer Nest |31 |7 probes+20 HTTP+4 oracles/counterproofs |
|Consumer CLI |12 |Bin/help/inventory/doctor/erros/drift/cancel/contexto |
|Exemplo instalado |31 |Mesmos probes/HTTP/oracles pelo mesmo tgz |
|Exemplo CLI |12 |Todos os contratos/exits reais repetidos nessa lane |

Workers51424/56802: **native0**, signal:null, stdio0, sem deadline/forcedTermination.
IPC original READY→RUN_PROBES→PROBES_DONE→STOP→**CLOSED aceito**, sem overlay/fake ACK.
Ambos I-CONTEXT:17 cenários+9 HTTP e before/after oracle; O-FINAL20 confirmou20 rows.
H-ABORT: request/socket close e followup200; não promete cancelamento SQL por HTTP.

K-CANCEL executou o **bin instalado real**, PIDs52107/57487: SIGINT entregue uma
vez ao PID correspondente **afterSpawn+afterReadiness/postgres-startup**, native5,
signal:null, JSON cancelled/CANCELLED. Endpoint owned inerte com password dummy;
witness não comprova auth/SQL/RLS nem defesa contra host local hostil. Doctor
baseline/context exigiram exatamente inventory-v1/v2+catálogo4; K-DRIFT force-off
produziu **exit1/findings/CATALOG_DRIFT**, sem aceitar unsupported4 como drift.

## QA-D supply e ressalvas, sem bloqueio operacional

Quatro consultas audit originais para **quatro grafos distintos**, exits0/vulns0;
zero query duplicada. Exemplo reutilizou audit library válido e consultou seu grafo.
Inventários físicos incluindo root: library174/core41/Nest153/exemplo153. Locks
retidos preservam versões/resolved/SRI e licenças declaradas diretas/transitivas;
contagens/declarações/proveniência no JSON. Sem advisory retornado para triagem
individual; não é ausência universal de vulnerabilidades ou VEX.

Ressalvas explicitamente fora da aprovação operacional local:
- LIC014/LTR014/textos/source/LicenseRef e nome/licença humana de release permanecem;
  busboy/streamsearch sem campo escalar já constam do delta Nest com declaração
  legada MIT/texto local. **Sem legalPASS**, pacote privado0.0.0/UNLICENSED.
- Exemplo TS instalado compilado e executado; **snippets inline do README não foram
  extraídos/compilados separadamente**. README/example README/compat/story/corpus
  ainda contêm snapshots pending/zero-G5 e precisam de reconciliação documental.
  Não foram reescritos nem declarados totalmente concluídos por esta QA.
- README do pacote ausente; TAR contém os59 arquivos admitidos. Não é aprovação
  de documentação de publicação, fechamento da story ou compatibilidade estável.

## Cleanup e retenções

Helpers originais atestaram ownership/oracles e ausência de **10 containers e10
networks**; cinco fixtures por lane. Todos os PIDs de comandos/worker/entry/grupos
próprios ausentes, sem escalation. Ambos CLOSED/native0 cobrem app/pool close;
requests/sockets HTTP têm fatos próprios. `witness.close()` aguardado; falha faria
lane/cleanup rejeitar. Testes loopback também verificaram close/refused reconnect.
Sem sondagem TCP global, recovery manual ou alegação de zero resíduos desconhecidos.

ENV/HOME/cache/npmconfigs/TMP fechados e removidos por dev/ino após arquivar raw.
Lease/control/transient/marker/staging ausentes. Retenções próprias deliberadas,
dev16777233: `014-run-6ke6Qr` ino110521197 **retained60**; `014-run-w0RuIp`
ino110558778 **retained29**. Somente `retained/`; test67/build58 e receipts originais
preservados/conferidos. Nenhum run histórico tocado, source/manifest/lock/config/
AGENTS/story/ledger alterado, rootinstall/consumidor externo/remoto/push/PR/publish.

## Evidência

[JSON](evidence/014-cli-final-validation.json), SHA256
`c44870e1fc3be483d4bb6ce9b7cdd3bbcb44fd27a91333ebc1f2faa2077fa788`.
[Consumer final](evidence/014-cli-final-consumerResources-014-run-6ke6Qr-consumer-wrapper-final.json),
[exemplo final](evidence/014-cli-final-exampleResources-014-run-w0RuIp-example-wrapper-final.json).
Todos os comandos/native exits/proofs/tuplas/casos/IDs/audits/hashes vinculados no JSON.

**Memória consultada: sim** —CF0f/c2aee/98e5/98f2/2cca/ADR0010/M4/6125 reaproveitados.
Docs MCP Node26 net/fs/child_process/signals/URL/test e pg8.23.1/pg-pool3.14.0
reutilizadas; pins TS7.0.2/Nest12.3.3/DrizzleRC.5/mysql2@3.24.6 mantidos.
