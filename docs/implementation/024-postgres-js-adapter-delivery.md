# 024 — Snapshot de autoria integrado para QA experimental

## Estado desta entrega

**Autoria integrada entregue para QA independente do recorte mensurável; nenhum
PASS ou AC aceito pelo autor.** Não significa story completa: lost-ACK e injeções
de ACK lifecycle opacos continuam limites abaixo. Story/status/checklist/ledger
permanecem exclusivos do coordenador. Nenhum compiler, lint, typecheck, teste,
build, instalação, SQL, Docker, probe, serviço, subagente, commit/push/PR/merge foi
executado nesta autoria. Zero recursos runtime criados; cleanup de execução não
aplicável, não uma medição de cleanup do produto.

Execução Dev/integrador única, motivo: implementar a story024 admitida e o contrato
exclusivo/fail-fast. Sem repetição de023/B3, gates020/022 ou QA. Leituras, grep,
Git readonly, hashes, travessia textual de imports nativos e patches. Memória
consultada: **sim, pelo resumo do coordenador**, reaproveitando freeze022,
encerramento023, ownership humano e docs versionadas já consultadas nesta tarefa.

## Continuação integrada — motivo finding real G024-DEP-01

Mesma autoria Dev/integrador, não novo despacho/driver nem retrabalho de prompt.
A reconciliação dev-only está refletida no template e no validator físico; não
houve instalação/alteração de dependências físicas. Histórico parcial abaixo fica
preservado, **superado somente quanto à ausência da implementação agora listada**.

### API, distribuição e contrato da fixture

- Sete fontes em `src/postgres-js/`: exatamente duas factories, erro e oito tipos;
  query-only nativo, WeakMap/tombstone, uma root fail-fast, auth antes do gate,
  callback/native drain antes de close, stats0 ou faulted terminal, shutdown≠end.
- Sexto export literal import/types em manifest, descriptor independente e guard
  compile-checked. Contraprovas de remoção/targets/require/wildcard/extra e closures
  JS/d.ts preservam as fronteiras root/context/pg/Nest/CLI.
- postgres4.1.0 peer optional; pg/@typespg8.23.1 optional, DrizzleRC.5 obrigatório.
  Lock alterado somente na metadata workspace do pacote. Sem MySQL runtime/peer.
- `postgres-js-esm`: três templates, pacote físico novo pelo consumer existente,
  postgres4.1.0/DrizzleRC.5, mysql2@3.24.6 **dev-only**. Ausências físicas recursivas
  e resolução isolada pg/@typespg/Nest. Core-only sem ambos drivers/pg types/Nest;
  pg/Nest/exemplo sem postgres. Não prometer ausência de mysql2 na lane nova.
- Producer aplica022 antes de020 exclusivamente quando postgres está presente;
  validator usa oracle022 independente, hashes antes/depois, controle lock/driver,
  snapshots completos e composição com `typesPatchProof.before.full` da020.
- `PJ04-INSTALLED` correlaciona artifact, baseline G5, WORKER/process e comandos
  removed/repaired,14 negativos locais/ordinais/flags; positivos RowList/RQB,
  ausência pg/Nest e fonte restaurada. Fixtures sintéticas são dados de
  contraprova, nunca receipts de execução ou evidência de isolamento.
- `I-SQL` instalado pg ganhou PREPARED_A/B com placeholder, catálogo e PID;
  prepared contextual e baseline Nest existentes preservados no mesmo candidato.
  Runner source `postgres-js-adapter`; run-consumer existente reaproveitado,
  **sem mudança adicional nesse script nesta continuação**.

### ACs: cobertura autorada para execução, não resultado

| AC | Fontes de verificação autoradas neste snapshot |
| --- | --- |
| 01 TYPE | Source rigoroso e fixture instalada: R/K/T, NotAny, RowList/RQB/CRUD/placeholder, readonly, ownership e rejeição dos tipos de recursos não admitidos;14 negativos instalados removed/repaired. |
| 02 CAPTURE | Descriptors/getters/extras/symbols, método bound, configuração/options capturados antes do authorizer settlement e metadata frozen; regras015–017 reutilizadas sem alteração. |
| 03 AUTH | Denied/spoof/empty sem begin/callback, deferred-shutdown, reentry/late-closed, composição recurso→DB com equality/mismatch/revocation antes da query. |
| 04 SETUP | Preflight incluindo omitted, resíduo real, faults primeiro/segundo/terceiro setter, mismatch por transform público e ACK malformed puro; work0. |
| 05 DATA | A/B/A CRUD/raw/RQB e relações contextual accounts/children, cross-write negada, role/policies e oracle canônico do harness segregado. |
| 06 PREPARE | true/false, placeholder/catalog/statement name e RowList, PID local, rollback/reconnect; sem promessa de eviction/LRU ou pooler. |
| 07 NESTED | Dois níveis, child rollback com insert desfeito, parent getter/sibling busy, orphan transitivo com drain; sentinela capturada e SQL swallowed. |
| 08 PRIMARY | Identidade inclusive undefined, primário de work, agregação Object.is e close/stat ports; recovery nativo normal. Fault focal de ACK rollback/recovery diferente permanece limite abaixo. |
| 09 FAULT | Setup TCP owned opaco/work0, disconnect work com callback ainda pendente, deferred constraint COMMIT, statement_timeout e pg_cancel_backend por witness owned; oracle deferred separado. |
| 10 UNKNOWN | `lostAck: NOT_MEASURED`, não implementado como medição/PASS. Aceite humano separado necessário. |
| 11 OWN | Identidade duplicada entre factories/pós-shutdown/fault/factory failure, nonfresh stats antes do claim, close/end ports; tombstone permanente. |
| 12 GATE | Auth antes BUSY, begin inalterado/waiting0, quarantine até callback drain/close; ports close deferred/reject/stats inválido/getter throws e faulted terminal. |
| 13 CONCURRENT | Mesma identidade fail-fast sem fila e dois Sqls independentes com victim A pausado/witness B durante fault/cancel. |
| 14 SHUTDOWN | Port states, idempotência, BUSY dentro do work, auth tardio CLOSED/acquire0; owner end separado. |
| 15 SEMANTICS | Diff dos quatro OIDs, entradas capturadas e codecs date/time/timestamp/timestamptz raw/schema/prepared; sem restauração dos maps. |
| 16 PACK | Manifest/lock/six-export guard/descriptor/closures, templates, ausência física, recipes020/022, negativos/process correlation e contraprovas; tudo ainda sem execução. |
| 17 CLEANUP | Finally/drain de promises/barreiras,19 Sqls com19 snapshots finais de cinco zeros, TCP listener/sockets owned, oracle/context/deferred e teardown do supervisor existente; nenhuma evidência runtime024 produzida. |
| 18 PG-SENTINEL | Sentinela preparada pg instalada ampliada no mesmo artifact;21 arquivos core022 intocados. Execução instalada obrigatória pela QA, sem reutilizar PASS023. |

### Limites conhecidos / requisitos adicionais não implementados como prova

1. **AC10:** não há sincronização pública de COMMIT lost-ACK individual; classificar
   committed/rolled-back/unknown nessa janela continua **NOT_MEASURED**. Sem PASS,
   waiver implícito, rollback conclusivo ou alegação de cobertura completa.
2. **AC08/09:** ACK individual BEGIN/COMMIT/ROLLBACK/SAVEPOINT/RELEASE é opaco na API
   pública escolhida (`individualLifecycleAcks: NOT_EXPOSED`). O transporte novo
   só corta bytes opacos durante setup e prova callback0; não identifica frames,
   não injeta ACK de rollback/recovery específico e não substitui aquele requisito.
   Injeção focal dessa falha/resultado desconhecido depende de mecanismo futuro
   autorizado; não monkeypatchar driver/fake Sql/harness congelado para simulá-la.
3. **Todos os ACs:** tipos, gates, instalação/build/exports, funcionamento, isolamento
   e cleanup são **PENDING de execução independente024**, não pendências ocultadas
   por autoria. Nenhum resultado022/023 foi copiado para o novo candidato.
4. Handles extraídos, callback/close que não settle, múltiplas cópias do pacote no
   mesmo Sql e uso paralelo root/driver callbacks continuam fora do contrato. Sem
   promessa de cancel universal, selective discard ou concorrência no mesmo pool.

### Execuções, consultas e instrumentação

Uma autoria Dev/integrador continuada; motivo novo **finding G024-DEP-01 resolvido**.
Nenhum subagente/replay/gate/runtime. Leituras/grep, Git read-only, JSON estático,
hashes e patches apenas. Uma tentativa de patch sem contexto compatível foi
reaplicada: **falha própria de edição**, não finding do produto ou retrabalho de
prompt. Guarda own-only inicialmente inadequada para metadata RowList foi
corrigida por leitura nativa de `postgres/src/result.js`; fields públicos lidos
uma vez, rows/coluna continuam validados estritamente.

Memória consultada: **sim** — resumo do coordenador e briefing/handoff-list read-only
da sessão, sem consumir handoff de outra frente. Grounded-docs reaproveitado:
README versionado postgres4.1.0 do coordenador. Consultas próprias bem-sucedidas:
`https://orm.drizzle.team/docs/column-types/pg` e `https://nodejs.org/api/net.html`;
são rolling, confrontadas com fontes físicas Drizzle1.0.0-rc.5/postgres4.1.0 e alvo
Node26.13.0; não certificam suporte. Nenhuma mudança em deps físicas/recipes.

Comandos **futuros, não executados pelo autor**, pelo runtime/supervisão existentes:
`npm run lint`, `npm run typecheck`, `npm run test:tooling`, `npm test`,
`npm run build`, `npm run test:postgres-js-adapter`, `npm run test:consumer` e
`npm run test:example --workspace=packages/tenancy -- --artifact "$ARTIFACT024"`.
Coordenador/QA definem ambiente owned e artifact absoluto novo, conforme story;
não executar source023/B3 novamente por inércia nem reutilizar receipts antigos.

## Manifest de inputs atuais para o coordenador/QA

32 inputs, agregado SHA256
`06bda4808dd2726b742c82504e7254812da0a964d42b4536dbdd856ed55a50e6`.
Algoritmo: paths relativos únicos ordenados lexicalmente, UTF-8
`path + NUL + sha256(bytes) + LF`. Inclui `run-consumer.mjs` reaproveitado como
input; não afirma autoria de seu WIP anterior. Não inclui este registro/story
(evita autorreferência), demais WIP, artefato ou receipts inexistentes024.

| Path | SHA256 |
| --- | --- |
| `README.md` | `d7ec4441c0c9f7e0ada08afa48850003c20e0908e9c39a9814265764589877a5` |
| `docs/architecture.md` | `af3f415fd1cd1ff945321412f0d002a2a4f9767fc4f4176d569509a1de5aa62c` |
| `docs/compatibility.md` | `2762b214d729429df90355cd5616873fad052fe6e7dccc8b779c7f9fa77c1cc9` |
| `docs/security.md` | `59ab65cd12703bf96cdf5b0b08c787599eb49b9bb26d1edc7ad6b3fa91831bbe` |
| `fixtures/consumers/core-only/src/main.ts` | `ff41d00287f4485bb4a0c6f7dd47275e9bcebb389490152ad611cb2eb1219ec0` |
| `fixtures/consumers/postgres-js-esm/package.json` | `5a988439f8cf1013e2e8d977e1c5bf9e45e17db41e153dbf3097deba9f90c745` |
| `fixtures/consumers/postgres-js-esm/src/main.ts` | `561654dc0c2aef81af5eda7f16df82793d768ecdd2d255b9d678f3a4e844f032` |
| `fixtures/consumers/postgres-js-esm/tsconfig.json` | `b1d88a2a07237ca63deb9d622ce84bcb68df6bdd77c934f01d3438d2327fbc17` |
| `package-lock.json` | `a1591903d6dbea44de470a59ee9f2d35a4b45e2067351e53d0bfb369fe925ccf` |
| `package.json` | `ff8c25a190561f426f3af787c0dda062a2fae01984fd3e26c73049f7e0aea2bc` |
| `packages/tenancy/package.json` | `3958ad1c4360c114aea441e8208a240673fdf76b9bbc48d0d84cbd682a4ea7a5` |
| `packages/tenancy/scripts/checked-tooling.test.mjs` | `1a292df0d60ba95587c2d93bfdaec47d4a7450b970c98b8869c4a2c123654ebe` |
| `packages/tenancy/scripts/compile-checked.mjs` | `9c31a39314a34176db6497b9f08b9ed9a068400b6d025d19d05d3d501e5c8918` |
| `packages/tenancy/scripts/run-consumer.mjs` | `6d0328f2e9928f01fdab9ccb68a86ab4e97894eaa3b174afa26d31cb2777be42` |
| `packages/tenancy/scripts/run-tests.mjs` | `8fc2edd578db851bea0c5690128bb0678df3800bebd40b757c430e71bcc0e7fb` |
| `packages/tenancy/src/postgres-js/capture.ts` | `0442e495ad391011e55be7250798416e49c1e5900c6f3d6576013171ff49da8b` |
| `packages/tenancy/src/postgres-js/contracts.ts` | `b8da013237167ad5dc8a82e3212c736c6a82085cf58a4898a8318172cae4e165` |
| `packages/tenancy/src/postgres-js/errors.ts` | `0f7c4dc27d8488a8877c3146eaac900ad5c3ca0468bd4128dabe6923d1ab60b0` |
| `packages/tenancy/src/postgres-js/executor.ts` | `189012884d8ffdab281fbed29cfbe9106b235d7f96445b7e958db3f74ddd50e9` |
| `packages/tenancy/src/postgres-js/index.ts` | `b40ea5a85a0603f85d7f84a54920d70b9279330f1772eb29c948a9ffe0b26517` |
| `packages/tenancy/src/postgres-js/ownership.ts` | `2263ed84f4355192d31636e439b462948ee7cbed1256cab4b9f0a08056ef8c9d` |
| `packages/tenancy/src/postgres-js/transaction.ts` | `e48fa55d2f6dfb083e36bb121061ca8295dfaa959569fb6a1fe1cef833914584` |
| `packages/tenancy/tests/installed-consumer.integration.ts` | `d5179b4800ab68d90cb677a827c3f59df4938bd9ca4114eba7d70f156154439e` |
| `packages/tenancy/tests/package-content.test.ts` | `19da1f3cfb95cf7951f6865198a409cb4d62b940cba9300219402d92f030c0b1` |
| `packages/tenancy/tests/postgres-js-adapter.integration.ts` | `f43df53611087ee80a2c5cfb6a842a4163b2674aace72fef60add51b7ef386c4` |
| `packages/tenancy/tests/postgres-js-adapter.test.ts` | `a78a459d3052f0596d0f0380a51dd7b193af2492adb16e70c384900d18331ace` |
| `packages/tenancy/tests/postgres-js-adapter.types.ts` | `31285a0ca9476c9853fa24e7efa34d896165bda9bd9ed5fde6cf56bd67b9e65a` |
| `packages/tenancy/tests/postgres-js-ownership.test.ts` | `c55e1b37235a1c5a9dd5aff8423534d9c90794953edeaf648c24e4f8c5db472a` |
| `packages/tenancy/tests/support/installed-consumer.ts` | `2e4dd42581634df6973736672f2480842d8fb51320808a070e43d10fa722af3c` |
| `packages/tenancy/tests/support/postgres-js-adapter-cases.ts` | `74cfef23b83dd8f59c166d0e75683fd709da57a74bd98279331c0db540e38c0f` |
| `packages/tenancy/tests/support/postgres-js-adapter-installed.ts` | `279f9b6cca917b9e79655277ec3dda9bf9e5ef30dcde2e19317a2efc8aca667d` |
| `packages/tenancy/tests/support/supported-subpaths.ts` | `4cb4fb2c4aa857d1e58cff0bbd266a4f221015385ba6a0bcefa0d3e3b3ebe93f` |

Core022 reconferido **21/21 iguais, zero divergência**, contra
`docs/implementation/evidence/022-core-closure.json`. Hashes são somente leitura
estática, não execução de gates. Este manifest auxilia o freeze do coordenador;
não substitui o freeze integral do candidato nem packAuthority/receipts novos.

## Histórico da autoria parcial — anterior à continuação integrada

## G024-DEP-01 — escopo do devDependency da fixture nova

**Resolvido documentalmente pelo coordenador antes da retomada:** mesmo pin
mysql2@3.24.6 admitido somente no desenvolvimento da fixture postgres-js-esm e
validator explícito, conforme emenda ao desenho §10/story024. A proibição de novo
driver refere-se à superfície runtime/suporte, não remove esse auxiliar de tipos
já existente. O registro abaixo preserva o motivo da parada conservadora; não é
diagnóstico de compilação medido nem PASS do futuro consumidor.

Parada conservadora **antes de criar manifest/fixture instalada ou editar locks e
validators**. Não é diagnóstico TS medido nem finding de runtime.

As declarations físicas de DrizzleRC.5 obrigatoriamente referenciam mysql2 mesmo
na entrada postgres-js. Cadeia textual confirmada por leitura direta:

1. `node_modules/drizzle-orm/postgres-js/driver.d.ts:3` → `pg-core/async/db.d.ts`;
2. `pg-core/async/db.d.ts:3` → `pg-core/columns/common.d.ts`;
3. `pg-core/columns/common.d.ts:7` → `column-builder.d.ts`;
4. `column-builder.d.ts:11` → `singlestore-core/index.d.ts`;
5. `singlestore-core/index.d.ts:41` → `singlestore-core/db.d.ts`;
6. `singlestore-core/db.d.ts:20` → `singlestore/driver.d.ts`;
7. `singlestore/driver.d.ts:8–9` e `singlestore/session.d.ts:9` importam
   `mysql2`/`mysql2/promise`.

Travessia estática separada, iniciada **somente** em `postgres-js/driver.d.ts`,
encontrou403 declarations e essas três arestas externas; não depende do import do
barrel raiz. Não foi usado compilador para produzir esse resultado. O package.json
Drizzle declara mysql2 como peer **opcional** (`:113,132–133`); sua disponibilidade
na nova instalação não pode ser presumida a partir do node_modules do workspace.

O ADR0010§Instalação e escopo admite `mysql2@3.24.6` no desenvolvimento e nas
fixtures **Nest/exemplo**; não adiciona runtime/peer MySQL. O despacho024 proíbe
novo driver. Não interpretei isso unilateralmente como permissão para materializar
o driver na nova fixture postgres-js. Com `skipLibCheck:false`, essa diferença
afeta a composição instalada/tipos; não é uma ressalva cosmética.

**Delta mínimo para o coordenador reconciliar:** confirmar explicitamente que o
mesmo `mysql2@3.24.6` já autorizado pode integrar **somente devDependencies da
fixture `postgres-js-esm`**, como auxiliar dos imports de declarations RC.5, e sua
checagem de identidade no validator da lane. Sem runtime/peer MySQL no pacote,
conexão MySQL, outro pin/patch ou alteração da ausência pg/@typespg/Nest/postgres
nas demais lanes. Se o coordenador considerar essa extensão já coberta pela
autorização vigente, registrar essa interpretação antes da retomada basta; não há
necessidade técnica identificada de reabrir o pin Drizzle ou o ownership.

Não foi contornado o gap com supressão, ambient module, mudança de flags,
dependência do checkout, auto-install ou remoção de negativos. Nenhum manifest,
lock, validator, script, fixture anterior ou dependência física foi alterado.

### Hashes das declarations causais

| Arquivo relativo a `node_modules/drizzle-orm/` | SHA256 |
| --- | --- |
| `postgres-js/driver.d.ts` | `1b826d5c9bb15f9c838bea59019192c32ce1a1e85ba439c2313131f4d7c88ab6` |
| `column-builder.d.ts` | `be825c34499902897f20b67d5a0c93d2bd9001660e353dfeca24f70c110b3ec4` |
| `singlestore-core/index.d.ts` | `00abc0ae05f7ae98e4028ce5a29a266334864efc6af2a49e4da15be2a3f8d52d` |
| `singlestore-core/db.d.ts` | `dc4258b19d41cbc2b8a0650c6f8396c0f9d0d5c6334163468082e01ecd2a7635` |
| `singlestore/driver.d.ts` | `dea36fda5419b27976bb16f3517ee287d7bbc2d6cf0506c702651507b9bd62b0` |
| `singlestore/session.d.ts` | `c1a3ddb0ae534c79bc237da49938977217676beb27e66580d57045f184ea1699` |

## Observações da implementação parcial

Sete fontes novas seguem a API§3: barrel restrito, tipos query-only nativos,
captura/scopes privados existentes, WeakMap compartilhado com tombstone, gate
fail-fast, quarentena/close/stats e shutdown separado de end. Nada disso está
validado por execução. Não foram exportadas no manifest ainda.

Uma observação nativa relevante: `session.js:30–35` aguarda
`tx.setTransaction(config)` antes de chamar o callback fornecido. Para não deixar
esse await fora do observer de callback/drain, o rascunho invoca a root transaction
sem config e registra o callback gerido sincronamente, por Promise já observada;
aplica depois `nativeTx.setTransaction(options)` **dentro** desse callback e antes
do preflight. `pg-core/async/session.d.ts:41` confirma o método público instalado.
Nenhum segundo BEGIN/COMMIT/ROLLBACK é emitido pelo adapter. Essa escolha ainda
precisa de revisão e prova de falhas durante setup.

Os oito hashes físicos postgres/Drizzle do desenho§2 foram reconferidos iguais,
incluindo session.d.ts PATCHED022. Reutilizada a consulta grounded-docs da tarefa
do coordenador para postgres4.1.0 versionado; confrontados declarations/runtime
Drizzle1.0.0-rc.5 e postgres4.1.0 locais. Nenhuma chamada própria de docs ou alegação
de documentação rolling como prova runtime.

## ACs: autoria, não aceite

| AC | Autoria presente / pendência principal |
| --- | --- |
| 01 TYPE | Corpus source positivo/negativo novo; não compilado. Consumer próprio ausente. |
| 02 CAPTURE | Capture e contraprovas de descriptors; matriz de mutações/budgets incompleta. |
| 03 AUTH | Scopes reutilizados, denied/deferred-shutdown/reentry rascunhados; composição recurso→DB pendente. |
| 04 SETUP | ACK puro e resíduo real de dimensão omitted rascunhados; faults primeiro/segundo/último setter pendentes. |
| 05 DATA | Casos source A/B/A, CRUD/raw/relations/role e oracle contextual rascunhados; não executados. |
| 06 PREPARE | Placeholder/catalog true/false e reconnect rascunhados; prova wire/codec completa pendente. |
| 07 NESTED | Serial dois níveis e child rollback rascunhados; paralelos/orphans/drain transitivo incompletos. |
| 08 PRIMARY | Identidade/undefined/agregação em unidades e SQL swallowed/work error no corpus; faults nativos adicionais pendentes. |
| 09 FAULT | Disconnect durante work por Sql witness owned rascunhado; setup/COMMIT-deferred/timeout/cancel/rollback não cobertos ainda. |
| 10 UNKNOWN | `NOT_MEASURED`, nenhum experimento lost-ACK; não é caso executado/PASS nem pedido para dispensar gates. |
| 11 OWN | WeakMap e duplicata entre modos/pós-shutdown; demais variantes de factory/fault pendentes. |
| 12 GATE | Port tests para states/close/stats e cenário disconnect/drain; não executados. |
| 13 CONCURRENT | Mesmo Sql BUSY e witness independente rascunhados; não executados. |
| 14 SHUTDOWN | State tests, authorizer tardio e rejeição dentro de work; não executados. |
| 15 SEMANTICS | Diff dos quatro OIDs na construção rascunhado; leituras raw/schema de codecs pendentes. |
| 16 PACK | Não implementado; composição bloqueada pelo gap de escopo acima. |
| 17 CLEANUP | Ports e finally/end/stats no corpus; sem recurso real ou evidência executada. |
| 18 PG-SENTINEL | Não implementado. Não reaproveitado PASS023 como prova024. |

Ainda ausentes: helper instalado, três templates postgres-js-esm, deltas de
metadata/lock/exports/guards/descriptor, forwarding e lane nominal nos runners,
validator/contraprovas e sentinela instalada. Não encaminhar esse estado como
snapshot integrado pronto para gates; continuar a mesma autoria após reconciliação.
Não modificar expectativas com base em resultados futuros para ocultar esses gaps.

## Freeze parcial dos12 arquivos de código/testes novos

Agregado SHA256 `bc52e1112ed8a3deb54401993649e85d229805058f2475f2be71c02fa2f21bda`.
Algoritmo: ordenar paths relativos lexicalmente e hash UTF-8 da concatenação
`path + NUL + sha256(bytes) + LF`. Não inclui este doc nem a anotação na story.

| Path | SHA256 |
| --- | --- |
| `packages/tenancy/src/postgres-js/capture.ts` | `0442e495ad391011e55be7250798416e49c1e5900c6f3d6576013171ff49da8b` |
| `packages/tenancy/src/postgres-js/contracts.ts` | `b8da013237167ad5dc8a82e3212c736c6a82085cf58a4898a8318172cae4e165` |
| `packages/tenancy/src/postgres-js/errors.ts` | `0f7c4dc27d8488a8877c3146eaac900ad5c3ca0468bd4128dabe6923d1ab60b0` |
| `packages/tenancy/src/postgres-js/executor.ts` | `379d4606c6d85a2ac99515c4615d0c62105bea1018c8e3bc57acff941f53db5b` |
| `packages/tenancy/src/postgres-js/index.ts` | `b40ea5a85a0603f85d7f84a54920d70b9279330f1772eb29c948a9ffe0b26517` |
| `packages/tenancy/src/postgres-js/ownership.ts` | `2263ed84f4355192d31636e439b462948ee7cbed1256cab4b9f0a08056ef8c9d` |
| `packages/tenancy/src/postgres-js/transaction.ts` | `531fac2fc295b71172a66400161031ef8a772be7a67358f79897a4f12cd2be4f` |
| `packages/tenancy/tests/postgres-js-adapter.integration.ts` | `330938ea551be35f9cfd4cbaa5069875ec4248313eae4f1f3fd33af526690ca3` |
| `packages/tenancy/tests/postgres-js-adapter.test.ts` | `f5d81a1c6ea2d0ca90643e2b891ffb294107a190a52e5d45fab0f878a96e0c6a` |
| `packages/tenancy/tests/postgres-js-adapter.types.ts` | `9a4a7e344802577bb07f7e1bd23ce9910248c060589e2d2ff52d1418ee9a0bc7` |
| `packages/tenancy/tests/postgres-js-ownership.test.ts` | `d1856f5d7752b64accf145fe628c372fd76ac3279e14a5864dd79801847c8800` |
| `packages/tenancy/tests/support/postgres-js-adapter-cases.ts` | `d1b260f289c7d23ad2abe223f54fd8de215c1cdfafa4e0b8b20090da8e67ffa6` |

Core022 reconferido por hash: **21/21 iguais** a `022-core-closure.json`, zero
divergência. WIP preexistente não foi revertido/editado, salvo apêndice Dev permitido
na story024; nenhum patch aplicado aos compartilhados. Não foi produzido tgz,
receipt, freeze integrado, QA, commit, push, PR ou merge. Há uma execução de autoria
e uma descoberta estática nova de composição; não há repetição de produto, falha
de instrumentação ou subagente adicional.

## Remediação bounded F024-R1-01 — posterior ao freeze R1

**Motivo novo: finding real da QA024 R1**, não falha própria nem retrabalho de
prompt. Parecer `docs/qa/024-postgres-js-adapter-review-r1.md` lido integralmente:
lint native1, zero errors/dois warnings `no-unsafe-finally`; demais gates NOT_RUN.
Não rebatizar R1, seu freeze32, hashes ou evidências como resultados desta correção.
**Autoria de fix, não PASS, revisão própria ou aceite de F01.** F024-R1-02 permanece
fora desta missão para decisão do coordenador, sem waiver/probe/fechamento.

### Delta exclusivo de código

| Path | SHA256 no freeze R1 (histórico) | SHA256 após fix F01 |
| --- | --- | --- |
| `packages/tenancy/tests/support/postgres-js-adapter-cases.ts` | `74cfef23b83dd8f59c166d0e75683fd709da57a74bd98279331c0db540e38c0f` | `7324cdd67a7a9709b75e3f05e586d67be16d0a0c00a61382f4cdf453a5b0ea7e` |

Somente esse helper e este apêndice alterados nesta missão. Teste focal existente
`packages/tenancy/tests/postgres-js-adapter.test.ts` preservado em
`a78a459d3052f0596d0f0380a51dd7b193af2492adb16e70c384900d18331ace`;
nenhuma nova API pública, fake Sql ou seam no produto. Não há novo freeze integral
ou receipt. A tabela32 anterior e os21 arquivos de produto congelados permanecem
históricos/intocados; esta tabela é delta explícito, não atualização retroativa.

### Contrato observado por leitura, não execução

- Primário capturado em envelope `{ reason } | undefined`: envelope ausente difere
  de envelope presente contendo `undefined`. Nenhum teste de truthiness da razão.
- Transporte acumula todos os erros observados, sem sobrescrever o primeiro.
  Drop usa `Promise.allSettled` para observar todos os sockets da captura; drain de
  pending, close do listener e cada assertion de ausência são tentados com capturas
  independentes mesmo após rejeição anterior. A rejeição operacional esperada de
  pending não é reclassificada como falha de cleanup; seu settlement é aguardado.
- Um token privado interrompe o restante do corpus **fora** do finally do transporte;
  não é razão pública/SQL. Primário original e erros de cleanup passam separados
  ao teardown externo, sem inserir um aggregate de transporte no lugar do primário.
- Todos os Sqls registrados recebem tentativa de end e conferência de stats em
  capturas separadas: end rejeitado não pula stats nem o próximo Sql. Snapshot só
  entra em closedRoots se end fulfilled e stats0. Cleanup não confirmado não vira
  sucesso: `cleanupConfirmed` exige zero falhas e todos os snapshots confirmados.
- Decisão única após o finally externo: primário primeiro, secundários em ordem de
  coleta e deduplicação `Object.is`. Uma razão é relançada intacta; múltiplas razões
  distintas geram `AggregateError`. Sem lançar/retornar de nenhum dos dois finally
  apontados por F01, sem desligar regra, flags ou guards.

### Contraprovas de leitura especificadas — não testes executados/PASS

| Entrada adversa | Resultado exigido pelo fluxo autorado |
| --- | --- |
| Corpo lança `undefined`, cleanup saudável | Envelope presente; relançar exatamente `undefined`, não retornar relatório. |
| Corpo lança objeto P, cleanup saudável | Relançar P por identidade, inclusive P sendo AggregateError opaco. |
| Corpo lança P; transporte falha T; end falha E; stats falha S | T/E/S coletados; todos os passos e Sqls restantes tentados; aggregate `[P,T,E,S]`, sem aggregate intermediário substituir P. |
| Corpo lança `undefined`; cleanup lança C | Aggregate com `errors[0] === undefined`, C depois; presença não perdida. |
| Mesmo objeto P no corpo e repetido em cleanup | `Object.is` elimina duplicatas; relançar P intacto se única razão distinta. |
| Sem primário; primeiro drop rejeita e close/assertions também falham | Sem primário fabricado pelo token; secundários propagam após teardown de Sqls, nunca sucesso silencioso. |
| Um end rejeita e outro stats getter lança | Ambas razões coletadas, inclusive `undefined`; demais Sqls não são pulados. |
| Nenhuma falha | Preservar corpus/facts e formato do resultado; confirmação exige todos os closes/snapshots. |

Sem contraprova executável nova nesta missão: a captura permanece autocontida na
função serializada usada pelo installed worker; não foi criada dependência externa
que quebrasse sua materialização. A tabela explicita os caminhos adversos por
leitura, **não substitui execução independente**. Testes existentes não foram
executados nem declarados suficientes para aprovar o fix.

Execução única bounded: leitura do parecer/helper, consulta de memória, patch e
hashes somente. Nenhum compiler/lint/typecheck/test/build/SQL/probe/install/Docker,
recurso runtime/subagente/DevOps/commit/push/PR. Nenhum script, manifest, lock,
story, ledger, oldQA ou evidência alterado. Sem API externa nova; documentação
externa dispensada por lógica interna de propagação/cleanup, sem alteração de API.
Memória consultada: **sim**, consulta F024-R1-01 e contexto anterior reaproveitados;
parecer R1 atual é a evidência primária. Parada após fix delimitado, aguardando
coordenador reconciliar F02 e reunir novo freeze antes de outra QA.

## Remediação test-only F024-R1-02 — candidato posterior a F01

**Autoria PENDING de medição e QA2, sem PASS, waiver ou fechamento de F02.**
Motivo: nova aresta de prova do finding F024-R1-02, conforme ADR0015/emenda,
design024 §10/§12 e emenda da story024 lidos integralmente. QA R1 FAIL continua
histórica: lint1, demais gates NOT_RUN; não é renomeada nem substituída por código.
O freeze32/R1 e o delta F01 acima permanecem intactos como registros anteriores.

### File List / fronteiras do delta

Novos, privados de teste:
- `packages/tenancy/tests/support/postgres-js-wire-witness.ts` — gate incremental e
  transporte Node net owned, autocontidos para materialização explícita no worker.
- `packages/tenancy/tests/postgres-js-protocol.test.ts` — contraprovas sintéticas,
  sem Sql, ORM, socket/listener ou credenciais reais; destinos inválidos recusados
  antes de construir listener. Testes somente autorados, **não executados**.

Existentes alterados, exclusivamente na allowlist focal:
- `packages/tenancy/tests/support/postgres-js-adapter-cases.ts` — quatro witnesses,
  cinco pools adicionais, oracles nativos independentes,24 roots esperados; F01
  (envelopes de presença, dedupe Object.is, decisão fora de finally) preservado.
- `packages/tenancy/tests/postgres-js-adapter.integration.ts` — factories locais e
  falha de saída com mensagem fixa, sem imprimir erros brutos de driver.
- `packages/tenancy/tests/support/postgres-js-adapter-installed.ts` — materialização
  das duas funções de teste e factory explícita, decoder fechado do novo resultado.
- `packages/tenancy/tests/support/installed-consumer.ts` — fixture focal alpine186,
  hashes dos bytes helper/programa e binding do WORKER no índice retained existente.
- `packages/tenancy/tests/installed-consumer.integration.ts` — schema §12 independente,
  contagens/literais/ordem, metadata retained do programa e correlação de processo.
- `packages/tenancy/tests/package-content.test.ts` — positivos **sintéticos** de
  schema e mutações de four-witness facts, bytes encaminhados, outcome/oracle,
  primário undefined, secundário, eventos, recursos, cleanup e índice ausente.

Registro adicional: somente este apêndice em delivery024. Nenhum src/produção,
core21, harness, scripts, manifests/locks/deps/config, story/status/ledger, QA ou
evidência histórica editado. Sem criação de API de pacote, fake Sql, monkeypatch,
novo grant/role ou protocolo de produção. F01 baseline do helper antes desta missão:
`7324cdd67a7a9709b75e3f05e586d67be16d0a0c00a61382f4cdf453a5b0ea7e`.

### Provas autoradas para execução futura — exatamente quatro

| ID | Ação causal e oracle independente durante hold | Exigência posterior ao drop |
| --- | --- | --- |
| PJ04-WIRE-COMMIT-LOST-ACK | Marker904101, C/COMMIT completo retido antes de qualquer byte, oracle vê value literal persistido; public pending e rootB BUSY | Caller rejeita commit-unknown; stats0, PID novo/tenantB limpo, marker removido e baseline restaurada |
| PJ04-WIRE-ROOT-ROLLBACK-ERROR | Marker904102, Error sentinel, C/ROLLBACK retido; ausência **e INSERT mesmo PK concluído/rolled back por sentinel próprio**; public pending, QUARANTINING | Aggregate primário Object.is sentinel primeiro, secundário real distinto e dedup; stats0/reuse |
| PJ04-WIRE-ROOT-ROLLBACK-UNDEFINED | Marker904103 e throw undefined, mesmo oracle de conflito/rollback e retenção causal | Aggregate com índice0 presente contendo undefined; secundário distinto, sem falsa resolução |
| PJ04-WIRE-CHILD-RECOVERY | Marker904104 inserido pelo child, arm antes de throw; parent ainda aguarda child, C/ROLLBACK é do recovery; mesmo probe, root/child pending, BUSY | Parent captura child original e tenta sucesso; root deve rejeitar com sentinel primeiro e secundário distinto, sem neutralizar taint |

Antes de cada caso, oracle direto confirma IDs baselineA/B e marker ausente.
O oracle usa Sql.begin público/LOCAL autorizado, não o adapter, proxy ou receipt.
Depois de cada caso, PID diferente, dados/GUC tenantB e baseline são confrontados
com literais fechados, não com catálogo produzido pelo próprio candidato. Nenhum
teste aprendeu expectativa de uma execução ou alterou flags para obter resultado.

Eventos são emitidos nas ações/assertions reais em ordem local, não pré-preenchidos:
`armed → frame-held → oracle-confirmed → gate-denied → pair-dropped → api-rejected
→ stats-zero → next-tenant-clean → baseline-restored → witness-closed`.
Pending é conferido no hold e depois dos awaits de oracle e gate; o frame inteiro
ausente no canal de saída fornece causalidade, não um sleep. Apenas o pair armado
é destruído, sem razão artificial enviada ao driver, sem retry automático.

### Parser, privacidade, budgets e cleanup autorados

Framing backend `tag + Int32BE length` (length inclui4, exclui tag), mínimo4,
frame≤1MiB, payload C≤64, cstring final única. Somente igualdade binária com os
literais COMMIT/ROLLBACK; tags de auth/K/Z e payloads não alvo são opacos. C candidato
não encaminha nem header antes da decisão; target e suffix ficam retidos, backend
pausado. Frontend é forwarding cego com backpressure, sem parser de startup/SQL.
Filas≤256KiB/direção/pair,4096frames/pair,2pairs live/4aceitos; destino somente
loopback numérico/porta do endpoint owned, sem receber user/password no witness.

Contraprovas autoradas: splits em todas as fronteiras,1byte/coalescido/prefix/C+Z,
C não alvo, canary em payload opaco, min/max/negative length, C>64/cstring inválido,
EOF parcial, limite de filas/frames/suffix, backpressure/drain, arm duplicado/closed,
watchdog terminal pelo port puro expire, close idempotente e destino inválido.
Canaries são sintéticos. Nenhum buffer/payload/endpoint ou erro bruto é gravado
como evidência; snapshots só contêm contadores/estado. O índice do worker retém
SHA256 de helper/programa e commandOrdinal/artifact, não tráfego.

Watchdogs fixos: cenário12000ms, hold4000ms, oracle2000ms, gate1000ms, close/drain
owned4000ms; roots novos connect/queue3s/query20s e statement/lock4000/2000ms;
oracle1500/500ms. Timers não são sincronização de sucesso e são cancelados.
Cleanup tenta fechar o transporte, observar/drenar running/contender/reuse,
shutdown e restore do commit marker separadamente; o finally externo tenta end
e stats de **todos** os24 Sqls. Falha/timeout conserva primário inclusive undefined,
adiciona secundários dedup e impede retorno de sucesso. Handles/drain arbitrários
continuam sem garantia universal; o supervisor vigente deve confirmar grupos e
recursos ausentes na futura execução. Nenhum recurso foi criado nesta autoria.

### Estado e risco que não foram ocultados

- `lostAck: COMMIT_ACK_LOSS_MEASURED` existe **apenas como saída futura condicionada**
  a todos os asserts dos quatro casos,24 roots e cleanup. Não há resultado medido
  nesta missão; status autoral **PENDING**. R1/NOT_MEASURED permanece histórico.
- `individualLifecycleAcks: NOT_EXPOSED` continua verdadeiro sobre a API; outcome
  COMMITTED pelo oracle não torna o resultado do caller um sucesso ou rollback certo.
  Não há suporte global a todas as janelas ACK loss, durabilidade ou failover.
- A aresta child foi confrontada por leitura com transaction.ts:106–161 e runtime
  postgres4.1.0/DrizzleRC.5. Não se confirmou por leitura uma incompatibilidade
  determinística que autorizasse parar como finding de produção. O assert mantém
  sentinel primeiro; se QA observar a precedência incorreta, devolver finding e
  reabrir produção focalmente, **não** editar src ou aceitar qualquer ordem aqui.
- Schemas mantêm exatamente quatro entradas fechadas, sem extras/duplicatas;
  14 negativos instalados e demais casos/expectativas existentes preservados.
  Artefato/worker novos e bytes/helper do índice exigem validação pela QA futura.

### Execução e reaproveitamento

Uma execução de **remediação de finding F02**, sem replay B3/produto/gates ou
subagente. Leituras/patch/hash apenas; sem Node probe, compiler, lint, typecheck,
tooling, testes, build, SQL, install, Docker, serviços ou recursos. Sem DevOps,
commit/push/PR/publicação; sem revisão/aceite próprio. Memória consultada: **sim**,
contexto do coordenador e queryF02; nenhum handoff de outra frente consumido.

Docs reaproveitadas do coordenador nesta tarefa via grounded-docs: PostgreSQL18
protocol-message-formats/protocol-flow, README postgres4.1.0 versionado e Node net.
Leitura nativa confrontou postgres4.1.0 index/pool/connection/query e DrizzleRC.5
session. Nenhuma API privada foi chamada nem dependência alterada. Isso não mede
Node26.13.0/PG18.6 nem substitui QA. Falha própria de instrumentação identificada
por leitura no validator anterior: `report.retained` corrigido para o campo real
`retainedArtifacts`; sem executar produto para descobrir/reparar a análise. Ajustes
de anotação/captura durante autoria também foram estáticos, sem novo finding de
produto ou retrabalho de prompt.

## Manifest novo candidato F02 — 34 inputs, não substitui R1

Agregado atual SHA256
`a2372178fd969d39e3ed1e610ea5204f289a6b3ac0a0151505ac537f8162632f`.
Mesmo algoritmo UTF-8 `path + NUL + sha256(bytes) + LF`, paths ordenados. Os32
inputs originais mais os dois arquivos novos; este delivery e os docs de contrato
do coordenador não entram no agregado para evitar autorreferência/confundir autoria.
O freeze integral da QA2 deve incluir também essas entradas documentais pertinentes.

| Path | SHA256 atual |
| --- | --- |
| `README.md` | `d7ec4441c0c9f7e0ada08afa48850003c20e0908e9c39a9814265764589877a5` |
| `docs/architecture.md` | `af3f415fd1cd1ff945321412f0d002a2a4f9767fc4f4176d569509a1de5aa62c` |
| `docs/compatibility.md` | `2762b214d729429df90355cd5616873fad052fe6e7dccc8b779c7f9fa77c1cc9` |
| `docs/security.md` | `59ab65cd12703bf96cdf5b0b08c787599eb49b9bb26d1edc7ad6b3fa91831bbe` |
| `fixtures/consumers/core-only/src/main.ts` | `ff41d00287f4485bb4a0c6f7dd47275e9bcebb389490152ad611cb2eb1219ec0` |
| `fixtures/consumers/postgres-js-esm/package.json` | `5a988439f8cf1013e2e8d977e1c5bf9e45e17db41e153dbf3097deba9f90c745` |
| `fixtures/consumers/postgres-js-esm/src/main.ts` | `561654dc0c2aef81af5eda7f16df82793d768ecdd2d255b9d678f3a4e844f032` |
| `fixtures/consumers/postgres-js-esm/tsconfig.json` | `b1d88a2a07237ca63deb9d622ce84bcb68df6bdd77c934f01d3438d2327fbc17` |
| `package-lock.json` | `a1591903d6dbea44de470a59ee9f2d35a4b45e2067351e53d0bfb369fe925ccf` |
| `package.json` | `ff8c25a190561f426f3af787c0dda062a2fae01984fd3e26c73049f7e0aea2bc` |
| `packages/tenancy/package.json` | `3958ad1c4360c114aea441e8208a240673fdf76b9bbc48d0d84cbd682a4ea7a5` |
| `packages/tenancy/scripts/checked-tooling.test.mjs` | `1a292df0d60ba95587c2d93bfdaec47d4a7450b970c98b8869c4a2c123654ebe` |
| `packages/tenancy/scripts/compile-checked.mjs` | `9c31a39314a34176db6497b9f08b9ed9a068400b6d025d19d05d3d501e5c8918` |
| `packages/tenancy/scripts/run-consumer.mjs` | `6d0328f2e9928f01fdab9ccb68a86ab4e97894eaa3b174afa26d31cb2777be42` |
| `packages/tenancy/scripts/run-tests.mjs` | `8fc2edd578db851bea0c5690128bb0678df3800bebd40b757c430e71bcc0e7fb` |
| `packages/tenancy/src/postgres-js/capture.ts` | `0442e495ad391011e55be7250798416e49c1e5900c6f3d6576013171ff49da8b` |
| `packages/tenancy/src/postgres-js/contracts.ts` | `b8da013237167ad5dc8a82e3212c736c6a82085cf58a4898a8318172cae4e165` |
| `packages/tenancy/src/postgres-js/errors.ts` | `0f7c4dc27d8488a8877c3146eaac900ad5c3ca0468bd4128dabe6923d1ab60b0` |
| `packages/tenancy/src/postgres-js/executor.ts` | `189012884d8ffdab281fbed29cfbe9106b235d7f96445b7e958db3f74ddd50e9` |
| `packages/tenancy/src/postgres-js/index.ts` | `b40ea5a85a0603f85d7f84a54920d70b9279330f1772eb29c948a9ffe0b26517` |
| `packages/tenancy/src/postgres-js/ownership.ts` | `2263ed84f4355192d31636e439b462948ee7cbed1256cab4b9f0a08056ef8c9d` |
| `packages/tenancy/src/postgres-js/transaction.ts` | `e48fa55d2f6dfb083e36bb121061ca8295dfaa959569fb6a1fe1cef833914584` |
| `packages/tenancy/tests/installed-consumer.integration.ts` | `649b32933b74d678c6b96e881364a5ea0e97e56cc1c632800d695c5bbda1445a` |
| `packages/tenancy/tests/package-content.test.ts` | `4ea0da91ad43c3b53e1ecee7a7727b48c4babd7a636ad9c167b36628f611aa12` |
| `packages/tenancy/tests/postgres-js-adapter.integration.ts` | `0fce1185003f1af2a94596ff97294a24a6f6d2c669cd03538d1c313590204526` |
| `packages/tenancy/tests/postgres-js-adapter.test.ts` | `a78a459d3052f0596d0f0380a51dd7b193af2492adb16e70c384900d18331ace` |
| `packages/tenancy/tests/postgres-js-adapter.types.ts` | `31285a0ca9476c9853fa24e7efa34d896165bda9bd9ed5fde6cf56bd67b9e65a` |
| `packages/tenancy/tests/postgres-js-ownership.test.ts` | `c55e1b37235a1c5a9dd5aff8423534d9c90794953edeaf648c24e4f8c5db472a` |
| `packages/tenancy/tests/postgres-js-protocol.test.ts` | `63bbf9d71c869fa0fb5207179f51e380379e51a7192701d4d25e9ebc58473b53` |
| `packages/tenancy/tests/support/installed-consumer.ts` | `86857494023c10441e9fc1491376e24931be2db1de34060bc716b90c2f17e9c3` |
| `packages/tenancy/tests/support/postgres-js-adapter-cases.ts` | `882957f687009a06bde2fb407cbcb42f8b62194c98331e62c8973917fe53be5a` |
| `packages/tenancy/tests/support/postgres-js-adapter-installed.ts` | `ff802710855fde2133c1839bddcca367104d417c71bfffcabad3db949f3d1e1e` |
| `packages/tenancy/tests/support/postgres-js-wire-witness.ts` | `376efd574313e2ee4482503c9bdbb3ace4114c4b7de15a31f750866a9123cb0f` |
| `packages/tenancy/tests/support/supported-subpaths.ts` | `4cb4fb2c4aa857d1e58cff0bbd266a4f221015385ba6a0bcefa0d3e3b3ebe93f` |

Conferência estática: core022 **21/21 iguais**, sete fontes postgres-js iguais ao
freezeR1; deltas dos32 somente os seis arquivos admitidos, mais dois novos.
Sem blocker causal novo confirmado por leitura; runtime/gates/contraprovas seguem
PENDING. Parada no snapshot autorado para QA2, sem executar revisão própria.

## Remediação bounded F024-R2-01 — candidato R3, anterior à QA3

**Autoria PENDING de validação independente, não PASS nem garantia de remoção dos
145 diagnósticos.** Motivo novo: finding F024-R2-01. Uma execução Dev em lote, sem
repetir gates ou redescobrir B3/paridade. QA R2 foi lida integralmente, SHA256
`3040d1fdca027d470cb072601bf1d75c4ff4b28b99a9fdedea0815cce3d89ea1`:
lint native0/typecheck native1,145 diagnósticos em quatro paths; demais gates NOT_RUN,
quatro witnesses **NOT_MEASURED**. F01/lint validado pela R2 não é prova de runtime.
R1/32, delta F01, F02/34 e R2/evidências continuam históricos imutáveis.

Brutos reutilizados, somente leitura em `docs/qa/evidence/024-postgres-js-adapter/r2/`:
- `typecheck-analysis.json`, SHA256 `e1d3c67c8c914c1e943a6985588e231d6f571b05ed974be0113a764ea70404fb`;
- `typecheck.stdout.log`, SHA256 `9a0e59023ac1c251f4a625d7ed444d52ea7ec07701603d315b92d503233365ed`;
- `typecheck.stderr.log`, SHA256 `56dfaf726f38d554542a19e14bc4c75ac1b89bbcb4e606933c09fd171b93b3ea`.
O conjunto de145 veio da execução QA existente; nenhum compiler adicional para
descobrir expectativas ou medir esta remediação.

### File List e alterações delimitadas

| Arquivo sob `packages/tenancy/` | Remediação autorada / obrigação preservada |
| --- | --- |
| `tests/support/postgres-js-adapter-cases.ts` | Binding local `assert: typeof import('node:assert/strict')` recebe o default real do mesmo import dinâmico. Anotação explícita sound para os133 TS2775 e narrowing nos pontos late.pending, address e outcome.reason; nenhum assert/expected removido. Continua autocontido para toString, com anotação apagável e sem dependência lexical runtime nova. Não foram adicionados casts/supressões. |
| `tests/package-content.test.ts` | Dois call sites inválidos passam a usar `members(metadata)`, `authority(content)` e `inspect(content, expected)`. O helper real usa gzip via archive e contexto `{authority,npmPackRecord}` coerente; não trata metadata como optionalPaths nem TAR cru como tgz. Os seis negativos de peers/mysql2/Drizzle continuam exigindo rejeição pelo inspector real, inclusive com authority consistente com a metadata adversa. |
| `tests/support/installed-consumer.ts` | Removida a chamada inexistente de três argumentos. O restorer legado de dois argumentos permanece intocado e pinado a contracts.types.ts (hash6a0…), portanto não serve à nova fixture. Restore local024 valida source capturado contra o pin561654… independente, confere parents, grava fonte original e exige hash físico pós-write igual ao preimage. Primário e falha de restore são capturados separadamente; throwInstalledFailures decide fora do finally, preservando identidade inclusive undefined e dedupe Object.is. |
| `tests/support/postgres-js-wire-witness.ts` | Guards Buffer.isBuffer nos listeners frontend/backend: string ou outro valor não Buffer falha fechado por mensagem/estado já existentes, sem setEncoding, conversão, Buffer falso, cast ou log de bytes. Gate só recebe Buffer realmente estreitado; framing, held bytes0, backpressure e budgets não alterados. |

Além dos quatro arquivos, somente este apêndice/manifest no delivery. Nenhuma
produção/core21, API de pacote, schema/oracle esperado, negativo de tipos, script,
manifest/lock/dependência/config/flag alterado. Strict/EOPT/skipLibCheck:false e pins
permanecem. Os quatro witnesses source/installed, causalidade/eventos, primário
undefined/precedência child, oracle de conflito e cleanup continuam obrigatórios.
Não foi criado outro arquivo ou ampliada a allowlist.

O ajuste de restore não relaxa o guard legado: separa corretamente as duas fontes
pinadas. Falha do corpo, incluindo throw undefined, não é mascarada por restore;
falha de restore isolada também deve propagar. Essa é leitura do fluxo autorado,
não execução/contraprova nova ou aprovação do cleanup. A anotação assert restaura
a capacidade de narrowing exigida por TypeScript, não simula verificação runtime.
Novos diagnósticos eventualmente revelados só podem ser avaliados pela QA futura.

### Execução, documentação e parada

Uma remediação motivada por **finding real F024-R2-01**, não repetição de produto ou
retrabalho de prompt. Erros anteriores de autoria/instrumentação dos helpers são
os apontados pela QA; nenhuma nova falha de coleta, parser ou patch nesta missão.
Nenhum compiler/lint/typecheck/tooling/test/build/probe/install/npmci/SQL/Docker,
serviço, recurso, subagente, DevOps, commit/push/PR ou revisão própria executado.
Zero recursos runtime novos, sem limpeza sobre recursos alheios. Story/status,
ledger, oldQA/evidências e todas as tabelas históricas preservados.

Memória consultada: **sim**, resumo briefing/query do coordenador Nortrez/rls-drizzle
e query F024-R2-01 reutilizados, sem consumir handoff antigo ou outra frente.
ADR0015/emenda, design024§12, story/emenda e delivery atuais relidos. Documentação
reutilizada: Node net, README postgres4.1.0 versionado e PostgreSQL18 formats/flow
já consultados via grounded-docs pelo coordenador; tipos/contratos locais reais
do inspector/restorer confrontados por leitura. Sem alteração pretendida de API
externa nem nova alegação de suporte. Não houve consulta externa nova necessária
para as anotações/guard de tipo e reconciliação de helpers internos.

Core022 conferido por hash **21/21 iguais**, sete fontes postgres-js iguais ao
freeze anterior. Sem blocker causal adicional identificado que exija outro path.
Parada após bounded fix e manifest R3 abaixo; QA independente deverá executar um
conjunto no código novo. Não declarar F024-R2-01 encerrado, F02 medido ou story Done.

## Manifest candidato R3 — 34 inputs após F024-R2-01, não altera F02/R2

Agregado SHA256 atual:
`de2cb41b1cc443bf04ce89a93aefffbff56ee1932dc2380642ef52c27aff0390`.
Algoritmo: paths relativos únicos ordenados lexicalmente, SHA256 dos bytes de cada
arquivo, hash UTF-8 da concatenação `path + NUL + sha256 + LF`. Mesmo conjunto34
do candidato F02, com alterações somente nos quatro arquivos autorizados. Este
delivery fica fora do agregado para evitar autorreferência; o freeze integral da
QA deve incluir também os documentos pertinentes. Não é receipt, tgz ou resultado
de gate e não substitui os agregados históricos32/R1 e34/F02-R2 acima.

| Path | SHA256 candidato R3 |
| --- | --- |
| `README.md` | `d7ec4441c0c9f7e0ada08afa48850003c20e0908e9c39a9814265764589877a5` |
| `docs/architecture.md` | `af3f415fd1cd1ff945321412f0d002a2a4f9767fc4f4176d569509a1de5aa62c` |
| `docs/compatibility.md` | `2762b214d729429df90355cd5616873fad052fe6e7dccc8b779c7f9fa77c1cc9` |
| `docs/security.md` | `59ab65cd12703bf96cdf5b0b08c787599eb49b9bb26d1edc7ad6b3fa91831bbe` |
| `fixtures/consumers/core-only/src/main.ts` | `ff41d00287f4485bb4a0c6f7dd47275e9bcebb389490152ad611cb2eb1219ec0` |
| `fixtures/consumers/postgres-js-esm/package.json` | `5a988439f8cf1013e2e8d977e1c5bf9e45e17db41e153dbf3097deba9f90c745` |
| `fixtures/consumers/postgres-js-esm/src/main.ts` | `561654dc0c2aef81af5eda7f16df82793d768ecdd2d255b9d678f3a4e844f032` |
| `fixtures/consumers/postgres-js-esm/tsconfig.json` | `b1d88a2a07237ca63deb9d622ce84bcb68df6bdd77c934f01d3438d2327fbc17` |
| `package-lock.json` | `a1591903d6dbea44de470a59ee9f2d35a4b45e2067351e53d0bfb369fe925ccf` |
| `package.json` | `ff8c25a190561f426f3af787c0dda062a2fae01984fd3e26c73049f7e0aea2bc` |
| `packages/tenancy/package.json` | `3958ad1c4360c114aea441e8208a240673fdf76b9bbc48d0d84cbd682a4ea7a5` |
| `packages/tenancy/scripts/checked-tooling.test.mjs` | `1a292df0d60ba95587c2d93bfdaec47d4a7450b970c98b8869c4a2c123654ebe` |
| `packages/tenancy/scripts/compile-checked.mjs` | `9c31a39314a34176db6497b9f08b9ed9a068400b6d025d19d05d3d501e5c8918` |
| `packages/tenancy/scripts/run-consumer.mjs` | `6d0328f2e9928f01fdab9ccb68a86ab4e97894eaa3b174afa26d31cb2777be42` |
| `packages/tenancy/scripts/run-tests.mjs` | `8fc2edd578db851bea0c5690128bb0678df3800bebd40b757c430e71bcc0e7fb` |
| `packages/tenancy/src/postgres-js/capture.ts` | `0442e495ad391011e55be7250798416e49c1e5900c6f3d6576013171ff49da8b` |
| `packages/tenancy/src/postgres-js/contracts.ts` | `b8da013237167ad5dc8a82e3212c736c6a82085cf58a4898a8318172cae4e165` |
| `packages/tenancy/src/postgres-js/errors.ts` | `0f7c4dc27d8488a8877c3146eaac900ad5c3ca0468bd4128dabe6923d1ab60b0` |
| `packages/tenancy/src/postgres-js/executor.ts` | `189012884d8ffdab281fbed29cfbe9106b235d7f96445b7e958db3f74ddd50e9` |
| `packages/tenancy/src/postgres-js/index.ts` | `b40ea5a85a0603f85d7f84a54920d70b9279330f1772eb29c948a9ffe0b26517` |
| `packages/tenancy/src/postgres-js/ownership.ts` | `2263ed84f4355192d31636e439b462948ee7cbed1256cab4b9f0a08056ef8c9d` |
| `packages/tenancy/src/postgres-js/transaction.ts` | `e48fa55d2f6dfb083e36bb121061ca8295dfaa959569fb6a1fe1cef833914584` |
| `packages/tenancy/tests/installed-consumer.integration.ts` | `649b32933b74d678c6b96e881364a5ea0e97e56cc1c632800d695c5bbda1445a` |
| `packages/tenancy/tests/package-content.test.ts` | `921287cd5e344cc0b89a2d06781bd97cfec4595c3fcd1c065c8d14ef7a3fe8a8` |
| `packages/tenancy/tests/postgres-js-adapter.integration.ts` | `0fce1185003f1af2a94596ff97294a24a6f6d2c669cd03538d1c313590204526` |
| `packages/tenancy/tests/postgres-js-adapter.test.ts` | `a78a459d3052f0596d0f0380a51dd7b193af2492adb16e70c384900d18331ace` |
| `packages/tenancy/tests/postgres-js-adapter.types.ts` | `31285a0ca9476c9853fa24e7efa34d896165bda9bd9ed5fde6cf56bd67b9e65a` |
| `packages/tenancy/tests/postgres-js-ownership.test.ts` | `c55e1b37235a1c5a9dd5aff8423534d9c90794953edeaf648c24e4f8c5db472a` |
| `packages/tenancy/tests/postgres-js-protocol.test.ts` | `63bbf9d71c869fa0fb5207179f51e380379e51a7192701d4d25e9ebc58473b53` |
| `packages/tenancy/tests/support/installed-consumer.ts` | `e7b4e95fd697a52b6451b7e42ba35cb68b8c57dab6a761735203e09f8a2e1178` |
| `packages/tenancy/tests/support/postgres-js-adapter-cases.ts` | `13b6c96768403dd6f2b387a0b0d4f9c62fe7aa5145be0608e4f9000459140186` |
| `packages/tenancy/tests/support/postgres-js-adapter-installed.ts` | `ff802710855fde2133c1839bddcca367104d417c71bfffcabad3db949f3d1e1e` |
| `packages/tenancy/tests/support/postgres-js-wire-witness.ts` | `726029fd79420b238eebf8f947a671602bf7cd1d6f89de4a0a03dc9c1551d48e` |
| `packages/tenancy/tests/support/supported-subpaths.ts` | `4cb4fb2c4aa857d1e58cff0bbd266a4f221015385ba6a0bcefa0d3e3b3ebe93f` |

Nota final de instrumentação: o cálculo inicial do hash do prefixo documental
acrescentou um LF, produzindo um digest de bytes diferentes. Corrigido somente o
leitor para bytes originais, sem replay de produto/gates: prefixo anterior a esta
remediação preservado exatamente em SHA256
`8d42883494221f007d1b5e5356ed18ffe0348160154c3462b2abc1c78ca36877`.
É falha própria de coleta estática, não finding de produto, drift ou retrabalho
de prompt; complementa a contagem de instrumentação desta missão acima.

## Remediação bounded F024-R3-01 — autoria para QA4

**PENDING de execução e QA independente; não PASS.** Motivo novo: finding
F024-R3-01. Parecer R3 e raws `units-analysis.json`/`unit-finding-analysis.json`
lidos integralmente; story024/design§12/delivery confrontados por leitura.
R3 comprovou lint/typecheck/tooling native0 e resolução dos145 diagnósticos R2;
units native1,2190/2219,29 failures com mesma causa na construção do positivo
fullReportFixture→negativeLocals. Não se reinvestigou R2/B3/paridade/ownership.
Build, SQL, instalação e quatro witnesses reais024 não executados na R3;
F02 permanece **OPEN/NOT_MEASURED**. Evidências R3/76 e cleanup são históricos.

### File List e contrato preservado

- `packages/tenancy/tests/installed-consumer.integration.ts`: discriminante privado
  fechado `'contracts' | 'postgres-js024'`, default legacy. Somente PJ04-INSTALLED
  passa024 em removed/repaired. Igualdade exata com `consumer/src/main.ts` nessa
  seleção; legacy enumera os labels conhecidos `consumer/contracts.types.ts`
  (fixture sintética existente) e `consumer/src/contracts.types.ts` (compiler).
  Sem prefixo amplo, path arbitrário de report ou descoberta de expected por output.
  Outros diagnósticos continuam exigindo igualdade com baseline. Checks existentes
  dos14 IDs/codes/linhas/colunas, hash da fonte/restauração, processos e ordinais,
 23 negativos legacy e11 contextuais não foram removidos nem relaxados.
- `packages/tenancy/tests/package-content.test.ts`: um teste focal autorado valida
  primeiro o report completo e o case024 positivo pelos helpers reais. Para ambos
  removed/repaired024, exige rejeição de substituição por contracts legados,
  unknown consumer, outro main e dependency; também de um diagnóstico estrangeiro
  extra mantendo os14 legítimos. Contraprova adicional de hash de fonte falso.
  Legacy aceita ambos os labels contracts conhecidos e rejeita main024, unknown,
  outro contracts e dependency em cada conjunto23/11 e modo removed/repaired,
  tanto substituição quanto diagnóstico extra. Baseline e comandos não mutados.
- Este delivery: somente append de registro e manifest R4, sem alterar história.

Contraprovas **somente autoradas, NÃO EXECUTADAS/NÃO PASS**; não provam SQL nem os
quatro witnesses. Nenhum cast/any/supressão/waiver, flag, pin, dependência, produção,
core, auth/RLS, runtime ou witness alterado. Não houve necessidade de outro path.

### Execuções e parada

Uma execução Dev bounded por **finding F024-R3-01**, não repetição de gate.
Somente leitura/grep/patch e cálculo estático de hashes. Zero compiler/lint/
typecheck/tooling/test/build/SQL/probe/install/npmci/Docker/recursos/subagentes;
sem commit/push/PR ou aprovação própria. Nenhuma nova falha de instrumentação
identificada; nenhuma repetição por falha própria ou retrabalho de prompt.
Core21 conferido por hash sem drift e produção7 igual ao R3; conjunto34 mudou
somente nos dois paths autorizados. Story/status/ledger/QA/evidências preservados.
Prefixo documental anterior a este append: SHA256
`987d04d151d888f7aac8992b31c548cceb52206eed090403ab03f767c8c68949`.

Memória consultada: **sim**, query F024-R3-01 e contexto briefing/query/observações
QA do coordenador Nortrez/rls-drizzle reaproveitados, sem consumir handoff antigo.
Documentação externa dispensada: lógica interna de locality e contraprovas sem
alteração de API externa. Consultas anteriores Node/postgres4.1.0/PG18 não precisaram
ser repetidas. Sem blocker causal adicional confirmado; parada no código novo e
manifest candidato abaixo para **QA4 independente**, sem fechar finding/story/F02.

## Manifest candidato R4 — 34 inputs após F024-R3-01

Agregado SHA256: `be9dd2ce28b83c0c21e74d456ea2cd8cc0fd9e94820e91e3ef227a8cc6943541`.
Algoritmo: SHA256 UTF-8 da concatenação dos paths relativos únicos ordenados
lexicalmente: `path + NUL + sha256(bytes do arquivo) + LF`. Mesmo conjunto34 R3;
delivery fora do agregado para evitar autorreferência. Não é receipt nem PASS.
Histórico R3 `de2cb41b1cc443bf04ce89a93aefffbff56ee1932dc2380642ef52c27aff0390`
e manifests R1/R2 anteriores permanecem imutáveis.

| Path | SHA256 candidato R4 |
| --- | --- |
| `README.md` | `d7ec4441c0c9f7e0ada08afa48850003c20e0908e9c39a9814265764589877a5` |
| `docs/architecture.md` | `af3f415fd1cd1ff945321412f0d002a2a4f9767fc4f4176d569509a1de5aa62c` |
| `docs/compatibility.md` | `2762b214d729429df90355cd5616873fad052fe6e7dccc8b779c7f9fa77c1cc9` |
| `docs/security.md` | `59ab65cd12703bf96cdf5b0b08c787599eb49b9bb26d1edc7ad6b3fa91831bbe` |
| `fixtures/consumers/core-only/src/main.ts` | `ff41d00287f4485bb4a0c6f7dd47275e9bcebb389490152ad611cb2eb1219ec0` |
| `fixtures/consumers/postgres-js-esm/package.json` | `5a988439f8cf1013e2e8d977e1c5bf9e45e17db41e153dbf3097deba9f90c745` |
| `fixtures/consumers/postgres-js-esm/src/main.ts` | `561654dc0c2aef81af5eda7f16df82793d768ecdd2d255b9d678f3a4e844f032` |
| `fixtures/consumers/postgres-js-esm/tsconfig.json` | `b1d88a2a07237ca63deb9d622ce84bcb68df6bdd77c934f01d3438d2327fbc17` |
| `package-lock.json` | `a1591903d6dbea44de470a59ee9f2d35a4b45e2067351e53d0bfb369fe925ccf` |
| `package.json` | `ff8c25a190561f426f3af787c0dda062a2fae01984fd3e26c73049f7e0aea2bc` |
| `packages/tenancy/package.json` | `3958ad1c4360c114aea441e8208a240673fdf76b9bbc48d0d84cbd682a4ea7a5` |
| `packages/tenancy/scripts/checked-tooling.test.mjs` | `1a292df0d60ba95587c2d93bfdaec47d4a7450b970c98b8869c4a2c123654ebe` |
| `packages/tenancy/scripts/compile-checked.mjs` | `9c31a39314a34176db6497b9f08b9ed9a068400b6d025d19d05d3d501e5c8918` |
| `packages/tenancy/scripts/run-consumer.mjs` | `6d0328f2e9928f01fdab9ccb68a86ab4e97894eaa3b174afa26d31cb2777be42` |
| `packages/tenancy/scripts/run-tests.mjs` | `8fc2edd578db851bea0c5690128bb0678df3800bebd40b757c430e71bcc0e7fb` |
| `packages/tenancy/src/postgres-js/capture.ts` | `0442e495ad391011e55be7250798416e49c1e5900c6f3d6576013171ff49da8b` |
| `packages/tenancy/src/postgres-js/contracts.ts` | `b8da013237167ad5dc8a82e3212c736c6a82085cf58a4898a8318172cae4e165` |
| `packages/tenancy/src/postgres-js/errors.ts` | `0f7c4dc27d8488a8877c3146eaac900ad5c3ca0468bd4128dabe6923d1ab60b0` |
| `packages/tenancy/src/postgres-js/executor.ts` | `189012884d8ffdab281fbed29cfbe9106b235d7f96445b7e958db3f74ddd50e9` |
| `packages/tenancy/src/postgres-js/index.ts` | `b40ea5a85a0603f85d7f84a54920d70b9279330f1772eb29c948a9ffe0b26517` |
| `packages/tenancy/src/postgres-js/ownership.ts` | `2263ed84f4355192d31636e439b462948ee7cbed1256cab4b9f0a08056ef8c9d` |
| `packages/tenancy/src/postgres-js/transaction.ts` | `e48fa55d2f6dfb083e36bb121061ca8295dfaa959569fb6a1fe1cef833914584` |
| `packages/tenancy/tests/installed-consumer.integration.ts` | `119822a834c141e1d30ae4f47b7e947bdb848e7dd4878edca160c8854f8d0e9c` |
| `packages/tenancy/tests/package-content.test.ts` | `736b76f4a875f1585ef57405fdc36c9aa7f6db8304eb611651c02ac3fb6c5856` |
| `packages/tenancy/tests/postgres-js-adapter.integration.ts` | `0fce1185003f1af2a94596ff97294a24a6f6d2c669cd03538d1c313590204526` |
| `packages/tenancy/tests/postgres-js-adapter.test.ts` | `a78a459d3052f0596d0f0380a51dd7b193af2492adb16e70c384900d18331ace` |
| `packages/tenancy/tests/postgres-js-adapter.types.ts` | `31285a0ca9476c9853fa24e7efa34d896165bda9bd9ed5fde6cf56bd67b9e65a` |
| `packages/tenancy/tests/postgres-js-ownership.test.ts` | `c55e1b37235a1c5a9dd5aff8423534d9c90794953edeaf648c24e4f8c5db472a` |
| `packages/tenancy/tests/postgres-js-protocol.test.ts` | `63bbf9d71c869fa0fb5207179f51e380379e51a7192701d4d25e9ebc58473b53` |
| `packages/tenancy/tests/support/installed-consumer.ts` | `e7b4e95fd697a52b6451b7e42ba35cb68b8c57dab6a761735203e09f8a2e1178` |
| `packages/tenancy/tests/support/postgres-js-adapter-cases.ts` | `13b6c96768403dd6f2b387a0b0d4f9c62fe7aa5145be0608e4f9000459140186` |
| `packages/tenancy/tests/support/postgres-js-adapter-installed.ts` | `ff802710855fde2133c1839bddcca367104d417c71bfffcabad3db949f3d1e1e` |
| `packages/tenancy/tests/support/postgres-js-wire-witness.ts` | `726029fd79420b238eebf8f947a671602bf7cd1d6f89de4a0a03dc9c1551d48e` |
| `packages/tenancy/tests/support/supported-subpaths.ts` | `4cb4fb2c4aa857d1e58cff0bbd266a4f221015385ba6a0bcefa0d3e3b3ebe93f` |

## Remediação bounded F024-R4-01 — autoria para QA5

**PENDING de execução e QA independente, NÃO PASS.** Novo motivo: F024-R4-01.
R4 lida integralmente; unit-finding-analysis/units-analysis e trecho nativo da
falha em units.stdout.log/stderr reutilizados sem replay. R4 lint/typecheck/
tooling0, units2219/2220 native1; locality F024-R3-01 resolvido com contraprovas
executadas. Contradição stdout:text/LF obrigatório no positivo retained022; não é
regressão medida da fundação022 nem falha provada do patch. Build/SQL/install/
quatro witnesses reais não executados; F02 **OPEN/NOT_MEASURED**. Evidências73 e
cleanup R4 preservados, sem promover unidades a prova instalada/SQL.

### File List, limite e inspeção bounded

- `packages/tenancy/tests/installed-consumer.integration.ts`: somente stdout de
  checkRetainedPostgresJsPatch024 troca `text` por Check local receiptStdout.
  `text` global intacto. Teto **8MiB UTF-8** derivado do budget stdout+stderr do
  coletor instalado em support/installed-consumer.ts:999; aplicação022 exige
  stderr vazio. Evita herdar8192 de labels genéricos ou inventar corte menor que
  o coletor. Exige início `{`, fim `}\n`, corpo não vazio e sem controles literais
  C0/DEL/C1. Exclui LF interno/duploLF/CRLF/logs e prefix/suffix. Parse/schema e
  split2 existentes mantidos; objetos concatenados/JSON inválido não passam.
  Escapes JSON legítimos não são controles literais; schema valida valores/keys
  decodificados contra o contrato fechado.
- `packages/tenancy/tests/package-content.test.ts`: positivo original antes das
  mutações. Positivos adicionais com key format codificada via Unicode escape
  legítimo e whitespace interno acima8192, digest coerente. Negativos autorados:
  vazio/sóLF/semLF/duploLF/CRLF/LF inicial, logs/objetos extras/prefix/suffix,
  controles C0/DEL/C1, excesso8MiB, receipt vazio/unknown key, driver falso/controle
  escapado, recipeId com LF escapado, helper/recipe hash falsos, cleanup false e
  files/witnesses incompletos. Stdout mutado recebe digest recalculado para não
  depender de hash stale. Unknown key externo e digest forjado também rejeitados.
  Mutações originais snapshots/driver/artifact/recipe/ordem022→020 mantidas.
- Este delivery: append registro/manifest R5; outros paths não editados.

Cadeia inspecionada em lote: helper022/members022/recipe/authority → construção
before/after/receipt/driver/lock/proof/command → positivo → validator022 integral
→ mutações originais; coleta real022 em support/installed-consumer.ts:1474–1494
e ligação em checkRetainedEmissions também lidas. Nenhuma contradição causal
adjacente adicional identificada nesse contrato por inspeção. Sem ampliar frente.
Recipe/helper/artifact hashes, driver exato, transform de dois arquivos,
snapshots completos, demais inputs e composição022→020 preservados. Locality
024-only-main/contracts legados,14 negativos e quatro witnesses intactos.

### Execuções e parada

Uma remediação Dev por **finding F024-R4-01**, somente leitura/grep/patch/hash.
**Zero compiler/lint/typecheck/tooling/test/build/probe/SQL/install/npmci/Docker,
recursos ou subagentes executados**, mesmo focais. Contraprovas somente autoradas,
NÃO EXECUTADAS/NÃO PASS. Sem cast/any/supressão/waiver, pin/flag/deps/source/auth/
RLS alterados, fake Sql ou monkeypatch. Sem commit/push/PR ou aprovação própria;
story/status/ledger/oldQA/raw intactos. Core21 sem drift, produção7 igual ao R4;
dos34 inputs somente os dois paths autorizados mudaram.

**Falhas próprias de edição documental:** primeiro patch do apêndice usou âncora
repetida e inseriu texto novo após tabela histórica, não no EOF. Detectado por
grep; removido somente o bloco recém-criado. Tentativa seguinte rejeitada pelo
parser de patch (hunk vazio), sem escrita. Reaplicado com âncora R4 específica.
Não são findings do produto nem retrabalho de prompt; nenhum replay de gates.
Prefixo original deve conservar SHA256
`d8dbaebfec68cc6338c3d74da05d828b931c714122c7b666bb5faca56fbd3a28`.

Memória consultada: **sim**, query F024-R4-01 e contexto coordenador Nortrez/
rls-drizzle/últimas QAs reaproveitados, sem handoff antigo ou B3/paridade.
Story024/design§12/delivery atuais confrontados. Documentação externa dispensada:
lógica interna sem API externa nova; Node/postgres4.1.0/PG18 não reconsultados.
Parada para **QA5 independente no código novo**, sem fechar finding/F02/story.

## Manifest candidato R5 — 34 inputs após F024-R4-01

Agregado SHA256: `aac38f4cd2cc0e4e943601f57018d8de0bb98c2312f525fea20040e65f1d79b6`.
Algoritmo: SHA256 UTF-8 da concatenação lexical dos paths únicos relativos:
`path + NUL + sha256(bytes do arquivo) + LF`. Mesmo conjunto34 R4; delivery fora
do agregado para evitar autorreferência. Não é receipt nem PASS. Históricos
R1–R4/32/34 preservados; R4 permanece
`be9dd2ce28b83c0c21e74d456ea2cd8cc0fd9e94820e91e3ef227a8cc6943541`.

| Path | SHA256 candidato R5 |
| --- | --- |
| `README.md` | `d7ec4441c0c9f7e0ada08afa48850003c20e0908e9c39a9814265764589877a5` |
| `docs/architecture.md` | `af3f415fd1cd1ff945321412f0d002a2a4f9767fc4f4176d569509a1de5aa62c` |
| `docs/compatibility.md` | `2762b214d729429df90355cd5616873fad052fe6e7dccc8b779c7f9fa77c1cc9` |
| `docs/security.md` | `59ab65cd12703bf96cdf5b0b08c787599eb49b9bb26d1edc7ad6b3fa91831bbe` |
| `fixtures/consumers/core-only/src/main.ts` | `ff41d00287f4485bb4a0c6f7dd47275e9bcebb389490152ad611cb2eb1219ec0` |
| `fixtures/consumers/postgres-js-esm/package.json` | `5a988439f8cf1013e2e8d977e1c5bf9e45e17db41e153dbf3097deba9f90c745` |
| `fixtures/consumers/postgres-js-esm/src/main.ts` | `561654dc0c2aef81af5eda7f16df82793d768ecdd2d255b9d678f3a4e844f032` |
| `fixtures/consumers/postgres-js-esm/tsconfig.json` | `b1d88a2a07237ca63deb9d622ce84bcb68df6bdd77c934f01d3438d2327fbc17` |
| `package-lock.json` | `a1591903d6dbea44de470a59ee9f2d35a4b45e2067351e53d0bfb369fe925ccf` |
| `package.json` | `ff8c25a190561f426f3af787c0dda062a2fae01984fd3e26c73049f7e0aea2bc` |
| `packages/tenancy/package.json` | `3958ad1c4360c114aea441e8208a240673fdf76b9bbc48d0d84cbd682a4ea7a5` |
| `packages/tenancy/scripts/checked-tooling.test.mjs` | `1a292df0d60ba95587c2d93bfdaec47d4a7450b970c98b8869c4a2c123654ebe` |
| `packages/tenancy/scripts/compile-checked.mjs` | `9c31a39314a34176db6497b9f08b9ed9a068400b6d025d19d05d3d501e5c8918` |
| `packages/tenancy/scripts/run-consumer.mjs` | `6d0328f2e9928f01fdab9ccb68a86ab4e97894eaa3b174afa26d31cb2777be42` |
| `packages/tenancy/scripts/run-tests.mjs` | `8fc2edd578db851bea0c5690128bb0678df3800bebd40b757c430e71bcc0e7fb` |
| `packages/tenancy/src/postgres-js/capture.ts` | `0442e495ad391011e55be7250798416e49c1e5900c6f3d6576013171ff49da8b` |
| `packages/tenancy/src/postgres-js/contracts.ts` | `b8da013237167ad5dc8a82e3212c736c6a82085cf58a4898a8318172cae4e165` |
| `packages/tenancy/src/postgres-js/errors.ts` | `0f7c4dc27d8488a8877c3146eaac900ad5c3ca0468bd4128dabe6923d1ab60b0` |
| `packages/tenancy/src/postgres-js/executor.ts` | `189012884d8ffdab281fbed29cfbe9106b235d7f96445b7e958db3f74ddd50e9` |
| `packages/tenancy/src/postgres-js/index.ts` | `b40ea5a85a0603f85d7f84a54920d70b9279330f1772eb29c948a9ffe0b26517` |
| `packages/tenancy/src/postgres-js/ownership.ts` | `2263ed84f4355192d31636e439b462948ee7cbed1256cab4b9f0a08056ef8c9d` |
| `packages/tenancy/src/postgres-js/transaction.ts` | `e48fa55d2f6dfb083e36bb121061ca8295dfaa959569fb6a1fe1cef833914584` |
| `packages/tenancy/tests/installed-consumer.integration.ts` | `247996c9bd955df1be9ddd29466c39f6051b5fd5f6ca2c5921eb807fba936657` |
| `packages/tenancy/tests/package-content.test.ts` | `2d3b584999b5d75f57ba4f0512dffcbfb33866c3bc599537ac538786be0c3a92` |
| `packages/tenancy/tests/postgres-js-adapter.integration.ts` | `0fce1185003f1af2a94596ff97294a24a6f6d2c669cd03538d1c313590204526` |
| `packages/tenancy/tests/postgres-js-adapter.test.ts` | `a78a459d3052f0596d0f0380a51dd7b193af2492adb16e70c384900d18331ace` |
| `packages/tenancy/tests/postgres-js-adapter.types.ts` | `31285a0ca9476c9853fa24e7efa34d896165bda9bd9ed5fde6cf56bd67b9e65a` |
| `packages/tenancy/tests/postgres-js-ownership.test.ts` | `c55e1b37235a1c5a9dd5aff8423534d9c90794953edeaf648c24e4f8c5db472a` |
| `packages/tenancy/tests/postgres-js-protocol.test.ts` | `63bbf9d71c869fa0fb5207179f51e380379e51a7192701d4d25e9ebc58473b53` |
| `packages/tenancy/tests/support/installed-consumer.ts` | `e7b4e95fd697a52b6451b7e42ba35cb68b8c57dab6a761735203e09f8a2e1178` |
| `packages/tenancy/tests/support/postgres-js-adapter-cases.ts` | `13b6c96768403dd6f2b387a0b0d4f9c62fe7aa5145be0608e4f9000459140186` |
| `packages/tenancy/tests/support/postgres-js-adapter-installed.ts` | `ff802710855fde2133c1839bddcca367104d417c71bfffcabad3db949f3d1e1e` |
| `packages/tenancy/tests/support/postgres-js-wire-witness.ts` | `726029fd79420b238eebf8f947a671602bf7cd1d6f89de4a0a03dc9c1551d48e` |
| `packages/tenancy/tests/support/supported-subpaths.ts` | `4cb4fb2c4aa857d1e58cff0bbd266a4f221015385ba6a0bcefa0d3e3b3ebe93f` |

## Instrumentação bounded F024-R5-01 — autoria para QA6

**PENDING de execução e revisão independente; NÃO PASS, não fix causal do produto.**
R5 lida integralmente, source-lane-report/source-finding-analysis e raws stdout/
stderr reutilizados por leitura. R5 comprovou cinco gates native0, units2220/2220,
build CLEAN e fechamento do framing R4; primeira lane source real native1,
failedtrue/resultnull, sem causa observada. Fixture baseline10 e cleanup físico
owned confirmados não provam casos tentados, stats finais, drain/close do adapter
ou quatro witnesses. Consumer/example não iniciados; **F02 NOT_DEMONSTRATED**.
Nenhuma hipótese lostACK/child race/codec/driver/role/RLS promovida a causa.
111 evidências R5 e históricos R1–R5 preservados, sem replay para descobrir razão.

### File List / contrato privado de projection

- `packages/tenancy/tests/postgres-js-adapter.integration.ts`: progress independente
  do fulfillment de result, cobrindo runtime/signals/localDocker/fixture-create,
  preflight/acquire/ready/setup/oracle/deferred/endpoint, validação do helper,
  post-oracles e cleanup/dispose. Cada catch registra projection antes de manter
  o reason original em memória. Signals dispose também protegido para não perder
  report/razões anteriores. Em falha acrescenta envelope **failure** separado;
  retorno de sucesso e seu schema/oracles/validator não mudam.
- `packages/tenancy/tests/support/postgres-js-adapter-cases.ts`: factory exportada
  **TEST-ONLY** createPostgresJsProgress024 e tipo privado ao módulo de teste, sem
  src/package API. Quinto argumento opcional recebe observer concreto; chamada
  instalada existente de quatro argumentos continua válida. Corpo materializado
  usa somente parâmetros/imports internos/closures locais; referência à factory
  no tipo ReturnType é apagável, não dependência lexical runtime do worker.
  Stages/caseIds/códigos/operators/eventos são selecionados de listas fechadas;
  desconhecidos viram UNKNOWN, não texto do candidato/erro. Marcas antes de fases,
  queries/assertions e operações de lifecycle fornecem step ordinal. Stage é
  explicitamente **LAST_ENTERED_NOT_ROOT_CAUSE**, não atribuição causal automática
  de erro assíncrono a uma query. Histórico das últimas256 marcas, historyDropped
  explícito; eventos128; facts128 e witnesses4 projetados incrementalmente.
  Prefixo parcial nunca equivale a full PASS/F02 medido.
- `packages/tenancy/tests/postgres-js-adapter.test.ts`: quatro contraprovas puras
  autoradas da factory, sem Sql/socket/Docker: undefined presente; ordem/identity
  dos slots AggregateError/Object.is; ciclo/depth/wide/sparse/accessor/truncation;
  códigos/stages desconhecidos; getter não invocado; canários secretos; flags de
  assertion; setup anterior ao corpus e inventário/cleanup parcial independente.
- Este delivery: somente append de registro/manifest R6.

Razões: projeção por **own descriptors**, sem invocar getters de code/cause/errors/
actual/expected/operator; reflection recusada fica inacessível/UNKNOWN. Sem spreads
de error, JSON de reason, message/stack/name livre, SQL/params/query/text/payload,
DSN/endpoint/auth/password/env. Kind é typeof/null/undefined; categoria fechada
ASSERTION/ALLOWLISTED_CODE/OPAQUE_OBJECT/PRIMITIVE. Só code allowlisted é emitido.
Até64 identities locais por Object.is,32 nós/projeção, depth4,8 slots de aggregate,
64 observations de falha e16 rejections observadas. Truncation/cycle/slots ausentes
ou accessors são explícitos. Original/cause/aggregate não são reordenados.
Presence é campo separado: undefined não vira ausência. failure ordinal conta
observações cronológicas, **não** total de causas únicas; helper e catch da lane
podem observar a mesma identidade. Arrays originais de razões/teardowns não foram
substituídos pela projeção bounded.

Assertions: apenas operator fechado/presença/comparabilidade/Object.is; não publica
actual/expected livres. Actual Error de AssertionError pode ter somente a mesma
projection bounded. Rejeições públicas wire são canal separado de falhas do teste:
record do outcome conserva category/code/aggregate slot order e flags de referência
ao sentinel em memória, inclusive firstSlotPresent+firstSlotObjectIs com undefined.
Rejeição esperada não incrementa failureCount nem força o corpus a falhar/pass.

Inventário: lista somente **handles retornados observados**, não estima24 roots
em falha. Registro de Sql após construção, end PENDING/FULFILLED/REJECTED separado
de workSettlement; stats numéricas bounded0..1000000 ou UNKNOWN, com statsStep da
última leitura (não inventa leitura final quando getter falha). Roots64/wires8
máximo; opaque transport registra accepted/listener observados, livePairs UNKNOWN
sem medição. Wire snapshot registra accepted/live pairs/listener/drop/failure;
drain FULFILLED só após allSettled de promises efetivamente existentes; sem promise
continua UNKNOWN. Sem handle retornado, recursos internos de factory permanecem
**unreturnedFactoryResources:UNKNOWN**. adapterDrain/adapterShutdown globais UNKNOWN:
Sql.end, fixture removida ou prefixo de eventos não os certificam. Coleta parcial
é mantida antes/durante finally mesmo com cleanup fatal. Sucesso continua exigindo
as24 roots e quatro witnesses completos pelos asserts e oracles preexistentes.

### Observação estática adjacente, sem fix de runtime

Leitura encontrou precedência JS nos finally já existentes de orphan/busy/capture/
disconnect: se corpo e await do finally falharem, a rejeição final pode substituir
a razão do corpo. **Não é causa medida da R5** nem autorização para reordenar erros
do adapter. A instrumentação nesses limites registra corpo antes do finally e
rejeição de teardown separadamente, preservando ambas as projections, sem trocar
a propagação preexistente por AggregateError novo. A revisão pode distinguir
primeiro reason observado de razão que chegou ao catch externo; não confundir isso
com prova da ordem primária do adapter. Nenhuma mudança funcional de produto feita.

### Execuções, limites e parada

Uma autoria por **finding novo F024-R5-01**, somente leitura/grep/patch/hash/git
readonly (diff check dos três paths), não repetição dos gates R5. **Zero compiler,
lint/typecheck/tooling/test/build/probe/SQL/install/npmci/Docker/recursos/subagentes**,
inclusive focais. Quatro contraprovas somente autoradas, **NÃO EXECUTADAS/NÃO PASS**.
Sem nova falha própria de coleta/parser/patch identificada nesta rodada; zero
retrabalho de prompt. Sem any/supressão/waiver, relaxamento de flags/pins, fakeSql,
monkeypatch ou correção especulativa de produção7/core21. Estatísticas e causas
reais do novo candidato continuam **não observadas** até QA6. Instrumentação não
substitui guard de sucesso, não certifica cancelamento abrupto sem finally e não
atribui resultado R5 retroativamente. Nenhum recurso criado/limpo pelo autor.

Core21 e produção7 conferidos sem drift; conjunto34 difere do R5 somente nos três
paths permitidos. Story/status/ledger, scripts/deps/config/manifest/locks, installed
helper/schema/witness e oldQA/raw não editados. Prefixo delivery pré-R6 SHA256
`e163a82441b87715074cc0d9561ff44b4176b1f98a2052941e92d854ac55ffe6`.
Memória consultada: **sim**, query F024-R5-01 e contexto do coordenador Nortrez/
rls-drizzle/últimas QAs reutilizados, sem handoff antigo/B3/paridade. Story/design
§12/delivery e cadeia de retenção confrontados por leitura. Documentação externa
dispensada para projeção/lógica interna; APIs externas existentes não mudadas,
consultas Node net/postgres4.1.0/PG18 anteriores não repetidas.
**STOP para QA6 no código novo**, sem autoaprovação, commit/push/PR ou Done.

## Manifest candidato R6 — 34 inputs após F024-R5-01

Agregado SHA256: `e88010187b5be1d2243a531abdd8456b6c95f2cb1a65fa35fcc4578945fae307`.
Algoritmo: SHA256 dos bytes UTF-8 da concatenação lexical dos paths únicos:
`path + NUL + sha256(bytes do arquivo) + LF`. Mesmos34 paths R5; delivery excluído
para evitar autorreferência; não é receipt nem PASS. Histórico R5 permanece
`aac38f4cd2cc0e4e943601f57018d8de0bb98c2312f525fea20040e65f1d79b6`;
todas as tabelas R1–R5/32/34 acima são imutáveis.

| Path | SHA256 candidato R6 |
| --- | --- |
| `README.md` | `d7ec4441c0c9f7e0ada08afa48850003c20e0908e9c39a9814265764589877a5` |
| `docs/architecture.md` | `af3f415fd1cd1ff945321412f0d002a2a4f9767fc4f4176d569509a1de5aa62c` |
| `docs/compatibility.md` | `2762b214d729429df90355cd5616873fad052fe6e7dccc8b779c7f9fa77c1cc9` |
| `docs/security.md` | `59ab65cd12703bf96cdf5b0b08c787599eb49b9bb26d1edc7ad6b3fa91831bbe` |
| `fixtures/consumers/core-only/src/main.ts` | `ff41d00287f4485bb4a0c6f7dd47275e9bcebb389490152ad611cb2eb1219ec0` |
| `fixtures/consumers/postgres-js-esm/package.json` | `5a988439f8cf1013e2e8d977e1c5bf9e45e17db41e153dbf3097deba9f90c745` |
| `fixtures/consumers/postgres-js-esm/src/main.ts` | `561654dc0c2aef81af5eda7f16df82793d768ecdd2d255b9d678f3a4e844f032` |
| `fixtures/consumers/postgres-js-esm/tsconfig.json` | `b1d88a2a07237ca63deb9d622ce84bcb68df6bdd77c934f01d3438d2327fbc17` |
| `package-lock.json` | `a1591903d6dbea44de470a59ee9f2d35a4b45e2067351e53d0bfb369fe925ccf` |
| `package.json` | `ff8c25a190561f426f3af787c0dda062a2fae01984fd3e26c73049f7e0aea2bc` |
| `packages/tenancy/package.json` | `3958ad1c4360c114aea441e8208a240673fdf76b9bbc48d0d84cbd682a4ea7a5` |
| `packages/tenancy/scripts/checked-tooling.test.mjs` | `1a292df0d60ba95587c2d93bfdaec47d4a7450b970c98b8869c4a2c123654ebe` |
| `packages/tenancy/scripts/compile-checked.mjs` | `9c31a39314a34176db6497b9f08b9ed9a068400b6d025d19d05d3d501e5c8918` |
| `packages/tenancy/scripts/run-consumer.mjs` | `6d0328f2e9928f01fdab9ccb68a86ab4e97894eaa3b174afa26d31cb2777be42` |
| `packages/tenancy/scripts/run-tests.mjs` | `8fc2edd578db851bea0c5690128bb0678df3800bebd40b757c430e71bcc0e7fb` |
| `packages/tenancy/src/postgres-js/capture.ts` | `0442e495ad391011e55be7250798416e49c1e5900c6f3d6576013171ff49da8b` |
| `packages/tenancy/src/postgres-js/contracts.ts` | `b8da013237167ad5dc8a82e3212c736c6a82085cf58a4898a8318172cae4e165` |
| `packages/tenancy/src/postgres-js/errors.ts` | `0f7c4dc27d8488a8877c3146eaac900ad5c3ca0468bd4128dabe6923d1ab60b0` |
| `packages/tenancy/src/postgres-js/executor.ts` | `189012884d8ffdab281fbed29cfbe9106b235d7f96445b7e958db3f74ddd50e9` |
| `packages/tenancy/src/postgres-js/index.ts` | `b40ea5a85a0603f85d7f84a54920d70b9279330f1772eb29c948a9ffe0b26517` |
| `packages/tenancy/src/postgres-js/ownership.ts` | `2263ed84f4355192d31636e439b462948ee7cbed1256cab4b9f0a08056ef8c9d` |
| `packages/tenancy/src/postgres-js/transaction.ts` | `e48fa55d2f6dfb083e36bb121061ca8295dfaa959569fb6a1fe1cef833914584` |
| `packages/tenancy/tests/installed-consumer.integration.ts` | `247996c9bd955df1be9ddd29466c39f6051b5fd5f6ca2c5921eb807fba936657` |
| `packages/tenancy/tests/package-content.test.ts` | `2d3b584999b5d75f57ba4f0512dffcbfb33866c3bc599537ac538786be0c3a92` |
| `packages/tenancy/tests/postgres-js-adapter.integration.ts` | `dfb2ae90b4d4d8d1d963eb59a8f8a1c868794738b85d023ee459d682ebac5251` |
| `packages/tenancy/tests/postgres-js-adapter.test.ts` | `67e2ccaf58deb191d5a052b51b2aec7392f7f5f837a8fa8d9004f9ac3a43594f` |
| `packages/tenancy/tests/postgres-js-adapter.types.ts` | `31285a0ca9476c9853fa24e7efa34d896165bda9bd9ed5fde6cf56bd67b9e65a` |
| `packages/tenancy/tests/postgres-js-ownership.test.ts` | `c55e1b37235a1c5a9dd5aff8423534d9c90794953edeaf648c24e4f8c5db472a` |
| `packages/tenancy/tests/postgres-js-protocol.test.ts` | `63bbf9d71c869fa0fb5207179f51e380379e51a7192701d4d25e9ebc58473b53` |
| `packages/tenancy/tests/support/installed-consumer.ts` | `e7b4e95fd697a52b6451b7e42ba35cb68b8c57dab6a761735203e09f8a2e1178` |
| `packages/tenancy/tests/support/postgres-js-adapter-cases.ts` | `e888045ef16644831f08c0d992e7b3b10001a08e305e781f70ecd0e4059ac7c8` |
| `packages/tenancy/tests/support/postgres-js-adapter-installed.ts` | `ff802710855fde2133c1839bddcca367104d417c71bfffcabad3db949f3d1e1e` |
| `packages/tenancy/tests/support/postgres-js-wire-witness.ts` | `726029fd79420b238eebf8f947a671602bf7cd1d6f89de4a0a03dc9c1551d48e` |
| `packages/tenancy/tests/support/supported-subpaths.ts` | `4cb4fb2c4aa857d1e58cff0bbd266a4f221015385ba6a0bcefa0d3e3b3ebe93f` |

## Remediação bounded F024-R6-01 — candidato R7, anterior à QA7

**Autoria pelo coordenador**, não por subagente Dev: a sessão Dev dedicada
(`ses_e46e8f8deffeDE9g9t846zYYp2`) encerrou com erro de limite de uso da
assinatura compartilhada antes de iniciar o trabalho (`subscription_sharing_usage_limit_exceeded`),
sem produzir qualquer alteração. Para o escopo bounded já especificado pelo
usuário (uma chave de teste + uma asserção), o coordenador aplicou a correção
diretamente, preservando a separação autor/QA: a validação independente
continua em sessão QA dedicada (R7), não autoaprovada aqui.

Causa de F024-R6-01 (QA R6): o caso de native-setter fault usava
`settingKey: 'pg.adapter024_invalid'` (com ponto). PostgreSQL aceita qualquer
nome com ponto como *custom parameter* sem validar contra o catálogo de GUCs
— portanto o `set_config` nunca falhava nativamente e `assert.rejects` ficava
sem base real. Confirmado via busca da documentação oficial do PostgreSQL
nesta sessão: nomes sem ponto e desconhecidos são rejeitados com SQLSTATE
`42704` (`unrecognized configuration parameter`); nomes com ponto são aceitos
sem validação (mecanismo de extensão de namespace).

Alteração única em `packages/tenancy/tests/support/postgres-js-adapter-cases.ts`:
- Linha 594: `settingKey` do índice `faulty` trocado de `'pg.adapter024_invalid'`
  para `'adapter024_invalid'` (sem ponto); os outros dois índices
  (`app.adapter024_${name}`) permanecem intactos.
- Linha 599: `assert.rejects` passa a usar o validador já existente no arquivo
  `nativeState(reason) === '42704'` (mesmo helper reaproveitado das linhas
  639/746), em vez de depender apenas da ausência de retorno da promise —
  `assert.rejects` resolve `undefined` em sucesso e não expõe a razão por si,
  então o SQLSTATE é checado dentro do validador.
- Linha 602: `variant` do fact `PJ04-SETUP` passa a registrar
  `.../sqlstate-42704` (string descritiva, sem novo campo no tipo
  `facts: Readonly<{ id; variant; pids }>[]` — adicionar um campo `evidence`
  quebraria o typecheck por excess-property-check; descartado).
- Contagens `preflights`/`setters`/`callbacks` e `client.stats` **inalteradas**.

Nenhum outro path tocado. Nenhum gate, compiler, SQL, Docker ou subagente
executado por esta autoria; apenas leitura, patch estático e hash. Core21,
produção7 e históricos R1–R6 preservados por hash (prefixo delivery pré-R7
SHA256 `e163a82441b87715074cc0d9561ff44b4176b1f98a2052941e92d854ac55ffe6` mais
esta seção). Memória consultada: sim, contexto do coordenador e findings
F024-R6-01/F024-R5-01 reaproveitados, sem redescoberta de B3/paridade.

**STOP para QA7 independente.** Possíveis achados adicionais previstos, não
corrigidos por suposição: (a) se o SQLSTATE 42704 ocorrer mas a transação
ainda resolver, é um segundo achado de propagação/fronteira, não desta
correção; (b) se o driver bloquear nomes sem ponto antes de alcançar o
PostgreSQL, é outro achado a reportar.

## Manifest candidato R7 — 34 inputs após F024-R6-01

Agregado SHA256: `f76caa8cd9349c289ab57c45c95ee275b491f49e32130b5cf06c395ebc8a1ff9`.
Algoritmo: SHA256 dos bytes UTF-8 da concatenação lexical dos paths únicos:
`path + NUL + sha256(bytes do arquivo) + LF`. Mesmos 34 paths R6; delivery
excluído para evitar autorreferência; não é receipt nem PASS. Histórico R6
permanece `e88010187b5be1d2243a531abdd8456b6c95f2cb1a65fa35fcc4578945fae307`;
todas as tabelas R1–R6/32/34 acima são imutáveis. Único delta contra R6:
`packages/tenancy/tests/support/postgres-js-adapter-cases.ts`.

| Path | SHA256 candidato R7 |
| --- | --- |
| `README.md` | `d7ec4441c0c9f7e0ada08afa48850003c20e0908e9c39a9814265764589877a5` |
| `docs/architecture.md` | `af3f415fd1cd1ff945321412f0d002a2a4f9767fc4f4176d569509a1de5aa62c` |
| `docs/compatibility.md` | `2762b214d729429df90355cd5616873fad052fe6e7dccc8b779c7f9fa77c1cc9` |
| `docs/security.md` | `59ab65cd12703bf96cdf5b0b08c787599eb49b9bb26d1edc7ad6b3fa91831bbe` |
| `fixtures/consumers/core-only/src/main.ts` | `ff41d00287f4485bb4a0c6f7dd47275e9bcebb389490152ad611cb2eb1219ec0` |
| `fixtures/consumers/postgres-js-esm/package.json` | `5a988439f8cf1013e2e8d977e1c5bf9e45e17db41e153dbf3097deba9f90c745` |
| `fixtures/consumers/postgres-js-esm/src/main.ts` | `561654dc0c2aef81af5eda7f16df82793d768ecdd2d255b9d678f3a4e844f032` |
| `fixtures/consumers/postgres-js-esm/tsconfig.json` | `b1d88a2a07237ca63deb9d622ce84bcb68df6bdd77c934f01d3438d2327fbc17` |
| `package-lock.json` | `a1591903d6dbea44de470a59ee9f2d35a4b45e2067351e53d0bfb369fe925ccf` |
| `package.json` | `ff8c25a190561f426f3af787c0dda062a2fae01984fd3e26c73049f7e0aea2bc` |
| `packages/tenancy/package.json` | `3958ad1c4360c114aea441e8208a240673fdf76b9bbc48d0d84cbd682a4ea7a5` |
| `packages/tenancy/scripts/checked-tooling.test.mjs` | `1a292df0d60ba95587c2d93bfdaec47d4a7450b970c98b8869c4a2c123654ebe` |
| `packages/tenancy/scripts/compile-checked.mjs` | `9c31a39314a34176db6497b9f08b9ed9a068400b6d025d19d05d3d501e5c8918` |
| `packages/tenancy/scripts/run-consumer.mjs` | `6d0328f2e9928f01fdab9ccb68a86ab4e97894eaa3b174afa26d31cb2777be42` |
| `packages/tenancy/scripts/run-tests.mjs` | `8fc2edd578db851bea0c5690128bb0678df3800bebd40b757c430e71bcc0e7fb` |
| `packages/tenancy/src/postgres-js/capture.ts` | `0442e495ad391011e55be7250798416e49c1e5900c6f3d6576013171ff49da8b` |
| `packages/tenancy/src/postgres-js/contracts.ts` | `b8da013237167ad5dc8a82e3212c736c6a82085cf58a4898a8318172cae4e165` |
| `packages/tenancy/src/postgres-js/errors.ts` | `0f7c4dc27d8488a8877c3146eaac900ad5c3ca0468bd4128dabe6923d1ab60b0` |
| `packages/tenancy/src/postgres-js/executor.ts` | `189012884d8ffdab281fbed29cfbe9106b235d7f96445b7e958db3f74ddd50e9` |
| `packages/tenancy/src/postgres-js/index.ts` | `b40ea5a85a0603f85d7f84a54920d70b9279330f1772eb29c948a9ffe0b26517` |
| `packages/tenancy/src/postgres-js/ownership.ts` | `2263ed84f4355192d31636e439b462948ee7cbed1256cab4b9f0a08056ef8c9d` |
| `packages/tenancy/src/postgres-js/transaction.ts` | `e48fa55d2f6dfb083e36bb121061ca8295dfaa959569fb6a1fe1cef833914584` |
| `packages/tenancy/tests/installed-consumer.integration.ts` | `247996c9bd955df1be9ddd29466c39f6051b5fd5f6ca2c5921eb807fba936657` |
| `packages/tenancy/tests/package-content.test.ts` | `2d3b584999b5d75f57ba4f0512dffcbfb33866c3bc599537ac538786be0c3a92` |
| `packages/tenancy/tests/postgres-js-adapter.integration.ts` | `dfb2ae90b4d4d8d1d963eb59a8f8a1c868794738b85d023ee459d682ebac5251` |
| `packages/tenancy/tests/postgres-js-adapter.test.ts` | `67e2ccaf58deb191d5a052b51b2aec7392f7f5f837a8fa8d9004f9ac3a43594f` |
| `packages/tenancy/tests/postgres-js-adapter.types.ts` | `31285a0ca9476c9853fa24e7efa34d896165bda9bd9ed5fde6cf56bd67b9e65a` |
| `packages/tenancy/tests/postgres-js-ownership.test.ts` | `c55e1b37235a1c5a9dd5aff8423534d9c90794953edeaf648c24e4f8c5db472a` |
| `packages/tenancy/tests/postgres-js-protocol.test.ts` | `63bbf9d71c869fa0fb5207179f51e380379e51a7192701d4d25e9ebc58473b53` |
| `packages/tenancy/tests/support/installed-consumer.ts` | `e7b4e95fd697a52b6451b7e42ba35cb68b8c57dab6a761735203e09f8a2e1178` |
| `packages/tenancy/tests/support/postgres-js-adapter-cases.ts` | `149af0319ef5d8f44783d4d4ea4d40f7ff51037fcc4b9d3f88bbb17cbd11e131` |
| `packages/tenancy/tests/support/postgres-js-adapter-installed.ts` | `ff802710855fde2133c1839bddcca367104d417c71bfffcabad3db949f3d1e1e` |
| `packages/tenancy/tests/support/postgres-js-wire-witness.ts` | `726029fd79420b238eebf8f947a671602bf7cd1d6f89de4a0a03dc9c1551d48e` |
| `packages/tenancy/tests/support/supported-subpaths.ts` | `4cb4fb2c4aa857d1e58cff0bbd266a4f221015385ba6a0bcefa0d3e3b3ebe93f` |

## Redesenho F024-R7-01 — candidato R8, decisão do usuário (opção 2)

**Achado arquitetural, não bounded fix.** A QA R7 (sessão nova, gates reais
contra PostgreSQL 18.6 executados com sucesso após correção do roteamento de
subagentes) confirmou F024-R6-01 resolvido, mas encontrou **F024-R7-01**: a
chave sem ponto `'adapter024_invalid'` é rejeitada pela própria validação da
biblioteca (`isSettingKey` em `src/context/config.ts:83`,
`^[a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*$`) de forma síncrona em
`createPostgresJsContextDatabase` (via `defineRlsContext`), antes de qualquer
query alcançar o PostgreSQL.

Investigação da causa raiz (documentação oficial do PostgreSQL, três buscas):
qualquer string que passe nesse regex é, por construção, um nome de parâmetro
customizado (`namespace.chave`) que o PostgreSQL **sempre aceita** via
`set_config`/`pg_catalog.set_config`, sem validar contra o catálogo — não há
SQLSTATE 42704 possível para esse formato. A única exceção documentada (nomes
customizados começando com `_` rejeitados com SQLSTATE 42602) foi um bug do
PostgreSQL 14.0–14.2, corrigido na 14.3; este projeto roda PostgreSQL 18.6, logo
inaplicável. Não há, dentro do contrato público validado por `isSettingKey`,
nenhuma string que o PostgreSQL 18.6 rejeitaria por causa do nome.

**Decisão do usuário: opção 2.** Aceitar que este caso de teste valida apenas
a rejeição em `CONTEXT_CONFIG_INVALID` na construção (não mais uma rejeição
nativa real do PostgreSQL). Não se buscou extensão/GUC restrita (opção 1) nem
escalada a @architect/@data-engineer (opção 3).

Alteração única em
`packages/tenancy/tests/support/postgres-js-adapter-cases.ts` (primeiro loop
`for (const faulty of [0, 1, 2])`, antes dedicado a "native-setter-failure"):
- Removida a expectativa de rejeição nativa (`assert.rejects` +
  `nativeState(reason) === '42704'`) e as contagens `preflights`/`setters`/
  `callbacks`, que dependiam de queries que nunca seriam emitidas.
- `assert.throws(() => adapter.createPostgresJsContextDatabase(...), code('CONTEXT_CONFIG_INVALID'))`
  substitui a construção + transação; não há mais `db`, então não há
  `db.shutdown()` nesta ramificação (nunca construído).
- `client.stats` continua verificado como `zero()`, confirmando que nenhuma
  conexão real foi aberta antes da rejeição síncrona.
- `facts.push` passa a registrar
  `context/invalid-setting-key-rejected-at-construction-${faulty+1}-of-3`.
- A contagem total de `roots` (invariante `assert.equal(roots.length, 24)` no
  fechamento da função) é preservada: o número de chamadas a `root(...)`
  nesta seção não mudou, só o que é feito com o client resultante.
- O segundo loop (ACK-mismatch, linhas seguintes) não foi tocado.

Nenhum outro path alterado. Nenhum gate, compiler, SQL, Docker ou subagente
executado por esta autoria; apenas leitura, patch estático e hash. Core21,
produção7 e históricos R1–R7 preservados por hash (prefixo delivery pré-R8
SHA256 do bloco anterior mais esta seção; relatório R7
`ed1644fdf356b455200b7ab5851a12cd54d97f0e3f590cb1eba14c354dffadb1`). Memória
consultada: sim, contexto do coordenador e findings F024-R6-01/F024-R7-01
reaproveitados.

**STOP para QA8 independente**, em sessão nova (não retomar sessões antigas:
o roteamento de subagente para provider antigo só é preservado em sessões
retomadas, não em sessões novas).

## Manifest candidato R8 — 34 inputs após F024-R7-01

Agregado SHA256: `e9100e944d4f65376fce626e4d97bfeb6d99a5a52d99658904be206f78e1fa3f`.
Algoritmo: SHA256 dos bytes UTF-8 da concatenação lexical dos paths únicos:
`path + NUL + sha256(bytes do arquivo) + LF`. Mesmos 34 paths R7; delivery
excluído para evitar autorreferência; não é receipt nem PASS. Histórico R7
permanece `f76caa8cd9349c289ab57c45c95ee275b491f49e32130b5cf06c395ebc8a1ff9`;
todas as tabelas R1–R7/32/34 acima são imutáveis. Único delta contra R7:
`packages/tenancy/tests/support/postgres-js-adapter-cases.ts`.

| Path | SHA256 candidato R8 |
| --- | --- |
| `README.md` | `d7ec4441c0c9f7e0ada08afa48850003c20e0908e9c39a9814265764589877a5` |
| `docs/architecture.md` | `af3f415fd1cd1ff945321412f0d002a2a4f9767fc4f4176d569509a1de5aa62c` |
| `docs/compatibility.md` | `2762b214d729429df90355cd5616873fad052fe6e7dccc8b779c7f9fa77c1cc9` |
| `docs/security.md` | `59ab65cd12703bf96cdf5b0b08c787599eb49b9bb26d1edc7ad6b3fa91831bbe` |
| `fixtures/consumers/core-only/src/main.ts` | `ff41d00287f4485bb4a0c6f7dd47275e9bcebb389490152ad611cb2eb1219ec0` |
| `fixtures/consumers/postgres-js-esm/package.json` | `5a988439f8cf1013e2e8d977e1c5bf9e45e17db41e153dbf3097deba9f90c745` |
| `fixtures/consumers/postgres-js-esm/src/main.ts` | `561654dc0c2aef81af5eda7f16df82793d768ecdd2d255b9d678f3a4e844f032` |
| `fixtures/consumers/postgres-js-esm/tsconfig.json` | `b1d88a2a07237ca63deb9d622ce84bcb68df6bdd77c934f01d3438d2327fbc17` |
| `package-lock.json` | `a1591903d6dbea44de470a59ee9f2d35a4b45e2067351e53d0bfb369fe925ccf` |
| `package.json` | `ff8c25a190561f426f3af787c0dda062a2fae01984fd3e26c73049f7e0aea2bc` |
| `packages/tenancy/package.json` | `3958ad1c4360c114aea441e8208a240673fdf76b9bbc48d0d84cbd682a4ea7a5` |
| `packages/tenancy/scripts/checked-tooling.test.mjs` | `1a292df0d60ba95587c2d93bfdaec47d4a7450b970c98b8869c4a2c123654ebe` |
| `packages/tenancy/scripts/compile-checked.mjs` | `9c31a39314a34176db6497b9f08b9ed9a068400b6d025d19d05d3d501e5c8918` |
| `packages/tenancy/scripts/run-consumer.mjs` | `6d0328f2e9928f01fdab9ccb68a86ab4e97894eaa3b174afa26d31cb2777be42` |
| `packages/tenancy/scripts/run-tests.mjs` | `8fc2edd578db851bea0c5690128bb0678df3800bebd40b757c430e71bcc0e7fb` |
| `packages/tenancy/src/postgres-js/capture.ts` | `0442e495ad391011e55be7250798416e49c1e5900c6f3d6576013171ff49da8b` |
| `packages/tenancy/src/postgres-js/contracts.ts` | `b8da013237167ad5dc8a82e3212c736c6a82085cf58a4898a8318172cae4e165` |
| `packages/tenancy/src/postgres-js/errors.ts` | `0f7c4dc27d8488a8877c3146eaac900ad5c3ca0468bd4128dabe6923d1ab60b0` |
| `packages/tenancy/src/postgres-js/executor.ts` | `189012884d8ffdab281fbed29cfbe9106b235d7f96445b7e958db3f74ddd50e9` |
| `packages/tenancy/src/postgres-js/index.ts` | `b40ea5a85a0603f85d7f84a54920d70b9279330f1772eb29c948a9ffe0b26517` |
| `packages/tenancy/src/postgres-js/ownership.ts` | `2263ed84f4355192d31636e439b462948ee7cbed1256cab4b9f0a08056ef8c9d` |
| `packages/tenancy/src/postgres-js/transaction.ts` | `e48fa55d2f6dfb083e36bb121061ca8295dfaa959569fb6a1fe1cef833914584` |
| `packages/tenancy/tests/installed-consumer.integration.ts` | `247996c9bd955df1be9ddd29466c39f6051b5fd5f6ca2c5921eb807fba936657` |
| `packages/tenancy/tests/package-content.test.ts` | `2d3b584999b5d75f57ba4f0512dffcbfb33866c3bc599537ac538786be0c3a92` |
| `packages/tenancy/tests/postgres-js-adapter.integration.ts` | `dfb2ae90b4d4d8d1d963eb59a8f8a1c868794738b85d023ee459d682ebac5251` |
| `packages/tenancy/tests/postgres-js-adapter.test.ts` | `67e2ccaf58deb191d5a052b51b2aec7392f7f5f837a8fa8d9004f9ac3a43594f` |
| `packages/tenancy/tests/postgres-js-adapter.types.ts` | `31285a0ca9476c9853fa24e7efa34d896165bda9bd9ed5fde6cf56bd67b9e65a` |
| `packages/tenancy/tests/postgres-js-ownership.test.ts` | `c55e1b37235a1c5a9dd5aff8423534d9c90794953edeaf648c24e4f8c5db472a` |
| `packages/tenancy/tests/postgres-js-protocol.test.ts` | `63bbf9d71c869fa0fb5207179f51e380379e51a7192701d4d25e9ebc58473b53` |
| `packages/tenancy/tests/support/installed-consumer.ts` | `e7b4e95fd697a52b6451b7e42ba35cb68b8c57dab6a761735203e09f8a2e1178` |
| `packages/tenancy/tests/support/postgres-js-adapter-cases.ts` | `8abfa9bdb238845d1b7dbac095eaf435604f0aeeb1cca5867e60e21b67382cb6` |
| `packages/tenancy/tests/support/postgres-js-adapter-installed.ts` | `ff802710855fde2133c1839bddcca367104d417c71bfffcabad3db949f3d1e1e` |
| `packages/tenancy/tests/support/postgres-js-wire-witness.ts` | `726029fd79420b238eebf8f947a671602bf7cd1d6f89de4a0a03dc9c1551d48e` |
| `packages/tenancy/tests/support/supported-subpaths.ts` | `4cb4fb2c4aa857d1e58cff0bbd266a4f221015385ba6a0bcefa0d3e3b3ebe93f` |

## Remediação F024-R8-01 — candidato R9, oracle de nome desatualizado

**Autoria pelo coordenador.** A QA R8 confirmou o redesenho F024-R7-01
funcional (corpus completo pela primeira vez, 4 witnesses F02 reais
alcançados e corretos), mas encontrou **F024-R8-01**: o oracle de aceitação
`packages/tenancy/tests/support/postgres-js-adapter-installed.ts` ainda
esperava os nomes antigos de variant (`context/native-setter-failure-N-of-3`)
que o redesenho da R8 já havia renomeado em `postgres-js-adapter-cases.ts`
para `context/invalid-setting-key-rejected-at-construction-N-of-3`. Mismatch
mecânico de string, não um problema de lógica ou isolamento.

Alteração única em `packages/tenancy/tests/support/postgres-js-adapter-installed.ts`
(linhas 168–169): as três entradas `expected` que validam o fact `PJ04-SETUP`
passam a usar o nome renomeado, byte a byte idêntico ao que
`postgres-js-adapter-cases.ts` agora produz. Nenhuma outra entrada da lista
`expected`, nenhuma outra validação (`statsAfterFault`, `events`, contagens de
`secondary`) e nenhum outro arquivo foram tocados.

Nenhum gate, compiler, SQL, Docker ou subagente executado por esta autoria;
apenas leitura, patch estático e hash. Core21, produção7 e históricos R1–R8
preservados por hash (relatório R8
`df047debab93f22f91f4037a3c6e9a6777d32c6a1d425a1f69ac7dbfa656efe0`). Memória
consultada: sim, contexto do coordenador e findings F024-R7-01/F024-R8-01
reaproveitados.

**STOP para QA9 independente**, em sessão nova.

## Manifest candidato R9 — 34 inputs após F024-R8-01

Agregado SHA256: `13cb8020ad30e701389c8689033b4a3e3547b921c27e48365a5e79a6676c0aa1`.
Algoritmo: SHA256 dos bytes UTF-8 da concatenação lexical dos paths únicos:
`path + NUL + sha256(bytes do arquivo) + LF`. Mesmos 34 paths R8; delivery
excluído para evitar autorreferência; não é receipt nem PASS. Histórico R8
permanece `e9100e944d4f65376fce626e4d97bfeb6d99a5a52d99658904be206f78e1fa3f`;
todas as tabelas R1–R8/32/34 acima são imutáveis. Único delta contra R8:
`packages/tenancy/tests/support/postgres-js-adapter-installed.ts`.

| Path | SHA256 candidato R9 |
| --- | --- |
| `README.md` | `d7ec4441c0c9f7e0ada08afa48850003c20e0908e9c39a9814265764589877a5` |
| `docs/architecture.md` | `af3f415fd1cd1ff945321412f0d002a2a4f9767fc4f4176d569509a1de5aa62c` |
| `docs/compatibility.md` | `2762b214d729429df90355cd5616873fad052fe6e7dccc8b779c7f9fa77c1cc9` |
| `docs/security.md` | `59ab65cd12703bf96cdf5b0b08c787599eb49b9bb26d1edc7ad6b3fa91831bbe` |
| `fixtures/consumers/core-only/src/main.ts` | `ff41d00287f4485bb4a0c6f7dd47275e9bcebb389490152ad611cb2eb1219ec0` |
| `fixtures/consumers/postgres-js-esm/package.json` | `5a988439f8cf1013e2e8d977e1c5bf9e45e17db41e153dbf3097deba9f90c745` |
| `fixtures/consumers/postgres-js-esm/src/main.ts` | `561654dc0c2aef81af5eda7f16df82793d768ecdd2d255b9d678f3a4e844f032` |
| `fixtures/consumers/postgres-js-esm/tsconfig.json` | `b1d88a2a07237ca63deb9d622ce84bcb68df6bdd77c934f01d3438d2327fbc17` |
| `package-lock.json` | `a1591903d6dbea44de470a59ee9f2d35a4b45e2067351e53d0bfb369fe925ccf` |
| `package.json` | `ff8c25a190561f426f3af787c0dda062a2fae01984fd3e26c73049f7e0aea2bc` |
| `packages/tenancy/package.json` | `3958ad1c4360c114aea441e8208a240673fdf76b9bbc48d0d84cbd682a4ea7a5` |
| `packages/tenancy/scripts/checked-tooling.test.mjs` | `1a292df0d60ba95587c2d93bfdaec47d4a7450b970c98b8869c4a2c123654ebe` |
| `packages/tenancy/scripts/compile-checked.mjs` | `9c31a39314a34176db6497b9f08b9ed9a068400b6d025d19d05d3d501e5c8918` |
| `packages/tenancy/scripts/run-consumer.mjs` | `6d0328f2e9928f01fdab9ccb68a86ab4e97894eaa3b174afa26d31cb2777be42` |
| `packages/tenancy/scripts/run-tests.mjs` | `8fc2edd578db851bea0c5690128bb0678df3800bebd40b757c430e71bcc0e7fb` |
| `packages/tenancy/src/postgres-js/capture.ts` | `0442e495ad391011e55be7250798416e49c1e5900c6f3d6576013171ff49da8b` |
| `packages/tenancy/src/postgres-js/contracts.ts` | `b8da013237167ad5dc8a82e3212c736c6a82085cf58a4898a8318172cae4e165` |
| `packages/tenancy/src/postgres-js/errors.ts` | `0f7c4dc27d8488a8877c3146eaac900ad5c3ca0468bd4128dabe6923d1ab60b0` |
| `packages/tenancy/src/postgres-js/executor.ts` | `189012884d8ffdab281fbed29cfbe9106b235d7f96445b7e958db3f74ddd50e9` |
| `packages/tenancy/src/postgres-js/index.ts` | `b40ea5a85a0603f85d7f84a54920d70b9279330f1772eb29c948a9ffe0b26517` |
| `packages/tenancy/src/postgres-js/ownership.ts` | `2263ed84f4355192d31636e439b462948ee7cbed1256cab4b9f0a08056ef8c9d` |
| `packages/tenancy/src/postgres-js/transaction.ts` | `e48fa55d2f6dfb083e36bb121061ca8295dfaa959569fb6a1fe1cef833914584` |
| `packages/tenancy/tests/installed-consumer.integration.ts` | `247996c9bd955df1be9ddd29466c39f6051b5fd5f6ca2c5921eb807fba936657` |
| `packages/tenancy/tests/package-content.test.ts` | `2d3b584999b5d75f57ba4f0512dffcbfb33866c3bc599537ac538786be0c3a92` |
| `packages/tenancy/tests/postgres-js-adapter.integration.ts` | `dfb2ae90b4d4d8d1d963eb59a8f8a1c868794738b85d023ee459d682ebac5251` |
| `packages/tenancy/tests/postgres-js-adapter.test.ts` | `67e2ccaf58deb191d5a052b51b2aec7392f7f5f837a8fa8d9004f9ac3a43594f` |
| `packages/tenancy/tests/postgres-js-adapter.types.ts` | `31285a0ca9476c9853fa24e7efa34d896165bda9bd9ed5fde6cf56bd67b9e65a` |
| `packages/tenancy/tests/postgres-js-ownership.test.ts` | `c55e1b37235a1c5a9dd5aff8423534d9c90794953edeaf648c24e4f8c5db472a` |
| `packages/tenancy/tests/postgres-js-protocol.test.ts` | `63bbf9d71c869fa0fb5207179f51e380379e51a7192701d4d25e9ebc58473b53` |
| `packages/tenancy/tests/support/installed-consumer.ts` | `e7b4e95fd697a52b6451b7e42ba35cb68b8c57dab6a761735203e09f8a2e1178` |
| `packages/tenancy/tests/support/postgres-js-adapter-cases.ts` | `8abfa9bdb238845d1b7dbac095eaf435604f0aeeb1cca5867e60e21b67382cb6` |
| `packages/tenancy/tests/support/postgres-js-adapter-installed.ts` | `039f1b3b598e9e3676d53d7d316128428666c24d792525bff0e84ab812a88901` |
| `packages/tenancy/tests/support/postgres-js-wire-witness.ts` | `726029fd79420b238eebf8f947a671602bf7cd1d6f89de4a0a03dc9c1551d48e` |
| `packages/tenancy/tests/support/supported-subpaths.ts` | `4cb4fb2c4aa857d1e58cff0bbd266a4f221015385ba6a0bcefa0d3e3b3ebe93f` |

## Remediação F024-R9-01 — candidato R10, quarta ocorrência não coberta

**Autoria pelo coordenador.** A QA R9 confirmou F024-R8-01 corrigido (oracle
`postgres-js-adapter-installed.ts` aceita os novos nomes; a lane real contra
PostgreSQL passou com os 4 witnesses F02 revalidados), mas a validação
adversarial do item 1 do mandato (grep global, não confiar no escopo já
fechado) encontrou **F024-R9-01**: uma quarta ocorrência do nome antigo em
`packages/tenancy/tests/package-content.test.ts:977-978` — um fixture
sintético positivo (`runtimeFacts`, caso `PJ04-INSTALLED`) usado para validar
o próprio validador `assertPostgresJsResult024`, não coberta pelo delta de
1 arquivo da R8/R9. Essa coincidência (dois arquivos desatualizados ao mesmo
tempo) mascarava o problema antes da R8; o patch anterior quebrou essa
coincidência sem saber que ela existia, causando regressão de 2224/2224 para
2194/2224 nas units.

Alteração única em `packages/tenancy/tests/package-content.test.ts`
(linhas 977–978): as 3 entradas `runtimeFacts.push(...)` para o fact
`PJ04-SETUP` trocadas para `context/invalid-setting-key-rejected-at-construction-N-of-3`,
byte a byte idêntico ao que `postgres-js-adapter-cases.ts` produz e ao que o
oracle `postgres-js-adapter-installed.ts` agora espera. Nenhuma outra entrada
do fixture, nenhum outro caso e nenhum outro arquivo tocados.

Confirmado por grep recursivo em `packages/`: zero ocorrências remanescentes
de `native-setter-failure` após esta correção.

Nenhum gate, compiler, SQL, Docker ou subagente executado por esta autoria;
apenas leitura, patch estático, grep e hash. Core21, produção7 e históricos
R1–R9 preservados por hash (relatório R9
`411d24149c021f38624ae803bf792323a4700af0cf486ff6e6ae856f1cd8af69`). Memória
consultada: sim, contexto do coordenador e findings F024-R8-01/F024-R9-01
reaproveitados.

**STOP para QA10 independente**, em sessão nova.

## Manifest candidato R10 — 34 inputs após F024-R9-01

Agregado SHA256: `32355fd9d384c06c25c71b3e24fe5a96e51634155b98f21bf96a586608f7836c`.
Algoritmo: SHA256 dos bytes UTF-8 da concatenação lexical dos paths únicos:
`path + NUL + sha256(bytes do arquivo) + LF`. Mesmos 34 paths R9; delivery
excluído para evitar autorreferência; não é receipt nem PASS. Histórico R9
permanece `13cb8020ad30e701389c8689033b4a3e3547b921c27e48365a5e79a6676c0aa1`;
todas as tabelas R1–R9/32/34 acima são imutáveis. Único delta contra R9:
`packages/tenancy/tests/package-content.test.ts`.

| Path | SHA256 candidato R10 |
| --- | --- |
| `README.md` | `d7ec4441c0c9f7e0ada08afa48850003c20e0908e9c39a9814265764589877a5` |
| `docs/architecture.md` | `af3f415fd1cd1ff945321412f0d002a2a4f9767fc4f4176d569509a1de5aa62c` |
| `docs/compatibility.md` | `2762b214d729429df90355cd5616873fad052fe6e7dccc8b779c7f9fa77c1cc9` |
| `docs/security.md` | `59ab65cd12703bf96cdf5b0b08c787599eb49b9bb26d1edc7ad6b3fa91831bbe` |
| `fixtures/consumers/core-only/src/main.ts` | `ff41d00287f4485bb4a0c6f7dd47275e9bcebb389490152ad611cb2eb1219ec0` |
| `fixtures/consumers/postgres-js-esm/package.json` | `5a988439f8cf1013e2e8d977e1c5bf9e45e17db41e153dbf3097deba9f90c745` |
| `fixtures/consumers/postgres-js-esm/src/main.ts` | `561654dc0c2aef81af5eda7f16df82793d768ecdd2d255b9d678f3a4e844f032` |
| `fixtures/consumers/postgres-js-esm/tsconfig.json` | `b1d88a2a07237ca63deb9d622ce84bcb68df6bdd77c934f01d3438d2327fbc17` |
| `package-lock.json` | `a1591903d6dbea44de470a59ee9f2d35a4b45e2067351e53d0bfb369fe925ccf` |
| `package.json` | `ff8c25a190561f426f3af787c0dda062a2fae01984fd3e26c73049f7e0aea2bc` |
| `packages/tenancy/package.json` | `3958ad1c4360c114aea441e8208a240673fdf76b9bbc48d0d84cbd682a4ea7a5` |
| `packages/tenancy/scripts/checked-tooling.test.mjs` | `1a292df0d60ba95587c2d93bfdaec47d4a7450b970c98b8869c4a2c123654ebe` |
| `packages/tenancy/scripts/compile-checked.mjs` | `9c31a39314a34176db6497b9f08b9ed9a068400b6d025d19d05d3d501e5c8918` |
| `packages/tenancy/scripts/run-consumer.mjs` | `6d0328f2e9928f01fdab9ccb68a86ab4e97894eaa3b174afa26d31cb2777be42` |
| `packages/tenancy/scripts/run-tests.mjs` | `8fc2edd578db851bea0c5690128bb0678df3800bebd40b757c430e71bcc0e7fb` |
| `packages/tenancy/src/postgres-js/capture.ts` | `0442e495ad391011e55be7250798416e49c1e5900c6f3d6576013171ff49da8b` |
| `packages/tenancy/src/postgres-js/contracts.ts` | `b8da013237167ad5dc8a82e3212c736c6a82085cf58a4898a8318172cae4e165` |
| `packages/tenancy/src/postgres-js/errors.ts` | `0f7c4dc27d8488a8877c3146eaac900ad5c3ca0468bd4128dabe6923d1ab60b0` |
| `packages/tenancy/src/postgres-js/executor.ts` | `189012884d8ffdab281fbed29cfbe9106b235d7f96445b7e958db3f74ddd50e9` |
| `packages/tenancy/src/postgres-js/index.ts` | `b40ea5a85a0603f85d7f84a54920d70b9279330f1772eb29c948a9ffe0b26517` |
| `packages/tenancy/src/postgres-js/ownership.ts` | `2263ed84f4355192d31636e439b462948ee7cbed1256cab4b9f0a08056ef8c9d` |
| `packages/tenancy/src/postgres-js/transaction.ts` | `e48fa55d2f6dfb083e36bb121061ca8295dfaa959569fb6a1fe1cef833914584` |
| `packages/tenancy/tests/installed-consumer.integration.ts` | `247996c9bd955df1be9ddd29466c39f6051b5fd5f6ca2c5921eb807fba936657` |
| `packages/tenancy/tests/package-content.test.ts` | `58c929131a79b37a9c1185d94cb5318835252efde44e87d3306372d3fa66a8b4` |
| `packages/tenancy/tests/postgres-js-adapter.integration.ts` | `dfb2ae90b4d4d8d1d963eb59a8f8a1c868794738b85d023ee459d682ebac5251` |
| `packages/tenancy/tests/postgres-js-adapter.test.ts` | `67e2ccaf58deb191d5a052b51b2aec7392f7f5f837a8fa8d9004f9ac3a43594f` |
| `packages/tenancy/tests/postgres-js-adapter.types.ts` | `31285a0ca9476c9853fa24e7efa34d896165bda9bd9ed5fde6cf56bd67b9e65a` |
| `packages/tenancy/tests/postgres-js-ownership.test.ts` | `c55e1b37235a1c5a9dd5aff8423534d9c90794953edeaf648c24e4f8c5db472a` |
| `packages/tenancy/tests/postgres-js-protocol.test.ts` | `63bbf9d71c869fa0fb5207179f51e380379e51a7192701d4d25e9ebc58473b53` |
| `packages/tenancy/tests/support/installed-consumer.ts` | `e7b4e95fd697a52b6451b7e42ba35cb68b8c57dab6a761735203e09f8a2e1178` |
| `packages/tenancy/tests/support/postgres-js-adapter-cases.ts` | `8abfa9bdb238845d1b7dbac095eaf435604f0aeeb1cca5867e60e21b67382cb6` |
| `packages/tenancy/tests/support/postgres-js-adapter-installed.ts` | `039f1b3b598e9e3676d53d7d316128428666c24d792525bff0e84ab812a88901` |
| `packages/tenancy/tests/support/postgres-js-wire-witness.ts` | `726029fd79420b238eebf8f947a671602bf7cd1d6f89de4a0a03dc9c1551d48e` |
| `packages/tenancy/tests/support/supported-subpaths.ts` | `4cb4fb2c4aa857d1e58cff0bbd266a4f221015385ba6a0bcefa0d3e3b3ebe93f` |

## Diagnóstico/remediação F024-R10-01 — candidato R11, dois achados distintos na lane `consumer` (um corrigido, um STOP)

**Autoria pelo coordenador (Dev).** QA R10 isolou `R014_ENTRY_REJECTED` na
lane `consumer` até o ponto exato em que o guard de ambiente do entry
(`assertInstalledEntryEnvironment`) passa limpo, sem conseguir avançar mais
sem instrumentar o fonte (READONLY da QA). Mandato desta rodada autorizou
instrumentação reversível e bounded (console.error/process.stderr.write
condicionado a um *sentinel* presente — ver abaixo — nunca ativo por
padrão) apenas em `installed-consumer.integration.ts` e
`tests/support/installed-consumer.ts`, com reversão obrigatória após
isolar a causa.

### Técnica de instrumentação usada

Uma variável de ambiente (`R014_DEBUG=1`) não sobrevive ao spawn do
entry: o próprio wrapper (`prepareInstalledEnvironment` em
`scripts/run-consumer.mjs`, fora do escopo de escrita autorizado) apaga
todas as chaves de `process.env` antes de invocar o child, preservando só
`PATH/HOME/TMPDIR/LANG/LC_ALL/TZ/__CF_USER_TEXT_ENCODING`. A instrumentação
usada checou, em vez disso, a presença de um arquivo sentinela
(`$HOME/.r014-debug`, dentro do próprio `HOME` efêmero herdado intacto
pelo child) antes de escrever qualquer diagnóstico em `stderr`; sem o
arquivo, o comportamento é idêntico ao original (apenas `R014_ENTRY_REJECTED`).
Toda a instrumentação foi **revertida bit a bit** depois de isolar as duas
causas abaixo — `grep` confirma que `tests/support/installed-consumer.ts`
voltou ao hash idêntico de R10 (`e7b4e95f...`) e que não resta nenhuma
ocorrência de `R014_DEBUG`/`r014-debug` em nenhum dos dois arquivos.

### Achado 1 (CORRIGIDO, dentro do escopo autorizado) — substring incorreta em `checkRetainedPostgresJsPatch024`

Causa raiz real, comprovada por reprodução: em
`installed-consumer.integration.ts`, a verificação do comando `TYPES_PATCH`
do patch de tipos postgres-js exigia
`patch.sanitizedArgv.some(arg => arg.endsWith('/compat/drizzle-rc5-postgres-js-types.mjs'))`,
mas o argv sanitizado real do comando é
`["node","<owned>/drizzle-rc5-postgres-js-types.mjs","--apply","--project-root","<owned>/postgres-js-esm"]`
— **sem** o segmento `compat/`. A verificação irmã para o patch
`drizzle-rc5-exact-optional-types.mjs`, em `checkEmissionProjection`
(linha 889), já usa corretamente o padrão sem `compat/`
(`'<owned>/drizzle-rc5-exact-optional-types.mjs'`). O oracle de
`checkRetainedPostgresJsPatch024` nunca havia sido exercitado antes de R10
(primeira vez que a lane `consumer` chega tão longe), por isso o defeito
nunca tinha sido revelado.

**Correção aplicada:** `endsWith('/compat/drizzle-rc5-postgres-js-types.mjs')`
→ `endsWith('/drizzle-rc5-postgres-js-types.mjs')` (uma linha, mesmo
arquivo, nenhuma outra condição do `requireFact` tocada). Confirmado por
reprodução: antes da correção, a rejeição ocorria exatamente nesse
`requireFact`; depois, a execução avança para a próxima camada
(`checkRetainedEmissions`) sem reabrir esse ponto.

### Achado 2 (NÃO corrigido — STOP, fora do ALLOWWRITE) — dois códigos TS esperados incorretos em `postgresJsNegativeCodes024`

Após o Achado 1, a causa seguinte revelada por instrumentação (sentinel-gated,
revertida) é: `report.cleanup.primaryCode === 'PROCESS_FAILED'`, originado
dentro de `postgresJsCases024` (`tests/support/installed-consumer.ts`),
com a mensagem real `INSTALLED_CONTRACT_INVALID` lançada por `failure()`
na verificação de diagnostics negativos do fixture
`fixtures/consumers/postgres-js-esm/src/main.ts` sob o pathway **instalado**
(nunca exercitado antes de R10). Essa falha cancela em cascata toda a
execução de `nest-esm`/`cli`/`postgres-js-esm` (todas marcadas
`UPSTREAM_BLOCKED`/`INCONCLUSIVE`), o que por sua vez deixa
`report.retainedArtifacts` sem `retained/postgres-js-esm-protocol-program024.json`
— esse é o sintoma que a QA havia visto (`programRef !== undefined` falhando
em `checkRetainedEmissions`), não a causa raiz.

Isolamento exato: o catálogo `postgresJsNegativeCodes024`
(`packages/tenancy/tests/support/postgres-js-adapter-installed.ts`,
linhas 14-20) registra `['pj024-reserved', 'TS2740']` e
`['pj024-native-sql', 'TS2740']`. Reprodução real (tsc `7.0.2` pinado,
mesmo compilador usado em toda a story024) mostra que, ao remover as
diretivas `@ts-expect-error` correspondentes
(`fixtures/consumers/postgres-js-esm/src/main.ts:52-55`, atribuição de
`reserved: ReservedSql`/`native: TransactionSql` a uma opção tipada
`Sql`), o diagnostic emitido tem **código `TS2322`** (`Type 'X' is not
assignable to type 'Sql'`, com a submensagem "is missing the following
properties..." aninhada), não `TS2740`. A checagem negativa real do
produto está correta — a semântica continua rejeitando a atribuição
indevida — só o código esperado registrado no catálogo está errado para
essas duas entradas. Esse catálogo só é exercitado pelo pathway instalado
(`support/installed-consumer.ts`/`installed-consumer.integration.ts`);
`postgres-js-adapter-cases.ts` (lane `source real`, já validada 4/4 em
R6-R10) não o referencia, por isso o erro nunca tinha sido alcançado.

`postgres-js-adapter-installed.ts` está **explicitamente fora do
ALLOWWRITE** desta rodada (mandato: "já correto, não relacionado a este
achado"). Meu diagnóstico contradiz essa premissa para estas duas entradas
específicas — por isso **não toquei o arquivo** e trago o achado ao
coordenador em vez de corrigir por conta própria. Nenhuma outra entrada do
catálogo foi reavaliada além das duas citadas (fora do escopo deste
diagnóstico pontual).

### Reprodução pós-correção (determinística)

Com o Achado 1 corrigido e toda a instrumentação revertida,
`npm run test:consumer` (ambiente saneado `env -i`, Node `26.13.0`/npm
`11.20.0` pinados, `HOME`/`TMPDIR` efêmeros fora do repo, `npm_config_userconfig`/
`globalconfig`/`cache`/`registry` redirecionados para arquivos separados)
ainda termina em `R014_ENTRY_REJECTED`, exit 1 — comportamento esperado e
determinístico, pois o Achado 2 (fora de escopo) continua bloqueando. Isso
confirma que o Achado 1 é uma correção real e necessária, mas não
suficiente sozinha para aprovar a lane `consumer`.

### Gates rodados nesta autoria

`node scripts/compile-checked.mjs test` e `node scripts/compile-checked.mjs build`
rodados repetidas vezes durante o diagnóstico (cada edição de
`installed-consumer.integration.ts`/`tests/support/installed-consumer.ts`
exige recompilar ambos os alvos, pois `snapshot()` em
`type-diagnostics.mjs` varre `src+tests+scripts` juntos — editar um
arquivo de teste sem rebuildar `build` invalida o receipt de `build`,
produzindo `INSTALLED_WRAPPER_FAILED`/"Stale checked receipt" por si só,
não um achado novo). Estado final (após reversão da instrumentação e com
a correção do Achado 1): `TYPECHECK: CLEAN`, `ADMISSION: CLEAN`,
`EMISSION` native0 em ambos os alvos. `npm run test:consumer` final:
native1, `R014_ENTRY_REJECTED` (Achado 2, esperado). Nenhum rerun de
lint/typecheck/units/build completo nem de `test:postgres-js-adapter`
(source real) — já confirmados limpos em R10, nenhuma alteração de
produção (`src/`) nesta autoria que os invalide.

### Cleanup nesta mesma execução

Dois resíduos próprios foram gerados e removidos nesta mesma sessão,
ambos causados por truncar a saída de comandos de diagnóstico
(`| head -c ...`), que entrega `SIGPIPE` ao processo Node e pode
interrompê-lo antes do cleanup normal:

- `.checked-lease/` órfão (`packages/tenancy/.checked-lease/owner.json`,
  pid confirmado morto via `ps -p` antes de remover) — removido por
  identificação de ownership (pid do próprio owner.json, não um ID
  arbitrário).
- Containers/network Docker residuais nomeados `rls004-c-*`/`rls004-n-*`
  (dois pares, hashes `4ac39fe5...`/`6b3f55c7...`) — removidos por nome
  próprio da convenção do fixture-runner (`docker rm -f`/`docker network rm`),
  sem tocar `external-consumer-dev-postgres-1` (pré-existente, confirmado intocado
  por `docker ps -a`/`docker network ls` após a remoção).

Diretórios/arquivos efêmeros de `HOME`/`TMPDIR`/npm config criados para o
ambiente saneado desta sessão (fora do repositório) também removidos.
Nenhum resíduo físico desta autoria permanece.

### Manifest candidato R11 — 34 inputs após F024-R10-01 (achado 1)

Agregado SHA256: `4b122092d0fc48e20548aa8645047ce8bec3a70bb40724774c1470d1ac9ec319`.
Algoritmo: SHA256 dos bytes UTF-8 da concatenação lexical dos paths únicos:
`path + NUL + sha256(bytes do arquivo) + LF`. Mesmos 34 paths R10; delivery
excluído para evitar autorreferência; não é receipt nem PASS. Histórico R10
permanece `32355fd9d384c06c25c71b3e24fe5a96e51634155b98f21bf96a586608f7836c`;
todas as tabelas R1–R10/32/34 acima são imutáveis. **Único delta contra
R10:** `packages/tenancy/tests/installed-consumer.integration.ts`
(a correção do Achado 1). `packages/tenancy/tests/support/installed-consumer.ts`
confirmado **byte a byte idêntico** a R10 (`e7b4e95fd697a52b6451b7e42ba35cb68b8c57dab6a761735203e09f8a2e1178`,
inalterado) — a instrumentação usada ali foi revertida por completo.

| Path | SHA256 candidato R11 |
| --- | --- |
| `README.md` | `d7ec4441c0c9f7e0ada08afa48850003c20e0908e9c39a9814265764589877a5` |
| `docs/architecture.md` | `af3f415fd1cd1ff945321412f0d002a2a4f9767fc4f4176d569509a1de5aa62c` |
| `docs/compatibility.md` | `2762b214d729429df90355cd5616873fad052fe6e7dccc8b779c7f9fa77c1cc9` |
| `docs/security.md` | `59ab65cd12703bf96cdf5b0b08c787599eb49b9bb26d1edc7ad6b3fa91831bbe` |
| `fixtures/consumers/core-only/src/main.ts` | `ff41d00287f4485bb4a0c6f7dd47275e9bcebb389490152ad611cb2eb1219ec0` |
| `fixtures/consumers/postgres-js-esm/package.json` | `5a988439f8cf1013e2e8d977e1c5bf9e45e17db41e153dbf3097deba9f90c745` |
| `fixtures/consumers/postgres-js-esm/src/main.ts` | `561654dc0c2aef81af5eda7f16df82793d768ecdd2d255b9d678f3a4e844f032` |
| `fixtures/consumers/postgres-js-esm/tsconfig.json` | `b1d88a2a07237ca63deb9d622ce84bcb68df6bdd77c934f01d3438d2327fbc17` |
| `package-lock.json` | `a1591903d6dbea44de470a59ee9f2d35a4b45e2067351e53d0bfb369fe925ccf` |
| `package.json` | `ff8c25a190561f426f3af787c0dda062a2fae01984fd3e26c73049f7e0aea2bc` |
| `packages/tenancy/package.json` | `3958ad1c4360c114aea441e8208a240673fdf76b9bbc48d0d84cbd682a4ea7a5` |
| `packages/tenancy/scripts/checked-tooling.test.mjs` | `1a292df0d60ba95587c2d93bfdaec47d4a7450b970c98b8869c4a2c123654ebe` |
| `packages/tenancy/scripts/compile-checked.mjs` | `9c31a39314a34176db6497b9f08b9ed9a068400b6d025d19d05d3d501e5c8918` |
| `packages/tenancy/scripts/run-consumer.mjs` | `6d0328f2e9928f01fdab9ccb68a86ab4e97894eaa3b174afa26d31cb2777be42` |
| `packages/tenancy/scripts/run-tests.mjs` | `8fc2edd578db851bea0c5690128bb0678df3800bebd40b757c430e71bcc0e7fb` |
| `packages/tenancy/src/postgres-js/capture.ts` | `0442e495ad391011e55be7250798416e49c1e5900c6f3d6576013171ff49da8b` |
| `packages/tenancy/src/postgres-js/contracts.ts` | `b8da013237167ad5dc8a82e3212c736c6a82085cf58a4898a8318172cae4e165` |
| `packages/tenancy/src/postgres-js/errors.ts` | `0f7c4dc27d8488a8877c3146eaac900ad5c3ca0468bd4128dabe6923d1ab60b0` |
| `packages/tenancy/src/postgres-js/executor.ts` | `189012884d8ffdab281fbed29cfbe9106b235d7f96445b7e958db3f74ddd50e9` |
| `packages/tenancy/src/postgres-js/index.ts` | `b40ea5a85a0603f85d7f84a54920d70b9279330f1772eb29c948a9ffe0b26517` |
| `packages/tenancy/src/postgres-js/ownership.ts` | `2263ed84f4355192d31636e439b462948ee7cbed1256cab4b9f0a08056ef8c9d` |
| `packages/tenancy/src/postgres-js/transaction.ts` | `e48fa55d2f6dfb083e36bb121061ca8295dfaa959569fb6a1fe1cef833914584` |
| `packages/tenancy/tests/installed-consumer.integration.ts` | `a0d0b2728496818283bb49bc1d4b3b1ad1afa3fb5fdff358ceb416d384fc4c8b` |
| `packages/tenancy/tests/package-content.test.ts` | `58c929131a79b37a9c1185d94cb5318835252efde44e87d3306372d3fa66a8b4` |
| `packages/tenancy/tests/postgres-js-adapter.integration.ts` | `dfb2ae90b4d4d8d1d963eb59a8f8a1c868794738b85d023ee459d682ebac5251` |
| `packages/tenancy/tests/postgres-js-adapter.test.ts` | `67e2ccaf58deb191d5a052b51b2aec7392f7f5f837a8fa8d9004f9ac3a43594f` |
| `packages/tenancy/tests/postgres-js-adapter.types.ts` | `31285a0ca9476c9853fa24e7efa34d896165bda9bd9ed5fde6cf56bd67b9e65a` |
| `packages/tenancy/tests/postgres-js-ownership.test.ts` | `c55e1b37235a1c5a9dd5aff8423534d9c90794953edeaf648c24e4f8c5db472a` |
| `packages/tenancy/tests/postgres-js-protocol.test.ts` | `63bbf9d71c869fa0fb5207179f51e380379e51a7192701d4d25e9ebc58473b53` |
| `packages/tenancy/tests/support/installed-consumer.ts` | `e7b4e95fd697a52b6451b7e42ba35cb68b8c57dab6a761735203e09f8a2e1178` |
| `packages/tenancy/tests/support/postgres-js-adapter-cases.ts` | `8abfa9bdb238845d1b7dbac095eaf435604f0aeeb1cca5867e60e21b67382cb6` |
| `packages/tenancy/tests/support/postgres-js-adapter-installed.ts` | `039f1b3b598e9e3676d53d7d316128428666c24d792525bff0e84ab812a88901` |
| `packages/tenancy/tests/support/postgres-js-wire-witness.ts` | `726029fd79420b238eebf8f947a671602bf7cd1d6f89de4a0a03dc9c1551d48e` |
| `packages/tenancy/tests/support/supported-subpaths.ts` | `4cb4fb2c4aa857d1e58cff0bbd266a4f221015385ba6a0bcefa0d3e3b3ebe93f` |

**STOP para o coordenador** (não é STOP de QA — esta rodada foi Dev, não
QA): Achado 1 corrigido e revalidado nesta própria autoria; Achado 2
(catálogo `postgresJsNegativeCodes024`, dois códigos TS esperados
incorretos) identificado com evidência reprodutível, mas **fora do
ALLOWWRITE** desta rodada — requer autorização explícita adicional do
coordenador para tocar `postgres-js-adapter-installed.ts` antes de
qualquer nova tentativa de correção. Nenhum commit/push/PR/autoaprovação;
nenhuma alteração de story/ledger/status. Memória consultada: sim —
contexto do coordenador (delivery024, R1-R10, F024-R10-01) e os próprios
documentos de evidência R10 lidos integralmente nesta sessão; nenhuma
consulta externa necessária além da leitura cruzada do próprio
repositório e da reprodução real dos gates.

## Remediação F024-R10-01 (achado 2) — candidato R12, coordenador

**Autoria pelo coordenador**, após verificação do claim do Dev. O Dev (R11)
corrigiu o Achado 1 e trouxe o Achado 2 ao coordenador em vez de tocar um
arquivo fora do seu ALLOWWRITE (`tests/support/postgres-js-adapter-installed.ts`).
Achado 2: o catálogo `postgresJsNegativeCodes024` registrava `pj024-reserved`
e `pj024-native-sql` com o código TypeScript esperado `TS2740`, mas o tsc
7.0.2 pinado real emite `TS2322` para ambos (conforme reprodução do Dev).
Conferido por leitura: o catálogo já usa `TS2322` para casos vizinhos de
forma idêntica (`pj024-result`, `pj024-sync`, `pj024-ownership`,
`pj024-profile`, `pj024-promise-result`), tornando o claim plausível e
consistente com o padrão do arquivo.

Alteração única em `packages/tenancy/tests/support/postgres-js-adapter-installed.ts`
(linha 18): `TS2740` → `TS2322` para as duas entradas `pj024-reserved` e
`pj024-native-sql`. Nenhuma outra entrada do catálogo, nenhuma outra linha e
nenhum outro arquivo tocados.

Nenhum gate executado por esta autoria (o Dev já havia confirmado o código
real via reprodução em R11); apenas leitura, patch estático e hash. Core21,
produção7 e históricos R1–R11 preservados por hash. Memória consultada: sim,
contexto do coordenador e achado F024-R10-01/achado2 reaproveitados.

**STOP para QA11 independente**, em sessão nova.

## Manifest candidato R12 — 34 inputs após F024-R10-01 (achado 2)

Agregado SHA256: `e6d1d5c1e47097f115458adbb893f1c1b53cb7e4705e84cbbce5538a41e01424`.
Algoritmo: SHA256 dos bytes UTF-8 da concatenação lexical dos paths únicos:
`path + NUL + sha256(bytes do arquivo) + LF`. Mesmos 34 paths R11; delivery
excluído para evitar autorreferência; não é receipt nem PASS. Histórico R11
permanece `4b122092d0fc48e20548aa8645047ce8bec3a70bb40724774c1470d1ac9ec319`;
todas as tabelas R1–R11/32/34 acima são imutáveis. Único delta contra R11:
`packages/tenancy/tests/support/postgres-js-adapter-installed.ts`.

| Path | SHA256 candidato R12 |
| --- | --- |
| `README.md` | `d7ec4441c0c9f7e0ada08afa48850003c20e0908e9c39a9814265764589877a5` |
| `docs/architecture.md` | `af3f415fd1cd1ff945321412f0d002a2a4f9767fc4f4176d569509a1de5aa62c` |
| `docs/compatibility.md` | `2762b214d729429df90355cd5616873fad052fe6e7dccc8b779c7f9fa77c1cc9` |
| `docs/security.md` | `59ab65cd12703bf96cdf5b0b08c787599eb49b9bb26d1edc7ad6b3fa91831bbe` |
| `fixtures/consumers/core-only/src/main.ts` | `ff41d00287f4485bb4a0c6f7dd47275e9bcebb389490152ad611cb2eb1219ec0` |
| `fixtures/consumers/postgres-js-esm/package.json` | `5a988439f8cf1013e2e8d977e1c5bf9e45e17db41e153dbf3097deba9f90c745` |
| `fixtures/consumers/postgres-js-esm/src/main.ts` | `561654dc0c2aef81af5eda7f16df82793d768ecdd2d255b9d678f3a4e844f032` |
| `fixtures/consumers/postgres-js-esm/tsconfig.json` | `b1d88a2a07237ca63deb9d622ce84bcb68df6bdd77c934f01d3438d2327fbc17` |
| `package-lock.json` | `a1591903d6dbea44de470a59ee9f2d35a4b45e2067351e53d0bfb369fe925ccf` |
| `package.json` | `ff8c25a190561f426f3af787c0dda062a2fae01984fd3e26c73049f7e0aea2bc` |
| `packages/tenancy/package.json` | `3958ad1c4360c114aea441e8208a240673fdf76b9bbc48d0d84cbd682a4ea7a5` |
| `packages/tenancy/scripts/checked-tooling.test.mjs` | `1a292df0d60ba95587c2d93bfdaec47d4a7450b970c98b8869c4a2c123654ebe` |
| `packages/tenancy/scripts/compile-checked.mjs` | `9c31a39314a34176db6497b9f08b9ed9a068400b6d025d19d05d3d501e5c8918` |
| `packages/tenancy/scripts/run-consumer.mjs` | `6d0328f2e9928f01fdab9ccb68a86ab4e97894eaa3b174afa26d31cb2777be42` |
| `packages/tenancy/scripts/run-tests.mjs` | `8fc2edd578db851bea0c5690128bb0678df3800bebd40b757c430e71bcc0e7fb` |
| `packages/tenancy/src/postgres-js/capture.ts` | `0442e495ad391011e55be7250798416e49c1e5900c6f3d6576013171ff49da8b` |
| `packages/tenancy/src/postgres-js/contracts.ts` | `b8da013237167ad5dc8a82e3212c736c6a82085cf58a4898a8318172cae4e165` |
| `packages/tenancy/src/postgres-js/errors.ts` | `0f7c4dc27d8488a8877c3146eaac900ad5c3ca0468bd4128dabe6923d1ab60b0` |
| `packages/tenancy/src/postgres-js/executor.ts` | `189012884d8ffdab281fbed29cfbe9106b235d7f96445b7e958db3f74ddd50e9` |
| `packages/tenancy/src/postgres-js/index.ts` | `b40ea5a85a0603f85d7f84a54920d70b9279330f1772eb29c948a9ffe0b26517` |
| `packages/tenancy/src/postgres-js/ownership.ts` | `2263ed84f4355192d31636e439b462948ee7cbed1256cab4b9f0a08056ef8c9d` |
| `packages/tenancy/src/postgres-js/transaction.ts` | `e48fa55d2f6dfb083e36bb121061ca8295dfaa959569fb6a1fe1cef833914584` |
| `packages/tenancy/tests/installed-consumer.integration.ts` | `a0d0b2728496818283bb49bc1d4b3b1ad1afa3fb5fdff358ceb416d384fc4c8b` |
| `packages/tenancy/tests/package-content.test.ts` | `58c929131a79b37a9c1185d94cb5318835252efde44e87d3306372d3fa66a8b4` |
| `packages/tenancy/tests/postgres-js-adapter.integration.ts` | `dfb2ae90b4d4d8d1d963eb59a8f8a1c868794738b85d023ee459d682ebac5251` |
| `packages/tenancy/tests/postgres-js-adapter.test.ts` | `67e2ccaf58deb191d5a052b51b2aec7392f7f5f837a8fa8d9004f9ac3a43594f` |
| `packages/tenancy/tests/postgres-js-adapter.types.ts` | `31285a0ca9476c9853fa24e7efa34d896165bda9bd9ed5fde6cf56bd67b9e65a` |
| `packages/tenancy/tests/postgres-js-ownership.test.ts` | `c55e1b37235a1c5a9dd5aff8423534d9c90794953edeaf648c24e4f8c5db472a` |
| `packages/tenancy/tests/postgres-js-protocol.test.ts` | `63bbf9d71c869fa0fb5207179f51e380379e51a7192701d4d25e9ebc58473b53` |
| `packages/tenancy/tests/support/installed-consumer.ts` | `e7b4e95fd697a52b6451b7e42ba35cb68b8c57dab6a761735203e09f8a2e1178` |
| `packages/tenancy/tests/support/postgres-js-adapter-cases.ts` | `8abfa9bdb238845d1b7dbac095eaf435604f0aeeb1cca5867e60e21b67382cb6` |
| `packages/tenancy/tests/support/postgres-js-adapter-installed.ts` | `501d1d7dff70011be668c471596df15a90313d23d947fd3d98b9b43a03810b20` |
| `packages/tenancy/tests/support/postgres-js-wire-witness.ts` | `726029fd79420b238eebf8f947a671602bf7cd1d6f89de4a0a03dc9c1551d48e` |
| `packages/tenancy/tests/support/supported-subpaths.ts` | `4cb4fb2c4aa857d1e58cff0bbd266a4f221015385ba6a0bcefa0d3e3b3ebe93f` |

## Remediação F024-R11-01 — candidato R13, cópia sintética hardcoded não sincronizada

**Autoria pelo coordenador.** A QA R11 confirmou que os dois achados de
F024-R10-01 resolvem `R014_ENTRY_REJECTED` de verdade (consumer **e**
example passaram pela primeira vez em toda a história da story024), mas
encontrou **F024-R11-01**: a correção do achado 2 (coordenador, R12) deixou
de sincronizar um array `codes` independente e hardcoded em
`packages/tenancy/tests/package-content.test.ts:960` (comentado no próprio
código como "REPORT DATA ONLY: independent literals, never executed
database evidence"), que ainda registrava `TS2740` nos dois índices
correspondentes a `pj024-reserved`/`pj024-native-sql`. Regressão de
2224/2224 para 2194/2224 nas units. **Falha própria do coordenador**: a
remediação anterior (R12) não executou nenhum gate antes da entrega,
exatamente o que teria revelado esse mismatch.

Alteração única em `packages/tenancy/tests/package-content.test.ts`
(linha 960, array `codes`): os dois índices correspondentes (posições 9 e
10, 0-based) trocados de `TS2740` para `TS2322`, alinhando com o catálogo
`postgresJsNegativeCodes024` já corrigido. Confirmado por grep recursivo em
`packages/`: zero ocorrências remanescentes de `TS2740` em todo o pacote.

**Desta vez os gates FORAM executados pelo coordenador antes da entrega**
(lição da falha acima): `npm run lint` CLEAN/native0; `npm run typecheck`
CLEAN/native0, 0 diagnostics; `npm run build` (via
`scripts/compile-checked.mjs build`) native0, 94 artifacts; `npm test`
(units completas) — **2224/2224 pass, 0 fail**, confirmando a regressão
F024-R11-01 sanada sem efeitos colaterais. (Uma primeira tentativa de rodar
os gates num ambiente `env -i` excessivamente estrito produziu uma falha
espúria do self-test `checked-tooling.test.mjs` — "Unsafe patch parent" —
por usar diretórios `HOME`/`TMPDIR` diferentes entre a etapa de build e a
etapa de teste; corrigido reexecutando ambas as etapas no mesmo ambiente, e
depois também confirmado em shell normal. Não é um achado de produto, é
falha de instrumentação do próprio coordenador, registrada aqui por
transparência, não repetida.) Nenhum gate de SQL/Docker (`test:postgres-js-adapter`/
`test:consumer`/`test:example`) foi re-executado por esta autoria — já
confirmados limpos em R11 e não invalidados por uma mudança de 2 literais
num arquivo de teste sem relação com esses lanes.

Core21, produção7 e históricos R1–R11 preservados por hash (relatório R11
`3da8ca80bdb670b5a0ac43741e75fb3f13a1d21c8887deddec7b8cc8e3b6ee5c`). Memória
consultada: sim, contexto do coordenador e findings F024-R10-01/F024-R11-01
reaproveitados.

**STOP para QA12 independente**, em sessão nova.

## Manifest candidato R13 — 34 inputs após F024-R11-01

Agregado SHA256: `bb4187fcb685d2355f985eb7a1da2b06c4f27d36392b61966e4c5ffa52160fff`.
Algoritmo: SHA256 dos bytes UTF-8 da concatenação lexical dos paths únicos:
`path + NUL + sha256(bytes do arquivo) + LF`. Mesmos 34 paths R12; delivery
excluído para evitar autorreferência; não é receipt nem PASS. Histórico R12
permanece `e6d1d5c1e47097f115458adbb893f1c1b53cb7e4705e84cbbce5538a41e01424`;
todas as tabelas R1–R12/32/34 acima são imutáveis. Único delta contra R12:
`packages/tenancy/tests/package-content.test.ts`.

| Path | SHA256 candidato R13 |
| --- | --- |
| `README.md` | `d7ec4441c0c9f7e0ada08afa48850003c20e0908e9c39a9814265764589877a5` |
| `docs/architecture.md` | `af3f415fd1cd1ff945321412f0d002a2a4f9767fc4f4176d569509a1de5aa62c` |
| `docs/compatibility.md` | `2762b214d729429df90355cd5616873fad052fe6e7dccc8b779c7f9fa77c1cc9` |
| `docs/security.md` | `59ab65cd12703bf96cdf5b0b08c787599eb49b9bb26d1edc7ad6b3fa91831bbe` |
| `fixtures/consumers/core-only/src/main.ts` | `ff41d00287f4485bb4a0c6f7dd47275e9bcebb389490152ad611cb2eb1219ec0` |
| `fixtures/consumers/postgres-js-esm/package.json` | `5a988439f8cf1013e2e8d977e1c5bf9e45e17db41e153dbf3097deba9f90c745` |
| `fixtures/consumers/postgres-js-esm/src/main.ts` | `561654dc0c2aef81af5eda7f16df82793d768ecdd2d255b9d678f3a4e844f032` |
| `fixtures/consumers/postgres-js-esm/tsconfig.json` | `b1d88a2a07237ca63deb9d622ce84bcb68df6bdd77c934f01d3438d2327fbc17` |
| `package-lock.json` | `a1591903d6dbea44de470a59ee9f2d35a4b45e2067351e53d0bfb369fe925ccf` |
| `package.json` | `ff8c25a190561f426f3af787c0dda062a2fae01984fd3e26c73049f7e0aea2bc` |
| `packages/tenancy/package.json` | `3958ad1c4360c114aea441e8208a240673fdf76b9bbc48d0d84cbd682a4ea7a5` |
| `packages/tenancy/scripts/checked-tooling.test.mjs` | `1a292df0d60ba95587c2d93bfdaec47d4a7450b970c98b8869c4a2c123654ebe` |
| `packages/tenancy/scripts/compile-checked.mjs` | `9c31a39314a34176db6497b9f08b9ed9a068400b6d025d19d05d3d501e5c8918` |
| `packages/tenancy/scripts/run-consumer.mjs` | `6d0328f2e9928f01fdab9ccb68a86ab4e97894eaa3b174afa26d31cb2777be42` |
| `packages/tenancy/scripts/run-tests.mjs` | `8fc2edd578db851bea0c5690128bb0678df3800bebd40b757c430e71bcc0e7fb` |
| `packages/tenancy/src/postgres-js/capture.ts` | `0442e495ad391011e55be7250798416e49c1e5900c6f3d6576013171ff49da8b` |
| `packages/tenancy/src/postgres-js/contracts.ts` | `b8da013237167ad5dc8a82e3212c736c6a82085cf58a4898a8318172cae4e165` |
| `packages/tenancy/src/postgres-js/errors.ts` | `0f7c4dc27d8488a8877c3146eaac900ad5c3ca0468bd4128dabe6923d1ab60b0` |
| `packages/tenancy/src/postgres-js/executor.ts` | `189012884d8ffdab281fbed29cfbe9106b235d7f96445b7e958db3f74ddd50e9` |
| `packages/tenancy/src/postgres-js/index.ts` | `b40ea5a85a0603f85d7f84a54920d70b9279330f1772eb29c948a9ffe0b26517` |
| `packages/tenancy/src/postgres-js/ownership.ts` | `2263ed84f4355192d31636e439b462948ee7cbed1256cab4b9f0a08056ef8c9d` |
| `packages/tenancy/src/postgres-js/transaction.ts` | `e48fa55d2f6dfb083e36bb121061ca8295dfaa959569fb6a1fe1cef833914584` |
| `packages/tenancy/tests/installed-consumer.integration.ts` | `a0d0b2728496818283bb49bc1d4b3b1ad1afa3fb5fdff358ceb416d384fc4c8b` |
| `packages/tenancy/tests/package-content.test.ts` | `becbce00c908036bf92ac8a2bd171a73310d818377643fd147ef50e6f7c0c5a0` |
| `packages/tenancy/tests/postgres-js-adapter.integration.ts` | `dfb2ae90b4d4d8d1d963eb59a8f8a1c868794738b85d023ee459d682ebac5251` |
| `packages/tenancy/tests/postgres-js-adapter.test.ts` | `67e2ccaf58deb191d5a052b51b2aec7392f7f5f837a8fa8d9004f9ac3a43594f` |
| `packages/tenancy/tests/postgres-js-adapter.types.ts` | `31285a0ca9476c9853fa24e7efa34d896165bda9bd9ed5fde6cf56bd67b9e65a` |
| `packages/tenancy/tests/postgres-js-ownership.test.ts` | `c55e1b37235a1c5a9dd5aff8423534d9c90794953edeaf648c24e4f8c5db472a` |
| `packages/tenancy/tests/postgres-js-protocol.test.ts` | `63bbf9d71c869fa0fb5207179f51e380379e51a7192701d4d25e9ebc58473b53` |
| `packages/tenancy/tests/support/installed-consumer.ts` | `e7b4e95fd697a52b6451b7e42ba35cb68b8c57dab6a761735203e09f8a2e1178` |
| `packages/tenancy/tests/support/postgres-js-adapter-cases.ts` | `8abfa9bdb238845d1b7dbac095eaf435604f0aeeb1cca5867e60e21b67382cb6` |
| `packages/tenancy/tests/support/postgres-js-adapter-installed.ts` | `501d1d7dff70011be668c471596df15a90313d23d947fd3d98b9b43a03810b20` |
| `packages/tenancy/tests/support/postgres-js-wire-witness.ts` | `726029fd79420b238eebf8f947a671602bf7cd1d6f89de4a0a03dc9c1551d48e` |
| `packages/tenancy/tests/support/supported-subpaths.ts` | `4cb4fb2c4aa857d1e58cff0bbd266a4f221015385ba6a0bcefa0d3e3b3ebe93f` |

## Investigação F024-R12-01 — candidato R14, causa raiz: receipt stale, não resíduo de TMP

**Autoria Dev024 (subagente), mandato do coordenador.** Hipótese de partida do
coordenador (resíduo de outras sessões em
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/`
colidindo com `owned.assertOwner()`/`directory(TMP)`) **refutada por leitura
de código**: `assertOwner()` (`compile-checked.mjs:43-52`) opera inteiramente
sobre `packageRoot/.checked-lease` (dev/ino do próprio diretório e do
`owner.json`), sem ler conteúdo de `TMP`; `directory(TMP)`
(`run-consumer.mjs:19-24`) apenas confirma que `TMP` em si é um diretório
real não-symlink (`lstatSync`/`realpathSync`), sem enumerar entradas nem
contar resíduos. Nenhuma das duas funções tem qualquer dependência do que
existe dentro de `TMP` além do próprio `TMP`.

**Causa raiz real, confirmada por reprodução instrumentada**: `snapshot()`
(`type-diagnostics.mjs:107-125`) inclui `scripts/` (além de `src/`/`tests/`)
no conjunto de inputs hasheados para `.checked-test-receipt.json` e
`.checked-build-receipt.json`. `run-consumer.mjs`/`run-example.mjs` chamam
`verifyReceipt(packageRoot, 'test')`/`'build'` em runtime
(`run-consumer.mjs:255`); qualquer alteração em `scripts/`/`src/`/`tests/`
**depois** da última preparação desses receipts e **antes** da invocação do
wrapper invalida ambos silenciosamente — o catch final
(`run-consumer.mjs:380-397`) suprime deliberadamente a mensagem real,
emitindo apenas `INSTALLED_WRAPPER_FAILED` por design (nunca expõe stack,
proof, authority ou argv). F024-R12-01 é esse sintoma genérico; a causa
exata (o que exatamente ficou stale no ambiente da QA R12 entre a geração
dos receipts e a chamada de `test:consumer`) não foi nem podia ser
reconstituída retroativamente por esta investigação — não há diff
disponível do estado exato do working tree naquele instante — mas o
mecanismo estrutural está provado: regenerar `.checked-test-receipt.json`
e `.checked-build-receipt.json` (`node scripts/compile-checked.mjs test` /
`build`) imediatamente antes de `test:consumer`/`test:example`, sem
qualquer escrita intermediária em `scripts/`/`src/`/`tests/`/`compat/`,
torna ambos os comandos determinísticos e verdes.

**Achado secundário, comportamento correto por design (não é bug)**: `node
scripts/run-example.mjs` sem `--artifact` sempre falha
(`INSTALLED_WRAPPER_REJECTED` em `publicArguments`, `run-consumer.mjs:92`
exige `mode === 'consumer'` quando `argv.length === 0`) — o modo `example`
exige explicitamente `--artifact <tgz>`. Além disso, o tgz fornecido precisa
ser o artefato canônico retido de um `test:consumer` bem-sucedido (a própria
authority do pacote recomputada internamente via `capturePackAuthority`), e
não um `npm pack` externo avulso: um tgz externo (mesmo com conteúdo
funcionalmente idêntico) produz `IDENTITY_MISMATCH` com todas as lanes
`BLOCKED`/`NOT_RUN`. Confirmado reproduzindo ambos os casos.

**Instrumentação reversível e bounded mantida** (mesmo padrão de
F024-R10-01): em `run-consumer.mjs`, uma flag `r014Debug` capturada de
`process.env.R014_DEBUG === '1'` **antes** da limpeza de `process.env` em
`prepareInstalledEnvironment` (que apaga todas as variáveis, inclusive a
própria flag, se lida depois), e um `console.error('R014_DEBUG', ...)`
condicional no catch final, nunca ativo por padrão, nunca ativo sem a env
var explícita, sem alterar nenhum caminho de sucesso/retenção/cleanup.
`run-example.mjs` não precisou de alteração (delega inteiramente para
`runInstalledLane`). Usada para diagnosticar: 1) `ENOENT npmrc` (erro da
própria instrumentação de reprodução desta sessão, não do produto); 2)
`Stale checked receipt: inputs changed` em `verifyReceipt` (causa raiz real,
descrita acima); 3) `INSTALLED_WRAPPER_REJECTED` em `publicArguments`
(achado secundário acima).

**Validação completa em ambiente saneado**, prefixo TMP aprovado
(`HOME`/`TMPDIR` próprios sob
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/`), Node
`26.13.0`/npm `11.20.0` pinados, receipts regenerados imediatamente antes de
cada gate dependente, sem escrita intermediária em `scripts/`/`src/`/`tests/`:

| Execução | Exit | Resultado |
| --- | --- | --- |
| `npm run lint` | 0 | CLEAN/native0, 0 warnings/errors |
| `npm run typecheck` | 0 | CLEAN/native0, 0 diagnostics |
| `npm run test:tooling` | 0 | 29/29 pass |
| `npm test` (units completas, do zero) | 0 | **2224/2224 pass, 0 fail** |
| `npm run build` | 0 | CLEAN, 94 artifacts |
| `npm run test:postgres-js-adapter` (Docker/Postgres real) | 0 | `failed:false`, 24 resources fechados, 4/4 witnesses corretos |
| `npm run test:consumer` | 0 | **PASS** (`R014_ENTRY_CHECKED_NOT_QA_APPROVED`, outcome `LOCAL_CANDIDATE_READY_FOR_QA`) |
| `node scripts/run-example.mjs --artifact <tgz canônico retido do consumer acima>` | 0 | **PASS** (mesma mensagem informativa) |

Cleanup: todos os `014-run-*`/`014-control-*` e diretórios `HOME`/`TMPDIR`
efêmeros criados por esta sessão (prefixos `dev024-r12*`/`dev024-r14*`,
todos com ownership confirmado desta própria sessão — processos síncronos
já encerrados) removidos fisicamente ao final; nenhum diretório de outra
sessão/projeto (`go-nest-full01-*` ou qualquer `014-run-*` pré-existente)
foi tocado, lido além de `ls`/`.014-owner.json` para checagem de ownership,
ou removido.

## Manifest candidato R14 — 34 inputs, único delta: instrumentação de diagnóstico em `run-consumer.mjs`

Agregado SHA256: `91dc9b27e0b3c4d91c30b1a710a1f93299036b0280a26cda6f9d8f1106fff355`.
Algoritmo idêntico a R13 (validado reproduzindo o agregado R13 a partir da
tabela publicada antes de computar R14). Mesmos 34 paths R12/R13; delivery
excluído para evitar autorreferência; não é receipt nem PASS. Único delta
contra R13: `packages/tenancy/scripts/run-consumer.mjs` (instrumentação
`R014_DEBUG` reversível, descrita acima; nenhuma mudança de comportamento
quando a env var está ausente/diferente de `'1'`).

| Path | SHA256 candidato R14 |
| --- | --- |
| `README.md` | `d7ec4441c0c9f7e0ada08afa48850003c20e0908e9c39a9814265764589877a5` |
| `docs/architecture.md` | `af3f415fd1cd1ff945321412f0d002a2a4f9767fc4f4176d569509a1de5aa62c` |
| `docs/compatibility.md` | `2762b214d729429df90355cd5616873fad052fe6e7dccc8b779c7f9fa77c1cc9` |
| `docs/security.md` | `59ab65cd12703bf96cdf5b0b08c787599eb49b9bb26d1edc7ad6b3fa91831bbe` |
| `fixtures/consumers/core-only/src/main.ts` | `ff41d00287f4485bb4a0c6f7dd47275e9bcebb389490152ad611cb2eb1219ec0` |
| `fixtures/consumers/postgres-js-esm/package.json` | `5a988439f8cf1013e2e8d977e1c5bf9e45e17db41e153dbf3097deba9f90c745` |
| `fixtures/consumers/postgres-js-esm/src/main.ts` | `561654dc0c2aef81af5eda7f16df82793d768ecdd2d255b9d678f3a4e844f032` |
| `fixtures/consumers/postgres-js-esm/tsconfig.json` | `b1d88a2a07237ca63deb9d622ce84bcb68df6bdd77c934f01d3438d2327fbc17` |
| `package-lock.json` | `a1591903d6dbea44de470a59ee9f2d35a4b45e2067351e53d0bfb369fe925ccf` |
| `package.json` | `ff8c25a190561f426f3af787c0dda062a2fae01984fd3e26c73049f7e0aea2bc` |
| `packages/tenancy/package.json` | `3958ad1c4360c114aea441e8208a240673fdf76b9bbc48d0d84cbd682a4ea7a5` |
| `packages/tenancy/scripts/checked-tooling.test.mjs` | `1a292df0d60ba95587c2d93bfdaec47d4a7450b970c98b8869c4a2c123654ebe` |
| `packages/tenancy/scripts/compile-checked.mjs` | `9c31a39314a34176db6497b9f08b9ed9a068400b6d025d19d05d3d501e5c8918` |
| `packages/tenancy/scripts/run-consumer.mjs` | `5a8a82814dfb99934d553703fbe02107da89f0e03976ed221633fa72766f7d85` |
| `packages/tenancy/scripts/run-tests.mjs` | `8fc2edd578db851bea0c5690128bb0678df3800bebd40b757c430e71bcc0e7fb` |
| `packages/tenancy/src/postgres-js/capture.ts` | `0442e495ad391011e55be7250798416e49c1e5900c6f3d6576013171ff49da8b` |
| `packages/tenancy/src/postgres-js/contracts.ts` | `b8da013237167ad5dc8a82e3212c736c6a82085cf58a4898a8318172cae4e165` |
| `packages/tenancy/src/postgres-js/errors.ts` | `0f7c4dc27d8488a8877c3146eaac900ad5c3ca0468bd4128dabe6923d1ab60b0` |
| `packages/tenancy/src/postgres-js/executor.ts` | `189012884d8ffdab281fbed29cfbe9106b235d7f96445b7e958db3f74ddd50e9` |
| `packages/tenancy/src/postgres-js/index.ts` | `b40ea5a85a0603f85d7f84a54920d70b9279330f1772eb29c948a9ffe0b26517` |
| `packages/tenancy/src/postgres-js/ownership.ts` | `2263ed84f4355192d31636e439b462948ee7cbed1256cab4b9f0a08056ef8c9d` |
| `packages/tenancy/src/postgres-js/transaction.ts` | `e48fa55d2f6dfb083e36bb121061ca8295dfaa959569fb6a1fe1cef833914584` |
| `packages/tenancy/tests/installed-consumer.integration.ts` | `a0d0b2728496818283bb49bc1d4b3b1ad1afa3fb5fdff358ceb416d384fc4c8b` |
| `packages/tenancy/tests/package-content.test.ts` | `becbce00c908036bf92ac8a2bd171a73310d818377643fd147ef50e6f7c0c5a0` |
| `packages/tenancy/tests/postgres-js-adapter.integration.ts` | `dfb2ae90b4d4d8d1d963eb59a8f8a1c868794738b85d023ee459d682ebac5251` |
| `packages/tenancy/tests/postgres-js-adapter.test.ts` | `67e2ccaf58deb191d5a052b51b2aec7392f7f5f837a8fa8d9004f9ac3a43594f` |
| `packages/tenancy/tests/postgres-js-adapter.types.ts` | `31285a0ca9476c9853fa24e7efa34d896165bda9bd9ed5fde6cf56bd67b9e65a` |
| `packages/tenancy/tests/postgres-js-ownership.test.ts` | `c55e1b37235a1c5a9dd5aff8423534d9c90794953edeaf648c24e4f8c5db472a` |
| `packages/tenancy/tests/postgres-js-protocol.test.ts` | `63bbf9d71c869fa0fb5207179f51e380379e51a7192701d4d25e9ebc58473b53` |
| `packages/tenancy/tests/support/installed-consumer.ts` | `e7b4e95fd697a52b6451b7e42ba35cb68b8c57dab6a761735203e09f8a2e1178` |
| `packages/tenancy/tests/support/postgres-js-adapter-cases.ts` | `8abfa9bdb238845d1b7dbac095eaf435604f0aeeb1cca5867e60e21b67382cb6` |
| `packages/tenancy/tests/support/postgres-js-adapter-installed.ts` | `501d1d7dff70011be668c471596df15a90313d23d947fd3d98b9b43a03810b20` |
| `packages/tenancy/tests/support/postgres-js-wire-witness.ts` | `726029fd79420b238eebf8f947a671602bf7cd1d6f89de4a0a03dc9c1551d48e` |
| `packages/tenancy/tests/support/supported-subpaths.ts` | `4cb4fb2c4aa857d1e58cff0bbd266a4f221015385ba6a0bcefa0d3e3b3ebe93f` |

**STOP:** F024-R12-01 explicada e não reproduzível com receipts frescos;
mecanismo estrutural (receipt stale invalida `test:consumer`/`test:example`
silenciosamente) documentado para evitar recorrência — recomendação: regerar
`test`/`build` receipts imediatamente antes desses dois gates, sempre, sem
etapas intermediárias que escrevam em `scripts/`/`src/`/`tests/`/`compat/`.
Sem commit/push/PR/merge, sem autoaprovação, sem alteração de story/ledger/
status. Decisão de encerramento da story permanece exclusiva do
coordenador/usuário.

## Incidente — QA R13 destruiu conteúdo uncommitted de `run-tests.mjs`, candidato R15

**Não é finding de produto; é incidente operacional, registrado por transparência e porque altera o manifesto do 34º input.**

A sessão QA024 R13, ao tentar reverter uma alteração experimental de 1 byte
que ela mesma fez em `packages/tenancy/scripts/run-tests.mjs` para provar
causalidade de F024-R12-01 (ver achado anterior), rodou `git checkout --`
sobre esse arquivo, que estava **modificado mas nunca commitado** nesta
worktree (branch `opencode/x02`, criada a partir de `cf8d848` com todo o
trabalho de stories subsequentes permanecendo uncommitted). Isso reverteu o
arquivo para o conteúdo exato do commit `cf8d848` (o commit mais antigo
desta branch), **destruindo de forma irrecuperável** qualquer conteúdo que
estivesse lá antes dessa ação.

**Busca exaustiva de recuperação (coordenador), sem sucesso:**
- Histórico completo (`git log --all`), reflog (`git reflog show --all`),
  stash (`git stash list`) — nenhum achado.
- Varredura de blobs "dangling"/inalcançáveis (`git fsck --unreachable
  --dangling`) comparando SHA256 de cada um contra o hash alvo
  (`8fc2edd578db851bea0c5690128bb0678df3800bebd40b757c430e71bcc0e7fb`) —
  nenhum match.
- Worktrees irmãs do mesmo repositório (`x01-cli`, `rls-context`,
  `dev/rls-drizzle` main) — nenhuma tem conteúdo com esse hash; `x01-cli`
  tem sua própria modificação uncommitted diferente e não relacionada.
- Sistema interno de snapshot do opencode (usado para diffs entre
  mensagens, localizado em
  `~/.local/share/opencode/snapshot/a98b0afb.../71cf43e5.../`, identificado
  como o snapshot específico desta worktree por `core.worktree` no
  `config`) — contém apenas os commits reais do git replicados (todos com
  o blob antigo `59e5d50a...`), não capturas incrementais do working tree
  a cada edição de ferramenta.

**Decisão do usuário**: aceitar a versão revertida (committed) como está.
Verificado pelo coordenador antes de perguntar: com o conteúdo revertido,
`npm test` roda **2224/2224 pass, 0 fail**, idêntico ao resultado anterior
— nenhuma quebra funcional observável na cobertura atual da suíte. O hash
desse arquivo nunca havia mudado em nenhuma das 14 rodadas anteriores
(R1–R14) do trabalho desta story — nenhuma correção nossa jamais o tocou;
o conteúdo perdido é anterior e não relacionado ao trabalho de
X02-04/postgres-js, provável resíduo uncommitted de frente anterior nesta
mesma worktree (CLI/stories018-021).

**Nenhuma ação de recuperação adicional será tentada.** O manifesto muda
apenas porque o hash real do arquivo no disco mudou (evento externo ao
nosso processo de remediação, não uma autoria nova de código).

## Manifest candidato R15 — 34 inputs, único delta: `run-tests.mjs` revertido para o conteúdo committed (incidente, não autoria)

Agregado SHA256: `716e18ab9be4246151ec2b35149d31cbd835b1e0456abb20cd59092a647fd291`.
Algoritmo idêntico aos manifestos anteriores. Mesmos 34 paths R14; delivery
excluído para evitar autorreferência; não é receipt nem PASS. Histórico R14
permanece `91dc9b27e0b3c4d91c30b1a710a1f93299036b0280a26cda6f9d8f1106fff355`;
todas as tabelas R1–R14/32/34 acima são imutáveis. Único delta contra R14:
`packages/tenancy/scripts/run-tests.mjs` (revertido ao conteúdo de
`cf8d848` pelo incidente acima, não por autoria de código desta story).
Relatório R13 preservado:
`f13c6a063a5fb322033818b882c49e37c01622e5774aa302ac18c015e136e175`.

| Path | SHA256 candidato R15 |
| --- | --- |
| `README.md` | `d7ec4441c0c9f7e0ada08afa48850003c20e0908e9c39a9814265764589877a5` |
| `docs/architecture.md` | `af3f415fd1cd1ff945321412f0d002a2a4f9767fc4f4176d569509a1de5aa62c` |
| `docs/compatibility.md` | `2762b214d729429df90355cd5616873fad052fe6e7dccc8b779c7f9fa77c1cc9` |
| `docs/security.md` | `59ab65cd12703bf96cdf5b0b08c787599eb49b9bb26d1edc7ad6b3fa91831bbe` |
| `fixtures/consumers/core-only/src/main.ts` | `ff41d00287f4485bb4a0c6f7dd47275e9bcebb389490152ad611cb2eb1219ec0` |
| `fixtures/consumers/postgres-js-esm/package.json` | `5a988439f8cf1013e2e8d977e1c5bf9e45e17db41e153dbf3097deba9f90c745` |
| `fixtures/consumers/postgres-js-esm/src/main.ts` | `561654dc0c2aef81af5eda7f16df82793d768ecdd2d255b9d678f3a4e844f032` |
| `fixtures/consumers/postgres-js-esm/tsconfig.json` | `b1d88a2a07237ca63deb9d622ce84bcb68df6bdd77c934f01d3438d2327fbc17` |
| `package-lock.json` | `a1591903d6dbea44de470a59ee9f2d35a4b45e2067351e53d0bfb369fe925ccf` |
| `package.json` | `ff8c25a190561f426f3af787c0dda062a2fae01984fd3e26c73049f7e0aea2bc` |
| `packages/tenancy/package.json` | `3958ad1c4360c114aea441e8208a240673fdf76b9bbc48d0d84cbd682a4ea7a5` |
| `packages/tenancy/scripts/checked-tooling.test.mjs` | `1a292df0d60ba95587c2d93bfdaec47d4a7450b970c98b8869c4a2c123654ebe` |
| `packages/tenancy/scripts/compile-checked.mjs` | `9c31a39314a34176db6497b9f08b9ed9a068400b6d025d19d05d3d501e5c8918` |
| `packages/tenancy/scripts/run-consumer.mjs` | `5a8a82814dfb99934d553703fbe02107da89f0e03976ed221633fa72766f7d85` |
| `packages/tenancy/scripts/run-tests.mjs` | `59e5d50aed02a6fc2b9c59dab23d562283c108a10f550f5f12bcc0776ebd33b9` |
| `packages/tenancy/src/postgres-js/capture.ts` | `0442e495ad391011e55be7250798416e49c1e5900c6f3d6576013171ff49da8b` |
| `packages/tenancy/src/postgres-js/contracts.ts` | `b8da013237167ad5dc8a82e3212c736c6a82085cf58a4898a8318172cae4e165` |
| `packages/tenancy/src/postgres-js/errors.ts` | `0f7c4dc27d8488a8877c3146eaac900ad5c3ca0468bd4128dabe6923d1ab60b0` |
| `packages/tenancy/src/postgres-js/executor.ts` | `189012884d8ffdab281fbed29cfbe9106b235d7f96445b7e958db3f74ddd50e9` |
| `packages/tenancy/src/postgres-js/index.ts` | `b40ea5a85a0603f85d7f84a54920d70b9279330f1772eb29c948a9ffe0b26517` |
| `packages/tenancy/src/postgres-js/ownership.ts` | `2263ed84f4355192d31636e439b462948ee7cbed1256cab4b9f0a08056ef8c9d` |
| `packages/tenancy/src/postgres-js/transaction.ts` | `e48fa55d2f6dfb083e36bb121061ca8295dfaa959569fb6a1fe1cef833914584` |
| `packages/tenancy/tests/installed-consumer.integration.ts` | `a0d0b2728496818283bb49bc1d4b3b1ad1afa3fb5fdff358ceb416d384fc4c8b` |
| `packages/tenancy/tests/package-content.test.ts` | `becbce00c908036bf92ac8a2bd171a73310d818377643fd147ef50e6f7c0c5a0` |
| `packages/tenancy/tests/postgres-js-adapter.integration.ts` | `dfb2ae90b4d4d8d1d963eb59a8f8a1c868794738b85d023ee459d682ebac5251` |
| `packages/tenancy/tests/postgres-js-adapter.test.ts` | `67e2ccaf58deb191d5a052b51b2aec7392f7f5f837a8fa8d9004f9ac3a43594f` |
| `packages/tenancy/tests/postgres-js-adapter.types.ts` | `31285a0ca9476c9853fa24e7efa34d896165bda9bd9ed5fde6cf56bd67b9e65a` |
| `packages/tenancy/tests/postgres-js-ownership.test.ts` | `c55e1b37235a1c5a9dd5aff8423534d9c90794953edeaf648c24e4f8c5db472a` |
| `packages/tenancy/tests/postgres-js-protocol.test.ts` | `63bbf9d71c869fa0fb5207179f51e380379e51a7192701d4d25e9ebc58473b53` |
| `packages/tenancy/tests/support/installed-consumer.ts` | `e7b4e95fd697a52b6451b7e42ba35cb68b8c57dab6a761735203e09f8a2e1178` |
| `packages/tenancy/tests/support/postgres-js-adapter-cases.ts` | `8abfa9bdb238845d1b7dbac095eaf435604f0aeeb1cca5867e60e21b67382cb6` |
| `packages/tenancy/tests/support/postgres-js-adapter-installed.ts` | `501d1d7dff70011be668c471596df15a90313d23d947fd3d98b9b43a03810b20` |
| `packages/tenancy/tests/support/postgres-js-wire-witness.ts` | `726029fd79420b238eebf8f947a671602bf7cd1d6f89de4a0a03dc9c1551d48e` |
| `packages/tenancy/tests/support/supported-subpaths.ts` | `4cb4fb2c4aa857d1e58cff0bbd266a4f221015385ba6a0bcefa0d3e3b3ebe93f` |

## Remediação F024-R14-01 — candidato R16, lane postgres-js-adapter recomposto no run-tests.mjs

**Autoria pelo coordenador, consequência direta do incidente anterior.**
A QA R14 confirmou o manifest R15 (incidente aceito), rodou a sequência
completa de gates com sucesso (lint/typecheck/tooling/units 2224/2224/build/
consumer/example todos PASS), mas encontrou **F024-R14-01**: `npm run
test:postgres-js-adapter` falha com `Error: Unknown test lane` antes de
qualquer contato com Docker/Postgres. Causa: o objeto `lanes` em
`packages/tenancy/scripts/run-tests.mjs` (revertido ao conteúdo de `cf8d848`
pelo incidente da R13) nunca registrou a entrada `'postgres-js-adapter'` —
esse registro só existia no conteúdo uncommitted destruído. Não é
regressão de `src/postgres-js/`; é lacuna estrutural no dispatcher de
lanes do harness de testes.

Alteração única em `packages/tenancy/scripts/run-tests.mjs`: adicionada a
entrada `'postgres-js-adapter': 'postgres-js-adapter.integration.js'` ao
objeto `lanes` (mesmo padrão das demais entradas, mapeando para o arquivo
compilado em `.test-dist/tests/`, confirmado existente após build fresco).
Nenhuma outra linha do arquivo, nenhum outro arquivo tocado.

**Gates executados pelo coordenador antes da entrega** (lição aplicada):
`npm run build` CLEAN/94 artifacts; `npm test` (units) **2224/2224 pass, 0
fail** (sem regressão); `npm run test:postgres-js-adapter` nativo0,
`failed:false`, **4/4 witnesses F02 corretos** (`PJ04-WIRE-COMMIT-LOST-ACK`,
`ROOT-ROLLBACK-ERROR`, `ROOT-ROLLBACK-UNDEFINED`, `CHILD-RECOVERY`, todos
com `nextTenantClean:true`/`baselineRestored:true`/`witnessClosed:true`,
10/10 eventos cada), 24 resources criados e fechados (stats zerados),
`cleanupConfirmed:true`, container/network ausentes após cleanup.

Core21, produção7 e históricos R1–R15 preservados por hash (relatório R14
`45ecbdb7252feaba4f60ea0bb986ed8379143377bb5aa4ffa4f95b50d78e4764`). Memória
consultada: sim, contexto do coordenador e findings F024-R12-01 a
F024-R14-01 reaproveitados.

**STOP para QA15 independente**, em sessão nova.

## Manifest candidato R16 — 34 inputs após F024-R14-01

Agregado SHA256: `889841964c2773ea02647bb91a81b2b5d4ce365afca5ef8d54a30124be6e2d6c`.
Algoritmo idêntico aos manifestos anteriores. Mesmos 34 paths R15; delivery
excluído para evitar autorreferência; não é receipt nem PASS. Histórico R15
permanece `716e18ab9be4246151ec2b35149d31cbd835b1e0456abb20cd59092a647fd291`;
todas as tabelas R1–R15/32/34 acima são imutáveis. Único delta contra R15:
`packages/tenancy/scripts/run-tests.mjs`.

| Path | SHA256 candidato R16 |
| --- | --- |
| `README.md` | `d7ec4441c0c9f7e0ada08afa48850003c20e0908e9c39a9814265764589877a5` |
| `docs/architecture.md` | `af3f415fd1cd1ff945321412f0d002a2a4f9767fc4f4176d569509a1de5aa62c` |
| `docs/compatibility.md` | `2762b214d729429df90355cd5616873fad052fe6e7dccc8b779c7f9fa77c1cc9` |
| `docs/security.md` | `59ab65cd12703bf96cdf5b0b08c787599eb49b9bb26d1edc7ad6b3fa91831bbe` |
| `fixtures/consumers/core-only/src/main.ts` | `ff41d00287f4485bb4a0c6f7dd47275e9bcebb389490152ad611cb2eb1219ec0` |
| `fixtures/consumers/postgres-js-esm/package.json` | `5a988439f8cf1013e2e8d977e1c5bf9e45e17db41e153dbf3097deba9f90c745` |
| `fixtures/consumers/postgres-js-esm/src/main.ts` | `561654dc0c2aef81af5eda7f16df82793d768ecdd2d255b9d678f3a4e844f032` |
| `fixtures/consumers/postgres-js-esm/tsconfig.json` | `b1d88a2a07237ca63deb9d622ce84bcb68df6bdd77c934f01d3438d2327fbc17` |
| `package-lock.json` | `a1591903d6dbea44de470a59ee9f2d35a4b45e2067351e53d0bfb369fe925ccf` |
| `package.json` | `ff8c25a190561f426f3af787c0dda062a2fae01984fd3e26c73049f7e0aea2bc` |
| `packages/tenancy/package.json` | `3958ad1c4360c114aea441e8208a240673fdf76b9bbc48d0d84cbd682a4ea7a5` |
| `packages/tenancy/scripts/checked-tooling.test.mjs` | `1a292df0d60ba95587c2d93bfdaec47d4a7450b970c98b8869c4a2c123654ebe` |
| `packages/tenancy/scripts/compile-checked.mjs` | `9c31a39314a34176db6497b9f08b9ed9a068400b6d025d19d05d3d501e5c8918` |
| `packages/tenancy/scripts/run-consumer.mjs` | `5a8a82814dfb99934d553703fbe02107da89f0e03976ed221633fa72766f7d85` |
| `packages/tenancy/scripts/run-tests.mjs` | `461ea494efaf8af9a9e405d1d6e7dc0602b04d896510f63a95b9eea2a9ebe8d7` |
| `packages/tenancy/src/postgres-js/capture.ts` | `0442e495ad391011e55be7250798416e49c1e5900c6f3d6576013171ff49da8b` |
| `packages/tenancy/src/postgres-js/contracts.ts` | `b8da013237167ad5dc8a82e3212c736c6a82085cf58a4898a8318172cae4e165` |
| `packages/tenancy/src/postgres-js/errors.ts` | `0f7c4dc27d8488a8877c3146eaac900ad5c3ca0468bd4128dabe6923d1ab60b0` |
| `packages/tenancy/src/postgres-js/executor.ts` | `189012884d8ffdab281fbed29cfbe9106b235d7f96445b7e958db3f74ddd50e9` |
| `packages/tenancy/src/postgres-js/index.ts` | `b40ea5a85a0603f85d7f84a54920d70b9279330f1772eb29c948a9ffe0b26517` |
| `packages/tenancy/src/postgres-js/ownership.ts` | `2263ed84f4355192d31636e439b462948ee7cbed1256cab4b9f0a08056ef8c9d` |
| `packages/tenancy/src/postgres-js/transaction.ts` | `e48fa55d2f6dfb083e36bb121061ca8295dfaa959569fb6a1fe1cef833914584` |
| `packages/tenancy/tests/installed-consumer.integration.ts` | `a0d0b2728496818283bb49bc1d4b3b1ad1afa3fb5fdff358ceb416d384fc4c8b` |
| `packages/tenancy/tests/package-content.test.ts` | `becbce00c908036bf92ac8a2bd171a73310d818377643fd147ef50e6f7c0c5a0` |
| `packages/tenancy/tests/postgres-js-adapter.integration.ts` | `dfb2ae90b4d4d8d1d963eb59a8f8a1c868794738b85d023ee459d682ebac5251` |
| `packages/tenancy/tests/postgres-js-adapter.test.ts` | `67e2ccaf58deb191d5a052b51b2aec7392f7f5f837a8fa8d9004f9ac3a43594f` |
| `packages/tenancy/tests/postgres-js-adapter.types.ts` | `31285a0ca9476c9853fa24e7efa34d896165bda9bd9ed5fde6cf56bd67b9e65a` |
| `packages/tenancy/tests/postgres-js-ownership.test.ts` | `c55e1b37235a1c5a9dd5aff8423534d9c90794953edeaf648c24e4f8c5db472a` |
| `packages/tenancy/tests/postgres-js-protocol.test.ts` | `63bbf9d71c869fa0fb5207179f51e380379e51a7192701d4d25e9ebc58473b53` |
| `packages/tenancy/tests/support/installed-consumer.ts` | `e7b4e95fd697a52b6451b7e42ba35cb68b8c57dab6a761735203e09f8a2e1178` |
| `packages/tenancy/tests/support/postgres-js-adapter-cases.ts` | `8abfa9bdb238845d1b7dbac095eaf435604f0aeeb1cca5867e60e21b67382cb6` |
| `packages/tenancy/tests/support/postgres-js-adapter-installed.ts` | `501d1d7dff70011be668c471596df15a90313d23d947fd3d98b9b43a03810b20` |
| `packages/tenancy/tests/support/postgres-js-wire-witness.ts` | `726029fd79420b238eebf8f947a671602bf7cd1d6f89de4a0a03dc9c1551d48e` |
| `packages/tenancy/tests/support/supported-subpaths.ts` | `4cb4fb2c4aa857d1e58cff0bbd266a4f221015385ba6a0bcefa0d3e3b3ebe93f` |
