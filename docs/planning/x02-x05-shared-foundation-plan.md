# X02–X05 — levantamento de impacto e preparação única

**Estado: levantamento e abordagem aceitos; contratos finais e execução pendentes.**
Revisão solicitada em07/11/2026 para evitar mudanças sucessivas no core e repetição
de validações. O usuário confirmou **“Preparar uma vez, congelar”** e
**“Consolidar mínima”**, preservando o executor pg, sem kernel genérico.
Isso autoriza o planejamento conjunto, **não código da preparação**, incorporação
de frentes, instalação ou implementação X03–X05.

**Autorização posterior:** o pedido **“conclua o core”** autoriza executar a
preparação mínima B0–B5 nesta worktree, acompanhada pela
[story022](../stories/022-shared-core-foundation.md). As restrições a execução neste
levantamento descrevem seu estado histórico; não revogam esse pedido posterior.
X03–X05 continuam sem implementação autorizada, e nenhum freeze/PASS composto é
presumido antes dos contratos, código e QA próprios de022.

## 1. Resultado do levantamento

Os planos anteriores definem riscos/fases, mas não fecham as dependências comuns.
Executar X02, depois descobrir contexto em X03, cache em X04 e hooks em X05
causaria retrabalho. A unidade de preparação passa a ser **o conjunto de contratos
comuns**, não cada família isolada.

- [Inventário por funcionalidade](x02-x05-feature-impact.tsv): entregas, pontos
  existentes, extensão necessária, dependências e provas. Linhas são unidades de
  planejamento, **não stories nem implementação integral aprovada**.
- Planos específicos mantêm seus aceites: [X02](x02-approved-scope.md),
  [X03](x03-transports-proposal.md), [X04](x04-resources-proposal.md),
  [X05](x05-observability-proposal.md). Este adendo governa a **preparação e a
  estratégia de execução/testes**, não muda silenciosamente seu escopo funcional.

### Evidências atuais e consequências

| Código efetivamente lido | Constatação | Consequência para o trabalho |
| --- | --- | --- |
| `src/index.ts:1–24` | Root exporta contratos, defineRlsContext e erros; não exporta runtime autorizado | Não prometer contexto ambiente público já existente |
| `src/context/context-scope.ts:25–99` e `tenant-scope.ts:34–69` | Motor de autorização/ALS é privado ao pacote; captura valida resolução, fecha frame; contextual produz também settings SQL privados | Já existe lógica reutilizável; não criar segunda implementação de autorização nem expor setters |
| `src/drizzle/executor.ts:294–449`, `contracts.ts:1–63` | Pool/connect e query surface são pg; scope e engine são montados nas factories | postgres.js não é troca de objeto Pool nem cast para NodePgDatabase |
| `src/drizzle/lease.ts:13–24,38–167`, `transaction.ts:9–27,50–259` | Controles internos de lease/manager já são genéricos em client/db/metadata; adapter pg é específico | Avaliar reúso sem refatorar pg ou extrair kernel; não alegar que lifecycle postgres.js já está resolvido |
| `tests/sql-executor.integration.ts:732–815`, contextual:68–164 e type contracts | CRUD, relações, join, CTE/raw, savepoints e prepared contextual já possuem casos | X02 amplia superfícies/provas; não reimplementar essas operações nem contar casos antigos como novos |
| `src/nest/module.ts` local versus árvore principal, stories018/019 | Worktree mantém claim/registry antigos; main tem binding privado e accessors readonly | Composição precisa ser resolvida antes de congelar DI, sem reproduzir correções e sem assumir PASS composto |
| `scripts/type-diagnostics.mjs:101–117,177–180` | Snapshot cobre todo src/tests/scripts/config/lock e dependências; checker inclui todo src/test TS | Um adapter novo invalida receipt global mesmo sem mudar core; freeze não dispensa checker/build atuais |
| `tests/support/installed-consumer.ts:413–419,459–466,2252–2253` | Validator só aceita quatro subpaths e dois exports runtime no root; proíbe peers opcionais no grafo root | Novos entrypoints exigem atualização explícita do contrato de distribuição; não simplesmente adicionar arquivos |
| `scripts/run-tests.mjs:10–19,151–179` | Units e lanes de integração são separadas, com receipt/lease; não há lanes broker/cache/search | Reusar supervisão/ownership, acrescentar só lanes aprovadas; não chamar scripts inexistentes |

Paths abreviados na tabela são relativos a `packages/tenancy/`. Nenhum comando
de produto foi executado nesta investigação. Leitura na main e em `x01-cli` foi
somente read-only; nada foi incorporado ao código desta worktree.

## 2. Decisões, alternativas e premissas

| Decisão | Estado e justificativa | Alternativas não escolhidas |
| --- | --- | --- |
| Preparar necessidades X02–X05 antes de congelar | Confirmada pelo usuário; evita interfaces comuns descobertas por expansão | Core intocável desde hoje, aceitando mais responsabilidade na aplicação |
| Preparação mínima/aditiva, pg preservado | Confirmada; mantém a abordagem X02 previamente aprovada | Extrair kernel genérico entre drivers, com regressão ampla |
| Contexto não SQL explícito e sem ORM | Proposta técnica dentro da abordagem aceita; reutiliza validação/authorizer existentes | Abrir transação vazia só para autorizar cache; segundo ALS/validador independente; getter global universal |
| Observação nas bordas públicas quando suficiente | Proposta; evita hooks dentro de COMMIT/cleanup para spans genéricos | Criar event bus/hook universal no executor sem requisito demonstrado |
| Gates comuns agrupados, lanes por impacto | Proposta compatível com regras atuais: uma execução por snapshot de código, sem autor repetir QA | Repetir SQL/CLI integral a cada adapter; dispensar checker/instalação por hash de core apenas |

Premissas: mesmos pins/flags/patch020; nenhuma meta de desempenho ou escala nova;
segurança/privacidade/fail closed continuam bloqueadores; Pool/client/broker/SDK
consumer-owned; interfaces novas pequenas e opcionais. Sem benchmark/SLA inventado,
troca de gerenciador, bundler ou framework de teste. Sem revogação universal de
handles nem exactly-once. X03–X05 continuam condicionais.

## 3. Preparação comum — o que precisa ficar resolvido uma vez

### B0 — Compor a base correta, sem executar a composição agora

Inventariar o delta018/019 da main versus020/021 desta worktree e definir o
candidato composto. Reaproveitar correções de binding/descritores e negativos,
sem copiar documentação histórica como estado corrente. Nenhum merge, sync para
consumidor NestJS externo ou reexecução dos testes do consumidor externo está autorizado aqui.
Após futura composição autorizada, QA própria do composto: DI/proxy/strict e uma
lane instalada HTTP/RLS. QA das partes permanece histórica, não é somada como PASS.

### B1 — Fronteira autorizada para efeitos não SQL

Definir factory/entrypoint opcional de contexto autorizado, reutilizando
`ContextScope`/`TenantScope` e a captura existente. Interface conceitual:
**access explícito → authorizer awaited → metadata canônica readonly → callback**.
O nome/assinatura final ainda dependem de revisão Architect; não é export criado.

Requisitos fechados para o desenho:

- Sem conexão SQL, configuração de GUC, cache, broker, Nest ou OTel no runtime.
- Sem `setTenant`, `runWithResolved`, bypass, autorização por objeto com shape ou
  deserialização de capability. Mensagem/cache não transporta autoridade.
- Perfil fixado pela aplicação; preservar dimensões/budgets015–017 e legado.
- Preferir metadata explícita no callback, não `current()` global nem ALS paralelo
  criado por cada adapter. Não expor `ContextSetting[]` na API de recurso.
- Negado/invalid/missing/closed não chama o efeito. Definir reentry/nesting e
  tarefa tardia antes do freeze, sem afrouxar o contrato SQL existente.
- **Composição cache→DB é bloqueador de freeze:** authorizer do DB continua
  obrigatório. Não adicionar fast-path “já autorizado” para economizar chamadas.
  Definir como comparar o escopo canônico do recurso com o metadata do callback
  SQL **antes da query**; divergência de perfil/dimensões falha, não grava resultado
  sob key de outro escopo. Revalidação/revogação não são resolvidas por ALS.

Provas da preparação: captura/inferência/negativos, A/B/empty, erro, reentry,
fechamento, sem DB/peers e composição divergente recurso→DB. Não extrair um
framework genérico de recursos nem transformar metadados em autorização.

### B2 — Extensibilidade DI sem acoplar todos os drivers

Após reconciliar018/019, fechar como adapters opcionais registram a factory
tipada sem duplicar registry ou substituir pg por interface `any`.
Se necessário, mover **somente** a montagem privada de registro para helper
driver-neutral; não mudar authorizer, lifecycle SQL ou contrato público pg.

Definir uma única regra de unicidade por aplicação, inclusive mistura de drivers,
tokens/bindings e tipos corretos para cada driver. Preservar reserva eager,
capacidade fora do DI, recusa síncrona not-active/closed e funções estáveis por
accessors compatíveis com instrumentação. Root e `/nest` pg não importam postgres.
Novos entrypoints opcionais de driver/Nest não viram exports sem implementação.

Isso é preparação de DI, não kernel transacional. Se a montagem atual permitir
extensão sem extração, não refatorar por preferência. A decisão e os arquivos
exatos são um gate de desenho antes da única mudança preparatória.

### B3 — Provar o encaixe postgres.js antes de fechar interfaces

Manter `src/drizzle/executor.ts` pg intacto. O novo adapter precisa resolver
aquisição de conexão, BEGIN/preflight/LOCAL/ACK, queries Drizzle na mesma conexão,
savepoints seriais, commit incerto, falhas/rollback e descarte/reuse por APIs públicas.

Drizzle RC.5 real lido em `x01-cli/node_modules/drizzle-orm`: `postgres-js/driver.d.ts`
espera `Sql`; `driver.js:13–27` altera parsers/serializers do client e
`session.js:21–35` usa `unsafe(...,{prepare: name !== false})` e `begin`.
Logo, **não está provado** que `ReservedSql` sirva como `Sql`, que a opção global
de prepare prevaleça em todo caminho ou que cleanup reproduza pg. Não afirmar bug
nem propor cast/patch de runtime para preencher a lacuna.

Antes do freeze: escolher pin postgres.js, consultar docs dessa versão e executar,
após autorização, probe focal de tipos/lifecycle/prepare/cleanup contra RC.5 e PG
descartável. Só provar o encaixe; não escrever todos os recursos X02 nesse probe.
Se o contrato for inviável, registrar impacto e voltar ao usuário **antes** de
implementar as expansões. Não congelar uma abstração que ainda não funciona.

### B4 — Distribuição, testes e evidência de extensão

Fechar conjuntamente a forma dos entrypoints aprovados e sua closure de imports.
Preservar os dois exports runtime root se o novo runtime puder ficar em subpath;
não ampliar root por conveniência. Sem wildcard de export que exponha internals.

Atualizar uma vez o validator/harness para reconhecer extensões **enumeradas e
predeclaradas independentemente do tarball**, com JS/d.ts/peers/negativos próprios.
Não derivar a allowlist do manifest do candidato e tratá-la como aprovação de si
mesma. Infraestrutura pode admitir futuras extensões autorizadas, mas não publicar
entrypoint vazio nem pré-aprovar dependência/backend não escolhido.

Reusar receipt, supervisor, pack authority, oracle e cleanup existentes. Definir
relatório comum de lane (capacidade, fonte, ambiente/deps, artifact, casos,
resultado/limites, cleanup), sem refatorar todo o coletor014 só para padronizar.
Preservar logs brutos e validadores independentes; erros de parser não provocam
novo teste de produto se os brutos suficientes já existem.

### B5 — Necessidades X05 revisadas antes do freeze, sem hooks especulativos

Fechar nomes/semântica das regiões observáveis e payloads mínimos. Wrapper da
chamada pública mede autorização+espera+trabalho+cleanup quando esse for o escopo;
não chamar essa duração de SQL-only ou HTTP inteiro. Wrapped sync throw continua
síncrono, retorno/inferência preservados, start/end/logger não mascaram o primary.

Counters/eventos do runtime autorizado e métricas públicas do pool podem ficar
nos adapters. Callbacks internos de lease/manager chamados `observe` são coletores
de **controle de integridade**, não hooks best-effort para listeners externos.
Não substituí-los por OTel. Sinal interno novo só entra na preparação se uma
funcionalidade aprovada demonstrar que wrapper/API pública é insuficiente;
atualmente não há justificativa para event bus obrigatório dentro do core.

## 4. O que será congelado e o que pode crescer

O freeze só ocorre após B0–B5 resolvidos e QA do novo candidato. Não prometer
imutabilidade eterna: finding de segurança ou incompatibilidade comprovada exige
reabertura explícita, com impacto documentado, não workaround no adapter.

| Região | Regra depois do freeze |
| --- | --- |
| Core existente: contratos, config/values, autorização/ALS, erros/root | Não editar por transporte/cache/telemetria. Runtime novo usa seu contrato fechado; sem novos flags/bypass por adapter |
| Executor pg, lease, manager transacional e tipos atuais | Não refatorar para postgres.js, pooler ou batch. Sem kernel genérico |
| Registro Nest/contrato de extensão | Não duplicar estado nem editar a cada integração; adapters usam o mecanismo estabilizado |
| Entry points/peers do pacote | Novas extensões autorizadas continuam alterando manifest/lock e exigindo build/pack/consumer; não fazem parte da promessa de bytes imutáveis do core |
| Adapters/factories/fixtures novas | Podem crescer com ownership próprio, sem import de detalhes internos que passem a ser contratos secretos |
| Tests/tooling/docs/evidência | Acrescentar casos e descriptors explícitos; não neutralizar negativos nem reciclar receipt antigo |

## 5. Sequência otimizada

```text
Levantamento conjunto (esta entrega)
  → contratos e decisões Architect/PO + pins/escopo concretos pendentes
  → autorização específica para preparação B0–B5
  → composição/probe focal → implementação preparatória mínima
  → QA agrupada do candidato-base → freeze dos contratos comuns
  → X02: pg/prepared/pooler/SQL + adapter postgres.js nas lanes aprovadas
  → X03/X04/X05: somente após suas autorizações, usando os contratos congelados
  → QA de composição dos adapters efetivamente reunidos em um novo candidato
```

Não esperar implementar X03–X05 para preparar a fronteira comum; tampouco
implementar X03–X05 disfarçados de preparação. É possível desenvolver adapters
independentes em paralelo após contratos fechados, recursos exclusivos e autorização,
mas manifest/lock/registro da execução/candidato têm coordenador único.

Agrupar código com a mesma dependência compartilhada antes de QA reduz freezes e
rodadas. Não produzir/instalar um pacote novo para cada teste ou caso. Correção após
QA muda snapshot/digest e invalida as lanes afetadas; ela não pode ser escondida
no “mesmo candidato”. Sem prazo, custo ou economia percentual inventados.

## 6. Estratégia de testes: reduzir repetição, não garantias

### O que continua obrigatório

- `lint`, `typecheck`, units e build **uma vez por snapshot de código entregue à
  QA**, no pacote real; incluir negativos/strict/patch. Nenhum gate é dispensado
  porque o core tem mesmo hash. O autor não executa o mesmo conjunto antes do QA.
- Snapshot/receipt novos quando fontes/tests/scripts/config/lock/deps mudarem.
  Não afrouxar `snapshot()` nem copiar receipts para fazer seleção de testes.
- Toda capacidade anunciada precisa de sua prova real/installed pertinente.
  Código igual não prova compatibilidade com nova dependência, driver ou backend.

### Matriz de impacto para as lanes caras

| Mudança no novo snapshot | Lanes que precisam ser executadas | Evidência que pode permanecer histórica, com justificativa |
| --- | --- | --- |
| Preparação comum/composição018–021 | Gates completos, autorização não SQL, DI/proxy, pg legado+contextual/RLS e consumer do composto | Não rerodar probes antigos da referência ou serviços externos consumidor NestJS externo |
| Novo postgres.js/lifecycle/typing | Driver real: auth/LOCAL/ACK, CRUD/raw, nested/falhas/reuse/concorrência; consumer e closure peers; pg sentinela de composição | Detalhe interno pg inalterado não vira prova postgres.js, mas suas fault campaigns antigas não precisam ser repetidas sem aresta afetada |
| Somente novos casos prepared/SQL/pooler | Casos novos na combinação exata, A/B/error/reuse e consumidor da superfície anunciada | CLI/parser/HTTP completos se imports/DI/driver/deps e respectivos outputs não foram afetados; registrar análise |
| Bull/BullMQ/Kafka/gRPC | Lane do transporte real + contexto + uma prova installed→executor/RLS pertinente; lifecycle do adapter | Não rodar todos os outros brokers ou todas as campanhas pg/CLI a cada transporte sem impacto comprovado |
| Keys/cache/HTTP cache | Codec/cache real, auth-before-hit, revogação/variações, HTTP e consumer; DB somente na composição cache→DB anunciada | CLI e cada broker não utilizados pela integração |
| Search | Backend/credenciais/ingest/hits/count/aggs/fetch-ID e consumer da integração | Cache/SQL/filas não passam a ser obrigatórios se não participam desse caminho |
| OTel/eventos/métricas | Provider/emitter/pool real conforme sinal, falhas/privacy/lifetime, optional peers e consumer | Campanhas SQL completas só por instalar exporter não se justificam se não há mudança/aresta afetada; manter sentinela de erro/retorno |
| Manifest/lock/tooling comum | Gates/pack/exports/optional-peer consumers; avaliar **dependências transitivas e outputs**, não só arquivos editados | Reúso de lane real anterior exige relação de inputs/deps/invariantes não afetados e revisão QA; nunca receipt antigo |
| Só docs | Links/IDs/hashes e revisão documental proporcional | Sem código/manifest/lock/config alterados, referenciar último gate identificado, sem rerun |

Essa matriz propõe seleção **manual revisada**, não um test selector novo ou
dispensa automática. `npm test` atual continua executando units globais. Fazer um
selector automático/particionar builds seria outro projeto e não é necessário
para começar a reduzir os E2Es repetidos.

### Reúso seguro de evidência e fechamento

Cada lane retida deve identificar seu candidato original e marcar **evidência
reutilizada**, com análise de dependência; não rebatizar como execução no tgz novo.
O candidato final exige pack/install/import/types/optional peers e testes de
composição próprios. Escolher subset com QA, não multiplicar cegamente todos os
drivers × transports × backends nem declarar suporte às combinações não medidas.

Separar compile/test/gate/pack/install de asserts de cenários. Um artefato por
freeze; instalações/recurso exclusivos por lane quando necessário; oracle e
cleanup na mesma execução. Não compartilhar DB transacional/estado de teste para
economizar setup, nem usar `.env`/serviços existentes. Falha de coletor é falha
própria: analisar raw antes de repetir runtime.

## 7. Pendências concretas antes de dizer “desenho exato congelado”

1. Assinatura/entrypoint do runtime não SQL e composição com reautorização SQL;
   ausência/nesting/closed/hot e igualdade de escopo canônico.
2. Reconciliar a base018/019+020/021 e fechar extensão DI driver-neutral, tokens e
   tipos sem expor capability/Pool. Preparação futura precisa autorização própria.
3. Pin/API pública postgres.js, compatibilidade de tipos RC.5 e prova de cleanup/
   prepare/ACK. Não substituir erro real por cast ou prometer que tudo será possível.
4. Enumerar objetos SQL X02: invoker views/functions a avaliar; definer/materialized
   views exigem fronteira própria. Não há lista universal de “objetos ampliados”.
5. Pins/modos PgBouncer e prepared; batch nativo versus pipeline de driver. Sem
   simular `db.batch` com loop/Promise.all e sem statement pooling no contrato
   multistatement atual. Só modos comprovados recebem claim.
6. Backend/pins de cache/search, métodos/TTL/key migration/ACL e operações search
   efetivamente aprovados; limite real de cardinalidade/payload/backlog/lifetime.
7. Escopo de transportes (incluindo Bull clássico/streaming/outros) e sinais X05;
   pins, manutenção/ownership e budgets de teste. Não decidir vendor por conveniência.

Não é possível preencher nomes/linhas finais de arquivos de adapters e garantir
zero revisões com essas decisões em aberto. O inventário indica as superfícies
necessárias e os bloqueadores; o freeze só será declarado quando eles fecharem.

## 8. Documentação, proveniência e registro

- Memória consultada: sim — decisões X02/baseline020/021 e histórico018/019;
  confronto com código/stories reais, sem confiar no snippet como prova.
- Grounded-docs: docs Drizzle índice `1.0`/páginas rolling, PostgreSQL drivers/batch,
  pg queries/prepared e postgres.js README rolling; **não são validação de pin
  novo**. RC.5 foi lido diretamente nas declarations/JS do retentor `x01-cli`.
- [pg prepared](https://node-postgres.com/features/queries),
  [postgres.js](https://github.com/porsager/postgres#transactions),
  [Drizzle PostgreSQL](https://orm.drizzle.team/docs/get-started-postgresql),
  [Drizzle batch](https://orm.drizzle.team/docs/batch-api) e
  [PgBouncer modes](https://www.pgbouncer.org/features.html).
  PgBouncer distingue protocol-level prepared com configuração própria de SQL
  PREPARE; statement pooling proíbe transações multistatement. Não generalizar
  documentação de um pooler gerenciado retornada pela busca a todo PgBouncer.
- Documentação X03–X05 da tarefa anterior reutilizada, com limites do índice Nestv11
  versus base12.3.3 preservados. Nenhuma biblioteca/backend novo instalado.
- Verificação desta entrega é documental/estática. Não houve novo lint/typecheck/
  unit/build/DB/consumer. QA020 R2/freeze38 continua histórico, não prova do futuro
  composto nem destas expansões. Registro: `.aiox/integrated-execution.json`.
