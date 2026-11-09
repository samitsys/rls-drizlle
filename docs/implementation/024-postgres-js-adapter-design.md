# 024 — Contrato candidato postgres.js (X02-04)

## 1. Resultado e limites de autoria

**Contract GO_CONDITIONAL — runtime/evidências pendentes.** A decisão humana
posterior “Sql dedicado exclusivo (Recommended)” resolve o ownership do blocker
anterior F024-OWN-01, preservado no [ADR0015](../decisions/0015-postgres-js-adapter.md).
Contrato agora fechado para Sql exclusivo, gate root fail-fast e quarentena do
pool com autoridade explícita. Não é QA PASS, story Ready, implementação ou
suporte novo. SM/PO ainda precisa criar/admitir a story; numeração024 não a cria.

Missão independente documental em `opencode/x02`; o coordenador informou agora
QA023 PASS/cleanup concluído. Esse resultado não é prova024. Somente este arquivo
e ADR0015 foram autorizados para escrita. Sem alterações
de src/tests/scripts/manifests/locks/config/deps/outputs/ledger/statuses; sem
compilers/npm/tests/Docker/probes, subagentes, commit/merge/push/PR/publicação.
Outras modificações no Git são trabalho existente, não entrega desta missão.

## 2. Entradas e proveniência

- `docs/planning/x02-approved-scope.md` SHA256
  `33fe97e32dfca096fd6f7c75bce8c9be0a74ade94dd7617737d70f0817506cd1`:
  drivers pg/postgres.js, adapter opcional, core pg preservado.
- `docs/planning/x02-x05-feature-impact.tsv` SHA256
  `f3cf28708bdc9893ce484630a59b4b487d143b9b8fdc383bf4ca9868d0eb1f4e`:
  X02-04 lifecycle nativo/disposal/tipos;05 Nest posterior.
- `022-shared-core-design.md` §B3/§11 e `022-b3-type-probe.md`:
  conflito TS2344 histórico corrigido pelo patch mínimo autorizado022, não blocker
  atual. `022-shared-core-delivery.md` registra B3-T patched e B3-R R6 posteriores.
- `evidence/022-core-closure.json` SHA256
  `c116c7a1a323f639a6edcaaee7aa047b3d05be161926c95a20088938b296b094`:
  B0–B5 Done/QA R6 PASS scoped,21 fontes congeladas; fonte do gate baseline aceito
  (lint/typecheck/tooling/test/build native0). Não rerodar gates só por estes docs.
- `packages/tenancy/tests/support/postgres-js-feasibility.ts:62–200`: fonte do
  corpus focal existente;26 transações medidas no relato, prepare true/false,
  LOCAL+ACK, CRUD/raw/prepared, serial savepoints, rollback, disconnect/reuse e
  parser semantics. Não repetir nem ampliar a conclusão para adapter pronto.
- PlanoALL01 lido **somente** em
  `/Users/satanare/dev/symphony/elixir/tmp/rls-drizlle-workspaces/MONDAY-13497209427/docs/planning/ALL-01-x02-composition.md`:
  PJ-D depende04, Nest depende05, PJ-S/PJ-T exigem contratos separados;
  composição instalada futura. Snapshots históricos do plano não substituem os
  patches020/022 e fechamento local efetivamente disponíveis.

Pins físicos consultados preservados: postgres4.1.0, Drizzle1.0.0-rc.5,
TypeScript7.0.2, pg8.23.1, Node26.13.0, Nest12.3.3. Não trocar pins ou flags;
020/022 explícitos, `strict:true`, EOPTtrue, skipLibCheckfalse e negativos mantidos.

### Fontes nativas locais hashadas nesta execução

| Path relativo ao root | SHA256 |
| --- | --- |
| `node_modules/postgres/package.json` | `d87f2ac72d08fefa87a2793fca070360fd4e259578ed73eb8eb99f8a86bee754` |
| `node_modules/postgres/types/index.d.ts` | `bfedddbe7c1d11d5a50c258d70b6317640da71292fc42de0f8bdc83b0b8d2023` |
| `node_modules/postgres/src/index.js` | `49d7652aa46d28dce061cd8fea350bde484bd98337e5da1fbf45dcb19938604d` |
| `node_modules/postgres/src/pool.js` | `ba599fe68de5f9afbe55e8f53c492883adbd2a990ce61145356310f21a327471` |
| `node_modules/drizzle-orm/postgres-js/driver.js` | `f5748cd94ff0ca50400cb7abacb2eff71d2392e47b16fc825865c2a48289fffc` |
| `node_modules/drizzle-orm/postgres-js/driver.d.ts` | `1b826d5c9bb15f9c838bea59019192c32ce1a1e85ba439c2313131f4d7c88ab6` |
| `node_modules/drizzle-orm/postgres-js/session.js` | `2ffe55bf21e4facaa2b791455794bbbd7bc0aefc9eb70cbe0ccd8e748954103a` |
| `node_modules/drizzle-orm/postgres-js/session.d.ts` PATCHED022 | `985821e23d012e672f22f7bebf3fef67a7dd7968ecc3d35d055fac12eb6a0cb1` |

## 3. API exata — implementar somente após admissão SM/PO

Entry: **`@rls-drizzle/tenancy-internal/postgres-js`**.
Runtime exports exatos: `PostgresJsAdapterError`,
`createPostgresJsContextDatabase`, `createPostgresJsTenantDatabase`.
Tipos novos somente neste entrypoint:

```ts
import type { AnyRelations } from 'drizzle-orm';
import type { PgTransactionConfig } from 'drizzle-orm/pg-core';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import type { Sql } from 'postgres';
// Demais nomes vêm dos contratos core existentes via imports relativos privados.

export type PostgresJsAdapterErrorCode =
  | 'POSTGRES_JS_SQL_ALREADY_CLAIMED' | 'POSTGRES_JS_BUSY'
  | 'POSTGRES_JS_QUARANTINING' | 'POSTGRES_JS_FAULTED'
  | 'POSTGRES_JS_CLOSED' | 'POSTGRES_JS_CLEANUP_UNCONFIRMED';
export class PostgresJsAdapterError extends Error {
  readonly code: PostgresJsAdapterErrorCode;
  constructor(code: PostgresJsAdapterErrorCode);
}
export type PostgresJsTransactionOptions = Readonly<Pick<PgTransactionConfig,
  'isolationLevel' | 'accessMode' | 'deferrable'>>;
export type PostgresJsQueryDatabase<R extends AnyRelations> = Pick<
  PostgresJsDatabase<R>,
  'query' | 'select' | 'selectDistinct' | 'selectDistinctOn'
  | 'insert' | 'update' | 'delete' | 'execute'
  | '$with' | 'with' | '$count' | 'refreshMaterializedView'
>;
export interface PostgresJsTransaction<R extends AnyRelations, M extends object = Readonly<TenantMetadata>> {
  readonly db: PostgresJsQueryDatabase<R>;
  transaction<T>(work: (tx: PostgresJsTransaction<R, M>, metadata: M) => Promise<T>): Promise<T>;
  rollback(): never;
}
export interface PostgresJsTenantDatabase<R extends AnyRelations> {
  shutdown(): Promise<void>;
  transaction<T>(access: TenantAccessRequest,
    work: (tx: PostgresJsTransaction<R>, metadata: Readonly<TenantMetadata>) => Promise<T>,
    options?: PostgresJsTransactionOptions): Promise<T>;
}
export interface PostgresJsContextDatabase<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>> {
  shutdown(): Promise<void>;
  transaction<K extends keyof P & string, T>(access: ContextAccessRequest<K>,
    work: (tx: PostgresJsTransaction<R, ContextMetadata<D, P, K>>, metadata: ContextMetadata<D, P, K>) => Promise<T>,
    options?: PostgresJsTransactionOptions): Promise<T>;
}
export interface PostgresJsTenantDatabaseOptions<R extends AnyRelations, S extends Sql = Sql> {
  readonly sql: S;
  readonly ownership: 'exclusive-consumer-owned-close-on-fault';
  readonly relations: R;
  readonly authorizer: TenantAuthorizer;
  readonly tenantIdType: TenantIdType;
  readonly settingKey: string;
}
export interface PostgresJsContextDatabaseOptions<R extends AnyRelations, D extends ContextDimensions, P extends ContextProfiles<D>, S extends Sql = Sql> {
  readonly sql: S;
  readonly ownership: 'exclusive-consumer-owned-close-on-fault';
  readonly relations: R;
  readonly context: RlsContextDefinition<D, P>;
  readonly authorizer: ContextAuthorizer<D, P>;
}
export function createPostgresJsTenantDatabase<R extends AnyRelations, S extends Sql>(
  options: PostgresJsTenantDatabaseOptions<R, S>,
): PostgresJsTenantDatabase<R>;
export function createPostgresJsContextDatabase<R extends AnyRelations, const D extends ContextDimensions, const P extends ContextProfiles<D>, S extends Sql>(
  options: PostgresJsContextDatabaseOptions<R, D, P, S>,
): PostgresJsContextDatabase<R, D, P>;
```

São **oito tipos** (sete anteriores + error-code union), duas factories e uma
classe pública de erro (também utilizável como tipo). Não criar aliases redundantes nem
reexportar tipos driver/core/pg do novo barrel. `S extends Sql` é a constraint
nativa da factory Drizzle instalada; não generalizar para `ISql`, `ReservedSql` ou
`TransactionSql`. Custom type maps só são admissíveis se satisfizerem essa
constraint real sem casts e com positivos/negativos; não prometer todos os codecs.

`ownership` é literal obrigatório, sem default, boolean ou overload de empréstimo
compartilhado. Sua aceitação concede close **somente em fault**, nunca end.
Sql exclusivo desde criação: não aquecer/usar root antes da factory nem criar
listeners/subscriptions/reservas; somente consumidor confiável pode cumprir isso.
`shutdown()` é do adapter, não alias de Sql.close/end: sem SQL, sela admissão
quando o adapter estiver ready; comportamento exato em estados ocupados em§6.

Defaults: nenhum Sql/Pool é criado implicitamente; relations/authorizer e
settingKey/tenantIdType ou context obrigatórios; sem DSN/env; sem setting fallback,
auto-tenant insert, bypass, logger/cache/telemetria ou retry. Opções transacionais
omitidas mantêm defaults do servidor; sem snapshot/per-call settings/principal
override. `prepare` pertence ao Sql do consumidor, não é duplicado na API.
Callback assíncrono obrigatório; transaction/shutdown retornam Promise (erros dessas
chamadas são rejeições). Factory síncrona sem conexão/bootstrap Promise; construir
Drizzle uma vez modifica parsers conforme§5. DB frozen com accessors readonly
estáveis transaction/shutdown, sem setters, conforme padrão de instrumentação019.

Pick é **limite tipado**, não sandbox: ocultar `$client`, `$cache`, `transaction`,
`setTransaction`, rollback nativo e configurações não revoga reflexão, raw SQL ou
builders já retidos. Getter `tx.db` verifica estado, mas handle/query/prepared já
extraído não é revogável. Proibir código SQL de lifecycle/GUC e detached work por
contrato de uso; não anunciar bloqueio transparente de SQL hostil.
`refreshMaterializedView` é somente preservação da superfície tipada existente,
não aceite de isolamento de materialized views (X02-08).

## 4. Captura, autorização e composição privada

Reutilizar `captureRecord`, `captureMethod`, `defineRlsContext`, `TenantScope` e
`ContextScope` existentes via imports relativos internos. Sem outro ALS/parser de
resolução/global current. Capturar configuração estrutural por descriptors,
rejeitando extras/getters/símbolos/protótipos inválidos; recurso Sql é função opaca,
**não** plain record. Capturar métodos necessários validando função/this; não
deep-freeze/clone Sql, relations ou principal. Validar unknown antes de recuperar
tipos opacos; nenhum cast Sql→pg/tx→outro ORM, `any` ou supressão local nova.

Contexto definido/copiado, authorizer bound, metadata e arrays copiados/frozen
antes de efeito. TenantScope conserva exceção histórica de getter escalar da
resolução legado e identidade de erro do authorizer; não estender exceção à config.
Auth awaited antes de adquirir/invocar `db.transaction`; denied/invalid/required/
empty ⇒ acquire0/query0/callback0. Reentry/ancestry closed continuam sem nova
autorização. Gate operacional é testado **dentro** do scope após auth; outra
chamada pode autorizar enquanto o Sql está ocupado, mas nunca adquirir/BEGIN.
Status adapter closed/quarantine/faulted é recusado nesse gate mesmo se authorizer
iniciado anteriormente tiver acabado de resolver. Não alterar precedência do scope.
Perfis/dimensões opcionais e comparação recurso→DB preservam015–017/022.
Principal/candidates são alegações/referências opacas; membership externa.

Nenhum dos21 arquivos de `contractFiles`022 é editável por conveniência. Helpers
`withTenantLease` e `createManagedTransaction` são privados/genéricos nos tipos,
mas **não são automaticamente adequados**: o primeiro exige release controlável
após drain; o segundo emite BEGIN/COMMIT/ROLLBACK/savepoints via command port.
Na rota pública postgres.js o driver já controla essas fases. Não simular comandos
como no-op para reutilizar manager, nem emitir segundo BEGIN/COMMIT. Permitir
reúso de `nextSavepointSequence` privado, se útil, sem editar o helper; o lifecycle
driver-specific fica novo no adapter. Import relativo privado não cria deep-import
público. Falta de helper sound não autoriza kernel/refactor pg.

X02-05 consumirá captures/factories privadas novas e
`src/nest/registration.ts:{syncRegistration,asyncRegistration}` existentes. Seus
delegates serão concretos, accessors estáveis e gates binding.assertActive síncronos.
Não duplicar registry ou publicar bindings, nem implementar Nest05 nesta entrega.

## 5. Rota SQL, ACK, prepared e semântica do driver

`drizzle({client: rootSql, relations, logger:false})` uma vez na configuração;
`nativeDb.transaction(async nativeTx => ...)` invoca Sql.begin e cria sessão
TransactionSql interna (`session.js:29–35`). Sem construtor Session interno ou
protocolo privado. Config transacional validada por captura fechada e encaminhada
à API pública RC.5; pode executar SET TRANSACTION antes de preflight, nunca work.

1. Dentro da mesma transação, preflight de **todas** as GUCs configuradas,
   inclusive dimensões não presentes no perfil autorizado; ordem determinística
   por nome de dimensão. Legado usa somente seu settingKey explícito.
2. `SELECT NULLIF(pg_catalog.current_setting(${key},true),'') AS tenant_context`
   parametrizado, modo `'raw'` de `execute`. Exigir RowList único (não array de
   RowLists), command SELECT, count1, linha e coluna únicas, valor null/string.
   Resíduo não vazio ⇒ TENANT_SESSION_CONTEXT_PRESENT antes de callback.
3. Após **todos** os preflights, setters individuais awaited:
   `SELECT pg_catalog.set_config(${key},${value},true) AS tenant_context`.
   Mesmo ACK de linha/coluna/command/count, string exatamente igual ao snapshot
   serializado. Optional omitted não recebe setter; empty permitido conserva codec.
   Nenhum batch/Promise.all para setup; último setter confirmado antes de work.
4. Work recebe query-only database nativo ligado ao nativeTx. CRUD/raw/relations/
   prepared no mesmo PID da preparação; nunca usar root para query protegida.
5. Savepoints via **nativeTx.transaction** público, serialmente; sem settings
   novos ou auth diferente. Frames novos reservam child antes do primeiro await;
   parent getter/child paralelo ⇒ BUSY; child pendente ao retornar parent ⇒
   INCOMPLETE, drenar transitive child, falhar sem COMMIT. rollback wrapper é
   sentinel lançado com estado abort marcado, nunca Promise do rollback driver
   (este pode resolver normalmente). Catch do sentinel não permite sucesso falso.
6. Aguardar work e todos children geridos antes de retornar ao driver para COMMIT.
   Se root.begin rejeitar cedo por disconnect, continuar observando/aguardando
   settlement do callback gerido antes de reportar cleanup. Não prometer que o
   driver manteve lease física até esse drain: gate do adapter permanece fechado
   independentemente da release física, conforme§6.

ACK de BEGIN/COMMIT/ROLLBACK/savepoint não é RowList exposto pela rota Drizzle.
Não sintetizar ACK ou equiparar a pg command tag. Sucesso vem de settlement
público e oracle; COMMIT desconhecido rejeita e **não** recebe retry ou ROLLBACK
conclusivo inventado. B3 não mediu janela lost-ACK. Prova futura deve classificar
persistência por oracle ou declarar unknown, sem contar janela não sincronizada
como caso executado. Falha de setup sempre impede work.

Prepared: builders `.prepare(name).execute(...)` nativos e placeholders preservam
inferência; nome Drizzle não equivale a nome wire. `session.js:21–25` passa prepare
por query, e postgres global preparefalse altera comportamento final. Testar ambos
por `RowList.statement.name`/catálogo na mesma conexão, não só configuração/debug.
Sem API de eviction/invalidation postgres.js inventada; expansão pg023 e
PgBouncer02/03 têm contratos separados. Nenhum retry implícito do adapter; reconectar
uma **operação futura** após falha não é replay da transação falhada.

Drizzle `driver.js:13–27` muda parsers **e** serializers OIDs1082/1083/1114/1184
do root Sql. B3 verificou essas quatro mutações e leituras date/time/timestamp como
strings no raw. Sql deve ser dedicado; não compartilhar com consumidor que dependa
de codecs anteriores. A biblioteca não restaura mapas, não congela proxies de
options nem adiciona configuração própria de codecs. Mutação posterior pelo
consumidor é fora do contrato; no snapshot tipado isso não vira isolamento SQL.
Não confundir metadata immutable com Sql/driver options imutáveis.

## 6. Ownership, gate e quarentena — algoritmo fechado

### 6.1 Premissa e claim síncrono

F024-OWN-01 foi blocker do empréstimo compartilhado. Não surgiu API seletiva no
driver: o mecanismo escolhido é **fechar todo o pool Sql autorizado**, sem outros
borrowers, e não descartar uma ReservedSql. Fonte local mantém release idle e
race lease.closed; a decisão humana permite mudar ownership, não falsificar ACK.

Aplicação cria Sql novo, não o utiliza antes da factory e o reserva exclusivamente
para essa instância até o encerramento completo. Não compartilha entre instâncias,
packages duplicados, drivers/serviços ou callbacks do driver. Não chama rootSql
diretamente, close/end/asyncDispose/listen/subscribe/reserve em paralelo, não muda
methods/options/codecs depois da captura, não usa root de dentro do authorizer e
não executa raw lifecycle/GUC ou handles retidos fora de frame. Esses são contratos
da aplicação confiável; types/WeakMap/Pick não são sandbox/autenticação.

`src/postgres-js/ownership.ts` novo contém **um WeakMap<Sql, Claim> privado**,
importado pelas duas factories; não usar Map forte, registry global/Nest ou
Symbol.for. Claim é só coordenação de identidade do recurso, não auth capability.
Não coordenar cópias físicas distintas da biblioteca: misturá-las com o mesmo Sql
viola exclusividade e é unsupported. Mesmo identity Sql entre factory contextual
e legado ou após shutdown/fault é duplicata; não liberar tombstone até GC do Sql.

Ordem factory: capturar/validar todos campos/scopes/authority e os métodos públicos
Sql necessários; exigir snapshot stats com connections/opening/idle/leased/waiting
todos0 (caso contrário config inválida, nenhum close); consultar WeakMap antes de
stats para que duplicata sempre dê SQL_ALREADY_CLAIMED sem efeitos no recurso;
recheck WeakMap imediatamente antes de set sem chamar código do consumidor entre
check final e set → claim síncrono sem await → construir Drizzle uma vez → ready. Stats0 é
checagem de frescor, **não prova** de exclusividade. Se a construção pós-claim
falhar, conservar tombstone faulted, lançar config inválida sanitizada; não lançar
cleanup async invisível numa factory sync. Ela não abriu conexão; consumidor deve
terminar seu Sql. Capturar `close` bound para fault; acesso a stats usa getter
público real, não clone congelado. Duplicata nunca chama close/end nem Drizzle.

### 6.2 Estados e admissão sem fila

Claim possui state `constructing | ready | active | quarantining | faulted | closed`,
token privado do owner operacional; não armazena principal, metadata, authorizer,
callback ou razões de erro duráveis no registry. Razões/observers ficam no owner
por operação, com presença explícita de falha, não truthy; soltar referências ao
settlement. Tombstone conserva só estado terminal/identidade da claim.
Transições state/token são síncronas no mesmo isolate JS, sem await entre check e
write. Não há fila de operações autorizadas, semáforo de bootstrap ou retry.

| Gate após autorização/captura da resolução | Resultado antes de nativeDb.transaction |
| --- | --- |
| ready | claim operacional exclusivo, ready→active, depois invocar driver |
| active | POSTGRES_JS_BUSY, sem acquire/BEGIN; não tainta o owner independente |
| quarantining | POSTGRES_JS_QUARANTINING, sem acquire/BEGIN |
| faulted | POSTGRES_JS_FAULTED, terminal; sem acquire/BEGIN |
| closed | POSTGRES_JS_CLOSED, terminal; sem acquire/BEGIN |

`constructing` não é visível por DB público; nova factory já esbarra na duplicata.
Negativas de auth/options e gate não iniciam quarentena porque não tocaram em SQL.
Authorizers concorrentes podem terminar em ordem diferente; linearização ocorre
no gate **após** autorização. Um authorizer que resolvesse depois de shutdown
recebe CLOSED. Reentry da mesma ancestry continua recusada pelo scope antes dele.

Política explícita: serialização **fail-fast** por Sql, não fila FIFO. Chamada root
sobreposta precisa ser repetida explicitamente pela aplicação se conveniente, com
nova autorização; adapter nunca faz retry. Não há throughput paralelo prometido
no mesmo pool e nenhum benchmark. Sobreposição suportável na matriz usa dois
Sqls dedicados/instâncias independentes; não criar outro Sql implicitamente.

### 6.3 Caminho saudável e janela release→close

Owner conserva gate em active enquanto: driver adquire → BEGIN/SET TRANSACTION →
preflight completo → setters LOCAL+ACK → work/children → drain → settlement da
Promise nativa. Callback gerido registra sua Promise/observer de settlement
**sincronamente ao entrar**, antes de qualquer await/setup; handlers observam
rejeições sem substituir Promise/resultado. Seus frames fecham no finally.

Sucesso exige: resultado work presente, callback gerido settled, nenhum child
ativo/incompleto/taint, settlement driver fulfilled e nenhum primário conservado.
Então owner remove token e active→ready, sem close: mantém conexão/prepared para
reuse saudável. Driver release interno, inclusive antecipado, **não** modifica
state/token. Não conectar observador de release que abra gate.

Logo, quando driver libera a conexão antes da rejeição/close, ainda há exatamente
um owner active/quarantining e nenhuma chamada adapter pendente no driver.
Como aplicação não usa root diretamente, não há novo borrower durante essa janela.
Isso é a justificativa de segurança de desenho, **não medição nova**. Se outra
fonte emitir queries no mesmo Sql, a premissa falha e o cenário não é suportado.

### 6.4 Falha, drain e close autorizado

Qualquer falha que alcance a operação root depois da admissão — acquire, BEGIN,
setup sujo/ACK, SQL swallowed, work throw/rollback root, erro de integridade,
COMMIT/ROLLBACK, timeout/cancel/disconnect — mantém token e passa a quarantining.
Capturar razão antes de devolver controle ao driver sempre que observável. Guardas
de todos frames passam a negar novo getter db/child com TENANT_SCOPE_CLOSED;
o resultado root conserva a falha primária anterior, não a substitui por esse
erro tardio de acesso. Native handles já extraídos
não são revogáveis. Nenhum novo SQL de recuperação é emitido pelo root do adapter;
rollback/savepoint continuam propriedade do driver público.

Ordem **única** de cleanup do owner:

1. Conservar settlement nativo (sucesso/rejeição), primário e falhas distintas.
2. Aguardar callback gerido e todos callbacks/children transitive drain, mesmo se
   Sql.begin tiver rejeitado cedo por `Promise.race([done, lease.closed])`. Não
   liberar token ao observar apenas a Promise externa; a perda da lease não espera
   trabalho JS. Se callback nem chegou a entrar, não há Promise fictícia a esperar.
3. Após settlement/drain, chamar **uma vez** o Sql.close bound capturado. É close
   do pool exclusivo, não release(true), RESET/DISCARD ou terminate backend.
   Não chamar sql.end e não fechar Sql de outra identidade. Sem retry de close.
4. Só considerar cleanup confirmado se close fulfilled **e** snapshot stats
   público possuir exatamente os cinco contadores de PoolStats numéricos e todos0.
   Snapshot inválido/não zero/getter throws ⇒ cleanup não confirmado. Não executar
   SELECT pelo root para checar saúde: reabriria conexão nessa fase.
5. Cleanup confirmado: owner remove token, quarantining→ready; rejeitar operação
   original com razão/aggregate preservado. Próxima chamada é operação nova,
   reautoriza e abre outra conexão; não é retry da operação falhada. Não afirmar
   rollback ou não-commit: close só confirma descarte do pool, não outcome SQL.
6. Close rejeita, observação falha ou counters não zero: faulted terminal, nenhum
   novo begin/factory/reset/retry automático com esse Sql. Agregar razão cleanup
   sem esconder primário. Nova instância exige Sql **novo**, por decisão do dono.

Erro de callback root capturado e depois ocultado pelo driver jamais retorna
sucesso. Erro swallowed de query é observado pelo Sql.begin nativo; se rejeitar
só depois de work resolver, ainda vai para quarentena. Falha do rollback interno
pode substituir a razão no driver; primário armazenado pelo adapter permanece
primeiro no aggregate. Nenhum lifecycle SQL é repetido para tentar classificá-la.

Não há timeout ou cancelamento universal inventado. Se callback/child JS nunca
settle, state permanece quarantining (ou active até haver sinal de falha), gate
fechado; cleanup não é reportado concluído. Se close nunca settle, permanece
quarantining. Isso não é Promise-barreira de bootstrap: factory é sync, novas
chamadas/shutdown rejeitam pelo gate sem aguardar esse drain; só a operação dona
tem settlement dependente de seu próprio trabalho/cleanup. Cliente configura
timeouts nativos conhecidos, mas promises/IO arbitrários continuam responsabilidade
da aplicação. Consumer pode decidir encerrar seu Sql em recuperação terminal;
isso não permite ao adapter alegar drain finito/limpeza comprovada.

### 6.5 Nesting serial sem gate root e encerramento

`tx.transaction` usa nativeTx.transaction/savepoint dentro do token existente;
nunca reentra na factory nem espera gate root. Frame child reservado antes do
primeiro await; parent db durante child ou sibling concorrente dá código core
BUSY e tainta integridade root, mesmo se capturado. Child pendente ao parent
retornar dá INCOMPLETE, drena, impede commit. Sentinel rollback capturado dentro
do work ainda aborta o frame. Reutilizar limite de sequência privado sem emitir
SAVEPOINT manual em paralelo ao driver.

Callback de child que falha, seguido de rejeição nativa **com mesma razão** e
savepoint recuperado segundo a API pública, pode ser capturado pelo parent para
continuar. Se a rejeição nativa diferir do primário capturado, conservar ambas e
taintar root como recovery não confirmado; parent não pode transformar isso em
sucesso. SQL swallowed dentro de child rejeita pelo driver; sem rollback saudável
não permitir sucesso do parent. ACKs de savepoints continuam opacos, e a prova
real deve testar continuidade/integridade, não apenas identidade de erros.

`shutdown():Promise<void>` não chama driver e não espera operação em execução:
em ready muda imediatamente para closed, resolve; em closed resolve idempotente;
em active rejeita POSTGRES_JS_BUSY; em quarantining rejeita
POSTGRES_JS_QUARANTINING; em faulted rejeita POSTGRES_JS_FAULTED. Estados rejeitados
não mudam por shutdown. Assim `await db.shutdown()` dentro de work não deadlocka
esperando a si próprio. Não existe reset/reopen ou remoção do claim.

Encerramento saudável pelo dono: parar novas requests → aguardar operações
aplicacionais → `await database.shutdown()` → `await sql.end(...)` → verificar
recursos owned no harness. Authorizers ainda aguardando após shutdown não podem
entrar no driver. Em faulted/cleanup pendente, dono continua responsável por
end/cleanup do recurso e seu diagnóstico; shutdown rejeitado não é certificado de
drain/limpeza. Não acoplar end ao close de fault nem adicionar lifecycle Nest05.

## 7. Erros e cancelamento — contrato fechado

`PostgresJsAdapterError` é classe nova **do adapter**, `name` fixo
`PostgresJsAdapterError`, code readonly e mensagens fixas abaixo, sem values,
cause ou recurso Sql. Não modificar TenancyError/union core congelada.

| Code | Message exata |
| --- | --- |
| POSTGRES_JS_SQL_ALREADY_CLAIMED | `Postgres.js Sql is already claimed.` |
| POSTGRES_JS_BUSY | `Postgres.js adapter has an active operation.` |
| POSTGRES_JS_QUARANTINING | `Postgres.js adapter cleanup is pending.` |
| POSTGRES_JS_FAULTED | `Postgres.js adapter is permanently faulted.` |
| POSTGRES_JS_CLOSED | `Postgres.js adapter is closed.` |
| POSTGRES_JS_CLEANUP_UNCONFIRMED | `Postgres.js adapter cleanup was not confirmed.` |

Close rejeitado conserva a razão original como cleanup; observação stats inválida,
com counters não zero ou getter throws acrescenta CLEANUP_UNCONFIRMED e, se houver,
também a razão original de leitura. Getter de stats só é lido uma vez por snapshot;
copiar cinco contadores antes de compará-los, não comparar Proxy a plain record.
Sem teste de shape que reclassifique Sql genuíno como capability de autorização.

| Fase | Código/resultado esperado |
| --- | --- |
| Config factory / opções da chamada | TENANT_CONFIG_INVALID ou CONTEXT_CONFIG_INVALID conforme API; sem rede |
| Factory duplicada mesma identidade Sql | POSTGRES_JS_SQL_ALREADY_CLAIMED síncrono; nenhuma construção Drizzle/close/end |
| Gate root / shutdown | POSTGRES_JS_BUSY/QUARANTINING/FAULTED/CLOSED conforme§6; nenhuma aquisição SQL |
| Missing/denied/invalid resolução | Códigos existentes TENANT_ACCESS_REQUIRED/DENIED/RESOLUTION_INVALID; CONTEXT_ACCESS_REQUIRED/DENIED/AUTHORIZATION_FAILED/RESOLUTION_INVALID/REQUIRED_MISSING/EMPTY_DENIED; acquire0 |
| Reentry/ancestry encerrada | TENANT_TRANSACTION_REENTRY / TENANT_SCOPE_CLOSED |
| Acquire/BEGIN/SET TRANSACTION | Razão driver preservada; work0; BEGIN ACK individual opaco |
| Preflight sujo | TENANT_SESSION_CONTEXT_PRESENT; work0; quarentena/close autorizado§6 |
| Preflight/setter ACK malformado/valor divergente | TENANT_TRANSACTION_COMMAND_UNCONFIRMED; work0 |
| Query SQL/work throw inclusive undefined | Razão original presente, não teste por truthiness; falha capturada não pode permitir sucesso falso |
| Child concorrente/incompleto/limite | TENANT_TRANSACTION_BUSY/INCOMPLETE/LIMIT; rollback wrapper usa TENANT_TRANSACTION_ROLLBACK |
| COMMIT/ROLLBACK/disconnect | Razão nativa; outcome desconhecido conservado como limite, nunca “rollback confirmado” por falta de ACK |
| Cancel/query/queue/connect timeout | Driver code original, sem normalizar para sucesso/retry; sem AbortSignal API nova. Não usar cancel como selective destroy |
| Cleanup falhou além do primário | AggregateError, primário primeiro; sem causa extra inventada ou duplicada por Object.is |

Nenhum novo código no core/errors congelado. Padrão de agregação:
primário capturado de setup/work; falhas de integridade callback/frame/SQL;
settlement driver ainda não representado; descarte/drain/cleanup. Razão única
preserva identidade; múltiplas razões distintas AggregateError fixo
`Tenant transaction lifecycle failed.`. Registrar presença de erro com wrapper,
inclusive undefined. Falha de observação de integridade é falha, não hook best
effort. Não reutilizar o observer público B5 para decidir commit. A implementação
deve preservar primário se rollback interno do driver o substituir; capturar
primário antes de sair do callback e reconciliar settlement posterior.

Não expor raw reasons/SQL/params/DSN/principal/tenant em telemetria/log automático.
Errors devolvidos à aplicação continuam opacos, não labels livres. Driver SQL
erro swallowed deve rejeitar conforme mecanismo nativo e oracle próprio. Child
callback error com rollback savepoint bem-sucedido, capturado pelo parent, pode
permitir continuidade; erro de recuperação/integridade não pode ser neutralizado.

## 8. Distribuição e deltas compartilhados futuros

Somente integrador único, após story admitir snapshot novo; QA023 já foi
comunicada como encerrada PASS/cleanup, não nova evidência024:

1. `packages/tenancy/package.json`: adicionar literal
   `"./postgres-js":{"types":"./dist/postgres-js/index.d.ts","import":"./dist/postgres-js/index.js"}`;
   peer postgres4.1.0 + optionaltrue; optionaltrue para pg/@typespg mantendo
   versões8.23.1. Não adicionar runtime dependency postgres nem require/CJS build.
   Dev postgres4.1.0 já existe. Drizzle peer obrigatório preservado; files/bin/root2
   e helpers020/022 sem mudança.
2. Lock raiz atualizado serialmente com metadata exata, sem upgrade de pins.
   Sem novo workspace/package; sem scripts de install/postinstall automáticos.
3. Descriptor independente `tests/support/supported-subpaths.ts`: sexta entrada
   literal, targets acima, três runtime nomes§3, bare deps permitidas somente
   `drizzle-orm`, `postgres`, node builtins; jamais pg/@typespg/Nest nessa closure
   JS **ou** d.ts. Root/context closures continuam vazias de drivers.
4. `installed-consumer.ts`/package-content/validators/scripts devem receber casos
   e fatos novos delimitados, não aprender allowlists do manifest candidato ou
   aceitar opcionais presentes genericamente. Preservar packAuthority/receipts,
   snapshots globais, guards, checksums e emissão condicionada.
5. Lanes físicas: core-only sem postgres/pg/@typespg/Nest; lane pg/Nest/exemplo
   sem postgres; nova lane postgres-js-esm com postgres4.1.0/DrizzleRC.5 e sem
   pg/@typespg/Nest. Medir inventário físico inclusive aninhados e resolução dos
   sandboxes; ausência não é inferida do lock ou apenas MODULE_NOT_FOUND.
   O novo cenário core-only sem pg é **mudança de contrato testada**, não claim
   herdado022. Outros peers opcionais continuam ausentes onde aplicável.
6. CJS: tipos nativos B3 já medidos não autorizam runtime CJS da biblioteca. Manter
   somente exports import/types e negativos require/subpath privado. Nenhum
   `require` condition ou dual package surge por conveniência.
7. Novo candidato global exige receipts/snapshot próprios; não copiar R6 ou023.
   Mesmo tgz novo nas lanes admitidas. ALL01 futuro serializa composições; não
   criar runner/matrizALL01 nesta missão ou atribuir QA conjunta ao adapter.

## 9. Matriz nominal e oracles futuros

Mínimo PJ-D source **e** instalado, legacy/context, prepare true/false onde
pertinente. Casos não exigem cross-product inútil; cada resultado enumera suas
variantes e cobertura concreta. B3 é retido como viabilidade, não executado de novo
sob outro nome. Provas abaixo são do **novo adapter** e artefato, não repetição B3.

| IDs nominais | Ação/negativo e oracle exigidos |
| --- | --- |
| PJ04-TYPE | Inferência R/K/T/RowList/CRUD/relations/placeholder, NotAny; wrong-column/insert/result/profile/scalar-array/readonly e callback sync; ReservedSql/TransactionSql/Pool e NodePgDatabase incompatíveis; ownership omitido/boolean/literal errado recusados; shutdown Promise<void>/error-code union; sem $client/transaction nativos expostos tipadamente |
| PJ04-CAPTURE | Mutação durante authorizer await não altera snapshot; getters/extras/symbols recusados sem invocação; authorizer método bound; main15–17 budgets e optional/empty preservados |
| PJ04-AUTH | Missing/spoof/denied/invalid/empty antes de acquire; authorizer deferred segura efeito; reentry/late-closed; reautorização recurso→DB+igualdade antes de query; counters causais |
| PJ04-SETUP | Preflight de todas GUCs inclusive omitted; resíduo de sessão real; primeiro/segundo/último setter falho; ACK RowList errado/valor divergente com controle focal de teste; callback0, dados oracle intactos; descarte conforme ownership aceito |
| PJ04-DATA | Role real sem superuser/BYPASSRLS, owner segregado e RLS/FORCE/grants; A/B/A CRUD/raw, cross writes recusadas; backend/setup/work iguais e dataset oracle independente |
| PJ04-PREPARE | Builders e placeholders nativos, ambos preparemodes, nomes/catalog causal, rollback/reuse/reconnect; sem alegar eviction ou pooler não medido |
| PJ04-NESTED | Dois níveis seriais, child rollback e parent válido, BUSY paralelo, parent getter com child, child não awaited/erro tardio, catch rollback sentinel; transitive drain sem COMMIT prematuro |
| PJ04-PRIMARY | callback throw/reject/undefined inclusive sentinel capturado, SQL swallowed, erro rollback/cleanup concorrente; identidade/ordem dos reasons e nenhum sucesso falso/unhandled rejection; child recovery rejeitado com reason diferente tainta root |
| PJ04-FAULT | Disconnect durante work/setup, COMMIT deferred-error, timeout/cancel nativo e rollback fault quando injetável por mecanismo público; outcome dados por oracle, pool exclusivo fechado por close+stats0 antes de novo begin, outro Sql/tenant preservado; sem alegar reset seletivo |
| PJ04-UNKNOWN | Janela COMMIT lost-ACK com sincronização owned e oracle committed/rolled-back/unknown; se não alcançada, registrar NOT_MEASURED e devolver aceite do limite, nunca PASS artificial |
| PJ04-OWN | Mesma identidade Sql duplicada legacy/context/mesmo modo/pós-shutdown/pós-fault/pós-factory-failure rejeitada; claims independentes em Sqls distintos; stats não fresh/ownership inválido antes de Drizzle; Sql.close count1 por fault, end0 pelo adapter; sucesso close0; tombstone persiste |
| PJ04-GATE | Owner A pausado antes do settlement e na janela release→close: operação B autoriza, falha BUSY/QUARANTINING sem begin; native promise rejeita por disconnect enquanto callback A continua, callback drain segura gate; post-close snapshot0 permite nova operação reautorizada com PID novo; falha close/stat leva FAULTED terminal sem novo begin |
| PJ04-CONCURRENT | Mesmo Sql fail-fast serial por barreiras determinísticas, sem Promise FIFO ou retry; dois Sqls exclusivos distintos com A/B sobrepostos, falhaA não fecha SqlB nem mistura seus dados; não anunciar concorrência no mesmo pool |
| PJ04-SHUTDOWN | ready→closed idempotente sem close/end; chamada dentro de work rejeita BUSY sem deadlock; quarantining/faulted rejeitam sem await global; authorizer deferred que resolve depois de shutdown recebe CLOSED/acquire0; owner shutdown→end separado; detached handle limite declarado |
| PJ04-SEMANTICS | Quatro OIDs alterados só pela construção Drizzle, snapshots de entradas dos proxies, raw e schema codecs, prepared/raw comparáveis; sem restaurar maps do consumidor |
| PJ04-PACK | Três nomes runtime, oito tipos mais tipo da classe, targets/closures exatos, root2, imports privados/wildcard/require negados, opcionalidade física e recipe020/022 por lane; mesmo tgz e flags strict |
| PJ04-CLEANUP | Await callbacks/drain; adapter close-on-fault separado de shutdown saudável e consumer end; stats públicas e oracle de sessões, grupos/processos/container/rede/scratch ausentes inclusive interrupção do runner; erro/resíduo bloqueia; cleanup não confirmado nunca vira sucesso apesar de end posterior do dono |
| PJ04-PG-SENTINEL | Lane pg instalada no mesmo candidato, legacy/context, prepared023 pertinente e Nest baseline preservado; ausência física postgres, sem alteração executor congelado |

Não prometer revogar query/builder/prepared retidos ou cancelar promises arbitrárias.
Não adicionar batch/pipeline (06), novos formatos de relações (07), objetos SQL
(08), PgBouncer (02/03), HTTP/Nest postgres.js (05), search/cache/transports/OTel.
As superfícies herdadas Pick não equivalem a garantias para objetos SQL adicionais.

## 10. Allowlist futura fechada do recorte e ordem de execução

**Nenhum arquivo desta lista está autorizado para edição nesta missão.** A lista
é input fechado para SM/PO no recorte exclusivo/fail-fast§6; necessidade de outro
path exige reconciliação explícita antes de editar, não expansão por conveniência.

- Novos `packages/tenancy/src/postgres-js/{index,contracts,capture,executor,transaction,ownership,errors}.ts`.
  Sem copiar/modificar executor pg; capture exporta helpers somente privadamente.
  ownership é o único escritor do WeakMap/state/gate; recebe ports privados
  concretamente tipados close/stats para contraprovas unitárias de cleanup, não
  fake Sql/Pool nem monkeypatch do driver. errors tem classe/messages locais.
- Novos `packages/tenancy/tests/postgres-js-adapter.test.ts`,
  `postgres-js-adapter.types.ts`, `postgres-js-adapter.integration.ts`,
  `postgres-js-ownership.test.ts`, `tests/support/postgres-js-adapter-cases.ts`
  e `postgres-js-adapter-installed.ts`.
  Reutilizar harness/oracles existing; não alterar probes B3 ou test helpers pg.
- Novo `fixtures/consumers/postgres-js-esm/{package.json,tsconfig.json,src/main.ts}`;
  lock materializado exclusivamente no sandbox owned pelo runner existente.
  **Reconciliação G024-DEP-01, coordenador:** permitir nessa fixture somente
  `mysql2@3.24.6` em devDependencies, mesmo pin já autorizado/instalado na base,
  como auxiliar das arestas de declarations RC.5. Não é novo adapter/driver
  suportado, dependência runtime/peer MySQL do pacote ou conexão MySQL. O validator
  deve conferir essa identidade explicitamente; não prometer ausência física de
  mysql2 nessa fixture. Root/core-only e outras lanes conservam seus contratos de
  ausência. Sem novo patch/pin/relaxamento ou resolução emprestada do workspace.
- Compartilhados, **único escritor integrador**: `package.json`, `package-lock.json`,
  `packages/tenancy/package.json`, `packages/tenancy/scripts/run-tests.mjs`,
  `scripts/run-consumer.mjs`, `tests/support/installed-consumer.ts`,
  `tests/support/supported-subpaths.ts`, `tests/installed-consumer.integration.ts`,
  `tests/package-content.test.ts`, `fixtures/consumers/core-only/src/main.ts`.
  `scripts/` e `tests/` abreviados neste bullet pertencem a `packages/tenancy/`.
  **Reconciliação G024-ALLOW-01 pelo coordenador, antes de código:** incluir também
  `packages/tenancy/scripts/compile-checked.mjs` somente para admitir no literal
  existente o sexto export exato `/postgres-js` aprovado em §3, sem alterar guards
  private/bin ou permitir wildcard/require/exports desconhecidos. Incluir
  `packages/tenancy/scripts/checked-tooling.test.mjs` para contraprovas independentes
  desse literal (ausente/target incorreto/extra/wildcard/require). Não é novo desenho
  de pipeline nem permissão de bypass; o PO identificou a omissão por leitura do
  guard atual:249–257. Demais limites e writer único permanecem.
  Runner: nova lane nominal postgres-js-adapter, scripts root/workspace somente
  encaminham supervisão existente. Qualquer necessidade de outro shared file é
  reconciliação antes de editar, não autorização implícita.
- **Emenda focal F024-R1-02 (§12), futura implementação test-only:** novos
  `packages/tenancy/tests/support/postgres-js-wire-witness.ts` e
  `packages/tenancy/tests/postgres-js-protocol.test.ts`. Alterações restritas aos
  casos/integração/materialização/schema/contraprovas em
  `packages/tenancy/tests/support/postgres-js-adapter-cases.ts`,
  `packages/tenancy/tests/postgres-js-adapter.integration.ts`,
  `packages/tenancy/tests/support/postgres-js-adapter-installed.ts`,
  `packages/tenancy/tests/support/installed-consumer.ts`,
  `packages/tenancy/tests/installed-consumer.integration.ts` e
  `packages/tenancy/tests/package-content.test.ts`.
  Essa emenda **não** autoriza editar produção, core21, harness PostgreSQL,
  manifests/locks, deps, configurações/flags, guards de emissão ou negativos de
  tipos existentes. Nenhum parser é distribuído no tgz. Outros paths de §10
  continuam histórico da implementação anterior, não permissão para ampliá-la
  nesta remediação. Nesta missão Architect somente ADR0015 e este design mudam.
- Docs de implementação posteriores, README/architecture/security/compatibility,
  story/QA/ledger serão enumerados na story por seus autores. Coordenador é único
  escritor de ledger/status. Não criar agora arquivos QA/story/execução.

Ordem: decisão exclusiva recebida/contrato revisto → consulta postgres4.1.0 do
coordenador via grounded-docs reutilizada e native source confrontado → SM/PO
AC/allowlist/DAG → Dev adapter em paths novos (somente após admissão) → integrador serializa
metadata/fixtures/validators → freeze novo → QA única por código/snapshot. Gates
lint/typecheck/test/tooling/build e lanes pertinentes pelos runners atuais, uma
vez por mudança de código; retenção020/022 por impacto, sem B3 replay. Não inventar
argv de lane ainda não implementada nem gerar recibos nesta missão.

## 11. Registro de execução e parada

Execução1 Architect: fechar desenho X02-04 antes de código; leituras/grep/glob/git
status e hashes read-only; patch de dois docs novos. Parada inicial por blocker
causal F024-OWN-01, sem descartar/reclassificar provas B3.

Execução2 Architect: **novo motivo — decisão humana posterior** por Sql dedicado
exclusivo com close-on-fault. Não é retrabalho de prompt/falha própria. Emenda só
dos mesmos dois documentos; leitura de README/declarations/runtime instalados.
Parada atual: contrato **GO_CONDITIONAL** fechado e revisável por SM/PO, sem blocker
causal novo encontrado por leitura. Gates/runtime/casos§9 pendentes de execução
na implementação; não transformar desenho em prova ou suporte. Nenhum recurso
runtime criado; cleanup não aplicável; nenhum teste/compiler/probe executado.
QA023 independente PASS/cleanup comunicado, evidência não modificada/reivindicada.

Falhas próprias de navegação: `.ai-memory.toml` local e `/Users/satanare/RTK.md`
ausentes; não são findings do produto, não causaram runtime replay. Nenhuma
delegação ou retrabalho de prompt. Memória consultada: **sim**, briefing/handoffs
read-only e query, sobretudo resumo do coordenador e fechamento022 reaproveitados;
não consumir handoff de outra frente nem registrar rotina como memória durável.

Bibliotecas consultadas por fontes locais: postgres4.1.0 e Drizzle1.0.0-rc.5
(declaration PATCHED022); config/types/scopes sem compilação. Na execução1 não
houve consulta nova postgres via grounded-docs. Na execução2 foi reaproveitada a
**consulta atual do coordenador via grounded-docs**, URL versionada
`https://raw.githubusercontent.com/porsager/postgres/v4.1.0/README.md`, cobrindo
transactions autoscope/rollback, cancel/querytimeouts e teardown/reserve. README
local§Teardown, typesSql.close/end e runtime begin/release/close foram confrontados
com essa evidência. Não alegar chamada própria MCP ou medição adicional. Consultas
pg/Drizzle/PostgreSQL anteriores não foram usadas como substituto de docs postgres.

## 12. Emenda F024-R1-02 — witness TCP causal test-only

### 12.1 Estado, finding e precedência

**GO_CONDITIONAL do mecanismo de teste**, implementação/medição/QA ainda pendentes.
Motivo novo: finding **F024-R1-02** da leitura integral de
`docs/qa/024-postgres-js-adapter-review-r1.md`. R1 é FAIL, parou em lint native1,
sem runtime/tipos/instalados024 executados; AC08/09 têm lacuna e AC10 era
NOT_MEASURED. Nenhum desses fatos é reescrito. F01 foi comunicado como remediado
estaticamente pelo Dev, não foi validado por esta missão. Não existe PASS024 novo.

§12 prevalece para remediação **test-only** de AC08/09/10: procurar a janela agora
tem mecanismo fechado, com prova causal obrigatória; não basta aceitar NOT_MEASURED
ou trocar literal em relatório. Sql exclusivo/ownership/core21/B3/pins continuam
inalterados; não requer novo waiver, novo driver ou aceite repetido de ownership.

Separar três afirmações: (a) ACK não exposto pela API pública permanece
`individualLifecycleAcks: 'NOT_EXPOSED'`; (b) witness privado pode observar/reter
CommandComplete real do servidor, sem entregá-lo ao caller; (c) oracle pode
estabelecer outcome no servidor de **uma execução específica**, enquanto a API
continua rejeitando sem garantia de rollback ou flag pública unknown. Isso não
cria requisito de API de ACK nem promete observabilidade individual de todos os
BEGIN/SAVEPOINT/RELEASE. Sem prova dos casos abaixo, F02 não recebe fechamento
integral. Avaliação de aceite pertence à QA independente, não ao autor do desenho.

### 12.2 Fontes e fronteira de segurança

Reutilizada a consulta **atual do coordenador via grounded-docs**, PostgreSQL18:
`https://www.postgresql.org/docs/18/protocol-message-formats.html` e
`https://www.postgresql.org/docs/18/protocol-flow.html`. Resultado lido, inclusive
trechos CommandComplete/ReadyForQuery/Simple Query, no arquivo read-only
`/Users/satanare/.local/share/opencode/tool-output/tool_1b98b8ad2001TXglkFQjn0ajLp`.
PostgreSQL18.6 real será identificado **na execução futura**, não medido agora.
README postgres4.1.0 versionado e Node net docs já consultados pelo coordenador
na tarefa são reaproveitados; runtime postgres4.1.0 e lifecycle adapter foram
confrontados por leitura. Não introduzir API interna de driver/protocolo privado.

Witness aceita somente endereço numérico loopback/porta de `PrivateEndpoint`
owned já validado pelo harness, sem DSN/env/host arbitrário/DNS. Recebe apenas
host/port, **não** user/password. Listener `127.0.0.1:0`, destino fixo verificado,
clientes fixture com `ssl:false`, max1 e uso exclusivo pelo adapter. Sem SSLRequest,
TLS, GSS, pooler ou endpoint externo nesta lane. Não inspecionar frontend/startup,
auth/password, BackendKeyData, row payload ou SQL. Frontend→backend é pipe opaco
com backpressure. Backend→frontend lê somente framing e classifica payload C
contra os dois literais fechados `COMMIT\0`/`ROLLBACK\0`; outros payloads são
copiados sem interpretar/reter/logar. Nada de dumps, hex, hashes de payloads reais,
captura de credenciais, reconstrução de SQL ou alteração/forja de ACK/ReadyForQuery.

O tráfego local contém credenciais porque sslfalse é deliberado da fixture;
buffers transitórios do forwarding não são evidência persistente. Não imprimir
buffers/endpoint/config nem erro bruto de socket/driver em relatórios; somente
metadados allowlisted e mensagens fixas. Contraprovas de bytes usam dados sintéticos.
Cada proxy só pode destruir seus sockets/pairs registrados; sem pg_terminate_backend,
kill genérico, mudança de grants/roles, SECURITY DEFINER ou SQL de negócio novo.

### 12.3 Parser, gate de bytes e budgets exatos

Backend normal tem `Byte1 tag + Int32BE length`, length inclui seus quatro bytes,
não inclui tag; mínimo4. EOF parcial, length<4/negativo/fora do bound, overflow ou
violação de buffer falha **o teste**, destrói somente pair owned e não emite prova
medida. Não interpretar resposta untagged de SSL: esse modo é proibido.

- State machine incremental: `header(5 bytes) → opaque-payload` ou
  `candidate-C → held`; bytes podem chegar um a um ou múltiplos frames no chunk.
  Para não-C, forwarding por partes após validar header, sem alocar frame inteiro.
  Para C, **não encaminhar nem tag nem length** até reunir payload completo e
  decidir se é alvo. Payload C aceita um único cstring final sem NUL interno;
  classificar somente por igualdade binária com os dois literais. C não alvo é
  encaminhado byte-idêntico, sem transformar em string livre ou emitir seu tag.
- Armar uma vez por caso/pair e tag esperado. Depois de receber C alvo completo,
  nunca escrever qualquer byte dele no frontend; evento `frame-held` só após isso.
  Reter também todo suffix já coalescido, inclusive ReadyForQuery Z, e pausar
  backend imediatamente. Nenhuma escrita concorrente via `.pipe()` pode contornar
  esse gate na direção backend→frontend. Descarta target+suffix apenas no drop;
  não há release de ACK em cenário de fault.
- `COMMIT\0`: length11, frame total12; `ROLLBACK\0`: length13, total14. Z possui
  length5 e statusI/T/E segundo docs, mas o witness **não decodifica status Z**;
  preserva seus bytes ou os retém como suffix. Não usar status Z como oracle de
  persistência, nem exigir que Z chegue para reconhecer C completo.
- Máximo de frame total: **1MiB**; máximo payload C: **64 bytes**. Contador de
  frames backend ≤**4096 por pair**; excesso falha fechado no teste. Buffer/queue
  de aplicação ≤**256KiB por direção por pair** (header/candidate/held/suffix e
  escritas pendentes somados); máximo2 pairs simultâneos,4 aceitos por witness.
  São limites da fixture, não suporte de produção para grandes rows/COPY.
- Write retorna false ⇒ pausar origem até drain; não montar fila ilimitada.
  Hold/backpressure/error/EOF/close devem ter listeners de settlement únicos,
  remoção idempotente e observers de rejeição. Chunk/suffix maior que budget pode
  ser recusado sem cópia extra, nunca ignorado para continuar contando PASS.
- Quatro cenários sequenciais, **um listener por cenário**. Por cenário deadline
  total **12000ms**, dentro dele hold≤**4000ms**, cada consulta oracle≤**2000ms**,
  gate negativo≤**1000ms**, encerramento owned≤**4000ms**. Timers são watchdogs
  de falha, não sincronização de sucesso; sempre cancelados no cleanup. Worker
  instalado conserva limite existente120000ms, sem ampliar supervisor/guard.
- Roots novos dos cenários: connect/queue timeout3s, query timeout20s;
  statement_timeout4000ms/lock_timeout2000ms no victim; oracle usa timeout de
  statement1500ms/lock500ms. Esses valores locais só evitam cancel automático
  antes do fault causal; não mudam config da biblioteca ou casos antigos.
  Um watchdog estourado aborta cenário e dispara cleanup, nunca conta como ACK loss.

### 12.4 Topologia, dados e oracles independentes

Usar fixture `alpine186` PostgreSQL18.6 existente com schema/policies/grants reais
`context_fixture.organizations`, PK `(organization_id,id)` e UNIQUE value existentes.
Role fixture_app efetiva sem superuser/BYPASSRLS, owner segregado/RLS/FORCE já
checados. Nenhum DDL novo. TenantsA/B fixos e autorização fixture existente.

São **cinco Sql pools novos**: quatro victims exclusivos (um por cenário) e um
oracle direto compartilhado serialmente. Oracle não atravessa proxy, não usa o
adapter ou helper SQL de produção: transações públicas Sql.begin próprias com
LOCAL do tenantA fixo autorizado pela fixture. Não recebe callback SQL arbitrário
nem segredo extra/admin. Pool oracle não é emprestado ao adapter. Factories victim
recebem Sql novo sem warmup, como exige ownership. Roots novos entram no inventário
existente; mantidos os19 roots anteriores, total criado/fechado esperado **24**,
validado nominalmente, não aprendido do próprio resultado.

Markers fechados (não logar rows): A/id904101/value`pj04-wire-commit`,
A/id904102/value`pj04-wire-root-error`, A/id904103/value`pj04-wire-root-undefined`,
A/id904104/value`pj04-wire-child-error`. Antes de cada cenário, oracle confirma
count0 no respectivo PK e baseline conhecida. Insert victim é simples, sem
upsert/idempotency que esconda replay. Expected é literal independente do retorno
do adapter. Oracle lê apenas PK/value exatos e compara count/valor esperado.

Nos cenários ROLLBACK, SELECT count0 **sozinho não prova rollback** (MVCC ocultaria
insert ainda não committed). Após C retido, oracle também tenta INSERT do mesmo
PK com value distinto `pj04-wire-oracle-probe`, dentro de transação que é
obrigatoriamente rolled back por sentinel próprio. INSERT deve concluir sem
conflito/lock timeout; verificar count0 após seu rollback. Isso é contraprova de
lock/efeito residual do marker, não regra presumida sem medição. Falha não autoriza
trocar por simples ausência. Root rollback prova abandono da tx; child rollback
prova recuperação do subescopo, sem afirmar que o parent já terminou.

Commit marker é removido depois do fault/reuse via oracle direto com LOCALA e
DELETE do PK/value literal, confirmando uma linha e baseline restaurada. Para os
outros três markers, confirmar ausência e não apagar dado inesperado silenciosamente.
Baseline/oracleContext antes/depois continuam obrigatórios. Se cenário falhar,
restauração fechada do único commit marker owned é tentada; divergências ficam
como falha e container descartável é limpo pelo harness, sem alteração em banco externo.

### 12.5 Sequência causal e casos nominais obrigatórios

Em cada cenário obter oldPid pela API SQL protegida após setup; controller exige
exatamente um pair live e vincula seu id local ao sinal do callback desse victim.
Não selecionar destino por SQL/password ou por “último socket”. Não armar oracle,
reconnect futuro ou par de outro teste. Root callback espera INSERT awaited antes
de armar; armar ocorre antes de retornar/lançar. Registrar observer de settlement
da chamada pública antes de aguardar qualquer sinal. Eventos têm seq crescente
próprio e dados sanitizados; não usar timestamp/sleep como única causalidade.

| ID fechado | Ação, oracle durante hold e resultado exigido |
| --- | --- |
| `PJ04-WIRE-COMMIT-LOST-ACK` | RootA insere904101, armaCOMMIT, retorna. C/COMMIT completo retido com0 bytes encaminhados. Oracle independente vê count1/value esperado **antes do drop**. API ainda pending; outra rootB rejeita BUSY sem entrar em callback. Drop pair; chamadaA rejeita (não supor código driver), stats0/close-on-fault; servidor committed, caller sem ACK ⇒ resultado API commit-unknown. Não inventar flag pública unknown |
| `PJ04-WIRE-ROOT-ROLLBACK-ERROR` | RootA insere904102, armaROLLBACK, lança objeto Error sentinel. C/ROLLBACK retido; oracle count0 + INSERT mesmoPK/rollback confirma efeito abandonado. API pending; rootB rejeita QUARANTINING. Drop; AggregateError primário Object.is sentinel, secundário driver real distinto, sem sucesso falso; stats0/reuse |
| `PJ04-WIRE-ROOT-ROLLBACK-UNDEFINED` | Mesmo mecanismo com904103 e throw undefined. Presença do primário precisa sobreviver: AggregateError.errors[0] é undefined e existe; secundário distinto presente. Não converter ausência de reason em ausência de erro. Não descartar esse caso sem finding concreto |
| `PJ04-WIRE-CHILD-RECOVERY` | RootA aguarda child serial; child insere904104, armaROLLBACK e lança Error sentinel. Primeiro C/ROLLBACK real é do recovery child, pois parent ainda aguarda child e não recebeu seu resultado. Oracle count0+INSERT mesmoPK/rollback; parent/child promises pending. Gate rootB rejeita BUSY enquanto só recuperação child está pendente. Drop faz recovery nativo rejeitar com razão diferente; parent captura child original e tenta retornar sucesso. Root **deve rejeitar** com primário sentinel primeiro e secundário distinto, close/stats0; child catch não neutraliza taint. Não contar apenas rollback root como prova AC08 de recovery child |

`frame-held → oracle-confirmed → gate-denied → pair-drop` é ordem obrigatória.
Durante hold confirmar publicSettled=false no sinal, após await oracle e após
await negativa de gate. A ausência do C inteiro no canal de saída impede causalmente
seu ACK de chegar; flag pending não é uma medição por sleep. Gate negativo é outra
chamada do lado de fora da ancestry do work (não confundir com REENTRY).

Destruir **somente o pair armado**, ambos sockets owned, sem erro artificial
passado ao driver e sem matar listener. Guardar rejeição natural produzida pelo
driver; para rollback ler secundário da AggregateError pública, conservar sua
referência no processo e verificar Object.is/ordem/dedup, não reconstruir Error
a partir de texto. Não presumir SQLSTATE fixo. O helper não injeta razão sintética
na aggregate do adapter: seu erro de transporte de controle pertence só ao teste.

Após rejeição/drain, client.stats todas0 **antes** de explicitamente reutilizar;
gate agora aceita nova operaçãoB com PID diferente e dados/GUCsB esperados, sem
markerA. Callback antigo executou1 vez; nenhum pair de reconnect adicional antes
da chamada nova (accepted1 antes,2 depois do reuse), sem retry automático. Verificar
sentinela de outro Sql/tenant não afetada conforme corpus já existente.
Shutdown victim → end owned → listener/pairs ausentes; oracle restaura baseline.

Root ROLLBACK perdido e child recovery são causalidades distintas; o terceiro
tipo é **necessário** porque AC08 exige child reason diferente. Não adicionar
experimento redundante sem nova pergunta causal. Este conjunto mede uma janela
determinística COMMIT-executado/ACK-não-entregue e ACK-loss em recovery, não todas
as janelas de rede, durabilidade/failover ou outcome geral do sistema.

Aresta estática a verificar, **não finding runtime novo nem permissão de fix**:
`src/postgres-js/transaction.ts:133–137` conserva primary child depois da rejeição
nativa; `:154` pode taintar primeiro pelo race lease.closed, enquanto `:106–113`
e `:158–161` elegem primary root. O cenário child deve verificar que essa ordem
não promove erro externo à frente do sentinel já lançado. Não afrouxar o assert
para aceitar qualquer ordem. Se falhar, entregar causalidade/brutos ao coordenador
para reabertura focal do runtime por finding; os paths de produção continuam fora
da allowlist desta remediação test-only.

### 12.6 Materialização source/installed e schema não autoaprovador

Novo helper privado exporta funções de teste `createBackendFrameGate` (sem rede,
buffers sintéticos) e `createPostgresJsWireWitness` (Node net, gate injetado
explicitamente). Nada em src/package exports. Passar factory privada tipada como
quarto argumento de `postgresJsAdapterCases`; integração source fornece funções
locais reais. Para instalado, `postgresJsInstalledProgram024()` materializa ambas
as funções no worker owned existente (toString com dependências lexicais explícitas;
imports node:net dinâmicos internos), passa a mesma factory ao corpo serializado.
Nenhum checkout alias, deep import do pacote, arquivo secreto ou novo instalador.
Hash do helper e programa gerado integra o índice de evidência/snapshot novo;
QA confere os bytes usados, não trata string toString como prova de identidade.

Port privado mínimo do witness: factory async recebe somente
`{host:'127.0.0.1',port:number}` do destino owned e a factory do frame gate; retorna
`{port:number, arm(target:'COMMIT'|'ROLLBACK'): HeldTarget,
snapshot(): WireSnapshot, close(): Promise<void>}`. `HeldTarget` possui
`pairId:number`, `held:Promise<{frameBytes:number,targetForwardedBytes:0,
heldSuffixBytes:number}>` e `drop():Promise<void>`. Arm é síncrono, exige exatamente
um pair live, recusa segundo arm/closed e não armazena SQL ou credenciais; held
rejeita em EOF/deadline/falha em vez de ficar pendente para sempre. Drop de teste
exige target held e fecha só esse pair; close de cleanup pode interromper qualquer
fase e é idempotente. Snapshot só contém accepted/live pairs, frames/bytes/buffers
contados e estado do listener, nunca bytes/payload/endpoint. Unidades exercitam o
frame gate por ports tipados de forward/backpressure/event/fail com buffers
sintéticos; não simulam Sql/ORM. Constantes/budgets são internos fixos, sem opção
de injetar um parser/runtime alternativo no produto. O port existe só nos testes.

Contrato futuro de resultado adiciona **somente** `protocolWitnesses` às keys
atuais de `postgresJsAdapterCases`, mantendo facts/cleanup/resources. Literal
`lostAck` passa a **`COMMIT_ACK_LOSS_MEASURED` somente depois de todos asserts reais**;
`individualLifecycleAcks` continua `NOT_EXPOSED`. `protocolWitnesses` é array de
quatro entradas, ordem igual à tabela§12.5, sem duplicatas/extras/entry desconhecida.
Cada entrada tem **exatamente** estas keys e checks independentes:

- `id` literal da tabela; `targetTag` COMMIT no primeiro, ROLLBACK nos outros;
  `frameBytes`12/14 respectivamente; `targetForwardedBytes:0`;
  `heldSuffixBytes` inteiro0..262144 (Z pode não ter chegado, não inventar byte).
- `pairId` positivo local; `oldPid`,`newPid` positivos distintos;
  `publicPendingAtHold:true`, `gateDeniedBeforeDrop:true`, `pairDropCount:1`.
- `oracleBeforeCount:0`, `oracleHeldCount`1 noCOMMIT/0 demais,
  `oracleAfterRestoreCount:0`; `conflictProbe` literal `NOT_APPLICABLE` noCOMMIT,
  `INSERT_ROLLED_BACK` nos demais, somente após consulta/probe efetivo.
- `serverOutcome` literal `COMMITTED`/`ROOT_ROLLED_BACK`/`CHILD_ROLLED_BACK`
  conforme caso; `apiOutcome` `REJECTED_COMMIT_UNKNOWN` noCOMMIT e
  `REJECTED_PRIMARY_AND_SECONDARY` nos demais; `publicFulfilledCount:0`.
- `primaryIdentity` `NOT_APPLICABLE`/`ERROR_PRESERVED`/`UNDEFINED_PRESERVED`/
  `ERROR_PRESERVED`; `secondaryDistinct`false noCOMMIT (não há work-primary), true
  demais; `secondaryCount`0 noCOMMIT, inteiro≥1 demais. Contagem é de razões
  distintas adicionais ao primário conhecido, não de strings de mensagem.
- `rootCallbackCount:1`, `pairsBeforeExplicitReuse:1`,
  `pairsAfterExplicitReuse:2`; `statsAfterFault` objeto com exatamente
  connections/opening/idle/leased/waiting todos0;
  `nextTenantClean:true`, `baselineRestored:true`, `witnessClosed:true`.
- `events` array literal nesta ordem: `armed`, `frame-held`, `oracle-confirmed`,
  `gate-denied`, `pair-dropped`, `api-rejected`, `stats-zero`, `next-tenant-clean`,
  `baseline-restored`, `witness-closed`. Eventos são emitidos nas ações/asserts
  reais, não array preenchido antes de executar cenário. Seq local preservada no
  bruto saneado; array final mantém a ordem causal sem payload privado.

Validator em `postgres-js-adapter-installed.ts` e schema independente de
`installed-consumer.integration.ts` exigem esses literais por caso, shapes exatos,
24 resources criados/fechados com ordinais únicos, mesmos hashes de artifact e
processos instalados novos. Se helper/validator discordarem, falha de
instrumentação; não rerodar produto quando brutos bastarem. Preservar todos os
14 negativos instalados existentes e casos021/022/023; nenhum literal `PASS` ou
`MEASURED` solto é aceito como prova. Relatórios R1 com19 roots/NOT_MEASURED
continuam históricos; não são promovidos por novo decoder.

### 12.7 Contraprovas, cleanup e entrega futura

Unit cases em `postgres-js-protocol.test.ts` sem sockets: header/payload1byte,
split em cada fronteira de C, vários frames no chunk, C+Z coalescidos e separados,
prefixo arbitrário preservado; targetC bytes0 sempre (incluindo tag/length),
suffix não escapa, C não alvo passa byte-idêntico, arm no pair errado/duplo recusa;
length0..3/negativo/>1MiB, C>64, cstring inválido, EOF parcial, buffer/frames excedidos,
backpressure/drain e cancelamento/close idempotentes. Payload opaco sintético
contendo bytes `COMMIT\0` **não** deve disparar evento fora de C.

Contraprovas de relatório em `package-content.test.ts`: wire witnesses ausentes,
inventado lostAckPASS, ids trocados/duplicados,0→1 byte target encaminhado,
oracleCOMMIT count0, rollback sem conflictProbe, events fora de ordem,
primaryundefined perdido/secondary ausente, stats nãozero, resources ainda19,
cleanupfalse e fonte/artefato emprestados. Fixtures sintéticas de schema são
rotuladas como tais, nunca resultados runtime. Positivo novo tem os quatro casos
fechados; não aprender expectativas do candidato para fazê-lo passar.

Em finally de cada cenário tentar independentemente: desarmar/descartar buffers,
destruir pairs próprios e aguardar close, drenar promises/children observadas,
shutdown/end só dos victims owned quando aplicável, restore fechado do marker
commit, encerrar listener e verificar listening=false/registry sockets vazio.
No finally externo end oracle e todos roots (incluindo24 inventariados), verificar
stats0/sessões e fixture/container/network/grupos/scratches ausentes pelos guards
existentes. Cancelar timers e remover listeners. Não lançar dentro de finally:
primário presente inclusive undefined primeiro, cleanup secundário dedup depois,
decisão de throw **fora** do finally, como exige F01. Watchdog não permite declarar
cleanup completo se callback/grupo ainda vive; supervisor existente faz teardown
owned, resíduo permanece falha. Nunca limpar recurso por prefixo desconhecido.

Próximos reports por seus responsáveis, **não escritos nesta missão**:
coordenador atualiza `docs/stories/024-postgres-js-adapter.md` AC08/09/10 e
`docs/implementation/024-postgres-js-adapter-delivery.md` com inputs/casos/limites
reais; QA nova escreve `docs/qa/024-postgres-js-adapter-review-r2.md` e evidência
owned em `docs/qa/evidence/024-postgres-js-adapter/r2/`. R1/evidênciaR1/014/022/023
intocados. Snapshot/receipt/tgz novos e mesmo artefato instalado, uma QA por
código corrigido; nenhuma medição reaproveitada por renomeação.

Critério de aceite: unit contraprovas + quatro cenários **source e instalado**
com pacote físico novo, frames reais PG18.6 reconhecidos, oracle/asserts/causalidade
e cleanup demonstrados; gates comuns/negativos e restante AC024 continuam exigidos.
Falha em produzir o target real, pending/oracle/primary/secondary/drain/reuse ou
cleanup torna o caso FAIL/INCONCLUSIVE e mantém finding aberto. Não há autorização
de tratar NOT_MEASURED como PASS nem alegar todas janelas lost-ACK cobertas.

Execução3 Architect: motivo **finding F024-R1-02**, não retrabalho de prompt.
Leitura integralR1, fontes atuais/schema e docs protocolo consultadas pelo
coordenador; emenda só destes dois docs. Memória consultada: sim, contexto anterior
reaproveitado; sem consumo de handoff/escrita de memória. Nenhum código/runtime,
compiler/test/probe, socket/listener/conexão/SQL/network criado nesta execução.
Parada: mecanismo fechado **GO_CONDITIONAL**, pronto para Dev e QA futura, não
aprovação QA nem fechamento da story/finding.
Uma tentativa de patch sem contexto correspondente foi recusada sem escrita;
**falha própria** de edição, corrigida documentalmente, sem replay de produto.
