# Story035 — X03-02: adapter BullMQ sobre o contrato de transporte

## Status, objetivo e autoridade

**Draft → Done — QA independente PASS, 11/11/2026** (revisora não participou
da autoria; ver "QA Record — revisão independente" ao final; zero achados).
Decidida por instrução direta do
usuário (continuação de "implemente X03/X04/X05/ALL-01 + NATS/JetStream"),
satisfazendo a barreira "nova demanda e story própria" que o
[ADR0018](../decisions/0018-temporal-authorization-and-redis-harness.md)
deixou explicitamente aberta para adapters de transporte concretos
(Kafka/Bull/gRPC) além do contrato genérico e do adapter Temporal (028/029).

Reaproveita integralmente o contrato já existente e aprovado
(`TenantTransportAdapter`/`deliverWithAuthorization`, story028) e o harness
Redis já existente (`RedisFixture`, story027, imagem `redis:8.2-alpine`
pinada) — nenhuma decisão de design nova, só um adapter concreto sobre
infraestrutura já fechada.

## Pesquisa real (fontes primárias, grounded-docs não exposto nesta sessão)

- [docs.bullmq.io/guide/workers](https://docs.bullmq.io/guide/workers):
  `new Worker(queueName, async (job: Job) => {...})`; `job.data` é o
  payload; falha lançada no processor move o job para `failed` (retry
  automático conforme `attempts`/backoff configurados).
- `registry.npmjs.org/bullmq/latest`: versão atual `6.7.4`, peer
  dependencies `pg`/`redis`/`ioredis` todos opcionais (BullMQ aceita múltiplos
  backends; este projeto usa o backend Redis clássico, não o backend
  Postgres experimental, para reaproveitar o harness027 já fechado e manter
  o TSV "owned Redis+PG harness" como desenhado).
- `registry.npmjs.org/ioredis/latest`: versão atual `6.0.0`, compatível com
  o peer `ioredis: >=5.0.0` do BullMQ.

## Objetivo

Adapter consumer-side `withTenantAuthorization` (análogo ao Temporal,
`src/transport/bullmq.ts`) que embrulha o processor de um BullMQ Worker,
garantindo reautorização fresca a cada tentativa de processamento — inclusive
em retries após o job ter sido enfileirado há muito tempo, ou após
revogação do principal entre o enqueue e o consumo.

**Isto não implementa filas/jobs de produto** — só o adapter genérico
(`TenantJobData`, `tenantJobData`, `withTenantAuthorization`) e fixtures de
teste reais para prová-lo.

## Escopo e limites explícitos

- **Dentro:** `src/transport/bullmq.ts` (adapter), teste de integração real
  com Redis real (harness027) + Worker/Queue BullMQ reais + PostgreSQL+RLS
  real (confirmando que o handler, uma vez autorizado, executa uma query
  tenant-scoped de verdade via `createTenantDatabase`).
- **Fora:** mecanismo genérico de exactly-once/idempotência (deferido
  explicitamente pelo ADR0018, decisão1); Bull classic (X03-03, story
  separada); backend Postgres experimental do BullMQ; dead-letter queue
  customizada; sandboxed processors.
- **Allowlist:** `packages/tenancy/src/transport/bullmq.ts` (novo),
  `packages/tenancy/package.json` (peer `bullmq`/`ioredis` opcionais, dev
  deps), `packages/tenancy/tests/bullmq-transport.integration.ts` (novo),
  `packages/tenancy/scripts/run-tests.mjs`, `docs/compatibility.md`,
  `docs/stories/README.md`, esta story. Nenhuma mudança em
  `src/transport/{contracts,dispatch,temporal}.ts` (frozen, já aprovados).

## Critérios de aceite

- AC1: job com contexto ausente/malformado é rejeitado fail-closed
  (`TENANT_TRANSPORT_CONTEXT_MISSING`) antes de qualquer trabalho.
- AC2: job com principal revogado entre enqueue e consumo é rejeitado
  (`TENANT_TRANSPORT_UNAUTHORIZED`), não servido pela autorização original.
- AC3: revogação simulada **entre duas tentativas** do mesmo job (retry
  real do BullMQ) é reautorizada do zero na segunda tentativa — primeira
  autorizada sucede, segunda (revogada) falha fechado.
- AC4: job autorizado executa uma transação RLS real
  (`createTenantDatabase`) dentro do handler, isolamento de tenant
  confirmado.
- AC5: lane real executada contra Docker (Redis + Postgres), zero resíduo
  confirmado.

## Checklist, parecer e parada

- [x] Testes de integração reais contra Docker.
- [x] Gates completos (lint/typecheck/build/test:tooling/npm test).
- [x] `docs/compatibility.md` atualizado.
- [x] QA independente — PASS, 11/11/2026.

Memória consultada: sim (sessão corrente — ADR0018/028/029, roadmap TSV,
pesquisa real BullMQ/ioredis desta mesma conversa).

## Dev Agent Record — autoria e execução real, 11/11/2026

### File List

- `packages/tenancy/src/transport/bullmq.ts` (novo) — `TenantJobData`,
  `tenantJobData`, `withTenantAuthorization`, análogo ao adapter Temporal
  (`src/transport/temporal.ts`), tipado contra `Job<T>` real de `bullmq`
  (BullMQ tem uma classe Job concreta, diferente de Temporal que não tem
  sistema de registro).
- `packages/tenancy/package.json` — `bullmq@6.7.4`/`ioredis@6.0.0` como
  devDependencies + peerDependencies opcionais (mesmo padrão de
  `postgres`/`pg`).
- `packages/tenancy/tests/bullmq-transport.integration.ts` (novo) — lane
  real `bullmq-transport`.
- `packages/tenancy/scripts/run-tests.mjs` — entrada `bullmq-transport`
  adicionada.
- `docs/compatibility.md` — nova seção delimitada.

**Zero mudança em `src/transport/{contracts,dispatch,temporal}.ts`**
(frozen) — confirmado por `git diff --stat`.

### Decisão de design não trivial

`withTenantAuthorization` para BullMQ é tipado contra `Job<T>` real (não
100% agnóstico como o adapter Temporal), porque BullMQ não tem alternativa:
a única forma de "registrar" um handler é `new Worker(queueName,
processorFn)`, e o processor SEMPRE recebe um `Job` real da lib. O mesmo
nome de função (`withTenantAuthorization`) existe em `temporal.ts` e em
`bullmq.ts` — ambos não são re-exportados por um barrel comum
(`src/transport/index.ts` não inclui nenhum dos dois; confirmado que os
testes existentes de 028/029 já importam direto do arquivo específico, não
do barrel), então não há conflito de nome na prática.

### Verificação

- `npm run lint` / `npm run typecheck` / `npm run build` — limpos
  (artifacts=112).
- `npm run test:tooling` — 37/37.
- `npm test` (suíte default) — 2270/2270, sem regressão (lane
  `bullmq-transport` é Docker explícita, não entra nessa contagem).
- **Lane real `bullmq-transport` rodada 2× contra Docker (Redis+Postgres
  reais simultâneos)**: ambas idênticas —
  `{"ac1ac2":{"missing":"TENANT_TRANSPORT_CONTEXT_MISSING","denied":"TENANT_TRANSPORT_UNAUTHORIZED"},"ac3":{"firstAttemptRan":true,"secondAttemptDenied":true,"processorCallCount":1},"ac4":{"ok":true,"rows":1}}`.
  AC3 é a prova mais importante: usa o mecanismo de **retry real do
  BullMQ** (`attempts:2`, `backoff:{type:'fixed',delay:10}`), não uma
  segunda chamada manual — a primeira tentativa autoriza e falha por um
  erro transitório deliberado (forçando o BullMQ a re-enfileirar de
  verdade); a segunda tentativa real do worker é negada pela autorização
  (agora revogada) **antes** do processor rodar de novo
  (`processorCallCount:1`, nunca chega a 2). Zero resíduo Docker (ambos os
  fixtures) confirmado manualmente após cada execução.

Memória consultada: sim (sessão corrente). Stop: autoria, pesquisa e
execução real entregues; aguardando QA independente.

## QA Record — revisão independente, 11/11/2026

**Veredito: PASS.** Revisora independente (Quinn/subagente), sem participação
na implementação. Gate: `docs/qa/gates/035-bullmq-adapter.yml`.

### Código: padrão e escopo

- `bullmq.ts` confirmado estruturalmente idêntico ao padrão já aprovado em
  `temporal.ts` (story028/029): `bullmqConsumerAdapter` implementa só
  `extractContext`; `withTenantAuthorization` nunca chama o processor da
  aplicação sem passar primeiro por `deliverWithAuthorization` (núcleo
  frozen). Nenhuma garantia de isolamento é reimplementada no adapter.
- `git diff --stat -- src/transport/{contracts,dispatch,temporal}.ts`
  reexecutado por esta revisora: **vazio**. Confirma a claim central do
  autor — zero mudança em arquivo frozen.
- `git diff --stat -- tests/support/postgres-harness.ts
  tests/support/sql-test-schema.ts src/drizzle/index.ts`: também vazio.
  Fixtures de RLS reutilizadas sem modificação para o AC4.

### Pesquisa externa: verificada com fontes próprias, não aceita por transcrição

- `registry.npmjs.org/bullmq/latest` e `/ioredis/latest` confirmam
  `6.7.4`/`6.0.0` como `latest` real na data da revisão — idêntico ao
  declarado. `node_modules/bullmq/package.json` confirma peer
  `ioredis: >=5.0.0`, satisfeito pela 6.0.0 instalada.
- O requisito `maxRetriesPerRequest: null` para conexões passadas a um
  BullMQ `Worker` foi confirmado via busca externa independente (não só
  aceito da citação do autor): é um requisito documentado/conhecido do
  BullMQ para workers, não uma invenção. O shape `new Worker(name,
  processorFn)` / `job.data` também confirmado consistente com a
  documentação oficial.

### AC3 (retry real) — escrutínio linha a linha, a claim mais crítica

Confirmado que o mecanismo é genuíno, não simulado:

1. `queue.add(..., { attempts: 2, backoff: { type: 'fixed', delay: 10 } })`
   configura o BullMQ real para reprocessar o MESMO job uma segunda vez após
   falha — não é uma segunda chamada manual da função no teste.
2. Primeira tentativa: `authorizeCalls` vai a `1` dentro de
   `deliverWithAuthorization` (núcleo frozen), autoriza, e só **depois** disso
   o processor interno roda e lança o erro transitório deliberado
   (`processorCallCount===1` força o throw) — ou seja, a falha da 1ª
   tentativa não é de autorização, é um erro de negócio simulado que força o
   BullMQ a reenfileirar de verdade.
3. Segunda tentativa real do worker: `deliverWithAuthorization` chama
   `authorizer.authorize()` de novo (`authorizeCalls` vai a `2`) **antes** de
   qualquer acesso ao processor da aplicação; o authorizer agora nega, e
   `TenantTransportError` é lançado nesse ponto — o processor interno nunca
   chega a rodar pela segunda vez. Confirmado não só por inferência do evento
   `failed`, mas porque o próprio corpo do processor contém
   `assert.fail('processor must not run a second time...')`, que não
   dispara, e porque `processorCallCount` permanece em exatamente `1` nas
   duas reexecuções desta revisora.
4. `worker.on('failed', ...)` captura as duas falhas esperadas na ordem
   certa; a segunda mensagem contém literalmente `'Tenant authorization was
   denied or revoked for this delivery'` — comparação de substring exata do
   texto de `TenantTransportError`, não correspondência frouxa que aceitaria
   qualquer erro.

### AC4 (RLS real) e AC1/AC2

- `expected` é calculado a partir do baseline real do harness
  (`rlsBaseline(pg_.evidence.run)`), não hardcoded.
- `runAC1AC2` é deliberadamente unitário (sem Worker/Queue real). Não é
  lacuna: o dispatcher genérico (`deliverWithAuthorization`) já tem
  cobertura própria independente em `transport-dispatch.test.ts`, presente
  na suíte padrão.

### Reexecução independente dos gates (nenhum resultado aceito por transcrição)

- `npm run lint` / `npm run typecheck` / `npm run pretest` / `npm run build`
  — todos limpos. Typecheck com `admission=CLEAN`, `nativeExit=0`, **sem
  uso de waiver**. Build `artifacts=112`, idêntico ao declarado.
- `npm run test:tooling` — 37/37, 0 fail.
- `npm test` (suíte default) — 2270/2270, 0 fail. Idêntico ao declarado.
- `node scripts/run-tests.mjs bullmq-transport` rodado **2x independentes**
  contra Docker real (Redis+Postgres simultâneos): ambas as rodadas
  produziram o JSON idêntico ao declarado pelo autor —
  `{"ac1ac2":{"missing":"TENANT_TRANSPORT_CONTEXT_MISSING","denied":"TENANT_TRANSPORT_UNAUTHORIZED"},"ac3":{"firstAttemptRan":true,"secondAttemptDenied":true,"processorCallCount":1},"ac4":{"ok":true,"rows":1}}`,
  `processorCallCount:1` em ambas (nunca 2).
- `docker ps -a` / `docker network ls` verificados antes de qualquer
  execução e após cada rodada: nenhum container/rede novo em nenhum momento
  — zero resíduo. `ps aux | grep -i "run-tests|node.*worker|bullmq"`
  confirmado vazio (sem processo próprio pendurado) ao final.

### Achado fora de escopo (não bloqueante para esta story)

Durante a revisão, `docs/stories/022-shared-core-foundation.md` e
`docs/stories/README.md` (linhas 018/019) apareciam modificados no working
tree por uma edição não relacionada a esta story (remoção de 018/019 de
`depends_on`, "a pedido do usuário", 11/11/2026). Esta revisora não tocou
nem reverteu essa mudança — está fora do allowlist desta story e não afeta
o adapter BullMQ nem os gates reexecutados aqui. Sinalizado para o
coordenador confirmar rastreamento próprio.

### Conclusão

Zero achado bloqueante ou não bloqueante sobre o código desta story.
**Veredito: PASS.**

Memória consultada: não (revisão independente, deliberadamente sem
reaproveitar memória/handoff do autor; toda evidência nesta seção foi
reexecutada/reconfirmada do zero por esta revisora).
