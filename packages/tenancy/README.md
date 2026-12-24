# @rls-drizzle/tenancy

Biblioteca de multitenancy para NestJS com integração nativa ao **Drizzle
ORM** e isolamento de dados por **PostgreSQL Row-Level Security (RLS)**.
Referência funcional: [`@nestarc/tenancy`](https://github.com/nestarc/nestjs-tenancy)
(Prisma) — esta biblioteca é uma implementação própria para Drizzle, não um
fork. Ver `AGENTS.md` na raiz do repositório para o modelo de segurança
completo e as decisões arquiteturais registradas em `docs/decisions/`.

**Status:** pacote interno (`private: true`), ainda não publicado. É
vendorizado diretamente a partir deste repositório pelos consumidores.

## Instalação

```bash
npm install pg drizzle-orm@1.0.0-rc.5
# e aponte seu consumidor para este pacote via workspace/vendoring,
# conforme a configuração do seu monorepo (ver ../../docs/decisions/0004-drizzle-rc5-target.md)
```

Subpaths disponíveis: `.` (contratos base), `./drizzle` (as factories),
`./context` (runtime de autorização sem banco), `./nest` (módulo NestJS),
`./cli` (inventário/doctor), `./postgres-js` + `./postgres-js/nest`
(driver alternativo), `./cache` + `./cache/ioredis`, `./search`,
`./transport` + um subpath por adapter (`./transport/grpc`,
`./transport/kafka`, `./transport/nats`, `./transport/bullmq`,
`./transport/bull-classic`, `./transport/hot-source`).

## Modelo de segurança — leia antes de usar

1. **Fail closed.** Toda operação sem contexto autorizado falha — nunca
   executa sem filtro.
2. **Autenticação/autorização são externas.** Um `tenantId` recebido por
   header/JWT é uma alegação; seu `authorizer` decide se o principal pode
   acessá-lo.
3. **Contexto é por transação, não por sessão.** Cada `set_config(key,
   value, true)` é local à transação, na MESMA conexão arrendada do pool —
   nunca uma variável de sessão persistida.
4. **A role da aplicação não é superuser nem tem `BYPASSRLS`.**

Detalhes completos: `../../docs/security.md`.

## Quickstart — `TenantDatabase` (uma única dimensão de tenant)

Para o caso mais simples: um único `tenantId` por isolamento.

```ts
import { Pool } from 'pg';
import { defineRelations } from 'drizzle-orm';
import { pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { createTenantDatabase } from '@rls-drizzle/tenancy/drizzle';
import type { TenantAuthorizer } from '@rls-drizzle/tenancy';

const invoices = pgTable('invoices', {
  id: uuid('id').primaryKey(),
  tenantId: uuid('tenant_id').notNull(),
  total: text('total').notNull(),
});
const relations = defineRelations({ invoices }, () => ({}));

const authorizer: TenantAuthorizer = {
  // Nunca confie no tenantId recebido sem validar que o principal pode acessá-lo.
  async authorize({ tenantId, principal }) {
    const allowed = await myAuthService.canAccessTenant(principal, tenantId);
    return allowed ? { tenantId } : null; // null = negado, fail-closed
  },
};

const db = createTenantDatabase({
  pool: new Pool({ /* ... */ }),
  relations,
  authorizer,
  tenantIdType: 'uuid',     // ou 'text'
  settingKey: 'app.tenant_id', // a GUC usada pelas suas policies RLS
});

const rows = await db.transaction(
  { tenantId: 'f47ac10b-58cc-4372-a567-0e02b2c3d479', principal: currentUser },
  async (tx) => tx.db.select().from(invoices), // RLS filtra automaticamente
);
```

## Quickstart — `ContextDatabase` (múltiplas dimensões e perfis)

Para cenários com mais de uma dimensão de isolamento (organização, usuário,
contas específicas) e mais de um "modo de acesso" (perfil), use
`defineRlsContext` + `createContextDatabase`.

```ts
import { defineRlsContext } from '@rls-drizzle/tenancy';
import { createContextDatabase } from '@rls-drizzle/tenancy/drizzle';
import type { ContextAuthorizer } from '@rls-drizzle/tenancy';

const context = defineRlsContext({
  dimensions: {
    organization: { settingKey: 'app.tenant_id', type: 'uuid' },
    subject: { settingKey: 'app.user_id', type: 'uuid' },
    accounts: { settingKey: 'app.account_scope', type: 'uuid[]' },
  },
  profiles: {
    // "Quem sou eu": só a identidade do usuário autenticado.
    identity: { allowed: ['subject'], required: ['subject'], empty: {} },
    // Visão da organização inteira (operações administrativas).
    organization: { allowed: ['organization', 'subject'], required: ['organization'], empty: {} },
    // Acesso restrito a contas específicas dentro de uma organização.
    accounts: {
      allowed: ['organization', 'subject', 'accounts'],
      required: ['organization', 'accounts'],
      empty: { accounts: 'deny' }, // um array vazio de contas é sempre negado, nunca "sem filtro"
    },
  },
});

const authorizer: ContextAuthorizer<typeof context.dimensions, typeof context.profiles> = {
  async authorize(request) {
    // request.profile já é um dos perfis acima; request.principal é o que
    // VOCÊ passou em db.transaction(...). Resolva contra seu próprio serviço
    // de autorização — nunca aceite os valores de volta sem validar.
    const resolved = await myAuthService.resolve(request.principal, request.profile);
    if (!resolved) return null; // fail-closed
    return resolved; // { profile: request.profile, values: { organization, subject, accounts? } }
  },
};

const db = createContextDatabase({ pool, relations, context, authorizer });

await db.transaction(
  { profile: 'accounts', principal: currentUser },
  async (tx, metadata) => {
    // metadata.values.organization / .subject / .accounts já resolvidos e tipados
    return tx.db.select().from(accountBalances);
  },
);
```

## Transações aninhadas (mesmo perfil) — savepoints reais

`tx.transaction(work)` abre um `SAVEPOINT` real na mesma conexão, com o
MESMO perfil/metadata do pai (nunca troca de contexto):

```ts
await db.transaction({ profile: 'accounts', principal }, async (tx) => {
  await tx.db.insert(ledger).values({ /* ... */ });
  try {
    await tx.transaction(async (child) => {
      await child.db.update(balances).set({ /* ... */ });
      throw new Error('alguma regra de negócio falhou');
    });
  } catch {
    // o savepoint do filho sofreu ROLLBACK TO; o pai continua saudável e pode seguir.
  }
  await tx.db.insert(auditLog).values({ /* ... */ }); // ainda roda, ainda commita
});
```

## Contexto filho com outro perfil — `withContext`

Quando uma unidade de trabalho precisa, **na mesma transação/conexão**,
estreitar (nunca ampliar) para um perfil diferente — por exemplo, uma
operação autorizada por `accounts` que precisa, internamente, de uma visão
só de `organization` ou só de `identity` — use `tx.withContext(...)`. Só
existe em `ContextTransaction` (não em `TenantTransaction` legado).

```ts
await db.transaction({ profile: 'accounts', principal }, async (tx, parent) => {
  // parent.values: { organization, accounts: ['acc-1'] }

  await tx.withContext(
    { profile: 'organization', principal }, // reautorizado de verdade, mesmo authorizer
    async (child, metadata) => {
      // metadata.values.organization === parent.values.organization (verificado)
      // Dentro daqui, a GUC de contas (`app.account_scope`) continua com o
      // valor do pai — withContext nunca AMPLIA o que o perfil filho não pediu.
      return child.db.select().from(organizationWideReport);
    },
  );

  // De volta aqui: o escopo de `accounts` do pai foi restaurado explicitamente
  // (RELEASE SAVEPOINT não desfaz set_config sozinho — a biblioteca cuida disso).
  await tx.db.select().from(accountBalances); // ainda só vê as contas do pai
});
```

### Regra de não-escalonamento (fail-closed por construção)

Um contexto filho só pode **estreitar ou repetir** o que o pai já resolveu,
nunca ampliar — mesmo que o `authorizer` devolva algo mais amplo:

1. Toda dimensão **obrigatória** do perfil filho precisa já estar
   **presente** no `values` do pai (ex.: `identity`/`organization` podem
   nascer de um pai `accounts`, porque ele já resolveu `subject`/
   `organization`; o inverso — um pai `identity` tentando abrir `accounts`
   — nunca é possível, porque `organization`/`accounts` nunca foram
   resolvidos por esse pai).
2. Toda dimensão presente em **ambos** precisa ser igual (dimensões
   escalares) ou o filho ser **subconjunto** (dimensões array) do pai.

Qualquer violação lança `CONTEXT_ESCALATION_DENIED` — **antes** de abrir
qualquer savepoint (nenhum SQL é executado para uma tentativa negada).

```ts
await db.transaction({ profile: 'organization', principal }, async (tx) => {
  await tx.withContext({ profile: 'accounts', principal }, async () => { /* ... */ });
  // -> lança CONTEXT_ESCALATION_DENIED: o pai `organization` nunca resolveu `accounts`.
});
```

## Join automático via `AsyncLocalStorage`

Chamar `db.transaction(...)` de novo **dentro** de um `work` já em
andamento **da mesma instância** de `ContextDatabase` não lança mais
`TENANT_TRANSACTION_REENTRY` — a chamada se junta automaticamente à
transação ativa via `withContext` (reautorizada e checada por
não-escalonamento como qualquer outra). Isso substitui helpers como
`inUnitOfWork`/`accountsTransaction` escritos por fora para detectar "já
estou numa transação".

```ts
async function chargeAccount(principal: unknown, accountId: string) {
  // Pode ser chamado tanto isoladamente quanto de dentro de outra unidade
  // de trabalho já aberta na MESMA instância `db` — nos dois casos funciona,
  // e nos dois casos a mesma regra de não-escalonamento é aplicada.
  return db.transaction({ profile: 'accounts', principal }, async (tx) => {
    await tx.db.update(accounts).set({ /* ... */ }).where(/* ... */);
  });
}
```

Instâncias diferentes de `createContextDatabase` (mesmo que apontem para o
mesmo pool) **nunca** se enxergam — cada uma tem seu próprio
`AsyncLocalStorage`. Não há join entre instâncias distintas.

## Concorrência: fila, nunca corrida

Se dois `tx.transaction(...)`/`tx.withContext(...)` forem disparados
"ao mesmo tempo" sob o mesmo pai (ex.: via `Promise.all`), eles **nunca**
rodam SQL concorrente na mesma conexão — o segundo entra numa fila interna
e só começa depois que o primeiro terminar por completo (commit do
savepoint ou rollback). Isso é diferente de rejeitar com
`TENANT_TRANSACTION_BUSY` (o que ainda acontece para `tx.db`/
`tx.rollback()`, que precisam da conexão livre na hora, sem fila possível):

```ts
await db.transaction({ profile: 'accounts', principal }, async (tx) => {
  // Seguro: nunca duas queries na mesma conexão ao mesmo tempo, mesmo que
  // os perfis sejam diferentes ou que N chamadas sejam disparadas juntas.
  const [a, b] = await Promise.all([
    tx.withContext({ profile: 'organization', principal }, (child) => child.db.select().from(x)),
    tx.withContext({ profile: 'identity', principal }, (child) => child.db.select().from(y)),
  ]);
});
```

## SQL cru na conexão do contexto ativo

Use sempre `tx.db.execute(sql\`...\`)` (nunca `pool.query(...)` dentro de uma
transação) para rodar SQL bruto, incluindo chamadas a funções
`SECURITY DEFINER` — `pool.query` pega **outra conexão** do pool, fora do
contexto/transação atual, perdendo as GUCs e a proteção de RLS.

```ts
await db.transaction({ profile: 'accounts', principal }, async (tx) => {
  const rows = await tx.db.execute<{ total: number }>(
    sql`SELECT compute_total_for_account(${accountId})`, // função SECURITY DEFINER
  );
});
```

### `query()` — para adapters sem `tx` explícito (Story050)

`tx.db.execute` só está ao alcance de quem já recebeu o `tx` do callback.
Um adapter que só tem o `ContextDatabase` top-level injetado (ex.: via
`CONTEXT_DATABASE` no Nest), sem um `tx` passado explicitamente na cadeia
de chamadas, usa `db.query()`/`tx.query()` em vez de `pool.query()` — roda
na conexão/transação do frame **já ativo no ramo chamador** (via
`AsyncLocalStorage`), nunca abre uma conexão própria:

```ts
// Dentro de uma transação já aberta em algum ponto acima na pilha de chamadas
// (ex.: por um use case wrapped em transactional(...)):
const { rows, rowCount } = await db.query<{ user_id: string; role: string }>(
  'SELECT user_id, role FROM work_item_people($1, $2, $3::uuid[])',
  [userId, workspaceId, refs],
);
```

- **Sem savepoint automático** — herda a semântica do frame ativo.
- **Sem fallback para o pool** — sem contexto ativo, rejeita
  (`CONTEXT_NOT_ACTIVE`)/frame fechado (`TENANT_SCOPE_CLOSED`); nunca
  adquire outra conexão.
- **`text` é SQL de aplicação confiável** — valores não confiáveis sempre
  via `params` (`$1`/`$2`), nunca interpolados. Comandos de controle de
  transação/sessão (`BEGIN`/`COMMIT`/`ROLLBACK`/`SAVEPOINT`/`RELEASE`/
  `SET`/`RESET`/`DISCARD`/`START`/`PREPARE` e sinônimos) e múltiplas
  instruções são rejeitados antes do envio — defesa necessária, **não**
  uma sandbox SQL (ver `docs/security.md`, seção "`query()` trust
  boundary", para a fronteira de confiança e limitações explícitas).
- **`rowCount` vem do driver real** (`result.rowCount` do `pg`), nunca de
  `rows.length` — preserva a distinção `0`/`null`.
- Reaproveita o mesmo mecanismo FIFO/BUSY de `tx.transaction()`/
  `tx.withContext()`: nunca roda sobreposto na mesma conexão.

## Integração com NestJS

```ts
import { Module } from '@nestjs/common';
import { TenancyModule } from '@rls-drizzle/tenancy/nest';

@Module({
  imports: [TenancyModule.forContext({ pool, relations, context, authorizer })],
})
export class AppModule {}
```

Injete o token `CONTEXT_DATABASE` (ou `TENANT_DATABASE` para
`TenancyModule.forRoot`) onde precisar do `ContextDatabase`/`TenantDatabase`.
Veja `AsyncContextTenancyOptions`/`AsyncTenancyOptions` para configuração
assíncrona (`useFactory`/`inject`).

## Códigos de erro (`TenancyError.code`, `src/errors.ts`)

| Código | Quando |
|---|---|
| `CONTEXT_CONFIG_INVALID` | `createContextDatabase`/`defineRlsContext` recebeu uma configuração malformada. |
| `CONTEXT_ACCESS_REQUIRED` | o `access`/`request` passado para `db.transaction`/`withContext` está malformado (perfil desconhecido, `principal` ausente). |
| `CONTEXT_ACCESS_DENIED` | `authorizer.authorize(...)` devolveu `null`. |
| `CONTEXT_AUTHORIZATION_FAILED` | `authorizer.authorize(...)` lançou uma exceção. |
| `CONTEXT_RESOLUTION_INVALID` | o `authorizer` devolveu uma resolução que não bate com o perfil/dimensões declarados. |
| `CONTEXT_REQUIRED_MISSING` | a resolução não incluiu uma dimensão obrigatória do perfil. |
| `CONTEXT_EMPTY_DENIED` | uma dimensão array (`uuid[]`) resolveu vazia num perfil que proíbe isso (`empty: 'deny'`). |
| `CONTEXT_SCOPE_MISMATCH` | `assertContextScopeEqual` encontrou duas resoluções (recurso vs. banco) divergentes. |
| `CONTEXT_ESCALATION_DENIED` | um `withContext`/join automático tentou ampliar o escopo do pai. |
| `TENANT_CONFIG_INVALID` | `createTenantDatabase` recebeu uma configuração malformada. |
| `TENANT_ACCESS_REQUIRED` | `tenantId`/`principal` malformados em `db.transaction(...)`. |
| `TENANT_ACCESS_DENIED` | `authorizer.authorize(...)` devolveu `null` (caminho legado). |
| `TENANT_RESOLUTION_INVALID` | o `authorizer` legado devolveu um `tenantId` inválido. |
| `TENANT_TRANSACTION_REENTRY` | `db.transaction(...)` chamado dentro de outra, em instância sem join (ou perfil legado `TenantDatabase`). |
| `TENANT_SCOPE_CLOSED` | uso de um `tx` retido fora do seu próprio `work`. |
| `TENANT_SESSION_CONTEXT_PRESENT` | a conexão já tinha uma GUC de tenant setada antes do preflight (vazamento de sessão anterior). |
| `TENANT_TRANSACTION_ROLLBACK` | `tx.rollback()` foi chamado explicitamente. |
| `TENANT_TRANSACTION_BUSY` | `tx.db`/`tx.rollback()` chamado enquanto a conexão está ocupada por um filho. |
| `TENANT_TRANSACTION_INCOMPLETE` | um `work` retornou com um filho ainda ativo/na fila, nunca aguardado. |
| `TENANT_TRANSACTION_LIMIT` | limite de savepoints da transação atingido (`Number.MAX_SAFE_INTEGER`). |
| `TENANT_TRANSACTION_COMMAND_UNCONFIRMED` | o driver confirmou um comando SQL (`BEGIN`/`COMMIT`/savepoint/`set_config`) com uma resposta inesperada. |

Cada subsistema tem sua própria classe de erro, com seus próprios
códigos, **nunca** misturados com `TenancyError`:

| Classe | Onde | Códigos |
|---|---|---|
| `TenantTransportError` | `src/transport/dispatch.ts` | `TENANT_TRANSPORT_CONTEXT_MISSING`, `TENANT_TRANSPORT_UNAUTHORIZED` |
| `TenantCacheError` | `src/cache/adapter.ts` | `TENANT_CACHE_UNAUTHORIZED`, `TENANT_CACHE_BACKEND_FAILURE` |
| `CacheSqlCompositionError` | `src/cache/sql-composition.ts` | `TENANT_CACHE_SQL_UNAUTHORIZED`, `TENANT_CACHE_SQL_SCOPE_DIVERGENCE` |
| `ResourceKeyError` | `src/cache/resource-key.ts` | `EMPTY_DIMENSION` |
| `PostgresJsAdapterError` | `src/postgres-js/errors.ts` | `POSTGRES_JS_SQL_ALREADY_CLAIMED`, `POSTGRES_JS_BUSY`, `POSTGRES_JS_QUARANTINING`, `POSTGRES_JS_FAULTED`, `POSTGRES_JS_CLOSED`, `POSTGRES_JS_CLEANUP_UNCONFIRMED` |
| `NestTenancyError` | `src/nest/registration.ts` | `TENANT_NEST_CONFIG_INVALID`, `TENANT_NEST_FACTORY_FAILED`, `TENANT_NEST_DUPLICATE_REGISTRATION`, `TENANT_NEST_BINDING_INVALID`, `TENANT_NEST_BOOTSTRAP_INCOMPLETE`, `TENANT_NEST_NOT_ACTIVE`, `TENANT_NEST_CLOSED` |

## Transportes (`src/transport/`)

> **Status de empacotamento:** `./transport` (contrato comum,
> `dispatch`+`temporal`) e cada adapter em seu próprio subpath
> (`./transport/bullmq`, `./transport/bull-classic`, `./transport/kafka`,
> `./transport/nats`, `./transport/grpc`, `./transport/hot-source`) já
> existem em `package.json` `exports` (story049). Um adapter por subpath,
> não um barrel único — todos exportam uma função chamada
> `withTenantAuthorization` com assinatura própria por transporte, e um
> barrel colidiria os nomes.

Contrato comum (`src/transport/contracts.ts` + `dispatch.ts`): cada
adapter extrai um `TenantAccessRequest` do envelope da mensagem/job e passa
por `deliverWithAuthorization`, o único ponto por onde toda entrega passa —
nunca sem uma chamada **fresca** de `authorizer.authorize()` para aquela
entrega específica (nem para um retry/redelivery). Nenhum adapter
implementa retry/backoff/idempotência — isso continua sendo política do
próprio broker + da aplicação.

| Transporte | Onde o contexto viaja | Função |
|---|---|---|
| BullMQ | `job.data.access` (job-data estruturado) | `withTenantAuthorization` (`bullmq.ts`) |
| Bull classic | `job.data.access` | `withTenantAuthorization` (`bull-classic.ts`) |
| Kafka | header `x-tenant-access` | `withTenantAuthorization` (`kafka.ts`) |
| NATS/JetStream | header `x-tenant-access` (`MsgHdrs`) | `withTenantAuthorization` (`nats.ts`) |
| gRPC unário | metadata `x-tenant-access` | `withTenantAuthorization` (`grpc.ts`) |
| Temporal | envelope `{access, payload}` do Activity | `withTenantAuthorization` (`temporal.ts`) |
| Fontes "quentes" (EventEmitter/RxJS) | envelope `{access, payload}` por emissão | `withTenantAuthorizationEmitter`/`withTenantAuthorizationObservable` (`hot-source.ts`) |

Exemplo — fila (BullMQ; Bull classic e Temporal seguem o mesmo padrão de
envelope estruturado):

```ts
import { Worker } from 'bullmq';
import { tenantJobData, withTenantAuthorization } from '@rls-drizzle/tenancy/transport/bullmq';

// Produtor: ao enfileirar, embrulhe o payload com a claim já autenticada.
await queue.add('charge-account', tenantJobData({ tenantId, principal }, { accountId, amount }));

// Consumidor: nunca roda sem reautorizar esta tentativa específica,
// inclusive em cada retry do BullMQ.
new Worker('charge-account', withTenantAuthorization(authorizer, async (payload, resolution, job) => {
  // payload: { accountId, amount }; resolution.tenantId já reautorizado para ESTA tentativa.
  await chargeAccount(resolution.tenantId, payload.accountId, payload.amount);
}));
```

Exemplo — mensageria com header (Kafka; NATS/JetStream segue o mesmo
padrão de header, trocando `headers` HTTP-like por `MsgHdrs`):

```ts
import { tenantProducerRecord, withTenantAuthorization } from '@rls-drizzle/tenancy/transport/kafka';

// Produtor
await producer.send(tenantProducerRecord('charges', { tenantId, principal }, JSON.stringify(payload)));

// Consumidor — uma reautorização por mensagem, não por conexão/sessão do consumer group.
await consumer.run({ eachMessage: withTenantAuthorization(authorizer, async (value, resolution) => {
  await handle(resolution.tenantId, JSON.parse(value?.toString() ?? '{}'));
}) });
```

Exemplo — gRPC unário (metadata carrega a claim) e fonte quente
(EventEmitter, reautoriza por emissão/por assinante):

```ts
import { tenantMetadata, withTenantAuthorization } from '@rls-drizzle/tenancy/transport/grpc';
server.addService(definition, {
  charge: withTenantAuthorization(authorizer, async (request, resolution, call) => { /* ... */ }),
});

import { withTenantAuthorizationEmitter } from '@rls-drizzle/tenancy/transport/hot-source';
const stop = withTenantAuthorizationEmitter(emitter, 'charge-event', authorizer, (payload, resolution) => {
  // reautorizado nesta emissão especificamente; outro assinante com outro authorizer nunca vê isto.
});
```

### Bull classic: dependências com alertas de segurança

`bull` é um peer opcional: só afeta quem o instala. O `bull@4.16.5` traz duas
dependências transitivas com vulnerabilidades moderadas conhecidas:

- **`uuid@8.3.2`** ([GHSA-w5hq-g745-h8pq](https://github.com/advisories/GHSA-w5hq-g745-h8pq)):
  o `bull` só chama `uuid.v4()`, que não é afetado. Para usar a versão
  corrigida, adicione ao `package.json` raiz da sua aplicação (o npm ignora
  `overrides` declarados por dependências):

  ```json
  { "overrides": { "bull": { "uuid": "11.1.1" } } }
  ```

- **`cron-parser@4.9.0`** ([GHSA-r9w7-75q6-r884](https://github.com/advisories/GHSA-r9w7-75q6-r884)):
  uma expressão cron maliciosa pode esgotar a memória do processo. O `bull` a
  interpreta em jobs repetíveis (`repeat.cron`), então nunca aceite essa
  expressão de usuários não confiáveis. Não force `cron-parser@5` por
  override: o `bull` depende de `parseExpression`, da API da v4.

Em projetos novos, prefira o BullMQ (`./transport/bullmq`).

## Cache (`src/cache/`)

> `./cache` (barrel) e `./cache/ioredis` (isolado, único arquivo do
> grupo com import real de `ioredis`) já existem em `package.json`
> `exports` (story049). `nest/cache-interceptor.ts` continua **sem**
> reexport — não é alcançado por `./cache` nem por `./nest` hoje.

**Composição de chave** (`resource-key.ts`) — determinística, sem
colisão por conteúdo (enquadramento estilo netstring):

```ts
import { resourceKey } from '@rls-drizzle/tenancy/cache';
const key = resourceKey({ app: 'billing', environment: 'prod', resource: 'invoice-list', version: 'v1', tenantId, scope: ['locale=pt-BR'] });
```

**Adapter de cache** (`adapter.ts`) — reautoriza em **toda** chamada
(`get`/`set`/`delete`), nunca uma vez só na construção; uma revogação
depois que o valor já foi cacheado perde acesso na PRÓXIMA chamada, mesmo
que o valor ainda esteja fisicamente no backend:

```ts
import { createTenantCache } from '@rls-drizzle/tenancy/cache';
import { ioredisBackend } from '@rls-drizzle/tenancy/cache/ioredis';

const cache = createTenantCache(ioredisBackend(redisClient), authorizer);
await cache.set({ tenantId, principal }, key, JSON.stringify(data), 60_000);
const cached = await cache.get({ tenantId, principal }, key); // null se miss OU se a autorização mudou
```

**Composição cache + SQL** (`sql-composition.ts`) — autoriza antes de
checar o cache (chave nunca escapa do que o banco autorizou); em um
*miss*, reautoriza de novo imediatamente antes da query e recusa cachear
sob a resolução antiga se ela divergir:

```ts
import { cachedTenantQuery } from '@rls-drizzle/tenancy/cache';

const invoices = await cachedTenantQuery({
  cache, access: { tenantId, principal },
  dimensions: { app: 'billing', environment: 'prod', resource: 'invoices', version: 'v1' },
  ttlMs: 30_000,
  authorize: access => authorizer.authorize(access), // o MESMO authorizer do caminho autorizado por banco
  query: resolution => db.transaction({ tenantId: resolution.tenantId, principal }, tx => tx.db.select().from(invoicesTable)),
});
```

**Invalidação explícita** (`key-migration.ts`) — só a chave que você
mesmo compõe, nunca um wildcard/reset geral; o caminho padrão de migração
é incrementar `version` (formatos antigo/novo coexistem até expirarem):

```ts
import { invalidateResourceKey } from '@rls-drizzle/tenancy/cache';
await invalidateResourceKey(cache, { tenantId, principal }, { app: 'billing', environment: 'prod', resource: 'invoices', version: 'v1' });
```

**Interceptor HTTP para Nest** (`nest/cache-interceptor.ts`) — só GET
(elegibilidade checada antes de qualquer trabalho de chave), autoriza em
toda requisição, nunca substitui um guard existente:

> **Interno, não exportado:** `nest/cache-interceptor.ts` não é
> reexportado por `./cache` nem por `./nest` hoje. Dentro deste monorepo,
> use o caminho relativo real; fora dele, só é alcançável copiando o
> arquivo ou vendorizando a fonte.

```ts
import { createTenantHttpCacheInterceptor } from '../src/nest/cache-interceptor.js';

app.useGlobalInterceptors(createTenantHttpCacheInterceptor(cache, {
  app: 'billing', environment: 'prod', version: 'v1', ttlMs: 30_000,
  access: request => (request as { user: TenantAccessRequest }).user, // claim já resolvida por um guard anterior
}));
```

## Search — PostgreSQL full-text (`src/search/`)

Helpers de **forma de query**, sem autorização própria — rodam sempre
dentro de uma transação já autorizada; a garantia de isolamento é da RLS,
não deste helper:

```ts
import { and, eq } from 'drizzle-orm';
import { tsMatches, tsRank } from '@rls-drizzle/tenancy/search';

await db.transaction({ tenantId, principal }, async (tx) => tx.db
  .select({ id: invoices.id, rank: tsRank(invoices.description, 'atraso') })
  .from(invoices)
  .where(and(eq(invoices.tenantId, tenantId), tsMatches(invoices.description, 'atraso')))
  .orderBy(/* ... */));
```

## CLI — auditoria de inventário RLS (`tenancy-internal`, `src/cli/`)

Dois comandos legados e cinco comandos novos (`x01`), todos recusando
qualquer valor que pareça uma connection string/DSN nos argumentos — a
conexão real só vem de uma variável de ambiente nomeada:

```bash
# Confere só a FORMA do inventário declarado (sem conectar a nada).
tenancy-internal inventory --inventory ./rls-inventory.json

# Conecta de verdade e confere o inventário contra o catálogo real do Postgres.
# A string de conexão nunca é um argumento — só a variável de ambiente indicada.
DATABASE_URL=postgres://... tenancy-internal doctor --inventory ./rls-inventory.json --connection-env DATABASE_URL

# x01: inicializa/valida/sonda artefatos a partir do mesmo inventário.
tenancy-internal init --inventory ./rls-inventory.json --out-dir ./rls-artifacts
tenancy-internal check --inventory ./rls-inventory.json --artifacts-dir ./rls-artifacts
tenancy-internal probe --inventory ./rls-inventory.json --probe-plan ./probe.json --connection-env DATABASE_URL
tenancy-internal indexes --inventory ./rls-inventory.json --connection-env DATABASE_URL
tenancy-internal batch --batch ./batch-plan.json

# --json em qualquer comando produz saída estruturada em vez de texto.
```

Formato do inventário (v2, múltiplas dimensões — v1, uma dimensão só, também é aceito):

```json
{
  "version": 2,
  "dimensions": { "organization": { "settingKey": "app.tenant_id", "type": "uuid" } },
  "runtimeRole": "fixture_app",
  "schemas": ["billing"],
  "emptyIntent": false,
  "tables": [
    {
      "schema": "billing", "name": "invoices", "scope": "protected", "forceRls": true,
      "bindings": { "organization": { "dimension": "organization", "column": "organization_id", "columnType": "uuid", "requireNotNull": true } },
      "policy": { "profile": "pg18-context-v2", "command": "all", "mode": "permissive", "roles": ["fixture_app"],
        "using": { "op": "eq", "binding": "organization" }, "withCheck": { "op": "eq", "binding": "organization" } }
    },
    { "schema": "billing", "name": "plans", "scope": "shared", "justification": "catálogo público, sem dado de tenant" }
  ]
}
```

`doctor` devolve `status` (`conformant`/`findings`/`usage-error`/
`execution-error`/`inconclusive`/`unsupported`/`cancelled`), a lista de
`checksExecuted` (`inventory-v1`/`inventory-v2`/`catalog-roles`/
`catalog-tables`/`catalog-policies`/`catalog-grants`) e `findings`
tipados — nunca apenas "ok"/"não ok".

## Adapter `postgres-js` (driver alternativo)

Mesmo modelo de `TenantDatabase`/`ContextDatabase`, mas sobre uma conexão
`Sql` (postgres.js) já aberta pelo CONSUMIDOR em vez de um `pg.Pool` —
`ownership: 'exclusive-consumer-owned-close-on-fault'` é obrigatório e
documenta explicitamente quem fecha a conexão:

```ts
import postgres from 'postgres';
import { createPostgresJsTenantDatabase } from '@rls-drizzle/tenancy/postgres-js';

const sql = postgres(connectionString);
const db = createPostgresJsTenantDatabase({
  sql, ownership: 'exclusive-consumer-owned-close-on-fault',
  relations, authorizer, tenantIdType: 'uuid', settingKey: 'app.tenant_id',
});
await db.transaction({ tenantId, principal }, async (tx) => tx.db.select().from(invoices));
await db.shutdown(); // único ponto de encerramento — nunca feche `sql` por fora enquanto houver transação em voo
```

Há também `createPostgresJsContextDatabase` (equivalente multi-perfil) e
um módulo Nest próprio: `PostgresJsTenancyModule` (tokens
`POSTGRES_JS_TENANT_DATABASE`/`POSTGRES_JS_CONTEXT_DATABASE`, subpath
`@rls-drizzle/tenancy/postgres-js/nest`) — **nota:** `withContext`/
join automático via ALS (ver acima) existem só no adapter `pg`
(`createContextDatabase`), não neste adapter.

## Autorizar um recurso sem banco (`context/runtime.ts`)

Para validar o MESMO contexto de um recurso que não é SQL (uma fila, um
índice de busca, um serviço externo) com a mesma definição/`authorizer` de
dimensões — sem abrir conexão nenhuma — use `createContextRuntime`/
`createTenantRuntime`, e confirme que duas resoluções (a do recurso e a do
banco) concordam com `assertContextScopeEqual` antes de confiar nas duas
juntas:

```ts
import { createContextRuntime, assertContextScopeEqual } from '@rls-drizzle/tenancy/context';

const resource = createContextRuntime({ context, authorizer });
await resource.run({ profile: 'organization', principal }, async (resourceScope) => {
  return db.transaction({ profile: 'organization', principal }, async (tx, dbScope) => {
    assertContextScopeEqual(context, resourceScope, dbScope); // lança CONTEXT_SCOPE_MISMATCH se divergirem
    // só agora toque o recurso E o banco com confiança de que resolveram o MESMO escopo
  });
});
```

## NestJS — configuração assíncrona

```ts
TenancyModule.forContextAsync({
  inject: [POOL_TOKEN, AUTHORIZER_TOKEN],
  useFactory: async (pool: Pool, authorizer: ContextAuthorizer<D, P>) => ({ pool, relations, context, authorizer }),
});
// Equivalente para o legado: TenancyModule.forRootAsync({ inject, useFactory }).
```

## Outras capacidades sem código novo (reaproveitam o que já existe acima)

- **PgBouncer** (modos session e transaction): mesma `TenantDatabase`/
  `ContextDatabase`, validada contra PgBouncer real — não é uma API
  separada. Ver stories 025/026/030.
- **HTTP (Nest)**: propagação de contexto via um guard comum já
  documentado pelos próprios testes de `nest-http-app.ts` — sem peça nova
  da biblioteca (ver story041).

## Mais documentação

- `../../docs/architecture.md` — desenho técnico e limites de responsabilidade.
- `../../docs/security.md` — modelo de ameaças e garantias de isolamento.
- `../../docs/compatibility.md` — versões de Node/NestJS/Drizzle/PostgreSQL
  efetivamente testadas.
- `../../docs/decisions/` — ADRs (por que `drizzle-orm@1.0.0-rc.5`, patches de
  tipos, etc.).
- `../../docs/stories/README.md` — índice de todas as stories, com o que cada
  uma prova e como.
