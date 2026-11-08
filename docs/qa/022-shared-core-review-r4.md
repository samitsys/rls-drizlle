# Story022 — QA independente R4

**Veredito: BLOCKED. `deliveryApproved=false`.** F022-R3-01 resolvido:
lint/typecheck/tooling/units/build **native0**,29/29 tooling e1217/1217 units.
O primeiro SQL full desta revisão composta022 revelou **F022-R4-01**, bloqueio de contrato do
runner: native1 por fechamento histórico pendente, sem erro primário, falha de
isolamento observada ou resíduo. Receipt de testes revogado normalmente; HTTP,
consumer e example interrompidos. Story permanece `Review`, sem freeze aprovado.

Brutos: `docs/qa/evidence/022-shared-core/r4/` (**R4/** abaixo).

## Finding novo — bloqueio do gate, não regressão de isolamento comprovada

**F022-R4-01 — Alta, validação/integridade do pipeline.**

| Local | Esperado → observado |
| --- | --- |
| `packages/tenancy/tests/sql-executor.integration.ts:1428–1453`, especialmente `:1433–1438` e `:1453` | O gate full exigido deve ter um fechamento verificável conforme suas obrigações → `contextSubsetCompleted` exige `mode==='context015'`, e o exit final só permite0 para esse predicado. Em `full`, retorna1 mesmo com todas as assertions executadas sem falha. |
| Mesmo arquivo `:446–449`, `:1440–1448` | Estado corrente das obrigações reconciliado com evidência → saída mantém `complete:false`, claim de subset e três pendências históricas literais. |
| `packages/tenancy/scripts/run-tests.mjs:188–195` | Receipt deve ser invalidado em runtime não zero → foi corretamente revogado. As próximas lanes não podem consumir a emissão como se SQL tivesse retornado0. |

Raw `R4/sql.stdout.log:1–2`, expandido sem alteração em `sql-report.json`:

- selection **full**, native1 e inner runtime childExit1/exit1;
- `sqlSubsetCompleted:true`, `contextMatrixCompleted:true`, `temporaryAbsent:true`;
- **sem primary/cleanup**, zero pools não confirmados, zero selectedUnconfirmedCases;
- zero markers contextuais missing/unexpected/duplicate;
- `contextSubsetCompleted:false`, em coerência com o predicado restrito ao modo contextual;
- pendências declaradas: `PG-OWNED-NATIVE-FAULTS`, `NATIVE-AC3-ROLLBACK`,
  `AC6-SIGNAL-PRODUCT`, com status NATIVE_PROOF_PENDING/SPECIFIED_PENDING.

Não foi detectada falha real de RLS, integridade de dados ou cleanup nessa execução.
O bloqueio existe porque a interface de aceite full exigida e o fechamento do
runner preservado são incompatíveis no estado atual. É **novo achado da validação
antes inalcançável**, não mudança introduzida pelo patch R4 ou motivo para alterar
o passado. Não se classifica o native1 como PASS nem se afirma full G4 verde.

**Parada causal:** sem receipt de test válido, HTTP/consumer falhariam antes de
executar; recompilar o snapshot só para recuperar o receipt contornaria o gate.
Não foi feito. Também não houve rerun `sql-context` para substituir a execução full.

Coordenador precisa reconciliar as obrigações históricas, as provas pertinentes
e o contrato de fechamento do runner antes de outra continuação. Não basta
forçar exit0, apagar `blocked`, marcar complete ou dispensar provas nativas.
QA não corrigiu source nem expandiu escopo. Nenhuma alegação de novo defeito
runtime da biblioteca a partir desse status de validação.

## Resolução causal de F022-R3-01

Delta R3→R4 confirmado em **somente dois arquivos de teste**:

- `tests/support/postgres-js-types-recipe.ts:40–44`: lookbehind distingue a chave
  JSON entre aspas do keyword `from`, preservando cláusulas compactas. Reverter
  somente regex/dois comentários reproduz o hash anterior
  `44939896418493bdd989e4746f11901040746142c5926356bb1455c04be6b92f`.
- `tests/package-content.test.ts:2412–2446`: somente seis linhas acrescentadas;
  removê-las reproduz o hash R3
  `374bbeb7bb67fde07dbdbfd684213e2fad5a0ef2b5a1b1b29c3c20d6933d185b`.
  Nenhuma assertion ou negativo anterior removido.

O caso positivo anteriormente rejeitado passou **na execução real de units**,
incluindo admissão do helper original, de imports permitidos compactos e da chave
JSON formatada. Os novos negativos recusaram `from'postgres'`, `from"postgres"`
e import adicional duplicado de `node:fs`; schema/wrong hash/wrong dependency,
dynamic/side-effect imports e metadata/modes anteriores também foram alcançados.
Portanto a recusa não é vacuosa por quebrar a fixture positiva antes do loop.

Helper permanece SHA
`198f4a7be23ca54e97d154f8798e1706bd84d21517176f47a135451ffc0eca34`, receita
`de8b9ac2ad3272e9c16aca9607f15e3932ec31998ca3454698a1770383ff10fa`.
Nada foi alterado no helper/tabelas para satisfazer o scanner. R1/R2/R3 continuam
históricos próprios; seus findings remediados não são retroativamente PASS.

## Snapshot, flags, versões e execução

Antes/depois pelo delta explícito, não aprendido do checkout:

- Base41 R1: `4904c44a69e1c5dac33d1c716f73442b09c5be3c292babdd3fdcde219c892507`.
- Effective42 R4: `de2313907b5db367b6e6453c1253ba92dc70405b90728c65e05ce1b31875c26a`.
- Whole154: `2cca537e859489bd4dfb07cb5e429e98a6709472450a8e04b9dfca2ddce781f9`.
- 35/41 da base iguais; quatro deltas R1/R2/R3 preservados, dois novos e um
  additionalFile literal `compile-checked.mjs`. R1/R2/R3 seals íntegros antes/depois.
- Baseline110:98 iguais/12 deltas admitidos;97 fora dos13 paths autorizados
  intactos. Produção/main/pg/CLI/scopes/config/values e020 preservados.
- G3/prepare global:10154 inputs completos,1259 arquivos no grafo, zero
  diagnóstico/accepted/unexpected; snapshot JSON original
  `6c68effefd6a15bcec1418b2cc83e882f42624945250c3edec41b0c79ed10065`.
  Não excluir probe/helpers/deps ou copiar receipts antigos.
- strict/EOPT/noEmitOnError true, skipLibCheck false e NodeNext mantidos.
  Pretest/build full checker0, target checker0, emitter0 e wrapper0/CLEAN.
  Emissões atuais:91 outputs test e80 build.16 negativos removed native1/16 erros
  e repaired native1/16TS2578 nos prepares normais, sem relaxamento.

Node26.13.0/npm11.20.0 absolutos; TS7.0.2, Drizzle1.0.0-rc.5, pg8.23.1,
postgres4.1.0, mysql2dev3.24.6 e Nest12.3.3 preservados. Sem install/upgrade/patch
novo/shim/waiver. Workspace020 e022 PATCHED/inspect, driver EXACT/REQUIRED.
10012 arquivos de dependências iguais antes/depois, hash canônico
`9efab85ac9ffaad7261586e51e324b72cb1d8984f443da60a209d9feb868e954`.

| Execução efetiva | Motivo | Native | PID/PGID externo |
| --- | --- | ---: | ---: |
| `node --version` | Identidade |0 |40587 |
| `npm --version` | Identidade |0 |40589 |
| `npm run lint` | Finding/código novo |0 |40684 |
| `npm run typecheck` | Snapshot R4 fresco |0 |40727 |
| `npm run test:tooling` | Gates obrigatórios no novo snapshot |0,29/29 |40832 |
| `npm test` | Pretest automático +primeira suite R4 |0,1217/1217 |42580 |
| `npm run build` | Primeiro build global desbloqueado |0 |44882 |
| `node packages/tenancy/scripts/run-tests.mjs sql` | Full SQL consumindo receipt fresco; sem compile duplicado |1 |45335 |
| `node docs/qa/evidence/022-shared-core/r4/verify-sql-absence.mjs` | Somente conferir os dez IDs owned, sem SQL/replay |0 |48018 |

SQL usou o entrypoint do mesmo runner de `npm run test:sql`, sem nova preparação
do mesmo emit, permitido pelo desenho/supervisor009. Test runtime inner42745 e
SQL inner45346: native0/native1 respectivamente, grupos vazios. Todos os exits
OS/wrapper e native records foram preservados integralmente nesta R4.

Ambientes HOME/TMPDIR/cache/npmrc fechados/owned, PATH absoluto pinado, sem
NODE_OPTIONS/NODE_PATH/PG/secrets herdados. Timeout externo das chamadas longas0;
**budgets internos inalterados**900000ms/gate, defaults do runner e1000000ms/modo
instalado não utilizado. Sem interrupção do coletor, retry, timeout inflado ou
falha própria nesta rodada. Zero delegações/retrabalho de prompt. Um coletor e
um validator de instalação preparados em evidência foram removidos sem execução
após o bloqueio; nenhum lançamento instalado ocorreu.

## PostgreSQL real medido e limites

`sql-summary.json`/`sql-report.json`:47 records de assertions completas,21 IDs
full selecionados confirmados,16 markers contextuais e quatro fixtures contextuais
serial/parallel em PostgreSQL18.6 Alpine e Bookworm, digests exatos preservados.
Roles runtime verificadas e oracles admin existentes, não mocks unitários.

Novo `CTX022-RESOURCE-DATABASE-REAUTH-EQUALITY` confirmado **em ambas as imagens**:
DB authorizations4, queries protegidas compatíveis2, mismatch1, revocation1,
deniedProtectedQueries0; mudança/revogação por barreiras causais e oracle baseline
sem alteração. BEGIN/setup podem preceder o callback; igualdade bloqueia a query,
não a preparação SQL. Não se anuncia metadata como autorização.

Cada fixture contextual comprovou baselineBefore/baselineAfter de dez linhas;
hosts sem erros, created=removed/acquired=released e pools ended. Hosts principais
e oito pools auxiliares encerrados, leases0 e unconfirmedOwnedPools0. Os records
legados incluem auth, CRUD/raw/prepared/relações, rollback/savepoints, reuse,
concorrência, preflight/setter/roles, nos limites explícitos do corpus. Não usar
isso para apagar as obrigações históricas `blocked` ainda declaradas pelo runner.

## AC1–8

| AC | Estado R4 | Evidência / limitação |
| --- | --- | --- |
|1 B0 | Parcial; instalado BLOCKED | Proveniência/preservação, tipos e DI/proxy units PASS; HTTP/RLS instalado pendente. |
|2 B1 | Source unit/types PASS | Autorização, snapshots/lifetime/hostile inputs, A/B e inferência medidos; optional physical lane instalada não executada. |
|3 lifetime/recurso→SQL | Source unit/SQL comprovado no recorte | Igualdade/keyset/arrays ordenados e negação antes da query passaram nas duas imagens com reautorização. Full gate não recebeu0; composição instalada ainda pendente. |
|4 B2 | Source unit/types PASS | Mixed/eager/scoped, registry privado, sync gates/closed/proxy testados; Nest instalado não executado. |
|5 B3 | Focais históricas retidas | ESM651 e CJS R2 650 inputs iguais; nove negativos/restauração0 e R6 pertinentes preservados, sem replay. |
|6 B4 | Source/build PASS; distribuição BLOCKED | Oracle corrigido e seus positivos/negativos alcançados; cinco subpaths e80 outputs emitidos. Nenhum pack/instalação/physical absence/G5 medido. |
|7 B5 | PASS documental/unitário | Promise identity/sync throw/primary/end-once/privacy/proxy preservados; nenhum hook de produção ou claim SQL-only/HTTP-total. |
|8 aceite/freeze | BLOCKED | F022-R4-01 e restante da matriz pendentes; `deliveryApproved=false`. |

Não houve tgz: nenhuma identidade física same-tgz/segunda instalação é alegada.
Core6 casos/dez negativos022,23+11 negativos Nest, I-CONTEXT18 com contadores
4resource/4DBauth/2queries e HTTP real permanecem pendentes **instalados**.
Drizzle/pg obrigatórios não devem ser anunciados fisicamente ausentes em core-only.
Ausência dos opcionais exige scan package.json/resolução no consumidor, não no
workspace. Com postgres ausente,022 deverá registrar PRISTINE/NOT_REQUIRED quando
medido, não PATCHED inventado; nenhuma aplicação/instalação foi feita aqui.

## Reúso e cleanup final

`static-analysis.json`: zero drift nos grafos ESM651/CJS R2 650, input CJS
`8348108d2ec72e72b5317423376c880676969d9bbf5836df63c28daac27ec882`, configs/
deps/pins pertinentes. R6 source/assets iguais; reter compiler0/runtime0/26tx e
cleanup **anteriores**, não nova execução R4. ACK BEGIN/COMMIT/ROLLBACK individual
opaco/lost-ACK não medido; sem adapter completo, CJS runtime ou exactly-once.
Nenhuma focal ESM/CJS/B3-R ou helper avulsa repetida; helpers só no tooling normal.
Originais TS2344FAIL e R1/R2/R3 native1/limitações continuam intactos.

`cleanup.json` e `sql-independent-absence.json`: nove grupos externos mais dois
inner runtimes novamente ausentes; nove scratch de launcher removidos/ausentes.
Leases workspace/patch ausentes e receipt de testes revogado. Cinco containers e
cinco networks SQL **independentemente confirmados ausentes**, por seus IDs owned
originais apenas; dez queries Docker read-only native0/saída vazia. Nenhum recurso
desconhecido removido. Pools/leases drenados antes do cleanup; remoção dos cinco
servidores confirma ausência de sessões owned. Scratch de ambos localDocker
removidos/conferidos; prefixes020-types/022-helper vazios, workers unitários encerrados.
Nenhum worker/runroot instalado criado. `dist`, `.test-dist`, build receipt e last
evidence permanecem outputs normais identificados, não resíduos de processo.

Memória consultada: **sim, contexto do coordenador e provas da tarefa reaproveitados**;
não MCP default/scratch, handoff ou escrita durable. Docs externas reutilizadas:
DrizzleRC.5 release/transactions, postgres4.1.0 README/types, Nest12.3.3
providers/lifecycle, Node26 e TS7.0.2. Nenhuma API externa nova implementada,
atualização latest ou suporte universal alegado.

**Parada atingida:** evidência real reconciliada, bloqueio reportado e cleanup
confirmado. Devolver ao coordenador; sem source/story/ledger fixes, publicação
ou outra rodada nesta execução.
