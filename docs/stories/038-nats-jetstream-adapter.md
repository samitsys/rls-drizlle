# Story038 — X03: adapter NATS/JetStream sobre o contrato de transporte

## Status, objetivo e autoridade

**Draft → Done — QA independente PASS (11/11/2026).** Decidida por instrução
direta do usuário ("NATS/JetStream"), continuação da sequência X03 e item
explicitamente adicionado ao roadmap por pedido do usuário na mesma sessão
("adicione tambem nats e JetStream"). Como BullMQ/Bull/Kafka (stories
035/036/037), reaproveita o contrato genérico já aprovado
(`TenantTransportAdapter`/`deliverWithAuthorization`, story028) sem
modificá-lo.

## Pesquisa real (fontes primárias)

- `registry.npmjs.org/nats/latest`: o pacote `nats` está **deprecated**
  upstream ("Package moved. Use @nats-io/transport-node from
  https://github.com/nats-io/nats.js"). Os sucessores mantidos ativamente
  são `@nats-io/transport-node`, `@nats-io/jetstream`, `@nats-io/nats-core`,
  todos na v3.4.0 real confirmada via `registry.npmjs.org/@nats-io/*/latest`
  — usados aqui, não o pacote legado.
- `hub.docker.com/_/nats`: imagem oficial Docker, tags simples
  `2.15.2-alpine3.22`; `-js` habilita JetStream, `-sd <dir>` define store
  dir (não usado aqui — sem volume, ver achado abaixo).
- Tipos reais inspecionados diretamente em `node_modules/@nats-io/*/lib/*.d.ts`
  (connect, JetStreamClient, Consumer/ConsumerMessages, JsMsg com
  ack()/nak()/headers, MsgHdrs com has()/get()/set(), AckPolicy/StorageType/
  RetentionPolicy). `GET /healthz` e `/varz` confirmados reais via container
  rodado manualmente antes de qualquer código.

## Achado real — bug de tipos na própria lib, não patchado

`npm run typecheck` falhou com 2 `TS2420` **dentro dos próprios `.d.ts`** de
`@nats-io/nats-core@3.4.0`:

```
msg.d.ts: Class 'MsgImpl' incorretamente implementa 'Msg'.
  headers: MsgHdrs|undefined vs MsgHdrs (sob exactOptionalPropertyTypes:true)
nats.d.ts: Class 'NatsConnectionImpl' incorretamente implementa 'NatsConnection'.
  info: ServerInfo|undefined vs ServerInfo
```

Confirmado por teste isolado: **qualquer** import nomeado único de
`@nats-io/nats-core` (ex.: só a função `headers`) já dispara os 2 erros —
`skipLibCheck:false` força a checagem do grafo de declaração inteiro
alcançável, não só do símbolo usado. É a mesma classe de problema do
ADR0013 (drizzle-rc5)/patch do Temporal, mas numa lib nova, fora do
multiconjunto fechado do waiver G3 ("novos erros/locais diferentes
bloqueiam"). Apresentado ao usuário com 2 caminhos (patch físico com nova
ADR, ou não suportar); **decisão do usuário: "se adapte para aceitar a lib
como ela é"** — não patchar `node_modules`.

**Solução aplicada:** `src/transport/nats.ts` e o teste de integração nunca
importam estaticamente de `@nats-io/nats-core`/`@nats-io/jetstream`.
`src/transport/nats.ts` declara apenas o formato estrutural mínimo que
realmente consome (`TenantJetStreamHeaders`/`TenantJetStreamMessage`,
local, correto); instâncias reais de `JsMsg`/`MsgHdrs` satisfazem essas
interfaces por estrutura em runtime (duck typing), provado pela lane real,
não por bater com os tipos públicos quebrados da lib. O teste de
integração carrega os 3 pacotes via `await import(especificadorLargo)`,
onde o especificador é uma `string` alargada (não um literal) — confirmado
empiricamente que isso impede o TypeScript de resolver estaticamente o
grafo de declaração do módulo (vira `any`), evitando os 2 TS2420 sem tocar
em `node_modules`. `npm run typecheck`/`build` ficam `CLEAN` (zero
diagnósticos, sem waiver).

## Objetivo

Adapter consumer-side `withTenantAuthorization` (`src/transport/nats.ts`)
com contexto em **header de mensagem** (`x-tenant-access`, igual ao Kafka).
Diferente do Kafka, JetStream tem **redelivery real por mensagem**
(ack/nak/ack_wait) — uma mensagem nunca "acked" pelo handler é reentregue
pelo próprio servidor, passando pelo mesmo wrapper de novo com autorização
fresca, prova equivalente ao retry real do BullMQ/Bull, mais forte que a
prova do Kafka (duas mensagens diferentes).

## Escopo e limites explícitos

- **Dentro:** `tests/support/nats-harness.ts` (novo harness, single-node
  `-js`, zero volumes/mounts — mais simples que Kafka), `src/transport/nats.ts`
  (adapter), teste de integração real com NATS/JetStream real +
  PostgreSQL+RLS real.
- **Fora:** múltiplos brokers/cluster, KV/Object Store, `eachBatch`
  equivalente (pull em lote), autenticação/TLS, patch físico de
  `@nats-io/nats-core` (recusado explicitamente pelo usuário).
- **Allowlist:** `packages/tenancy/tests/support/nats-harness.ts` (novo),
  `packages/tenancy/src/transport/nats.ts` (novo), `packages/tenancy/package.json`
  (peer `@nats-io/jetstream`/`@nats-io/nats-core` opcionais, dev deps —
  `@nats-io/transport-node` é dev-only, só usado pelo teste),
  `packages/tenancy/tests/nats-jetstream-transport.integration.ts` (novo),
  `packages/tenancy/scripts/run-tests.mjs`, `docs/compatibility.md`,
  `docs/stories/README.md`, esta story. Nenhuma mudança em
  `src/transport/{contracts,dispatch,temporal,bullmq,bull-classic,kafka}.ts`
  (frozen) nem em `node_modules`.

## Critérios de aceite

- AC1: mensagem sem header de contexto é rejeitada fail-closed antes de
  qualquer trabalho.
- AC2: mensagem com principal revogado é rejeitada.
- AC3: revogação entre a 1ª e a 2ª entrega da **mesma mensagem** via
  **redelivery real do JetStream** (ack_wait expira porque o handler
  lança um erro deliberado sem acked na 1ª tentativa) — 2ª entrega negada
  antes do processor rodar de novo (`processorCallCount` nunca chega a 2).
- AC4: mensagem autorizada executa uma transação RLS real
  (`createTenantDatabase`) dentro do handler.
- AC5: lane real executada contra Docker (NATS/JetStream real), zero
  resíduo confirmado em 2 rodadas.

## Checklist, parecer e parada

- [x] Testes de integração reais contra Docker.
- [x] Gates completos (lint/typecheck/build/test:tooling/npm test).
- [x] `docs/compatibility.md` atualizado.
- [x] QA independente.

## Dev Agent Record — autoria e execução real, 11/11/2026

### File List

- `packages/tenancy/tests/support/nats-harness.ts` (novo) — harness
  single-node (`nats:2.15.2-alpine3.22`, digest
  `sha256:afae2fdbe2e326c65e1246cb83b9d05d319188734f3bd577ac8072daae78a10f`),
  mesmo padrão de ownership/cleanup de `redis-harness.ts`, readiness via
  `wget` real (porta de monitor 8222, `/healthz`+`/varz`), zero
  volume/mount (confirmado: a imagem não declara `VOLUME`).
- `packages/tenancy/src/transport/nats.ts` (novo) — `TenantJetStreamHeaders`,
  `TenantJetStreamMessage` (tipos locais, não importados da lib),
  `tenantPublishHeaders`, `withTenantAuthorization`.
- `packages/tenancy/package.json` — `@nats-io/jetstream`/`@nats-io/nats-core`
  como peer opcionais + dev deps (3.4.0 exato); `@nats-io/transport-node`
  dev-only (teste real de conexão).
- `packages/tenancy/tests/nats-jetstream-transport.integration.ts` (novo) —
  lane real `nats-jetstream-transport`, pacotes carregados via
  `await import(especificadorLargo)`.
- `packages/tenancy/scripts/run-tests.mjs` — entrada adicionada.
- `docs/compatibility.md` — nova seção delimitada.

**Zero mudança em `src/transport/{contracts,dispatch,temporal,bullmq,bull-classic,kafka}.ts`**
(frozen) — confirmado por `git diff --stat`.

### Achados reais do processo

1. **Bug de tipos na lib** (`@nats-io/nats-core@3.4.0`) — descrito acima em
   detalhe; resolvido por isolamento via import dinâmico de especificador
   alargado, sem patch, por decisão explícita do usuário.
2. **`image.Config.Volumes`/`HostConfig.Tmpfs` ausentes (não `null`) na
   saída real do `docker inspect`** — diferente do padrão observado em
   `redis`/`kafka` (que retornam `null` explícito nesses campos quando
   vazios). A verificação inicial (`=== null`) rejeitava a imagem NATS
   real com `UNEXPECTED_IMAGE`. Corrigido para aceitar `null` OU
   `undefined` (`volumes === null || volumes === undefined`); os usos de
   `host.Tmpfs ?? {}` já toleravam ambos por usarem `??`. Descoberto e
   corrigido antes de qualquer execução bem-sucedida da lane — não
   mascarado, não reportado como falso-positivo.
3. **Erro transitório deliberado (AC3) precisa ser engolido pelo próprio
   loop do teste, não pelo BullMQ/Bull** — diferente das filas (que têm
   motor de retry próprio consumindo o erro internamente), aqui a
   iteração `for await` é nossa; o primeiro `throw` deliberado (não
   autorização) precisa ser capturado e ignorado explicitamente para o
   loop continuar aguardando a redelivery real, só a negação de
   autorização (2ª entrega) encerra o loop.

### Verificação

- `npm run lint` / `npm run typecheck` / `npm run build` — limpos, **zero
  diagnóstico** (não há waiver envolvido; `admission: CLEAN`,
  artifacts=118).
- `npm run test:tooling` — 37/37.
- `npm test` (suíte default) — 2270/2270, sem regressão.
- **Lane real `nats-jetstream-transport` rodada 2× contra Docker**: ambas
  idênticas —
  `{"ac1ac2":{"missing":"TENANT_TRANSPORT_CONTEXT_MISSING","denied":"TENANT_TRANSPORT_UNAUTHORIZED"},"ac3":{"firstAttemptRan":true,"secondAttemptDenied":true,"processorCallCount":1},"ac4":{"ok":true,"rows":1}}`.
  AC3 usa redelivery **real** do JetStream (`ack_wait:1s`, mensagem nunca
  acked na 1ª tentativa) — `processorCallCount` nunca chega a 2. Zero
  resíduo Docker confirmado manualmente (baseline/depois idênticos, 10
  containers pré-existentes de outras ferramentas, nenhum novo) após cada
  execução.

Memória consultada: sim (sessão corrente — ADR0018/028/035/036/037,
roadmap TSV, pesquisa real desta mesma conversa, decisão explícita do
usuário sobre não patchar `@nats-io/nats-core`). Stop: autoria, achado de
tipos resolvido por isolamento (não patch) e execução real entregues;
aguardando QA independente.

## QA Record — revisão independente, 11/11/2026

**Veredito: PASS.** Revisão feita por subagente QA (Quinn), independente do
autor desta implementação, com ceticismo máximo sobre a claim central
(bug de tipos + import dinâmico alargado). Nenhum resultado foi aceito por
transcrição; tudo abaixo foi reexecutado/reproduzido do zero por esta
revisora.

### Claim central (bug de tipos + import dinâmico) — reproduzida, CONFIRMADA

- `git diff --stat` confirmado vazio sobre todos os arquivos frozen listados
  no escopo (`contracts/dispatch/temporal/bullmq/bull-classic/kafka.ts`,
  `postgres-harness.ts`/`redis-harness.ts`/`kafka-harness.ts`). Nenhum script
  em `compat/` referencia `nats`; `mtimes` de
  `node_modules/@nats-io/*` uniformes (data do `npm ci`), sem evidência de
  edição posterior — `node_modules` não foi patchado.
- Leitura direta confirmou a inconsistência exata: `node_modules/@nats-io/nats-core/lib/core.d.ts`
  declara `Msg.headers?: MsgHdrs` e `NatsConnection.info?: ServerInfo`
  (propriedade opcional, sem `| undefined` explícito); `msg.d.ts`/`nats.d.ts`
  implementam com getters `get headers(): MsgHdrs | undefined` e
  `get info(): ServerInfo | undefined` — exatamente o descrito na story.
- **Reprodução independente do zero:** restaurei `src/transport/nats.ts`
  para uma versão mutada com `import { headers } from '@nats-io/nats-core'`
  (um único import nomeado não usado além de um probe), rodei
  `npm run typecheck` sob Node v26.13.0 — os **mesmos 2 `TS2420`** apareceram,
  nos mesmos arquivos/linhas (`msg.d.ts(3,22)`/`nats.d.ts(4,22)`), com a
  mesma mensagem (`MsgHdrs|undefined`/`ServerInfo|undefined` não atribuível
  à propriedade). Restaurei o arquivo original em seguida; `md5` idêntico ao
  original e `git diff --stat` voltou a vazio.
- Confirmado por `scripts/type-diagnostics.mjs`: `allowedDiagnostics` (G3)
  só contém 4 tuplas de `drizzle-orm` (`cockroach-core`/`pg-core`
  policies/roles) — nada de `@nats-io`; `nativeCheck()` exige
  `classification.admission === 'CLEAN'` sem fallback de waiver
  (`'Current checker requires CLEAN/native0 (no waiver fallback)'`) — ou
  seja, a única forma de passar o gate é zero diagnósticos, confirmado por
  leitura do próprio código do gate, não por alegação.
- Com o arquivo original restaurado (import dinâmico de especificador
  alargado), `npm run typecheck` e `npm run build` voltaram a
  `admission=CLEAN`, `accepted=0`, `unexpected=0` — confirmado por mim, não
  por transcrição. A técnica funciona exatamente como descrita: o
  especificador `string` não-literal (`TRANSPORT_NODE`/`JETSTREAM`/`NATS_CORE`
  tipados como `string`, não como literal) impede o TypeScript de resolver
  estaticamente o grafo de declaração quebrado.
- **Julgamento sobre a técnica:** legítima e honesta, não um workaround que
  esconde risco. Não desabilita `skipLibCheck`/`strict`/
  `exactOptionalPropertyTypes` globalmente, não toca `node_modules`, e não
  finge segurança de tipos que não existe — ela move a fronteira de
  verificação estática para `TenantJetStreamHeaders`/`TenantJetStreamMessage`
  (tipos locais), que **confirmei estruturalmente fiéis** por leitura direta
  de `core.d.ts` (`MsgHdrs.get/set/has`) e `jetstream/lib/jsmsg.d.ts`
  (`JsMsg.headers: MsgHdrs | undefined` como campo **obrigatório** com união
  explícita — não `?:` opcional — o que já evita reintroduzir o mesmo padrão
  quebrado do `nats-core` no código local; `ack()`/`nak(millis?)`/`data`
  batem exatamente). A lane real (AC3/AC4) prova o comportamento runtime
  usando instâncias **reais** de `JsMsg`/`MsgHdrs` (via `consumer.consume()`
  e `nats.headers()` reais, carregados pelo import dinâmico), não fakes —
  a prova é empírica, não um ato de fé nos tipos públicos quebrados da lib.

### Adapter (`src/transport/nats.ts`)

- `withTenantAuthorization` só chama `resolvedMsg.ack()` **depois** de
  `await handler(...)` resolver, na mesma callback de `deliverWithAuthorization`;
  se o handler lança (1ª tentativa do AC3) ou a autorização nega (nunca chega
  a chamar `handle`), `ack()`/`nak()` nunca rodam — confirmado por leitura
  do fluxo completo, consistente com ADR0018 decisão1 (política de
  redelivery fica com o próprio servidor).
- `readAccess`/`tenantPublishHeaders` tratam header ausente
  (`!msg.headers?.has(HEADER)`) e JSON malformado/sem `tenantId`
  (`try/catch` + checagem de forma) como ausência de contexto — fail-closed
  via `TENANT_TRANSPORT_CONTEXT_MISSING`, nunca lançam exceção não tratada.

### AC3 (redelivery real) — escrutinado linha a linha

- `ack_wait: 1_000_000_000` ns = 1s no consumer (`ack_policy: 'explicit'`):
  confirmado no código como o parâmetro que faz o JetStream reentregar a
  **mesma** mensagem (não uma nova) quando o handler nunca chama `ack()`/`nak()`
  na 1ª tentativa.
- O `authorizer` de teste muda de estado real (`authorizeCalls===1` autoriza,
  demais negam) e `deliverWithAuthorization` (núcleo frozen, já aprovado)
  chama `authorizer.authorize()` **antes** de invocar `handle`/`handler` —
  logo, na 2ª entrega, a negação ocorre e lança `TenantTransportError`
  **antes** de `processorCallCount` ser incrementado de novo. Isso é
  garantido pela ordem do código em `dispatch.ts`, não inferido apenas pelo
  JSON observado — e o JSON (`processorCallCount:1` em 2 execuções
  independentes minhas) confirma empiricamente.
- O `catch` do loop de teste que engole
  `error.message === 'transient-failure-forces-real-jetstream-redelivery'`
  é específico (mensagem longa e descritiva, não um match genérico) —
  **achado não bloqueante**: comparação por string de mensagem é
  estruturalmente frágil (um refactor que mude o texto quebraria o teste
  silenciosamente mascarando um erro diferente), mas o risco prático é baixo
  porque é código de teste privado, não produção, e a mensagem é longa o
  suficiente para não colidir por acidente com outro erro real.
- AC4: `createTenantDatabase`/`sqlTestSchema`/`RLS_PROFILES` reutilizados
  sem modificação (frozen, `git diff --stat` vazio) — confirmado.

### Harness Docker novo (`nats-harness.ts`) — mesmo rigor do kafka-harness.ts já corrigido

- `docker image inspect nats:2.15.2-alpine3.22 --format '{{.Id}}'` reproduzido
  por mim: `sha256:afae2fdbe2e326c65e1246cb83b9d05d319188734f3bd577ac8072daae78a10f`
  — idêntico ao `IMAGE_ID` hardcoded. `RepoDigests` bate (`nats@sha256:...`
  mesmo digest). Arquitetura `arm64`.
- `verifyContainer` replica o mesmo conjunto de checagens do
  `kafka-harness.ts`/`redis-harness.ts` **já corrigidos** (pós F037-QA-02):
  `Binds`/`VolumesFrom`/`Tmpfs`/`container.Mounts` (`UNSAFE_MOUNT`),
  `PortBindings`/`NetworkSettings.Ports` (`UNSAFE_ENDPOINT`), cruzamento de
  `NetworkSettings.Networks[nome].NetworkID` com o id de rede esperado
  (`NETWORK_MISMATCH`). Não repete a lacuna da story037 original.
- **Achado `Config.Volumes`/`HostConfig.Tmpfs` ausentes (não `null`) —
  reproduzido por mim, independentemente confirmado:**
  `docker image inspect nats:2.15.2-alpine3.22` (sem `--format`), parseado
  via JSON puro, mostra a chave `Volumes` **ausente** de `Config` (não
  presente com valor `null`) — diferente de `--format '{{json .Config.Volumes}}'`,
  que força serialização `null` mesmo quando a chave não existe no JSON cru
  (comportamento do `text/template` do Go, não do Docker). Criei um
  container real (`docker create`) e confirmei que `HostConfig.Tmpfs`
  também vem **ausente** (não `{}`) — o uso de `host.Tmpfs ?? {}` no harness
  é necessário e correto (sem o fallback, `object(undefined)` lançaria
  `INVALID_RESPONSE`); em `kafka-harness.ts`/`redis-harness.ts`,
  `host.Tmpfs` é acessado sem `?? {}` porque nessas imagens a chave vem
  presente. Ajuste correto, não inventado.
- `docker image inspect nats:2.15.2-alpine3.22 --format '{{json .Config.Volumes}}'`
  confirmado `null` (a imagem realmente não declara nenhum `VOLUME`) —
  sustenta por que o harness não precisa de tmpfs/mount (diferente do Kafka,
  que declara 3 volumes anônimos próprios).
- Readiness probe (`wget` via `docker exec` contra `/healthz` e `/varz` na
  porta 8222) testado manualmente por mim com um container criado à parte:
  `/healthz` retornou `{"status":"ok"}` real e `/varz` retornou
  `version: "2.15.2"` real (batendo com a tag da imagem) — oracle real do
  próprio processo `nats-server`, não um canário fraco (não é apenas "porta
  aberta").
- A porta do NATS é alocada dinamicamente pelo próprio Docker
  (`--publish 127.0.0.1::4222/tcp`) e **lida de volta** via `docker inspect`
  (`this.port` é derivado do `NetworkSettings.Ports` real, não de um probe
  prévio de porta livre) — isso evita por desenho a race condition de
  `freePort()` que gerou o achado F037-QA-03 no Kafka original.

### Reexecução independente de todos os gates (Node v26.13.0)

- `npm run lint` — limpo.
- `npm run typecheck` — `admission=CLEAN`, `accepted=0`, `unexpected=0`,
  `nativeExit=0` (sem waiver).
- `npm run pretest` — `admission=CLEAN`, `artifacts=146`.
- `npm run build` — `admission=CLEAN`, `artifacts=118`.
- `npm run test:tooling` — **37/37**, `fail=0`.
- `npm test` (suíte default) — **2270/2270**, `fail=0`, ~102s wall-clock.
- `node scripts/run-tests.mjs nats-jetstream-transport` rodado **2×
  independentes** por esta revisora: ambas produziram o mesmo JSON —
  `{"ac1ac2":{"missing":"TENANT_TRANSPORT_CONTEXT_MISSING","denied":"TENANT_TRANSPORT_UNAUTHORIZED"},"ac3":{"firstAttemptRan":true,"secondAttemptDenied":true,"processorCallCount":1},"ac4":{"ok":true,"rows":1}}`.

### Resíduo Docker

- Baseline capturado antes de qualquer execução minha (`docker ps -a`/
  `docker network ls`): 11 containers pré-existentes (nenhum `rls038-*`),
  4 redes. Após as 2 execuções da lane: nenhum container/rede novo com o
  padrão de ownership `rls038-*` restou — zero resíduo do harness desta
  story, nas 2 rodadas.
- **Observação ambiental não atribuível a esta story:** entre meu baseline
  e a verificação após a 1ª execução, o container pré-existente
  `external-consumer-c404-pg` (nome/rótulo sem qualquer relação com o padrão
  `rls038-*`/`OWNER_KEY` deste harness) desapareceu do `docker ps -a`. O
  mecanismo de cleanup desta story só localiza/remove recursos pelo seu
  próprio token aleatório (`listed(..., byName: true)` filtra por
  `label=dev.rls-drizzle.run-038=<token>`), tornando estruturalmente
  impossível que o código desta story tenha removido esse container. O
  SessionStart desta sessão já indicava outra sessão `claude-code` ativa
  neste mesmo projeto (`e6dbc4fc-...`) — mais provável explicação é
  atividade concorrente dela, não desta story. Registrado por
  transparência; não bloqueante e não contado como resíduo da lane.
- `ps aux | grep -iE "run-tests|npm test|node.*nats"` vazio ao final —
  nenhum processo próprio pendurado.

### Achados

Nenhum bloqueante. 1 observação não bloqueante (AC3: catch por string de
mensagem é estruturalmente frágil em código de teste privado, risco baixo).
A observação ambiental do Docker acima é registrada por transparência, não
como achado da story.

### Conclusão

Todas as 5 ACs demonstradas e reproduzidas de forma idêntica em 2 execuções
independentes desta revisora. A claim central (bug de tipos real na lib +
isolamento via import dinâmico alargado, sem patch) foi tratada com máximo
ceticismo e **confirmada por reprodução independente**, não aceita por
transcrição. Harness Docker novo com o mesmo rigor dos harnesses já
corrigidos (kafka/redis), sem repetir a lacuna F037-QA-02. Gate:
`docs/qa/gates/038-nats-jetstream-adapter.yml`.
