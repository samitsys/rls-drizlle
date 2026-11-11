# Story033 — X02-07: query shapes relacionais adicionais

## Status, objetivo e autoridade

**Draft → Done — QA independente PASS, 11/11/2026** (revisora não participou
da autoria; ver "QA Record — revisão independente" ao final; zero achados
bloqueantes). Próxima etapa do roadmap X02
(`docs/planning/x02-x05-feature-impact.tsv`), decidida por instrução direta
do usuário ("rode o 1 e 2", referindo-se a X02-07 e X02-08).

## Levantamento do que já está provado (não refazer)

Por grep em `tests/`: `findMany` com `with` (relação 1:N), `innerJoin`, CTE
via SQL cru (`with visible as (...)`), CRUD completo com `returning`,
negativos cross-tenant — todos já executados contra PostgreSQL real com RLS
em `sql-executor.integration.ts`.

**GAPs reais identificados (hoje só existem como prova de COMPILAÇÃO em
`tests/executor-implementation.types.ts`, nunca executados contra Postgres
real):** CTE nativo do Drizzle (`$with`/`.with()`), `$count`. **GAPs totais
(zero ocorrência em qualquer lugar do repositório):** `groupBy`/`having`
(agregação), window functions (`over()`), `union`/`unionAll`, subquery
correlacionada (não-CTE, ex. `exists(select ... from X where X.tenant =
outer.tenant)`).

## Objetivo

Executar cada um dos GAPs acima contra PostgreSQL real + RLS real, com
datasets A/B conhecidos, provando ausência de vazamento de filtro
(`filter leakage`) entre tenants — não apenas que a sintaxe compila ou que
o resultado "parece certo" para um único tenant.

## Escopo e limites explícitos

- **Dentro:** `$with`/`.with()` real (CTE nativo), `$count` real,
  `groupBy`+`having` (agregação por tenant), window function (`row_number()
  over (...)` ou equivalente), `union`/`unionAll` de duas queries
  tenant-scoped, subquery correlacionada. Perfil `text`, reaproveitando
  schema/baseline já existentes (`sqlTestSchema`, `RLS_PROFILES`,
  `PostgresFixture.setupRls`).
- **Fora:** `refreshMaterializedView` (pertence a X02-08, não a queries
  relacionais); mudança em `src/` (as APIs já estão em
  `TenantQueryDatabase`/`ContextQueryDatabase`, só não foram exercitadas em
  runtime); qualquer wrapper/reescrita de ORM ("No ORM wrapper/rewrite");
  semântica de nested-write estilo Prisma (explicitamente não prometida).
- **Allowlist:** `packages/tenancy/tests/relational-query-shapes.integration.ts`
  (novo), `packages/tenancy/scripts/run-tests.mjs` (registrar lane),
  `docs/compatibility.md` (nova linha), `docs/stories/README.md`, esta story.

## Critérios de aceite

- AC1: CTE nativo (`$with`/`.with()`) executado real, mesmo resultado que o
  equivalente CTE via SQL cru já provado, sem vazamento entre tenants A/B.
- AC2: `$count` real, contagem correta por tenant (não soma todos os
  tenants).
- AC3: `groupBy`+`having` real, agregação não vaza linhas de outro tenant
  para dentro do grupo.
- AC4: window function real, partição/ordenação não exercita linhas fora do
  tenant ativo.
- AC5: `union`/`unionAll` de duas queries tenant-scoped não introduz linha
  de fora do tenant ativo (cada lado da union já é filtrado pela mesma
  policy RLS).
- AC6: subquery correlacionada real, sem vazamento cross-tenant mesmo com
  referência à tabela externa dentro da subquery.
- AC7: lane real executada contra Docker, zero resíduo confirmado.
- AC8: `docs/compatibility.md` recebe entrada nova e delimitada.

## Checklist, parecer e parada

- [x] Testes de integração reais contra Docker.
- [x] Gates completos (lint/typecheck/build/test:tooling/npm test).
- [x] `docs/compatibility.md` atualizado.
- [x] QA independente (PASS, 11/11/2026 — ver "QA Record" ao final).

Memória consultada: sim (sessão corrente — levantamento por grep do que já
está provado, roadmap X02-x05-feature-impact.tsv).

## Dev Agent Record — autoria e execução real, 11/11/2026

### File List

- `packages/tenancy/tests/relational-query-shapes.integration.ts` (novo) —
  lane real `relational-query-shapes`, reutiliza `PostgresFixture.setupRls()`,
  `sqlTestSchema`, `createTenantDatabase` (pg), driver único (pg) por ser o
  core primário da lib — formas de query, não comparação de drivers.
- `packages/tenancy/scripts/run-tests.mjs` — entrada `relational-query-shapes`
  adicionada ao mapa `lanes`.
- `docs/compatibility.md` — nova seção delimitada.

**Zero mudança em `src/`** — confirmado por `git diff --stat`.

### Achado real do processo

`row_number() over (...)` retorna `bigint` no Postgres; o driver `pg`
entrega bigint como `string` por padrão (evita perda de precisão acima de
`Number.MAX_SAFE_INTEGER`). A anotação `drizzleSql<number>` do Drizzle é só
tipo — não faz parsing real — então o primeiro teste da window function
falhou comparando `'1'` com `1`. Corrigido com cast explícito `::int` na
expressão SQL.

### Verificação

- `npm run lint` / `npm run typecheck` / `npm run build` — limpos.
- `npm run test:tooling` — 37/37.
- `npm test` (suíte default) — 2270/2270, sem regressão.
- **Lane real `relational-query-shapes` rodada 2× contra Docker**: ambas
  idênticas — `nativeCte`, `count`, `groupByHaving`, `windowFunction`,
  `union`, `correlatedSubquery` todos `ok:true`, isolamento de tenant
  confirmado em cada shape (dataset A/B conhecido, nenhum vazamento). Zero
  resíduo Docker confirmado manualmente após cada execução.

Memória consultada: sim (sessão corrente). Stop: autoria e execução real
entregues; aguardando QA independente (despachada em conjunto com story034,
que toca os mesmos arquivos frozen de fixture).

## QA Record — revisão independente, 11/11/2026

**Veredito: PASS.** Revisora (subagente @qa) não participou da implementação
desta story; despachada em conjunto com story034 (mesmos arquivos frozen
tocados). Releu integralmente story033, `docs/compatibility.md` (seção
nova), `packages/tenancy/tests/relational-query-shapes.integration.ts`
inteiro, `packages/tenancy/tests/support/sql-test-schema.ts`,
`docs/planning/x02-x05-feature-impact.tsv` (linha X02-07),
`.claude/rules/story-lifecycle.md`, antes de reexecutar e reverificar tudo
por conta própria.

### Diff real desta rodada

`git status --porcelain` e `git diff --stat` confirmaram exatamente o que a
story declara para esta parte do escopo: `docs/compatibility.md` (+13, pura
adição, nenhuma linha existente alterada — confirmado lendo o diff
completo), `docs/stories/README.md` (+2, inclui também a linha da
story034), `packages/tenancy/scripts/run-tests.mjs` (+2, entradas de lane
`relational-query-shapes` e `views-sql-objects`), mais o arquivo novo
`packages/tenancy/tests/relational-query-shapes.integration.ts`. Nenhum
arquivo em `src/` tocado por esta story (confirmado por
`git diff --stat -- packages/tenancy/src/`, vazio).

### Verificação independente da claim técnica central

**Claim do autor:** `row_number() over (...)` retorna `bigint` (OID 20,
`int8`) no Postgres; o driver `pg` entrega esse valor como `string`, não
`number`, exigindo o cast `::int` usado no teste.

Verificado diretamente no código-fonte instalado, não aceito por citação:
`node_modules/pg-types/lib/textParsers.js` registra
`register(20, parseBigInteger)` para o OID 20 (`int8`), e
`parseBigInteger` (linha 113-117) retorna `String(value)` quando o valor é
uma sequência de dígitos — ou seja, devolve uma `string`, nunca um
`number`. Claim confirmada por leitura direta da implementação instalada
(`pg-types@...` via `node_modules`), não apenas pela documentação. Sem essa
conversão, `assert.deepEqual` entre `['1','2','3']` (valores reais) e
`[1,2,3]` (literais numéricos do teste) falharia — exatamente o
comportamento que o cast `::int` corrige.

### Revisão de código — pontos sutis confirmados por leitura, não por prosa

- **AC3/AC4 (resíduo de dados):** as linhas extras inseridas para forçar um
  grupo real (`children.id` 9981/9982 no AC3, 9983/9984 no AC4) são
  deletadas dentro do mesmo bloco de `db.transaction(...)` antes do
  callback retornar — ou seja, antes do commit da transação gerenciada.
  Confirmado lendo o código linha a linha (`relational-query-shapes.
  integration.ts:57-66` e `:74-85`): nenhum resíduo de dados é deixado no
  baseline após a lane completar, mesmo em execução bem-sucedida.
- **Formato de `RlsRow` e dataset conhecido:** `rlsBaseline()`
  (`postgres-harness.ts:195-201`) usa o perfil `text` com tenants `A`/`B`/`C`
  (`RLS_TENANTS.text`), 1 parent + 1 child por tenant. As funções
  `expectedParents`/`expectedChildren` no teste filtram corretamente por
  `row[0]==='text'`, `row[1].startsWith('parent:'|'child:')` e
  `row[2]===tenant` — formato de linha confirmado batendo com o gerador
  real (`RLS_ROW_SQL`), não uma suposição do teste.
- **AC6 (subquery correlacionada):** o `exists(...)` referencia
  `children.parentId`/`parents.id` sem filtro explícito de tenant na
  subquery — exatamente o ponto do teste: a RLS do Postgres aplica o filtro
  de tenant *dentro* da subquery automaticamente (ambas as tabelas têm
  policy ativa), não por filtro explícito no SQL gerado pelo Drizzle.
  Confirmado que o resultado (`rows:1`) é consistente com o dataset
  conhecido (1 parent com 1 child para o tenant ativo).
- **AC5 (union):** cada lado do `union()` é uma query tenant-scoped
  independente (`parents`/`children`), e o resultado total
  (`expectedParents(a) + expectedChildren(a)`) bate com o esperado sem
  introduzir linha de outro tenant — confirmado pela execução real, não só
  pela leitura do código.

### Reexecução independente dos gates (Node v26.13.0 via nvm, não era a versão ativa por padrão)

- `npm run lint` — limpo.
- `npm run typecheck` — `TYPECHECK: CLEAN; nativeExit=0; accepted=0;
  unexpected=0; admission=CLEAN` (consistente com o waiver/patch ADR0013 já
  em vigor no projeto, não uma condição nova desta story).
- `npm run pretest` — `ADMISSION: CLEAN; ADR0013 explicit patch;
  drizzle-orm@1.0.0-rc.5`.
- `npm run build` — `EMISSION: nativeExit=0; artifacts=110`.
- `npm run test:tooling` — `tests 37; pass 37; fail 0`.
- `npm test` (suíte default) — `tests 2270; pass 2270; fail 0`, sem
  regressão.
- **Lane real `relational-query-shapes` rodada 2× independentes contra
  Docker**: ambas idênticas —
  `{"nativeCte":{"ok":true,"rows":1},"count":{"ok":true,"total":1},
  "groupByHaving":{"ok":true,"total":3},"windowFunction":{"ok":true,
  "rows":3},"union":{"ok":true,"rows":2},"correlatedSubquery":{"ok":true,
  "rows":1}}`, exit 0 nas duas execuções.
- **Resíduo Docker verificado manualmente após cada execução**:
  `docker ps -a --filter name=rls004-c` e
  `docker network ls --filter name=rls004-n-` vazios nas duas rodadas.
- **Processos pendurados:** `ps aux | grep -i "run-tests\|npm test"` vazio
  ao final desta revisão.

### Achados

Nenhum achado bloqueante ou não bloqueante nesta story. Todas as claims do
Dev Agent Record foram confirmadas de forma independente, incluindo a causa
técnica do bug corrigido (bigint-como-string no driver `pg`).

**Veredito final: PASS.** Gate: `docs/qa/gates/033-relational-query-shapes.yml`.
