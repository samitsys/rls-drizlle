# RLS Drizzle

[Índice e identidades das stories](docs/stories/README.md): CLI X01 é agora021;
019 fica reservado ao Observe da frente principal. Evidências antigas mantêm os IDs originais.

Biblioteca nova para contexto RLS tipado e multitenancy NestJS + Drizzle + PostgreSQL. O
`nestjs-tenancy` é somente referência funcional, não código-base ou dependência.

## O que a biblioteca faz

Quatro superfícies públicas: raiz (`@rls-drizzle/tenancy-internal`), `/drizzle`,
`/nest` e `/cli`. Nada abaixo prova isolamento por si só sem as policies/role
reais descritas em [docs/security.md](docs/security.md); isto é um mapa de
capacidades, não uma alegação de garantia.

### Autorização de tenant (raiz)

- `TenantAuthorizer.authorize(access): Promise<TenantResolution | null>` —
  contrato de autorização fail-closed: `null` nega, nunca é tratado como
  "sem filtro". `TenantAccessRequest`/`TenantMetadata` tipam a entrada/saída.
- `TenancyError`, com um conjunto fechado de códigos (`TenancyErrorCode`) —
  nunca serializa causas externas arbitrárias.
- `defineRlsContext`: define um contexto RLS **multidimensional** tipado —
  múltiplas dimensões nomeadas (ex.: `organization`, `subject`, `accounts`),
  cada uma com seu `settingKey` (GUC) e `type` (`text`/`uuid`/`uuid[]`), e
  **profiles** que declaram quais dimensões são `allowed`/`required` e como
  tratar dimensão vazia (`empty: 'allow' | 'deny'` por dimensão). Um
  `ContextAuthorizer` resolve `values` por profile; ausência, `null`,
  `undefined`, string vazia e `[]` não são intercambiáveis.

### Executor transacional Drizzle (`/drizzle`)

- `createTenantDatabase` — modelo legado de uma dimensão (`{ tenantId }`),
  construído sobre um `Pool` dedicado da aplicação.
- `createContextDatabase` — modelo multidimensional, usando o contexto de
  `defineRlsContext` (dimensões/profiles).
- Ambos retornam uma factory tipada (`TenantDatabase`/`ContextDatabase`) que
  nunca expõe o `Pool`/client bruto. O callback de transação recebe `tx.db`
  (view de queries Drizzle nativas) e `tx.transaction(work)`/`tx.rollback()`
  próprios da biblioteca — o lifecycle de transação/savepoint **não** é
  delegado ao Drizzle.
- O tenant é configurado via `set_config(key, valor, true)` (GUC `LOCAL`) na
  **mesma transação/conexão** das queries; nunca uma variável de sessão
  persistente num pool compartilhado.

### Integração NestJS (`/nest`)

- `TenancyModule.forRoot`/`forRootAsync` (modelo legado de uma dimensão) e
  `TenancyModule.forContext`/`forContextAsync` (modelo multidimensional).
- Tokens de DI `TENANT_DATABASE` e `CONTEXT_DATABASE`.
- Registro privado: o binding não fica diretamente navegável pelo container
  Nest, resistindo a scope bubbling entre múltiplos registros/contexts
  ([ADR0011](docs/decisions/0011-private-nest-registration.md)). Os métodos
  instrumentáveis (`reserve`/`register`/hooks/`transaction`) são expostos por
  **accessors readonly** — ferramentas de observabilidade (ex.: Observe) podem
  envolver o método retornado em wrappers sem conseguir substituir o método
  original nem quebrar o freeze do objeto (story 019).

### CLI (`tenancy-internal` + `/cli`)

Dois comandos, ambos read-only — sem `init`/`check`/migração:

- `inventory` — valida um documento de inventário de schema (JSON) contra o
  formato esperado. Não conecta a nenhum banco.
- `doctor` — conecta a um PostgreSQL real (DSN nunca aceito por argv; só o
  **nome** de uma variável de ambiente via `--connection-env`, lida
  internamente) e compara `catalog-roles`/`catalog-tables`/`catalog-policies`/
  `catalog-grants` contra o inventário declarado, reportando `CATALOG_DRIFT`
  quando diverge. Limitações sempre declaradas no output: `INVENTORY_ONLY`,
  `DECLARED_SCHEMAS_ONLY`, `CATALOG_ONLY`, `NO_ISOLATION_PROOF` (não prova
  isolamento real em runtime), `POLICY_RECOGNITION_PENDING`,
  `INCOMPLETE_EXECUTION`.

### Infraestrutura interna / em desenvolvimento (não pública)

Não fazem parte da API pública consumível — nenhum pacote externo os importa
hoje. Listados por transparência, não como capacidade pronta para uso.

- **Contrato de transporte** (`src/transport/`, não exportado em
  `package.json#exports`): `TenantTransportAdapter<TEnvelope>` — interface
  opcional/segregada (`extractContext`/`injectContext`), e
  `deliverWithAuthorization` — despachante único que reautoriza via o mesmo
  `TenantAuthorizer` existente antes de entregar a um handler, fail-closed se
  o contexto estiver ausente ou a autorização for negada/revogada. Define o
  contrato que um futuro adapter real (Kafka/Bull/gRPC) deve respeitar;
  **nenhum desses adapters existe ainda** ([ADR0018](docs/decisions/0018-temporal-authorization-and-redis-harness.md),
  [story 028](docs/stories/028-transport-authorization-contract.md)).
- **Harness Redis descartável** (`packages/tenancy/tests/support/redis-harness.ts`):
  infraestrutura de teste privada — cria container/rede Docker novos por
  execução, sem volume persistente, porta loopback dinâmica, cleanup
  verificado por ownership. Existe para viabilizar testes de um futuro
  adapter que use Redis; **não é um adapter de cache da biblioteca**
  ([story 027](docs/stories/027-redis-disposable-harness.md)). Rodar com
  `npm run test:redis-harness --workspace=packages/tenancy` (exige Docker
  Desktop local).
- **Adapter Temporal** (`src/transport/temporal.ts`, não exportado):
  `TenantActivityEnvelope`/`temporalWorkflowInput`/`withTenantAuthorization` —
  encaixa no contrato de transporte acima para que uma Activity Temporal
  nunca rode sem reautorizar via o mesmo `TenantAuthorizer`, mesmo em retry
  após o Workflow ter iniciado há muito tempo. Validado com o SDK real
  (`@temporalio/testing`), não mock, em quatro cenários: autorizado, negado,
  **workflow multi-etapa** (duas Activities encadeadas, cada uma
  reautorizando independentemente) e **`ScheduleClient` real** — uma Schedule
  cujo `action` embute o mesmo `TenantAccessRequest` e é repetido a cada
  disparo ainda reautoriza de verdade a cada trigger, falhando fechado se
  revogado entre um disparo e outro
  ([ADR0019](docs/decisions/0019-temporal-sdk-type-admission.md),
  [story 029](docs/stories/029-temporal-adapter.md)). Requer devDependencies
  `@temporalio/*@1.25.0`; `npm run test:temporal --workspace=packages/tenancy`
  (usa `TestWorkflowEnvironment.createLocal()` — o modo time-skipping não
  implementa `CreateSchedule`). **Sem Workflow/Activity de negócio real da
  aplicação** — as fixtures existem para provar o adapter, não são produto.

### Modelo de segurança (resumo)

- Fail-closed por padrão: contexto ausente/authorizer negando nunca executa
  sem filtro.
- Sem bypass implícito: nenhuma opção da biblioteca desliga RLS no banco.
- RLS exige policies e role runtime reais — o contexto por si só (ALS/GUC)
  não isola dados sem elas.
- Autenticação/autorização do principal são responsabilidade da aplicação;
  a biblioteca nunca aceita um `tenantId`/`profile` do cliente como prova.
- Modelo de ameaças completo, limites explícitos e o que RLS **não** cobre
  (filas, cache, `TRUNCATE`, etc.): [docs/security.md](docs/security.md).

## Estado atual

### X02-04 / Story024 — autoria postgres.js, aguardando QA

O candidato em autoria adiciona `/postgres-js` (duas factories e erro local),
`postgres@4.1.0` como peer opcional e pg/@typespg opcionais nos mesmos pins.
Sql novo, exclusivo e consumer-owned é obrigatório; uma root fail-fast, sem fila.
`shutdown()` não chama `end()`; o consumidor encerra o Sql separadamente.
[Entrega024](docs/implementation/024-postgres-js-adapter-delivery.md) registra
corpus source/instalado, distribuição e limites. **Sem gates ou runtime executados
por esta autoria; não é suporte, PASS ou conclusão da story.** Lost-ACK permanece
`NOT_MEASURED`; integração Nest postgres.js pertence a outra story.

### X02-01 / Story023 — prepared pg direto

[Story023](docs/stories/023-pg-prepared-statements.md) Done no recorte source-only
local experimental: [QA independente](docs/qa/023-pg-prepared-statements-review.md)
aprovou24 casos (oito × text/uuid/override) e tipos, com cinco gates native0 e
2187/2187 unidades. Inclui A/B/A, placeholders, auth, rollback/reuse, reconnect,
DISCARD PLANS e DEALLOCATE. Não promete retry/LRU transparente, PgBouncer,
postgres.js ou composição instalada. A sentinela instalada pertinente integra o
candidato024 ainda sem execução; composição ampliada permanece ALL-01.

Pacote privado `@rls-drizzle/tenancy-internal`, em `packages/tenancy/`.

### Core comum022 — concluído e congelado no recorte B0–B5

[Story022](docs/stories/022-shared-core-foundation.md) **Done**: `/context` autorizado
não SQL, igualdade recurso→DB, seam Nest privado e cinco subpaths explícitos.
Probe postgres.js4.1.0/DrizzleRC.5 passou focalmente com o patch mínimo de duas
declarations autorizado, além do patch020. ESM/CJS native0 de tipos e PostgreSQL
real nos dois modos de prepare; isso **não** entrega adapter postgres.js nem
certifica suporte geral. [Provas e limites](docs/implementation/022-shared-core-delivery.md).
[QA R6 independente](docs/qa/022-shared-core-review-r6.md): gates comuns native0,
29/29 tooling,2187/2187 units e156/156 instalados (consumer81 +example75) pelo mesmo
tgz físico novo. SQL/HTTP R5 retidos com análise de impacto, não reexecutados na R6.
[Freeze e artefato](docs/implementation/evidence/022-core-closure.json):21 arquivos
do core, sem alteração do executor `pg`; reabertura exige finding e validação.
É aceite **local experimental**, não X02 completo, suporte geral ou publicação.
Resultados020/021 abaixo permanecem históricos próprios.

### Correção dos quatro TS2420 — concluída com patch explícito

[Story020](docs/stories/020-drizzle-rc5-types-patch.md) e
[ADR0013](docs/decisions/0013-drizzle-rc5-exact-optional-types-patch.md): patch de
typings RC.5 explicitamente autorizado, sem alterar JavaScript/runtime ou relaxar
TypeScript. [QA R2](docs/qa/020-drizzle-rc5-types-patch-review-r2.md): **typecheck e
build native0/CLEAN**,21/21 tooling,1049/1049 units e152/152 casos instalados,
incluindo64 X01/quatro faults. Negativos16+23+11 e flags rigorosas preservados.
Story020 Done no recorte local PATCHED/CLEAN. A receita está no novo candidato e
exige opt-in após cada install/ci que reinstale Drizzle; upstream sem patch continua
distinto. [Aplicação e artefato atual](docs/implementation/020-types-patch-delivery.md).
As evidências R8 abaixo permanecem históricas, com seus quatro diagnósticos admitidos.

### Expansão CLI X01/story021 — validada no recorte local experimental

`init`, `check`, `probe`, `indexes` e `batch` foram implementados no mesmo bin.
[Uso, artefato e limites](docs/implementation/019-cli-expansion-delivery.md).
[QA R8](docs/qa/019-cli-expansion-x01-review-r8.md): **1047/1047 units**; doctor162/162
e PG X0153/53 da R4 reutilizados; **152/152 casos instalados PASS**, incluindo
**64/64 X01** e os dois faults em cada instalação do mesmo tgz. Consumidor e
exemplo finalizaram com **native0** e validação independente de emissões concluída.
Story021 (antiga019/CLI) concluída no recorte aprovado. Sem TSC strict PASS nessa
rodada histórica, suporte geral ou release; o patch020 tem sua prova própria acima.
Faults de protocolo não são prova de vazamento físico de policy.
Init/check são offline, nunca aplicam SQL; probes são opt-in/read-only e índices
somente advisory. Configs/deps/pins e runtime root/Drizzle/Nest não mudaram.

### Baseline001–017 — resultados anteriores preservados

**Candidato local experimental validado em 06/11/2026**, incluindo executor
PostgreSQL/Drizzle, integração NestJS, contexto tipado e CLI instalado.
[QA independente](docs/qa/014-cli-final-validation.md): **988/988 testes**,
lint/build0 e **88/88 casos instalados** no consumidor e exemplo pelo mesmo tgz.
Não é TSC/G5 strict PASS, suporte geral ou release publicada. Nome/licença de
publicação e revisão jurídica continuam pendentes.

**Evolução015–017 preservada e exercitada no pacote instalado.**
`defineRlsContext`, `createContextDatabase`, `TenancyModule.forContext/forContextAsync`
e `CONTEXT_DATABASE` fazem parte do candidato. I-CONTEXT executou17 cenários e9
HTTP em cada lane; isso não significa cobertura universal dos modos de falha.
Não instalar os placeholders dos templates. Artefato, comandos, versões e limites:
[guia do candidato local](docs/implementation/014-local-package-candidate.md).

[Validação PostgreSQL externo18.6](docs/qa/017-external-postgres-validation-r2.md):
16/16 casos instalados, incluindo falhas nativas/ACK no segundo/último setter,
com role runtime restrita,18 oracles e cleanup completo. Complementa a evidência
anterior; não altera o artefato nem declara TSC/G5 strict PASS.

**Fechamento001/015/016/017:** [QA conjunta independente](docs/qa/001-015-017-closure-review.md)
aceitou o recorte local experimental, com ressalvas explícitas; as quatro stories
foram encerradas após reconciliação documental. O snippet TS abaixo
foi compilado literalmente contra o pacote instalado: zero diagnósticos locais,
native1 e somente os quatro TS2420 admitidos. Isso não é TSC strict PASS; o SQL
ilustrativo não foi executado nessa compilação. Não há publicação autorizada.

Snapshots anteriores, sem reclassificação: [QA14](docs/qa/017-context-consumer-types-report-review.md),
[mesclagem M4](docs/qa/017-worktree-merge-fix-review.md) e
[reconciliação](docs/implementation/017-worktree-reconciliation.md).

| Superfície | Implementação | Evidência aceita no repositório |
| --- | --- | --- |
| Root | Contratos de autorização e `TenancyError`; sem DB ou bypass | Fundação e gates integrados |
| `/context` | `createContextRuntime`, `createTenantRuntime`, `assertContextScopeEqual`; autorização não SQL explícita | [QA022 R6](docs/qa/022-shared-core-review-r6.md): core instalado,10 negativos e composição recurso→SQL |
| `/drizzle` | `createTenantDatabase`, transação explícita e savepoints próprios | [011](docs/stories/011-tenant-sql-executor.md): SQL21, handoff, falhas nativas e sinais |
| `/nest` | `TenancyModule`, `TENANT_DATABASE`, configuração síncrona/assíncrona | [012](docs/stories/012-nest-http-integration.md): DI29 e HTTP26 |
| `/cli` e bin privado `tenancy-internal` | Legado `inventory`/`doctor`; X01 `init`/`check`/`probe`/`indexes`/`batch` | [QA X01 R8](docs/qa/019-cli-expansion-x01-review-r8.md):32 X01+12 legados PASS por instalação, incluindo faults e término normal0; recorte experimental |

O tgz validado tem SHA256
`08d00b5ad3a87d2e36f14ab374677f21dd169f1233849e60cec41536d0efecf2`:
59 membros,58 outputs, sem maps, bin0755. Core-only passou types/build/smoke;
Nest/exemplo usaram admissão experimental dos quatro TS2420, com23+11 negativos
instalados preservados. Quatro audits de grafos distintos não reportaram
vulnerabilidades; isso não equivale a ausência universal de vulnerabilidades.
Veja [compatibilidade](docs/compatibility.md), [segurança](docs/security.md) e
[arquitetura](docs/architecture.md).

## Alvo de desenvolvimento autorizado

- Node.js **>= 26** (suite de testes executada e validada no Node.js **26.13.0**), TypeScript **7.0.2**, Drizzle **`1.0.0-rc.5` exato**,
  `pg`/`@types/pg` **8.23.1** e NestJS **12.3.3** nas evidências atuais.
- Drizzle é **prerelease**, não stable nem suporte geral comprovado. Outra versão
  exige decisão explícita e validação; não há troca automática de pin.
- G3/G5 admitem somente **quatro TS2420 exatos**, conforme
  [ADR0010](docs/decisions/0010-mysql2-and-undefined-type-admission.md).
  `mysql2@3.24.6` exato foi instalado no desenvolvimento e nas fixtures Nest/exemplo;
  os três TS2307 desapareceram. `npm run typecheck` conserva **native1**:
  não é TSC/G3/G5 strict PASS. MySQL não é runtime nem suporte do pacote.
  O waiver é **target-aware**: `tsconfig.test.json`/`tsconfig.json` admitem
  as quatro tuplas Drizzle; `tsconfig.build.json` (src-only) nunca as alcança.
  Três diagnósticos TS2344 upstream do SDK Temporal (`@temporalio/client`,
  `@temporalio/worker`) foram eliminados por **patch físico declaration-only**
  (mesmo padrão hash-verificado do patch Drizzle), não por waiver — admissão
  CLEAN/native0 real, sem tupla tolerada
  ([ADR0019](docs/decisions/0019-temporal-sdk-type-admission.md)).
  Dependências devDependencies-only não entram automaticamente no waiver —
  cada uma exige seu próprio ADR.
- Emissão local é condicionada ao pipeline do
  [ADR0006](docs/decisions/0006-waiver-aware-artifact-emission.md), sem alterar
  `strict:true`, `exactOptionalPropertyTypes:true` ou `skipLibCheck:false`.
- **G4 sem waiver.** Emissão experimental condicionada conserva native2,
  negativos, inventário e flags rigorosas. Os ADRs anteriores permanecem históricos;
  outra versão Drizzle, patch, shim ou relaxamento global não estão autorizados.

## Uso e limites

O [source do exemplo Nest HTTP](examples/nest-http/src/main.ts) foi compilado e
executado fora do repo com o tgz validado. Os manifests no checkout continuam
templates com placeholder, materializados somente pelo runner. O README dentro
do template é um snapshot hash-pinned preservado, não o status atual; use o
[guia vigente](docs/implementation/014-local-package-candidate.md).
O snippet TypeScript inline foi compilado separadamente pela QA conjunta, sob
strict/EOPT e skipLibCheck:false, com a admissão exata acima. Não houve execução
de `demo(pool)` ou do SQL ilustrativo nessa validação. Não há instalação pública
nem publicação anunciada nesta etapa.

Queries usam `tx.db`; `tx.transaction` e `tx.rollback` pertencem à biblioteca,
não ao lifecycle Drizzle. Autenticação/membership e o Pool pertencem à aplicação.
O tenant autorizado é configurado na mesma conexão/transação das queries.
RLS exige policies e role runtime adequadas: contexto ALS sozinho não isola dados.

O registro Nest mantém sua capacidade de binding fora do DI. Instrumentação pode
envolver os valores resolvidos de factory providers em proxies de forwarding,
incluindo o registry, preservando métodos/hooks e sem envolver Promises pendentes
ou recursos opacos. Não há garantia contra overrides hostis ou hooks suprimidos;
veja o [ADR0011](docs/decisions/0011-private-nest-registration.md). A mudança018
tem validação própria; não herda a evidência do tgz014 acima.
[QA018](docs/qa/018-private-nest-registration-q2.md):1080/1080 testes e aprovação
restrita a DI/unidades; typecheck mantém os quatro TS2420 admitidos, não TSC PASS.
**Correção019 validada com Observe0.3.22/consumidor externo:** getters readonly mantêm freeze e
permitem wrappers de métodos. [QA019](docs/qa/019-observe-method-accessors.md):1085
testes da lib,180 units+1 contrato+84 integrações+3 variante do consumidor. Bootstrap
sem workaround e HTTP A/B/A200 pela transaction instrumentada; poolmax1 e sem GUC
residual. O [FAIL anterior018](docs/qa/018-external-consumer-validation.md) é histórico;
não foi reclassificado. Sync local gerenciado concluído com58 outputs idênticos ao
artefato validado, sem restart da API nem edição de vendor/manifest/lock. É overlay
de desenvolvimento, não release; reinstall pode substituí-lo pelo vendor antigo.

Callbacks são código confiável, não sandbox SQL. Handles já obtidos não são
revogados; HTTP abort/sinais não garantem cancelamento SQL. COMMIT rejeitado pode
ter resultado incerto: não há retry/replay ou garantia de desfazimento posterior.

## Contexto tipado — guia017

Snippet de configuração/uso TS compilado literalmente no recorte experimental;
nomes de tabelas e policies são da aplicação. O principal abaixo é autenticado **somente pelo autenticador demo**;
troque-o por autenticação e membership reais. Nunca aceite `profile` do cliente.
O handler fixa o perfil e o authorizer é a única fonte de `values` canônicos.

```ts
import { Module } from '@nestjs/common';
import type { FactoryProvider, InjectionToken } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { Pool } from 'pg';
import { defineRelations } from 'drizzle-orm';
import { pgTable, integer, text, uuid } from 'drizzle-orm/pg-core';
import { defineRlsContext } from '@rls-drizzle/tenancy-internal';
import type { ContextAuthorizer } from '@rls-drizzle/tenancy-internal';
import { createContextDatabase } from '@rls-drizzle/tenancy-internal/drizzle';
import type { ContextDatabase } from '@rls-drizzle/tenancy-internal/drizzle';
import { CONTEXT_DATABASE, TenancyModule } from '@rls-drizzle/tenancy-internal/nest';

const identities = pgTable('identities', {
  userId: uuid('user_id').notNull(), id: integer('id').notNull(), value: text('value').notNull(),
});
const records = pgTable('scoped_records', {
  organizationId: uuid('organization_id').notNull(), accountId: uuid('account_id').notNull(),
  userId: uuid('user_id').notNull(), id: integer('id').notNull(), value: text('value').notNull(),
});
const relations = defineRelations({ identities, records });
const context = defineRlsContext({
  dimensions: {
    organization: { settingKey: 'app.tenant_id', type: 'uuid' },
    subject: { settingKey: 'app.user_id', type: 'uuid' },
    accounts: { settingKey: 'app.account_scope', type: 'uuid[]' },
  },
  profiles: {
    identity: { allowed: ['subject'], required: ['subject'], empty: {} },
    organization: { allowed: ['organization'], required: ['organization'], empty: {} },
    accounts_subject: { allowed: ['organization', 'accounts', 'subject'], required: ['organization', 'accounts', 'subject'], empty: { accounts: 'deny' } },
    identity_optional_accounts: { allowed: ['subject', 'accounts'], required: ['subject'], empty: { accounts: 'allow' } },
  },
});
type Db = ContextDatabase<typeof relations, typeof context.dimensions, typeof context.profiles>;

// PRIVATE demo principal; untrusted JSON cannot manufacture this object identity.
const demoPrincipal = Object.freeze({ authenticatedDemo: true });
const permission = Object.freeze({
  organization: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  subject: '11111111-1111-4111-8111-111111111111',
  accounts: ['33333333-3333-4333-8333-333333333333'],
});
const authenticateDemo = (bearer: string): object | null => bearer === 'demo-token-a' ? demoPrincipal : null;
const authorizer: ContextAuthorizer<typeof context.dimensions, typeof context.profiles> = {
  async authorize(request) {
    if (request.principal !== demoPrincipal) return null;
    // A candidate alias is not the organization UUID persisted to SQL.
    if (request.candidates !== undefined && request.candidates !== 'alias-A') return null;
    switch (request.profile) {
      case 'identity': return { profile: 'identity', values: { subject: permission.subject } };
      case 'organization': return { profile: 'organization', values: { organization: permission.organization } };
      case 'accounts_subject': return { profile: 'accounts_subject', values: permission };
      case 'identity_optional_accounts': return { profile: 'identity_optional_accounts', values: { subject: permission.subject, accounts: [] } };
    }
  },
};

// pool is dedicated, provisioned/owned by the application, never a client DSN.
export async function demo(pool: Pool, bearer: string) {
  const options = { pool, relations, context, authorizer };
  const db = createContextDatabase(options); // Inferred Db, no generic erasure.
  const principal = authenticateDemo(bearer);
  if (principal === null) throw new Error('AUTH_REQUIRED');
  const ownIdentity = await db.transaction({ profile: 'identity', principal }, async (tx, metadata) => {
    const subject: string = metadata.values.subject; void subject;
    // No organization/tenant exists in this metadata; not an admin bypass.
    return tx.db.select().from(identities);
  });
  const token: InjectionToken<Db> = CONTEXT_DATABASE;
  const provider: FactoryProvider<{ readonly db: Db }> = {
    provide: 'RECORDS_SERVICE', inject: [token], useFactory: (injected: Db) => ({ db: injected }),
  };
  class AppModule {}
  Module({ imports: [TenancyModule.forContext(options)], providers: [provider] })(AppModule);
  const app = await NestFactory.createApplicationContext(AppModule, { logger: false, abortOnError: false });
  try {
    const service = app.get<{ readonly db: Db }>('RECORDS_SERVICE');
    await service.db.transaction({ profile: 'accounts_subject', principal, candidates: 'alias-A' }, async (tx, metadata) => {
      const accountId = metadata.values.accounts[0];
      if (accountId === undefined) throw new Error('NO_ACCOUNT');
      // Explicit canonical fields, never spreading a request body.
      return tx.db.insert(records).values({ organizationId: metadata.values.organization,
        accountId, userId: metadata.values.subject, id: 100, value: 'demo' }).returning();
    });
    return ownIdentity;
  } finally {
    try { await app.close(); } finally { await pool.end(); } // Application owns shutdown.
  }
}
```

SQL correspondente, aplicado pela role de migration **da aplicação**, não pelo
bootstrap da biblioteca. `app_runtime` precisa ser login sem superuser/BYPASSRLS,
ownership ou memberships recuperáveis. O schema/role devem ser segregados e
revisados antes de executar qualquer DDL; não são comandos para um DB existente.

```sql
CREATE TABLE identities (user_id uuid NOT NULL, id integer NOT NULL, value text NOT NULL,
  PRIMARY KEY (user_id, id));
CREATE TABLE scoped_records (organization_id uuid NOT NULL, account_id uuid NOT NULL,
  user_id uuid NOT NULL, id integer NOT NULL, value text NOT NULL,
  PRIMARY KEY (organization_id, account_id, id));
ALTER TABLE identities ENABLE ROW LEVEL SECURITY;
ALTER TABLE identities FORCE ROW LEVEL SECURITY;
ALTER TABLE scoped_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE scoped_records FORCE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON identities, scoped_records TO app_runtime;
CREATE POLICY identity_context ON identities FOR ALL TO app_runtime
  USING (user_id = NULLIF(pg_catalog.current_setting('app.user_id', true), '')::uuid)
  WITH CHECK (user_id = NULLIF(pg_catalog.current_setting('app.user_id', true), '')::uuid);
CREATE POLICY records_context ON scoped_records FOR ALL TO app_runtime
  USING (organization_id = NULLIF(pg_catalog.current_setting('app.tenant_id', true), '')::uuid
    AND user_id = NULLIF(pg_catalog.current_setting('app.user_id', true), '')::uuid
    AND account_id = ANY(NULLIF(pg_catalog.current_setting('app.account_scope', true), '')::uuid[]))
  WITH CHECK (organization_id = NULLIF(pg_catalog.current_setting('app.tenant_id', true), '')::uuid
    AND user_id = NULLIF(pg_catalog.current_setting('app.user_id', true), '')::uuid
    AND account_id = ANY(NULLIF(pg_catalog.current_setting('app.account_scope', true), '')::uuid[]));
```

RLS não demonstra que uma conta pertence à organização: o authorizer deve resolver
essa relação e negar uma conta de B num pedido de A. `[]` em `accounts_subject`
gera `CONTEXT_EMPTY_DENIED` antes de acquire; `[]` permitido no perfil independente
não habilita ler `scoped_records` porque organization não foi configurada. Ausência,
`null`, `undefined`, `''`, string `'{}'` e array `[]` não são equivalentes.

Migração: `createTenantDatabase`/`TENANT_DATABASE` e `{tenantId}` continuam legados,
no mesmo engine; novo factory usa `{profile, principal, candidates?}` e metadata
readonly `{profile, values}`. Não passar `settingKey` no topo do factory contextual
nem `context` no legado. Não misturar registros Nest legado/contextual numa app.
`forContextAsync` usa `imports/inject/useFactory` tipados; não `useClass/useExisting`.

## Desenvolvimento

Requer **Node.js >= 26**. Os testes foram executados no **Node.js 26.13.0** (`.nvmrc`); outras versões >= 26 são aceitas, mas não foram testadas. npm observado: **11.20.0**.

```bash
npm ci --engine-strict
# Patches explícitos de typings (opt-in obrigatório após cada npm ci/install;
# sem eles typecheck/build e o watcher do consumidor falham com "PATCHED identity required"):
node packages/tenancy/compat/drizzle-rc5-exact-optional-types.mjs --apply --project-root "$PWD"    # ADR0013
node packages/tenancy/compat/drizzle-rc5-postgres-js-types.mjs --apply --project-root "$PWD"       # ADR0014 (se postgres@4.1.0 instalado)
node packages/tenancy/compat/temporal-1.25.0-exact-optional-types.mjs --apply --project-root "$PWD"
npm run lint
npm run typecheck
npm test
npm run build
```

Um workspace npm nativo inclui somente `packages/tenancy`; as ferramentas ficam na
raiz e um lock governa essa árvore. Não são necessários Nx/Turbo, Nest CLI, banco
ou `.env` para os testes do núcleo. Os testes compilam TypeScript antes de executar
`node:test`; `strict: true` e `skipLibCheck: false` se aplicam ao código e aos testes.

O build gera ESM e declarations em `packages/tenancy/dist/`. `npm test` gera a suíte
em `packages/tenancy/.test-dist/`. Essas saídas são ignoradas no Git.
Cada execução limpa somente seu destino de saída antes de compilar, recusando
symlinks nesses destinos. O gate de testes falha se não houver suítes runtime
compiladas; arquivos obsoletos não contam como testes da fonte atual.

## Documentação

O site em `website/` mantém dependências e lock próprios, fora do workspace da
biblioteca. Seus comandos estão em [website/README.md](website/README.md).
Não usar seus resultados como evidência de qualidade ou isolamento da biblioteca.

O planejamento e os probes em `docs/planning/` não substituem testes do produto.
O progresso integrado está em [stories](docs/stories/) e no
[plano de execução](docs/planning/integrated-execution-waves.md).
