# 014 — F05 fechado;976 testes PASS; fresh pack e consumer executados

**F014-4U-01/F014-4S-T01 CLOSED.** Candidato experimental **ainda não aprovado**.
Consumer original retornou **FAILED/exit1** por dois códigos desatualizados no
oracle de negativos, não por novo diagnóstico upstream ou perda comprovada de RLS.
Não há novo aceite humano necessário. Sem TSC/G3/G5 integral PASS.

## Delta e rodada — 06/11/2026,05:18–05:22 UTC

Frente `local-candidate-four-f05-validation`, QA independente, sem subagentes.
Reviewda6b reaproveitado fora de um argumento: `g3DiagnosticData(true)` somente
em F05, inversão exata93325e→e69a60. Assertions/accounting intactos. Demais inputs
finitos resealados; sem repetir review M4/core ou scan global de dependências.
Inputs completos atuais foram coletados pelo pipeline009 original.

| Execução, uma vez cada | Resultado |
| --- | --- |
| Node/npm `--version` | 0/0:26.13.0/11.20.0 |
| Prepare009 test + focal sob lease/receipt/supervisor originais | 0/0;**57/57 PASS**, F05 incluído |
| `npm run lint` | **1**:1 warning `no-unsafe-finally`,0 errors; **não lint PASS** |
| `npm run typecheck` | **native1**, quatro TS2420 exatos/zero locais/TS2307=0 |
| `npm test`, pretest normal | **0**,**976/976 PASS**; fail/cancel/skipped/todo0 |
| `npm run build` + verifyReceipt | 0/0,58 outputs; full1/target1/emitter2 |
| `npm run test:consumer --workspace=packages/tenancy`, sem artifact | **1**, PACK/install/ci/core reais; negativo Nest abaixo |

Prepare focal, pretest completo e build preservaram strict/EOPT/skipLibCheck:false,
mesmas quatro tuplas e removed16/repaired16 native1 em cada preparação. Test67
outputs;full72 roots/grafo1225/10093 inputs; build29 roots/grafo1049.
Emitter2 condicionado não converte erros em compilação verde.

Warning em `tests/support/installed-consumer.ts:1461:149`: throw no finally pode
mascarar erro primário se o cleanup da emissão também falhar. Registrado como
ressalva potencial, não elevado sem evidência a defeito RLS/HIGH. Não foi suprimido
ou tratado como lint verde; a cadeia continuou conforme o critério humano de impacto.

## F014-F05-T02 — corrigir oracles exatos dos negativos instalados

Nest install/ci0; baseline native1 com quatro TS2420 exatos. NEGATIVE_REMOVED15:
**native1,27 diagnósticos =23 rejeições locais +4 upstream**, output completo.

| Case/source `contracts.types.ts` | Esperado | Nativo observado |
| --- | --- | --- |
| `pg-owned-no-setTransaction`,92:13 | TS2339 | **TS2551**, propriedade ausente, sugestão `transaction` |
| `access-shape`,104:18 | TS2345 | **TS2741**, `principal` obrigatório ausente |

Todas as23 operações inválidas foram rejeitadas; não há aceite indevido ou redução
demonstrada de type safety. O oracle para em `support/installed-consumer.ts:1323`.
Alinhar **somente esses dois códigos exatos** em `support/installed-consumer.ts:1290`,
`installed-consumer.integration.ts:630` e fixture `package-content.test.ts:749`.
Conservar23+11, paths/posições/tokens, repaired TS2578, strict/restauração e quatro
tuplas upstream. Não ampliar códigos arbitrariamente nem alterar src da biblioteca.
Reanálise do mesmo raw confirmou divergências; nenhuma contraprova foi neutralizada.

Source negativo restaurado6a0ab652. Repaired23, contextuais11, emissão Nest,
runtime CLI/HTTP/PG/I-CONTEXT/oracles e exemplo **NOT_RUN**. Nenhum fixture PG alocado.
Sem edição de source nesta QA, avançar ignorando esse oracle seria bypass proibido;
a manutenção pontual é devolvida ao principal, não como bloqueio humano/RLS.

## Fresh artifact, lanes e QA-D parcial

Tgz atual: **`08d00b5ad3a87d2e36f14ab374677f21dd169f1233849e60cec41536d0efecf2`**,
54322 bytes,59 membros:58 dist+package.json,0 maps, bin0755, quatro exports públicos.
SHA512/SRI/inventário/PackAuthority conferidos independentemente no TAR corrente;
não é tgz124a6 antigo. Identidades completas constam no JSON.

Core-only: install/ci/types/build0, emissão/proof e root smoke0;
**C-ROOT-IMPORT/C-OPTIONAL-CLOSURE PASS** (2 casos), sem peers opcionais indevidos.
Nest31 casos/CLI12 casos não executados, children0; nenhum resultado instalado
foi inferido dos976 testes unitários. Consumer inteiro FAILED, não experimental-ready.

Originais coletaram três grafos físicos distintos: library174/core41/Nest153
entradas incluindo roots. Audits atuais **library/core exit0, vulnerabilidades0**,
preimages/locks/graphs retidos; sem audit manual duplicado ou empréstimo651f.
Audit Nest não alcançado; QA-D **PARTIAL_NOT_CANDIDATE_APPROVAL**. mysql2 exato3.24.6
declarado dev nas fixtures; lock Nest marca devOptional pelo peer opcional Drizzle.
Metadados privados UNLICENSED não autorizam publicação nem constituem legalPASS.

## Evidência, execução e cleanup

[JSON](evidence/014-four-f05-validation.json), SHA256
`f3b0cdd0873311888cfc2b0d39be38304c1bcf8359d4c2d90390599a6fba8607`.
[Consumer final](evidence/014-four-f05-consumerResources-014-run-RrpN7v-consumer-wrapper-final.json),
[raw negativo](evidence/014-four-f05-consumerResources-014-run-RrpN7v-nest-esm-negative-native-15.json).
Todos os comandos/raw/hashes/proofs estão vinculados uma vez no JSON.

Grupos próprios verificados ausentes; supervisor24135 childExit1/groupEmpty:true,
sem escalation/deadline. Primário COMPILER_FAILED preservado, cleanupCodes0,
transient removido, marcador/control/lease/staging ausentes; sem incerteza.
HOME/cache/TMP próprios das três fases removidos por dev/ino na mesma rodada.
Retenções explícitas: run014-run-RrpN7v dev16777233/ino110312258 somente evidência,
reports/raw/coletores, outputs test67/build58 e receipts originais atuais.
Não há escrita/cópia manual de receipt nem alegação de zero resíduos globais.

Motivos: finding+delta → focal/gates; warning não funcional → apenas cadeia ainda
não executada. Falhas próprias de instrumentação: triagem antiga do lint, delimiter
de continuação e duas suposições do leitor (outcome/devOptional), corrigidas sobre
mesmo raw/antes de executar produto. **Zero rerun de produto**, autofix ou subagente.
Sem source/manifest/lock/ledger/story/remotos/consumidor externo/push/PR/publicação writes.

**Memória consultada: sim, reaproveitada** — ADR10/M4/6125/b62f/4d4b/da6b.
Docs reutilizadas: mysql2 3.24.6, Node26 fs/test/child_process, npm11.20,
TS7.0.2/noEmitOnError; nenhuma API externa nova.
