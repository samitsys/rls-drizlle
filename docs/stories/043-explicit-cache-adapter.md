# Story043 — X04-02: cache adapter explícito

## Status, objetivo e autoridade

**Draft → Done — QA independente PASS (11/11/2026).** Continuação de X04, a
pedido do usuário. Depende de story042 (`resourceKey`) e reaproveita o
harness Redis existente (story027) — nenhum Docker/dependência nova
(`ioredis` já era peer/dev dependency, usado agora pela primeira vez em
`src/`).

## Objetivo

`createTenantCache` (`src/cache/adapter.ts`) embrulha um backend de
storage opaco (`get`/`set`/`delete` por chave, sem noção de tenant) com
autorização **fresca em toda chamada** — nunca uma vez só na construção,
nunca em cache entre chamadas. Reaproveita o mesmo `TenantAuthorizer` já
usado em todo o resto da biblioteca (sem contrato novo de autorização).
Falha de backend é classificada separadamente de negação de autorização
(`TENANT_CACHE_BACKEND_FAILURE` vs `TENANT_CACHE_UNAUTHORIZED`) — uma
falha de armazenamento nunca é tratada silenciosamente como "sem valor em
cache".

`ioredisBackend` (`src/cache/ioredis-backend.ts`) é a ligação real sobre
um cliente `ioredis` já conectado.

## Decisão de design — "no DB acquisition just to authorize cache" (TSV)

O adapter nunca abre uma conexão de banco para autorizar; a autorização é
só uma chamada ao `TenantAuthorizer` já existente (que pode ou não
consultar banco, isso é decisão do chamador, não deste adapter).

## Escopo e limites explícitos

- **Dentro:** `src/cache/adapter.ts`, `src/cache/ioredis-backend.ts`,
  teste de integração real contra Redis real (harness027, sem imagem
  Docker nova).
- **Fora:** TTL em unidades diferentes de milissegundos (TSV menciona
  "TTL unit" como dimensão, mas este adapter fixa milissegundos — unidade
  alternativa é decisão de chamador, não deste adapter), política
  automática de retry em falha de backend, serialização de valor
  (backend trabalha só com `string`, serialização é responsabilidade do
  chamador).
- **Allowlist:** `packages/tenancy/src/cache/adapter.ts` (novo),
  `packages/tenancy/src/cache/ioredis-backend.ts` (novo),
  `packages/tenancy/tests/cache-adapter.integration.ts` (novo),
  `packages/tenancy/scripts/run-tests.mjs`, esta story. Nenhuma mudança
  em `tests/support/redis-harness.ts` (frozen) nem em arquivos
  transport.

## Critérios de aceite

- AC1: armazenamento não autorizado — chamada negada antes de qualquer
  acesso ao backend (storage nunca tocado).
- AC2: hit/miss/TTL — miss antes do set, hit depois.
- AC3: invalidação com escopo — deletar a chave do tenant A não afeta a
  chave do tenant B.
- AC4: revoke-after-warm — um valor cacheado enquanto autorizado fica
  inacessível assim que o principal é revogado, mesmo que o valor ainda
  esteja fisicamente presente no backend (confirmado lendo o backend
  diretamente, por fora do adapter, provando que o dado não foi
  apagado — só o acesso via adapter é negado).
- AC5: concorrência — get/set concorrentes em chaves diferentes (A/B) não
  se contaminam.
- AC6: falha de backend é classificada distintamente de negação de
  autorização (`TENANT_CACHE_BACKEND_FAILURE`, não confundido com "sem
  valor").

## Checklist, parecer e parada

- [x] Testes de integração reais contra Docker (Redis real, sem imagem
      nova).
- [x] Gates completos (lint/typecheck/build/test:tooling/npm test).
- [x] `docs/compatibility.md`: N/A — `ioredis` já era dependência
      pinada; sem driver/versão nova para registrar.
- [x] QA independente.

## Dev Agent Record — autoria e execução real, 11/11/2026

### File List

- `packages/tenancy/src/cache/adapter.ts` (novo).
- `packages/tenancy/src/cache/ioredis-backend.ts` (novo).
- `packages/tenancy/tests/cache-adapter.integration.ts` (novo) — lane
  real `cache-adapter`, reaproveita `redis-harness.ts` sem modificação.
- `packages/tenancy/scripts/run-tests.mjs` — entrada adicionada.

**Zero mudança em `tests/support/redis-harness.ts` (frozen) e em
arquivos transport** — confirmado por `git diff --stat`.

### Achado real do processo

`import Redis from 'ioredis'` (default import) falha com `TS2709`/`TS2351`
sob `module: nodenext` — a interop de default export de um pacote CJS
nessa configuração exige o import nomeado (`import { Redis } from
'ioredis'`), que já é a forma correta exportada pelo próprio pacote
(`export { default as Redis } from "./Redis"`). Corrigido antes de
qualquer execução — não é um bug de tipos da lib (diferente do caso
`@nats-io/nats-core`, story038), é só a forma certa de importar.

### Verificação

- `npm run lint` / `npm run typecheck` / `npm run build` — limpos
  (artifacts=128, zero diagnóstico).
- `npm run test:tooling` — 37/37 (uma execução expirou por contenção de
  recursos com a QA da story039 rodando em paralelo no mesmo checkout —
  `cancelled:1` por timeout externo do meu próprio comando, não falha
  real; reexecutada sem timeout, 37/37 limpo).
- `npm test` — 2287/2287 (2279+8 da story042, sem regressão; `cache-adapter`
  é lane Docker explícita, não entra nessa contagem).
- **Lane real `cache-adapter` rodada 2× contra Docker (Redis real)**:
  ambas idênticas —
  `{"unauthorizedMiss":"DENIED","missBeforeSet":null,"hitAfterSet":"value-A","aAfterDeleteA":null,"bAfterDeleteA":"value-B","revokedAfterWarm":"DENIED","stillPhysicallyPresent":"value-B-again","concurrentA":"concurrent-A","concurrentB":"concurrent-B","backendFailure":"BACKEND_FAILURE"}`.
  Zero resíduo do harness desta story confirmado por diff de `docker ps -a`
  antes/depois (um container `external-consumer-push-db` não relacionado
  desapareceu entre as rodadas — ambiente externo concorrente, mesmo
  padrão já observado e documentado na story038, estruturalmente
  impossível de ter sido causado por este harness que só age sobre seus
  próprios rótulos/token).

Memória consultada: sim (sessão corrente — roadmap TSV, story027 Redis
harness, story038 sobre contenção de lease). Stop: autoria e execução
real entregues; aguardando QA independente.

## QA Record — revisão independente, 11/11/2026

**Veredito: PASS.** Revisão feita por subagente QA diferente do autor, sem
aceitar nenhuma claim por transcrição.

### Verificação de reautorização em toda chamada

Lida integralmente `src/cache/adapter.ts`. Confirmado por leitura: `get`,
`set` e `delete` chamam `await authorize(access)` como primeira operação,
antes de qualquer `guarded(() => backend.X(...))` — não há nenhum caminho
que alcance o backend sem passar por `authorize()` primeiro, e
`authorize()` nunca memoiza (chama `authorizer.authorize(access)` direto a
cada invocação, sem cache local).

### Reprodução independente do achado `import Redis from 'ioredis'`

Revertido `src/cache/ioredis-backend.ts` de `import type { Redis } from
'ioredis'` para `import type Redis from 'ioredis'` (default). `npm run
typecheck` (nvm 26.13.0) reproduziu `src/cache/ioredis-backend.ts(5,40):
error TS2709: Cannot use namespace 'Redis' as a type.` — mesma classe de
erro (interop de export CJS sob `module:nodenext`) que a story descreve.
Arquivo restaurado byte-a-byte; `npm run typecheck` voltou a
`admission=CLEAN`.

### Reexecução da lane real (Redis via Docker)

`node scripts/run-tests.mjs cache-adapter` executada **2× independentes**
por esta revisora; resultado idêntico nas duas:
`{"unauthorizedMiss":"DENIED","missBeforeSet":null,"hitAfterSet":"value-A","aAfterDeleteA":null,"bAfterDeleteA":"value-B","revokedAfterWarm":"DENIED","stillPhysicallyPresent":"value-B-again","concurrentA":"concurrent-A","concurrentB":"concurrent-B","backendFailure":"BACKEND_FAILURE"}`.
Confirma AC1-AC6: negação antes de tocar o storage, hit/miss/TTL,
invalidação com escopo (delete A não afeta B), **revoke-after-warm**
(valor cacheado some do acesso via adapter mas `stillPhysicallyPresent`
confirma que o backend nunca foi tocado pela revogação — leitura direta
via `client.get(keyB)` por fora do adapter), concorrência A/B sem
contaminação, falha de backend classificada como
`TENANT_CACHE_BACKEND_FAILURE` distinta de `TENANT_CACHE_UNAUTHORIZED`.

### Resíduo Docker

`docker ps -a` comparado antes/depois das 2 execuções da lane: única
diferença é o timestamp "Up" de um container alheio e não relacionado
(`external-consumer-test-w4c01`); zero container/rede criado por esta lane
sobrevivente.

### Reexecução dos demais gates

`npm run lint` / `npm run typecheck` / `npm run pretest` (`artifacts=163`)
/ `npm test` (2295/2295) / `npm run test:tooling` (37/37) — todos limpos
nesta rodada em lote (ver gates irmãs 040/042/044 para o mesmo log).

### Conclusão

Nenhum achado novo. Achado documentado pelo próprio autor (`TS2709`)
reproduzido de forma independente, não aceito por transcrição; fix
confirmado correto.
