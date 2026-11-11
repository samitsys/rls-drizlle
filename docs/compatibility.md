# Compatibilidade — alvos e evidências

Atualizado em 07/11/2026. **Nenhuma release distribuída possui suporte geral comprovado.**
Executor Drizzle/pg, integração Nest e CLI mínimo estão implementados e receberam
QA delimitado no repositório. A014 validou o candidato local experimental instalado,
incluindo a evolução contextual015–017, pelo mesmo tgz no consumidor e no exemplo.
As evidências abaixo separam implementação integrada, pacote instalado e snapshots
históricos upstream; não se deve confundir seus alcances.

## Evidência vigente do produto

**Candidato024, sem gates executados por esta autoria:** manifest agora inclui
`postgres@4.1.0` peer opcional e pg/@typespg8.23.1 opcionais; DrizzleRC.5 obrigatório.
Alvos Node26.13.0/TS7.0.2 permanecem, não suporte comprovado. Template novo
`postgres-js-esm` fixa postgres4.1.0, DrizzleRC.5 e mysql2@3.24.6 **dev-only** pelo
G024-DEP-01, sem pg/@typespg/Nest. mysql2 não é runtime/peer do pacote nem adapter.
O consumer foi ampliado para recipe022→020 e PJ04-INSTALLED; pg/Nest/exemplo
mantêm ausência de postgres, core-only ausência de ambos drivers/pg types/Nest.
Esses contratos estão autorados, não medidos. QA deve produzir artifact novo;
receipts022/023 não aprovam024. [Entrega](implementation/024-postgres-js-adapter-delivery.md).

**Core022 concluído no recorte local experimental:** Node26.13.0/TS7.0.2/Nest12.3.3 e pins existentes
preservados. **Na evidência022**, `postgres@4.1.0` era dev/probe, não peer/adapter público.
DrizzleRC.5 recebeu opt-in separado de duas declarations `postgres-js/session`
(`Sql | TransactionSql`), sem JS/CJS/maps ou flags alterados;020 segue intacto.
Provas focais ESM/CJS native0 e18 negativos; PostgreSQL18.6 real nos modos prepare
true/false com cleanup. CJS aqui é só grafo de tipos, não `require` da biblioteca.
`execute()` usa statement sem nome; prepare global false impediu nomes no wire.
ACK transacional opaco/lost-ACK não medido.
[QA R6](qa/022-shared-core-review-r6.md): composto PASS delimitado, cinco gates0,
29 tooling/2187 units, consumer81/81 +example75/75 pelo mesmo tgz físico novo,
SQL/HTTP R5 retidos por impacto. Runtime root2/context3/Drizzle2/Nest3/CLI1,
closures JS/d.ts e opcionais fisicamente ausentes na core-only; Drizzle/pg
então obrigatórios continuavam fisicamente presentes. Consumidores sem postgres mediram
022 PRISTINE/NOT_REQUIRED; workspace dev/probe possui020+022 PATCHED. Não é suporte
geral, X02 completo ou publicação. [Entrega/freeze](implementation/022-shared-core-delivery.md).

**Correção de tipos020 concluída:** o
[ADR0013](decisions/0013-drizzle-rc5-exact-optional-types-patch.md) autoriza o patch
explícito dos oito typings RC.5, sem alterar runtime ou relaxar flags.
[QA020 R2](qa/020-drizzle-rc5-types-patch-review-r2.md) comprovou G3/G5 e
checker/emitter **PATCHED/CLEAN/native0**,21/21 tooling,1049 units e152 instalados,
64 X01/quatro faults, negativos16+23+11 intactos. Mesmo novo tgz
`8af16728e05e94d9fadfec56bf61e3b3fa900c4c47dafdaf429779d59ae33620` nos dois modos.
Sem fallback ao waiver. Receita explícita após install/ci; resultado restrito ao
ambiente medido, não upstream original, CJS da biblioteca ou suporte geral.
Contagens/exits R8/014 abaixo não reclassificados.
[Aplicação e limites](implementation/020-types-patch-delivery.md).

**CLI X01/story021 (antes019):** [QA R8](qa/019-cli-expansion-x01-review-r8.md), **PASS local experimental**.
Mesmos pins;1047 units R8 e doctor162/162/PG X0153/53 reutilizados da R4. Mesmo fresh
tgz `9bb79db53155b8befdde6af56760fd05e4a8ec7977848ac7a327c37b11379291`,
71 membros/70 outputs/bin0755, instalado em consumidor e exemplo externos:
152/152 PASS agregados, incluindo64 X01 e quatro faults de protocolo, zero
FAIL/BLOCKED/NOT_RUN. Entries/wrappers EXPERIMENTAL_READY_FOR_QA/native0 e
checagem independente de emissões concluída. Native typecheck1/exatos quatro
TS2420 e emissão condicionada1/2 preservados; sem TSC strict PASS, novo waiver,
suporte geral ou release. [Entrega019](implementation/019-cli-expansion-delivery.md).
As linhas014 abaixo permanecem evidências históricas próprias, não resultados X01.

| Recorte | Versões/resultado observado | Limite |
| --- | --- | --- |
| Executor011 | Drizzle `1.0.0-rc.5`, pg/types8.23.1, PostgreSQL18.6; SQL21, handoff2, dez cenários nativos e quatro perfis de disponibilidade/sinais | QA-B delimitado; não pacote instalado, cancelamento SQL ou sandbox hostil |
| Nest012 | Nest12.3.3; DI29, HTTP26; última suíte integrada530/530 e lint0 | Freeze012 aceito, não código014 novo nem suporte a outros majors |
| Tipos020 PATCHED | Node26.13.0, TS7.0.2, DrizzleRC.5 com receita ADR0013; workspace/G5 checker/emitter0, zero diagnósticos; mysql2 dev3.24.6 | Compilação estrita limpa somente no recorte corrigido medido; strict/EOPTtrue, skipLibCheck:false, noEmitOnError:true |
| Tipos baseline014/R8 sem patch | Mesmos pins; native1 com quatro TS2420 exatos, emissão condicionada native2 | Histórico ADR0010 experimental preservado, não reclassificado PASS |
| CLI instalado |12 casos por lane, inventoryV1/V2, doctor, drift e SIGINT após startup/native5 | Não implica cancelamento SQL, auditoria SQL universal ou compatibilidade fora do subset |
| Distribuição014 |988/988,lint/build0,58 outputs/bin0755; consumer45+exemplo43=88/88 PASS; core-onlytypes/build/smoke0; negativos23+11 | QA-D experimental com notas; publicação e revisão jurídica não aprovadas |
| Complemento017 externo | PostgreSQL18.6/Node26.13.0,16/16 casos/18 oracles, quatro faults nativos/ACK second-last, cleanup completo | Mesmo tgz08d0; role restrita; não suporte universal |
| Snippet literal README | TS7.0.2/Nest12.3.3/DrizzleRC.5 instalados; zero locais/inesperados, native1/exatos quatro TS2420 | strict/EOPT/skipLibCheck:false; sem execução da demo ou SQL ilustrativo; não TSC PASS |

Fontes atuais: [QA-B011](qa/011-pg-owned-availability-signals-validation.md),
[story011](stories/011-tenant-sql-executor.md),
[gates012](qa/012-integrated-gate-fixes-review.md),
[QA-C012](qa/012-integrated-nest-review.md),
[CLI013](qa/013-cli-final-review.md) e
[story014](stories/014-local-package-candidate.md),
[QA PATH014](qa/014-path-bootstrap-validation.md) e
[QA pós-metadata](qa/014-post-metadata-validation.md),
[QA emenda](qa/014-template-provenance-validation.md) e
[G5 histórico](qa/014-fresh-pack-proof-validation.md).
Evidência vigente: [QA final014](qa/014-cli-final-validation.md), JSON SHA256
`c44870e1fc3be483d4bb6ce9b7cdd3bbcb44fd27a91333ebc1f2faa2077fa788`.
Tgz SHA256 `08d00b5ad3a87d2e36f14ab374677f21dd169f1233849e60cec41536d0efecf2`;
Node26.13.0/npm11.20.0/TS7.0.2/Nest12.3.3/pg8.23.1/PG18.6,
Drizzle1.0.0-rc.5/mysql2 dev3.24.6. Workers CLOSED/native0 e cleanup owned completos;
quatro audits distintos0, sem alegação jurídica ou ausência universal de vulnerabilidades.
O [fechamento conjunto](qa/001-015-017-closure-review.md) reconciliou015–017 e
validou o snippet literal contra o mesmo pacote instalado, sem repetir gates
integrados, build/pack ou PostgreSQL. [QA externa r2](qa/017-external-postgres-validation-r2.md).

A fixture aceita011 utilizou Docker29.6.1 e imagem PostgreSQL18.6 linux/arm64,
digest `sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.
Isso não estabelece suporte a outras imagens/builds/arquiteturas ou PgBouncer.

## PgBouncer — integração real da lib de tenancy (story030/X02-09)

**10/11/2026.** `createTenantDatabase` (API pública real, não SQL cru) foi
executado através de PgBouncer1.26.1 nos dois modos de pooling (`session`
pool_mode, `transaction` pool_mode), contra PostgreSQL18.6 real com RLS
ativo. Perfil `text` apenas; os perfis uuid/override já foram cobertos
separadamente pela lib (Postgres direto, `sql-executor.integration.ts`) e
pelo comportamento do bouncer isolado (stories025/026). Confirmado por
execução real, duas rodadas idênticas, zero resíduo Docker:

- Isolamento A/B/A/B via transações reais da lib através de conexão
  reutilizada pelo pooler, sem vazamento de `set_config` residual entre
  leases, em ambos os modos.
- Escrita cross-tenant rejeitada pela policy RLS (SQLSTATE `42501`) através
  da API gerenciada da lib, não apenas via SQL cru.
- CRUD próprio do tenant (insert/select/delete) funciona ponta a ponta pela
  lib através do pooler.

**Limites explícitos:** não cobre perfis uuid/override através do pooler,
matriz de sinais (já validada separadamente para o pooler em025/026), Nest,
cache, filas ou qualquer transporte fora de SQL direto. Não é aprovação de
deploy em produção — GO_CONDITIONAL do ADR0016 continua sem aprovação formal
dessa etapa. [Story030](stories/030-pgbouncer-tenancy-runtime.md).

## Batch e pipeline (story032/X02-06)

**10/11/2026.** Drizzle ORM não tem `db.batch()` para `pg`/`postgres-js`
(drivers TCP) — confirmado por issue oficial do drizzle-team (#3828): o
protocolo extended-query do Postgres não suporta o padrão que a API `batch`
exigiria. `db.batch()` existe apenas para drivers HTTP (Neon HTTP, D1), que
este pacote não usa.

**O que foi provado real contra PostgreSQL + RLS, ambos os drivers:**

- Pipelining implícito (`Promise.all` de múltiplas queries via `tx.db`,
  nunca aguardadas sequencialmente, dentro de uma transação gerenciada já
  existente — `createTenantDatabase`/`createPostgresJsTenantDatabase`)
  preserva isolamento de tenant e roda inteiramente na mesma
  conexão/transação (confirmado por `pg_backend_pid()` idêntico nas queries
  do grupo).
- `pg@8.23.1` com `pipeline: true` no `Pool`; `postgres@4.1.0` pipelina
  automaticamente (sem flag) para queries não aguardadas uma a uma.
- Falha parcial dentro do grupo (uma query rejeitada por policy RLS,
  SQLSTATE `42501`) aborta a transação inteira — nenhuma linha da query
  "bem-sucedida" ao lado dela é commitada; uma transação seguinte vê o
  mesmo baseline, sem vazamento.

**Explicitamente não suportado, por não ter superfície de acesso:**
`sql.batch()` nativo do `postgres.js` e `pipeline: true` do `pg` fora do
padrão `Promise.all` através de `tx.db` — a lib de tenancy só expõe o query
builder Drizzle dentro de uma transação gerenciada, nunca o client/`sql`
bruto do driver, então essas APIs nomeadas não são alcançáveis pelo
consumidor. Nenhuma API nova foi criada para contornar isso (sem motor de
batch genérico, sem invenção de API).

[Story032](stories/032-batch-pipeline.md).

## Query shapes relacionais adicionais (story033/X02-07)

**11/11/2026.** Além de `findMany`+`with` (relação 1:N), `innerJoin` e CTE
via SQL cru (já provados anteriormente), confirmado real contra
PostgreSQL18.6 + RLS, com dataset A/B conhecido e sem vazamento de filtro
entre tenants: CTE nativo do Drizzle (`$with`/`.with()`), `$count`,
`groupBy`+`having` (agregação), window function (`row_number() over
(...)`, cast explícito para `int` necessário — `pg` retorna `bigint` como
string), `union`/`unionAll` de duas queries tenant-scoped, subquery
correlacionada (`exists`). Perfil `text`, driver `pg`. Não cobre semântica
de nested-write estilo Prisma (não prometida) nem ORM wrapper/rewrite.
[Story033](stories/033-relational-query-shapes.md).

## Adapter BullMQ (story035/X03-02)

**11/11/2026.** `withTenantAuthorization` (`src/transport/bullmq.ts`), sobre
o contrato `TenantTransportAdapter`/`deliverWithAuthorization` já existente
(story028), validado real contra BullMQ6.7.4 + ioredis6.0.0 (peer opcionais)
+ Redis real (harness027, `redis:8.2-alpine`) + PostgreSQL+RLS real. Confirma:
job sem contexto é rejeitado fail-closed antes de qualquer trabalho; job com
principal revogado é negado; uma revogação entre duas tentativas reais do
BullMQ (retry genuíno, não simulado) reautoriza do zero na segunda
tentativa — a negação ocorre **antes** do processor rodar de novo; o handler
autorizado executa uma transação RLS real via `createTenantDatabase`.
Mecanismo genérico de exactly-once/idempotência continua deliberadamente
fora de escopo (ADR0018, decisão1) — é política do BullMQ/aplicação, não
desta lib. [Story035](stories/035-bullmq-adapter.md).

## Adapter Bull classic (story036/X03-03)

**11/11/2026.** `withTenantAuthorization` (`src/transport/bull-classic.ts`),
adapter SEPARADO do BullMQ (pacote distinto `bull@4.16.5`, API distinta,
cliente Redis interno próprio), sobre o mesmo contrato genérico
(story028). Validado real contra Bull classic + Redis real (harness027) +
PostgreSQL+RLS real: job sem contexto rejeitado fail-closed; revogação
entre duas tentativas reais do Bull classic (retry genuíno) reautoriza do
zero antes do processor rodar de novo; handler autorizado executa
transação RLS real. Achado real do processo: `bull@4.16.5` trazia
`uuid@8.3.2` aninhado (conflito com `uuid@11.1.1` da raiz), cujo bin era um
symlink que o guard de segurança `type-diagnostics.mjs` rejeita
incondicionalmente — resolvido com `overrides` no `package.json` raiz +
`npm dedupe`, eliminando também a mesma vulnerabilidade moderada real
(reportada 2x pelo `npm audit` — uma vez por `uuid`, uma vez por `bull` que
a herda — não alcançável pelo uso real do `bull`, que só chama `uuid.v4()`,
mas presente na cópia desatualizada). Confirmado por QA independente, que
reproduziu o bloqueio revertendo e restaurando a correção.
[Story036](stories/036-bull-classic-adapter.md).

## Adapter Kafka (story037/X03-04)

**11/11/2026.** `withTenantAuthorization` (`src/transport/kafka.ts`), sobre
o contrato028, validado real contra `kafkajs@2.2.4` (peer opcional, zero
dependências runtime) + Kafka real single-node KRaft (combined mode, sem
Zookeeper, `apache/kafka:4.3.1`, novo harness `kafka-harness.ts`) +
PostgreSQL+RLS real. Contexto de tenant carregado em um **header** de
mensagem (`x-tenant-access`), não embutido no value — diferente das filas
(BullMQ/Bull). Confirma: mensagem sem header rejeitada fail-closed;
mensagem com principal revogado negada; duas mensagens sequenciais no
mesmo tópico — revogação entre elas nega a segunda sem afetar o
processamento já concluído da primeira, provando reautorização
independente por mensagem (sem cache de claim entre mensagens do stream);
handler autorizado executa transação RLS real. Achado de design: o
`KAFKA_ADVERTISED_LISTENERS` precisa ser conhecido **antes** do container
iniciar (diferente de Postgres/Redis, cuja porta efêmera é descoberta
depois) — resolvido alocando uma porta livre do host antes do `container
create`. Escopo desta rodada: `eachMessage` (não `eachBatch`), sem
múltiplos brokers/partições/SASL. [Story037](stories/037-kafka-adapter.md).

## Adapter NATS/JetStream (story038/X03)

**11/11/2026.** `withTenantAuthorization` (`src/transport/nats.ts`), sobre
o contrato028, validado real contra `@nats-io/jetstream@3.4.0` +
`@nats-io/nats-core@3.4.0` + `@nats-io/transport-node@3.4.0` (sucessores
mantidos do pacote `nats`, que está **deprecated** upstream) + NATS/JetStream
real single-node (`nats:2.15.2-alpine3.22`, novo harness `nats-harness.ts`)
+ PostgreSQL+RLS real. Contexto de tenant em header de mensagem
(`x-tenant-access`), igual ao Kafka. Diferente do Kafka, JetStream tem
redelivery real por mensagem (ack/nak/ack_wait): uma mensagem nunca
confirmada pelo handler é reentregue pelo próprio servidor, passando pelo
mesmo wrapper de novo com autorização fresca — confirma fail-closed sem
header, nega principal revogado, e prova reautorização via redelivery
**real** do JetStream (não simulada): handler lança erro deliberado sem
ack na 1ª entrega, servidor reentrega após `ack_wait`, 2ª entrega é negada
antes do processor rodar de novo.

**Achado de tipos, aceito como é por decisão explícita do usuário:**
`@nats-io/nats-core@3.4.0` tem um bug real de tipos nos próprios `.d.ts`
(`MsgImpl`/`NatsConnectionImpl` retornam `X | undefined` para
`headers`/`info`, mas as interfaces `Msg`/`NatsConnection` que implementam
declaram essas propriedades sem `| undefined` explícito) — sob
`exactOptionalPropertyTypes:true` + `skipLibCheck:false`, isso é um
TS2420 real, disparado por **qualquer** import nomeado do pacote (confirmado
isolado). Fora do multiconjunto fechado do waiver G3 (que é só para
`drizzle-orm@rc5`); não patchado. Solução: `src/transport/nats.ts` e o
teste de integração nunca importam estaticamente desses dois pacotes —
descrevem só o formato estrutural mínimo usado localmente, e carregam os
pacotes reais via `await import()` com um especificador **alargado**
(`string`, não literal), que impede o TypeScript de resolver estaticamente
o grafo de declaração quebrado (confirmado empírico: `npm run typecheck`
fica `CLEAN`, zero diagnóstico, sem waiver). [Story038](stories/038-nats-jetstream-adapter.md).

## Adapter gRPC unary (story039/X03-05)

**11/11/2026.** `withTenantAuthorization` (`src/transport/grpc.ts`), sobre
o contrato028, validado real contra `@grpc/grpc-js@1.14.7` (peer opcional)
+ `@grpc/proto-loader@0.8.1` (dev-only) + um Server/Client gRPC real (TCP
loopback, sem Docker próprio) + PostgreSQL+RLS real (reaproveita
`postgres-harness.ts`). Contexto em metadata (`x-tenant-access`). Confirma:
chamada sem metadata rejeitada fail-closed (`UNAUTHENTICATED`); chamada
negada rejeitada (`PERMISSION_DENIED`); chamadas concorrentes com tenants
diferentes não se misturam; revogação entre duas chamadas sequenciais nega
a segunda; deadline/cancelamento nativo do gRPC propaga corretamente
(`DEADLINE_EXCEEDED`) sem exceção não tratada no wrapper. Diferente de
`@nats-io/nats-core` (story038), `@grpc/grpc-js` não tem bug de
`exactOptionalPropertyTypes` — import estático normal, typecheck limpo sem
isolamento especial. [Story039](stories/039-grpc-unary-adapter.md).

## Política obrigatória

**Precedência nova restrita:** [ADR0013](decisions/0013-drizzle-rc5-exact-optional-types-patch.md)
substitui somente a proibição do patch autorizado. Instalação upstream sem receita
aplicada continua distinta de instalação corrigida; install/ci requer reaplicação
explícita. Não alegar suporte global a partir de uma compilação local limpa.

**Admissão anterior preservada:** [ADR0010](decisions/0010-mysql2-and-undefined-type-admission.md)
substitui o conjunto de sete após instalar mysql2, admitindo somente quatro TS2420
exatos. Instalação e runtime PostgreSQL foram validados, não compilação estrita limpa.
Não se autoriza MySQL runtime, outro pin ou relaxar EOPT/strict/skipLibCheck:false.

**Política histórica preservada da árvore principal:** o
[ADR0009 de G5](decisions/0009-g5-exact-seven-experimental-waiver.md) aceita somente
as sete tuplas exatas Drizzle nos consumidores014 para avanço experimental,
preservando native1/2, sem TSC/G5 PASS. As referências a ausência de waiver nos
snapshots históricos abaixo descrevem suas execuções, não revogam essa decisão.
Não amplia automaticamente o alcance dos aceites ou a evidência para015–017.

**Drizzle `1.0.0-rc.5` exato** é o alvo de desenvolvimento e integração autorizado
pelo usuário: “siga com o 1.0.0-rc.5 atualize a doc do projeto”. Não é somente spike,
stable ou compatibilidade aprovada. O [ADR 0004](decisions/0004-drizzle-rc5-target.md)
substitui pontualmente a exigência anterior de latest estável Drizzle e o limite
probe-only de 006; seus relatórios/snapshots e ADRs 0002/0003 permanecem históricos.

NestJS continua **latest estável**, observado em **12.3.3** no registry de 006 em
04/11/2026; reconferir em futura atualização. Node **26.13.0**, TypeScript rigoroso,
**`strict: true` e `skipLibCheck: false`** permanecem obrigatórios. Não usar ranges
ou dist-tags flutuantes para selecionar o ORM. Outra RC/beta/estável exige decisão
explícita e nova validação; avaliar releases estáveis, sem suporte presumido.
Nenhum peer range comprova suporte. A regra está em [`AGENTS.md`](../AGENTS.md).

## Contexto015–017 e conciliação da worktree

| Recorte | Evidência anterior ao merge | Limite |
| --- | --- | --- |
| Runtime/Nest contextual | Q8:698/698 units, build condicionado, SQL CONTEXT015 em quatro fixtures/14 markers e HTTP legado/contextual | PASS_SCOPED_RUNTIME015, não G4 integral ou pacote instalado |
| Doctor contextual | Q7:450/450 units e63/63 testes PG,37 casos legados+24 V2+2 pais, Alpine/Debian18.6 exatos | PASS_SCOPED_DOCTOR_CAPTURED; trace integral e cancelamento conectado continuam limitados |
| Freeze015–017 antes da conciliação | QA14:962/962, lint0, typecheck nativo1/exatas7/zero locais, build condicionado58 outputs/nomaps/bin0755 | Não é TSC PASS nem validação da composição com mudanças posteriores da main |
| Mesclagem local M4 |972/972, lint0/zero warnings, typecheck nativo1/exatas7/zero locais, build condicionado58 outputs/nomaps/bin0755 | PASS_SCOPED_LOCAL_MERGE, sem commit; não reexecutou G5, instalação, PG ou implementação experimental |
| Pacote instalado017 | QA14:core-only TYPES0/BUILD0/smoke0; Nest native1/exatamente sete Drizzle, zero TS7016 | Não houve emissão/runtime Nest,23+11 negativos instalados, CLI2 ou exemplo nessa execução |
| InventoryV2/allOf | Parser2–16; matcher inicial2/3 ordenados e folhas nas lanes capturadas | Fora do subset continua unsupported, não auditoria SQL universal |

Fontes: [Q8](qa/015-context-suite-fixes-review.md),
[Q7](qa/016-doctor-golden-fixes-review.md),
[QA14](qa/017-context-consumer-types-report-review.md) e
[reconciliação](implementation/017-worktree-reconciliation.md).
Validação posterior: [M4](qa/017-worktree-merge-fix-review.md), receipt SHA-256
`77948b7ab0aceaceaa02821c0cf0413279f76b64b1860892b0817dc2b3697ebf`.
Preservados [ADR0009 contextual](decisions/0009-typed-rls-context.md) e
[ADR0009 G5](decisions/0009-g5-exact-seven-experimental-waiver.md), preexistentes
com numeração coincidente; nenhum snapshot foi reescrito para simular novo suporte.
Os17 cenários I-CONTEXT não cobriam a falha instalada do segundo/último setter;
a QA externa r2 supriu essa lacuna com quatro faults no mesmo digest. Não há
publicação, compatibilidade estrita geral ou aprovação de runtime herdada do waiver.

## Alvo atual e diagnóstico histórico RC006/009

**Política histórica da execução009 / [ADR0007](decisions/0007-g3-four-ts2420-waiver.md), depois substituída pontualmente pelo ADR0010:**
aceite humano **“Aceitar quatro TS2420”** acrescentou quatro tuplas exatas aos três
TS2307 do histórico006 abaixo. G3: waiver parcial de sete; demais verificações
PENDING e obrigatórias. Checker integrado009, Node26.13.0/TS7.0.2 e flags da base:
exit1, sete upstream/zero locais. Isso não é compilação aprovada nem dispensa G4/G5.
Instalação RC.5/pg/types8.23.1 realizada em009A. Integração011/012 foi validada
posteriormente no recorte acima; a distribuição instalada ainda estava pendente
nesse snapshot, não no estado vigente014/r2.

O [relatório 006](implementation/006-drizzle-rc5-validation.md), §§2–4, registra
`latest=0.45.4` e `rc=1.0.0-rc.5`; o dist-tag `rc5` aponta para versão diferente e
não é o pin. Não houve nova consulta ao registry nesta atualização documental.

**Snapshot006 — waiver então parcial dos três TS2307, posteriormente ampliado pelo ADR0007.**
Aceitação humana “considero como aceitavel, remova o bloqueio”, registrada no
[ADR 0005](decisions/0005-g3-known-types-waiver.md): somente as três tuplas exatas
path/posição/código/mensagem de 006 no pin RC.5 deixam de impedir o avanço integrado.
Não é PASS, correção técnica ou suporte; novos diagnósticos/locais diferentes
bloqueiam normalmente. Os mínimos root/adapter/driver e consumidores `adapted-v2`
de 006 continuam historicamente FAIL, exit 1, **três TS2307 upstream / zero locais**:

| Declaração upstream | Módulo não encontrado |
| --- | --- |
| `singlestore/driver.d.ts:8:47` | `mysql2` |
| `singlestore/driver.d.ts:9:60` | `mysql2/promise` |
| `singlestore/session.d.ts:9:79` | `mysql2/promise` |

O grafo pg-only alcança essas declarações transitivamente. Não se autoriza instalar
mysql2/outro driver, patch, shim, supressão, downgrade ou `skipLibCheck` para ocultar
a falha. Futuro type gate deve separar os três diagnósticos aceitos e o **exit
nativo não zero**, sem afirmar que tsc passou. Biblioteca integrada e consumidor,
inferência/negativos, engines e build/exports continuam por validar. **G4/G5 sem
waiver.** Instalação/ci normais passaram somente
no sandbox 006; imports e geração de SQL passaram sem DB. Não aprovam compilação,
RLS, SQL executado, HTTP, distribuição ou suporte, nem aprovam G3 integral/G4/G5.

RQB v2 muda relações/factory/generics: `defineRelations`, config `relations`,
`NodePgDatabase<TRelations>` e `NodePgTransaction<TRelations>`, com
`TRelations extends AnyRelations`. As propostas compile-only de 006 não são API
aprovada do pacote. O core independente permanece sem ORM/peers; instalação do pin
exato e configuração executável pertencem à futura story de implementação.

## Matriz histórica — Etapa 2 / Drizzle 0.45.4

A tabela registra os probes da Etapa 2, anteriores à fundação. Testes próprios da
story 002 e seus gates estão em `docs/implementation/evidence/002-*`; não substituem
nenhuma lane de integração ORM/HTTP ou tarball desta matriz.

| Componente | Alvo concreto | Evidência observada | Estado do produto |
| --- | --- | --- | --- |
| Node.js | **26.13.0** obrigatório | Processos dos probes executaram darwin/arm64 com caminho absoluto. | Sem biblioteca executada. |
| npm | 11.20.0 do runtime | Installs engine-strict em sandboxes com configs/cache próprios; scripts ignorados. | Não equivale a instalação normal do produto. |
| NestJS common/core/testing/platform-express | **12.3.3**, últimas estáveis reconferidas | ESM TS7/TS6, DI, metadata, app context, TestingModule e Express init/close; CJS bridge delimitado também passou. | Sem E2E HTTP ou módulo de tenancy. |
| Drizzle ORM | **0.45.4**, última estável reconferida | Runtime/SQL e 22 casos PostgreSQL upstream passaram; consumidor strict pg-only falha em 70 diagnósticos upstream. | **Compatibilidade estrita bloqueada — STACK-B1/G3**. |
| Drizzle Kit | **0.31.11**, última estável reconferida | Registry consultado; não executado nesta etapa. Etapa 1 possui export offline delimitado. | Tooling não validado para o produto. |
| Driver `pg` / `@types/pg` | **8.23.1** | Runtime transacional PostgreSQL com pg; typings consumidos no probe strict, que falha no graph Drizzle. | Candidato inicial, não suporte declarado. |
| TypeScript | **7.0.2** latest | Strict/skipLibCheck=false: 70 diagnósticos upstream no conjunto Drizzle. | Compilador candidato; G3 bloqueado. |
| Segundo compilador | 6.0.3 diagnóstico | Reproduziu os mesmos 70; não é downgrade adotado como solução. | Não anunciado como faixa suportada. |
| PostgreSQL | **18.6** | Container novo, role runtime real, policies, TEXT, CRUD/raw/relações/prepared/savepoints/pool/timeout nos probes. | Lane inicial proposta; não testes do produto. |
| Outras versões PostgreSQL / PgBouncer | Não selecionadas para suporte inicial | Nenhuma execução Drizzle nesta etapa. | Não suportadas por evidência atual. |
| Postgres.js e drivers serverless/HTTP | Não selecionados | P8 registrou falha adicional Postgres.js4; não reexecutado nesta etapa. | Sem promessa de adapter universal. |
| Outros runtimes/OS/arquiteturas | Não selecionados | Nenhuma lane nesta etapa. | Sem suporte presumido por import/build local. |

Nessa baseline, zero diagnósticos locais da fixture, inferências preservadas e
controles negativos esperados não apagaram os 70 diagnósticos upstream. São
comparação histórica, não o gate primário atual nem desaparecimento do problema.
`skipLibCheck`, ambient shims, instalação
de bancos não relacionados ou patches de `node_modules` não são solução adotada.

## Formato de distribuição proposto

Um grafo ESM, NodeNext, imports `.js`, declarations e peers externos. Nenhum segundo
build CommonJS inicial. O bridge `require(ESM)` do Nest em Node26 foi observado,
mas não estabelece suporte CommonJS da futura biblioteca. O probe também mostrou
classes Drizzle com identidades distintas entre seus entrypoints ESM/CJS.

Somente o artefato real empacotado poderá comprovar exports, declarations, imports
opcionais, instalação sem source/workspace e funcionamento no consumidor. Nest10/11
e formatos herdados da referência não entram automaticamente na matriz do alvo.

## Checklist histórico de desbloqueio e atualização

Este checklist registra a sequência proposta antes de011/012. Seu status vigente
é o da matriz do produto no início desta página e das stories; não reabre etapas
já aceitas nem limita o waiver atual a três tuplas. Distribuição/G5 permanecem
pendentes e não herdam aceite dos gates integrados.

1. Aplicar somente o waiver exato do ADR 0005 no alvo RC autorizado, mantendo a
   falha nativa visível; não exigir correção desses mesmos três para iniciar a
   implementação integrada em story própria. Os 70 erros da 0.45.4 não estão aceitos.
   Demais falhas bloqueiam normalmente. Outra versão/estratégia exige decisão
   explícita; aceitação de risco não fornece solução técnica.
2. Reconfirmar Nest latest estável e metadata do pin Drizzle; repetir fixtures
   mínima/completa e biblioteca integrada com strict e skipLibCheck=false,
   mantendo controles negativos. Novas estáveis Drizzle entram em avaliação,
   não substituem automaticamente o alvo nem recebem suporte presumido.
3. Validar build/pack e instalação normal do mesmo tarball em consumidor limpo.
4. Executar gates de isolamento e Nest E2E da biblioteca pela role runtime efetiva.
5. Só então registrar versões como **testadas/suportadas**, com data, comandos,
   resultados e limites. Uma nova release de dependência reinicia a avaliação;
   não há promessa antecipada de todos os futuros majors.

STACK-B1 fica parcialmente excepcionado somente para os três diagnósticos aceitos;
isso permite avançar implementação, não atravessar G3 integral como se aprovado
nem liberar release. Demais verificações G3 continuam PENDING e obrigatórias.
Não foi aberta issue upstream, PR, publicação ou alteração remota nesta etapa.

## Fontes reproduzíveis

- [Relatório de stack](planning/stack-validation.md), registry/locks, versões e
  diagnósticos integrais; inclui atualização da metadata canônica do callback.
- [Prova PostgreSQL](planning/postgres-feasibility.md), runner, fixture e 22 resultados.
- [Estratégia de verificação](planning/verification-strategy.md), gates G3–G6.
- [Arquitetura](architecture.md), decisões e limites do contrato proposto.
- [ADR 0004](decisions/0004-drizzle-rc5-target.md) e [006](implementation/006-drizzle-rc5-validation.md),
  com índices de [registry](implementation/006-evidence-index.md#registry),
  [fixtures/documentação preservada](implementation/006-evidence-index.md#fixtures) e
  [diagnósticos](implementation/006-evidence-index.md#diagnosticos). Os JSONs integrais
  são brutos locais não versionados; hashes e proveniência estão no índice.
