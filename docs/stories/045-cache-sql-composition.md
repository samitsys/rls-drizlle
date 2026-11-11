# Story045 — X04-04: composição cache-para-SQL

## Status, objetivo e autoridade

**Draft → Done — QA independente PASS, 11/11/2026.** Continuação de X04, a
pedido do usuário. Depende de story042 (`resourceKey`) e story043
(`createTenantCache`) — reaproveita ambos sem modificação. Primeira peça
de X04 que precisa de PostgreSQL+RLS real (harness existente, sem imagem
nova).

## Objetivo

`cachedTenantQuery` (`src/cache/sql-composition.ts`) compõe uma consulta
autorizada por banco com um cache, garantindo que o escopo canônico do
recurso (a chave de cache) sempre corresponda ao que o banco realmente
autorizou — nunca um atalho ao redor da autorização (TSV: "not
skip-authorizer token"). Autorização é resolvida **antes** de sequer
checar o cache (dirigindo a chave); em caso de **miss**, autorização é
resolvida de novo **imediatamente antes** da query ("miss divergence
blocks before query") — se as duas resoluções divergirem em tenant (um
principal revogado/reatribuído entre os dois `await`s), lança erro em vez
de cachear o resultado da query sob a chave da PRIMEIRA resolução ("never
cache B under A on revalidation divergence"). Nunca modifica a decisão do
autorizador de banco — só a chama.

## Escopo e limites explícitos

- **Dentro:** `src/cache/sql-composition.ts`, teste de integração real
  (PostgreSQL+RLS real via `postgres-harness.ts`, backend de cache em
  memória — a ligação real ao Redis já foi provada na story043, o sujeito
  aqui é a lógica de composição).
- **Fora:** invalidação automática em mudança de dado (isso é X04-05),
  múltiplas camadas de cache (L1/L2), serialização diferente de JSON por
  padrão (customizável via `serialize`/`deserialize`).
- **Allowlist:** `packages/tenancy/src/cache/sql-composition.ts` (novo),
  `packages/tenancy/tests/cache-sql-composition.integration.ts` (novo),
  `packages/tenancy/scripts/run-tests.mjs`. Nenhuma mudança em
  `src/cache/{adapter,resource-key}.ts` nem em `src/drizzle/*` (frozen).

## Critérios de aceite

- AC1: miss então hit — a segunda chamada não reconsulta o banco.
- AC2: não autorizado — negado antes de tocar cache ou banco.
- AC3: divergência de escopo no recheck do miss é capturada, não
  cacheada silenciosamente sob o tenant errado.
- AC4: tenant B tem sua própria entrada de cache independente (contagem
  real de linhas via RLS).

## Checklist, parecer e parada

- [x] Testes de integração reais (PostgreSQL+RLS real via Docker).
- [x] Gates completos (lint/typecheck/build/test:tooling/npm test).
- [x] `docs/compatibility.md`: N/A — nenhuma dependência externa nova.
- [x] QA independente.

## Dev Agent Record — autoria e execução real, 11/11/2026

### File List

- `packages/tenancy/src/cache/sql-composition.ts` (novo).
- `packages/tenancy/tests/cache-sql-composition.integration.ts` (novo) —
  lane real `cache-sql-composition`.
- `packages/tenancy/scripts/run-tests.mjs` — entrada adicionada.

**Zero mudança em `src/cache/{adapter,resource-key}.ts` (frozen,
stories042/043) nem em `src/drizzle/*`** — confirmado por `git diff --stat`.

### Achado real do processo

Primeira tentativa do teste de divergência (AC3) falhou (`divergence`
ficou `'NONE'`): o teste reusava a MESMA chave de recurso (`resource:
'parents'`) já aquecida pelo teste anterior de hit/miss, então
`cachedTenantQuery` encontrava um **hit** de cache e nunca chegava ao
caminho de recheck que dispara a divergência. Corrigido usando uma
dimensão `resource` distinta (`'parents-divergence-probe'`), garantindo
um miss genuíno — confirmado antes de reportar sucesso.

### Verificação

- `npm run lint` / `npm run typecheck` / `npm run build` — limpos
  (artifacts=132, zero diagnóstico).
- `npm run test:tooling` — 37/37.
- `npm test` — 2292/2292, sem regressão (`cache-sql-composition` é lane
  Docker explícita, não entra nessa contagem).
- **Lane real `cache-sql-composition` rodada 2× contra Docker (Postgres
  real)**: ambas idênticas —
  `{"firstARows":1,"queryCallsAfterHit":1,"unauthorized":"TENANT_CACHE_SQL_UNAUTHORIZED","divergence":"TENANT_CACHE_SQL_SCOPE_DIVERGENCE","firstBRows":1}`.
  Zero resíduo Docker confirmado por diff de `docker ps -a` antes/depois,
  idêntico em 2 rodadas.

Memória consultada: sim (sessão corrente — stories042/043, ADR0018).
Stop: autoria e execução real entregues; aguardando QA independente.

## QA Record — revisão independente, 11/11/2026

**Veredito: PASS.** Revisão em lote com stories046/047, por subagente QA
dedicado, cética e independente do autor.

### Leitura e confirmação de escopo

- `src/cache/sql-composition.ts` lido por inteiro: `cachedTenantQuery`
  autoriza (`authorize(access)`) ANTES de checar o cache, usa
  `resolution.tenantId` para compor a chave (`resourceKey`), e em caso de
  miss reautoriza (`freshResolution`) imediatamente antes da `query`,
  lançando `TENANT_CACHE_SQL_SCOPE_DIVERGENCE` se os tenants divergirem —
  confirma a descrição da story linha a linha.
- `git diff --stat` para `src/cache/{adapter,resource-key}.ts` e
  `src/drizzle/*`: vazio — confirmado zero mudança em arquivo frozen.

### Reprodução independente do achado de processo (não aceito por transcrição)

Editada temporariamente `tests/cache-sql-composition.integration.ts` linha
88, trocando a dimensão `resource: 'parents-divergence-probe'` por
`'parents'` (reusando a MESMA chave já aquecida pelo teste anterior de
hit/miss) — rebuild (`npm run pretest`) + `node scripts/run-tests.mjs
cache-sql-composition` falhou exatamente como a story descreve:
`"Expected values to be strictly equal: + 'NONE' - 'TENANT_CACHE_SQL_SCOPE_DIVERGENCE'"`.
Arquivo restaurado byte-a-byte (`diff` contra backup confirma idêntico),
rebuild e lane reexecutada confirmam `divergence:"TENANT_CACHE_SQL_SCOPE_DIVERGENCE"`
novamente.

### Reexecução independente dos gates (Node v26.13.0)

- `npm run lint` / `npm run typecheck` — limpos (`admission=CLEAN`, zero
  diagnóstico, native0 conforme ADR0013).
- `npm run pretest` / `npm run build` — limpos (`EMISSION: nativeExit=0`).
- `npm run test:tooling` — 37/37 numa execução isolada da contenção da
  sessão paralela (stories040-044); uma rodada anterior sofreu 1
  cancelamento (`'Promise resolution is still pending...'`) atribuível a
  colisão de recursos com a outra sessão rodando no mesmo checkout, não a
  esta story — reexecutada limpa.
- `npm test` — 2295/2295, sem regressão.
- Lane real `cache-sql-composition` rodada 2× contra Docker (Postgres
  real) por esta revisora: resultado idêntico em ambas —
  `{"firstARows":1,"queryCallsAfterHit":1,"unauthorized":"TENANT_CACHE_SQL_UNAUTHORIZED","divergence":"TENANT_CACHE_SQL_SCOPE_DIVERGENCE","firstBRows":1}`.
- `docker ps -a`/`docker network ls` com filtro `label=dev.rls-drizzle.owner`
  antes e depois de todas as execuções: vazio em ambos os momentos — zero
  resíduo.
- `ps aux` ao final: nenhum processo próprio pendurado (`run-tests.mjs`
  residual pertencia à sessão paralela de 040-044, confirmado pelo aviso
  do despacho).

### Achados

Nenhum. AC1-AC4 demonstrados e reproduzidos de forma idêntica em 2
execuções independentes da lane; achado de divergência reintroduzido e
confirmado detectável pelo teste atual.

reviewer: Quinn (@qa) / Claude Sonnet 5 (subagente), independente do autor.
