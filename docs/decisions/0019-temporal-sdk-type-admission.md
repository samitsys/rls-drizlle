# ADR 0019 — Temporal SDK instalado e correção física de três TS2344 upstream

Data UTC: 09-10/11/2026. Decisão humana aceita.

**Fechamento:** [story 029](../stories/029-temporal-adapter.md) implementou o
adapter, verificou real `npm run test:temporal` (4 cenários: allow/deny/
multi-step/schedule) contra o test server oficial do SDK, e corrigiu os três
diagnósticos TS2344 por **patch físico declaration-only**, não waiver.

## Direção humana e pivô de arquitetura

Sob o [ADR0018](0018-temporal-authorization-and-redis-harness.md), o usuário
pediu a integração real com Temporal ("faça com o temporal"). Ao encontrar os
três diagnósticos TS2344 novos, a decisão original (ver histórico abaixo)
aceitou-os como **waiver experimental** ("1"). Antes do commit, `origin/main`
recebeu 13 commits de outro colaborador que **eliminaram inteiramente a
tolerância a waiver** do pipeline real (`scripts/compile-checked.mjs` e
`scripts/type-diagnostics.mjs` agora exigem `admission === 'CLEAN'` sem
fallback, substituindo o waiver Drizzle anterior por um patch físico
hash-verificado em `compat/drizzle-rc5-exact-optional-types.mjs`). Apresentada
a escolha entre reescrever o Temporal como patch físico equivalente ou manter
o waiver (tecnicamente incompatível com o novo regime), o usuário respondeu
**"1"**: escrever o patch físico, seguindo exatamente o padrão já estabelecido.
Instrução complementar: **"aceitar como esta desde que funcione"** — pragmatismo
sobre perfeição, desde que a correção seja real e verificada empiricamente, não
suposta.

## Instalação

`@temporalio/client`, `@temporalio/worker`, `@temporalio/activity`,
`@temporalio/workflow`, `@temporalio/testing`, todos **`1.25.0`** exato.
`devDependencies` apenas; nenhum vira `peerDependencies` porque
`src/transport/temporal.ts` **não está exportado** em
`package.json#exports`. Node26.13.0/npm11.

Verificado, real: `TestWorkflowEnvironment.createTimeSkipping()`/`createLocal()`
baixa e inicia o test server oficial do SDK, um `Worker` real processa um
Workflow real ponta a ponta — não é mock do SDK.

## Os três TS2344 e sua causa real

Sob `strict`/`exactOptionalPropertyTypes: true`/TypeScript **7.0.2**, três
`.d.ts` do próprio SDK Temporal não satisfazem suas constraints genéricas:

| Arquivo | Linha/Col | Code | Causa raiz |
| --- | --- | --- | --- |
| `@temporalio/client/lib/schedule-client.d.ts` | 28,110 e 99,68 | TS2344 | `Pick<WorkflowStartOptions<Workflow>, ...>` exige `undefined` explícito em 10 campos opcionais de `BaseWorkflowOptions`/`WithWorkflowArgs` (`@temporalio/common`) e 3 campos de `WorkflowOptions` (`@temporalio/client`) — mesma classe de bug do waiver Drizzle original (ADR0005/0007/0010/ADR0013 do outro colaborador): o SDK não foi compilado com `exactOptionalPropertyTypes`, então seus campos `foo?: T` (sem `\| undefined`) quebram quando um consumidor com essa flag tenta satisfazer um `Pick<...>` sobre eles. |
| `@temporalio/worker/lib/worker.d.ts` | 279,55 | TS2344 | `protected readonly evictionsEmitter: EventEmitter<[never]>` não satisfaz a constraint `T extends EventMap<T>` do `@types/node` moderno: `EventMap<T> = Record<keyof T, any[]>`, e um tuple `[never]` tem propriedades herdadas (`length`, `push`, ...) cujos tipos reais (number, function) nunca são `any[]`. Causa estrutural diferente da linha acima — não é a mesma categoria "falta `\| undefined`", é um tuple usado onde o `@types/node` atual espera um mapa de eventos. |

Investigação empírica antes de patchar: testei a hipótese "mesmo padrão do
Drizzle" (adicionar `\| undefined`) nos 9+1 campos de `WorkflowStartOptions`
primeiro — **resolveu os dois erros do `schedule-client.d.ts`** depois de
cobrir todos os campos do `Pick` (não só um). Para o terceiro erro
(`EventMap<[never]>`), a hipótese "mesmo padrão" **não se aplicava** (não é
campo opcional) — troquei `EventEmitter<[never]>` por
`EventEmitter<Record<never, never>>` (expressa corretamente "sem eventos
públicos" e satisfaz `Record<keyof T, any[]>` pois `Record<never, never>` não
tem chaves a verificar), testado e confirmado via `tsc --noEmit` real.

## Patch físico, não waiver

`compat/temporal-1.25.0-exact-optional-types.mjs`: mesmo padrão hash-verificado
dos patches Drizzle (`compat/drizzle-rc5-exact-optional-types.mjs`,
`compat/drizzle-rc5-postgres-js-types.mjs`) — recipe com
`beforeBytes`/`afterBytes`/`beforeSha256`/`afterSha256` por arquivo, lease
transacional por root de pacote (`@temporalio/common`, `@temporalio/client`,
`@temporalio/worker`, cada um com seu próprio diretório de lease), rollback em
qualquer falha intermediária, runtime witnesses (`.js`/`.js.map`) para detectar
adulteração fora do escopo do patch. Diferença estrutural do padrão Drizzle: os
3 arquivos pertencem a **3 pacotes npm distintos** (não um root só), então o
helper resolve e verifica identidade (versão/`resolved`/`integrity` do
lockfile) de cada um dos três independentemente, com duplicatas físicas
rejeitadas por pacote.

Resultado: **`admission === 'CLEAN'`** real. `npm run typecheck`,
`npm run build`, `npm run pretest` e `npm run test:temporal` (lane real contra
o test server oficial) todos native0/CLEAN, **zero diagnósticos tolerados**
para Temporal — nenhuma tupla aceita, ao contrário do waiver original proposto.
`scripts/type-diagnostics.mjs`/`compile-checked.mjs` foram estendidos
(`inspectTemporal`/`recipeTemporal`, verificação em `assertGraph` quando
`admission === 'CLEAN'`) seguindo exatamente o mesmo ponto de extensão já usado
pelo patch `postgres-js` do outro colaborador — nenhuma tupla/hash/lógica
Drizzle existente foi alterada.

Teste próprio (`scripts/temporal-1.25.0-types-patch.test.mjs`): fixtures com os
três arquivos pristine reais (cópia verbatim do tarball oficial `1.25.0`,
commitada em `tests/fixtures/temporal-1.25.0/*.d.ts.txt` — extensão `.txt`
deliberada para não entrar no `include` do `tsconfig.json`, que casa qualquer
`*.ts`, inclusive `.d.ts`), bytes/hash do pré/pós-imagem calculados
independentemente da função `transform()` do helper (oráculo por `.replace()`
simples no próprio teste), inspect/apply/idempotência, e faults de
symlink/hardlink/FD/stage/rename sem resíduo de lease. `checked-tooling.test.mjs`
foi ajustado para copiar `@temporalio` fisicamente no fixture (mesmo motivo já
documentado ali para `drizzle-orm`/`postgres`: "Patch targets ... must be
physical owned copies, never links").

## Escopo e limites

G4 (autenticação/autorização, PostgreSQL, contratos públicos, process
drain/cleanup) e G5 (admissão instalada independente) continuam **sem
alteração** por este ADR — nenhum deles depende de Temporal. Nenhum adapter de
transporte real adicional (Kafka/Bull/gRPC) foi implementado; só Temporal, por
pedido explícito. Sem publicação, push, PR, ou alteração de pin
Drizzle/mysql2/postgres. O patch é **declaration-only**: nenhum `.js`/`.cjs`
do SDK Temporal foi alterado, confirmado pelos runtime witnesses.

## Fontes

- [ADR0018](0018-temporal-authorization-and-redis-harness.md) — decisão de
  desenho que esta implementação segue.
- `compat/drizzle-rc5-exact-optional-types.mjs`,
  `compat/drizzle-rc5-postgres-js-types.mjs` (outro colaborador) — padrão de
  patch físico seguido por este ADR.
- [Documentação oficial Temporal TypeScript SDK](https://docs.temporal.io/develop/typescript) —
  Activities, Workflows, Workers, Client, Testing.
