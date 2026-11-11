# Story044 — X04-03: interceptor HTTP cache para Nest

## Status, objetivo e autoridade

**Draft → Done — QA independente PASS (11/11/2026).** Continuação de X04, a
pedido do usuário. Depende de story042 (`resourceKey`) e story043
(`createTenantCache`) — reaproveita ambos sem modificação.

## Objetivo

`createTenantHttpCacheInterceptor` (`src/nest/cache-interceptor.ts`) é um
`NestInterceptor` que cacheia respostas **só de GET** (TSV: "GET-only
conservative proposal; method exceptions require explicit decision" —
nenhuma extensão implícita a outros métodos). Elegibilidade de método é
checada **antes** de qualquer trabalho de chave/metadata (nenhum
`resourceKey` é computado para uma requisição não-GET). Autorização
acontece em toda requisição via o `TenantCacheAdapter` já existente
(nunca em cache) — "Auth before hit". Nunca substitui ou ignora guards
existentes (TSV: "No TenancyModule/guard bypass per resource") — o
interceptor só lê a claim já resolvida por um guard anterior; nunca
autentica por conta própria.

## Achado real do processo — decorators como chamada de função, não `@sintaxe`

O TypeScript 7.0.2 deste projeto rejeita a sintaxe `@Controller()`/`@Get()`
tradicional do NestJS quando aplicada a um método com tipo de retorno
inferido (`TS1241`/`TS1270`, incompatibilidade entre o novo modelo de
decorators do TC39 e o modelo legado que o NestJS usa). Confirmado que
isso **já era um padrão estabelecido** neste projeto: nenhum arquivo em
`tests/support/nest-http-app.ts` usa sintaxe `@Decorator`, todos aplicam
os decorators do Nest como **chamadas de função diretas**
(`Controller()(Classe); Get(rota)(Classe.prototype, chave, descriptor);`).
Segui exatamente esse padrão já existente (REUSE, não reinvenção) no novo
teste.

## Achado real do processo — lacuna no fixture do self-test de tooling

`npm run test:tooling` falhou (`TS2307: Cannot find module
'../cache/adapter.js'`) porque `scripts/checked-tooling.test.mjs` copia um
allowlist **fixo** de subdiretórios de `src/` para um sandbox de teste
(`src/context`, `src/drizzle`, `src/postgres-js`, `src/nest`,
opcionalmente `src/cli`) — esse allowlist nunca incluiu `src/cache/` (nem
`src/transport/`, mas nada ali importava de lá até agora). Meu
`src/nest/cache-interceptor.ts` é o primeiro arquivo dentro de um
diretório copiado que importa de `src/cache/`, expondo a lacuna.
Corrigido adicionando uma linha `fs.cpSync` para `src/cache` no fixture
— mudança mínima, só o necessário para destravar, sem tocar
`src/transport` (nada depende disso ainda, YAGNI).

## Escopo e limites explícitos

- **Dentro:** `src/nest/cache-interceptor.ts`, teste real com app Nest
  real (Express real, sem Docker — backend de cache em memória, já
  provado real contra Redis na story043).
- **Fora:** decorators próprios (`@Cacheable()` etc. — API explícita via
  factory function, sem metadata reflection adicional), TTL
  configurável por rota (fixo nas `options` do interceptor), cache
  compartilhado entre principals do mesmo tenant (a chave já inclui
  `tenantId`; "shared only public" fica a cargo do chamador via `scope`).
- **Allowlist:** `packages/tenancy/src/nest/cache-interceptor.ts` (novo),
  `packages/tenancy/tests/http-cache-interceptor.test.ts` (novo),
  `packages/tenancy/scripts/checked-tooling.test.mjs` (1 linha, fixture
  do self-test). Nenhuma mudança em `src/cache/{adapter,ioredis-backend,resource-key}.ts`
  (frozen, stories042/043) nem em arquivos transport.

## Critérios de aceite

- AC1: GET é cacheado — chamadas repetidas do mesmo tenant não
  reinvocam o handler.
- AC2: POST nunca é cacheado — handler reinvocado em toda chamada.
- AC3: tenants diferentes têm entradas de cache independentes, sem
  compartilhamento cruzado.
- AC4: revoke-after-warm — uma resposta cacheada fica inacessível assim
  que o principal é revogado (auth antes do hit, nunca serve stale).
- AC5: erro de autorização do cache propaga como `TenantCacheError`, não
  é engolido silenciosamente como miss.

## Checklist, parecer e parada

- [x] Testes reais (Nest+Express real, HTTP real via `node:http`, sem
      Docker — backend de cache em memória; binding real contra Redis já
      provado na story043, não reexecutado aqui).
- [x] Gates completos (lint/typecheck/build/test:tooling/npm test).
- [x] `docs/compatibility.md`: N/A — nenhuma dependência externa nova.
- [x] QA independente.

## Dev Agent Record — autoria e execução real, 11/11/2026

### File List

- `packages/tenancy/src/nest/cache-interceptor.ts` (novo).
- `packages/tenancy/tests/http-cache-interceptor.test.ts` (novo) — 5
  casos, app Nest real.
- `packages/tenancy/scripts/checked-tooling.test.mjs` — 1 linha
  adicionada (fixture do self-test de tooling, achado real acima).

**Zero mudança em `src/cache/{adapter,ioredis-backend,resource-key}.ts`
(frozen, stories042/043)** — confirmado por `git diff --stat`.

### Verificação

- `npm run lint` / `npm run typecheck` / `npm run build` — limpos
  (artifacts=130, zero diagnóstico).
- `npm run test:tooling` — 37/37 (após a correção do fixture descrita
  acima; antes da correção, 4/37 falhavam de forma reproduzível, não
  transitória — confirmado não ser contenção de lease ao reexecutar
  duas vezes com o mesmo resultado antes de investigar a causa raiz).
- `npm test` — 2292/2292 (2287+5, sem regressão).

Nota sobre contenção de recursos: várias execuções de gate colidiram
com a QA independente da story039 (gRPC) rodando em paralelo no mesmo
checkout (`EEXIST` no lease compartilhado). A própria QA da story039
confirmou isso de forma independente em seu relatório final, atribuindo
corretamente a causa a duas sessões concorrentes sem isolamento de
worktree — risco de processo do projeto, não desta story.

Memória consultada: sim (sessão corrente — stories042/043, padrão de
decorators de `nest-http-app.ts`). Stop: autoria e execução real
entregues; aguardando QA independente.

## QA Record — revisão independente, 11/11/2026

**Veredito: PASS.** Revisão feita por subagente QA diferente do autor, sem
aceitar nenhuma claim por transcrição.

### Verificação GET-only antes de qualquer trabalho de chave

Lida integralmente `src/nest/cache-interceptor.ts`. Confirmado por leitura
linha a linha: `if (request.method !== 'GET') return next.handle();`
roda **antes** do `defer(() => { ... resourceKey(...) ... })` — uma
requisição não-GET nunca entra no bloco que calcula `resourceKey` ou
chama `cache.get`/`cache.set`. Não é só "não cacheado": é "nunca sequer
autoriza/computa chave" para non-GET, exatamente como a story alega.

### Verificação do padrão de decorators-como-função

Comparado `tests/http-cache-interceptor.test.ts` linha a linha com
`tests/support/nest-http-app.ts`: o padrão `Controller()(Classe);
Get(rota)(Classe.prototype, chave, descriptor);` já é usado em
`nest-http-app.ts` (ex.: `Controller()(DataController);
UseGuards(FixtureGuard)(DataController);` + loop aplicando `Get(route)(...)`
sobre os descritores). Confirmado que o teste novo reaproveita o padrão
já estabelecido, não inventa uma forma nova.

### Reprodução independente da lacuna do fixture de tooling

Removida a linha `fs.cpSync(... 'src/cache' ...)` de
`scripts/checked-tooling.test.mjs`. `npm run test:tooling` reproduziu
exatamente **4/37 falhas**, todas com
`AssertionError [ERR_ASSERTION]: src/nest/cache-interceptor.ts(4,41): error
TS2307: Cannot find module '../cache/adapter.js' or its corresponding type
declarations.` (e a mesma para `../cache/resource-key.js`) — igual ao
relatado pela story. Arquivo restaurado byte-a-byte; `npm run test:tooling`
voltou a 37/37.

### Reexecução dos gates

- `npm run lint` / `npm run typecheck` — limpos.
- `npm run pretest` — `ADMISSION: CLEAN`, `artifacts=163`.
- `npm test` — 2295/2295, incluindo os 5 testes de
  `tests/http-cache-interceptor.test.ts` (GET cacheado, POST nunca
  cacheado, tenants isolados, revoke-after-warm, erro de autorização não
  engolido como miss — todos confirmados no output).
- `npm run test:tooling` — 37/37 (após restauração).
- Lane Docker: N/A (app Nest + Express reais, backend de cache em
  memória, sem Docker — `http-cache-interceptor` não aparece no mapa
  `lanes` de `run-tests.mjs`).

### Conclusão

Nenhum achado novo. Os dois achados reais documentados pelo próprio autor
(GET-only antes do trabalho de chave; lacuna do fixture de tooling) foram
reproduzidos de forma independente por esta revisora, não aceitos por
transcrição.
