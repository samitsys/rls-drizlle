# ADR 0018 — Revalidação temporal em transportes assíncronos e harness Redis descartável

## Status

Proposto por `@architect`, 09/11/2026. **Decisão de desenho, não aprovação de
implementação.** Nenhum código, dependência, gate ou recurso foi executado para
este ADR.

**GO do usuário — 09/11/2026:** desenho aprovado. `@sm` abre
[story 027](../stories/027-redis-disposable-harness.md) (harness Redis) e
[story 028](../stories/028-transport-authorization-contract.md) (contrato
`TenantTransportAdapter`/`deliverWithAuthorization`), ambas Draft, nenhuma
dependente da outra. GO autoriza preparação documental das stories, não
implementação, DB, Docker ou dependência nova — isso exige validação PO e
despacho próprios por story.

**Fechamento — 09/11/2026:** ambas Done. Story 020: harness Redis real,
Docker Desktop 29.6.1, imagem `redis:8.2-alpine`/digest
`sha256:fe9daae3…2a81c041`, dois runs sobrepostos e três negativos
(setup-failure/SIGINT/SIGTERM), zero resíduo confirmado por QA independente.
Story 021: `TenantTransportAdapter` (métodos opcionais) + `deliverWithAuthorization`
reusando `TenantAuthorizer` existente, validado por mutation test real do
contrato. Suite combinada: 1106/1106 PASS, lint/build exit0. Nenhum adapter
real de transporte (Kafka/Bull/gRPC) foi implementado — permanece fora de
escopo, exigindo nova demanda e story própria.

## Contexto

Dois itens de X03/X04 (`docs/planning/scope-and-sequencing.md`) foram demandados
explicitamente pelo usuário em 09/11/2026 ("inicie por temporal e redis"), o que
satisfaz a barreira "Demanda e aceite" exigida por esse plano para desbloquear
X03/X04. Pré-requisitos U03/U05/U08/U09 (X03) e U03/U08 (X04) já estão cobertos
pelas stories 009–019, todas Done.

Os dois itens vêm da auditoria da referência `nestjs-tenancy`
([docs/research/05-recommended-improvements.md#p4-m7](../research/05-recommended-improvements.md),
linhas 672–703), e **não são pedidos de feature genérica** — são gaps
específicos identificados na referência, com decisão explicitamente marcada
como pendente de `@po/@architect` (M7) e `@architect/@devops` (M8).

## Decisão 1 — P4-M7: sem mecanismo genérico de entrega/idempotência

**Problema:** transportes assíncronos (Kafka/Bull/gRPC, ainda não implementados
nesta biblioteca) podem entregar a mesma mensagem mais de uma vez (retry,
replay, dead-letter) ou processá-la depois que a autorização original do
principal foi revogada. Uma idempotency key sem namespace de tenant pode colidir
entre tenants diferentes com a mesma business key.

**Decisão:** **deferir** qualquer mecanismo genérico de exactly-once/retry
automático — concordando com a recomendação já registrada na pesquisa. Em vez
de inventar um novo conceito de autorização por transporte, a reautorização
**reusa o `TenantAuthorizer` público existente**
(`packages/tenancy/src/contracts.ts:10-12`): o mesmo `authorize(access):
Promise<TenantResolution | null>` que já protege HTTP/SQL. Nenhuma API de
autorização nova.

**Padrão de interface — segregada e mínima por adapter.** Em vez de uma
interface monolítica que todo adapter de transporte precisa implementar por
inteiro, o contrato de transporte fica **100% opcional** por direção:

```ts
// Núcleo, não por adapter — nenhum adapter implementa ou pode pular isto.
export interface TenantTransportAdapter<TEnvelope = unknown> {
  /** Extrai a alegação de tenant/principal do envelope. Ausente = sem contexto. */
  extractContext?(envelope: TEnvelope): TenantAccessRequest | undefined;
  /** Injeta a resolução no envelope de saída (produtor). */
  injectContext?(envelope: TEnvelope, resolution: TenantResolution): TEnvelope;
}
```

Um adapter Kafka só consumidor implementa `extractContext`; um só produtor,
só `injectContext`; nenhum dos dois é obrigado a stub do outro. **A garantia
fail-closed não mora no adapter** — mora numa função de despacho única no
núcleo (mesmo princípio de `TenantScope.execute` da story 011: um guard
central, não um por chamador):

```ts
// Núcleo único; todo adapter passa por aqui, nunca chama o handler direto.
async function deliverWithAuthorization<TEnvelope>(
  adapter: TenantTransportAdapter<TEnvelope>,
  authorizer: TenantAuthorizer,
  envelope: TEnvelope,
  handle: (envelope: TEnvelope, resolution: TenantResolution) => Promise<void>,
): Promise<void> {
  const access = adapter.extractContext?.(envelope);
  if (!access) throw new TenantTransportError('TENANT_TRANSPORT_CONTEXT_MISSING');
  const resolution = await authorizer.authorize(access); // mesma reautorização de sempre
  if (!resolution) throw new TenantTransportError('TENANT_TRANSPORT_UNAUTHORIZED');
  return handle(envelope, resolution);
}
```

Isso resolve o risco que eu levantei antes (adapter "esquecer" o hook): não há
hook para esquecer, porque o adapter nunca entrega a mensagem ao handler da
aplicação — só o núcleo faz isso, e só depois de reautorizar. Namespacing de
idempotência fica como orientação de uso (não enforcement): a aplicação inclui
`resolution.tenantId` na sua própria chave de dedupe; a biblioteca não inventa
nem injeta essa chave.

**Por que não mais que isso:** a pesquisa já concluiu que revalidação sempre
tem trade-off de latência/disponibilidade, e que "congelar" a autorização do
envelope original pode admitir trabalho revogado — isso é decisão de negócio
por domínio, não algo que uma biblioteca de infraestrutura deva decidir por
quem a usa.

**Escopo explicitamente fora:** nenhum adapter de transporte (Kafka/Bull/gRPC)
é implementado por este ADR. Esta decisão só define o contrato que esse futuro
adapter deve respeitar, quando houver story própria para ele.

## Decisão 2 — P4-M8: harness Redis descartável para testes

**Problema:** testar qualquer futuro adapter cache/transporte que use Redis
(ex.: BullMQ) com segurança exige um Redis isolado por execução — nunca um
Redis compartilhado/externo, sob risco de `FLUSHDB` apagar dados reais.

**Decisão:** reaproveitar (ADAPT, não CREATE) o desenho já validado do harness
PostgreSQL descartável (`docs/stories/004-disposable-postgres-harness.md`,
ADR0003), adaptado para Redis:

- Container e rede **novos por run**, com identificador/label de ownership
  aleatório forte; imagem Redis fixada por digest SHA-256 local observado, sem
  pull implícito.
- Sem host mounts nem volumes persistentes; dados efêmeros no próprio
  container.
- Porta publicada só em loopback, dinâmica; endpoint derivado exclusivamente
  do `inspect` dos recursos criados neste run — nunca aceito por URL/env/argv
  externo.
- Cleanup por ownership (IDs do próprio run) ao final, inclusive em falha/sinal;
  nenhum `FLUSHDB`/`FLUSHALL` genérico contra endpoint não criado pelo harness.
- Igual ao harness PostgreSQL: tooling privado (TypeScript compilado,
  `node:test`), sem driver Redis novo como dependência de runtime da
  biblioteca — isso é infraestrutura de teste, não API pública.

**Escopo explicitamente fora:** nenhum adapter de cache/transporte Redis é
implementado por este ADR. "Sem Redis necessário no primeiro artifact"
(`docs/planning/improvement-disposition.tsv`, P4-M8) continua válido — este
harness só existe para viabilizar testes de um adapter futuro, não é ele
mesmo uma capacidade nova da lib.

## Padrão geral para futuras integrações (não só transporte)

O mesmo princípio — interface opcional/segregada por ferramenta, guarda de
segurança centralizada fora do adapter — vale para qualquer integração futura
em X03/X04/X05 (cache, search, telemetria), não só transporte. Ao adicionar
uma nova ferramenta: (1) o adapter implementa só os métodos que sua direção
de uso precisa; (2) nenhuma garantia de isolamento/autorização é delegada ao
adapter — ela continua num único ponto do núcleo que todo adapter atravessa.
Isso evita que cada novo adapter precise "lembrar" de reimplementar segurança,
e mantém a promessa de `docs/security.md` de que RLS/autorização não dependem
de boa vontade de cada integração.

## Próximo passo

Após GO do usuário/PO neste ADR: `@sm` abre story própria para o harness Redis
(mesmo padrão da 004), e story própria para o contrato de política de
reautorização (Decisão 1) — nenhuma delas depende da outra. Nenhum adapter de
transporte real (Kafka/Bull/gRPC) está planejado por este ADR; isso exigiria
demanda e ADR adicionais.

## Fontes

- [docs/planning/scope-and-sequencing.md](../planning/scope-and-sequencing.md), X03/X04, linhas 190–191, 208, 219.
- [docs/planning/improvement-disposition.tsv](../planning/improvement-disposition.tsv), linhas 39–41 (P4-M7/P4-M8).
- [docs/research/05-recommended-improvements.md#p4-m7](../research/05-recommended-improvements.md), linhas 672–703.
- [docs/stories/004-disposable-postgres-harness.md](../stories/004-disposable-postgres-harness.md) e [ADR0003](0003-independent-verification-wave.md) — padrão de harness descartável reaproveitado.
- [docs/security.md](../security.md) — "Isolamento além do banco": contexto em filas/RPC/cache exige fronteiras de confiança próprias; RLS não protege esses meios.
