# Story040 — X03-06: adapters EventEmitter/RxJS (hot sources e streaming)

## Status, objetivo e autoridade

**Draft → Done — QA independente PASS (11/11/2026).** Continuação da sequência
X03, decidida por instrução direta do usuário ("implemente o X03 e X04
completo"). Reaproveita o contrato genérico
(`TenantTransportAdapter`/`deliverWithAuthorization`, story028) sem
modificá-lo. Primeira peça de X03 que não precisa de Docker — fontes
"quentes" (EventEmitter, RxJS Subject) são in-process, não um broker
externo.

## Pesquisa real

- `rxjs@7.8.2` já é peer/dev dependency deste pacote (exigido pelo NestJS),
  mas nunca tinha sido realmente importado pelo código fonte até agora.
  Testado isolado: `Observable`/`Subject` compilam limpos sob
  `exactOptionalPropertyTypes:true` (diferente do bug real encontrado em
  `@nats-io/nats-core`, story038).
- `node:events` `EventEmitter` é nativo, sem dependência nova.

## Objetivo

Duas funções (`src/transport/hot-source.ts`), uma por modo, ambas
reautorizando **por emissão, por assinante**:

- `withTenantAuthorizationObservable`: embrulha um `Observable`/`Subject`
  RxJS. Cada assinatura (`subscribe`) tem sua própria autorização
  independente — dois assinantes diferentes da mesma fonte quente nunca
  compartilham resolução. `error`/`complete` do upstream propagam sem
  alteração; `unsubscribe` (teardown/finalize/cancel) para o trabalho de
  autorização daquele assinante especificamente.
- `withTenantAuthorizationEmitter`: embrulha um evento nomeado de
  `EventEmitter`. Mesma garantia — cada `on`/listener tem autorização
  própria; a função de parada retornada (`off`) encerra aquele listener
  especificamente.

Em ambos os casos, uma emissão negada/malformada é **descartada
silenciosamente só para aquele assinante** — fail-closed por item, não
fail-closed para o stream inteiro (um assinante ainda autorizado continua
recebendo valores da mesma fonte).

## Achado de design — "só embrulhar o next não basta" (confirmado pelo TSV)

Provado nos testes: `error`/`complete` do RxJS e o teardown/`unsubscribe`
precisam de tratamento explícito, separado do caminho de autorização de
cada emissão — embrulhar só o callback `next`/listener deixaria esses
três caminhos vazando sem o comportamento correto (erro nunca chegaria ao
assinante, ou o teardown não pararia o trabalho de autorização).

## Escopo e limites explícitos

- **Dentro:** `src/transport/hot-source.ts` (as duas funções),
  `tests/hot-source-transport.test.ts` (node:test puro, sem Docker — fonte
  quente é in-process).
- **Fora:** backpressure explícito, replay (`ReplaySubject` não testado
  especificamente, mas a mesma garantia de reautorização por emissão se
  aplica igual), múltiplos eventos simultâneos no mesmo `EventEmitter`.
- **Allowlist:** `packages/tenancy/src/transport/hot-source.ts` (novo),
  `packages/tenancy/tests/hot-source-transport.test.ts` (novo), esta
  story. Nenhuma mudança em `src/transport/{contracts,dispatch,temporal,bullmq,bull-classic,kafka,nats,grpc}.ts`
  (frozen), nenhuma dependência nova (rxjs já instalado).

## Critérios de aceite

- AC1: `Subject` com 2 assinantes (A/B) — cada emissão é entregue só ao
  assinante cujo authorizer a aprova; sem vazamento cruzado.
- AC2: revogação entre duas emissões nega só a emissão seguinte para
  aquele assinante, não retroativamente, não para outro assinante.
- AC3: `error`/`complete` do source propagam inalterados para o
  assinante.
- AC4: `unsubscribe` para de verdade o trabalho de autorização futuro
  daquele assinante (nenhuma chamada nova ao `authorize()` depois).
- AC5: operadores RxJS padrão (`map`, etc.) compõem normalmente sobre o
  observable resultante.
- AC6-AC9: os mesmos 4 critérios (A/B, revogação, descarte por item,
  teardown) para a variante `EventEmitter`.

## Checklist, parecer e parada

- [x] Testes reais (node:test, sem Docker — fonte in-process).
- [x] Gates completos (lint/typecheck/build/test:tooling/npm test).
- [x] `docs/compatibility.md`: N/A — nenhum driver/versão nova para registrar (rxjs já era dependência; ver nota abaixo).
- [x] QA independente.

## Dev Agent Record — autoria e execução real, 11/11/2026

### File List

- `packages/tenancy/src/transport/hot-source.ts` (novo).
- `packages/tenancy/tests/hot-source-transport.test.ts` (novo) — 9 casos,
  todos reais (RxJS/EventEmitter reais, sem mocks).

**Zero mudança em arquivos transport frozen, zero dependência nova**
(rxjs já era peer/dev dependency).

### Verificação

- `npm run lint` / `npm run typecheck` / `npm run build` — limpos
  (artifacts=122, zero diagnóstico).
- `npm run test:tooling` — 37/37.
- `npm test` — **2279/2279** (2270 + 9 novos, sem regressão).
- Lane nova é parte da suíte default (`npm test`), não um lane Docker
  explícito — não há resíduo a verificar (nenhum processo externo/Docker
  envolvido).

Nota: diferente dos adapters anteriores (Kafka/NATS/gRPC), não há uma
seção própria em `docs/compatibility.md` — essa story não fixa versão de
nenhum driver novo (rxjs já era peer/dev dependency, só passou a ser
realmente importado).

Memória consultada: sim (sessão corrente — ADR0018/028/035-039, roadmap
TSV). Stop: autoria, pesquisa e execução real entregues; aguardando QA
independente.

## QA Record — revisão independente, 11/11/2026

**Veredito: PASS.** Revisão feita por subagente QA diferente do autor, sem
aceitar nenhuma claim por transcrição.

### Escopo e leitura

Leitura completa de `src/transport/hot-source.ts`,
`tests/hot-source-transport.test.ts`, `src/transport/dispatch.ts` (para
entender `deliverWithAuthorization`) e `src/transport/contracts.ts`. `git
diff`/grep confirmam zero mudança em arquivos transport frozen
(`contracts.ts`, `dispatch.ts`, `temporal.ts`, `bullmq.ts`,
`bull-classic.ts`, `kafka.ts`, `nats.ts`, `grpc.ts`).

### Reexecução independente dos gates

- `nvm use 26.13.0`; `npm run lint` — limpo.
- `npm run typecheck` — `TYPECHECK: CLEAN; nativeExit=0; accepted=0;
  unexpected=0; admission=CLEAN`.
- `npm run pretest` — `ADMISSION: CLEAN`, `artifacts=163` (após retries por
  colisão de lease `EEXIST .checked-lease` com a QA paralela de
  045/046/047 no mesmo checkout — contenção de processo esperada, não um
  defeito).
- `npm test` — **2295/2295**, 0 falhas (inclui os 9 testes desta story mais
  os das demais stories 041-047 não commitadas na mesma árvore). Confirmado
  via grep que as 9 asserções de `hot-source-transport.test.ts` rodaram e
  passaram (`Subject:`/`EventEmitter:` × 9).
- `npm run test:tooling` — 37/37.
- Lane Docker: N/A para esta story (fonte quente é in-process, confirmado
  pelo próprio `scripts/run-tests.mjs`: `hot-source` não aparece no mapa
  `lanes`, logo roda só via `npm test` default).

### Verificação estrutural (AC1-AC9)

- AC1/AC2/AC6/AC7 (dois assinantes A/B sem vazamento cruzado, revogação
  mid-stream nega só a próxima emissão): confirmado pela leitura —
  `withTenantAuthorizationObservable`/`withTenantAuthorizationEmitter`
  criam um `adapter`/`closed`/subscrição-ou-listener **novo por chamada**;
  para o Observable, isso é garantido pela semântica "cold" do RxJS (o
  executor de `new Observable(...)` roda uma vez por `.subscribe()`), não
  por nenhum estado compartilhado. Testes reais confirmam (9/9 passando).
- AC3 (`error`/`complete` propagam inalterados): confirmado por leitura
  (`error`/`complete` do `source.subscribe` chamam diretamente
  `subscriber.error`/`subscriber.complete`, fora do caminho de
  autorização) e por teste real.
- AC4/AC9 (teardown/unsubscribe param trabalho de autorização futuro):
  confirmado por teste real e por **reprodução adversarial própria desta
  revisora** (ver achados F040-QA-01/02 abaixo).
- AC5 (operadores RxJS padrão compõem): confirmado — `map` testado.

### Achados (ambos low, não bloqueantes — reprodução adversarial própria)

**F040-QA-01 (low, lacuna de cobertura de teste):** o guard `if (!closed)`
na variante `EventEmitter` protege uma race genuína — uma chamada
`authorize()` em voo no momento de `stop()` que resolve **depois** do
teardown. Reproduzi removendo o guard no `.test-dist` compilado
(`onEach(...)` incondicional) e escrevendo um script adversarial próprio
(`authorize()` com resolução controlada manualmente, `emit` seguido
IMEDIATAMENTE por `stop()` antes da resolução): com o guard removido,
`onEachCalled` fica `true` mesmo após `stop()` (bug real); com o guard
original restaurado, fica `false` (proteção funciona). **Nenhum teste
existente em `hot-source-transport.test.ts` exercita essa race exata** — o
teste "teardown stops future authorization work" só verifica que um NOVO
`emit()` após `stop()` não dispara nova chamada a `authorize()`, nunca uma
chamada já em voo no momento do `stop()`. A proteção do código está
correta; a cobertura de teste para esse caminho específico está ausente.
Arquivo restaurado byte-a-byte ao final (`diff` vazio, suíte volta a 9/9).

**F040-QA-02 (low, código possivelmente morto/defensivo redundante):** para
a variante `Observable`, o mesmo guard `if (!closed)` é **redundante** —
reproduzi removendo-o (unconditional `subscriber.next(...)`, e removendo
`closed = true` do teardown) e rodando o mesmo cenário de race adversarial
(authorize() controlado, `unsubscribe()` antes da resolução): o resultado
(`nextCalled`) permanece `false` em ambos os casos, com ou sem o guard,
porque o próprio RxJS já suprime chamadas a `subscriber.next()` depois que
o `Subscriber` interno foi fechado por unsubscribe/error/complete. Isso não
é um bug — o comportamento final é correto de qualquer forma — mas o
comentário de design ("Wrapping only the next/listener callback is NOT
enough... unsubscribing... must actually stop future authorization work —
both handled explicitly below") implica que o guard é necessário para
ambas as variantes quando, na prática, só é necessário para a
`EventEmitter`. Arquivo restaurado byte-a-byte ao final (9/9 voltou a
passar).

### Conclusão

Código correto nas duas variantes; a suíte de 9 testes reais cobre as
garantias centrais (sem cross-talk, revogação por item, propagação de
erro/complete, parada de trabalho futuro no caminho feliz). As duas
ressalvas acima são de precisão de cobertura/comentário, não de
comportamento em produção — não bloqueiam o PASS.

**Reexecução independente:** `npm run lint/typecheck/pretest/test/test:tooling`
(nvm 26.13.0), leitura completa de `src/transport/{hot-source,dispatch,contracts}.ts`
e do teste, duas reproduções adversariais próprias (remoção e restauração
do guard `closed` em ambas as variantes, com script próprio de race
condition para a variante EventEmitter), confirmação de `git diff --stat`
vazio sobre arquivos frozen, `ps aux` sem processo próprio pendurado ao
final.
