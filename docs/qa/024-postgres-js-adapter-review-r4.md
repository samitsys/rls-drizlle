# Story024 / X02-04 — QA independente R4

**FAIL — `deliveryApproved: false`.** Lint/typecheck/tooling native0;
units **2219/2220 PASS,1 FAIL**, native1, cancelled/skipped/todo0.
F024-R3-01/locality corrigido e exercitado. Novo blocker: **F024-R4-01**,
contradição entre validator `stdout` sem controles e receipt com LF obrigatório.
Early stop: build, SQL024, consumer e example **não executados**. F02 permanece
NOT_MEASURED. Story continua **Review**; nenhum status/ledger alterado pela QA.

Workdir exclusivo: `/Users/satanare/.local/share/opencode/worktree/a98b0a/x02`.
Evidências: [`evidence/024-postgres-js-adapter/r4/`](evidence/024-postgres-js-adapter/r4/).
R4 motivada por **finding e código novo em dois paths**, não rerun do mesmo código.
R1/37,R2/49,R3/76 arquivos selados preservados, sem reclassificar seus resultados.

## F024-R4-01 — receipt022 válido com LF não satisfaz `stdout: text`

**Prioridade alta, blocker de validação/distribuição, não defeito SQL demonstrado.**
Único failed test: `PJ04 retained022: exact two-file transform, driver identity and
order before020 cannot be self-approved`. Raw aponta
`T014_UNEXPECTED_REJECTION` no `admits` do positivo, source
`packages/tenancy/tests/package-content.test.ts:2678` (emitido`:3139`). As mutações
desse teste depois do positivo **não foram atingidas**.

Causa determinada por leitura dos inputs efetivamente executados, **sem segundo
teste ou execução direta de .test-dist**:

- `packages/tenancy/tests/installed-consumer.integration.ts:1378` valida
  `stdout: text`. O predicate `text`,`:69–71`, exige cada charCode **>0x1f**;
  portanto recusa LF (`0x0a`).
- No mesmo validator,`:1397` exige `stdout.endsWith('\n')` e split com exatamente
  duas linhas. Nenhuma string com LF terminal satisfaz ambos os requisitos.
- O positivo source`:2663` entrega `JSON.stringify(receipt) + '\n'`, coerente com
  o framing posterior, mas necessariamente rejeitado pelo primeiro predicate.
- `admits` sanitiza a exceção original para `T014_UNEXPECTED_REJECTION`; o raw não
  traz seu stack interno. A contradição acima é derivação estática direta e suficiente
  para explicar a rejeição, não uma tentativa de reproduzir o teste fora do runner.

Isso também é incompatibilidade estática da validação de receipt real nessa rota;
**não foi medida uma instalação real** e não se conclui que o patch020/022 falhou.
O teste anteriormente falhava antes, ao construir o positivo global/locality;
R4 chegou à assertion retained022. Novo motivo causal, não nova falha da fundação022.

Remediação bounded pelo autor:
`packages/tenancy/tests/installed-consumer.integration.ts` e contraprovas em
`packages/tenancy/tests/package-content.test.ts`. Usar contrato específico de
**JSON stdout bounded de uma linha +um LF terminal**, preservando parse/schema,
ausência de prefix/suffix/escape/log extra, recipe/helper/driver/artifact hashes,
snapshots completos e ordem022→020. **Não relaxar globalmente `text`**, aceitar
controles arbitrários, omitir LF/receipt, dispensar positivo ou reduzir negativos.
Exigir positivo admissível antes das mutações e contraprovas de framing, controles,
receipts/driver/hash/order indevidos. QA não corrigiu nem reexecutou produto.

Provas: `units-analysis.json`, `unit-finding-analysis.json`, `units.stdout.log`;
stdout SHA256 `95412d5c97a501db4fa2fa6d84750d4dead70d81c9330ab42765229e8b49344e`;
stderr SHA256 `c8d50e49cb7e90fc965859c3470f28b63a2246d01d4f1f32a1c94b6f1757f24f`.

## Findings anteriores e cobertura independente

- **F024-R3-01 CLOSED no escopo reportado**: teste focal `PJ04 locality` passou,
  começando por report completo e case024 positivos; logo suas mutações foram
  efetivamente alcançadas. Main exato apenas024; ambos contracts labels legados
  aceitos, unknown/outro main/outro contracts/dependency e diagnósticos extras
  rejeitados, source hash falso rejeitado. Baseline não foi mutado. Branch024
  conserva14 codes/IDs/linhas/colunas/hash/processo; legacy23/11 preservados.
- **F024-R2-01** permanece resolvido: checker global CLEAN/native0, zero dos145
  diagnósticos anteriores e nenhum novo. Strict/EOPT e flags não relaxados.
- **F024-R1-01**: lint0;18 units adapter/ownership passaram, incluindo undefined,
  Object.is, ports de close/stats e shutdown. Cleanup SQL completo não foi medido.
- **F024-R1-02 OPEN/NOT_MEASURED**:9 parser units sintéticos passaram, mas nenhum
  dos quatro witnesses reais source/instalado rodou. Nenhum literal em fixture é
  promovido a medição. API individual ACKs segue NOT_EXPOSED; COMMIT sem ACK segue
  unknown para caller mesmo se oracle confirmar commit numa futura medição.

Reutilizado o oracle independente `r2/wire-expectations-independent.json` SHA256
`63802e1b9117eb75da5057ddcfc1af7e613f4069b0f13a367b0da5249e794b84`, não o catálogo
do candidato: PJ04-WIRE-COMMIT-LOST-ACK, ROOT-ROLLBACK-ERROR,
ROOT-ROLLBACK-UNDEFINED e CHILD-RECOVERY. Whole C12/14 bytes held antes de0 byte
forward, suffix retido, pending/oracle/gate/drop em ordem, rollback samePK probe,
primário/undefined primeiro+secundário distinto, child taint, drain/close/stats0 e
novo PID/tenant limpo continuam exigidos. Esperado24 roots/lane completa; medidos0.
Não pedir novamente ownership exclusivo nem usar waiver para F02.

## Freeze/grafo e preparação

- Seção exata **“Manifest candidato R4 — 34 inputs após F024-R3-01”**:34/34 hashes
  iguais antes/depois, agregado
  `be9dd2ce28b83c0c21e74d456ea2cd8cc0fd9e94820e91e3ef227a8cc6943541`.
  Não confundido com tabelas32R1/34F02/R3 históricas.
- Apenas dois deltas autorizados contraR3, listados em `scope-analysis.json`.
  Core21 e produção7 iguais; core digest
  `92ff7b0e15b02d96fefdc6c9ad108f7835bf094e2ac220703248d2ce8aa415e6`.
- Snapshot global184 inputs/docs pertinentes, antes/depois iguais:
  `9a4d519bf4c440a556faddd8723d199310472341d2e75aba946ff6761c7135c8`.
- 10012 arquivos de dependências preservados, digest
  `9efab85ac9ffaad7261586e51e324b72cb1d8984f443da60a209d9feb868e954`.
  Patches020/022 apenas inspect PATCHED→PATCHED; sem patch reaplicado/install workspace.
- Checker fresco10173 inputs/1278 arquivos de grafo, CLEAN/native0; strict/EOPT/
  noEmitOnError true, skipLibCheck false, NodeNext, nenhum waiver.
- Pretest normal full/target/emitter/wrapper0/CLEAN,108 outputs com hashes conferidos;
  source negatives removed16/native1, repaired16 TS2578/native1. **Preparo aprovado
  não é npm test PASS.** Receipt test revogado após runtime1 e staging ausente.
- Node26.13.0/npm11.20.0 medidos; TS7.0.2/DrizzleRC.5/postgres4.1.0/pg e types8.23.1/
  Nest12.3.3/mysql2@3.24.6 físicos preservados. MySQL dev-only não vira driver runtime;
  nenhuma alegação de ausência física mysql2 na fixture nova. Peers físicos nas lanes
  ainda não medidos. Build receipts copiados são históricos, não build novo024.

## Execuções, raw exits e motivos

Coletor/leitor/supervisor R3/cadeia selada anteriores reutilizados, não substituídos
por compiler alternativo. Node/npm absolutos sob
`/Users/satanare/.nvm/versions/node/v26.13.0/bin/`, PATH pinado, HOME/TMPDIR/cache/
npmrc owned, sem DSN/secrets herdados. Budget900000ms, outer timeout0/background
notificado, sem polling. Nenhum timeout/escalation/spawnError ou signal.

| Execução | Motivo | UTC08/11/2026 | Native/child | PID=PGID |
| --- | --- | --- | --- | ---: |
| `node --version` | Identidade |06:21:39.155–39.473|0/0|30345|
| `npm --version` | Identidade |06:21:39.475–39.724|0/0|30352|
| `npm run lint` | Delta novo/F01 |06:21:46.268–46.919|0/0|30432|
| `npm run typecheck` | Tipos do novo candidato |06:21:46.970–49.732|0/0 CLEAN|30478|
| `npm run test:tooling` | Guards/recipes |06:21:49.773–06:23:20.374|0/0;29/29|30551|
| `npm test` | Remediação locality/regressões |06:23:20.424–06:24:21.062|**1/1;2219/2220**|31589|

Inner runtime PID=PGID31761, native/child1, groupEmpty true, signal/spawnError/
stopReason null. Error de teste real, não falha de instrumentação. Argv/env/UTC/raw
hashes/signals em execution-summary e launch/invocation/supervisor JSONs; brutos
integrais preservados. Compilações/contraprovas internas são pipeline normal,
sem emissão manual ou execução direta de .test-dist. Git diffcheck dos dois paths0.

**NOT_RUN:** build, test:postgres-js-adapter, test:consumer e example. Sem artifact
novo/path/dev/ino/hash/SRI instalado, `assertInstalledReport`/`checkRetainedEmissions`
reais ou pg sentinel fresh a aprovar. Testes de schema usam dados **sintéticos**;
não são receipts de execução instalada. Sem replayB3/fullSQL023/HTTP.

Uma sequência por finding/código novo, zero rerun, nenhuma falha própria de
coleta/parser nem retrabalho de prompt nesta R4. Leitores selados foram adaptados
somente para round/delta e reutilizados nos brutos atuais; nenhum raw antigo editado.

## AC01–AC18

| AC | Estado R4 |
| --- | --- |
| AC01 TYPE | Source CLEAN/negativos; instalado pendente, não AC completo. |
| AC02 CAPTURE | Unit capture/binding passou; matriz real pendente. |
| AC03 AUTH | Units denied/deferred/empty passaram; SQL/reentry/composição pendente. |
| AC04 SETUP | Unit ACK shape passou; resíduo/preflight/setters reais pendentes. |
| AC05 DATA | BLOCKED: nenhum PG024/policies/role/oracle/CRUD real. |
| AC06 PREPARE | BLOCKED: nenhum catálogo/wire/reconnect real024. |
| AC07 NESTED | BLOCKED: child/orphan/savepoint drain real não executado. |
| AC08 PRIMARY | Unit identity/undefined passou; F02 causal/recovery pendente. |
| AC09 FAULT | BLOCKED: transporte/timeout/COMMIT/rollback não executados. |
| AC10 UNKNOWN | **NOT_MEASURED**, não satisfeito por parser unit. |
| AC11 OWN | Unit claim/tombstone/nonfresh passou; fault real pendente. |
| AC12 GATE | Unit quarantine/stats/FAULTED passou; native/callback race pendente. |
| AC13 CONCURRENT | BLOCKED: duas instâncias SQL não executadas. |
| AC14 SHUTDOWN | Units states/auth tardia passaram; lifecycle SQL/consumer pendente. |
| AC15 SEMANTICS | BLOCKED: OIDs/codecs/raw/schema reais não medidos. |
| AC16 PACK | **FAIL F024-R4-01**, mesmo com locality/positivo14 agora aprovados. |
| AC17 CLEANUP | QA/unit process cleanup confirmado;24 roots SQL não medidos. |
| AC18 PG-SENTINEL | BLOCKED: core21 igual não substitui installed fresh. |

## Cleanup e retenção

**Confirmado na mesma execução:** seis grupos externos
30345,30352,30432,30478,30551,31589 e inner31761 vazios pelo supervisor e novamente
ausentes por readonly kill(-PGID,0)=ESRCH. Seis launcher scratches/dev/ino e árvores
efêmeras ausentes, leases workspace/patch e staging ausentes, receipt test revogado.
Detalhes/paths completos em `cleanup-runtime.json`/`cleanup-processes.json`.

Lanes reais024 não iniciadas:0 PostgreSQL backends024,0 containers/networks/install
roots/wire witnesses/pairs/listeners/roots do corpus. Units024 criaram sete Sql
nativos lazy em127.0.0.1:1 sem aquisição, seis nos testes adapter e um ownership;
todos passaram com finally/end awaited, grupo runtime ausente. Não se anuncia
“zero Sql” ou inventário zero de todos sockets legados. Demais ephemerals unit/
tooling ficaram sob grupos e scratch removidos; sem inventar contagem por objeto.
**Isso não prova cleanup/isolamento SQL de24 pools.** Nenhum prefix prune/recurso
alheio tocado; outputs normais persistem intencionalmente.

HISTORY_RETAINED/NOT_REEXECUTED: R1–R3 FAIL,022/R6 scoped,023 prepared source,
patches020/022. Nenhum PASS herdado024. **Memória consultada: sim**, contexto/
briefing/query/resumo do coordenador e oracles R2/R3 reutilizados, sem handoff antigo
ou reinvestigação B3/paridade. Docs já consultadas via grounded-docs do coordenador:
README postgres4.1.0 versionado, Node net, PostgreSQL18 protocol formats/flow e
contratos locais DrizzleRC.5/pins. Sem nova API externa implementada nem consulta
própria nova de docs alegada; locality/schema é lógica interna.

**STOP:** FAIL independente com cleanup satisfeito, findingF024-R4-01 ao coordenador.
Sem fixer/subagente/DevOps, edição produto/story/ledger, commit/push/PR/merge/
publicação, autoaprovação ou transição Done.
