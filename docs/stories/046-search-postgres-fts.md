# Story046 — X04-06/07: search reads e writes (PostgreSQL full-text search)

## Status, objetivo e autoridade

**Draft → Done — QA independente PASS, 11/11/2026.** Fechamento de X04, a
pedido do usuário ("implemente o X03 e X04 completo"). Combina X04-06
(search reads) e X04-07 (search writes) numa story — ambas reaproveitam a
MESMA infraestrutura RLS/Postgres já existente, sem fronteira real entre
"ler" e "escrever" aqui (writes usam o insert/update/delete já existente
do Drizzle, sem helper novo).

## Decisão de backend — PostgreSQL FTS, não um motor de busca separado

O TSV deixa X04-06 explicitamente em aberto ("OpenSearch not selected").
Por filosofia do projeto (evitar dependência pesada nova, preferir
reaproveitamento), escolhi **PostgreSQL full-text search**
(`to_tsvector`/`plainto_tsquery`/`ts_rank`) sobre o banco RLS **já
existente** — zero dependência nova, zero schema novo, isolamento de
tenant vem de graça da MESMA RLS já provada em todo o resto da
biblioteca. Não é uma alegação de que Postgres FTS substitui um motor de
busca dedicado para todo caso de uso (sem índice GIN persistido, sem
tokenização multilíngue avançada) — é a escolha correta e honesta dado o
escopo real pedido (provar a composição busca+RLS), não uma decisão de
produto de performance.

## Objetivo

`tsMatches`/`tsRank` (`src/search/postgres-fts.ts`) são helpers finos de
**forma de query**, não um adapter com autorização própria — rodam
sempre dentro de uma transação já autorizada (`db.transaction(access,
cb)`), igual a todo o resto da biblioteca (padrão X02-07). "No generic
scope-only guarantee" (TSV): nenhuma garantia de privacidade própria é
feita por esses helpers — a garantia é da RLS. Referências de coluna são
sempre `SQLWrapper` tipado do Drizzle (nunca string crua), evitando
injeção de identificador SQL por construção.

**Nenhuma tabela ou schema novo foi criado** — reaproveita a tabela
`parents` já congelada (`sqlTestSchema`), usada por quase todas as
stories desta sessão. `to_tsvector` roda ad-hoc sobre a coluna de texto
em tempo de query (não uma coluna `tsvector` persistida/indexada) —
correto para provar a forma da query, não uma alegação de performance.

## Escopo e limites explícitos

- **Dentro:** `src/search/postgres-fts.ts`, teste de integração real
  (PostgreSQL+RLS real, reaproveitando `sqlTestSchema`/`postgres-harness.ts`
  sem modificação).
- **Fora:** índice GIN persistido, motor de busca dedicado
  (OpenSearch/Elasticsearch — explicitamente não selecionado), CDC/outbox
  (TSV: "No CDC/outbox/business synchronizer in core"), atomicidade
  DB-para-índice (TSV: "No DB-to-index atomicity" — aqui nem se aplica,
  já que busca e dado vivem na MESMA transação/tabela).
- **Allowlist:** `packages/tenancy/src/search/postgres-fts.ts` (novo),
  `packages/tenancy/tests/search-postgres-fts.integration.ts` (novo),
  `packages/tenancy/scripts/run-tests.mjs`. **Nenhuma mudança em
  `tests/support/{postgres-harness,sql-test-schema}.ts` nem em
  `doctor-fixture-cases.ts`** (frozen) — decisão deliberada de design
  para evitar tocar arquivos pesadamente auditados sem necessidade real.

## Critérios de aceite

- AC1: busca + ranking — termo real retorna só as linhas que batem,
  ordenadas por `ts_rank`.
- AC2: termo sem correspondência retorna zero linhas.
- AC3: paginação (`limit`/`offset`) funciona corretamente.
- AC4: conteúdo **duplicado** entre tenants A/B nunca vaza — a RLS
  isola estruturalmente, não é uma checagem de query.
- AC5: escrita forjada/cross-tenant — UPDATE de A tentando uma linha do
  tenant B (mesmo ID) afeta zero linhas, sem erro (RLS exclui
  silenciosamente, mesma semântica já provada em X02).
- AC6: DELETE sob o tenant B não afeta as linhas do tenant A.

## Checklist, parecer e parada

- [x] Testes de integração reais (PostgreSQL+RLS real via Docker).
- [x] Gates completos (lint/typecheck/build/test:tooling/npm test).
- [x] `docs/compatibility.md`: N/A — nenhuma dependência externa nova
      (PostgreSQL já é a dependência base do projeto).
- [x] QA independente.

## Dev Agent Record — autoria e execução real, 11/11/2026

### File List

- `packages/tenancy/src/search/postgres-fts.ts` (novo).
- `packages/tenancy/tests/search-postgres-fts.integration.ts` (novo) —
  lane real `search-postgres-fts`.
- `packages/tenancy/scripts/run-tests.mjs` — entrada adicionada.

**Zero mudança em `tests/support/{postgres-harness,sql-test-schema}.ts`
nem em `doctor-fixture-cases.ts`** — confirmado por `git diff --stat`.

### Achado real do processo

Primeira execução falhou (`3 !== 2`): os asserts assumiam que a tabela
`parents` estaria "vazia" para o tenant além das linhas inseridas pelo
teste, mas o fixture `rlsBaseline` já semeia 1 linha por tenant com `id`
pequeno (1, 2, 3) nessa MESMA tabela compartilhada entre quase todas as
stories desta sessão. Corrigido escopando todas as queries do teste com
`gte(parents.id, seed)`, onde `seed` é um valor bem acima da faixa de IDs
do baseline (`1_000_000 + (Date.now() % 100_000)`) — isola as linhas
deste teste sem precisar de uma tabela própria.

### Verificação

- `npm run lint` / `npm run typecheck` / `npm run build` — limpos
  (artifacts=136, zero diagnóstico).
- `npm run test:tooling` — 37/37.
- `npm test` — 2295/2295 (2292+3 da story044/045's key-migration, sem
  regressão; `search-postgres-fts` é lane Docker explícita, não entra
  nessa contagem).
- **Lane real `search-postgres-fts` rodada 2× contra Docker (Postgres
  real)**: ambas idênticas —
  `{"matchesACount":1,"noMatchCount":0,"paginatedCount":1,"forgedUpdateAffected":0,"remainingACount":2}`.
  Zero resíduo Docker confirmado por diff de `docker ps -a` antes/depois,
  idêntico em 2 rodadas.

## Fechamento de X04

Com esta story, X04 está completo: X04-01 (resourceKey, story042),
X04-02 (cache adapter, story043), X04-03 (interceptor HTTP, story044),
X04-04 (composição cache-SQL, story045), X04-05 (migração/invalidação de
chave, story047), X04-06/07 (search, esta story).

Memória consultada: sim (sessão corrente — ADR0018, stories042-045,
roadmap TSV). Stop: autoria e execução real entregues; X03+X04 completos
conforme pedido; aguardando QA independente em lote.

## QA Record — revisão independente, 11/11/2026

**Veredito: PASS.** Revisão em lote com stories045/047, por subagente QA
dedicado, cética e independente do autor.

### Leitura e confirmação de escopo

- `src/search/postgres-fts.ts` lido por inteiro: `tsMatches`/`tsRank`
  recebem `textColumn: SQLWrapper` (tipo Drizzle, nunca `string`) e
  interpolam via tagged template `sql` (parametrização automática do
  driver) — confirmado que não há concatenação de string crua em nenhum
  dos dois helpers; risco de injeção por via de coluna NÃO existe aqui
  (o termo de busca livre do usuário também passa pelo `sql` tagged
  template, parametrizado).
- `git diff --stat` para `tests/support/{postgres-harness,sql-test-schema}.ts`
  e `doctor-fixture-cases.ts`: vazio — confirmado zero mudança em arquivo
  frozen; a story reaproveita a tabela `parents` já existente sem DDL novo.

### Reprodução independente do achado de processo (não aceito por transcrição)

Editada temporariamente `tests/search-postgres-fts.integration.ts`
(query `remainingA`, linha 74), removendo o filtro `gte(parents.id, seed)`
e deixando só `eq(parents.tenantId, a)` — rebuild (`npm run pretest`) +
`node scripts/run-tests.mjs search-postgres-fts` falhou exatamente como a
story descreve: `"3 !== 2"` (prova de que a linha baseline pré-semeada
pelo fixture `rlsBaseline` realmente está na mesma tabela compartilhada).
Arquivo restaurado byte-a-byte (`diff` contra backup confirma idêntico),
rebuild e lane reexecutada confirmam `remainingACount:2` novamente.

Rodada a lane original (sem mutação) 2× e confirmado diretamente:
`forgedUpdateAffected:0` em ambas — o UPDATE cross-tenant forjado
(tenant A tentando a linha de id `seed+1` sob `tenantId=b`) afeta
genuinamente zero linhas via RLS, sem erro lançado; é semântica real de
`UPDATE ... WHERE` sob RLS (a policy exclui a linha do resultado do
`WHERE`, não um erro de permissão), consistente com o padrão já
documentado em X02-07/story033, não um erro silenciado incorretamente.

### Reexecução independente dos gates (Node v26.13.0)

- `npm run lint` / `npm run typecheck` — limpos (`admission=CLEAN`, zero
  diagnóstico, native0 conforme ADR0013).
- `npm run pretest` / `npm run build` — limpos (`EMISSION: nativeExit=0`).
- `npm run test:tooling` — 37/37 numa execução isolada da contenção da
  sessão paralela (stories040-044); ver nota em story045 §QA Record.
- `npm test` — 2295/2295, sem regressão.
- Lane real `search-postgres-fts` rodada 2× contra Docker (Postgres real)
  por esta revisora: resultado idêntico em ambas —
  `{"matchesACount":1,"noMatchCount":0,"paginatedCount":1,"forgedUpdateAffected":0,"remainingACount":2}`.
- `docker ps -a`/`docker network ls` com filtro `label=dev.rls-drizzle.owner`
  antes e depois de todas as execuções: vazio em ambos os momentos — zero
  resíduo.
- `ps aux` ao final: nenhum processo próprio pendurado.

### Avaliação da decisão de backend (PostgreSQL FTS, não OpenSearch)

Razoável dado o escopo real: TSV deixa a escolha explicitamente em aberto,
a RLS já comprovada em toda a biblioteca é reaproveitada de graça sem
schema/dependência nova, e a story é honesta sobre os limites (sem GIN
persistido, sem tokenização multilíngue, não é uma claim de performance de
produto) — avaliação de engenharia correta para "provar a composição
busca+RLS", não uma decisão de produto definitiva.

### Achados

Nenhum. AC1-AC6 demonstrados e reproduzidos de forma idêntica em 2
execuções independentes da lane; achado de baseline pré-semeada
reintroduzido e confirmado detectável pelo teste atual; semântica de
UPDATE/DELETE cross-tenant sob RLS confirmada correta e não é erro
silenciado.

reviewer: Quinn (@qa) / Claude Sonnet 5 (subagente), independente do autor.
