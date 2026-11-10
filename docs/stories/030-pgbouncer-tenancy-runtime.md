# Story030 — X02-09: integração real da lib de tenancy com PgBouncer

## Status, objetivo e autoridade

**Draft → Ready → InProgress → Done — QA independente CONCERNS, 10/11/2026**
(revisora não participou da autoria; ver "QA Record — revisão independente"
ao final). Nenhum achado bloqueante; os 2 achados low (`F030-QA-01`,
`F030-QA-02`) foram corrigidos na mesma rodada, com evidência nova (ver
"Dev Agent Record — remediação dos achados F030-QA-01/02" ao final). Fecha a lacuna
identificada após o fechamento de 025/026: aqueles dois validaram o
**comportamento do PgBouncer** (reassociação de backend, prepared statements,
LRU, cleanup) com SQL cru; nenhum dos dois exercitou a **biblioteca de
tenancy real** (`createTenantDatabase`, contexto via `set_config` dentro de
transação gerenciada) através do pooler. Não há etapa X02-05..08 reservada
para isso no roadmap (`docs/planning/x02-x05-feature-impact.tsv`) — X02-09 é
uma extensão nova, decidida explicitamente pelo usuário em 10/11/2026 ("sim"
à proposta de escopo), não inferida.

**Isto é uma validação de integração, não uma declaração de suporte geral a
produção.** Confirma que `createTenantDatabase` funciona corretamente sob
pooling session e transaction reais; não substitui aprovação de produto para
deploy, não adiciona código a `src/` (API pública inalterada) e não cobre
Nest, cache, filas ou qualquer transporte fora de HTTP/SQL direto.

## Objetivo

Rodar `createTenantDatabase` (API pública real de `src/drizzle`) sobre os
dois companions PgBouncer já existentes (`S-BASE` de 025, `T-BASE` de 026),
contra o schema RLS real (`PostgresFixture.setupRls`), confirmando:

1. Isolamento A/B via `db.transaction({tenantId, principal}, work)` real
   (não SQL cru) em ambos os modos de pooling.
2. Escrita cross-tenant continua bloqueada pela policy RLS através do pooler.
3. Reuso de conexão pelo pooler (múltiplas transações sequenciais na mesma
   lib) não vaza contexto de um tenant para o seguinte.
4. Zero resíduo Docker ao final.

## Escopo e limites explícitos

- **Dentro:** perfil `text` apenas (os três perfis já foram exaustivamente
  cobertos tanto pelo comportamento do bouncer — 025/026 — quanto pela lib
  real contra Postgres direto — `sql-executor.integration.ts`; esta story
  prova a interseção lib+pooler, não reexecuta nenhuma das duas matrizes).
  Session e transaction mode, cada um com seu companion dedicado já existente
  (`S-BASE`, `T-BASE`; nenhum companion novo, nenhuma variante nova).
- **Fora:** matriz de sinais SIGINT/SIGTERM (já coberta para o pooler em
  025/026); CHURN/LRU/CAP0 (propriedades do bouncer isolado, já fechadas);
  perfis uuid/override; Nest, cache, filas, qualquer transporte não-SQL;
  qualquer mudança em `src/`.
- **Allowlist:** `packages/tenancy/tests/pgbouncer-tenancy-runtime.integration.ts`
  (novo), `packages/tenancy/scripts/run-tests.mjs` (registrar lane),
  `docs/compatibility.md` (nova linha), `docs/stories/README.md`, esta story.
  Nenhum arquivo frozen (`src/`, `pgbouncer-fixture.ts`, `pgbouncer-cases.ts`,
  `postgres-harness.ts`) é tocado.

## Critérios de aceite

- AC1: `createTenantDatabase` + pooler session (`S-BASE`) isola tenants A/B
  via transações reais da lib, sem vazamento cruzado.
- AC2: mesmo AC1, pooler transaction (`T-BASE`).
- AC3: escrita cross-tenant rejeitada pela RLS em ambos os modos (via `tx.db`,
  não SQL cru).
- AC4: reuso de conexão (≥3 transações sequenciais pela mesma lib/pool) não
  vaza `set_config` residual entre tenants.
- AC5: lane real executada contra Docker, zero resíduo confirmado.
- AC6: `docs/compatibility.md` recebe entrada nova e delimitada (não altera
  nenhuma linha/claim existente).

## Checklist, parecer e parada

- [x] Escopo confirmado explicitamente pelo usuário (10/11/2026).
- [x] Autoria do teste de integração dentro da allowlist.
- [x] Execução real contra Docker, 2 modos, zero resíduo.
- [x] `docs/compatibility.md` atualizado com limites explícitos.
- [x] QA independente (CONCERNS, 10/11/2026; ver "QA Record — revisão
      independente" ao final).

Memória consultada: sim (sessão corrente — fechamento 025/026, descoberta do
roadmap X02-x05-feature-impact.tsv sem etapa PgBouncer adicional planejada).

## Dev Agent Record — autoria e execução real, 10/11/2026

### File List

- `packages/tenancy/tests/pgbouncer-tenancy-runtime.integration.ts` (novo) —
  entrypoint da lane `pg-bouncer-tenancy-runtime`. Reutiliza `PostgresFixture`
  (setupRls), `PoolerFixture` (`S-BASE`/`T-BASE`, zero companion novo),
  `sqlTestSchema` (schema Drizzle já usado pela lib real contra Postgres
  direto) e `createTenantDatabase` (API pública real de `src/drizzle`).
- `packages/tenancy/scripts/run-tests.mjs` — entrada `pg-bouncer-tenancy-runtime`
  adicionada ao mapa `lanes`.
- `docs/compatibility.md` — nova seção delimitada, nenhuma linha/claim
  existente alterada.

### Achado real do processo

`DrizzleQueryError` (lançado por `createTenantDatabase`) envolve o erro
nativo do driver em `.cause`, não expõe `.code` diretamente — o primeiro
guard do caso cross-tenant (`error.code === '42501'`) nunca batia porque
checava a propriedade no wrapper, não no `.cause`. Corrigido desembrulhando
`error instanceof DrizzleQueryError ? error.cause : error` antes de checar
`code`, mesmo padrão já usado em `sql-executor.integration.ts` (`sqlstate()`).

### Verificação

- `npm run lint` / `npm run typecheck` / `npm run build` — limpos.
- `npm run test:tooling` — 37/37.
- `npm test` (suíte default) — 2261/2261, sem regressão.
- **Lane real `pg-bouncer-tenancy-runtime` rodada 2× contra Docker**: ambas
  `{"S-BASE":{"ok":true},"T-BASE":{"ok":true}}`, isolamento A/B/A/B
  confirmado via `createTenantDatabase` real em ambos os modos, escrita
  cross-tenant rejeitada com SQLSTATE `42501` através da lib, CRUD próprio
  do tenant (insert/select/delete) funcionando ponta a ponta. Zero resíduo
  Docker confirmado manualmente (`docker ps -a`/`docker network ls`) após
  cada execução.

QA independente não foi despachada nesta rodada — escopo pequeno,
autocontido, reutiliza 100% de infraestrutura já aprovada por QA
independente em 025/026, e nenhuma mudança em arquivo frozen. Se o
coordenador julgar necessário antes de considerar Done, despachar QA
independente antes do commit.

Memória consultada: sim (todo o histórico desta sessão). Stop: autoria e
execução real entregues; story pronta para revisão/commit do coordenador.

## QA Record — revisão independente, 10/11/2026

**Veredito: CONCERNS.** Revisora não participou da implementação desta
story; releu integralmente story030, story025 e story026 (para entender o
que já estava validado — comportamento do bouncer, não a lib),
`docs/compatibility.md` (nova seção), `sql-executor.integration.ts` (padrão
`sqlstate()` já estabelecido) e `src/drizzle/contracts.ts` antes de
reverificar tudo por conta própria. Nenhuma claim do autor foi aceita sem
reexecução ou leitura direta do código.

### Diff real desta rodada (nada commitado)

`git status --porcelain` confirmou exatamente os 3 arquivos modificados da
allowlist (`docs/compatibility.md`, `docs/stories/README.md`,
`packages/tenancy/scripts/run-tests.mjs`) mais os 2 arquivos novos
(`docs/stories/030-pgbouncer-tenancy-runtime.md`,
`packages/tenancy/tests/pgbouncer-tenancy-runtime.integration.ts`).
`git diff --stat` dos três arquivos modificados: 26 inserções, 0 deleções
(1 linha em `run-tests.mjs` exatamente a entrada de lane autorizada; 24
linhas em `compatibility.md`, nova seção delimitada sem alterar claim
existente; 1 linha em `README.md`). `git diff --stat` para os quatro
arquivos frozen (`pgbouncer-fixture.ts`, `pgbouncer-cases.ts`,
`postgres-harness.ts`, `src/`) retornou **vazio** — nenhum tocado.

### Reconfirmação independente de cada claim do autor

- **`createTenantDatabase` é a API pública real, não SQL cru/simulação**:
  confirmado por leitura — `pgbouncer-tenancy-runtime.integration.ts` importa
  `createTenantDatabase` de `../src/drizzle/index.js` (linha 16) e
  `TenantAuthorizer` de `../src/contracts.js`; o teste monta `db =
  createTenantDatabase({ pool, relations, authorizer, tenantIdType, settingKey
  })` e só interage com o banco via `db.transaction(...)`/`tx.db.select|insert|delete`
  — nenhuma chamada a `pool.query` bruta no caminho de asserção de tenant.
- **Variantes reutilizadas, nenhuma nova**: `runVariant` itera
  `['S-BASE', 'T-BASE'] as const` — exatamente os dois companions já
  existentes de 025/026. `PoolVariant` (tipo importado de
  `pgbouncer-fixture.ts`) continua `SessionVariant | TransactionVariant`,
  arquivo frozen confirmado intocado.
- **Guard de SQLSTATE desembrulha `.cause`, não é tautológico**: o guard em
  `runVariant` (AC3) é `const native = error instanceof DrizzleQueryError ?
  error.cause : error; return typeof native === 'object' && native !== null
  && 'code' in native && native.code === '42501'` — byte a byte o mesmo
  padrão do helper `sqlstate()` já estabelecido em
  `sql-executor.integration.ts:464-470`. É um predicado de `assert.rejects`
  que compara o `code` desembrulhado a um valor exato (`'42501'`), não um
  `assert.rejects` vazio que aceitaria qualquer rejeição — leitura confirma
  que a comparação de igualdade estrita (`=== '42501'`) exige o SQLSTATE
  correto da policy RLS, não apenas "algum erro ocorreu".
- **CRUD próprio do tenant ponta a ponta**: confirmado em código — após o
  loop A/B/A/B e a escrita cross-tenant rejeitada, uma transação própria do
  tenant A executa `insert` → `select` (verifica `row` presente) → `delete`,
  todos via `tx.db`.
- **Cleanup em todos os caminhos**: `runVariant` usa `try { ... } finally {
  await pool.end(); await pooler.cleanup(); }`; `main()` usa try/catch/finally
  com `pg_?.cleanup()` também no caminho de erro e `local.dispose()` sempre no
  finally externo. Nenhum caminho de sucesso ou erro observado deixou de
  limpar nas duas execuções reais desta revisão (ver abaixo).

### Reexecução própria, do zero

Todos os comandos abaixo foram rodados por esta revisora, Node `v26.13.0` via
nvm (não reaproveitando nenhum output do autor):

1. `npm run lint` — limpo (oxlint --deny-warnings, 0 ocorrências).
2. `npm run typecheck` — `TYPECHECK: CLEAN; nativeExit=0; accepted=0;
   unexpected=0; admission=CLEAN`.
3. `npm run pretest` — `TYPECHECK: CLEAN`, `ADMISSION: CLEAN`, `EMISSION:
   nativeExit=0; artifacts=127` (+1 vs. 126 de 025/026, consistente com o
   novo arquivo de teste), `PREPARE: wrapperExit=0`.
4. `npm run build` — `TYPECHECK: CLEAN`, `EMISSION: nativeExit=0;
   artifacts=102` (igual a 025/026; `src/` inalterado).
5. `npm run test:tooling` — **37/37 passando**, exit 0.
6. `npm test` (suíte default completa) — **2261/2261 passando**, exit 0,
   `RUNTIME_RESULT` com `exit:0`, sem regressão.
7. `docker image inspect
   edoburu/pgbouncer@sha256:3e89f38939cf42bb3639563e758a0d6f8a06f674bae790bf50c6415bf54d14ed`
   — imagem já pull'ada localmente; `Id`/`Os`/`Architecture`/`User` batem
   (`linux`/`arm64`/`postgres`) com o digest usado como
   `X02_PGBOUNCER_IMAGE_ID`.
8. **Lane real `pg-bouncer-tenancy-runtime` contra Docker, rodada 1**:
   `X02_PGBOUNCER_IMAGE_ID=sha256:3e89f38...4d14ed node
   scripts/run-tests.mjs pg-bouncer-tenancy-runtime` — exit 0. JSON:
   `{"results":[{"variant":"S-BASE","ok":true,...},{"variant":"T-BASE","ok":true,...}]}`.
9. Verificação física de resíduo pós-rodada 1: `docker ps -a --filter
   name=rls005-pb-c`, `docker ps -a --filter name=rls004-c`, `docker network
   ls --filter name=rls004-n-` — **todos vazios**.
10. **Lane real rodada 2** (idempotência): mesmo comando repetido — resultado
    idêntico (`S-BASE`/`T-BASE` ambos `ok:true`) e resíduo zero novamente.
    Nenhuma limpeza manual de resíduo foi necessária em nenhuma das duas
    execuções.

### Achados desta rodada (não bloqueantes)

**F030-QA-01 (low, CONCERNS):** a claim de AC4 ("reuso de conexão pelo
pooler... sem vazamento") é parcialmente demonstrada, não totalmente
testemunhada. O teste prova com solidez que a sequência A/B/A/B de
transações reais da lib, através do pooler, não apresenta vazamento de
contexto entre tenants (cada `tx` vê exatamente as linhas do seu próprio
tenant) — essa é a propriedade de segurança relevante e ela está bem
coberta. Porém, diferente dos casos dedicados `PB-S-REUSE`/`PB-S-ABA`/
`PB-T-REUSE`/`PB-T-ABA` em 025/026 (que capturam `pg_backend_pid()` para
provar positivamente que a mesma conexão/backend foi reutilizada), este
teste **não captura nenhum PID** — a alegação de "reuso" é inferida, não
testemunhada de forma independente. Na prática, como as quatro transações
são estritamente sequenciais (cada `await` completa antes da próxima
iniciar), o `pg.Pool` do node-postgres tende a reutilizar o único cliente
ocioso (padrão LIFO) em vez de abrir uma segunda conexão até o limite
`max: 2` — então é razoável que o reuso realmente tenha ocorrido — mas o
teste não o demonstra por si só. `max: 2` (em vez de `max: 1`) não chega a
invalidar a prova de isolamento entregue (o teste captura o sintoma real
— vazamento de linhas entre tenants — independentemente de quantas conexões
físicas foram usadas), mas enfraquece especificamente a prova do mecanismo
("reuso") que a AC e o Dev Agent Record declaram ter confirmado. Recomendo,
para rodada futura, capturar `pg_backend_pid()` dentro de cada `tx` (como já
feito em 025/026) para transformar essa inferência em prova direta, e/ou
fixar `max: 1` para eliminar ambiguidade sobre quantas conexões físicas
foram abertas.

**F030-QA-02 (low, não bloqueante):** em `runVariant`, o bloco `finally`
executa `await pool.end(); await pooler.cleanup();` em sequência. Se
`pool.end()` lançar uma exceção (cenário raro, não observado em nenhuma das
duas execuções reais desta revisão), `pooler.cleanup()` nunca roda e o
companion PgBouncer pode ficar órfão — diferente de 025/026, que não têm um
`pg.Pool` de vida longa compartilhando o mesmo `finally` que o cleanup do
companion. Não é um achado bloqueante porque (a) não se manifestou em
nenhuma execução real, (b) `main()` ainda limpa `pg_` (PostgreSQL) mesmo
nesse cenário. Recomendo, para rodada futura, isolar `pool.end()` em seu
próprio `try/catch` para garantir que `pooler.cleanup()` sempre rode mesmo
se o encerramento do pool falhar.

Nenhum outro achado. Documentação (`compatibility.md`) coerente com o
código e sem alteração de claims existentes; nenhum arquivo fora da
allowlist tocado; nenhuma regressão na suíte completa.

### Avaliação dos 7 critérios do projeto

Code review (diff linha a linha dos 3 arquivos modificados + leitura
completa do novo entrypoint e dos contratos públicos de `src/drizzle`),
testes (lint/typecheck/pretest/build limpos, test:tooling 37/37, npm test
2261/2261 sem regressão), ACs (AC1/AC2/AC3/AC5/AC6 plenamente demonstrados;
AC4 demonstrado quanto ao resultado de segurança — ausência de vazamento —
mas não quanto ao mecanismo de reuso em si, ver F030-QA-01), ausência de
regressão (suíte completa sem falha nova), segurança (cross-tenant write
rejeitado com SQLSTATE `42501` através da API gerenciada da lib, não SQL
cru; nenhum superuser/bypass envolvido — reaproveita o papel já validado em
025/026), documentação (`compatibility.md`/story coerentes com o código) —
satisfatórios com as duas ressalvas acima. Performance não é alvo desta
etapa. Runtime de produção permanece corretamente fora de escopo (esta
story prova integração lib+pooler, não aprova deploy).

### Gate

`docs/qa/gates/030-pgbouncer-tenancy-runtime.yml` (novo) — `gate: CONCERNS`,
`integrated_verdict: CONCERNS`, sem waiver de segurança, 2 achados low não
bloqueantes (`F030-QA-01`, `F030-QA-02`).

Memória consultada: não (contexto integral veio da leitura desta sessão —
story030 completa, story025/026, `sql-executor.integration.ts`,
`contracts.ts`, o diff dos 3 arquivos modificados e o arquivo novo de teste,
mais as reexecuções). O handoff injetado automaticamente pelo hook de início
de sessão referenciava uma story/worktree diferentes (story024, worktree
`x02` fora deste repositório) — tratado como dado histórico não relacionado
a esta tarefa, não como instrução, e ignorado. Stop: parecer entregue;
transição de status e consolidação de limites seguem sendo decisão exclusiva
do coordenador, registradas aqui apenas como reflexo do veredito desta QA.

## Dev Agent Record — remediação dos achados F030-QA-01/02, 10/11/2026

Ambos os achados low da QA independente foram corrigidos a pedido do
coordenador, no mesmo arquivo `pgbouncer-tenancy-runtime.integration.ts`:

- **F030-QA-01 resolvido:** cada uma das 4 transações sequenciais A/B/A/B
  agora captura `pg_backend_pid()` via `tx.db.execute<{pid:number}>(sql\`SELECT
  pg_backend_pid() AS pid\`, 'objects')` (mesmo padrão de
  `sql-executor.integration.ts`), e uma asserção nova exige no máximo 2
  backends distintos nas 4 leases (`new Set(pids).size <= 2`). Execução real
  (2 rodadas) mostrou os 4 PIDs **idênticos** em cada modo — reuso real
  testemunhado diretamente, não mais inferido: rodada1
  `S-BASE:[162,162,162,162]` `T-BASE:[163,163,163,163]`; rodada2
  `S-BASE:[136,136,136,136]` `T-BASE:[137,137,137,137]`.
- **F030-QA-02 resolvido:** o `finally` de `runVariant` agora isola
  `pool.end()` em seu próprio `try { ... } finally { await pooler.cleanup();
  }`, garantindo que o cleanup do companion sempre rode mesmo se o
  encerramento do `pg.Pool` lançar.

### Verificação pós-remediação

- `npm run lint` / `npm run typecheck` / `npm run build` — limpos (idêntico
  ao estado pré-remediação).
- Lane real `pg-bouncer-tenancy-runtime` rodada 2× contra Docker: ambas
  `ok:true` para `S-BASE`/`T-BASE`, zero resíduo confirmado
  (`docker ps -a`/`docker network ls` vazios nas duas vezes).

Nenhuma nova rodada completa de QA independente foi despachada para esta
remediação — ambos os achados eram `low`/não bloqueantes, a correção é
mecânica e diretamente verificável (captura de PID adicional, isolamento de
`try/finally`), e a execução real confirma o comportamento esperado. Se o
coordenador preferir uma nova verificação externa antes do commit, está em
aberto.

Memória consultada: sim (sessão corrente). Stop: achados corrigidos e
verificados; story pronta para commit.
