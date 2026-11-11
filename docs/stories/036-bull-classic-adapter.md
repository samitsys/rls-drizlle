# Story036 — X03-03: adapter Bull classic sobre o contrato de transporte

## Status, objetivo e autoridade

**Draft → Done — QA independente PASS, 11/11/2026** (revisora não participou
da autoria; ver "QA Record — revisão independente" ao final; zero achado
bloqueante, 1 observação não bloqueante). Continuação da sequência X03
decidida por instrução direta do usuário. Adapter SEPARADO do BullMQ (TSV
X03-03: "not inferred from BullMQ") — pacote distinto (`bull`, não
`bullmq`), API distinta (`Queue.process(fn)` retorna `Promise<void>`, sem
valor de retorno tipado), cliente Redis interno próprio. Reaproveita apenas
o contrato genérico (`TenantTransportAdapter`/`deliverWithAuthorization`,
story028) e o harness Redis (story027) — nada compartilhado com
`src/transport/bullmq.ts` além disso.

## Achado real do processo — conflito de dependência resolvido

`bull@4.16.5` declara `uuid: ^8.3.0`, incompatível com o `uuid@11.1.1` já
usado na raiz do monorepo — o npm instalou uma cópia aninhada
`node_modules/bull/node_modules/uuid@8.3.2`, cujo bin (`.bin/uuid`) é um
symlink. O guard de segurança `type-diagnostics.mjs` (`walk()`/`snapshot()`)
rejeita **qualquer** symlink em qualquer pacote do lockfile usado pela
compilação — bloqueando o `typecheck` com `Symlink in input/output`.
`npm audit` também reportava 1 vulnerabilidade moderada real nessa cópia
aninhada (`uuid` <11.1.1, bounds check ausente em v3/v5/v6 com `buf`
explícito — confirmado por leitura de `node_modules/bull/lib/queue.js`/
`timer-manager.js` que `bull` só usa `uuid.v4()`, não alcançável por essa
CVE, mas o audit não distingue uso real de uso potencial). Resolvido com
`"overrides": {"uuid": "11.1.1", "bull": {"uuid": "11.1.1"}}` no
`package.json` raiz do monorepo + `npm dedupe` — elimina a cópia aninhada e
o symlink, zero vulnerabilidade reportada, compatível (`bull` só chama
`uuid.v4()`, API inalterada entre as versões majors quanto a essa função).

## Objetivo

Adapter consumer-side `withTenantAuthorization` (`src/transport/bull-classic.ts`)
análogo ao adapter BullMQ, garantindo reautorização fresca a cada tentativa
de processamento real do Bull classic.

**Isto não implementa filas/jobs de produto** — só o adapter genérico e
fixtures de teste reais.

## Escopo e limites explícitos

- **Dentro:** `src/transport/bull-classic.ts`, teste de integração real com
  Redis real (harness027) + Queue/process do Bull classic reais +
  PostgreSQL+RLS real.
- **Fora:** mecanismo genérico de exactly-once/idempotência (ADR0018,
  decisão1); sandboxed processors; named processors; cluster support.
- **Allowlist:** `packages/tenancy/src/transport/bull-classic.ts` (novo),
  `package.json` raiz (overrides), `packages/tenancy/package.json` (peer
  `bull` opcional, dev dep), `packages/tenancy/tests/bull-classic-transport.integration.ts`
  (novo), `packages/tenancy/scripts/run-tests.mjs`, `docs/compatibility.md`,
  `docs/stories/README.md`, esta story. Nenhuma mudança em
  `src/transport/{contracts,dispatch,temporal,bullmq}.ts` (frozen).

## Critérios de aceite

- AC1: job com contexto ausente é rejeitado fail-closed antes de qualquer
  trabalho.
- AC2: job com principal revogado é rejeitado.
- AC3: revogação simulada entre duas tentativas **reais** do mesmo job
  (retry real do Bull classic, `attempts:2`) reautoriza do zero na segunda.
- AC4: job autorizado executa uma transação RLS real
  (`createTenantDatabase`) dentro do handler.
- AC5: lane real executada contra Docker, zero resíduo confirmado.

## Checklist, parecer e parada

- [x] Testes de integração reais contra Docker.
- [x] Gates completos (lint/typecheck/build/test:tooling/npm test).
- [x] `docs/compatibility.md` atualizado.
- [x] QA independente — PASS, 11/11/2026.

Memória consultada: sim (sessão corrente — ADR0018/028/029/035, roadmap
TSV).

## Dev Agent Record — autoria e execução real, 11/11/2026

### File List

- `packages/tenancy/src/transport/bull-classic.ts` (novo) — `TenantJobData`,
  `tenantJobData`, `withTenantAuthorization`, tipado contra `Job<T>` real de
  `bull` (retorno `Promise<void>`, sem valor tipado — limitação real e
  documentada da API, não uma escolha arbitrária).
- `package.json` (raiz) — `overrides` para `uuid@11.1.1` (global + aninhado
  em `bull`), resolvendo o conflito de symlink/vulnerabilidade.
- `packages/tenancy/package.json` — `bull@4.16.5` devDependency + peer
  opcional.
- `packages/tenancy/tests/bull-classic-transport.integration.ts` (novo) —
  lane real `bull-classic-transport`.
- `packages/tenancy/scripts/run-tests.mjs` — entrada adicionada.
- `docs/compatibility.md` — nova seção delimitada.

**Zero mudança em `src/transport/{contracts,dispatch,temporal,bullmq}.ts`**
(frozen) — confirmado por `git diff --stat`.

### Achado real do processo (bloqueio de infraestrutura resolvido)

Documentado em detalhe na seção "Achado real do processo" acima. Resumo da
correção: `npm install bull@4.16.5` criou `node_modules/bull/node_modules/uuid@8.3.2`
(conflito com `uuid@11.1.1` da raiz) — seu `.bin/uuid` é um symlink, e
`type-diagnostics.mjs`/`walk()` rejeita incondicionalmente qualquer symlink
em qualquer pacote do lockfile usado pela compilação (guard de segurança
contra supply-chain, não um bug a contornar). `npm audit` confirmava 1
vulnerabilidade moderada real nessa cópia (`uuid` <11.1.1, GHSA-w5hq-g745-h8pq).
Resolvido com `"overrides": {"uuid": "11.1.1", "bull": {"uuid": "11.1.1"}}`
no `package.json` raiz + `npm dedupe` — override simples não bastou (lockfile
já resolvido), dedupe reconciliou de fato. Confirmado por leitura de
`node_modules/bull/lib/queue.js`/`timer-manager.js` que `bull` só chama
`uuid.v4()` (não afetado pela CVE, que é em v3/v5/v6 com `buf` explícito) —
não é uma vulnerabilidade explorável pelo uso real, mas a correção remove a
ambiguidade e o bloqueio de symlink de qualquer forma.

### Verificação

- `npm run lint` / `npm run typecheck` / `npm run build` — limpos
  (artifacts=114).
- `npm run test:tooling` — 37/37.
- `npm test` (suíte default) — 2270/2270, sem regressão.
- **Lane real `bull-classic-transport` rodada 2× contra Docker
  (Redis+Postgres reais simultâneos)**: ambas idênticas —
  `{"ac1ac2":{"missing":"TENANT_TRANSPORT_CONTEXT_MISSING","denied":"TENANT_TRANSPORT_UNAUTHORIZED"},"ac3":{"firstAttemptRan":true,"secondAttemptDenied":true,"processorCallCount":1},"ac4":{"ok":true,"rows":1}}`.
  Mesmo padrão de prova rigorosa do AC3 que a story035: retry real do Bull
  classic (`attempts:2`, `backoff:10`), `processorCallCount` nunca chega a
  2. Zero resíduo Docker confirmado manualmente após cada execução.
- `npm audit` (raiz): 0 vulnerabilidades após a correção.

Memória consultada: sim (sessão corrente). Stop: autoria, achado de
infraestrutura resolvido e execução real entregues; aguardando QA
independente.

## QA Record — revisão independente, 11/11/2026

**Veredito: PASS.** Revisora independente (Quinn/subagente), sem participação
na implementação. Gate: `docs/qa/gates/036-bull-classic-adapter.yml`.

### Código: padrão e escopo

- `bull-classic.ts` confirmado estruturalmente idêntico ao padrão já
  aprovado em `bullmq.ts` (story035): `bullConsumerAdapter` implementa só
  `extractContext`; `withTenantAuthorization` nunca chama o processor da
  aplicação sem passar primeiro por `deliverWithAuthorization` (núcleo
  frozen). Nenhuma garantia de isolamento é reimplementada no adapter.
- `git diff --stat -- src/transport/{contracts,dispatch,temporal,bullmq}.ts`
  reexecutado por esta revisora: **vazio**. Confirma a claim central do
  autor — zero mudança em arquivo frozen, incluindo o adapter BullMQ
  irmão.
- `git diff --stat -- tests/support/postgres-harness.ts
  tests/support/sql-test-schema.ts tests/support/redis-harness.ts
  src/drizzle/index.ts`: também vazio. Fixtures reutilizadas sem
  modificação para AC1–AC4.
- Tipo real confirmado em `node_modules/bull/index.d.ts`:
  `type ProcessPromiseFunction<T> = (job: Job<T>) => Promise<void>` e
  `process(callback: ProcessPromiseFunction<T>): Promise<void>` — o retorno
  `Promise<void>` sem valor tipado declarado pelo autor é a assinatura real
  da lib, não uma limitação inventada. `backoff?: number | BackoffOptions`
  também confirmado no mesmo arquivo — `backoff: 10` usado no teste é um
  uso válido (delay fixo em ms), não um valor arbitrário.
- `packages/tenancy/package.json` confirmado: `bull@4.16.5` presente em
  `devDependencies` e `peerDependencies` (com `peerDependenciesMeta.bull.
  optional: true`), ao lado do `bullmq` já existente — exatamente como
  declarado.

### Achado de infraestrutura (uuid/symlink) — reproduzido e revertido de
### verdade pela revisora, não aceito por transcrição

Esta foi a verificação mais custosa e mais importante desta revisão. Com
`node v26.13.0` (via `nvm`, conforme `.nvmrc`/`engines`):

1. **Reproduzi o bug do zero.** Restaurei `package.json` e
   `package-lock.json` para a versão `HEAD` (sem `overrides`) e rodei
   `npm install`. Resultado: `node_modules/bull/node_modules/uuid@8.3.2`
   reapareceu, com `node_modules/bull/node_modules/.bin/uuid` sendo
   literalmente um symlink (`lrwxr-xr-x ... uuid -> ../uuid/dist/bin/uuid`).
   `npm run typecheck` falhou com exatamente o erro declarado:
   `Error: Symlink in input/output: .../node_modules/bull/node_modules/.bin/uuid`,
   lançado por `requireThat`/`walk`/`snapshot` em `type-diagnostics.mjs`.
2. **Confirmei por leitura direta** (`grep -n uuid
   node_modules/bull/lib/{queue,timer-manager}.js`, e busca em todo
   `lib/`) que `bull` só chama `uuid.v4()` em 3 pontos (`queue.js:120`,
   `queue.js:1412`, `timer-manager.js:74`) — nenhum uso de `v3/v5/v6` com
   `buf` explícito, confirmando que a CVE reportada
   (GHSA-w5hq-g745-h8pq, bounds check ausente em v3/v5/v6 com `buf`) não é
   alcançável pelo uso real da lib.
3. **Testei a claim secundária** ("override simples não bastou, dedupe
   reconciliou de fato"): com o lockfile ainda desatualizado (HEAD, sem
   overrides), adicionar `overrides` de volta ao `package.json` e rodar
   `npm install` sozinho **não removeu** a cópia aninhada (`up to date`,
   symlink intacto). Só depois de `npm dedupe` a cópia aninhada
   desapareceu e `npm audit` passou a reportar `found 0 vulnerabilities`.
   Confirmado: a claim do autor sobre a necessidade do `dedupe` é correta,
   não uma dificuldade inventada.
4. **Restaurei o estado original exato** (`cp` dos backups de
   `package.json`/`package-lock.json` tirados antes da intervenção +
   `npm install`). `diff` byte-a-byte confirmou os dois arquivos
   **idênticos** ao estado encontrado no início da revisão. `git diff --
   package.json` ao final desta revisão é idêntico ao primeiro diff
   capturado (só o bloco `overrides` adicionado). `npm run typecheck`
   voltou a `TYPECHECK: CLEAN; nativeExit=0; accepted=0; unexpected=0;
   admission=CLEAN` e `npm audit` confirmou `found 0 vulnerabilities` no
   estado final.

**Observação não bloqueante:** durante a reprodução do bug (estado
pré-fix), `npm audit` desta revisora reportou **"2 moderate severity
vulnerabilities"**, não "1" como a story e `docs/compatibility.md`
descrevem. É a mesma CVE (GHSA-w5hq-g745-h8pq) listada duas vezes no
relatório — uma entrada para o pacote `uuid` vulnerável em si, outra para
`bull`, que depende dele — um artefato de como `npm audit` conta nós na
árvore de advisories, não uma segunda vulnerabilidade real adicional. Não
muda o veredito: o estado final (pós-fix) é `0 vulnerabilities` em ambas
as contagens, confirmado por esta revisora.

### AC3 (retry real) — escrutínio linha a linha, a claim mais crítica

Mesmo padrão de prova rigorosa que a story035, confirmado linha a linha:

1. `queue.add(..., { attempts: 2, backoff: 10 })` configura o Bull classic
   real para reprocessar o MESMO job uma segunda vez após falha — não é
   uma segunda chamada manual da função no teste. `backoff: 10` é uma
   forma válida de `BackoffOptions` (delay fixo em ms), confirmada contra
   o tipo real da lib.
2. Primeira tentativa: `authorizeCalls` vai a `1` dentro de
   `deliverWithAuthorization` (núcleo frozen), autoriza, e só **depois**
   disso o processor interno roda e lança o erro transitório deliberado
   (`processorCallCount===1` força o throw) — a falha da 1ª tentativa não
   é de autorização, é um erro de negócio simulado que força o Bull
   classic a reenfileirar de verdade via seu próprio mecanismo.
3. Segunda tentativa real do worker: `deliverWithAuthorization` chama
   `authorizer.authorize()` de novo (`authorizeCalls` vai a `2`) **antes**
   de qualquer acesso ao processor da aplicação; o authorizer agora nega,
   e `TenantTransportError` é lançado nesse ponto — o processor interno
   nunca chega a rodar pela segunda vez. Confirmado não só por inferência
   do evento `failed`, mas porque o próprio corpo do processor contém
   `assert.fail('processor must not run a second time...')`, que não
   dispara, e porque `processorCallCount` permanece em exatamente `1` nas
   duas reexecuções desta revisora.
4. `queue.on('failed', ...)` captura as duas falhas esperadas na ordem
   certa; a segunda mensagem contém literalmente `'Tenant authorization
   was denied or revoked for this delivery'` — comparação de substring
   exata do texto de `TenantTransportError`, não correspondência frouxa.
5. Cleanup (`queue.obliterate({force:true})`, `queue.close()`) roda dentro
   do `finally` de `runAC3Retry`/`runAC4Rls`, **antes** do `redis.cleanup()`
   do fixture em `main()` — confirmado por leitura direta do arquivo,
   evitando resíduo dentro do Redis que `docker ps`/`network ls` não
   pegariam sozinhos.

### AC4 (RLS real) e AC1/AC2

- `expected` é calculado a partir do baseline real do harness
  (`rlsBaseline(pg_.evidence.run)`), não hardcoded.
- `runAC1AC2` é deliberadamente unitário (sem Queue/process real). Não é
  lacuna: o dispatcher genérico (`deliverWithAuthorization`) já tem
  cobertura própria independente em `transport-dispatch.test.ts`, presente
  na suíte padrão.
- `sqlTestSchema`/`RLS_PROFILES`/`createTenantDatabase` confirmados
  reaproveitados sem modificação (seção anterior).

### Reexecução independente dos gates (nenhum resultado aceito por
### transcrição)

- `npm run lint` — limpo (`oxlint src tests scripts compat
  --deny-warnings`, sem saída).
- `npm run typecheck` / `npm run pretest` / `npm run build` — todos
  limpos. Typecheck com `admission=CLEAN`, `nativeExit=0`, `accepted=0`,
  `unexpected=0` — **sem uso de waiver**. Build `artifacts=114`, idêntico
  ao declarado.
- `npm run test:tooling` — 37/37, 0 fail.
- `npm test` (suíte default) — exatamente 2270/2270, 0 fail, idêntico ao
  declarado.
- `node scripts/run-tests.mjs bull-classic-transport` rodado **2x
  independentes** contra Docker real (Redis+Postgres simultâneos): ambas
  as rodadas produziram o JSON idêntico ao declarado pelo autor —
  `{"ac1ac2":{"missing":"TENANT_TRANSPORT_CONTEXT_MISSING","denied":"TENANT_TRANSPORT_UNAUTHORIZED"},"ac3":{"firstAttemptRan":true,"secondAttemptDenied":true,"processorCallCount":1},"ac4":{"ok":true,"rows":1}}`,
  `processorCallCount:1` em ambas (nunca 2).
- `docker ps -a` / `docker network ls` verificados antes de qualquer
  execução e após cada rodada: nenhum container/rede novo em nenhum
  momento — zero resíduo (lista idêntica ao baseline pré-execução, contendo
  apenas containers/redes de outros projetos preexistentes, não
  relacionados a esta story). `ps aux` ao final não mostrou nenhum
  processo próprio desta revisão (`run-tests`/Bull/worker) pendurado — as
  únicas ocorrências de `node`/`worker` no `grep` eram processos
  preexistentes do VS Code (`Code Helper`), casando por acidente em
  `--service-worker-schemes` nos argumentos da linha de comando, não
  processos de teste.

### Achado fora de escopo (não bloqueante para esta story)

Mesmo achado já sinalizado pela QA da story035: `docs/stories/
022-shared-core-foundation.md` e `docs/stories/README.md` (linhas 018/019)
seguem modificados no working tree por uma edição não relacionada a esta
story. Fora do allowlist desta story, não tocado por esta revisora.

### Conclusão

Zero achado bloqueante sobre o código desta story. Uma observação não
bloqueante sobre a contagem do `npm audit` (2 entradas vs "1
vulnerabilidade" na prosa do autor/compatibility.md — mesma CVE, não uma
vulnerabilidade real adicional, e já zerada no estado final). **Veredito:
PASS.**

Memória consultada: não (revisão independente, deliberadamente sem
reaproveitar memória/handoff do autor; toda evidência nesta seção foi
reexecutada/reconfirmada do zero por esta revisora, incluindo a reprodução
e reversão do próprio achado de infraestrutura).
