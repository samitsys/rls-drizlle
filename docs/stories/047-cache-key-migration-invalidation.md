# Story047 — X04-05: migração e invalidação de chave

## Status, objetivo e autoridade

**Draft → Done — QA independente PASS, 11/11/2026.** Continuação de X04, a
pedido do usuário. Depende de story042 (`resourceKey`) e story043
(`createTenantCache`) — reaproveita ambos sem modificação. Pura lógica,
sem Docker (backend de cache em memória, já provado real na story043).

## Objetivo

`invalidateResourceKey` (`src/cache/key-migration.ts`) invalida
explicitamente **uma** chave de recurso conhecida e própria — nunca uma
varredura coringa/reset de todo o storage (TSV: "No whole-store reset or
wildcard cleanup of unowned resources"). O chamador precisa saber
exatamente quais dimensões identificam a entrada obsoleta; não há
mecanismo de descoberta/bus aqui (TSV: "No generic invalidation bus in
core").

**Caminho de migração padrão é o bump de `version`** (dimensão já
existente em `resourceKey`, X04-01), não deleção: entradas sob uma
`version` antiga simplesmente nunca mais são lidas quando os chamadores
migram para a nova versão, e expiram pelo próprio TTL — convivência
antigo/novo aprovada pelo TSV ("old/new format coexistence as
approved"). `invalidateResourceKey` só é necessário quando uma entrada
precisa sumir **antes** do TTL (ex.: sabidamente errada, não só
formato obsoleto).

## Escopo e limites explícitos

- **Dentro:** `src/cache/key-migration.ts`, `tests/cache-key-migration.test.ts`
  (node:test puro, backend de cache em memória).
- **Fora:** bus de eventos de invalidação, descoberta/varredura de chaves
  por padrão (wildcard), invalidação em cascata automática.
- **Allowlist:** `packages/tenancy/src/cache/key-migration.ts` (novo),
  `packages/tenancy/tests/cache-key-migration.test.ts` (novo). Nenhuma
  mudança em `src/cache/{adapter,resource-key}.ts` (frozen).

## Critérios de aceite

- AC1: deleta exatamente a chave própria, não uma chave irmã com tenant
  diferente (sem deleção cross-tenant).
- AC2: não afeta uma chave irmã com `version` diferente (convivência
  antigo/novo).
- AC3: reautoriza (nunca um bypass ao redor do adapter de cache).

## Checklist, parecer e parada

- [x] Testes reais (node:test puro, backend de cache já provado real na
      story043).
- [x] Gates completos (lint/typecheck/build/test:tooling/npm test).
- [x] `docs/compatibility.md`: N/A — nenhuma dependência externa nova.
- [x] QA independente.

## Dev Agent Record — autoria e execução real, 11/11/2026

### File List

- `packages/tenancy/src/cache/key-migration.ts` (novo).
- `packages/tenancy/tests/cache-key-migration.test.ts` (novo) — 3 casos.

**Zero mudança em `src/cache/{adapter,resource-key}.ts` (frozen,
stories042/043)** — confirmado por `git diff --stat`.

### Verificação

- `npm run lint` / `npm run typecheck` / `npm run build` — limpos
  (artifacts=134, zero diagnóstico).
- `npm run test:tooling` — 37/37.
- `npm test` — 2295/2295 (2292+3, sem regressão).

Memória consultada: sim (sessão corrente — stories042/043, roadmap TSV).
Stop: autoria e execução real entregues; aguardando QA independente.

## QA Record — revisão independente, 11/11/2026

**Veredito: PASS.** Revisão em lote com stories045/046, por subagente QA
dedicado, cética e independente do autor.

### Leitura e confirmação de escopo

- `src/cache/key-migration.ts` lido por inteiro: `invalidateResourceKey`
  apenas compõe a chave via `resourceKey(dimensions)` (função já congelada,
  story042) e delega a um único `cache.delete(access, key)` — não há
  varredura, wildcard ou acesso a nenhuma outra chave; o chamador só pode
  invalidar exatamente a combinação de dimensões para a qual ele compõe uma
  chave, confirmando "no cross-tenant deletion is possible" da própria
  story.
- `git diff --stat` para `src/cache/{adapter,resource-key}.ts`: vazio —
  confirmado zero mudança em arquivo frozen.

### Verificação do AC1 (chave irmã com tenant diferente não afetada)

`tests/cache-key-migration.test.ts` já cobre exatamente este cenário
(teste 1): adiciona `dimsB` (tenant `'B'`) ao lado de `dims` (tenant `'A'`),
invalida só `dims`, e assert que `dimsB` permanece. Executado via `npm
test` nesta revisão (ver abaixo) com resultado
`✔ invalidateResourceKey deletes exactly the owned key, not a sibling with
a different tenant` — confirmado passando; a lógica de `resourceKey`
(enquadramento netstring por dimensão, story042) garante que `tenantId`
diferente produz uma chave fisicamente distinta, então não há como o
`delete` de uma colidir com a outra.

### Verificação do AC2 (chave irmã com version diferente não afetada)

Mesmo raciocínio para o teste 2 (`oldDims`/`newDims`, mesma `tenantId`,
`version` diferente): `✔ invalidateResourceKey does not affect a sibling
with a different version (old/new coexistence)` — confirmado passando.
Convivência antigo/novo real: a chave de `version:'v2'` nunca é tocada pela
invalidação da `version:'v1'`.

### Verificação do AC3 (reautorização, não bypass)

Teste 3 usa um authorizer `deny` (`authorize: async () => null`) e espera
rejeição (`assert.rejects`) — `invalidateResourceKey` não contorna
`cache.delete`, que já reautoriza a cada chamada (`createTenantCache`,
story043, `src/cache/adapter.ts` linha 55: `async delete(access, key) {
await authorize(access); ... }`). Confirmado passando:
`✔ invalidateResourceKey reauthorizes (never a bypass around the cache
adapter)`.

### Reexecução independente dos gates (Node v26.13.0)

- `npm run lint` / `npm run typecheck` — limpos (`admission=CLEAN`, zero
  diagnóstico, native0 conforme ADR0013).
- `npm run pretest` / `npm run build` — limpos (`EMISSION: nativeExit=0`).
- `npm run test:tooling` — 37/37 numa execução isolada da contenção da
  sessão paralela (stories040-044); ver nota em story045 §QA Record.
- `npm test` — 2295/2295, incluindo os 3 casos de `cache-key-migration.test.ts`
  confirmados individualmente no log (`invalidateResourceKey ...`), sem
  regressão.
- `cache-key-migration` não usa Docker — confirmado: o teste é `node:test`
  puro sobre backend de cache em memória (`memoryBackend()`), roda dentro
  de `npm test` normal, não aparece em `scripts/run-tests.mjs` (sem entrada
  de lane para esta story).
- `ps aux` ao final: nenhum processo próprio pendurado; sem Docker
  envolvido nesta story, logo sem resíduo possível.

### Achados

Nenhum. AC1-AC3 demonstrados pela suíte existente, que já cobre
precisamente os cenários de chave irmã por tenant e por version exigidos
pelo despacho; nenhuma modificação adicional de teste foi necessária por
já serem suficientes e diretos.

reviewer: Quinn (@qa) / Claude Sonnet 5 (subagente), independente do autor.
