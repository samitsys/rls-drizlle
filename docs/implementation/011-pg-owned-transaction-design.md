# 011 — Desenho completo: transações pg-owned

Data: **05/11/2026**. Aria/Architect. **DESIGN_FROZEN_FOR_PO_AND_IMPLEMENTATION**.
Decisão: [ADR0008](../decisions/0008-pg-owned-transactions.md). Autorização humana:
**“implemente”** a proposta pg-owned, mantendo AC3. Não é aceite de waiver, QA,
suporte ou autorização para alterar dependências. **PO valida a story/goal antes
de código**. Este documento é contrato de implementação, não implementação.

## 1. Mapa antes de modificar e proveniência

Root sem Git. Produção NEW5 aplicada confere integralmente com manifest
`b1d00b5d72b6dc5d3bd0d310c36dfbba6c88c48979ec068c4aa2794cb875d6ab`:

| Arquivo sob `packages/tenancy/` | SHA-256 lido |
| --- | --- |
| `src/drizzle/executor.ts` | `69e730cdd3471a3237150e87328e5021d240c65ef619b2ed0117f2ef180d2dc6` |
| `src/drizzle/lease.ts` | `e165ebfb6fa82a539b30032bc34e0e29fec0b6542c47129384ace873eb0db0f4` |
| `src/drizzle/contracts.ts` | `2e3451375195c0847ba278be0800ba73469dda4a730d7893ece24fb39aac7da4` |
| `src/drizzle/index.ts` | `a03494217f9c84a2c01240972df3d9c68843f599a479ef24c3a5a8029c7abe83` |
| `src/errors.ts` | `4096e4f8e5a4c443f8d3e804195f43d5de8c45f69e2a8088519f03d947af1402` |
| `tests/executor-contract.types.ts` —009, já existe | `1f4c3826e439ca1162da501e0be5ca6bd052c3ac69c4c671ea7ee0af6c7609b9` |

O core `TenantScope` independente já faz autorização/ALS/reentrada/fechamento;
fica intacto. O executor atual constrói Drizzle e delega `.transaction`; o lease
atual coleta causas observáveis, aguarda callback + transaction e faz release.
O observer ativo cobre acquire callback, error/end, release/handoff e detach.

Os cinco targets Test011 continuam **ausentes no root**. Baseline reconstruível
por camadas FINAL, não por WIP ou outputs antigos:

| Target futuro sob `packages/tenancy/tests/` | Leaf source SHA-256 |
| --- | --- |
| `sql-executor.test.ts` — settlement26 | `3e5ec995fd362ad3ddaedd8cd68ce258f652b67a4b2b0080874ede146b0f9862` |
| `sql-executor.integration.ts` — handoff oracle corrigido | `69b00c1d8f69e40a7f6597ee95647a207b0906697a2b88ffe9becbc1d2252cf9` |
| `executor-implementation.types.ts` | `ad32804ea2b4758a807d1d9ad022926cfee6f5946f486fe16911d42bda4aa94b` |
| `support/sql-test-schema.ts` | `1bd836135ac907998f45c380339136670aecf2d10b69a51a13bd5612aa40f52a` |
| `support/active-client-fault.ts` | `955eead9aed0df195a647f49f5297f319af6cd06e4fbf63574969392d8bc0949` |

Unit/type/schema/child vêm do [settlement FINAL](evidence/011-observer-settlement-fix.json);
integração usa o overlay FINAL de
[handoff oracle](evidence/011-active-client-handoff-oracle-fix.json), manifest
`583c2f86…136c1`, que contém **só esse target**, não os cinco. Não perder o delta
de params/setter/seleção15 ao reconstruir a integração. Os arquivos novos aqui
propostos não autorizam materializar ou sobrescrever esses targets nesta autoria.

### Evidência antiga reaproveitada, nunca transferida como PASS novo

| FINAL / JSON SHA-256 | Uso e limite |
| --- | --- |
| [Rollback upstream](evidence/011-native-rollback-observability.json) `07f0c9ddba8b1327b0ae082cc9cd6c353e4686fd14e34801c221410b1153a5b3` | Evidência suficiente do ocultamento no caminho antigo; **não repetir** probe/calibração. |
| [OLD/NEW4](../qa/evidence/011-active-client-native-delta-validation.json) `4f82bfb5f3969d30fad6e397ab5453fb77907b698e8ce682326b8d46c6549a5d` | Contraprova client ativo, parent/rescue/witnesses aceitos para manifest antigo. |
| [26 units](../qa/evidence/011-observer-settlement-validation.json) `e3829d685a2be71fb509c95cc830fff6b7c940b0488308cfd133b9467d405a50` | Baseline de controles do seam/observer, não execução de manager pg-owned. |
| [SQL20/46markers](../qa/evidence/011-sql-matrix-review.json) `235876ca4c55c38d4d52cced6ad51b7e4e4d48634fb8d277b9bbc9a1bef34fed` | Oracles/casos reutilizáveis; não são46 testes TAP ou G4 novo. |
| [Handoff2](../qa/evidence/011-active-client-handoff-delta-validation.json) `1c20a3945712dc6154161271379a34cf8b57cccf0ca0854d171b1716c1347186` | Healthy MAX1/MAX2, não rollback/COMMIT incerto ou novo contrato. |

## 2. Contrato público exato e migração

Exports explícitos **somente de `/drizzle`**: runtime `createTenantDatabase` e os
cinco types abaixo. Root mantém seus exports atuais; nenhum subpath/helper novo.
Os trechos são especificação type-only a implementar/admitir, não TSC executado.

```typescript
import type { AnyRelations } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { PgTransactionConfig } from 'drizzle-orm/pg-core';
import type { Pool } from 'pg';
import type {
  TenantAccessRequest, TenantAuthorizer, TenantIdType, TenantMetadata,
} from '../contracts.js';

export type TenantTransactionOptions = Readonly<Pick<PgTransactionConfig,
  'isolationLevel' | 'accessMode' | 'deferrable'>>;

export type TenantQueryDatabase<TRelations extends AnyRelations> = Pick<
  NodePgDatabase<TRelations>,
  'query' | 'select' | 'selectDistinct' | 'selectDistinctOn'
  | 'insert' | 'update' | 'delete' | 'execute'
  | '$with' | 'with' | '$count' | 'refreshMaterializedView'
>;

export interface TenantTransaction<TRelations extends AnyRelations> {
  readonly db: TenantQueryDatabase<TRelations>;
  transaction<TResult>(
    work: (tx: TenantTransaction<TRelations>, tenant: Readonly<TenantMetadata>) => Promise<TResult>,
  ): Promise<TResult>;
  rollback(): never;
}

export interface TenantDatabase<TRelations extends AnyRelations> {
  transaction<TResult>(
    access: TenantAccessRequest,
    work: (tx: TenantTransaction<TRelations>, tenant: Readonly<TenantMetadata>) => Promise<TResult>,
    options?: TenantTransactionOptions,
  ): Promise<TResult>;
}

export interface TenantDatabaseOptions<TRelations extends AnyRelations> {
  readonly pool: Pool;
  readonly relations: TRelations;
  readonly authorizer: TenantAuthorizer;
  readonly tenantIdType: TenantIdType;
  readonly settingKey: string;
}

export function createTenantDatabase<TRelations extends AnyRelations>(
  options: TenantDatabaseOptions<TRelations>,
): TenantDatabase<TRelations>;
```

`Pick` preserva os overloads e os tipos originais de métodos/propriedades, inclusive
RQB mapeado sobre relações concretas e raw/objects/arrays. Não reescrever assinaturas
de query, usar ReturnType para apagar overloads, `any`, casts ou faux NodePgTransaction.
A factory pública retorna um DB com `$client` adicional, mas o view tipado não o
expõe. `transaction`, `setTransaction`, `rollback`, `_`, `$client`, `$cache` e
propriedades de replicas **não pertencem** ao view. Membros futuros não entram
automaticamente: usa-se Pick explícito, não Omit flutuante.

Produção faz atribuição estrutural normal do DB nativo a esse view. Não clona,
congela ou altera Drizzle. O contexto próprio é congelado, com **getter** `db`
que valida estado/leaf/health antes de devolver o mesmo objeto. Métodos próprios
também validam estado. Não há wrapper de cada query, Proxy, subclass ou acesso a
session/dialect; ler declarações não autoriza usar seus membros `@internal`.

| Antigo | Novo / disposição explícita |
| --- | --- |
| `tx.select/insert/update/delete/execute/query/...` | `tx.db.select/insert/update/delete/execute/query/...`, mesmos builders/retornos nativos. |
| `tx.transaction(async inner => inner.select(...))` | `tx.transaction(async inner => inner.db.select(...))`, savepoint **nosso**. |
| `tx.rollback()` | Mesmo gesto de abortar; lança `TenancyError('TENANT_TRANSACTION_ROLLBACK')` próprio. Não prometer classe Drizzle. |
| `tx.setTransaction(...)` incidental ao tipo nativo | **Não exposto**. Migrar isolation/access/deferrable para options root. Snapshot continua proibido. |
| `tx.db` antigo inexistente | Novo query view nativo; não assignable a `NodePgTransaction`, intencionalmente. |
| `tx.savepoint`, callback compat `tx.select`, aliases de classe ORM | Não criados. API própria tem exatamente três membros. |

Não se alega preservar todo método incidental de NodePgTransaction: a revisão
humana autoriza remover a aparência de lifecycle nativo. Capacidade suportada de
query, resultado, nesting serial, rollback e três opções root é preservada com
migração explícita. Biblioteca privada0.0.0; sem consumidor publicado a quebrar.

```typescript
const rows = await tenantDb.transaction(access, async (tx, tenant) => {
  await tx.db.insert(documents).values({ id: 1, tenantId: tenant.tenantId });
  await tx.transaction(async child => child.db.select().from(documents));
  return tx.db.query.documents.findMany();
}, { isolationLevel: 'serializable', accessMode: 'read write', deferrable: false });
```

Exemplo esquemático: schema/relations do consumidor determinam seus campos reais.
Metadata é a mesma referência canônica congelada no root e nos descendants; sem
novo authorizer/setter por savepoint ou override de tenant/chave por operação.

### Limites do view, não sandbox

`tx.db` acessado pelo parent durante child ativo falha; `tx.db` após fechar falha.
Um `const db = tx.db`, builder ou prepared já obtido **não é revogado**. Queries
feitas por esse alias não passam novamente pelo getter: não prometer bloqueá-las,
detectar parent SQL arbitrário ou impedir SQL hostil de controlar a transação/GUC.
Callbacks confiáveis devem usar o contexto leaf, não manipular lifecycle SQL e
aguardar suas queries. Tipos escondem acesso direto ao client/lifecycle no view,
não removem essas propriedades runtime nem garantem inacessibilidade transitiva
em toda estrutura do ORM. Sem parser/interceptação universal para fingir o oposto.

## 3. Componentes e private seam congelado para Dev/Test

```text
TenantScope existente: authorizing -> active -> closed
   -> withTenantLease (collector único + observer + release)
      -> executor: PoolClient real + Drizzle({client,relations}) + comandos pg fechados
         -> transaction.ts: manager genérico de contexto/stack, sem imports de ORM/pg
            BEGIN -> preflight -> setter -> work(contexto) -> drain -> COMMIT/ROLLBACK
            child: SAVEPOINT -> work(child) -> drain -> RELEASE ou ROLLBACK TO + RELEASE
      -> callback e manager settled -> discard/release/end/handoff -> collector final
```

`transaction.ts` é helper **privado**, não exportado por barrel. Para testar estados
sem falsificar PoolClient/ORM, contém um manager genérico com **port fechado de
comandos**, não um driver novo ou função pública de SQL. Só o executor de produção
traduz esses comandos para `lease.client.query`. Sem comando/string arbitrário,
DSN, opções de driver hooks na API pública ou configuração YAML nova.

Contratos privados exatos, exportados apenas dos arquivos para imports relativos
de produção/testes:

```typescript
// lease.ts — acréscimo ao contrato atual
export interface ObservedTransactionErrors {
  readonly tainted: boolean;
  readonly callbackReasons: readonly unknown[];
  readonly sqlReasons: readonly unknown[];
}

export interface LeaseControl<TClient, TTx> {
  readonly acquire: () => Promise<TClient>;
  readonly transaction: <TResult>(
    client: TClient,
    work: (tx: TTx) => Promise<TResult>,
    assertHealthy: () => void,
  ) => Promise<TResult>;
  readonly release: (client: TClient, discard: boolean) => void | Promise<void>;
  readonly observedErrors?: (client: TClient) => ObservedLeaseErrors;
  readonly transactionErrors?: (client: TClient) => ObservedTransactionErrors;
}

// transaction.ts — usa TenantMetadata próprio; tipos importados somente por type
export type TransactionCommand =
  | { readonly kind: 'begin' | 'preflight' | 'set-tenant' | 'commit' | 'rollback' }
  | { readonly kind: 'savepoint' | 'rollback-to' | 'release-savepoint'; readonly sequence: number };

export interface ManagedTransaction<TDb> {
  readonly db: TDb;
  transaction<TResult>(
    work: (tx: ManagedTransaction<TDb>, tenant: Readonly<TenantMetadata>) => Promise<TResult>,
  ): Promise<TResult>;
  rollback(): never;
}

export interface ManagedTransactionControl<TDb> {
  readonly db: TDb;
  readonly metadata: Readonly<TenantMetadata>;
  readonly command: (command: TransactionCommand) => Promise<void>;
  readonly assertHealthy: () => void;
}

export interface ManagedTransactionRunner<TDb> {
  run<TResult>(work: (tx: ManagedTransaction<TDb>) => Promise<TResult>): Promise<TResult>;
  observe(): ObservedTransactionErrors;
}

export function createManagedTransaction<TDb>(
  control: ManagedTransactionControl<TDb>,
): ManagedTransactionRunner<TDb>;

// Helper puro privado, para testar limite sem iterar trilhões ou expor seed/config.
export function nextSavepointSequence(previous: number): number;
```

`ObservedLeaseErrors` e a assinatura de `withTenantLease(control, setup, work)`
continuam como no root. O terceiro argumento interno `assertHealthy` é entregue
pelo lease ao control; controles antigos com menos parâmetros continuam válidos
estruturalmente. `transactionErrors` é opcional para preservar os26 controles
genéricos. Não transformar sua ausência em falta de health do observer existente.

No executor, **por chamada autorizada**, uma variável local guarda o runner daquele
lease, nunca variável compartilhada entre duas unidades concorrentes. Após acquire:
construir Drizzle nativo, atribuir a `TenantQueryDatabase<R>`, criar
`ManagedTransactionRunner<TenantQueryDatabase<R>>` e chamar `run` com a callback
do lease. O contexto genérico é estruturalmente `TenantTransaction<R>`, sem cast.
`transactionErrors` lê seu `observe()` ou snapshot vazio antes de existir manager.

O manager faz BEGIN/preflight/setter **antes** de invocar a callback do control.
O `setup` genérico do lease em produção passa a ser no-op explícito; mantém-se o
seam e seus testes, **não** uma segunda execução de preflight/setter. O lease ainda
envolve setup/work com seus guards/captura/Promise de callbackSettled. Falha de
setup SQL real é registrada pelo manager, sem work, e chega ao collector via hook
e rejeição da transaction. Não agregar dentro do manager.

Testes do helper usam `TDb` sentinela próprio e port de comandos fechado;
não simulam NodePgDatabase/NodePgTransaction/PoolClient via casts. Isso prova apenas
estados. AC3 nativo exige a implementação de produção com pg real, abaixo.

## 4. SQL e captura de opções

Factory síncrona, sem I/O: as cinco opções de instalação continuam obrigatórias;
`settingKey` não ganha default. Reusar validação/cópia/config freeze atuais, sem
congelar pool/relations/authorizer do consumidor. Chave ASCII lowercase de dois
componentes; sem trim/coerção/fallback. Work/options são validados/capturados antes
de autorizar/adquirir. Reentrada segue o core, não um segundo ALS de identidade.

Snapshot próprio read-only de `isolationLevel`, `accessMode`, `deferrable`; capturar
cada valor uma vez, aceitar exatamente os valores atuais/ausência, recusar campos
extras, snapshot e mutações tardias como fonte de SQL. Manter optional/undefined
compatível com o Pick público e EOPT rigoroso. Nested recebe só work: options,
inclusive snapshot/tenant/chave, são inválidos; não oferecer nested SET TRANSACTION.

`BEGIN` é string construída **apenas de fragmentos literais** após validação:

| Campo | Fragmentos permitidos |
| --- | --- |
| isolationLevel | `ISOLATION LEVEL READ UNCOMMITTED`, `... READ COMMITTED`, `... REPEATABLE READ`, `... SERIALIZABLE` |
| accessMode | `READ ONLY`, `READ WRITE` |
| deferrable | true → `DEFERRABLE`; false → `NOT DEFERRABLE`; ausente → sem fragmento |

Ordem fixa isolation/access/deferrable, separados por `, ` depois de `BEGIN `;
nenhuma opção → `BEGIN`. Sem reaproveitar string do usuário como SQL, SET SESSION,
SET TRANSACTION dinâmico ou interpolação de input. Combinações seguem PostgreSQL:
não mudar implicitamente isolation/access para dar efeito a DEFERRABLE.

Port `command` resolve só após a query real e a validação de resposta:

| Comando | SQL / ACK esperado |
| --- | --- |
| begin | `client.query(beginLiteral)`; `result.command === 'BEGIN'` |
| preflight | `SELECT NULLIF(pg_catalog.current_setting($1, true), '') AS tenant_context`, `[settingKey]`; uma linha, campo próprio string ou null; string não vazia → `TENANT_SESSION_CONTEXT_PRESENT` |
| set-tenant | `SELECT pg_catalog.set_config($1, $2, true) AS tenant_context`, `[settingKey, metadata.tenantId]`; uma linha, valor exatamente canônico; await antes de work |
| commit | `COMMIT`; `result.command === 'COMMIT'` para confirmar commit |
| rollback | `ROLLBACK`; `result.command === 'ROLLBACK'` para confirmar comando |
| savepoint | `SAVEPOINT tenant_sp_N`; ACK `SAVEPOINT` |
| rollback-to | `ROLLBACK TO SAVEPOINT tenant_sp_N`; ACK `ROLLBACK` |
| release-savepoint | `RELEASE SAVEPOINT tenant_sp_N`; ACK `RELEASE` |

Preflight/setter usam `PoolClient.query` parametrizado e `.rows` público validado,
não assumem shape de `db.execute` raw. O mesmo client alimenta o DB do work. Validar
ACKs no pin em testes futuros; resposta inesperada é falha própria segura, não
commit/rollback presumido. Nunca usar warnings, duração ou flags do teste como ACK.
O adapter guarda localmente `not-attempted/attempted/confirmed/not-committed/unknown`
para COMMIT: tag ROLLBACK é `not-committed`, rejeição sem ACK é `unknown`. O manager
só precisa saber que tentou COMMIT e recebeu rejeição para não emitir outro comando
final. Não inferir esse estado lendo `code/message/cause` do erro desconhecido nem
acrescentar propriedades ao erro vendor ou nova opção/hook público.

## 5. Máquina de estados root e decisões de falha

Manager single-use por lease. Estados privados monotônicos:
`created → beginning → configuring → working → draining → committing|rolling-back
→ settled`; cada frame termina `closed`. Lease/observer guardam separadamente
releasing/closing/handoff/ended. Não consultar estado interno do ORM/driver.

1. Lease instalado no acquire callback, regular listener antes de resolver handle;
   health antes de criar/começar a unidade. Factory Drizzle falha → descartar sem SQL.
2. Marcar BEGIN attempted antes do await. BEGIN confirmado → preflight → setter.
   Nenhuma callback se uma dessas etapas falhar. Cada rejeição/ACK inválido conserva
   **o motivo real** na sequência SQL privada.
3. Entrar frame root ativo, aguardar work e capturar outcome discriminado, incluindo
   undefined/null/false. Fechar entrada do frame quando sua callback terminar e
   aguardar todos os descendants gerenciados antes de decidir o comando final.
4. Health antes de work e **imediatamente antes de COMMIT**, incluindo client events,
   falhas de observação, abortRequested/taint/descendants. Callback nominal não é
   evidência de conexão saudável ou de ausência de falha nested capturada.
5. Sem falha/abort/taint, sem descendant e com BEGIN confirmado: emitir COMMIT uma
   vez e aguardar ACK. Só então transaction pode resolver o TResult preservado.
6. Falha de BEGIN tentado/config/work/abort/taint **antes** de tentar COMMIT: após
   drain emitir uma única tentativa awaited de ROLLBACK, mesmo que a conexão já
   esteja doente (a query pode rejeitar imediatamente). Capturar secundário em slot/
   lista separado, não substituir primário nem agregar agora. Sem BEGIN tentado,
   não inventar rollback. Sem retry/RESET/saneamento.
7. **COMMIT tentado e rejeitado**: outcome `UNKNOWN`, conservar erro real, descartar;
   não emitir COMMIT de novo, nem rollback automático/replay como se desfizesse
   commit incerto. ACK inesperado também impede sucesso; tag `ROLLBACK` indica que
   não houve commit, não é ACK `COMMIT`. Guardar essa distinção privada. Sem fabricar
   rollbackError se não houve query/rejeição real de ROLLBACK nesse ramo.
8. Manager só assenta após callback + descendants + comando final. Lease aguarda
   também callbackSettled independentemente da Promise de transaction, coleta,
   libera/descarta uma vez, aguarda discard/end/handoff e só então agrega/devolve.

COMMIT confirmado seguido de release/end/detach falho continua falha de cleanup,
**não** rollback. ROLLBACK rejeitado não é rollback confirmado; descarte pode encerrar
backend e desfazer a transação, mas não reclassifica o comando falho como sucesso.
Uma callback que nunca termina pode manter a unidade pendente: não adicionar timeout
arbitrário/Promise.race que libere client ainda usado. Limites operacionais/sinais
dos testes ficam no harness existente, não em env fictícia de cancelamento SQL.

## 6. Savepoints, contexto e descendants

Cada frame possui estado (`starting/active/draining/closed`), parent/único child
ativo, outcome discriminado, abortRequested e registro de callback/Promise.
O root possui stack, taint monotone e contador de savepoints. Parent não é root
API: chamar `tenantDb.transaction` de novo continua reentry recusado antes de acquire.

- `tx.transaction(work)` valida work e ausência de segundo argumento/options,
  exige frame ativo **e leaf** e reserva o child **sincronamente antes do primeiro
  await**. Siblings concorrentes/parent.transaction durante child não entram em
  fila: rejeitam `TENANT_TRANSACTION_BUSY` e contaminam o root, mesmo se capturados.
- Nomes `tenant_sp_1`, `tenant_sp_2`, … são gerados pelo manager, nunca pelo usuário.
  Inteiros positivos seguros, até `Number.MAX_SAFE_INTEGER`; antes de ultrapassar,
  falhar `TENANT_TRANSACTION_LIMIT`, taint e rollback root. Sem wrap/reuso; nome
  ASCII conservador abaixo do limite de identificador. Parâmetros pg não representam
  identificadores; só esse número interno validado forma o literal, nunca input.
  `nextSavepointSequence` exige inteiro seguro de0 a MAX_SAFE_INTEGER-1 e devolve
  previous+1; fora disso lança LIMIT. O manager conserva essa falha/taint. O export
  é relativo/privado para seu teste puro, nunca barrel ou opção de counter seed.
- SAVEPOINT confirmado → child callback com mesmo metadata/DB/client/tenant. Sem
  novo authorizer, acquire, BEGIN, setter, opções ou mudança de GUC.
- Callback child nominal, descendants drenados e contexto saudável → RELEASE
  SAVEPOINT awaited. Só depois child resolve e parent volta a ser leaf.
- Callback child falha ou chama rollback explícito → drenar descendants, aguardar
  ROLLBACK TO. Se confirmado, aguardar RELEASE SAVEPOINT (o rollback-to não apaga
  o próprio savepoint). Preservar cada erro separadamente.
- ROLLBACK TO falha: taint root, **não** tentar RELEASE desse savepoint de estado
  incerto. RELEASE falha, seja no sucesso ou após rollback-to: taint root. SAVEPOINT
  falha: work0, taint; não tentar rollback-to de savepoint não confirmado. Sem loop
  de reparo. Root fará seu ROLLBACK após drain, desde que não tenha tentado COMMIT.
- Mesmo se caller capturar falha de SAVEPOINT/ROLLBACK TO/RELEASE, root contaminado
  não pode COMMIT. Guard lança causa já conservada; não agregar/sintetizar vendor.
- **Recuperação legítima:** child work P + rollback-to/release confirmados → child
  rejeita P intacto. Parent pode capturar e continuar/commitar. P recuperado não vira
  falha global sozinho; se propagar ao root, vira seu primary normal. Se recuperação
  falhar, P é promovido com os erros SQL para o collector root, mesmo que capturado.
- `rollback(): never` é síncrono: no frame leaf ativo, registra abortRequested e um
  TenancyError estável por frame e o lança. Se caller o capturar **no mesmo frame**,
  o abort não é apagado: sem queries novas/commit desse frame; ao encerrar, executar
  root rollback ou rollback-to/release e rejeitar esse mesmo erro. No child, o parent
  pode capturar **após** a recuperação confirmada. Sem argumento reason ou alias.
- Getter `db`, rollback e transaction em contexto closed → `TENANT_SCOPE_CLOSED`,
  zero SQL novo. Parent.db/rollback enquanto child ativo → BUSY/taint, não executar
  operação fora de ordem. Child retido depois de RELEASE permanece closed.

### Drain sem corrida ou commit com trabalho gerenciado ativo

Promises de child têm observador de rejeição instalado imediatamente e settlement
registrado, sem transformar a Promise entregue ao caller em sucesso. Cada parent
aguarda seu child e a cadeia transitiva antes de fechar/liberar savepoint ou client.
Callback parent assentada com child ainda ativo registra
`TENANT_TRANSACTION_INCOMPLETE`, taint e drain; recusa novos children/entradas sob
ancestor em drain, sem cancelar por suposição a callback já em voo. Descendants
existentes devem assentar antes do rollback root/release. Falha root com child
pendente também drena; nunca libera o client antes de acabar o trabalho gerenciado.

Não inspecionar internals de Promise para afirmar que caller fez await/catch.
Child já encerrado com rollback confirmado não mantém SQL ativo mesmo se o caller
ignorou sua rejeição. Trabalho async arbitrário não registrado/queries por handle
retido não é rastreável/revogável por este manager; aguardar tudo é contrato do
callback. Não apresentar essas limitações como suporte a savepoints concorrentes.

## 7. Erros: uma agregação única depois do cleanup

Estado de presença sempre discriminado; motivos são `unknown`, inclusive falsy.
Nenhuma leitura de `message/stack/cause/errors/code` de valor externo é necessária
para preservar identidade. Não flattenar AggregateError do usuário, mutá-lo,
serializar ou publicar logs/telemetria de causas, SQL/params/tenant/credenciais.
Não habilitar `paramsInErrors:true`, logger/query-data global ou cache para obter
diagnóstico. Queries Drizzle mantêm o default de privacidade do pin. Erros brutos
pg/usuário continuam potencialmente sensíveis: não mutá-los/serializá-los para
fingir que toda mensagem externa é segura; preservar identidade e exigir boundary
da aplicação para responses/logs. Testes da nova fase de setup não devem exigir
que o erro pg tenha a mesma estrutura/query/params do wrapper Drizzle antigo.

Manager guarda causas callback relevantes e SQL em coleções **separadas**, e
taint monotone. `observe()` devolve snapshot próprio congelado, arrays copiados;
normal rollback child recuperado só mantém P local até decidir promoção. Nenhum
AggregateError intermediário do manager/savepoint. Child rejeita seu primário se
presente, senão a primeira falha SQL/controle; secundários ficam conservados para
o resultado root. Quem capturar a rejeição child não apaga o taint/segundários.
`observe()` é puro e síncrono, sem I/O, health callback, getters de valores externos
ou transições de lifecycle: chamá-lo a partir de assertHealthy não recursa no guard.

Snapshot transacional válido tem `tainted === (callbackReasons.length > 0 ||
sqlReasons.length > 0)`: só causas promovidas/fatais entram nele. Primary root e
abort persistente também são promovidos; erro child recuperado não entra. Nunca
limpar a coleção/taint depois de catch externo ou depois de rollback confirmado.

Lease coleta hook transacional e observer client em tentativas independentes;
falha/shape inválido de um não pula o outro. Validar boolean/arrays, conservar
motivo real do reader ou erro interno fixo de snapshot inválido; marcar unhealthy.
Ausência do hook opcional não dispensa observer. `assertHealthy` só lança uma causa
já presente (ou erro interno necessário), **não AggregateError**. Coletar antes de
work/COMMIT e depois que callback+manager assentam; coletar novamente após release
para incluir error/end/detach. A ordem final é por categoria, não por timing global:

1. Primary capturado pelo wrapper setup/work root, se presente.
2. CallbackReasons promovidos pelo manager (inclui P de child cuja recuperação falhou).
3. SqlReasons em ordem de observação dos comandos; depois eventual rejeição da
   transaction/control ainda não representada (construção/controle), antes de client.
   Antes de classificar esse fallback, verificar sua identidade em **todos** os
   canais já capturados: se é um client/cleanup reason, deixá-lo na sua categoria,
   não antecipá-lo só porque o control relançou o mesmo valor.
4. Client error reasons na ordem observada, inclusive durante release/discard.
5. Falha de release, se presente.
6. Cleanup reasons de end/detach/map/observação, em ordem de cada canal conservado.

Append usa `Object.is` entre todos os motivos: mesmo objeto/undefined/NaN repetido
fica uma vez; objetos distintos com mensagem igual ficam distintos. Um motivo →
relançar **mesmo valor**. Mais de um → **único** AggregateError próprio após cleanup,
mensagem constante `Tenant transaction lifecycle failed.`; zero → retornar TResult
somente com transaction resolvida e todos os guards satisfeitos. Não converter
primário falsy, reader falho ou control que resolveu indevidamente em sucesso.

| Interleaving | Resultado requerido após cleanup |
| --- | --- |
| Root P + ROLLBACK R + client E + release L + end/detach C | `[P,R,E,L,C]`, dedupe Object.is; nunca `[Aggregate(P,R),E,...]`. |
| Child P + rollback-to R falha, parent captura e retorna V | Root não COMMIT; full rollback awaited; `[P,R,...demais causas reais]`, não V. |
| Child P + rollback-to/release OK, parent captura | Root pode COMMIT V; sem erro global artificial. |
| Child P + rollback-to OK + RELEASE S falha | Taint; root rollback; `[P,S,...]` mesmo com catch do parent. |
| Root callback Q depois de child P com recuperação falha | `[Q,P,...SQL em ordem,...]`; Q é primary root, sem apagar P. |
| P é AggregateError externo | P é **um** motivo opaco; não copiar P.errors. |
| COMMIT rejeita K + release L | `[K,L,...]`, outcome incerto, sem rollback fabricado/retry. |
| COMMIT confirmado + release L | Falha L; não alegar rollback. |
| P undefined/null/false e R distinto | Presença de P preservada na primeira posição. |

Novos códigos próprios em `errors.ts`, mensagens constantes sem inputs:
`TENANT_TRANSACTION_ROLLBACK`, `TENANT_TRANSACTION_BUSY`,
`TENANT_TRANSACTION_INCOMPLETE`, `TENANT_TRANSACTION_LIMIT`,
`TENANT_TRANSACTION_COMMAND_UNCONFIRMED`. Códigos anteriores continuam. Taint lança
uma causa já armazenada; não precisa de nova config pública/código vendor inventado.

## 8. Observer, ownership e sinais preservados

Reusar ActiveClientObserver e dispatcher por factory, attach regular error/end
dentro de pool.connect callback, antes de resolve. Não instalar handler global,
não tocar listeners alheios e não manter closures de trabalho/tenant no guard.
Healthy: COMMIT confirmado → release normal uma vez; handoff remove listeners/map
do lease antes do próximo borrower usar o mesmo client. Falha após acquire →
release(true) uma vez, aguardar end/remove/disposição pública existente; nunca
segunda release ao lançar release normal. Fallback end/detach/erro conserva causas.
Aquisição falha → zero release; Pool inteiro pertence ao consumidor.

Preservar os dois lifetimes independentes do helper: transaction/control e callback.
Manager acrescenta drain dos descendants antes de assentar; não usar evento end
para liberar enquanto work ainda roda. Recheckout/max1 e overlap/max2 continuam
exigências. Toda falha observada antes do COMMIT o bloqueia; erro durante/depois de
COMMIT não pode retroativamente prometer que ele não ocorreu.

Não adicionar AbortSignal de fachada na API pública nesta decisão. Harness/runner
real deve instalar SIGINT/SIGTERM **antes de lease/acquire/spawn** e testar os
ramos de interrupção suportados, com grupos owned e cleanup independente de child
fatal. Uma env `ENABLE` ou a mera existência de handlers não prova sinais. Sem
prometer cancelamento SQL por abort HTTP, revogação de callback ou cleanup universal
contra SIGKILL/código não cooperativo. Esses limites não dispensam a prova de sinais
exigida pela story/gates antes de concluir o produto.

## 9. Gold standard / capacidade e impacto de migração

| Baseline | Disposição pg-owned e prova futura |
| --- | --- |
| Auth antes de acquire; canônico TEXT/UUID; negação; ALS/reentry/closed | Mesmo TenantScope, sem editar core. Reusar AUTH01/02/03 e CTX02-03, conferir zero acquire nos negativos. |
| Query nativa RQB/select/join/CTE/raw; resultados/RETURNING; writes/bulk/upsert | Mesmo DB sobre o mesmo client via `.db`; tipagem positiva/negativa e SQL01-03-08-09/SQL04-07. Sem injeção de tenant. |
| Opções isolation/access/deferrable read-only capturadas, sem snapshot | Mesmos types/valores; conferir BEGIN literal e snapshot imutável. `setTransaction` não migra como método público. |
| Preflight/session dirty igual/diferente, setter fault e override | Mesma semântica; SQL passa a pg parametrizado. SQL01-SETTER-FAULT, TX05 e SQL02-OVERRIDE devem adaptar oracle de erro sem exigir params/query string Drizzle antiga. |
| Root commit/rollback; nested serial/rollback explícito | Lifecycle próprio, TX02/TX01 + AC3 nativo root/savepoint e abort capturado. |
| Timeout de statement/acquire, role/grants/constraints | Preservar TX06 ambos, ROLE02-03,23503/23505; não confundir SQL57014 com aquisição/HTTP abort. |
| A/B/A max1, erro→B, max2 overlap, callbacks/contexto | Preservar TX03-CACHE01, TX03-ERROR-THEN-B, CTX01-TX03; drain impede release com child ativo. |
| Handles retidos/root builder/SQL hostil alterando GUC | Limites TX04 e TX04-05 mantidos, não uma promessa nova de sandbox. |
| Active error, discard/end/release-once, handoff MAX1/MAX2 | Reusar controles26, child e handoff2 adaptados; evidência antiga não prova novo root manager. |
| Rollback secundário oculto | Deixa de depender do catch do ORM; cumprimento AC3 **a provar**, não waiver. |

Os20 IDs da [matriz SQL](../qa/011-sql-matrix-review.md#matriz-completa-por-id)
devem todos permanecer: AUTH01, AUTH02, AUTH03-TEXT, CTX02-03, SQL01-SETTER,
SQL01-03-08-09, SQL04-07, TX02, TX01, TX06-STATEMENT, ROLE02-03,
AUTH03-UUID, SQL02-OVERRIDE, TX03-CACHE01, TX05-PREFLIGHT,
TX06-ACQUISITION, TX03-ERROR-THEN-B, TX04-RETAINED, CTX01-TX03 e TX04-05-ROOT.
46 markers antigos continuam históricos; novos resultados devem identificar o
novo source/pin/profile, sem somar snapshots diferentes como G4 novo.

### Types009: manter o verificador original utilizável

`compile-checked.mjs:96–168` fixa16 directives `negative=`, colunas/códigos/hashes
e repaired mutation. **Não editar o script/oracles** nem acrescentar directives
nomeadas no arquivo009. Testauthor é dono de `tests/executor-contract.types.ts`.

- Adaptar positivos para contexto próprio, incluindo nested `.db`/rollback/view.
- No callback dos negativos de query, usar `async ({ db: tx }, tenant) => ...`:
  os statements originais `tx.select`, `tx.query`, `tx.insert` e seus espaços ficam
  byte-idênticos; `tx` ali é query view nativo, não contexto. Assim a migração não
  desloca por `.db` as colunas dos16 oracles. Restantes negativos originais intactos.
- Novos negativos (tx.select antigo, db.transaction/$client/_, options nested,
  metadata/atributo `tx.db` readonly, sem snapshot/setTransaction) vão no arquivo011
  `executor-implementation.types.ts`, sem novos `negative=` em009.
- Isso é estratégia de preservação, não afirmação antecipada de hashes diagnósticos
  iguais: checker e contraprovas009 reais decidirão. Divergência conserva raw e
  bloqueia; não enfraquecer expected/message hash, esconder local ou repetir teste
  para mudar relatório. Nova política de tooling exigiria despacho separado.

### Nest012, templates014, consumers e fixtures

- Delegador012 mantém a assinatura por `TenantDatabase<R>['transaction']`; consumer
  callbacks/fixtures HTTP usam contexto `.db`. Factory continua inerte no bootstrap,
  registro/DI/authorizer/shutdown permanecem. Não adicionar dependências ou root
  exports Nest neste trabalho; integração012 exige seu próprio freeze/gates.
- Templates014 `fixtures/consumers/nest-esm/src/{main,contracts.types}.ts`,
  `examples/nest-http/src/main.ts` e README do exemplo migram tx queries. Não alterar
  manifests/lock/pins para isso; core-only permanece independente. Artefato instalado,
  typings/DI/HTTP/PG e tgz real/G5 precisam validação nova; histórico014 não é suporte.
- SQL fixture010/schema/oracle18/policies e CLI013 Done são infraestrutura congelada;
  não adicionar API admin de SQL arbitrário. Schema tenant explícito continua igual.
- Child `active-client-fault.ts` migra callback para `.db`, conserva IPC/PAUSED/CUT/
  CLIENT_END/RESUME/WORK_SETTLED/END; novo hash e admissão obrigatórios. OLD histórico
  continua com child antigo; não misturar API nova nos snapshots históricos.

## 10. Ownership futura e trabalho paralelo sem disputa

Após validação PO e despacho do coordenador, fronteiras fechadas:

| Owner | Paths permitidos na fase própria / responsabilidade |
| --- | --- |
| Dev011 | **Somente** `packages/tenancy/src/drizzle/{contracts,executor,lease,index}.ts`, `packages/tenancy/src/errors.ts` e **novo** `packages/tenancy/src/drizzle/transaction.ts`. Implementa exatamente os contratos/estados deste documento. |
| Testauthor011 | `packages/tenancy/tests/{sql-executor.test.ts,sql-executor.integration.ts,executor-implementation.types.ts,executor-contract.types.ts}`; `tests/support/{sql-test-schema.ts,active-client-fault.ts}`; novos `tests/transaction.test.ts` e `tests/support/pg-owned-transaction-fault.ts` sob o mesmo pacote. Migra cinco staged +types009 e acrescenta testes do manager/faults próprios. Sem escrever produção. |
| QA/runtime independente | Admite freeze combinado completo, adapta **instrumentos privados I/O** dos archives validados para fault no rollback da produção nova e savepoint, revisa/roda/retém evidência em paths próprios despachados. Sem modificar helper010, verifiers009 ou FINALs. |
| Owners012/014, depois | Migração dos seus fontes/templates/tests/consumers em dispatch próprio. Não concorrentes nos paths011 acima. |
| Coordenador/PO | Registro/story/goal/plano, serialização de apply/freeze e validação de prontidão. Este Architect não escreve nesses arquivos. |

`tests/...` abreviado na segunda linha permanece sob `packages/tenancy/`. São
allowlists para **futuro despacho**, não autorização de escrita desta autoria.
Dev e Test podem trabalhar paralelos contra estas interfaces, por source staged;
nenhum depende de testar um WIP do outro. Testes sentinela do manager usam só os
tipos privados especificados; a admissão real ocorre após fan-in/freeze completo.
Falha de type/contrato é blocker a consolidar, não motivo para autorrefazer API.

Nenhum writer desses altera scripts009/010, helpers/frozen archives, manifests,
lock, tsconfigs/base, AGENTS/README ou pin. Native child novo não é reexecução do
probe antigo; é entrada de teste da **implementação nova**.

## 11. Test plan obrigatório, sem execução por este Architect

### A. Unit/contratos do novo freeze

- Adaptar e preservar **todos os26 controles** do lease/observer, inclusive early
  transaction rejection com callback retida, O12 transaction ainda retida depois
  de callback, falsy/opaque Aggregate, shape reader inválido, attach/release/end/
  detach falhos, listener alheio/handoff e release-once. Não substituir por contagem
  expected nem testar Pg real com control sentinela.
- `transaction.test.ts`: port fechado registra comandos/ACKs/causas/barreiras;
  todos os caminhos root, child, nesting2+, sibling/parent busy, abort capturado,
  retained child, counter exhausted, callback parent termina com child ativo,
  falhas distintas em SAVEPOINT/ROLLBACK TO/RELEASE/root ROLLBACK e erro de COMMIT.
  Root callback+manager+descendants precisam assentar antes de release.
- Collector: combos P/R/E/L/C, callbacks nested promovidos, mesmo objeto em canais,
  diferentes objetos/mesma mensagem, falsy/NaN/-0/opaque Aggregate, falha de um reader
  sem pular outro. Uma única agregação **após** cleanup, ordem exata. COMMIT ACK
  `ROLLBACK`/tag inválida não resolve TResult.
- Positivos Equal/NotAny para SELECT/RETURNING, RQB com nested relations, execute
  raw/arrays/objects, prepared, CTE, child TResult e metadata. Preservar16 negativos
  e contraprovas009 + negativos011 ampliados. Nenhum cast/NoCheck/skipLibCheck.

### B. PostgreSQL real e prova de AC3 no novo produto

Reusar factory real, schema/perfis TEXT/UUID/override, role app e oracles fechados18
do010; manter20IDs+handoff2 conforme impacto real da implementação. Baselines A/B/C
não vazios e catálogo independente; nenhuma query fake de evento/erro no produto.

Adaptação mínima do transporte validado07f0/parent aceito4f82, original preservado
com diff/hashes/review. Sem reproduzir de novo o bug antigo ou calibrar pg standalone.
Para AC3, **a query do fault deve sair do root manager de produção novo**, não do
microprobe/teste chamando client.query('ROLLBACK') no lugar da biblioteca.

| Prova nova | Oracle exigido |
| --- | --- |
| Root healthy rollback | BEGIN/setter/work canário + P deliberado; ROLLBACK do produto encaminhado/ACK/Ready I; P idêntico, canário desfeito, release(true)/end uma vez, backend ausente/oracle18 antes de Docker. |
| Root work P + ROLLBACK falho real | Armar hold/CUT só após gate causal work-throw e ROLLBACK real capturado no socket owned; P e secundário pg realmente capturado no collector final, distintos e em ordem. Sem substituir R por timeout do supervisor ou inferir objeto por duração. |
| Savepoint healthy / recuperação | SAVEPOINT único, canário inner, P; ROLLBACK TO+RELEASE ACK; parent captura P, continua, COMMIT e dados/oracle distinguem inner desfeito/outer preservado. |
| Child P + ROLLBACK TO falho | Gate causal nome interno/stack/child ativo + wire; falha pg real conservada; parent captura rejeição e retorna nominal; root **não COMMIT**, tenta root rollback após drain, resultado final conserva P e secundário. |
| RELEASE falho, com e sem P anterior | Uma falha real de query/ACK, taint persiste após catch, sem commit nominal; distinguir release depois de work e depois de rollback-to confirmado. Não inventar ROLLBACK TO se não foi emitido. |
| Combos de falhas SQL | Control unitário cobre determinismo P/Rto/Rroot/L/C; pelo menos uma combinação nativa child-fault→root-rollback com todos os comandos **realmente tentados**/erros conservados. Não atribuir segundo erro vendor se conexão já encerrada sem query real. |
| COMMIT incerto | Canário, COMMIT do produto encaminhado, perder ACK em transporte owned sem ler ROW/auth; biblioteca rejeita e descarta, zero retry. Oracle independente distingue commit ocorrido/não ocorrido sem alterar a classificação incerta vista pelo caller. Controle healthy obrigatório. |
| COMMIT responde tag ROLLBACK | Callback captura um erro SQL real que deixa o root abortado e retorna nominal; ACK ROLLBACK não confirma COMMIT, resultado rejeita e oracle prova canário desfeito. Não precisa interceptar queries para detectar essa resposta pública. |
| Active client/handoff/sinais | Adaptar novo API e repetir somente cenários pertinentes ao manager alterado, com autorização de execução/grafo novo. Não tratar OLD/NEW antigo ou handlers existentes como provas novas. |

O novo child de fault deve observar em RAM os **valores realmente entregues** ao
caller; comparar primário por identidade, itens/ordem/identidade do AggregateError
**próprio da biblioteca** sem achatar Aggregate do usuário e sem serializar causas.
IPC/evidência exportam apenas schema fechado de booleans/contagens/IDs próprios/
hashes; nunca DSN/params/SQL privado/message/stack/cause/objetos unknown. Se o child
antigo só fornece reasonKind, isso **não basta para AC3**. Especificar e revisar o
delta do child novo antes de executá-lo; não declarar identidade entre processos.

Para o combo nativo, child pode capturar a rejeição da sua chamada savepoint,
notificar um evento IPC fechado e aguardar RESUME antes de retornar nominalmente.
O parent só corta o socket owned após a rejeição real do rollback-to retido ser
observada; então RESUME permite a tentativa real de ROLLBACK root em conexão
fechada. Conservar a rejeição efetiva dessa query, sem criar evento client.error
ou erro sintético. Esse protocolo novo exige review/admissão, não um supervisor
novo nem garantia antecipada de resultado. Não reutilizar IPC antigo como se já
medisse causas que só reasonKind não observa.

Durante faults: queries anteriores settled, ReadyForQuery/command apropriado,
PID/socket únicos, comando-alvo e fase confirmados; nada de sleep como oracle.
Timeout público `pg.query_timeout` pode ser configuração exclusiva do Pool owned
de teste, explicitamente registrado, nunca default novo da biblioteca. Teardown
independente do finally do child: rescue de grupos próprios, proxy fechado,
witness backend e oracle por caso independentes antes de Pool.end/Docker. Incerteza
retém fixture/ownership e falha, conforme parent715 aceito; não apagar a prova
destruindo o banco. Sem novos monitores/supervisores ou admin SQL genérico.

### C. Gates: uma execução por freeze de código, por QA independente

Comandos abaixo são **plano, NÃO executados**. Usar os entrypoints reais existentes
na árvore combinada/admitida, sinais reais antes de recursos, cleanup na mesma
execução e recibos/inputs/outputs antes/depois. Sem outputs stale/root WIP.

1. `npm run lint` — exigir exit0/warnings0.
2. `npm run typecheck` — preservar **native1/exact7**, strict/EOPT/skipLibCheck:false;
   não dizer TSC PASS. Novo diagnóstico/tupla/flag diferente bloqueia.
3. `npm test` — preparo009 condicionado + suite real, conservando negativos/full
   graph/recibos e exits full/target/emissor/wrapper reais, sem presumir exits do
   histórico. Construção/emissão conforme ADR0006/7, sem relaxar config base.
4. Depois do `npm test` bem-sucedido e sem alteração de inputs/outputs, consumir o
   **mesmo receipt** com `node packages/tenancy/scripts/run-tests.mjs sql` e executar
   os cenários focais de fault/sinais admitidos via leaseAsync/verifyReceipt/
   superviseRuntime existentes. Não repetir preparer para obter o mesmo JS entre
   seleções. `npm run test:sql` é uma **alternativa de dono da preparação**, não
   mais uma invocação a somar aqui: se escolhido primeiro, executar a suite unitária
   pelo `run-tests.mjs` original sem outro pretest. QA registra qual wrapper deteve
   a única preparação de teste e quais invocações consumiram o receipt. Sem flag/env
   inventada de skip, supressão de gate ou mudança nos scripts.
5. `npm run build` — na fase de artefato, pipeline original; consumer/exports/G5
   são fases próprias, não pressupostos do teste local.

O build/test alvo pode exigir suas checagens do pipeline009; não removê-las como
“dedupe”. A economia é **não repetir o mesmo gate/freeze por autor e QA ou para
relatório**. Nova rodada só por código novo/finding real; parser/formato/metadados
se corrigem sobre raw preservado. Não afrouxar16 oracles para acomodar esta API.

## 12. Stop rules, prontidão e validação desta autoria

Parar e registrar blocker se: contrato não preserva inferência; exige fingir
NodePgTransaction/internals/patch/driver; scalar/ACK/contexto ambíguo; lifecycle usa
Drizzle.transaction; primary/segundário perdido ou agregado prematuramente; client
liberado com work/descendant ativo; nested fault capturado permite COMMIT; falta de
prova de backend/oracle antes do teardown; grafo/recibo/SRI/flags/oracles divergem;
ownership/path muda; ou capacidade da matriz é descartada para passar. Não resolver
com waiver de AC3, skip/todo, novo YAML, edição de FINAL ou retry escondido.

Arquitetura documentada antes de código, A/B/C explícitas, autorização humana e
fronteiras definidas. PO ainda valida goal/story/gold standard; QA ainda valida
implementação e prova. Não marcar esses papéis concluídos pelo Architect. Tinycore
independente; código de query continua ORM nativo; port fechado privado não vira
adapter universal/cache/telemetria/transport.

Escritas desta frente: este documento, ADR0008 e adendo pontual em architecture.
Baseline architecture antes: `277ec1cfc6fb701b8215f9220ea8e106e04af27a3a0550f7f72dc795f6a5209a`.
Leituras de fontes/declarações/FINALs e verificação de hashes/links/bytes apenas;
**zero produto/tests modificados, TSC, DB, instalação, probe, gates ou subagentes**.
Nenhum TMP/Pool/socket/child nativo criado; nenhum recurso a resgatar. Registro do
coordenador somente lido, sem monitor/polling.

Falhas de instrumentação de leitura: paths presumidos `pg-core/db.d.ts`,
`pg-core/db-base.d.ts` e `tests/drizzle-api.types.ts` inexistentes; declarations e
types reais localizados. Offset70 de session.d.ts ultrapassou54linhas e foi lido
integralmente. São erros próprios de path/metadados, não findings do produto e
não provocaram testes/checkers/probes repetidos.

Memória consultada: **sim**, consulta dirigida e prompt/FINALs reaproveitados.
Pesquisa nova limitada à documentação oficial de transações pg/COMMIT/rollback-to;
sem redescobrir o spike. Fontes técnicas: [pg transactions](https://node-postgres.com/features/transactions),
[PostgreSQL18 COMMIT](https://www.postgresql.org/docs/18/sql-commit.html),
[ROLLBACK TO](https://www.postgresql.org/docs/18/sql-rollback-to.html),
[Drizzle transactions](https://orm.drizzle.team/docs/transactions) como API que **não**
usaremos para lifecycle; declarações públicas instaladas RC.5
`node-postgres/driver.d.ts:8–24`, `pg-core/async/db.d.ts:30–38,76–118,155–349,362`,
`pg-core/async/session.d.ts:36–42` e `pg-core/session.d.ts:18–30`.
Nenhuma dessas leituras é prova de compatibilidade runtime.

G3 permanece **sete tuplas exatas/native1**, strict/EOPT/skipLibCheck:false,
Node26.13.0/TS7.0.2/Drizzle1.0.0-rc.5/pg e types8.23.1. AC3 integral não aceito
como reduzido; G4/G5 sem waiver. Resultado desta entrega: **desenho congelado para
PO e implementação**, nunca auto-QA, Done ou autorização para rodar DB agora.
