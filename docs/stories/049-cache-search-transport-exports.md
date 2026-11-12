# Story049 — expor `cache`/`search`/`transport` em `package.json`

## Status, objetivo e autoridade

**Draft → InProgress → InReview → Done — QA independente PASS, 12/11/2026.**
Pedido direto do usuário: tratar o item pendente das stories 042-047/035-040
("expor `cache`/`search`/`transport`") em **escopo completo** — subpaths
reais, suíte de empacotamento (`package-content.test.ts`,
`installed-consumer.integration.ts`, fixture de `scripts/checked-tooling.test.mjs`)
atualizada de ponta a ponta.

## Problema

`src/cache/*`, `src/search/postgres-fts.ts` e os seis adapters de
`src/transport/*` (stories 035-047) existiam e tinham testes reais, mas
**não eram alcançáveis por nenhum consumidor externo**: o `exports` map
de `package.json` não tinha nenhum subpath apontando para eles, e Node
ESM rejeita import de subpath não listado (sem wildcard `./*`). Eram
features shipped, porém inacessíveis.

## O que foi feito

### `package.json` — 10 subpaths novos

- `./cache` (barrel novo `src/cache/index.ts`: `createTenantCache`,
  `TenantCacheError`, `resourceKey`, `ResourceKeyError`,
  `shortenResourceKey`, `cachedTenantQuery`, `CacheSqlCompositionError`,
  `invalidateResourceKey`) — zero dependência bare.
- `./cache/ioredis` (`ioredisBackend`) — isolado do barrel acima porque
  é o único arquivo do grupo com import real de `ioredis` (peer opcional).
- `./search` (barrel novo `src/search/index.ts`: `tsMatches`, `tsRank`)
  — só `drizzle-orm` (peer já obrigatório).
- `./transport` (arquivo já existente, inalterado: `dispatch`+`temporal`)
  — zero dependência bare.
- `./transport/grpc`, `./transport/kafka`, `./transport/nats`,
  `./transport/bullmq`, `./transport/bull-classic`,
  `./transport/hot-source` — **cada adapter seu próprio subpath**, não um
  barrel único. Motivo: todos exportam uma função chamada
  `withTenantAuthorization` com assinatura própria por transporte — um
  barrel único colidiria nomes. Isolar por subpath também mantém cada
  peer opcional (`@grpc/grpc-js`, `kafkajs`, `bull`, `bullmq`, `rxjs`)
  fora do grafo de import de quem não usa aquele transporte
  especificamente; `nats`/`kafka`/`bullmq`/`bull-classic` não têm import
  de valor real do driver (só `import type`), logo nem precisavam de
  isolamento por essa razão, mas foram mantidos separados pela colisão
  de nome.

### Allowlists de empacotamento atualizadas (4 lugares distintos)

A suíte de empacotamento não tem uma única fonte de verdade — encontrei
**quatro listas hardcoded independentes** do conjunto de subpaths
suportados, e as quatro precisaram ser atualizadas em conjunto (uma
sozinha não seria suficiente; o build e os testes falham em pontos
diferentes se qualquer uma ficar para trás):

1. `scripts/compile-checked.mjs` (`finalizeBuildBin`) — trava o build
   real (`npm run build`) contra um objeto `exports` hardcoded exato.
   **Esta é a única das quatro que já incluía `./postgres-js/nest`** —
   as outras três estavam desatualizadas em relação a ela mesmo antes
   desta story (achado pré-existente, ver seção própria abaixo).
2. `tests/support/supported-subpaths.ts` — contrato usado por
   `installed-consumer.ts` para validar o `package.json` **real**
   empacotado (`same(Object.keys(exports)..., supportedSubpaths...)`) e
   por `context-runtime-installed.ts` para validar o diretório
   **real** instalado numa lane de consumidor.
3. `tests/package-content.test.ts` — `fixturePackage`/`members()`
   (fixture sintética e fechada usada pelos testes unitários do
   validador de pacote `inspectCandidateArchive`); essa função aplica a
   mesma checagem de `supportedSubpaths` incondicionalmente, inclusive
   sobre fixtures sintéticas — então `fixturePackage` precisou ganhar um
   `export`/par `.js`+`.d.ts` sintético para cada subpath novo, e o teste
   `024` (hardcode de 6 tuplas) e o loop de remoção-de-arquivo (antes
   acoplado a `supportedSubpaths`, agora desacoplado para iterar
   `fixturePackage.exports` diretamente — o acoplamento original só
   funcionava porque as duas listas coincidiam por coincidência).
   Adicionei também casos negativos de fechamento (import bare
   não-permitido) para os 11 subpaths novos.
4. `tests/installed-consumer.integration.ts` — shape-validator do caso
   `C-CONTEXT-CLOSURE` (`list(..., 6)` + `literal('.', './context', ...)`
   hardcoded) e o `sameSet(...)` correspondente; usado por
   `fullReportFixture()`, infraestrutura compartilhada por ~19 testes
   (por isso uma única lista desatualizada quebrou 19 testes de uma vez
   na primeira rodada).
5. `scripts/checked-tooling.test.mjs` (`fixture()`) — copia manualmente
   uma lista de pastas de `src/` para um fixture isolado de build real;
   não tinha `src/search`/`src/transport` (tinha `src/cache` por outro
   motivo pré-existente). Sem isso, o teste `output regression: stale
   suites...` (que roda um build real dentro do fixture) falhava com
   `Missing build export: ./dist/search/index.d.ts`.

### Achado pré-existente, fora do escopo desta story

`./postgres-js/nest` (story031) já era um export real, trancado pelo
`compile-checked.mjs`, mas **nunca tinha sido adicionado** a
`supported-subpaths.ts` nem ao fixture de `package-content.test.ts` nem
ao shape-validator de `installed-consumer.integration.ts` — uma lacuna
real, não hipotética (confirmada lendo o `.d.ts` compilado e o histórico
do commit `84c17c4`). Como falhar a reconstrução das mesmas três listas
só para 10 subpaths novos e ignorar a quarta faria com que
`test:consumer`/as lanes reais de consumidor continuassem falhando por
um motivo anterior a esta story, resolvi o mesmo gap para
`./postgres-js/nest` nas mesmas três listas, como parte desta story (não
há decisão de design nova envolvida — só trazer as listas para o que o
`compile-checked.mjs` já exigia).

## Escopo e limites explícitos

- **Dentro:** `package.json`, `src/cache/index.ts` (novo),
  `src/search/index.ts` (novo), `scripts/compile-checked.mjs`,
  `tests/support/supported-subpaths.ts`, `tests/package-content.test.ts`,
  `tests/installed-consumer.integration.ts`,
  `scripts/checked-tooling.test.mjs`.
- **Fora:** qualquer mudança de comportamento/API dos módulos internos
  de `cache`/`search`/`transport` em si (zero mudança em
  `src/cache/{adapter,resource-key,sql-composition,key-migration,ioredis-backend}.ts`,
  `src/search/postgres-fts.ts`, `src/transport/*.ts` — confirmado por
  `git diff --stat`, só os dois `index.ts` novos foram criados).
- **Fora:** uma nova lane Docker de consumidor instalado dedicada a
  `cache`/`search`/`transport` — ver limitação abaixo.

## Limitação conhecida — `test:consumer`

`npm run test:consumer` (lane real de empacotar+instalar+importar o
pacote como um consumidor externo faria, via `scripts/run-consumer.mjs`)
**não executa neste ambiente interativo**: `prepareInstalledEnvironment`
rejeita a sessão de shell atual antes de chegar a qualquer código desta
story, por uma política de allowlist de variáveis de ambiente do próprio
script (`INSTALLED_WRAPPER_REJECTED`, confirmado com `R014_DEBUG=1`).
Reproduzido **antes de qualquer mudança desta story** (mesmo erro, no
mesmo ponto) — não é uma regressão introduzida aqui, é uma limitação
pré-existente deste shell/sandbox. Validação real de
instalação+import dos 10 subpaths novos por um consumidor externo
**não foi possível nesta sessão**; os gates abaixo cobrem tudo que roda
sem essa lane (incluindo o fechamento estático bare-dependency dos
`.d.ts`/`.js` reais compilados, via `npm run build`).

## Checklist, parecer e parada

- [x] `npm run lint` — limpo.
- [x] `npm run typecheck` — `CLEAN`, zero diagnóstico.
- [x] `npm run build` — limpo, 142 artefatos (antes: 138); `dist/cache`,
      `dist/search` confirmados gerados; `dist/postgres-js/nest`
      confirmado já existente (achado pré-existente).
- [x] `npm run test:tooling` — 37/37, incluindo a reexecução isolada e
      via `npm test` do teste `output regression: stale suites...`
      (87s/42s de subprocessos reais).
- [x] `npm test` — 2319/2319 (zero teste novo adicionado nesta story;
      só correções de fixtures/allowlists existentes).
- [x] Lane Docker real `sql-context` (matriz `postgres:18.6-alpine` +
      `postgres:18.6-bookworm`, serial+parallel) — `exitCode:0`, zero
      `"ok":false`, zero resíduo (`docker ps -a` idêntico ao baseline).
- [ ] Lane Docker `sql` (matriz completa) — **não reexecutada nesta
      story**; escopo é só exports/empacotamento, sem mudança em
      `transaction.ts`/`executor.ts`, então `sql-context` (que já cobre
      `ContextDatabase`) foi considerada suficiente.
- [ ] `npm run test:consumer` — bloqueado neste ambiente (ver seção
      acima), não é um PASS nem um FAIL desta story; QA confirmou de
      forma independente a mesma rejeição pela mesma allowlist de env
      vars do próprio script, sem relação com cache/search/transport.
- [x] QA independente — **PASS**, 12/11/2026 (ver seção própria abaixo).
- [x] Commit.

## QA Record — revisão independente, 12/11/2026

**Veredito: PASS.** Subagente QA dedicado, cético, independente do autor.

Reexecutou do zero: `lint` (limpo), `typecheck` (`CLEAN`), `build`
(`artifacts=142`, confirmou por `ls` que todos os `dist/` dos 10
subpaths novos + `./postgres-js/nest` existem), `test:tooling` (37/37),
`npm test` (2319/2319), `sql-context` 2× (`exitCode:0`, zero
`"ok":false`, zero resíduo Docker — `docker ps -a` idêntico antes/depois).
Confirmou de forma independente que `test:consumer` continua bloqueado
pela mesma allowlist de env vars do shell (`prepareInstalledEnvironment`),
sem relação com esta story.

Leu por inteiro `src/cache/index.ts` e `src/search/index.ts` (zero
colisão de nome). Confirmou via `git diff --stat` isolado que
`src/cache/{adapter,resource-key,sql-composition,key-migration,ioredis-backend}.ts`,
`src/search/postgres-fts.ts` e todos os `src/transport/*.ts` ficaram
com diff vazio — zero mudança de comportamento, só os dois `index.ts`
novos foram criados. Confirmou via `grep` que `kafka.ts`/`bullmq.ts`/
`bull-classic.ts`/`nats.ts` só importam seus drivers via `import type`
(sem valor real), e que `grpc.ts`/`hot-source.ts` são os únicos com
import de valor real (`@grpc/grpc-js`/`rxjs`) — nenhum adapter foi
mesclado em barrel único. Confirmou que todas as peerDependencies
necessárias já estavam declaradas antes desta story (`git diff` do
`package.json` só altera o bloco `exports`).

**Nenhum achado bloqueante ou não-bloqueante.** Uma observação descartada
como inofensiva: `supported-subpaths.ts` lista `bare: ['kafkajs']`/
`['bullmq']`/`['bull']` para subpaths cujo `.js` emitido não importa
esses pacotes de verdade (só `import type`) — allowlist permissiva não
exercida, não um defeito.

Nota da QA, fora do escopo desta story: o working tree também contém
mudanças da story048 (já com gate próprio PASS em
`docs/qa/gates/048-context-child-scope.yml`), não revisadas por esta
rodada — registrado para quem decidir sobre a estratégia de commit.

reviewer: Quinn (@qa) / subagente opencode `general`, independente do autor.

## Dev Agent Record — autoria e execução real, 11/11/2026

### File List

- `packages/tenancy/package.json` — 10 subpaths novos em `exports`.
- `packages/tenancy/src/cache/index.ts` (novo).
- `packages/tenancy/src/search/index.ts` (novo).
- `packages/tenancy/scripts/compile-checked.mjs` — allowlist de build
  (`finalizeBuildBin`) com os 10 subpaths novos.
- `packages/tenancy/tests/support/supported-subpaths.ts` — 10 entradas
  novas + `./postgres-js/nest` (achado pré-existente).
- `packages/tenancy/tests/package-content.test.ts` — `fixturePackage`,
  `members()`, teste `024`, loop de remoção desacoplado, casos
  negativos de fechamento novos.
- `packages/tenancy/tests/installed-consumer.integration.ts` — shape de
  `C-CONTEXT-CLOSURE` e `sameSet` correspondente.
- `packages/tenancy/scripts/checked-tooling.test.mjs` — `fixture()`
  copia `src/search` e `src/transport` agora.

Memória consultada: não (nenhuma lembrança de longo prazo existente era
relevante para esta tarefa específica de empacotamento).
