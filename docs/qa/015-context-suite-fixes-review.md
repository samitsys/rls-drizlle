# QA Q8 — Correções F5/F6 e runtime contextual015

Data: **05/11/2026**. Veredito: **PASS_SCOPED_RUNTIME015**.
Escopo: suíte integrada, emissão/build local condicionado, SQL CONTEXT015 e HTTP
legado/contextual deste snapshot **R/T/I + D1/T2 congelado + F5/F6**.
**Não é TSC/G3 PASS, G4 integral, pacote instalado/G5, doctor D2/T3, suporte geral
ou aprovação/conclusão de todos os ACs da story.** Coordenador mantém status/registro.

## Proveniência e integridade

Somente o snapshot físico
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-qa015-input-gyudg20a`
foi usado para comandos de validação. Nova autoridade:
`qa015-suite-fixes-input-manifest.json`, SHA-256
`b5aa241e0e7eb7a915607cf78803b4ebe386164419216acc81baa388526654eb`.

- **811 inputs**: mesmos810 paths Q6, cinco substituições F5/F6 e um H1 novo.
  Hashes before/after e igualdade dos demais inputs conferidos contra registros Q6.
- **9807 arquivos de dependências e três symlinks internos** iguais antes/depois.
  Source R15, configurações, deps/pins e o grafo D1/T2 congelado não mudaram.
- H1 `docs/testing/snapshots/002-tenant-scope.test.ts.txt`:19082 bytes,
  SHA-256 `58e5def21a03929c9574c2302df8901b8da5953c2dca2f8ddea51effc8f273f8`.
  É somente evidência histórica lida pelo validator; **não foi compilado/importado
  ou executado**, nem usado para aprovar015. Logs/gate002 permanecem imutáveis.
- Reports fechados F5/F6 lidos e arquivados com hashes do despacho; Q4/Q6 intactos.
  Sem polling/leitura da entrega Q7 ou fontes D2/T3 em andamento.
- Reutilizados coletores, hashing, protocolo de subprocess, classifier e leitura de
  `.checked-*.json` Q6. Não houve novo parser de compiler, arquitetura, patch ou agente.

## Comandos e resultados reais

Todos com PATH prefixado por `/Users/satanare/.nvm/versions/node/v26.13.0/bin`,
TMPDIR aprovado e `.npmrc`/ambiente preservados. Node26.13.0, npm11.20.0,
TypeScript7.0.2 nativo darwin-arm64, oxlint1.91.0, Drizzle1.0.0-rc.5,
Nest12.3.3, pg/@types/pg8.23.1. Sem install/upgrade/supressão.

| Comando | Exit | Observação |
| --- | ---: | --- |
| `node --version` / `npm --version` | 0 / 0 | `v26.13.0` / `11.20.0` |
| `npm run lint` | **0** | Zero warnings, deny-warnings mantido |
| `npm run typecheck` | **1** | Native1, **exatas7 aceitas, zero locais**, WAIVER_APPLIED; **não TSC PASS** |
| `npm test` | **0** | **698/698**, fail/cancelled/skipped/todo todos0 |
| `npm run build` | **0** | Emissão condicionada,116 arquivos e exports conferidos pelo pipeline |
| `node packages/tenancy/scripts/run-tests.mjs sql-context` | **0** | Quatro fixtures,14 markers exatos; somente CONTEXT015 |
| `npm run test:http` | **0** | Matriz legada26 + contexto em duas lanes, apps sync/async |
| `node packages/tenancy/scripts/clean-output.mjs test` | 0 | Limpeza após arquivo das evidências |
| `node packages/tenancy/scripts/clean-output.mjs build` | 0 | Limpeza após arquivo das evidências |

Checker integrado:72 entradas source/test,1189 arquivos no grafo, `strict:true`,
EOPT:true, `skipLibCheck:false`, `noEmit:true`/`noEmitOnError:true` intactos.
Somente as sete tuplas upstream exatas foram admitidas. Em pretest/build/preparação
HTTP, native full1/target1/emitter2, wrapper0, **ADR0006/0007, não compilação estrita
verde**. Cada preparação manteve16 contraprovas removed +16 repaired e seus oracles.
Os novos negativos contextuais compilam, mas não se afirma remoção/reparo de todos
eles pelo protocolo de16 do executor nem G5 instalado.

Receipt unit/SQL token `ec2dfa91-a02c-4b01-9a84-eb7f220deeed`; build
`6de0da9f-2a7c-4f82-8b86-27a884bd9df0`; HTTP novo
`6bd32e84-83d5-4904-b7db-59f7ad849567`. Wrappers conferiram freshness/lease antes
dos children e depois de sucesso. Cópias históricas foram arquivadas, nunca usadas
para executar outro grafo/alvo. Nenhum receipt foi escrito/carimbado manualmente.

## Findings Q6 — fechamento observado

| Finding | Estado neste snapshot | Evidência |
| --- | --- | --- |
| Q6-UNIT-01 | **CLOSED_SCOPED** | Uppercase agora contém A–F e muda bytes; TenancyError esperado/zero acquire/callback proibido passaram. |
| Q6-UNIT-02 | **CLOSED_SCOPED** | Baseline positiva build-relative/metadata/docs, antigos16 casos e negativos TAR/autoridade/report passaram sem alterar decoder. |
| Q6-UNIT-03 | **CLOSED_SCOPED** | Tooling com closure context completa passou os controles reais stale/zero/deleted/symlink; não ampliou waiver. |
| Q6-UNIT-04 | **CLOSED_SCOPED** | Corpus baseline, seis negativos required-core, joins,17 novos casos H1/live e controles históricos passaram. |

Resultado698 =680 anteriores +17 casos F5 +1 F6, todos descobertos/executados pelo
runner completo, sem filtro. Estados executados002 não foram emprestados a015.
Q4 permanece fechado no escopo já registrado; este report não reescreve Q4/Q6.
**Novos findings bloqueadores observados: nenhum no escopo executado.**

## SQL015 — fatos, não apenas contagem

PostgreSQL18.6 real, Linux arm64: Alpine pin
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`
e Debian18.6-bookworm pin
`sha256:f1ea2a1a4fb7b68d4836be1fdcb8a6466a89b072158bf9d97663600538c294c5`.
Cada ambiente executou serial max1 e parallel max3: quatro clusters distintos.

- Role efetiva `fixture_app` verificada: sem superuser/BYPASSRLS/ownership/memberships;
  cinco tabelas com RLS/FORCE e grants CRUD, sem TRUNCATE/CREATE/TEMP adicionais.
  Oracle fechado de10 linhas confirmado antes/depois de cada fixture e no after-crud.
- A→B→principal-only→optional omitida/[]→text: seis unidades com o mesmo PID e
  ausência de contexto fora delas. Alpine123→123; Debian117→117.
- CRUD/upsert/returning/prepared/raw em organizações, relações accounts/children,
  alterações protegidas negadas42501, FK23503 e unique23505; root/nested rollback
  e metadata frozen idêntica em descendentes, com restauração do seed/oracle.
- Spoofing organização/conta/perfil, clone de principal e empty deny recusados sem
  acquire/work. Perfil principal-only não acessa organizações/accounts; [] permitido
  no independente não vira wildcard.
- Barreira de acquire **real** max1: resolução/array mutados enquanto o client está
  retido; metadata, GUC SQL e linhas permanecem com o snapshot autorizado original.
- Lane LOCAL direta separada: BEGIN/setters LOCAL/ROLLBACK e leitura de todas as
  keys no **mesmo PID**151→151 Alpine e145→145 Debian; ausência e array '{}' negam
  leitura/escrita. Não confundir essa prova com descarte de conexão.
- Residuais nas quatro keys, inclusive fora do perfil/omitidas; cinco contraprovas
  de ACK preflight; nove falhas segundo/último setter. Todos preflights em ordem
  lógica antes de setter, zero callback, ROLLBACK único e nenhum COMMIT nessas falhas.
  Erros22012 usam query nativa no seam; ACKs corrompem resposta **após query real**.
  Não se alega que PostgreSQL devolve espontaneamente esses ACKs inválidos.
- Descarte por erro separado do rollback LOCAL: Alpine246→253 e Debian240→248;
  witnesses de release/remove/end aguardados. Paralelismo com barreira causal:
  duas transações em dois PIDs, cada uma com organização/sujeito/conta próprios.
-14 markers exatos, sem missing/unexpected/duplicates/unconfirmed. Pools serial:
  created/removed27/27, acquired/released117/117; parallel2/2 e3/3, por ambiente.
  Host errors0, roleVerified/ended:true, sem primary/poolCleanupError/cleanupError.

Resultado deliberadamente **`complete:false` global**, com claim
`executor-context015-scoped-only-not-full-G4` e `contextSubsetCompleted:true`.
`PG-OWNED-NATIVE-FAULTS`, `NATIVE-AC3-ROLLBACK`, `AC6-SIGNAL-PRODUCT` continuam
pendentes no legado011. Nenhum fullSQL, prova native AC3 completa, falhas combinadas
de transporte ou signals legado foi executado/promovido por esta lane.

## HTTP e limites da observabilidade

Argv fechado autorizado pelo wrapper preservado. Matriz legada26 executada com
auth→authorize→acquire/work, tenant A/B, canários, rollback, concorrência, shutdown
e Pool consumer-owned. Além dela, duas fixtures contextuais Alpine/Debian, cada
uma com dois apps sync/async independentes: autorização A pendente não empresta
frame a B; credenciais forjadas/claims cruzadas/downgrade/empty deny negam sem
novo acquire/work; identity/optional allow e B após fechamento de A funcionam.

Exit0 decorre de asserts incondicionais da fonte admitida: respostas/linhas,
canários, oracles e resultados de fixture (`nest-http.integration.ts:259–271,
280–334`); não de um count sintético. Drain, listener close, requests e Pools são
aguardados antes de cleanup; a fixture veta remoção com work/listen incerto.
O child HTTP não imprime IDs/fatos individuais: **não existe lista externa
independente dos três IDs de clusters HTTP neste report**. Cleanup HTTP é atestado
pelos asserts do helper com ownership e IDs privados, mais grupo de processos vazio;
não se inventam IDs ou recibos. No SQL, há também verificação externa por IDs exatos.

HTTP abort/close não provam cancelamento SQL. A lane legacy observa SQLSTATE57014
por statement timeout próprio; não é cancel enviado pelo cliente HTTP. COMMIT
incerto não ganha garantia de rollback, retry ou replay por estes resultados.

## Cleanup e evidência

Logs e artefatos de evidência retidos intencionalmente:
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-qa015-q8-93g2a8_w`.

- Quatro containers/quatro networks SQL removidos pelo helper e confirmados
  ausentes internamente **e em oito listagens externas read-only por IDs64hex exatos**.
  Nenhum prune/adoption/cleanup por prefix/label compartilhado, nenhum recurso Q7.
- HTTP asserts confirmam quiescência e cleanup owned; limite de exportação acima.
- Supervisores unit12863, SQL17240 e HTTP19032: childExit0, groupEmpty:true,
  sem cancelamento, timeout, escalation, spawnError. `ps` posterior sem processos
  do snapshot ou dos sandboxes identificáveis.
- Três sandboxes negativos identificados em evidence confirmados ausentes. Fixtures
  tooling/corpus próprias também concluem seu cleanup exigido por testes aprovados.
- Receipts frescos arquivados e depois **revogados por remoção do arquivo próprio
  após conferir token/target/preparação**; clean-output existente removeu test/build.
  Sem `.checked*`, staging/lease, `dist` ou `.test-dist` restantes no snapshot.
-811 inputs/9807 deps/três symlinks e seis reports Q4/Q6 intactos ao final. Nenhum
  source original/negative foi modificado pelo QA; contraprovas são em cópias próprias.
- Snapshot retido para proveniência; cópias de outputs/receipts nos logs são apenas
  evidência histórica **sem autorização de runtime futuro**. Não se afirma zero temps.
  Sem segredos/DSN/ambiente completo nos reports; SQL report não inclui credenciais.

## Não executado e conclusão

Consumer/G5, exemplo instalado, full SQL legado, doctor D2/T3, publish e suporte de
outras versões **não executados/não atestados**. G5 opcional dispensado nesta rodada
por não ser necessário à avaliação015: não se presume bloqueio upstream sem executá-lo.
Não há tarball/digest instalado nem aprovação017 final. G4/G5 continuam sem waiver.

Uma rodada por **finding/delta F5/F6**: (1) integridade/versões; (2) lint/typecheck;
(3) suíte/pretest; (4) primeiro build; (5) primeira lane SQL015; (6) primeira HTTP
deste snapshot; (7) arquivo/cleanup/verificação. Recompilações internas são etapas
obrigatórias dos wrappers, não reexecução independente gratuita. Zero retry de gate,
autofix, agente, falha de instrumentação ou transição de story. Parada atingida:
escopo causal validado e cleanup documentado, limites pendentes explícitos.

**Memória consultada: sim** — Q6/instrumentação e ADR0008/0009 reaproveitados;
busca dirigida sem autoridade nova. Sem handoff alheio consumido ou nota durável.
