# Story022 — QA independente R2

**Veredito: FAIL. `deliveryApproved=false`.** Findings R1 remediados: lint0 e
typecheck CLEAN/native0. Novo bloqueio **F022-R2-01**: tooling26/29, três falhas
causadas pela allowlist de build ainda limitada a quatro exports. Não congelar
B0–B5 nem transicionar a story; ela permanece `Review`.

## Motivo da rodada e resolução causal da R1

Rodada autorizada por **finding + mudança de código**, não replay do snapshot R1.
Somente três inputs foram alterados pelo autor;38/41 iguais. Base e overrides
validados antes de comparar o checkout:

- Base41 R1: `4904c44a69e1c5dac33d1c716f73442b09c5be3c292babdd3fdcde219c892507`.
- Effective41 R2: `70a9aa6d17d0bec8f670fb2317e818779628735e678ca7570b1b105b3ea8800c`.
- Whole154 R2: `ee262a50321b722c7132317057027c29f6577df23b28ab0bd3f36f7097180d67`.

Antes/depois correspondem ao delta explícito de
`docs/implementation/evidence/022-composite-r2-freeze.json`; nenhum hash alterado
foi aprendido como nova baseline. Report e36 arquivos selados R1 continuam iguais.
Brutos desta rodada: `docs/qa/evidence/022-shared-core/r2/` (**R2/** abaixo).

| Finding anterior | Resultado e causalidade |
| --- | --- |
| F022-R1-01 | **Resolvido.** Branches separados em `installed-consumer.integration.ts:790–791` permitem `observed<T>` inferir a variante concreta; `:927–929` exige explicitamente `kind==='observed'` antes de comparar o mesmo hash físico. Nenhuma correlação, igualdade, recusa fail-closed ou assertion removida; nenhum cast. Checker completo0, sem TS2345. Contraprovas runtime ainda não executadas. |
| F022-R1-02 | **Resolvido.** `void` nos dois acessos privados conserva as diretivas e a tentativa de acessar nomes não públicos. Checker0 sem TS2578 e lint sem warnings; não foi apagado o negativo. Alias CJS agora exportado, sem remover seus três generic bounds ou qualquer diretiva. Esse input CJS mudou: houve nova medição focal com nove negativos individuais e restauração0, abaixo. |

## Finding novo consolidado

**F022-R2-01 — Alta, bloqueador de build/distribuição.**

- **Causa:** `packages/tenancy/scripts/compile-checked.mjs:249–256`, em
  `finalizeBuildBin`, compara `metadata.exports` com um objeto literal de **quatro**
  entradas. O manifest autorizado tem cinco, incluindo
  `./context → ./dist/context/index.{js,d.ts}`. A igualdade fecha com
  **`Error: Unauthorized private bin/exports`**, native1.
- **Observado na execução real:** três fixtures copiadas do candidato falham no
  primeiro build que deveria passar, antes de alcançar as respectivas contraprovas:

| Teste em `scripts/checked-tooling.test.mjs` | Assertion que falhou | Raw `R2/tooling.stdout.log` |
| --- | --- | --- |
| `:256` failure regression | `:260`, prepared.status deveria0, foi1 | causa `:5476`, stack `:5478–5490` |
| `:276` output regression | `:302`, success(build) deveria0, foi1 | causa `:10925`, stack `:10927–10940` |
| `:429` bin finalization | `:433`, built.status deveria0, foi1 | causa `:16375`, stack `:16377–16389` |

- **Esperado:** o pipeline condicionado aceitar precisamente o contrato022
  autorizado de cinco exports, mantendo recusa de extras/wildcards/targets
  desconhecidos e verificações de bin, bytes, modos e ownership.
- **Impacto:** tooling obrigatório falha; o build do pacote percorre a mesma
  finalização e o mesmo manifest. Não é erro TypeScript novo, bug de isolamento
  provado ou falha do parser/coletor QA. São três manifestações da **mesma causa**,
  não três regressões independentes.
- **Escopo:** compile-checked era região preservada na allowlist022. Coordenador
  precisa reconciliar a correção delimitada desse guard antes de autorizar escrita;
  QA não o alterou. Não contornar removendo `/context`, pulando a finalização ou
  afrouxando a igualdade/allowlist. Não há motivo para executar outro build idêntico
  apenas para reencontrar a recusa já registrada.

**STOP:** não executar `npm test`/pretest, build global, SQL/contextual/HTTP ou
consumer/example sobre esse bloqueio de tooling/distribuição. Nenhum tgz ou
receipt de emissão global foi produzido nesta rodada. Não atribuir PASS instalado
aos casos authored ou a resultados de020/021.

## Execuções e ambiente

Launcher absoluto Node26.13.0/npm11.20.0; TS7.0.2, Drizzle1.0.0-rc.5,
pg8.23.1, postgres4.1.0, mysql2dev3.24.6 e Nest12.3.3 preservados. Sem install,
upgrade, patch novo, shim, supressão ou waiver. `superviseRuntime` existente,
gates900000ms, grace30000ms/killWait10000ms, sem inflação. HOME/TMPDIR/cache/npmrc
owned fechados no diretório aprovado; sem NODE_OPTIONS/NODE_PATH/PG/secrets herdados.

| Comando | Motivo | Native/child | PID/PGID | groupEmpty |
| --- | --- | ---: | ---: | --- |
| `node --version` | Identidade do launcher |0 |10489 |true |
| `npm --version` | Identidade npm |0 |10492 |true |
| `npm run lint` | Correções R1, novo snapshot |0 |10583 |true |
| `npm run typecheck` | R1 TS2345 remediado, checker completo fresco |0 |10628 |true |
| `npm run test:tooling` | Primeira execução desse gate no composto desbloqueado |1 |11210 |true |
| CJS `--showConfig` | Input CJS mudou |0 |13546 |true |
| CJS baseline `--noEmit --listFiles` | Novo corpus/mesmo rigor |0 |13553 |true |
| CJS nove negativos separados | Retirar uma diretiva por vez |1 cada |13569,13584,13594,13624,13640,13672,13708,13745,13780 |true todos |
| CJS restaurado `--noEmit --listFiles` | Confirmar bytes e retorno CLEAN |0 |13851 |true |

17 processos supervisionados externos; três gates globais, uma execução cada.
Tooling e focal CJS usaram fixtures separadas, sem mutar o workspace. Focal já
concluída antes da notificação de falha tooling; nenhum gate dependente foi aberto
depois do bloqueio. Todos os argv, tempos, env, exits e IDs estão em
`*-launch.json`, `*-invocation.json` e `*-supervisor.json`, stdout/stderr separados.
Nenhum retry de produto. Notices npm12.2.2 não motivaram atualização.

## Resultados medidos, sem generalização

- **Lint:** zero warnings/erros nos116 arquivos.
- **G3:** CLEAN/native0, zero diagnósticos/accepted/unexpected;1259 arquivos do
  grafo e10154 inputs globais completos. Snapshot JSON original:
  `fd0e9b6bc230b42b4f61ff80498879f85f17e2ace6244989fd714131f8e5b552`.
  Sem excluir probe/helpers/deps/configs; nenhum input mudou durante/depois.
- Flags globais/focal: strict/EOPT/noEmitOnError/noUncheckedIndexedAccess true,
  skipLibCheck false, noEmit true, NodeNext. G3 verde não é build/G5/isolamento.
- Workspace020 e022 PATCHED/inspect, driver022 EXACT/REQUIRED; helpers e receitas
  iguais aos hashes normativos R1/ADR0013/0014. Inventário físico de10012 arquivos
  de dependências preservado antes/depois; nenhuma aplicação no workspace pela QA.
- **Tooling:**29 testes,26 PASS/3 FAIL, cancelled/skipped/todo0.12/15 de
  checked-tooling,6/6 helper022 e8/8 helper020 passaram. Os três FAIL não são
  aceitos nem transformados em PASS pelos26 restantes.
- Pipeline **de fixture tooling**, não full suite da biblioteca, validou
  strict CLEAN checker0/emitter0,16 negativos removed/repaired, receipt corrente
  e runtime-marker; falha de build posterior é no guard acima. Não alegar que
  o `npm test`/build global ou seus16 negativos perturbados foram executados.
- Sete `020_COMPILER_RAW` extraídos da única execução tooling em
  `tooling-020-compiler-raw.json`: ESM/CJS pristine native1/quatroTS2420 →
  patched native0; positivos0, quatro negativos locais1 e quatroTS2578 no
  repaired1. São fixtures owned exigidas pelo gate, não repetição focal separada
  de020, nem alteração do histórico upstream/waiver.

### CJS focal atual — inferência e limites reais

`cjs-focal-result.json`:650 arquivos de grafo; `.d.cts` correto alcançado no
afterHash `a5a67a2724df58b010fffa4c8c5e0c7c5abb27c95ca35b5c9951f474c5a13164`.
Config e fonte foram copiados com bytes iguais para scratch owned; apenas links
de resolução às dependências físicas imutadas, sem reinstalação. Não houve execução
runtime CJS. Baseline/restauração0 e fonte restaurada
`8348108d2ec72e72b5317423376c880676969d9bbf5836df63c28daac27ec882`.

| Negativo retirado isoladamente | Diagnóstico local único, native1 |
| --- | --- |
| session-isql / session-object / session-reserved | TS2344, linhas25/27/29 |
| driver-reserved / driver-transaction | TS2345, linhas31/33 |
| wrong-column | TS2339, linha46 |
| wrong-insert | TS2769, linha48 |
| wrong-result | TS2322, linha50 |
| readonly-metadata | TS2540, linha52 |

Cada diagnóstico foi correlacionado a arquivo/linha/coluna/código/mensagem do
negativo preservado, não a erro de dependência. União Sql/TransactionSql não
aceitou ISql/ReservedSql ou clients não root. Inferência Equal/NotAny preservada.

## AC1–8

| AC | Estado R2 | Evidência / pendência |
| --- | --- | --- |
|1 B0 | BLOCKED no composto | Produção e fontes main inalteradas; G3 agora CLEAN. DI/proxy e HTTP/RLS do composto ainda não executados. |
|2 B1 | BLOCKED no runtime | API/contexto e inferências alcançados pelo checker0; units e core-only não executados. |
|3 lifetime/recurso→SQL | BLOCKED | Corpus authored preservado; barreiras A→B/revogação,4resource/4DBauth/2queries e denies query0 ainda não medidos no composto. |
|4 B2 | BLOCKED no runtime | Tipos privados corrigidos sem enfraquecer negativos; registry/mixed/eager/proxy/closed e Nest instalado pendentes. |
|5 B3 | Focal atendida no recorte, não PASS composto | CJS atual0+nove negativos; ESM651 inputs idênticos retido; R6 source/assets/pins pertinentes iguais e histórico retido. Sem novo B3-R/ACK claim. |
|6 B4 | FAIL | Novo `/context` aceito pelo descriptor de cinco subpaths, mas rejeitado pela finalização de build. Instalações, closures JS/d.ts, optional physical scan, dez negativos022 e same-tgz não medidos nesta QA. |
|7 B5 | BLOCKED no runtime | Boundaries/test doubles preservados e tipos0; units Promise/sync error/primary/end-once/privacy pendentes. |
|8 aceite/freeze | FAIL | R1 resolvida, novo bloqueio aberto e matriz incompleta; `deliveryApproved=false`. |

Core-only continua herdando Drizzle/pg obrigatórios; não alegar sua ausência física.
Ausência de todos @nestjs/*, reflect/rxjs, postgres/mysql2, OTel/cache/brokers
depende de scan real e resolução na futura instalação. Consumidores sem postgres
devem registrar ABSENT/NOT_REQUIRED e estado físico medido, não inventar PATCHED.
Nenhum dos seis casos core-only,18 I-CONTEXT ou23+11 negativos Nest foi executado
nesta rodada. Não confundir checker global com prova instalada/role/RLS/oracle.

## Reúso, preservação e cleanup

`historical-analysis.json`: **zero drift nos651 inputs ESM**; único delta no
grafo CJS anterior é o input `.cts`, explicitamente refeito acima. Configs/lock/pins,
helper/oracles e B3-R R6 source
`b4ca4898d6d09d9870ebed280995148514b579d2de175b8818dad752b45aff20`
e quatro assets continuam iguais. ESM antigo,18 negativos anteriores e R6
compiler0/runtime0/26transações são provas identificadas, não novas execuções R2.
R6: dois pools encerrados e ausência histórica de sessões/container/network;
ACK BEGIN/COMMIT/ROLLBACK individual opaco e lost-ACK não medido. Sem adapter
postgres.js completo, exactly-once ou suporte runtime CJS. FAIL TS2344 original,
R3/R4/R5 e R1 permanecem intactos, sem reclassificação.

Preservação022-before-code e main novamente conferida;98 fontes protegidas fora
dos12 autorizados intactas. Produção, executor/lease/transaction pg, CLI,
scopes/config/values, helper/testes020 e compile-checked não mudaram nesta rodada.

`cleanup.json`:17 grupos externos novamente ausentes; todos os scratch dos
launchers e o scratch CJS removidos e ausentes. Fixtures tooling identificadas
nos raws ausentes; prefixes físicos020-types/022-helper vazios, disposers dos
testes exigem ausência. Zero leases workspace remanescentes. Tooling executou
runtime-marker em fixtures compiladas; **não** criou DB workers, pools, sessões,
containers, networks ou runroots de instalação. Nenhum recurso desconhecido foi
removido. Sem resíduos owned; instalação PATCHED/imagens pré-existentes ficam
intencionais. `.checked-typecheck.json` CLEAN é output normal, não receipt de build.

Contabilidade: R2 por **finding + código novo**; CJS repetido pela mudança efetiva
do corpus, ESM/helper/B3-R não reexecutados como focais extras. Tooling normal
incluiu os helpers exigidos, sem rodadas avulsas. Zero retries, zero falhas de
parser/coletor, zero delegações/retrabalho de prompt. Uma falha própria de navegação
em path de fixture presumido, corrigida por ler o suporte conhecido, sem replay.
Um coletor de instalação chegou a ser preparado apenas em evidência e foi removido
sem execução ao fechar o gate; nenhum lançamento consumer/example ocorreu.

Memória consultada: **sim, contexto do coordenador repassado e evidências da mesma
tarefa reaproveitados**, não escopo MCP default/scratch. Nenhum handoff/write.
Docs externas da tarefa reutilizadas: DrizzleRC.5 release/transactions,
postgres4.1.0 README/types, Nest12.3.3 providers/lifecycle, Node26 e TS7.0.2.
Nenhuma API externa alterada; sem pesquisa de latest ou compatibilidade inventada.

**Parada atingida:** novo finding consolidado e cleanup comprovado. Devolver ao
coordenador para reconciliação do guard de cinco exports e eventual novo snapshot;
não editar source/story/ledger, não publicar nem iniciar outra rodada nesta execução.
