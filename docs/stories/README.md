# Identidades das stories e reconciliação das frentes

Atualizado em07/11/2026, somente manutenção documental. **Não houve merge** das
frentes, commit ou nova aprovação do produto. Os status abaixo têm seus recortes
próprios; não comprovam a composição dos artefatos.

| ID canônico | Entrega | Localização | Estado observado |
| --- | --- | --- | --- |
|001–017 | Baseline comum | Stories existentes nesta pasta | Status próprios preservados |
|018 | Registro Nest privado | `018-private-nest-registration.md`, frente principal | Done no recorte DI; não importada nesta worktree |
|019 | Accessors Observe | `019-observe-method-accessors.md`, frente principal | Done com QA/consumidor/sync próprios; não importada nesta worktree |
|020 | Patch explícito de typings RC.5 | [Story020](020-drizzle-rc5-types-patch.md), worktree `x01-cli` | Done local PATCHED/CLEAN, QA R2 |
|021 | Expansão CLI X01 | [Story021](021-cli-expansion-x01.md), worktree `x01-cli` | Done no recorte aceito, antiga019/CLI |
|022 | Preparação comum B0–B5 | [Story022](022-shared-core-foundation.md), worktree `x02` | Done local experimental, QA R6 PASS;21 fontes do core congeladas |
|023 | Prepared pg direto / X02-01 | [Story023](023-pg-prepared-statements.md), worktree `x02` | Done source-only local experimental; QA R1 PASS24/24+tipos; composição instalada é ALL-01 |
|024 | Adapter postgres.js dedicado exclusivo / X02-04 | [Story024](024-postgres-js-adapter.md), worktree `x02` | Done; QA R15 PASS pleno após 16 rodadas (R1–R15), `deliveryApproved: true`. AC10/lost-ACK individual no limite de design já aceito, sem regressão. [closure-key: 024:digest:889841964c2773ea02647bb91a81b2b5d4ce365afca5ef8d54a30124be6e2d6c] |
|025 | PgBouncer session / X02-02 | [Story025](025-pgbouncer-session.md) | Done; QA independente PASS na rodada 2 (10/11/2026) — 31/31 execuções de caso (17 caseIds, 7 com variantes uuid/override) contra Docker real, 2 rodadas idênticas, matriz SIGINT/SIGTERM construída e verificada, F025-QA-01 fechado, 2 bugs reais de produção corrigidos. Runtime de produção ainda BLOCKED por desenho (GO_CONDITIONAL cobre só autoria test-only), não por pendência. Gate: `docs/qa/gates/025-pgbouncer-session.yml`. |
|026 | PgBouncer transaction / X02-03 | [Story026](026-pgbouncer-transaction.md) | Done; QA independente PASS (10/11/2026) — 18 casos `PB-T-*` (incluindo CHURN 3-frontend/2-backend e LRU com eviction) + variante `T-CAP0` isolada + matriz SIGINT/SIGTERM, 32/32 execuções `ok:true` contra Docker real em 2 rodadas, CHURN validado 25/25 à parte. Runtime de produção ainda BLOCKED por desenho (GO_CONDITIONAL cobre só autoria test-only), não por pendência. Gate: `docs/qa/gates/026-pgbouncer-transaction.yml`. |
|030 | PgBouncer + lib de tenancy real / X02-09 | [Story030](030-pgbouncer-tenancy-runtime.md) | Done; QA independente CONCERNS (10/11/2026) — `createTenantDatabase` (API pública real) validada através de PgBouncer session e transaction, perfil `text`, isolamento A/B/A/B sem vazamento, cross-tenant rejeitado (SQLSTATE 42501) via lib, zero resíduo Docker em 2 rodadas independentes da QA. Extensão nova de roadmap (X02-05..08 não cobriam isto), decidida explicitamente pelo usuário. 2 achados low corrigidos na mesma rodada (reuso de conexão agora testemunhado por PID; cleanup isolado em try/finally). Gate: `docs/qa/gates/030-pgbouncer-tenancy-runtime.yml`. |
|031 | postgres.js Nest integration / X02-05 | [Story031](031-postgres-js-nest-integration.md) | Done; QA independente CONCERNS (10/11/2026) — `PostgresJsTenancyModule` (API pública nova em `src/postgres-js/nest/`) reaproveita `syncRegistration`/`asyncRegistration` existentes sem modificação; isolamento A/B/A/B via Nest real + driver postgres.js real + PostgreSQL + RLS, cross-tenant rejeitado, CRUD ponta a ponta, zero resíduo Docker em 2 rodadas. Decidida por instrução direta do usuário. 2 achados low corrigidos na mesma rodada (duplicate registration cross-driver pg+postgres.js e via `forContext`, ambos agora com teste direto). Gate: `docs/qa/gates/031-postgres-js-nest-integration.yml`. |
|032 | Batch e pipeline / X02-06 | [Story032](032-batch-pipeline.md) | Done; QA independente PASS (10/11/2026) — pesquisa real (node-postgres.com, README `porsager/postgres`, issue drizzle-team#3828) confirma Drizzle sem `db.batch()` para drivers TCP; pipelining implícito (`Promise.all` via `tx.db`) validado real contra Docker para `pg`(`pipeline:true`) e `postgres.js`, mesma conexão/transação, isolamento preservado, falha parcial (RLS 42501) aborta tudo sem vazamento, zero resíduo em 2 rodadas. `sql.batch()`/pipeline bruto classificados explicitamente como não suportados (sem superfície de acesso). Zero mudança em `src/`. As 3 claims de pesquisa externa reconfirmadas pela QA contra fonte primária própria; 1 achado low não bloqueante de precisão de prova (`F032-QA-01`). Gate: `docs/qa/gates/032-batch-pipeline.yml`. |
|033 | Query shapes relacionais / X02-07 | [Story033](033-relational-query-shapes.md) | Done; QA independente PASS (11/11/2026) — CTE nativo (`$with`/`.with()`), `$count`, `groupBy`+`having`, window function, `union`/`unionAll`, subquery correlacionada, todos validados reais contra Docker+RLS, dataset A/B, zero vazamento, zero resíduo em 2 rodadas independentes da QA. Causa técnica do bug corrigido (`row_number()` bigint-como-string no driver `pg`) confirmada por leitura direta de `node_modules/pg-types`. Zero mudança em `src/`. Zero achados. Gate: `docs/qa/gates/033-relational-query-shapes.yml`. |
|034 | Views e objetos SQL / X02-08 | [Story034](034-views-sql-objects.md) | Done; QA independente PASS (11/11/2026) — achado de segurança real (`docs/security.md`): view sem `security_invoker` sobre tabela RLS usa as policies do DONO, não do invocador, vazando todos os tenants quando dono≠role de aplicação; com `security_invoker=true`, isolamento preservado. Citação oficial do CREATE VIEW/PostgreSQL verificada palavra por palavra pela QA, idêntica à fonte. `REFRESH MATERIALIZED VIEW` corretamente negado (SQLSTATE 42501) para a role de aplicação sem ownership. **3 doctor fixture cases novos em arquivo frozen** (`postgres-harness.ts`/`doctor-fixture-cases.ts`), autorização confirmada no Dev Agent Record; lane `doctor` reexecutada do zero pela QA, 164/164, puramente aditivo. 1 achado low não bloqueante de precisão de causa (`F034-QA-01`). Gate: `docs/qa/gates/034-views-sql-objects.yml`. |

## Alias e proveniência

- O arquivo [019-cli-expansion-x01.md](019-cli-expansion-x01.md) é somente um
  redirecionamento, sem metadata `story_id`; não reserva novamente o ID019.
- O [snapshot literal](../implementation/history/019-cli-expansion-x01.story.md.snapshot)
  preserva todos os bytes da story CLI antes da renumeração. SHA256:
  `9bd054992ecb7d13caf64f888b4fd02228d5968c597888cf090ce07d208509b7`.
- Prefixos `019-cli-*`, IDs nos relatos QA R1–R8 e closures/execuções antigas são
  referências históricas qualificadas à CLI, não à story019/Observe.
- A dependência corrente de020 é021/CLI; o texto histórico de desenho/QA pode
  continuar citando019/CLI. Não reescrever evidências ou hashes para renumerá-las.
- Os arquivos018/019 da frente principal não foram copiados nem alterados aqui.
  Antes de futura integração, conferir novamente IDs e mudanças concorrentes;
  preservar tanto a correção Observe quanto CLI/tipos e validar sua composição.

Detalhes: [registro da manutenção](../implementation/2026-11-07-documentation-reconciliation.md).
