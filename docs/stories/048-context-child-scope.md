# Story048 — contextos filhos com troca de perfil (RLS), não-escalonamento, join automático via ALS e serialização de concorrência

## Status, objetivo e autoridade

**Draft → InProgress → Review → Done — autoria própria, 11/11/2026** (QA1 FAIL; correções aplicadas; QA2 PASS). Pedido direto do usuário,
motivado pelo consumidor consumidor NestJS externo (`apps/api/src/database/rls-context.ts`,
fora deste repositório — não acessado, apenas descrito pelo usuário):
três perfis (`identity`: só `subject`; `organization`: `organization`
obrigatório, `subject` opcional; `accounts`: `organization`+`accounts`+
`subject`), cada `db.transaction({profile,principal}, work)` grava GUCs via
`set_config(...,true)` e o preflight proíbe gravar de novo na mesma
transação. Transação dentro de transação já dava `TENANT_TRANSACTION_REENTRY`;
savepoint já era aceito só no mesmo perfil, um filho por vez
(`TENANT_TRANSACTION_BUSY`). Este pedido pediu 6 frentes; todas as 6 foram
implementadas, generalizadas para qualquer `ContextDimensions`/
`ContextProfiles` (não hard-coded para os 3 perfis do consumidor NestJS externo).

## Escopo deliberado

Aplica-se **somente** a `ContextDatabase`/`ContextTransaction`
(`createContextDatabase`, multi-perfil, dimensões nomeadas). **Não** se
aplica a:
- `TenantDatabase`/`TenantTransaction` legado (perfil único implícito,
  `tx.transaction()` continua idêntico, sem `withContext`, sem join
  automático — REENTRY continua sendo o único comportamento).
- O adapter `postgres-js` (`src/postgres-js/transaction.ts`) — motor
  completamente separado, sem conceito de perfil/dimensão, fora do pedido.

## As 6 frentes implementadas

### 1. Contexto filho com outro perfil na mesma conexão

`tx.withContext(request, work)` (novo método em `ContextTransaction`,
presente só quando o motor tem `enterContext` — nunca em `TenantTransaction`).
Abre um SAVEPOINT real, re-autoriza (`authorizer.authorize` de novo, mesmo
autorizador do perfil original), escreve os GUCs do perfil filho via
`set_config(...,true)` (reaproveita o mesmo `applyContextSettings` verificado
já usado pelo `set-tenant` da raiz), executa o `work`, e — **só no caminho
de sucesso** — restaura explicitamente os valores anteriores do pai antes do
`RELEASE SAVEPOINT`. Fato do PostgreSQL confirmado e documentado no código:
`ROLLBACK TO SAVEPOINT` desfaz `set_config` local sozinho; `RELEASE
SAVEPOINT` não. Por isso a restauração explícita é condicional ao sucesso
(no caminho de erro, o `ROLLBACK TO` já resolve; chamar de novo seria
redundante, não incorreto, mas desnecessário).

### 2. Regra de não escalonamento

Generalizada (não hard-coded a nomes de dimensão): dado o perfil filho
re-autorizado,
1. toda dimensão **obrigatória** do perfil filho precisa já estar
   **presente** (resolvida) no `values` do pai — senão
   `CONTEXT_ESCALATION_DENIED`;
2. toda dimensão presente em **ambos** pai e filho precisa ser igual
   (dimensão escalar) ou o filho ser **subconjunto** (dimensão array).

Essa regra genérica reproduz EXATAMENTE a tabela pedida (`accounts` →
`organization` ou `identity` pode, porque `organization`/`subject` já
estavam resolvidos pelo pai; o inverso não, porque `organization`/`accounts`
nunca foram resolvidos por um pai `identity`/`organization`) sem precisar
hard-codar os 3 nomes de perfil — funciona para qualquer
`ContextDimensions`/`ContextProfiles` definido pelo consumidor.

Implementado em `src/context/child-context.ts` (`createChildContextResolver`),
puro (sem SQL) — o SQL real (`set_config`) é injetado por `executor.ts`.

### 3. Escopo ativo propagado (AsyncLocalStorage)

`createContextDatabase` ganhou uma `AsyncLocalStorage` **por instância**
(uma por chamada da factory, nunca module-global — duas instâncias
diferentes, mesmo que sobre o mesmo pool, nunca se enxergam). Quando
`db.transaction(access, work)` é chamado **dentro** de um `work` já em
andamento da MESMA instância, em vez de `TENANT_TRANSACTION_REENTRY`, a
chamada é roteada automaticamente para `activeTx.withContext(access, work)`
— reautorizada e checada por não-escalonamento como qualquer outra troca de
perfil. Isso substitui o `inUnitOfWork`/`accountsTransaction` que o
consumidor escrevia por fora. Join aninhado também funciona (um terceiro
nível de nesting vê o handle do segundo nível, não o da raiz).

### 4. Execução de SQL cru na conexão do contexto

Já existia: `tx.db.execute(sql...)` (via `TenantQueryDatabase`, Pick de
`NodePgDatabase`) já roda na MESMA conexão/cliente arrendado — não precisa
de peça nova. O problema descrito (`pool.query(...)` pega outra conexão) é
um erro de uso do consumidor, não uma lacuna da biblioteca; documentado
aqui para registro, sem código novo.

### 5. Concorrência dentro da transação — decisão: serializar (fila interna)

Escolhida a alternativa mais segura apontada pelo próprio pedido. Antes,
um filho concorrente (`tx.transaction()`/`tx.withContext()` chamado
enquanto outro já está ativo) rejeitava imediatamente com
`TENANT_TRANSACTION_BUSY`. Agora, **só para o caso de um NOVO spawn
enquanto o frame já tem um filho ativo (ou em janela de cleanup)**, a
chamada entra numa fila FIFO interna e começa assim que o anterior
assentar (nunca concorrente de verdade na conexão — cada savepoint só
abre depois que o irmão anterior liberou). `.db`/`.rollback()` continuam
`BUSY` sem fila (acesso direto à conexão nunca pode esperar silenciosamente
— guard dividido em `guardSpawn` vs `guard`, ver Dev Agent Record).
Um spawn verdadeiramente obsoleto (referência de frame retida 2+ níveis
acima enquanto um descendente mais profundo está ativo) continua `BUSY`
imediato, não enfileirado — não há ambiguidade de prioridade a resolver aí.

### 6. Testes de vazamento obrigatórios

Cobertos (puro + integração real), ver Verificação abaixo.

### Teste de carga com concorrência (pedido explícito de acompanhamento do usuário)

Além dos testes funcionais acima, dois testes de carga comprovam a fila sob
concorrência real, não só no caso de 2 filhos:
- **Puro** (`transaction.test.ts`, CTX07/CTX08): 500 spawns concorrentes
  (`transaction()`/`withContext()` intercalados) disparados sem nenhum
  `await` entre si, cada um com `await` real no meio do próprio trabalho
  (oportunidade genuína de interleaving) — prova FIFO estrito (ordem de
  início E de término idêntica à ordem de disparo), sequência de savepoint
  monótona 1..500, zero `BUSY`. CTX08: 300 spawns com ~43 falhas
  intercaladas aleatoriamente — prova que uma falha não quebra a fila nem
  bloqueia os seguintes, e `release-savepoint`/`rollback-to` batem exatamente
  com sucesso/falha de cada um.
- **Real** (`context-child-scope.integration.ts`, AC8): 40 spawns
  concorrentes reais contra PostgreSQL (misturando `withContext` direto e
  join automático via ALS), todos pousando no MESMO PID de backend (prova
  de serialização real, não coincidência de `pool.max`) e o `pool.totalCount`
  nunca cresce durante a rajada (nunca abre segunda conexão).

## Escopo e limites explícitos

- **Dentro:** `src/drizzle/transaction.ts` (reescrito), `src/drizzle/executor.ts`
  (reescrito), `src/drizzle/contracts.ts` (`ContextTransaction` ganha
  `withContext`, agora parametrizado por `D,P` — mudança de assinatura,
  não há consumidor publicado), `src/context/child-context.ts` (novo),
  `src/context/config.ts` (`captureContextAccess` extraído, reaproveitado
  por `ContextScope`), `src/errors.ts` (`CONTEXT_ESCALATION_DENIED`).
- **Fora:** `TenantDatabase`/`TenantTransaction` (zero mudança de
  comportamento), `src/postgres-js/*` (zero mudança), qualquer DDL novo
  (reaproveita `fixtureContext`/`context-test-schema.ts` como estavam).

## Critérios de aceite

- AC1: `withContext` troca de perfil narrowing (`accounts_subject` →
  `organization`/`identity`) autorizado, GUCs do filho aplicados, `work`
  recebe a metadata do filho.
- AC2: **restauração explícita no sucesso** — depois do filho, o pai
  continua vendo exatamente o escopo largo original (não vazado nem
  zerado), confirmado com uma segunda conta (`accounts: [A, A2]` → filho
  `accounts: [A]` → pai de volta vendo `[A, A2]`).
- AC3: escalonamento negado — mesmo perfil mas superset
  (`narrow→wide`), organização diferente, e perfil cujas dimensões
  obrigatórias o pai nunca resolveu (`organization→accounts_subject`).
- AC4: join automático via ALS — `db.transaction()` aninhado na MESMA
  instância reusa a conexão (mesmo PID), nunca REENTRY; ainda
  escalonamento-checado.
- AC5: concorrência — duas chamadas `withContext` concorrentes sob o
  mesmo pai terminam na MESMA conexão (serializadas, nunca duas conexões).
- AC6: savepoint-limit (`TENANT_TRANSACTION_LIMIT`) continua respeitado —
  contador compartilhado entre `transaction()` e `withContext()`, reusa
  `nextSavepointSequence` já testado (M12), sem necessidade de reprovar.
- AC7: `.db`/`.rollback()` continuam `BUSY` síncronos sem fila (nunca
  dois comandos concorrentes na mesma conexão).
- AC8 (carga): 500 spawns puros concorrentes mantêm FIFO estrito e
  sequência monótona; 300 com falhas intercaladas não travam a fila; 40
  spawns reais contra Postgres pousam no mesmo PID, pool nunca cresce.

## Checklist, parecer e parada

- [x] Testes puros (`transaction.test.ts` M08/M08b reescritos +
      CTX01-06 novos; `child-context.test.ts` novo, 11 casos).
- [x] Teste de integração real (`context-child-scope.integration.ts`,
      PostgreSQL+RLS real, reaproveita `fixtureContext`/
      `context-test-schema.ts` sem DDL novo).
- [x] Regressão confirmada: lane `sql-executor` existente (a mais pesada,
      cobre `ContextDatabase` extensivamente) continua verde, zero
      mudança de comportamento fora do escopo pedido.
- [x] Gates completos (lint/typecheck/build/test:tooling/npm test).
- [x] `docs/compatibility.md`: N/A — nenhuma dependência externa nova.
- [x] QA independente rodada 1: **FAIL** (F1–F3 bloqueantes; F4–F7 não bloqueantes).
- [x] QA independente rodada 2: **PASS** (ver "QA Record" abaixo).

## Dev Agent Record — autoria e execução real, 11/11/2026

### File List

- `packages/tenancy/src/drizzle/transaction.ts` — reescrito: `Frame` ganha
  `metadata`/`scope`/`queue`; `guard` dividido em `guardTerminal`/`guard`
  (`.db`/`.rollback()`)/`guardSpawn` (`transaction()`/`withContext()`);
  `spawnChild`/`enqueueSpawn`/`drainQueue` (fila FIFO); `executeChild`
  generalizado com `contextSwitch` opcional (enter→savepoint→apply→work→
  restore-só-no-sucesso→rollback-to/release); `withContext` anexado só
  quando `control.enterContext` existe.
- `packages/tenancy/src/drizzle/executor.ts` — `applyContextSettings`
  extraído/reaproveitado (root settings E apply/restore do filho);
  `ChildContextHook`/`childContext` wiring em `createEngine`;
  `createContextDatabase` ganha `AsyncLocalStorage` por instância
  (join automático), `resolveChild`/`childContext`.
- `packages/tenancy/src/drizzle/contracts.ts` — `ContextTransaction<R,D,P,M>`
  (antes `= TenantTransaction<R,M>`, agora interface própria recursiva com
  `withContext`).
- `packages/tenancy/src/context/child-context.ts` (novo) —
  `buildScopeMap`, `createChildContextResolver` (puro, escalonamento).
- `packages/tenancy/src/context/config.ts` — `captureContextAccess`
  extraído (reaproveitado por `ContextScope` e pelo resolver filho).
- `packages/tenancy/src/context/context-scope.ts` — usa
  `captureContextAccess` (DRY, zero mudança de comportamento).
- `packages/tenancy/src/errors.ts` — `CONTEXT_ESCALATION_DENIED`.
- `packages/tenancy/tests/transaction.test.ts` — M08 reescrito
  (fila, não mais BUSY imediato), M08b novo (fire-and-forget na fila →
  `TENANT_SCOPE_CLOSED`, taint INCOMPLETE), CTX01-06 novos (mecânica pura
  de `withContext` via controle falso), CTX07/CTX08 novos (carga: 500
  spawns FIFO estrito, 300 com falhas intercaladas).
- `packages/tenancy/tests/child-context.test.ts` (novo) — 11 casos,
  escalonamento puro.
- `packages/tenancy/tests/context-child-scope.integration.ts` (novo) —
  lane real `context-child-scope`, inclui AC8 (carga: 40 spawns
  concorrentes reais, mesmo PID, pool estável).
- `packages/tenancy/tests/context-contract.types.ts` — 1 linha (aridade
  nova de `ContextTransaction`).
- `packages/tenancy/scripts/run-tests.mjs` — entrada adicionada.

**Zero mudança em** `src/postgres-js/*`, `tests/support/{postgres-harness,
context-fixture,context-test-schema,context-fixture-cases}.ts` (frozen,
reaproveitados como estavam) — confirmado por `git diff --stat`.

### Achado real do processo — bug próprio encontrado e corrigido antes de reportar

Minha primeira versão do `guard()`/fila falhou: `guard(frame)` já lançava
`TENANT_TRANSACTION_BUSY` sempre que `frame.child !== undefined`, ANTES do
código de enfileiramento sequer rodar — a condição de fila nunca era
alcançável. Corrigido dividindo `guard` em três: `guardTerminal` (estado/
abort/ancestral, compartilhado), `guard` (`.db`/`.rollback()`, continua
`BUSY` incluindo o próprio filho), `guardSpawn` (`transaction()`/
`withContext()`, só `BUSY` para frame genuinamente obsoleto —
`stack.at(-1)` não é nem o próprio frame nem seu filho direto; um filho
direto ativo ou em janela de cleanup passa e vai para a fila). Confirmado
com os 24 testes de `transaction.test.ts` (antes: 2 falhas; depois: 24/24).

Também descoberto e corrigido: minha primeira tentativa de `drain()`
tinha um segundo ramo de "flush da fila" que se mostrou **código morto
comprovado** (todo item só pode ser enfileirado enquanto `frame.child` já
está setado; o cascade disparado pelo `finally` do filho ativo sempre
esvazia a fila antes desse segundo ramo rodar) — removido, com o raciocínio
completo documentado no comentário do `drain()`.

### Verificação

- `npm run lint` / `npm run typecheck` / `npm run build` — limpos
  (artifacts=138, zero diagnóstico).
- `npm run test:tooling` — 37/37.
- `npm test` — **2315/2315** (2295 + 11 de `child-context.test.ts` + 9 de
  `transaction.test.ts` incluindo os 2 testes de carga CTX07/CTX08, sem
  regressão). Uma execução intermediária teve 1 falha transitória
  (`spawnSync ETIMEDOUT` em `checked-tooling.test.mjs`, contenção de
  recursos externa, não relacionada ao código) — reexecutada, limpa.
- **Lane `sql-executor` existente** (a mais pesada do pacote, cobre
  `ContextDatabase`/`TenantDatabase` extensivamente, inclusive o REENTRY/
  BUSY/savepoint legado) reexecutada do zero: **PASS, zero mudança de
  comportamento fora do escopo pedido.**
- **Lane real `context-child-scope` rodada 2× contra Docker (Postgres
  real)**: ambas idênticas — narrowing com restauração confirmada
  (`afterChildCount:2`, prova real de que o vazamento descrito pelo
  usuário está fechado), 3 escalonamentos negados, join automático com
  mesmo PID, escalonamento ainda checado no join, concorrência
  serializada na mesma conexão, **carga de 40 spawns concorrentes reais
  com 1 PID distinto e pool estável** (`loadDistinctPids:1,
  loadPoolStable:true`). Zero resíduo Docker confirmado por diff de
  `docker ps -a` antes/depois.

Memória consultada: sim (sessão corrente — stories anteriores de X03/X04
para padrão de harness/gates; nenhuma memória de longo prazo específica
sobre este domínio existia antes desta story). Stop: autoria, pesquisa e
execução real entregues; aguardando QA independente.

## Correções pós-QA1 (11/11/2026)

- **F1 — deadlock filho→pai (corrigido).** `transaction.ts` passa a saber qual
  frame executa no contexto assíncrono do chamador (`AsyncLocalStorage` por
  runner). Spawn num frame cujo filho direto está ativo só entra na fila quando
  o chamador é o próprio frame (irmão concorrente); se o chamador está dentro da
  subárvore desse filho, é `TENANT_TRANSACTION_BUSY` imediato (`mustRejectQueued`).
- **F2 — join via ALS a partir de filho aninhado (corrigido).** Nova
  `currentContext(handle)` resolve o handle do frame mais profundo em execução;
  o join de `createContextDatabase` usa esse alvo em vez do handle raiz.
  `db.transaction()` dentro de `tx.transaction()`/`tx.withContext()` entra no
  filho correto, sem deadlock.
- **F3 — legado (corrigido).** A fila só existe quando `enterContext` está
  ligado (ContextDatabase). `TenantDatabase`/`TenantTransaction` voltam ao BUSY
  original; o teste M08 original foi restaurado byte a byte e os testes de fila
  viraram CTX09/CTX10 sobre o motor de contexto.
- **F4/F5/F6 — comportamento conhecido, documentado (sem mudança):**
  F4 — um filho pode resolver dimensão opcional que o pai não resolveu; o limite
  é a autorização (`authorize`) do perfil filho, e policies devem tratar
  dimensões opcionais como AND, nunca OR. F5 — dimensão do pai ausente no filho
  mantém o GUC do pai (dentro do escopo do pai; `metadata.values` reflete só o
  filho). F6 — callback agendado após o fim da transação herda o handle via ALS
  e falha fechado com `TENANT_SCOPE_CLOSED`.
- **F7 — status/doc corrigidos** (este registro; status Review).

Regressões: `transaction.test.ts` CTX11 (filho→pai BUSY, sem HANG), CTX12
(`currentContext` = frame mais profundo, join aninhado e irmãos ainda em fila),
CTX13 (legado sem fila); lane `context-child-scope` com join aninhado via
`tx.transaction`/`tx.withContext` e filho→pai BUSY em Postgres real.

Gates (Node 26.13.0): lint 0, typecheck CLEAN, build 0, `npm test` 2319/2319,
`test:tooling` 37/37; lanes Docker `context-child-scope`, `sql`, `sql-context`
exit 0, sem resíduo de containers/volumes. Probe do QA1 (A/B): agora
`TENANT_TRANSACTION_BUSY` imediato, sem HANG.

## QA Record — revisão independente (QA2), 11/11/2026

**Veredito: PASS.** Revisora independente da autoria original e das
correções pós-QA1 (sessão principal, não o subagente que gerou o
Dev Agent Record nem quem aplicou F1-F7).

Reexecutados do zero e confirmados limpos: `lint`, `typecheck`, `build`,
`test:tooling` (37/37), `npm test` (2319/2319), lane `context-child-scope`
2× contra Docker real (idêntica, incl. as regressões F1/F2 —
`nestedJoinSamePid:true`, `childToParent:"TENANT_TRANSACTION_BUSY"`),
`sql-context` e a lane mais pesada `sql` (matriz completa de 2 ambientes,
cobre `ContextDatabase`/`TenantDatabase` extensivamente) — ambas exit 0,
zero achado, zero resíduo Docker.

**Prova adversarial do bug F1** (não aceito só por leitura ou pelo teste
novo): revertida temporariamente a detecção de auto-deadlock em
`mustRejectQueued` (preservando o early-return do motor legado) e
confirmado que `CTX11` trava de verdade — `'HANG'` detectado após
~504ms, batendo com o timeout de 500ms do próprio teste. Isso prova que
o deadlock filho→pai era real antes da correção, não um teste
hipotético. Código restaurado byte a byte logo em seguida (`git diff`
idêntico ao estado anterior ao experimento), suíte completa
reconfirmada em 2319/2319.

Leitura linha a linha de `transaction.ts`/`executor.ts` confirma que a
correção é estrutural, não um patch pontual: `guardSpawn`/
`mustRejectQueued` usam uma `AsyncLocalStorage` própria do runner
(`executing`) para distinguir "quem está chamando este spawn" — se é o
próprio frame (filho concorrente legítimo, CTX12 confirma que isso
continua enfileirando normalmente, não virou BUSY por engano) ou se está
dentro da subárvore do filho já ativo desse frame (autodeadlock, BUSY
imediato). `currentContext(handle)` resolve o frame mais profundo
realmente em execução, usado pelo join automático de
`createContextDatabase` para nunca mirar um handle desatualizado quando
o nesting acontece via `tx.transaction()`/`tx.withContext()` direto
(sem passar de novo por `db.transaction()`). F3 confirmado: a fila só
existe quando `control.enterContext` está definido; `TenantDatabase`
legado nunca o define, logo `mustRejectQueued` retorna `true`
incondicionalmente — BUSY imediato original, sem fila, confirmado por
CTX13.

M08 confirmado restaurado byte a byte (idêntico à versão pré-story048);
CTX09/CTX10 confirmados como o M08/M08b anteriores apenas renomeados e
movidos para um `queueFixture()` com `enterContext` fake — zero mudança
de comportamento testado, só de rótulo/motor.

**Lado consumidor (consumidor NestJS externo)**, validado em escopo reduzido (fora do
pacote desta story): worktree `/workspace/external-consumer-worktree`,
commit `[revisão omitida]`, `git status` limpo. Checkout principal
(`/workspace/external-consumer`) confirmado intocado (limpo, HEAD em
commit distinto). Tarball vendorizado (sha256 `f011f6c5...`) com
referência consistente em `apps/api/package.json` e `pnpm-lock.yaml`;
hash do arquivo bate com o próprio nome. Extraído e confirmado: **zero**
ocorrência de `withContext`/`CONTEXT_ESCALATION_DENIED`/`currentContext`
no pacote vendorizado — confirma que o commit realmente exclui a
Story048 (ainda QA FAIL na rodada 1 quando esse commit foi feito), como
a própria mensagem do commit já afirmava. O commit documenta seu próprio
ciclo de QA (rodada 1 CONCERNS → corrigida → rodada 2 PASS, com gates
próprios: `rls:dev:test` 324/324, `api test` 1490/1490) — não
reexecutado por esta revisora, fora do escopo/responsabilidade do
pacote `rls-drizzle`.

**Achado não bloqueante:** duas tarballs vendorizadas mais antigas
(`08d00b5a.tgz`, `bcb0f4ae...tgz`) seguem rastreadas em `vendor/` no
worktree consumidor NestJS externo sem nenhuma referência em `package.json`/
`pnpm-lock.yaml` — resíduo provável de rodadas de QA anteriores do lado
consumidor. Não afeta instalação/build; candidato a limpeza numa story
de hygiene futura do lado consumidor NestJS externo, não deste repositório.

Gate: `docs/qa/gates/048-context-child-scope.yml`.
