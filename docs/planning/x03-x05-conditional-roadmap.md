# X03–X05 — planejamento de expansões condicionais

**Estado: PROPOSTA, implementação NÃO AUTORIZADA.** Pedido de07/11/2026:
planejar transportes, cache/resource keys/search e eventos/OTel/métricas. Nenhuma
etapa abaixo é story Ready, decisão de dependência, suporte ou prova executada.

**Revisão posterior de execução conjunta:** o usuário confirmou preparar uma vez
e congelar, pela abordagem mínima/aditiva. O [levantamento X02–X05](x02-x05-shared-foundation-plan.md)
e seu [inventário funcional](x02-x05-feature-impact.tsv) passam a reger a preparação
comum e a seleção de evidência. A ordem sugerida abaixo é complementada por essa
preparação **antes** das expansões; não autoriza sua implementação.

## Planos e resultado esperado

| Frente | Plano | Decomposição proposta |
| --- | --- | --- |
| X03 / F09 | [Transportes](x03-transports-proposal.md) | Contrato de confiança → harness → BullMQ/Bull → Kafka → gRPC → fontes assíncronas → consumidor |
| X04 / F10 | [Cache, keys e search](x04-resources-proposal.md) | Ownership/keys → cache explícito → HTTP → backend search escolhido → consumidor |
| X05 / F11 | [Eventos, OTel e métricas](x05-observability-proposal.md) | Privacidade/lifecycle → eventos → OTel → counters → pool sob demanda → consumidor |

Rastreio: [disposição de capacidades](capability-disposition.tsv),
[melhorias](improvement-disposition.tsv), famílias/aceites AC-F09/F10/F11 e F12/F13
do [sequenciamento original](scope-and-sequencing.md). Esses inventários são fontes
históricas, não status atualizado de aprovação. Não são reescritos por este plano.

## Base e decisões que continuam válidas

- Biblioteca nova, independente da implementação Prisma da referência. Sem claim
  de paridade integral. O planejamento deriva de requisitos/riscos já registrados.
- [X02](x02-approved-scope.md) continua aprovado no recorte completo/em etapas,
  pg + postgres.js, adapters opcionais no pacote atual; desenho/stories pendentes.
  Planejar X03–X05 não substitui nem autoriza iniciar sua execução antes de X02.
- Base efetiva nesta worktree inclui WIP transportado020/021, não apenas HEAD.
  Nest018/Observe019 da árvore principal **não estão incorporados**. Avaliar delta,
  reutilização e composição antes de alterar DI/observação; não recriar o Observe
  nem assumir que sua QA cobre o candidato composto.
- Drizzle `1.0.0-rc.5` exato, Node `26.13.0`, TypeScript `7.0.2`, NestJS `12.3.3`
  na base observada, strict/EOPT true/skipLibCheck false e patch explícito020.
  Reconferir latest estável Nest quando houver atualização; sem troca automática
  de pin Drizzle. Versões novas de integrações e serviços permanecem por decidir.
- Preservar contexto multidimensional015–017: perfil fixado pela aplicação,
  dimensões canônicas autorizadas e budgets existentes. Não reduzir organização,
  contas e sujeito a um tenant fictício; nem transportar resolução como credencial.

## Portão comum de promoção futura (C0)

Uma frente só pode passar de proposta para stories executáveis após:

1. **Autorização humana de implementação**, com recorte/adapters/modos explícitos.
   “Outros transportes” ou “search” não autoriza todos os backends.
2. Architect define contrato/API, alternativas, ameaça, falhas, limites e ownership;
   PO/SM criam stories com IDs livres após reconciliar trabalho concorrente.
   Usar Draft → Ready → InProgress → Review → Done, sem reservar IDs agora.
3. Escolher pins concretos e consultar grounded-docs para as versões reais;
   validar engines/peers/licença/manutenção. Sem instalar durante o planejamento.
4. Definir quem autentica principal/origem e autoriza dimensões/recurso **antes
   de qualquer efeito protegido**, inclusive lookup. Hooks awaited de controle
   continuam separados de observers best-effort. Erro/missing nunca vira bypass.
5. Para cada recurso de teste, planejar setup/ownership/endpoints/credenciais
   efêmeras, timeout/cancelamento/teardown e prova de ausência de resíduos. Sem
   `.env`, endpoints existentes, flush amplo ou cleanup por nome aproximado.

RLS só protege operações PostgreSQL efetivamente cobertas: ALS, headers, cache,
busca, filas e spans têm fronteiras próprias. Namespace/hash não é ACL nem
anonimização. Lógica de negócio e política de autorização permanecem na aplicação.

## DAG e sequência sugerida, não compromisso de entrega

```text
C0 por frente + reconciliação da base e contratos comuns
  ├─ X03-T0 → T1 → {T2 BullMQ/Bull, T3 Kafka, T4 gRPC}
  │                  └─ T5 fontes/lifecycle dos modos promovidos → T6 consumidor
  ├─ X04-R0 → R1 keys → R2 cache → R3 HTTP
  │         └──────────────→ R4 search (backend aprovado separadamente)
  │                             R1/R2/R3/R4 promovidos → R5 consumidor
  └─ X05-O0 → {O1 eventos, O2 OTel → O3 counters}
                     driver/pool comprovado + demanda → O4 pool → O5 consumidor
```

- Ordem operacional sugerida: fechar X02; depois X03 por transporte, X04 por
  recurso e X05 por integração. Não é dependência técnica de toda X03 sobre X02:
  transportes podem usar executor pg já comprovado, se esse recorte for aprovado.
- X04 não depende de broker nem de X05. X05 não é pré-condição de segurança para
  X03/X04. Só promover combinações efetivamente testadas; sem produto cartesiano
  de drivers, transports e backends presumido.
- X05-O4 depende do driver/pool medido; postgres.js/PgBouncer dependem da evidência
  X02 para claims relativos a eles. Telemetria não precisa instrumentar todos.
- Contratos estabilizados permitem testes independentes em recursos exclusivos;
  manifesto/lock/exports, contratos de contexto, formatos de key e eventos têm
  escritor único e coordenação serial. Não há despacho paralelo autorizado agora.

## Gates e critério de parada por entrega futura

- Unit/negativos/typecheck/lint/build e pacote instalado fora da árvore, sem
  symlink, no Node exato; peers opcionais **fisicamente ausentes** no root e d.ts.
  Integrações separadas, sem broker/cache/SDK/exporter compulsório no núcleo.
- Gate de código executado uma vez pelo QA por mudança, sem repetição pelo autor;
  usar comandos reais do pacote, não presumir scripts na raiz ou inventar runners.
- Lane real por integração anunciada: principal autorizado A/B, dados conhecidos,
  missing/negado/spoofing, falha/cancelamento, concorrência/reuse. Quando houver
  SQL, mesmo executor/conexão/tx e PostgreSQL real com role runtime/RLS; oracle
  independente restrito à fixture, sem sucesso vacuamente vazio.
- Usar um candidato/digest coerente nas lanes da entrega; registrar ambiente,
  pins, comandos/exits, casos, negativos, limitações e cleanup verificável em
  sucesso/setup-failure/erro/cancelamento. Mock não substitui backend/provider.
- QA independente de segurança/instalação e atualização de compatibilidade/docs.
  Inseguro bloqueia; não suportado/inconclusivo não vira sucesso. Sem SLA,
  cronograma, benchmark ou ganho de performance presumido (X06 é separado).
- Parar ao cumprir o recorte aprovado; novas integrações exigem nova decisão.

## Fontes consultadas e limites

Consulta read-only via grounded-docs em07/11/2026; nenhuma API foi implementada:

| Fonte | Uso e limite |
| --- | --- |
| [Nest Kafka](https://docs.nestjs.com/microservices/kafka) e [gRPC](https://docs.nestjs.com/microservices/grpc) | Carriers, rede e lifecycle; docs rolling, não pins nem suporte executado |
| [Nest v11 queues](https://docs.nestjs.com/v11/techniques/queues) e [caching](https://docs.nestjs.com/v11/techniques/caching) | Índice recuperado após fetch rolling vazio; produtores/processors, herança do cache/TTL. **Não valida Nest12.3.3**; v10 também retornou, não adotada |
| [OpenTelemetry JS](https://opentelemetry.io/docs/languages/js/instrumentation/) | API versus SDK/provider, spans e métricas; nenhuma versão selecionada |
| [Redis ACL](https://redis.io/docs/latest/operate/oss_and_stack/management/security/acl/) | Separação entre chaves e permissões; Redis não é dependência escolhida de X04 |
| [OpenSearch bool/filter](https://docs.opensearch.org/latest/query-dsl/compound/bool/) | Avaliação de filtros; **OpenSearch não é backend escolhido** |

Auditoria histórica utilizada: [P4](../research/research_notes/Auditoria%20crítica%20da%20referência/04-propagation-trust.md),
[P5](../research/research_notes/Auditoria%20crítica%20da%20referência/05-resources-observability.md)
e [matriz](../research/03-feature-parity-matrix.md), snapshot da referência
`81f97585b706289709ed51a68e242cc78e1c02fe`, `@nestarc/tenancy@0.16.3`.
Não foi reconferida a main/release atual e não se afirma estado corrente da
referência. Seus findings não provam bugs nas dependências futuras desta lib.

## Estado desta entrega documental

- Quatro planos produzidos; sem stories Ready, código, instalação ou serviços.
- QA estático independente previsto pelo risco dos contratos de segurança;
  parecer separado, sem aprovar implementação nem rodar gates de produto.
- Último gate verde de código reutilizado: QA020 R2, freeze38
  `1e75393cf0ee87159e3fb1f85f7683f06a3bba79ad4bf85affc80529be032d0c`;
  [relatório histórico](../qa/020-drizzle-rc5-types-patch-review-r2.md).
  Isso não é teste executado em x02 nem validação de X03–X05.
- Execuções/motivos e revisão registrados em `.aiox/integrated-execution.json`.
  Sem commit, merge, push, PR, publicação ou alteração do consumidor externo.
- Memória consultada: sim — contexto X02, baseline020/021 e pesquisa anterior,
  sem repetir seus probes nem criar novas notas duráveis de memória.
