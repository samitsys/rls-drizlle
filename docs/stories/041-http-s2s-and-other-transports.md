# Story041 — X03-07: HTTP S2S e inventário de outros transportes

## Status, objetivo e autoridade

**Draft → Done — QA independente PASS (11/11/2026).** Continuação de X03, a
pedido direto do usuário. **Story só documental** (sem código novo) —
conforme a regra de proporcionalidade do projeto ("Só documental ou
administrativa: o agente principal executa", sem SM/PO/Architect
separados).

## O que o TSV pede, literalmente

> X03-07 HTTP S2S e outros transportes: "Two-service propagation if
> promoted; inventory WS/GraphQL/cron/Rabbit without implicit support...
> Separate adapter contract/lane only after approval... Discovery/
> conditional, not all-transports backlog authorized"

A própria linha do roadmap já marca isso como **condicional** ("if
promoted", "only after approval"), não uma autorização geral para
implementar os 5 transportes.

## Investigação — HTTP S2S já está coberto, sem código novo necessário

Antes de escrever qualquer adapter novo, verifiquei o que já existe
(IDS: REUSE > ADAPT > CREATE). `tests/support/nest-http-app.ts` +
`tests/nest-http.integration.ts` já provam, com Nest real + PostgreSQL+RLS
real, o padrão completo de propagação de contexto via HTTP: um guard
(`FixtureGuard`) extrai `Authorization: Bearer <token>` + header
`X-Tenant`, resolve o principal, autoriza fail-closed, e injeta o
`TenantAccessRequest` resolvido na requisição. Essa é exatamente a mesma
forma — header-based, fail-closed, reautorizado por requisição — que os
adapters de transporte (`Kafka`/`NATS`/`gRPC`, stories 037/038/039) usam
para suas próprias "envelopes".

**"Two-service propagation" não precisa de nenhuma peça nova da
biblioteca**: o Serviço A (produtor) só precisa definir os MESMOS headers
(`Authorization`, `X-Tenant` ou equivalente) na sua própria chamada HTTP
de saída ao Serviço B — isso é código de **aplicação** (um `fetch`/client
HTTP comum), não uma responsabilidade desta biblioteca. A biblioteca
nunca empacotou um cliente HTTP (`src/transport/` não tem `http.ts`, por
desenho — ver "B1 Non-SQL authorized runtime" nas diretrizes do projeto:
"Preservar as inferências... evitar dependências pesadas... core pequeno").
O Serviço B (consumidor) reaproveita o MESMO guard/extractor já testado
(`nest-http.integration.ts`) — nenhum código de transporte adicional é
necessário para "duas chamadas HTTP encadeadas" funcionarem com o mesmo
isolamento.

**Decisão:** X03-07 **fechado sem código novo** para o caso HTTP S2S —
coberto pela infraestrutura HTTP já existente e testada (provado por
`nest-http.integration.ts`, não reexecutado aqui por ser puramente
documental e sem mudança de comportamento).

## WS/GraphQL/cron/Rabbit — inventário, não implementados

Conforme o próprio TSV autoriza explicitamente ("inventory... without
implicit support", "Discovery/conditional, not all-transports backlog
authorized"):

| Transporte | Status | Nota |
|---|---|---|
| WebSocket | Não implementado | Mesmo padrão header-like se aplicaria (mensagem inicial de handshake carregando o claim), mas sem demanda explícita aprovada nesta rodada. |
| GraphQL | Não implementado | Contexto por `AuthContext`/header de requisição HTTP subjacente já cobre a maior parte do caso — GraphQL-specific (subscriptions sobre WS) teria o mesmo gap do WebSocket acima. |
| Cron/Job agendado | Não implementado | Sem envelope externo — o "transporte" aqui é o próprio agendador; contexto viria de configuração estática por job, não de uma mensagem em trânsito. Não se encaixa no contrato `TenantTransportAdapter` (que pressupõe um envelope extraído). |
| RabbitMQ (AMQP) | Não implementado | Mesmo padrão de header de mensagem do Kafka/NATS se aplicaria num adapter futuro; sem demanda aprovada nesta rodada. |

Nenhum desses quatro tem "suporte implícito" desta biblioteca — se
alguma aplicação precisar de um deles, é uma nova story com sua própria
pesquisa, harness (se aplicável) e provas, não uma extensão silenciosa
deste inventário.

## Decisão sobre docs/compatibility.md

As stories 039 (gRPC) e 040 (hot-source) já documentaram suas seções
próprias em `docs/compatibility.md`; esta story (041) é só esta nota de
inventário/decisão — sem seção nova em `compatibility.md` (não há driver
nem versão de lib envolvida).

## Checklist, parecer e parada

- [x] Investigação de reuso (IDS: REUSE > ADAPT > CREATE) documentada.
- [x] Decisão de inventário registrada, sem código especulativo.
- [x] QA independente (risco baixo/documental; revisada em lote por
      decisão da coordenação junto com 040/042/043/044).

Memória consultada: sim (sessão corrente — TSV, infraestrutura HTTP já
testada em `nest-http-app.ts`/`nest-http.integration.ts`). Stop: decisão
documental completa, X03 fechado nesta rodada (carrier contract + BullMQ
+ Bull classic + Kafka + NATS/JetStream + gRPC unary + hot sources + HTTP
S2S/inventário).

## QA Record — revisão independente, 11/11/2026

**Veredito: PASS.** Revisão feita por subagente QA diferente do autor, sem
aceitar a prosa da story como prova — leitura direta do código fonte da
alegação central.

### Verificação da alegação central (HTTP S2S já coberto)

Lida integralmente `tests/support/nest-http-app.ts`. Confirmado linha a
linha: `FixtureGuard.canActivate` (linhas ~271-286) extrai
`Authorization: Bearer <token>` via `header(req, 'authorization')` +
`X-Tenant` via `header(req, 'x-tenant')`, resolve o principal por um mapa
de credenciais (`state.credentials.get(token)`), e **falha fechado**:
`throw new UnauthorizedException()` se o token não mapear a um principal,
`throw new BadRequestException()` se o tenant reivindicado não estiver na
lista permitida. Só então grava
`state.requests.set(req, Object.freeze({ tenantId: claimed, principal }))`
— exatamente o padrão "header-based, fail-closed, reautorizado por
requisição" que a story alega. Esse é estruturalmente o mesmo formato de
"envelope" usado pelos adapters Kafka/NATS/gRPC (contexto carregado em
metadata/header da mensagem, extraído e autorizado antes do handler).

A conclusão de que "Serviço A só precisa repassar os mesmos headers na sua
própria chamada HTTP de saída" é, portanto, factualmente sustentada pelo
código real, não apenas pela narrativa da story — não há nenhuma peça
*current* desta biblioteca que injete ou valide contexto de forma diferente
dependendo de a requisição HTTP ter se originado de um client externo ou
de outro serviço interno; o guard não distingue a origem, só os headers.

### Avaliação do "fechar sem código novo"

Decisão considerada razoável, não uma forma de evitar trabalho necessário:
o próprio TSV classifica X03-07 como condicional ("if promoted", "only
after approval"), e a biblioteca já estabeleceu em stories anteriores
(035-039) que seu papel é extrair/autorizar contexto de um envelope já
formatado pela aplicação/transporte — não fornecer clientes HTTP. Não
foi encontrada nenhuma lacuna de isolamento que a decisão estivesse
varrendo para debaixo do tapete.

### Reexecução dos gates

Não exigida reexecução de `nest-http.integration.ts` (lane Docker +
PostgreSQL+RLS) para esta story — nenhuma mudança de comportamento, e a
própria story já evita reexecutá-la pelo mesmo motivo (puramente
documental). `npm run lint`/`npm run typecheck` reexecutados nesta rodada
em lote (ver gates 040/042/043/044) sem qualquer relação com esta story
especificamente, já que não há código novo.

### Conclusão

Nenhum achado. WS/GraphQL/cron/Rabbit corretamente documentados como
inventário não implementado, sem suporte implícito reivindicado.
