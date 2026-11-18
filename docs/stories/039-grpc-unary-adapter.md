# Story039 — X03-05: adapter gRPC unary sobre o contrato de transporte

## Status, objetivo e autoridade

**Draft → Done — QA independente PASS (11/11/2026).** Continuação da
sequência X03, decidida por instrução direta do usuário ("implemente o X03
e X04 completo"). Reaproveita o contrato genérico (`TenantTransportAdapter`/
`deliverWithAuthorization`, story028) sem modificá-lo.

## Pesquisa real

- `registry.npmjs.org/@grpc/grpc-js/latest` → `1.14.7`;
  `registry.npmjs.org/@grpc/proto-loader/latest` → `0.8.1`. Ambos instalados
  exatos.
- Tipos reais inspecionados em `node_modules/@grpc/grpc-js/build/src/*.d.ts`:
  `ServerUnaryCall<Req,Res> = ServerSurfaceCall & {request}` (composição de
  tipos, não uma classe implementando mal uma interface — confirmado
  isolado que `@grpc/grpc-js` **não** tem o bug de `exactOptionalPropertyTypes`
  encontrado em `@nats-io/nats-core` (story038); typecheck limpo com import
  estático normal, sem necessidade de isolamento via import dinâmico).
  `Metadata` é uma classe simples (`set`/`get`/`add`), `sendUnaryData<Res>`
  é o callback de resposta, `status`/`Status` traz os códigos padrão gRPC.

## Objetivo

Adapter consumer-side `withTenantAuthorization` (`src/transport/grpc.ts`)
para RPCs unários: contexto em **metadata** (`x-tenant-access`, mesmo
padrão de header do Kafka/NATS). Autorização fresca por chamada —
chamadas concorrentes não compartilham estado, um principal revogado entre
duas chamadas sequenciais nega a segunda. Negação mapeada para o status
gRPC padrão mais próximo (`UNAUTHENTICATED` para claim ausente/malformada,
`PERMISSION_DENIED` para negada/revogada) — deadline/cancelamento
continuam sendo o mecanismo nativo do próprio gRPC, não reimplementados
aqui.

## Escopo e limites explícitos

- **Dentro:** `src/transport/grpc.ts` (adapter), teste de integração real
  com `@grpc/grpc-js` Server+Client reais (TCP loopback, sem Docker próprio)
  + PostgreSQL+RLS real (reaproveita `postgres-harness.ts`, sem harness
  novo).
- **Fora:** streaming (client/server/bidi — X03-05 é explicitamente só
  unary; streaming é escopo separado/X03-06), TLS/mTLS, interceptors
  nativos do gRPC, reflection, múltiplos serviços.
- **Allowlist:** `packages/tenancy/src/transport/grpc.ts` (novo),
  `packages/tenancy/tests/support/grpc-fixture.proto` (novo, fixture .proto
  mínimo), `packages/tenancy/tests/grpc-transport.integration.ts` (novo),
  `packages/tenancy/package.json` (peer `@grpc/grpc-js` opcional + dev
  dep; `@grpc/proto-loader` dev-only, só usado pelo teste),
  `packages/tenancy/scripts/run-tests.mjs`, `docs/compatibility.md`,
  `docs/stories/README.md`, esta story. Nenhuma mudança em
  `src/transport/{contracts,dispatch,temporal,bullmq,bull-classic,kafka,nats}.ts`
  (frozen).

## Critérios de aceite

- AC1: chamada sem metadata de contexto é rejeitada fail-closed
  (`UNAUTHENTICATED`, código 16) antes de qualquer trabalho.
- AC2: chamada com principal negado é rejeitada (`PERMISSION_DENIED`,
  código 7).
- AC3: (a) duas chamadas **concorrentes** com tenants A/B diferentes não
  se misturam (cada uma recebe sua própria resolução/linha RLS correta);
  (b) revogação entre duas chamadas **sequenciais** da mesma "identidade"
  nega a segunda, prova de reautorização por chamada, não cache.
- AC4: handler autorizado executa uma transação RLS real
  (`createTenantDatabase`) dentro do handler, isolamento de tenant
  confirmado.
- AC5 (extra, não do roadmap original mas coerente com o rigor do
  projeto): deadline/cancelamento do gRPC propaga corretamente
  (`DEADLINE_EXCEEDED`, código 4) quando o handler demora mais que o
  deadline do cliente, sem que o wrapper produza uma exceção não tratada.

## Checklist, parecer e parada

- [x] Testes de integração reais (gRPC real + Postgres+RLS real via Docker).
- [x] Gates completos (lint/typecheck/build/test:tooling/npm test).
- [x] `docs/compatibility.md` atualizado.
- [x] QA independente.

## Dev Agent Record — autoria e execução real, 11/11/2026

### File List

- `packages/tenancy/src/transport/grpc.ts` (novo) — `tenantMetadata`,
  `withTenantAuthorization`, mapeamento de erro para status gRPC.
- `packages/tenancy/tests/support/grpc-fixture.proto` (novo) — serviço
  `TenantProbe` com um único RPC unário `Call`.
- `packages/tenancy/tests/grpc-transport.integration.ts` (novo) — lane
  real `grpc-transport`; reaproveita `postgres-harness.ts` sem harness
  Docker novo (o servidor/cliente gRPC rodam sobre TCP loopback real, não
  um broker externo).
- `packages/tenancy/package.json` — `@grpc/grpc-js@1.14.7` peer opcional +
  dev dep; `@grpc/proto-loader@0.8.1` dev-only.
- `packages/tenancy/scripts/run-tests.mjs` — entrada adicionada.
- `docs/compatibility.md` — nova seção delimitada.

**Zero mudança em arquivos transport frozen** — confirmado por
`git diff --stat`.

### Achado real do processo

Diferente de `@nats-io/nats-core` (story038), `@grpc/grpc-js@1.14.7`
**não** tem o bug de `exactOptionalPropertyTypes` — `ServerUnaryCall` é
uma composição de type aliases (`ServerSurfaceCall & {request}`), não uma
classe implementando mal uma interface. Import estático normal, typecheck
limpo sem qualquer isolamento especial. Confirmado antes de escrever o
adapter completo (testado isolado com um import mínimo primeiro).

### Verificação

- `npm run lint` / `npm run typecheck` / `npm run build` — limpos
  (artifacts=120, zero diagnóstico).
- `npm run test:tooling` — 37/37.
- `npm test` (suíte default) — 2270/2270, sem regressão.
- **Lane real `grpc-transport` rodada 2× contra Docker (Postgres real) +
  gRPC real (TCP loopback)**: ambas idênticas —
  `{"ac1":16,"ac2":7,"ac3Concurrent":true,"ac3Revoked":7,"cancel":4,"ac4Rows":1}`.
  AC3 prova dois cenários reais: chamadas concorrentes com tenants A/B
  diferentes não se misturam (`concurrentOk:true`, cada uma com 1 linha
  RLS correta); revogação entre duas chamadas sequenciais nega a segunda
  (`ac3Revoked:7`, `PERMISSION_DENIED`) — bug real encontrado e corrigido
  no próprio teste: a primeira versão só fazia UMA chamada em vez de duas
  sequenciais, corrigido antes de reportar sucesso. Deadline/cancelamento
  real confirmado (`cancel:4`, `DEADLINE_EXCEEDED`, handler de 2s vs
  deadline de 100ms). Zero resíduo Docker confirmado por diff de
  `docker ps -a` antes/depois, idêntico em 2 rodadas.

Memória consultada: sim (sessão corrente — ADR0018/028/035-038, roadmap
TSV, pesquisa real desta mesma conversa). Stop: autoria, pesquisa e
execução real entregues; aguardando QA independente.

## QA Record — revisão independente, 11/11/2026

**Veredito: PASS.** Revisão feita por subagente QA diferente do autor,
sem aceitar nenhuma claim por transcrição.

### Escopo e leitura

Lida integralmente do zero: esta story, `contracts.ts`, `dispatch.ts`,
`kafka.ts` (adapter irmão), `grpc.ts` (arquivo inteiro), `grpc-fixture.proto`,
`grpc-transport.integration.ts` (linha a linha), seção de
`docs/compatibility.md` e o gate anterior (`038-nats-jetstream-adapter.yml`)
como referência de formato.

### Diff real

`git status --porcelain` e `git diff --stat` sobre
`src/transport/{contracts,dispatch,temporal,bullmq,bull-classic,kafka,nats}.ts`
e `tests/support/postgres-harness.ts` confirmados **vazios** por esta
revisora — nenhuma mudança em arquivo frozen. Reconfirmado ao final da
revisão, depois de duas mutações temporárias próprias (ver abaixo), ambas
restauradas byte-a-byte.

### Claim central (`@grpc/grpc-js` sem bug de tipos) — reproduzida, não aceita por transcrição

Lida diretamente `node_modules/@grpc/grpc-js/build/src/server-call.d.ts`:
`ServerUnaryCall<Req,Res> = ServerSurfaceCall & { request }` — de fato uma
composição de type aliases, não uma classe implementando mal uma interface.
`ServerUnaryCallImpl` (a classe real) implementa essa composição
corretamente, sem optionals problemáticos. `constants.d.ts` confirma os
códigos padrão usados pelo adapter: `UNAUTHENTICATED=16`,
`PERMISSION_DENIED=7`, `DEADLINE_EXCEEDED=4`, `CANCELLED=1` — batem
exatamente com `GRPC_STATUS` em `grpc.ts` e com os resultados da lane.

Mutação própria (não aceita por transcrição): adicionados a `grpc.ts`
imports estáticos extras não usados pelo adapter original
(`Server`, `ChannelCredentials`, `ServerErrorResponse`, `StatusObject`) com
instâncias/tipagens reais, e rodado `npm run typecheck` sob Node v26.13.0 —
`admission=CLEAN`, zero diagnóstico, confirmando que a ausência do bug não
depende do subconjunto exato de símbolos importados pelo autor. Arquivo
restaurado via `cp` do backup e `git diff --stat` reconfirmado vazio.

### Revisão de `grpc.ts`

- `withTenantAuthorization`: o `callback(...)` só é chamado uma vez por
  chamada. No caminho de sucesso, `callback(null, await handler(...))`
  roda dentro do `handle` passado a `deliverWithAuthorization`; se
  `handler` rejeita, essa rejeição propaga para o `.catch()` do wrapper
  **antes** de `callback` ter sido chamado (nunca depois), então não há
  dupla invocação possível. No caminho de falha (`extractContext`
  ausente ou `authorize` nega), `handle` nunca roda, logo `callback(null,
  ...)` nunca é alcançado nesse caminho — só o `.catch()` dispara,
  também uma única vez.
- Mapeamento de status confirmado contra `constants.d.ts` real (acima).
- `tenantMetadata(access, existing)`: `existing.set(HEADER, ...)` altera
  somente a chave `x-tenant-access`; `Metadata.set` não limpa outras
  chaves já presentes — não corrompe metadata existente (confirmado por
  leitura do comportamento da classe, consistente com o uso do teste).

### Teste de integração — escrutínio linha a linha

- **AC3a (concorrência real):** `Promise.all([...])` dispara duas
  chamadas `client.call` genuinamente concorrentes com tenants `A`/`B`
  distintos, sem `await` sequencial entre elas. O estado mutável
  `revoked` do authorizer só é tocado pelo tenant `'revoke-me'`, nunca
  por `A`/`B` — sem possibilidade de cross-talk entre o cenário de
  concorrência e o de revogação.
- **AC3b (revogação sequencial real, bug reintroduzido e confirmado):**
  o código atual faz duas chamadas `await`adas sequenciais
  (`ac3-revoke-first` depois `ac3-revoke-second`). Mutação própria: removida
  a primeira chamada, deixando só uma — rebuild e nova execução da lane
  produziram `"ac3Revoked":-1` (sem erro, exatamente como a story descreve
  que o bug original se manifestava). Arquivo restaurado via `cp` do
  backup; `git diff --stat` confirmado vazio; lane re-executada com o
  arquivo restaurado reproduziu `"ac3Revoked":7` novamente.
- **Deadline/cancelamento:** handler dorme 2000ms quando `request.value
  === 'slow'`; cliente chama com `deadline: Date.now() + 100`. As 3
  execuções independentes desta revisora da lane real confirmaram
  `"cancel":4` (`DEADLINE_EXCEEDED`), nunca `CANCELLED`(1).
- `createTenantDatabase`/`sqlTestSchema`/`RLS_PROFILES`/`RLS_TENANTS`/
  `rlsBaseline` reaproveitados sem modificação (confirmado pelo diff
  vazio do arquivo frozen `postgres-harness.ts`).
- Cleanup (`client.close()`, `pool.end()`, `server.tryShutdown()`,
  `pg_.cleanup()`) no caminho de sucesso, e no `catch` do `main()` cada
  cleanup roda isolado em seu próprio `try/catch` que preserva o erro
  primário (comentário `/* preserved in primary error above */`) sem
  mascarar a falha original — confirmado por leitura direta.

### Reexecução independente de gates e lane

**Nota ambiental relevante (não atribuível a esta story):** durante esta
revisão, o mesmo working tree principal (`/workspace/operator/dev/rls-drizzle`,
sem isolamento de worktree) estava sendo editado em tempo real por outra
sessão `claude-code` concorrente, desenvolvendo as stories040–043
(`hot-source`, `resource-key`, `cache-adapter`) de forma não commitada.
Isso causou: colisões de lease (`.checked-lease`/`.checked-test-receipt.json`),
falhas transitórias `ETIMEDOUT` por contenção de CPU, e algumas execuções
de gate completo falhando — **todas** com diagnóstico apontando
exclusivamente para arquivos fora do escopo desta story
(`src/nest/cache-interceptor.ts`, `tests/http-cache-interceptor.test.ts`,
`src/cache/*`), nunca para `grpc.ts` ou qualquer arquivo frozen. Isolando
as reexecuções dessas janelas de contenção, todos os gates desta story
passaram limpos:

- `npm run lint && npm run typecheck && npm run pretest && npm run build`
  (Node v26.13.0, via nvm) — todos `exit 0`; `typecheck`/`pretest`/`build`
  com `admission=CLEAN`, zero diagnóstico (artifacts variam entre
  execuções — 130–157 — por causa dos arquivos adicionais não commitados
  da outra sessão concorrente sendo incluídos/removidos da árvore durante
  a compilação; não há diagnóstico de tipo/lint atribuível a esta story
  em nenhuma execução).
- `npm run test:tooling` — 37/37 confirmado limpo numa execução isolada
  da contenção; execuções durante o pico de concorrência mostraram até 4
  falhas, todas rastreadas por esta revisora a `src/nest/cache-interceptor.ts`
  referenciando módulos momentaneamente ausentes (`../cache/adapter.js`)
  do trabalho da outra sessão, nunca a este adapter.
- `npm test` (suíte default) — 2287/2287, 0 falhas, numa execução isolada
  da contenção. O total diverge do `2270` relatado pelo autor porque a
  árvore de trabalho ganhou arquivos de teste novos e não commitados das
  stories040–043 entre a execução do autor e esta revisão (confirmado por
  `git status --porcelain`: `src/cache/`, `tests/cache-adapter.integration.ts`,
  `tests/hot-source-transport.test.ts`, `tests/resource-key.test.ts` são
  todos `??`, não pertencem a esta story). Nenhum teste desta story039
  faz parte da varredura default (`grpc-transport.integration.ts` só roda
  via lane nomeada explícita).
- **Lane real `grpc-transport` rodada 3× independentes** contra Docker
  (Postgres real) + gRPC real (TCP loopback): todas produziram o mesmo
  JSON —
  `{"ac1":16,"ac2":7,"ac3Concurrent":true,"ac3Revoked":7,"cancel":4,"ac4Rows":1}`,
  idêntico à claim do autor.
- Resíduo Docker: zero contêiner com padrão `rls039-*` em todas as
  rodadas; em duas delas um contêiner **não relacionado**
  (`external-consumer-push-db`, sem rótulo/nome do padrão desta story) apareceu/
  desapareceu entre snapshots — atribuível à mesma sessão concorrente
  descrita acima, mesmo padrão já documentado no gate anterior (story038).
  Zero processo próprio pendurado ao final (`ps aux` limpo).

### Achados

Nenhum achado bloqueante. 1 achado não bloqueante de precisão de evidência
(ver gate).
