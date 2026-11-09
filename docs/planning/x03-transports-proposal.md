# X03 — transportes e propagação de contexto

**PROPOSTA / implementação NÃO AUTORIZADA.** Este plano não promete suporte de
framework/worker por existir chamada programática do core. Aplicam-se C0, DAG,
pins, gates e evidência do [plano comum](x03-x05-conditional-roadmap.md).

## Objetivo, alternativas e limites

Permitir producer/consumer tenant-aware sem promover um carrier não confiável
a autorização. Prioridade sugerida: BullMQ e Bull em lanes distintas, Kafka e
gRPC; HTTP S2S como extensão explícita de propagação, não nova autenticação HTTP.

Alternativas para decisão futura: helpers documentados apenas; adapters opcionais
por transporte (proposta preferida, por reduzir acoplamento); interceptor universal
por detecção de shape (não recomendado pelos riscos P4-05/07/12). API, entrypoints
e pins ainda não foram decididos; não copiar interfaces da referência por inércia.

WebSockets, GraphQL, cron, RabbitMQ e outros transportes ficam **em descoberta**,
sem implementação ou suporte presumido. Cada um exige demanda, boundary, versões
e lane própria. Retry/idempotência/exactly-once, outbox e DLQ de negócio não serão
mecanismos genéricos do núcleo. Hot sources não recebem promessa universal de ALS.

## Fronteiras e responsabilidades

```text
producer autorizado → carrier fresco → transporte com controle de acesso
  → identidade de origem verificada pela aplicação + validação da alegação
  → autorização no consumo → contexto canônico/perfil fixado
  → handler → executor explícito → transação SQL LOCAL + RLS
```

- Credenciais de serviço/broker dão acesso ao canal, não membership de cada tenant.
  Definir principal de serviço versus usuário delegado e como vincular origem,
  destino, operação e alegação. Não incluir token/senha em eventos ou logs.
- Entrada começa neutra, sem herdar tenant/bypass ambientado. Perfil é escolhido
  no bootstrap/handler, nunca pela mensagem para enfraquecer a policy015–017.
  Transportar candidatos necessários, não snapshot autorizado tratado como prova.
- Autenticação/authorizer da aplicação são awaited e anteriores ao handler/efeito.
  No SQL, preservar o contrato existente de resolução/autorização antes de acquire;
  ALS não substitui esse contrato. Autorizações e revalidação temporal precisam de
  ponto claro; não reutilizar decisão vencida só porque o job foi enfileirado antes.
- Outbound tenant-scoped exige contexto autorizado; não preservar campo stale em
  A→missing/bypass, nem sobrescrever conflito silenciosamente. Carrier novo por
  operação; formato/tamanho/encoding e duplicatas/casing devem ser definidos por
  transporte. Sem autodetecção de shape como fallback de confiança.
- Consumidor valida inclusive producers crus que não usam helper. Erro, missing,
  conflito ou revogação impedem trabalho protegido; canal público/global, se
  demandado, é segregado e explicitamente autorizado, não bypass implícito.
- Aplicação define ack/commit/retry/replay e idempotência de negócio. O adapter
  declara efeitos de cancel/deadline e falha parcial; não promete desfazer SQL já
  committed nem atomicidade broker+DB. Mesmo business key A/B não é chave global.

## Etapas propostas e rastreabilidade

IDs T* são lotes de planejamento, **não stories**.

| Etapa | Entrega proposta / dependências | Aceite para futura promoção | Origem |
| --- | --- | --- | --- |
| T0 | Contrato comum de confiança, carrier, missing, erro e lifetime; C0/contexto015–017 | Autoridade e defaults explícitos; formato não equivale a membership; adapters enumerados e limits documentados | P1-27/P1-57, P4-05…08/P4-11/P4-13, P4-M1…4/M7 |
| T1 | Harness CLI descartável por broker e PG; antes de qualquer lane real | Endpoint/ownership inequívocos, URLs externas recusadas, clientes no mesmo alvo, cleanup em todos os exits | P4-14, P4-M8, AC-F12 |
| T2 | BullMQ e Bull independentes, producer/processor Nest real; T0/T1 | Gate executa onde o processor realmente trabalha, não por presumir interceptor RPC; worker distinto reautoriza consumo/retry antes do efeito | P4-02/P4-06/P4-07/P4-12/P4-15, P4-M6 |
| T3 | Kafka producer/consumer Nest reais; T0/T1 | Header string/Buffer/duplicado, ACL do canal e membership distintos; mixed batch por mensagem, commit/rebalance/redelivery sem contexto cruzado | P4-03/P4-05/P4-13/P4-15 |
| T4 | gRPC client/server Nest reais; T0/T1 | Unary primeiro; metadata fresca, múltiplos valores conflitantes recusados, chamadas A/B concorrentes, deadline/cancel; streaming só por decisão e lane adicional | P4-04/P4-05/P4-11/P4-12 |
| T5 | Lifetime assíncrono dos modos promovidos; após adapter correspondente | Cold/hot/callback externo, erro/finalize/teardown exercitados; ou recusa/restrição explícita do uso não coberto. Rebind só de subscriber.next não é prova | P4-09/P4-10/P4-11, P4-M5 |
| T6 | Pacote consumidor, exemplos autenticados, matriz por versão/modo | Peers ausentes no root/types; mesmo tgz em Nest+transporte+SQL; docs de limites e nenhum suporte aos transportes apenas descobertos | P4-12/P4-15/P4-16, P7-18…20, AC-F13 |
| T7 condicional | HTTP S2S, duas apps, só se promovido separadamente | Destino permitido, identidade do caller e membership verificados; merge/casing/reuso não mantém tenant anterior | P4-01, P4-M4/M6 |

## Matriz mínima de testes futuros

- Unit/tipos: carriers frescos/imutabilidade do input, A→B→missing/bypass, conflito,
  casing real, múltiplos valores, empty/whitespace/tipos inválidos, sync/async throw,
  erro estático sem canários; inferência/negativos e budgets canônicos preservados.
- Rede real: producer não-wrapper com ID válido falso, identidade ausente,
  serviço autorizado A tentando B, membership revogada entre enqueue e consumo/
  retry. Contadores/oracle provam handler/efeito zero nos rejeitados.
- Queue: Bull e BullMQ não compartilham PASS; jobs concorrentes, retry/delayed/
  restart e replay, falha parcial, mesma business key A/B. Sandbox/fork/flows/
  repeat não são suportados por inferência: delimitar ou adicionar lanes próprias.
- Kafka: partições/concurrency, batch A/B com item negado, rebalancing e ack/offset
  conforme contrato escolhido. Falha não vira commit de sucesso falso.
- gRPC: metadata serializada real, unary concorrente e cancelamento durante
  authorizer/handler; streaming client/server/bidi não herda prova unary.
- ALS: A/B e emissor C em Subject/EventEmitter/callback externo; testar trabalho
  **upstream**, erro/complete/unsubscribe e recursos tardios, não apenas observer.
- SQL: runtime role real, A/B, CRUD/raw anunciados, rollback, pool reuse e cancel;
  não só contexto em memória. Driver adicional/pooler só com lane X02 pertinente.
- Recursos: serviços/ports/topics/queues/roles/volumes/processos exclusivos,
  sentinelas de não interferência e prova explícita de teardown. Sem FLUSHDB em
  serviço existente ou cleanup de recursos sem ownership comprovado.

## Decisões abertas antes de implementar

1. Quais adapters/modos serão efetivamente aprovados e em que ordem? Bull clássico
   terá necessidade/manutenção comprovadas? HTTP S2S e streaming entram ou não?
2. Quais versões exatas Nest adapters, Bull/BullMQ, Kafka client/broker, Redis,
   gRPC/protobuf e imagens/digests funcionam em Node26.13.0/Nest atual?
3. Qual evidência de origem e política de delegação/revogação por transporte?
4. Política exata de conflito/keys/encoding, erro/ack/retry e limites operacionais
   de payload, concorrência, backlog e deadlines; sem inventar números ou SLA.
5. Quais fontes assíncronas podem ser vinculadas com segurança e quais serão
   recusadas/documentadas unsupported? Quem possui cada recurso e seu shutdown?

Parar no recorte aprovado/testado por adapter. Sem instalação/provisionamento
nesta entrega. Pesquisa histórica P4 é aprendizado, não bug comprovado nesta lib;
documentação externa e proveniência estão no plano comum.
