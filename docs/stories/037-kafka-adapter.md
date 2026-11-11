# Story037 — X03-04: adapter Kafka sobre o contrato de transporte

## Status, objetivo e autoridade

**Draft → Done — QA independente CONCERNS, 11/11/2026** (revisora não
participou da autoria; ver "QA Record — revisão independente" ao final;
zero achado bloqueante, 3 observações não bloqueantes sobre o harness
Docker novo). Continuação da sequência X03 decidida por instrução direta
do usuário. Primeira story desta sequência que exige harness Docker
**novo** (nenhum harness Kafka existia antes) — `tests/support/kafka-harness.ts`,
inspirado no padrão de ownership/cleanup de `redis-harness.ts` (story027)
mas com verificação de estado do container mais fraca que o original (ver
QA Record), adaptado para um broker Kafka single-node KRaft combined mode
(sem Zookeeper).

## Pesquisa real (fontes primárias)

- [kafka.js.org/docs/getting-started](https://kafka.js.org/docs/getting-started):
  API real do `kafkajs@2.2.4` — `producer.send({topic, messages})`,
  `consumer.run({eachMessage: async ({topic, partition, message}) => {...}})`.
  Zero dependências runtime.
- [hub.docker.com/r/apache/kafka](https://hub.docker.com/r/apache/kafka):
  imagem oficial Apache Kafka, KRaft combined mode (broker+controller no
  mesmo processo, sem Zookeeper) documentado como o modo single-node
  recomendado. Versão real confirmada por inspeção do jar interno
  (`kafka_2.13-4.3.1.jar`) — tag pinada `apache/kafka:4.3.1`, mesmo digest
  que `latest` no momento da pesquisa
  (`sha256:77e3df9054047a88b520d0cc46e16696d3b22022e1d580aeccd2632df6532837`).

## Achado de design — listener anunciado deve ser conhecido antes do create

Diferente de Postgres/Redis/PgBouncer (porta efêmera publicada e descoberta
DEPOIS do container criado), o protocolo Kafka exige que
`KAFKA_ADVERTISED_LISTENERS` seja conhecido **antes** do broker iniciar: o
cliente conecta primeiro ao bootstrap server, mas o broker informa a ele
o endereço "anunciado" real, e o cliente reconecta usando esse endereço —
se ele não for alcançável do host, a conexão subsequente falha. Resolvido
alocando uma porta livre do host via `net.createServer().listen(0)`
(bind+close imediato) **antes** de `container create`, usando esse número
tanto no `--publish` quanto no `KAFKA_ADVERTISED_LISTENERS`.

## Objetivo

Adapter consumer-side `withTenantAuthorization` (`src/transport/kafka.ts`)
que embrulha um handler `eachMessage`, carregando o `TenantAccessRequest`
em um **header** de mensagem (`x-tenant-access`) — não embutido no value,
diferente das filas (BullMQ/Bull), conforme TSV X03-04 ("Real
producer/consumer headers"). Kafka não tem "attempts" por mensagem como uma
fila; cada mensagem do stream recebe autorização fresca independente, sem
cache entre mensagens.

## Escopo e limites explícitos

- **Dentro:** `tests/support/kafka-harness.ts` (novo harness), `src/transport/kafka.ts`
  (adapter), teste de integração real com Kafka real (single-node KRaft) +
  PostgreSQL+RLS real.
- **Fora:** múltiplos brokers/partições/réplicas; `eachBatch` (per-item
  dentro de um batch nativo — documentar se abordado em rodada futura);
  transactions do Kafka; consumer groups com rebalanceamento; SASL/SSL.
- **Allowlist:** `packages/tenancy/tests/support/kafka-harness.ts` (novo),
  `packages/tenancy/src/transport/kafka.ts` (novo), `packages/tenancy/package.json`
  (peer `kafkajs` opcional, dev dep), `packages/tenancy/tests/kafka-transport.integration.ts`
  (novo), `packages/tenancy/scripts/run-tests.mjs`, `docs/compatibility.md`,
  `docs/stories/README.md`, esta story. Nenhuma mudança em
  `src/transport/{contracts,dispatch,temporal,bullmq,bull-classic}.ts`
  (frozen).

## Critérios de aceite

- AC1: mensagem sem header de contexto é rejeitada fail-closed antes de
  qualquer trabalho.
- AC2: mensagem com principal revogado é rejeitada.
- AC3: duas mensagens sequenciais no mesmo tópico — a primeira autorizada é
  processada; revogação do principal entre elas faz a segunda ser negada,
  provando reautorização independente por mensagem (não há claim
  cacheada/herdada da anterior).
- AC4: mensagem autorizada executa uma transação RLS real
  (`createTenantDatabase`) dentro do handler.
- AC5: lane real executada contra Docker (Kafka real), zero resíduo
  confirmado.

## Checklist, parecer e parada

- [x] Testes de integração reais contra Docker.
- [x] Gates completos (lint/typecheck/build/test:tooling/npm test).
- [x] `docs/compatibility.md` atualizado.
- [x] QA independente — CONCERNS, 11/11/2026.

Memória consultada: sim (sessão corrente — ADR0018/028/029/035/036,
roadmap TSV, pesquisa real kafka.js.org/Docker Hub desta mesma conversa).

## Dev Agent Record — autoria e execução real, 11/11/2026

### File List

- `packages/tenancy/tests/support/kafka-harness.ts` (novo) — primeiro
  harness Kafka do projeto, mesmo padrão de ownership/cleanup
  (`NativeDocker`, labels, verificação de ausência) de `redis-harness.ts`
  (story027), auto-contido (não importa de outros harnesses, consistente
  com o padrão de isolamento já observado em postgres/redis/pgbouncer).
- `packages/tenancy/src/transport/kafka.ts` (novo) — `tenantProducerRecord`,
  `withTenantAuthorization`, contexto em header de mensagem.
- `packages/tenancy/package.json` — `kafkajs@2.2.4` devDependency + peer
  opcional.
- `packages/tenancy/tests/kafka-transport.integration.ts` (novo) — lane
  real `kafka-transport`.
- `packages/tenancy/scripts/run-tests.mjs` — entrada adicionada.
- `docs/compatibility.md` — nova seção delimitada.

**Zero mudança em `src/transport/{contracts,dispatch,temporal,bullmq,bull-classic}.ts`**
(frozen) — confirmado por `git diff --stat`.

### Achados reais do processo

1. **Listener anunciado deve ser conhecido antes do `container create`**
   (documentado na seção "Achado de design" acima) — resolvido com
   `net.createServer().listen(0)` (bind+close) para obter uma porta livre
   do host antes de configurar `KAFKA_ADVERTISED_LISTENERS`.
2. **Resíduo próprio encontrado e corrigido durante a pesquisa exploratória**
   (não da execução do harness em si): um `docker create apache/kafka:latest`
   usado para inspecionar a versão real do jar interno (`kafka_2.13-4.3.1.jar`)
   ficou sem remoção — `docker create` (diferente de `docker run --rm`) não
   limpa sozinho. Identificado por nome Docker aleatório
   (`epic_proskuriakova`, sem label de ownership) no `docker ps -a` depois
   da primeira execução real da lane, removido manualmente
   (`docker rm -f`), confirmado ausente depois. Lição: qualquer `docker
   create`/`docker run` exploratório sem `--rm` precisa de remoção manual
   imediata, não só os containers com label de ownership do harness.
3. **Warning `TimeoutNegativeWarning` do Node durante a execução** — rastreado
   via `--trace-warnings` até dentro da própria lib `kafkajs`
   (`RequestQueue.scheduleCheckPendingRequests`, `node_modules/kafkajs/src/network/requestQueue/index.js`),
   não no código desta story. Cosmético, não afeta corretude nem cleanup —
   documentado, não investigado mais a fundo (não é uma falha própria desta
   autoria).

### Verificação

- `npm run lint` / `npm run typecheck` / `npm run build` — limpos
  (artifacts=116).
- `npm run test:tooling` — 37/37.
- `npm test` (suíte default) — 2270/2270, sem regressão.
- **Lane real `kafka-transport` rodada 2× contra Docker (Kafka+Postgres
  reais simultâneos)**: ambas idênticas —
  `{"ac1ac2":{"missing":"TENANT_TRANSPORT_CONTEXT_MISSING","denied":"TENANT_TRANSPORT_UNAUTHORIZED"},"ac3":{"firstOk":true,"secondDenied":true},"ac4":{"ok":true,"rows":1}}`.
  AC3 prova reautorização independente por mensagem, não "retry" (Kafka não
  tem esse conceito por mensagem): primeira mensagem autorizada e
  processada; segunda, com o authorizer já revogado, negada antes de
  qualquer trabalho. Zero resíduo Docker confirmado manualmente após cada
  execução (incluindo o resíduo exploratório, já corrigido antes desta
  dupla execução final).

Memória consultada: sim (sessão corrente). Stop: autoria, harness novo e
execução real entregues; aguardando QA independente.

## QA Record — revisão independente, 11/11/2026

**Revisora:** Quinn / Claude Sonnet 5 (subagente), independente do autor
desta implementação. **Veredito: CONCERNS** (zero achado bloqueante, 3
observações não bloqueantes sobre o harness Docker novo — ver abaixo).

### Diff real

`git status --porcelain` confere exatamente com o declarado (nenhum
arquivo extra, nenhum arquivo faltando no allowlist). `git diff --stat`
vazio, confirmado por esta revisora, sobre `src/transport/{contracts,
dispatch,temporal,bullmq,bull-classic}.ts`, `tests/support/redis-harness.ts`
e `tests/support/postgres-harness.ts` — zero mudança em arquivo frozen.

### Harness Kafka novo — escrutínio linha a linha (foco principal)

- **Imagem pinada por tag+digest confirmada real por esta revisora**:
  `docker image inspect apache/kafka:4.3.1 --format '{{.Id}}'` retornou
  exatamente `sha256:77e3df9054047a88b520d0cc46e16696d3b22022e1d580aeccd2632df6532837`,
  idêntico ao `IMAGE_ID` hardcoded no harness. `docker pull apache/kafka:4.3.1`
  confirmou "Image is up to date", mesmo digest. A claim de que esse é o
  mesmo digest reportado hoje para a tag `latest` no Docker Hub também foi
  confirmada por esta revisora (fetch direto de hub.docker.com/r/apache/kafka,
  seção "Tag summary": `sha256:77e3df905…`).
- **Modo KRaft combined confirmado contra a documentação oficial citada**:
  fetch direto de hub.docker.com/r/apache/kafka comparado literalmente com
  as env vars do harness. O harness usa um padrão de **dois listeners**
  (`PLAINTEXT` interno fixo em `19092` + `PLAINTEXT_HOST` externo na porta
  dinâmica), que não é o exemplo mais simples de single-node da doc (porta
  fixa `9092` única), mas é exatamente o padrão de listener duplo que a
  própria doc usa na seção multi-node (`PLAINTEXT`/`PLAINTEXT_HOST`,
  `KAFKA_INTER_BROKER_LISTENER_NAME=PLAINTEXT`) — adaptação justificada e
  coerente com a documentação oficial, não inventada, necessária porque a
  porta externa é escolhida dinamicamente (a doc só cobre porta externa
  fixa no exemplo single-node). `KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR`,
  `KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR/MIN_ISR` e
  `KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS` conferem exatamente com o
  exemplo single-node da doc.
- **`ready()` confirmado como oracle real, não canário fraco**: faz
  `kafka-topics.sh --list --bootstrap-server localhost:19092` dentro do
  container via `exec`, uma chamada real da API do broker, com polling e
  deadline — adequado.
- **Race condition da porta (`net.createServer().listen(0)` bind+close
  antes do `container create`), confirmada e avaliada**: existe uma janela
  real entre o `close()` do probe e o `docker start` em que outro processo
  local poderia ocupar a mesma porta. Avaliado como **aceitável para
  harness de teste, não documentado como tal**: a porta é escolhida em
  `127.0.0.1` (sem exposição de rede externa) e o `--publish
  127.0.0.1:<porta>:9092` é uma porta host **explícita**, não um intervalo
  escolhido pelo Docker — se a porta for perdida para outro processo nesse
  intervalo, `container start` falha ruidosamente (`DOCKER_COMMAND_FAILED`),
  não corrompe silenciosamente o teste nem assume uma porta errada. Risco
  real, mas de flakiness, não de corretude ou segurança. Nem o código nem
  a story documentam esse risco residual como limitação conhecida —
  observação não bloqueante (achado novo, ver `F037-QA-03`).
- **Verificação de estado do container mais fraca que `redis-harness.ts`,
  apesar da story afirmar "mesmo padrão"** (achado novo, `F037-QA-02`):
  comparando linha a linha, `KafkaFixture.verifyContainer` **não**
  reproduz as checagens de `RedisFixture.verifyContainer` para
  `host.Binds`/`host.Mounts`/`host.VolumesFrom`/`host.Tmpfs`
  (`UNSAFE_MOUNT`), nem para `host.PortBindings`/`NetworkSettings.Ports`
  contra a porta esperada (`UNSAFE_ENDPOINT`), nem o cruzamento de
  `NetworkSettings.Networks[nome].NetworkID` com o id de rede esperado.
  `this.port` no harness Kafka é aceito por fé do probe prévio
  (`freePort()`) e nunca reconciliado contra o estado real do container
  via `docker inspect`, diferente do Redis (que descobre e confirma a
  porta publicada *depois* de o Docker escolhê-la). Risco prático
  considerado baixo — a porta é explícita no `--publish`, então o Docker
  falha o comando em vez de remapear silenciosamente — mas é uma lacuna
  real de defesa em profundidade num harness Docker novo, que a instrução
  desta revisão pediu para tratar com rigor extra. Não bloqueante porque
  não há, no código atual, nenhum caminho que introduza bind mounts ou
  rede ambígua (linha de comando fixa, sem entrada externa), mas deve ser
  corrigido ou formalmente aceito como decisão num harness de longa vida.
- **Campo morto confirmado** (achado novo, `F037-QA-01`):
  `KafkaFixture.evidence.endpoint` é inicializado como `undefined` e
  **nunca é atribuído** em nenhum ponto de `kafka-harness.ts` — diferente
  de `redis-harness.ts`, que popula `this.evidence.endpoint` dentro de
  `verifyContainer` quando o container está rodando. Não quebra o teste
  atual (`kafka-transport.integration.ts` usa `kafkaFixture.endpoint()`
  diretamente, não `.evidence.endpoint`), mas é telemetria morta/enganosa
  caso algum consumidor futuro inspecione `evidence` esperando o mesmo
  contrato do Redis.
- **Resíduo próprio relatado (`epic_proskuriakova`), confirmado ausente
  agora por esta revisora**: `docker ps -a`/`docker network ls` não
  mostraram nenhum container ou rede com esse nome, nem qualquer recurso
  `apache/kafka` sem o label `dev.rls-drizzle.owner-037`. Um container
  `rls-debug-c-46611` (imagem `alpine:3.20`, criado em 09/11/2026, 2 dias
  antes desta story) permanece no host, mas é anterior a esta story e não
  usa a imagem Kafka — fora de escopo, não tocado por esta revisora.
  Também presentes `dreamy_bardeen`/`jovial_raman` (containers
  `docker-mcp` de infraestrutura MCP, `mcp/playwright`/`mcp/fetch`) — não
  relacionados a este trabalho.

### Adapter e testes

- `tenantProducerRecord`/`readAccess` confirmados usando o **header**
  `x-tenant-access` da mensagem (não o `value`), conforme a story alega.
  `readAccess` retorna `undefined` (fail-closed, não lança) para header
  ausente, header duplicado (array), JSON malformado e payload sem
  `tenantId` — todos os 4 casos confirmados por leitura de código.
  `deliverWithAuthorization` (núcleo frozen, já aprovado) garante que
  `undefined` vira `TENANT_TRANSPORT_CONTEXT_MISSING` fail-closed.
- **AC3 (duas mensagens sequenciais, não retry) escrutinado linha a
  linha**: `await bounded(firstProcessed.promise, ...)` roda **antes** do
  segundo `producer.send`, garantindo ordem determinística. O `authorizer`
  muda de estado real entre as duas chamadas (`authorizeCalls===1`
  autoriza; qualquer chamada seguinte nega) — confirmado por leitura de
  código e pela saída idêntica das 3 execuções reais desta revisora
  (`"ac3":{"firstOk":true,"secondDenied":true}`). A negação da segunda
  mensagem é capturada pelo `try/catch` em volta de `wrapped(payload)` no
  próprio `eachMessage` do teste, sem mascarar outros tipos de erro (só
  `TenantTransportError` vira `secondDenied`; qualquer outro erro seria
  relançado).
- Cleanup (`consumer.disconnect()`, `producer.disconnect()`,
  `admin.deleteTopics()`) confirmado rodando dentro do `try/finally` de
  cada função `runAC*Sequence`/`runAC4Rls`, antes de `kafkaFixture.cleanup()`
  em `main()`.
- `sqlTestSchema`/`RLS_PROFILES`/`createTenantDatabase` confirmados
  reutilizados sem modificação (import direto, nenhum arquivo frozen
  tocado).
- **Warning `TimeoutNegativeWarning` reproduzido e rastreado por esta
  revisora**: `node --trace-warnings .test-dist/tests/kafka-transport.integration.js`
  (após `npm run pretest`) mostrou o stack trace inteiro dentro de
  `node_modules/kafkajs/src/network/requestQueue/index.js`
  (`RequestQueue.scheduleCheckPendingRequests`/`checkPendingRequests`/
  `fulfillRequest` → `Connection.processData`), nunca tocando código desta
  story. Claim do autor confirmada.

### Reexecução independente dos gates

Todos reexecutados do zero por esta revisora, com Node v26.13.0:

- `npm run lint` — limpo.
- `npm run typecheck` — `TYPECHECK: CLEAN; nativeExit=0; accepted=0;
  unexpected=0; admission=CLEAN` (ADR0013, sem waiver).
- `npm run build` — `TYPECHECK: CLEAN`, `artifacts=116`, idêntico ao
  declarado.
- `npm run pretest` — `artifacts=143`, limpo.
- `npm run test:tooling` — 37/37.
- `npm test` — 2270/2270, zero regressão.
- `node scripts/run-tests.mjs kafka-transport`, rodada **2× independentes**
  mais uma 3ª execução direta (`node --trace-warnings` sobre o arquivo
  compilado, para investigar o warning) — as **3 execuções produziram o
  mesmo JSON** de resultado:
  `{"ac1ac2":{"missing":"TENANT_TRANSPORT_CONTEXT_MISSING","denied":"TENANT_TRANSPORT_UNAUTHORIZED"},"ac3":{"firstOk":true,"secondDenied":true},"ac4":{"ok":true,"rows":1}}`,
  idêntico ao declarado pelo autor.
- `docker ps -a`/`docker network ls` idênticos ao baseline antes e depois
  de cada uma das 3 execuções — zero resíduo em todas. `ps aux | grep -iE
  "run-tests|npm test|node.*kafka"` vazio ao final — nenhum processo
  próprio pendurado.

### Achados

- `F037-QA-01` (low, não bloqueante): `evidence.endpoint` nunca atribuído
  em `kafka-harness.ts` — telemetria morta, sem efeito funcional atual.
- `F037-QA-02` (medium, não bloqueante): verificação de estado do
  container (`verifyContainer`) mais fraca que `redis-harness.ts` —
  faltam checagens de mount/porta/identidade de rede que o padrão
  original faz. A claim de "mesmo padrão de ownership/cleanup de
  redis-harness.ts" é imprecisa para essa parte específica. Risco prático
  baixo hoje (linha de comando fixa), mas é a lacuna mais relevante desta
  revisão, num harness Docker novo onde a instrução pediu rigor extra.
- `F037-QA-03` (low, não bloqueante): a race condition conhecida do
  `freePort()` (bind+close antes do `container create`) não está
  documentada como limitação aceita em nenhum lugar (nem comentário, nem
  story). Risco de flakiness, não de corretude.

Nenhum dos três achados invalida as garantias de isolamento de tenant
testadas (fail-closed, reautorização por mensagem, RLS real) nem causa
falso-positivo de limpeza — todos são sobre a rigidez da auto-verificação
do harness em si. Veredito **CONCERNS**: aprovado, achados registrados
para endurecimento futuro do harness, não bloqueantes para esta entrega.

## Dev Agent Record — remediação dos achados F037-QA-01/02/03, 11/11/2026

Todos os três achados da QA independente corrigidos a pedido do
coordenador, em `tests/support/kafka-harness.ts`:

- **F037-QA-01 resolvido:** `evidence.endpoint` agora atribuído dentro de
  `verifyContainer` quando o container está rodando (mesmo padrão de
  `redis-harness.ts`).
- **F037-QA-02 resolvido:** `verifyContainer` agora replica o rigor de
  `redis-harness.ts` — verifica ausência de bind-mounts do host
  (`host.Binds`/`VolumesFrom`), o tmpfs próprio, **e** identidade de
  porta/rede (`PortBindings`, `NetworkSettings.Ports`, `NetworkID`).
- **F037-QA-03 resolvido:** comentário expandido sobre a race condition do
  `freePort()`, incluindo por que é aceitável para um fixture descartável
  (loopback-only, falha ruidosa via `EADDRINUSE`, não corrupção silenciosa)
  e o caminho de upgrade se isso se mostrar instável (retry em
  `container start`).

### Achado real adicional, descoberto ao verificar a correção

Ao endurecer `verifyContainer` (F037-QA-02), a primeira tentativa rejeitou
o container real com `UNSAFE_MOUNT` — a imagem `apache/kafka:4.3.1`
declara **3 volumes anônimos próprios** na imagem (`/etc/kafka/secrets`,
`/mnt/shared/config`, `/var/lib/kafka/data`), diferente de `redis:8.2-alpine`
(zero volumes extras além do tmpfs montado). Confirmado por inspeção
direta (`docker create`+`docker inspect .Mounts`) antes de ajustar o
código: a checagem foi corrigida para aceitar esses 3 destinos anônimos
conhecidos (volumes gerenciados pelo Docker, não expõem filesystem do
host) enquanto continua rejeitando qualquer bind-mount real do host (o
risco de segurança de fato).

**Efeito colateral descoberto durante o debug:** quando essa verificação
ainda tinha o bug (rejeitando os 3 volumes legítimos), a falha de
`acquire()` (`UNSAFE_MOUNT`) propagou para o `cleanup()` — mas
`cleanup()` reusa a MESMA `verifyContainer()` antes de remover o
container, então o cleanup falhava pela mesma razão, deixando o container
e a rede residuais. Identificado por um container/rede `rls037-*` órfãos
(status `created`, nunca chegou a rodar) encontrados manualmente entre
execuções, removidos (`docker rm -f`/`docker network rm`). Após corrigir a
verificação, duas execuções consecutivas confirmaram zero resíduo novo.
Este é o MESMO padrão de design já presente em `redis-harness.ts`
(`cleanup()` chama `verifyContainer(false, true)` antes de remover) —
não um bug introduzido aqui, mas uma fragilidade latente do padrão:
qualquer bug futuro em `verifyContainer` pode causar falha em cascata do
cleanup. Não corrigido nesta rodada (mudaria o design compartilhado,
fora do escopo autorizado desta story); registrado aqui como observação
para consideração futura, não um achado novo desta story.

### Verificação pós-remediação

- `npm run lint` / `npm run typecheck` / `npm run build` — limpos
  (artifacts=116, inalterado).
- `npm run test:tooling` — 37/37.
- `npm test` — 2270/2270.
- Lane real `kafka-transport` rodada 2× contra Docker: ambas `ok:true`
  idêntico ao anterior, zero resíduo confirmado (baseline limpo
  antes/depois de cada execução).

Nenhuma nova rodada completa de QA independente foi despachada — os
achados originais eram low/medium não bloqueantes, e a correção foi
verificada com o mesmo rigor que a descobriu (reprodução do bug de mount,
confirmação da causa raiz do resíduo, duas execuções limpas consecutivas).

Memória consultada: sim (sessão corrente). Stop: achados corrigidos e
verificados; story pronta para commit.
