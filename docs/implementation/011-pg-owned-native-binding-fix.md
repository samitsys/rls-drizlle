# 011 — Correção de chave e rebind FINAL do parent pg-owned

**PG_OWNED_NATIVE_BINDING_FIX_READY_FOR_DELTA_QA.** Autoria concluída; não é
aprovação QA, fechamento de finding/AC3 nem autorização de execução.

Únicos outputs desta frente: este documento e
[`evidence/011-pg-owned-native-binding-fix.json`](evidence/011-pg-owned-native-binding-fix.json).
SHA-256 do JSON: `86ad24b0a4f112f7b8ece008db916311e23adc4f847830ff4f89106ce55b6beb`.
Somente o coordenador escreve ledger/story/plano; nenhum desses arquivos foi escrito.

## Finding e dois deltas separados

`PG-PARENT-BIND-01` MEDIUM é falha de **metadata/guard executável do instrumento**,
não defeito de produto, PostgreSQL ou RLS. Reutilizado o lote estático do
[QA independente](../qa/011-pg-owned-native-parent-review.md), evidence
`a19c8aceaa97da88487a89fea82262d5a73ce0a98c9df0b0c4b48538fbf316a2`.
O autor não fecha esse finding.

1. **`/keyOnlyDelta`:** corrigida explicitamente a primeira chave duplicada de
   `EXPECTED.new` para `packages/tenancy/tests/support/active-client-fault.ts`,
   mantendo seu hash original `3e022e81…47eb`. Nenhum hash muda nessa etapa.
   Fonte intermediária integral preservada, SHA
   `522cc5c3a2df52cbc3516e5268cdbd4133b83314aaeb91e13e4763a9a3125b6a`.
2. **`/metadataRebindDelta`:** cinco hashes FINAL substituídos em `EXPECTED.new` e
   scalar `EXPECTED.childSha256` atualizado; `provision.py` muda **somente** o
   literal full14. Os deltas dos seis artifacts estão em `/artifactDeltas`.

Leitura do literal JSON com `object_pairs_hook` preservou todos os pares, antes
de qualquer conversão em dict: original14 pares/13 paths; intermediário14 únicos
iguais ao full14 original; final14 únicos, com igualdade integral path/hash ao
full14 novo e a `frozenBindings.new`. Não é contagem isolada nem JSON.parse que
oculta duplicatas. Active e pg-owned têm hashes distintos; shared não mudou.

## Cinco leaves FINAL incorporados

Paths abaixo relativos a `packages/tenancy/`; before/after UTF-8 integrais, diffs e
origens estão em `/fiveFinalOverlays`, sem leitura de fontes root/WIP.

| Leaf | SHA-256 after | Origem |
| --- | --- | --- |
| `tests/executor-implementation.types.ts` | `006783e05c343ccf0ac60eef3067b5a239dc84bed6813608a0673f3a5521998e` | lint3 |
| `tests/support/pg-owned-transaction-fault.ts` | `66d449161fa4abcdce20b2690e5d1191990ef58ed54f865cd85330c39db25b8f` | lint3 |
| `tests/support/active-client-fault.ts` | `ab01f9928549f71c907ab793541ed5e429668403f29492b3f7805794818e319c` | lint3 |
| `src/drizzle/transaction.ts` | `a72ff526876dc1d259b3ac0ac1073e5d62fde94c7908f33de2be5edfc5c28420` | abort1 |
| `tests/sql-executor.test.ts` | `07c7fa4c07e1002c8775c18f39c9df433b262baf08f09047902d5d80b600061d` | O09 |

Registros de origem imutáveis em `evidence/`:

- [lint3](evidence/011-pg-owned-lint-fixes.json): `140823cd2f1d18ae8c981ce5f1bdf0d5c9ae37951d675e74029739116a440e9b`.
- [abort1](evidence/011-pg-owned-abort-fix.json): `4896f7961d296799a12ad106bc6334fd6d7a9457a156368e9b13a4d45bcbc119`.
- [O09](evidence/011-pg-owned-order-oracle-fix.json): `cfe8553d93fcefd25bebb5b177610ce05ed8516293475e6af6a69b68771494f1`.

Full14: **`0f400f31c62bd480c398a37a96b1ab9143f7b52385c5b52c7a315c563f428299`**.
Receita: SHA-256 do UTF-8 de JSON compacto dos pares `[path,afterHash]` ordenados
por path, sem espaços ou newline terminal. Manifests originais foram primeiro
recalculados; depois mantidas suas ordens/chaves/baselines e atualizados os afters:

- Dev6: `d3e9f4fb37abf6fd6b6b77490cd4e8ef6c8799e320d16a4a37314ec089499977`.
- Test8: `f8b6b30e3fa82333fb3b4a4dc3126ff3c6400b76e3db1baa4583886e4bf8feb5`.

## Preservação e conteúdo autocontido

Parent original [FINAL](evidence/011-pg-owned-native-parent.json)
`7ffcbc2cfcdfa6b204bc523b92f5bdac1adcebcb180fc6664e1a8529db11423c` e QAa19
permanecem intactos. Fonte original883, seis artifacts originais, histórico de
diffs, snapshots `new`66/`shared`24 e manifesto de5715 dependências preservados.
No snapshot `new`, exatamente os cinco leaves acima mudaram; outros61 intactos.
Os manifests full14 abrangem somente os14 leaves, não todo o snapshot66.

`/reboundRecord` contém os seis artifacts UTF-8 completos:

| Artifact | SHA-256 |
| --- | --- |
| `parent.mjs` | `a0bc6798e02171145668338dfc6695f24652a41381e4d5251f0db486b4ea1198` |
| `binding.mjs` | `3f389b6d87ae7dc32abefb0db6a193dd0a1a98e813a31f02c64a4b0a5e29c0e7` |
| `provision.py` | `822d96f2b8ad38b6944b5ae1858d3a032113c417b5fead1a2868552876edcc72` |
| `launch.py` | `b87a0c02e1a07d424ceb3710745a2ff2618531996bc44edc41a931443541dc1a` |
| `absence.py` | `82669441f3582d88517c7e4cd8733ba507c96ef7258920f7efab7618a28300f3` |
| `archive-and-clean.py` | `973a3f5acbdfe51c355e8b1e79a387599424ebd716ddab5542be3b7e8f46bd9d` |

Parent permanece911 linhas/67787 bytes, incluindo os **dois LFs finais originais**.
Prefixo anterior a EXPECTED e sufixo integral posterior são byte-idênticos ao
source `883ce500…6f67`; o sufixo tem64272 bytes e SHA
`f1dd816f997c17fafa55cd1c69c640ae562825e2846dc9feb59c6718dc6a86f0`.
Transporte/frame/IPC/resume/causalidade/timers/witnesses/cleanup/rescue/row privacy
não mudaram. `binding.mjs`, launch, absence e archive são integralmente idênticos.
Corpo `verifiedProof` original009 preservado com SHA
`fa23eb51490045a0374fc8c12c7c2c00fe4b965ca7586a7d26001da079483ca3`.
Digests de snapshots/dependências/artifacts e receitas constam em `/snapshotDigests`.

## Binding FINAL não é liberação de runtime

Preservado o literal exigido pelo guard `FINAL_EXPLICIT_REBASE_AFTER_LINT_FIX`;
origens lint3/abort1/O09 e full14/child/active atuais constam em `executionBinding`.
Nenhum guard foi desabilitado, recibo reaproveitado ou condição permissiva adicionada.

Futuro executor, **somente após QA favorável e despacho separado**, extrai
`/reboundRecord` como `parent-record.json` usando UTF-8 de
`json.dumps(record, ensure_ascii=False, separators=(',', ':'))`, mantendo ordem
dos campos, **sem newline**, e confere SHA
`91c549c6c99dd82f885a3f0c3b6a02e448197d6852f9e0be0ebf9b7e462c3d18`.
Não fornecer o envelope inteiro. O status nested
`PARENT_PG_OWNED_READY_FOR_INDEPENDENT_ADMISSION` é mantido por compatibilidade
com o provision original; não indica aprovação. Materializar exatamente os seis
artifacts por nome/hash e seguir os argv/paths fechados da receita incorporada.

Continuam obrigatórios: QA delta parent favorável, QA unit/fan-in FINAL0f400,
despacho próprio do coordenador e admissão privada fresca antes de run. Nenhum
resultado/receipt/output da QA concorrente foi lido, aguardado ou pollado.
G3 exact7/native1 não é TSC PASS; Node26.13/TS7/RC.5, strict/EOPT/skipLibCheck:false
intactos, G4/G5 sem waiver e AC3 integral. Não se promove evidência antiga a código novo.

## Matriz preservada — NOT_RUN nesta frente

| Cenário | Estado |
| --- | --- |
| root-rollback-healthy | NOT_RUN |
| root-rollback-fault | NOT_RUN |
| savepoint-recovery-healthy | NOT_RUN |
| rollback-to-fault | NOT_RUN |
| release-fault | NOT_RUN |
| release-after-rollback-fault | NOT_RUN |
| child-root-rollback-combo | NOT_RUN |
| commit-healthy | NOT_RUN |
| commit-unknown | NOT_RUN |
| commit-tag-rollback | NOT_RUN |

## Execuções, falhas próprias e cleanup

Ledger detalhado em `/executionLedger`; somente operações textuais/stdlibPython:

1. Leituras/hash dos inputs e materialização própria: motivo **finding** PG-PARENT-BIND-01 e cinco FINALs.
2. Patch explícito de chave e conferência pair-preserving: motivo **finding**; comparação tuple/list corrigida sobre os mesmos bytes (**falha própria**).
3. Patch de cinco hashes/scalar/provision: rebind autorizado, sem mudança de protocolo.
4. Patch de sealer interrompido pelo ambiente: TMP conferido; retomada só da gravação, sem testes; não retrabalho de prompt.
5. Primeira selagem rejeitou LF final perdido pelo patch: **falha própria** de formatação; raw integral arquivado, TMP anterior removido; restaurado exatamente um LF em novo TMP.
6. Finalização textual calculou os deltas; conferência do archive rejeitou tuple/list: **falha própria** de serialização, TMP retido; verificação corrigida para bytes UTF-8 e artifacts arquivados.
7. Finalização textual concluída, bytes arquivados/conferidos antes de remover TMP exato; conferência documental final de hashes/links/ausência. Nenhum gate/teste/runtime repetido.

Raw da selagem rejeitada, correções e source do finalizador preservados no JSON.
TMPs próprios `011-pg-owned-binding-fix-oiedfvbj` e
`011-pg-owned-binding-fix-seal-3zqodih4`, sob o diretório temporário aprovado,
removidos e ausência confirmada. Ownership/inodes constam em `/cleanup`.
Recursos runtime0, PIDs/PGIDs nativos gerenciados0, resíduos próprios0; nenhum PID
de ferramenta foreground inventado. Zero JS/node-check/import/TSC/gates/npm/test/
build/DB/Docker/TCP/children/probe/pack/audit/registry; zero novos agentes/MCP/polling.
Nenhuma escrita em produto/test/root/helper/scripts/config/QA/FINAL/coordenação.

**Parada:** dois records prontos para QA delta independente; execução e fechamento
permanecem pendentes. Memória consultada: **sim — contexto FINAL, QAa19 e overlays
reaproveitados, sem MCP midtask**.
