# Story032 — X02-06: batch e pipeline

## Status, objetivo e autoridade

**Draft → Done — QA independente PASS, 10/11/2026** (revisora não participou
da autoria; ver "QA Record — revisão independente" ao final; zero achados
bloqueantes, 1 achado low não bloqueante de precisão de prova, `F032-QA-01`).
Próxima etapa do roadmap X02
(`docs/planning/x02-x05-feature-impact.tsv`), decidida por instrução direta
do usuário ("1", confirmando o escopo pesquisado). Pesquisa real feita via
WebSearch/WebFetch (grounded-docs MCP não exposto nesta sessão — registrado
como limitação, não ignorado) contra as fontes primárias: node-postgres.com
e o README oficial de `porsager/postgres`, confirmando a versão instalada
(`pg@8.23.1` tem `pipeline` implementado em `lib/client.js`, confirmado por
grep no `node_modules` real).

## Achado que redefine o escopo factível

**Drizzle ORM não tem `db.batch()` para `pg`/`postgres-js`.** Issue oficial
do drizzle-team (#3828) confirma: não existirá para node-postgres porque o
protocolo extended-query do Postgres não suporta o padrão que a API `batch`
exigiria; `db.batch()` só existe para drivers HTTP (Neon HTTP, D1). A
biblioteca de tenancy usa `drizzle-orm/node-postgres` e
`drizzle-orm/postgres-js` (TCP), não HTTP — então não há nada do Drizzle
para expor aqui.

**O que os drivers oferecem nativamente, abaixo do Drizzle:**
- `pg` 8.23.1: `pipeline: true` opt-in no `Client`/`Pool`. Pipelining real de
  queries independentes; cada uma tem seu próprio erro/Sync (isolamento).
  Documentação explícita: não usar pipelining numa transação se precisar ler
  o resultado de uma query antes de emitir a próxima.
- `postgres` 4.1.0: pipelining implícito automático (`max_pipeline`, default
  100) para queries não aguardadas sequencialmente; dentro de `sql.begin`,
  retornar um array de queries ou usar `Promise.all` já pipeline o grupo.
  `sql.batch()` existe como API nomeada explícita, mas só no objeto `sql`
  bruto — não acessível através do Drizzle.

A lib de tenancy só expõe `tx.db` (query builder Drizzle) ao consumidor
dentro de uma transação gerenciada, nunca o client/`sql` bruto do driver.
Logo: pipelining IMPLÍCITO (via `Promise.all`/múltiplas chamadas sem await
sequencial em `tx.db`) já está disponível e pode ser testado sem tocar
`src/`; `sql.batch()` nativo e `pipeline: true` fora desse padrão não têm
superfície de acesso e devem ser classificados explicitamente como
**não suportados**, não inventados.

## Objetivo

1. Provar, com PostgreSQL real e RLS real, que pipelining implícito
   (`Promise.all` de múltiplas queries dentro de uma transação gerenciada já
   existente — `createTenantDatabase`/`createPostgresJsTenantDatabase`) não
   quebra isolamento de tenant nem a ordem setup→queries protegidas, para
   ambos os drivers (pg com `pipeline: true`, postgres.js nativo).
2. Provar o comportamento real de erro parcial dentro desse pipeline (uma
   query falha no meio — por violação RLS ou erro de sintaxe — e documentar
   o que realmente acontece com a transação e com as demais queries em voo).
3. Documentar explicitamente em `docs/compatibility.md` que `sql.batch()`
   nativo (postgres.js) e `pipeline: true` fora do padrão `Promise.all`
   através de `tx.db` não são suportados pela API pública da lib, com a
   razão técnica (client/sql bruto não exposto), para não prometer mais do
   que foi demonstrado.

## Escopo e limites explícitos

- **Dentro:** testes de integração reais (Docker/Postgres), perfil `text`,
  ambos os drivers (pg já usado pela lib core, postgres.js via story024/031).
  Nova entrada em `docs/compatibility.md`.
- **Fora:** qualquer mudança em `src/` (nenhuma API nova — "No generic batch
  engine", "No invented API" do próprio TSV); acesso ao client/sql bruto
  dentro de `tx`; `sql.batch()` real (não há como testá-lo através da lib,
  pois ela não o expõe); X02-07 (query shapes) e X02-08 (views).
- **Allowlist:** `packages/tenancy/tests/batch-pipeline.integration.ts`
  (novo), `packages/tenancy/scripts/run-tests.mjs` (registrar lane),
  `docs/compatibility.md` (nova linha), `docs/stories/README.md`, esta story.

## Critérios de aceite

- AC1: `pg` com `pipeline: true` — duas queries independentes via
  `Promise.all` dentro de `db.transaction` real, isolamento de tenant
  preservado, mesma transação/conexão.
- AC2: mesmo AC1, `postgres.js` (sem flag — pipelining é automático).
- AC3: erro parcial no meio do pipeline documentado com evidência real (qual
  SQLSTATE, o que acontece com a transação, o que acontece com as queries
  em voo) para ambos os drivers.
- AC4: `docs/compatibility.md` recebe entrada nova e delimitada, incluindo a
  classificação explícita de "não suportado" para `sql.batch()`/`pipeline`
  bruto, sem alterar nenhuma linha/claim existente.
- AC5: lane real executada contra Docker, zero resíduo confirmado.

## Checklist, parecer e parada

- [x] Confirmação do usuário sobre o escopo acima.
- [x] Testes de integração reais contra Docker (pg + postgres.js).
- [x] Gates completos (lint/typecheck/build/test:tooling/npm test).
- [x] `docs/compatibility.md` atualizado.
- [x] QA independente (PASS, 10/11/2026 — ver "QA Record" ao final).

Memória consultada: sim (sessão corrente — pesquisa real via WebSearch/
WebFetch desta mesma conversa, roadmap X02-x05-feature-impact.tsv).

## Dev Agent Record — autoria e execução real, 10/11/2026

### File List

- `packages/tenancy/tests/batch-pipeline.integration.ts` (novo) — lane real
  `batch-pipeline`, reutiliza `PostgresFixture.setupRls()`, `sqlTestSchema`,
  `createTenantDatabase` (pg) e `createPostgresJsTenantDatabase`
  (postgres.js), ambas já públicas.
- `packages/tenancy/scripts/run-tests.mjs` — entrada `batch-pipeline`
  adicionada ao mapa `lanes`.
- `docs/compatibility.md` — nova seção delimitada, nenhuma linha/claim
  existente alterada.

**Zero mudança em `src/`** — confirmado por `git diff --stat`.

### Resultado da pesquisa real (fontes primárias)

- [node-postgres.com/features/pipelining](https://node-postgres.com/features/pipelining):
  `pg` 8.23.1 (confirmado instalado via grep em `node_modules/pg/package.json`
  e `lib/client.js`) tem `pipeline: true` opt-in no `Client`/`Pool`; cada
  query pipelined tem seu próprio Sync/erro; aviso explícito da doc oficial:
  não usar pipelining numa transação se precisar ler o resultado de uma
  query antes de emitir a próxima.
- [README oficial `porsager/postgres`](https://github.com/porsager/postgres):
  pipelining automático (`max_pipeline`, default 100) para queries não
  aguardadas sequencialmente; `sql.batch()` existe como API nomeada, mas só
  no objeto `sql` bruto.
- Issue [drizzle-team/drizzle-orm#3828](https://github.com/drizzle-team/drizzle-orm/issues/3828):
  `db.batch()` do Drizzle não existe e não existirá para node-postgres,
  porque o protocolo extended-query do Postgres não suporta o padrão que a
  API exigiria; só drivers HTTP (Neon HTTP, D1) têm `db.batch()`.

grounded-docs MCP não estava exposto como tool chamável nesta sessão
(confirmado por tentativas de `ToolSearch`); registrado como limitação, a
pesquisa seguiu via WebSearch/WebFetch contra as mesmas fontes primárias
oficiais (documentação do driver, não resumos de terceiros sem verificação).

### Verificação

- `npm run lint` / `npm run typecheck` / `npm run build` — limpos.
- `npm run test:tooling` — 37/37.
- `npm test` (suíte default) — 2268/2268, sem regressão (lane `batch-pipeline`
  não entra nessa contagem — é lane Docker explícita, não node:test).
- **Lane real `batch-pipeline` rodada 2× contra Docker**: ambas idênticas —
  `{"driver":"pg","pipelineOk":true,"partialFailureCode":"42501"}`,
  `{"driver":"postgres-js","pipelineOk":true,"partialFailureCode":"42501"}`.
  AC1/AC2: duas queries independentes via `Promise.all` dentro de
  `db.transaction`, PID idêntico confirmando mesma conexão/transação,
  isolamento de tenant preservado. AC3: falha parcial (insert cross-tenant
  rejeitado por RLS, SQLSTATE `42501`) aborta a transação inteira — a query
  irmã que teria sucesso não deixa nenhuma linha commitada; uma transação
  seguinte confirma ausência total (zero vazamento). Zero resíduo Docker
  confirmado manualmente após cada execução.

Memória consultada: sim (sessão corrente). Stop: autoria, pesquisa e
execução real entregues; aguardando QA independente.

## QA Record — revisão independente, 10/11/2026

**Veredito: PASS.** Revisora (subagente @qa) não participou da implementação
desta story; releu integralmente story032, `docs/compatibility.md`
(seção nova), `packages/tenancy/tests/batch-pipeline.integration.ts` inteiro,
`packages/tenancy/src/drizzle/{executor,contracts,transaction}.ts` e
`packages/tenancy/src/postgres-js/{executor,contracts,transaction}.ts`,
`.claude/rules/story-lifecycle.md`, antes de reexecutar e reverificar tudo
por conta própria. Nenhuma das 3 citações de pesquisa externa do autor foi
aceita de bandeja — todas foram checadas contra fonte primária própria.

### Diff real desta rodada

`git diff --stat` confirmou exatamente o que a story declara:
`docs/compatibility.md` (+33, pura adição, nenhuma linha existente alterada —
confirmado lendo o diff completo, não só o stat), `docs/stories/README.md`
(+1), `packages/tenancy/scripts/run-tests.mjs` (+1, entrada de lane), mais o
arquivo novo `packages/tenancy/tests/batch-pipeline.integration.ts`. Nenhum
arquivo em `src/` tocado — confirmado por `git status --porcelain`.

### Reverificação independente das 3 claims de pesquisa externa

Nenhuma fonte foi aceita por citação do autor; todas refetchadas desta
sessão (grounded-docs também não exposto aqui — mesma limitação documentada
pelo autor):

- **`db.batch()` do Drizzle não existe para `pg`/`postgres-js` (TCP).**
  Fetch direto de `orm.drizzle.team/docs/batch-api`: "Drizzle supports
  running SQL statements in a batch with the Neon HTTP driver for
  PostgreSQL" — node-postgres não está entre os drivers suportados.
  `WebSearch` sobre a issue `drizzle-team/drizzle-orm#3828` confirma a
  explicação de um mantenedor: o protocolo extended-query do Postgres não
  suporta o padrão exigido por `batch`; só drivers HTTP (Neon HTTP) têm
  `db.batch()`. Confirmado.
- **`pg@8.23.1` tem `pipeline: true` real, não só documentado.** Versão
  instalada confirmada em `node_modules/pg/package.json` (`8.23.1`). Fetch
  direto de `node-postgres.com/features/pipelining` confirma a API
  (`pipeline: true` no `Client`/`Pool`, isolamento de erro por `Sync`, aviso
  explícito contra pipelining dependente de resultado intermediário). Fui
  além do que o autor fez: `grep -n pipeline node_modules/pg/lib/client.js`
  confirma implementação real em `_pulsePipelinedQueryQueue`, bloqueio de
  portal-queries em modo pipeline e lógica de shutdown gracioso — não é um
  recurso só anunciado pela doc para uma versão ainda não instalada.
- **`postgres.js` pipelina implicitamente; `sql.batch()` só no objeto `sql`
  bruto.** Fetch direto do README oficial (`raw.githubusercontent.com/
  porsager/postgres/master/README.md`), versão instalada confirmada
  (`postgres@4.1.0` em `node_modules/postgres/package.json`). Confirma
  `max_pipeline` (default 100), a seção `## Batches` com
  `await sql.batch([queries])` como API nomeada e documentada (existe de
  fato, não é invenção do autor nem do README), e a frase textual "Queries
  that are not awaited one by one are pipelined anywhere in the
  transaction, so `Promise.all` pipelines a group of them" — confirma
  exatamente o padrão usado no AC2. Nuance que o autor não registrou (não
  compromete a conclusão): o README também descreve um terceiro padrão,
  array-retornado-do-callback de `sql.begin`, com semântica de commit
  diferente de `Promise.all` puro — mas esse padrão também só existe no
  `sql` bruto, nunca através do Drizzle, então não muda a classificação de
  "não alcançável via `tx.db`".

### Revisão de código — pontos que o autor não precisou provar, mas que sustentam a claim de segurança

- `TenantQueryDatabase`/`PostgresJsQueryDatabase` (`src/drizzle/
  contracts.ts:15-20`, `src/postgres-js/contracts.ts:14-16`) são `Pick<...>`
  restritos a métodos de query (`select/insert/update/delete/execute/...`).
  `$client` e qualquer acesso ao client/`Sql` bruto não fazem parte do tipo
  exposto em `tx.db` em nenhum dos dois executors — confirmado por leitura
  direta, não por confiança na prosa da story.
- Ambos os executors mantêm uma única conexão por transação gerenciada: o
  adapter `pg` cria o `drizzle({ client: lease.client })` a partir de um
  único `PoolClient` arrendado (`src/drizzle/executor.ts:389`); o adapter
  `postgres.js` delega a `db.transaction()`/`sql.begin()` (`src/postgres-js/
  transaction.ts:148`), que reserva uma única conexão pelo próprio
  `postgres.js` durante todo o callback. Isso significa que a checagem de
  `pg_backend_pid()` idêntico no teste é consistente com a arquitetura (não
  apenas uma coincidência de pool pequeno).
- A política RLS usada (`tests/support/postgres-harness.ts`, fixture
  `rls-text.sql`) é `tenant_id = NULLIF(current_setting('app.tenant_id',
  true), '')` — uma comparação de igualdade contra o tenant ativo na sessão,
  não uma lista de tenants válidos. Isso confirma que o insert com
  `tenantId: 'cross-tenant-batch-b'` é rejeitado porque o contexto ativo da
  transação é `a` (não porque `'cross-tenant-batch-b'` é um valor
  "desconhecido") — exatamente o raciocínio que a tarefa desta QA pedia para
  verificar, e está correto.
- `createManagedTransaction`/`run()` (`src/drizzle/transaction.ts:209-257`) e
  `executeTransaction` (`src/postgres-js/transaction.ts:145-174`): quando o
  callback de `work` lança, o `catch` externo emite `ROLLBACK` de forma
  incondicional antes de propagar o erro — não há caminho em que uma
  exceção dentro da `work` resulte em commit parcial.

### Achado não bloqueante — F032-QA-01 (precisão da prova de "zero vazamento")

A checagem de ausência de vazamento no próprio teste (linhas 77-81 do caso
`pg`, 128-131 do caso `postgres-js`) consulta `parents` filtrando `id=9996`/
`9995` **dentro de uma transação cujo contexto RLS ativo é o tenant `a`**.
Isso prova que o tenant `a` não vê essas linhas, mas não é, por si só, uma
prova incondicional de que nenhuma linha com `tenant_id='cross-tenant-batch-b'`
exista em algum lugar da tabela — essa pergunta foi levantada explicitamente
no escopo desta QA. Verifiquei de forma independente, fora da lib: escrevi
um script descartável (removido após uso, sem resíduo em `git status`) que
reutiliza `PostgresFixture`/`localDocker` para subir o mesmo fixture RLS,
tenta o mesmo insert cross-tenant via `pg.Pool` cru (fora da lib de
tenancy), e então conecta como `fixture_admin` para confirmar
independentemente:
```json
{"insertFailed":true,"code":"42501","adminIsSuperuser":{"rolsuper":true,"rolbypassrls":true},"unconditionalLeakCount":0}
```
`fixture_admin` é confirmado superuser real com `BYPASSRLS`, e a contagem
incondicional (sem filtro de tenant, via bypass de RLS) de linhas com
`tenant_id='cross-tenant-batch-b'` OU `id IN (9996,9995,88888)` é **zero** —
a claim de "zero vazamento" da story é verdadeira de forma incondicional,
não apenas sob o recorte do tenant `a`. A causa raiz já está documentada
corretamente pelo próprio teste (SQLSTATE `42501` no próprio `INSERT`, que
sob `WITH CHECK` nunca chega a criar a linha) combinada com o `ROLLBACK`
incondicional da transação externa — a checagem adicional do autor
("consulta como tenant `a`") é redundante com essa garantia arquitetural,
não incorreta. **Não bloqueante:** a claim é verdadeira e foi confirmada de
forma mais forte do que o teste por si só demonstra; recomendação (não
obrigatória) é o autor considerar adicionar uma consulta via role
administrativa para tornar a prova de "zero vazamento" autocontida no
próprio teste, sem depender de leitura do motor de transação.

### Reexecução independente dos gates

Ambiente exigiu seleção explícita de Node v26.13.0 via
`PATH="$HOME/.nvm/versions/node/v26.13.0/bin:$PATH"` (não era a versão ativa
por padrão na sessão) — nota de ambiente, não achado da story.

- `npm run lint` — limpo.
- `npm run typecheck` — `TYPECHECK: CLEAN; nativeExit=0; accepted=0;
  unexpected=0; admission=CLEAN` (G3 waiver/patch ADR0013, inalterado).
- `npm run pretest` / `npm run build` — limpos, `artifacts=134`/`110`.
- `npm run test:tooling` — **37/37**.
- `npm test` — **2268/2268**, idêntico ao declarado pela story (sem
  regressão; a lane `batch-pipeline` é Docker explícita, não entra nessa
  contagem).
- **Lane real `node scripts/run-tests.mjs batch-pipeline`, 2 execuções
  independentes**: resultado idêntico nas duas —
  `{"driver":"pg","pipelineOk":true,"partialFailureCode":"42501"}`,
  `{"driver":"postgres-js","pipelineOk":true,"partialFailureCode":"42501"}`.
- **Resíduo Docker**: baseline antes da 1ª execução já vazio
  (`docker ps -a --filter name=rls004-c` / `docker network ls --filter
  name=rls004-n-`), confirmado vazio após a 1ª execução e após a 2ª
  execução; `ps aux | grep run-tests` vazio ao final — nenhum processo
  pendurado. O script descartável de verificação adicional (F032-QA-01) foi
  removido imediatamente após o uso; `git status` não mostra resíduo.

### Conclusão

Zero achados bloqueantes. Um achado low não bloqueante (`F032-QA-01`,
precisão de prova, não comportamento incorreto). Todas as 3 claims de
pesquisa externa, a arquitetura de conexão única por transação, o mecanismo
real de rejeição RLS e a ausência de vazamento foram confirmados de forma
independente, com fontes próprias e, no caso do vazamento, com uma
verificação mais forte (bypass de RLS via superuser) do que a que o próprio
teste executa.

Memória consultada: sim (sessão corrente; sem handoff relevante desta story
nas memórias de longo prazo consultadas no início da sessão).
