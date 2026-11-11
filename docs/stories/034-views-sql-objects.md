# Story034 — X02-08: views e objetos SQL

## Status, objetivo e autoridade

**Draft → Done — QA independente PASS, 11/11/2026** (revisora não participou
da autoria; ver "QA Record — revisão independente" ao final; zero achados
bloqueantes, 1 observação não bloqueante sobre precisão de causa,
`F034-QA-01`). Próxima etapa do roadmap X02
(`docs/planning/x02-x05-feature-impact.tsv`), decidida por instrução direta
do usuário ("rode o 1 e 2"). Pesquisa real feita via WebFetch contra a
documentação oficial do PostgreSQL (`CREATE VIEW`,
postgresql.org/docs/current/sql-createview.html), não apenas conhecimento
do modelo.

## Achado de segurança real (motivo central desta story)

**Por padrão, uma view sobre uma tabela com RLS usa as policies do DONO da
view, não do usuário que executa a query** (fonte oficial, seção Notes de
`CREATE VIEW`): *"If any of the underlying base relations has row-level
security enabled, then by default, the row-level security policies of the
view owner are applied, and access to any additional relations referred to
by those policies is determined by the permissions of the view owner."*

A opção `security_invoker = true` (PostgreSQL 15+) inverte isso: *"the
policies and permissions of the invoking user are used instead, as if the
base relations had been referenced directly from the query using the
view."*

**Implicação direta para o modelo de segurança deste projeto** (`AGENTS.md`
§Modelo de segurança, item 5: "Cobertura comprovada... só podem ser
classificados como protegidos se existir mecanismo efetivo e teste
correspondente"): se um consumidor criar uma view sobre uma tabela RLS
usando uma role DIFERENTE da role de aplicação (ex: role de migração/admin
dona da view), o isolamento de tenant pode ser **contornado por desenho do
Postgres**, não por bug da lib — a menos que a view seja criada com
`security_invoker = true`. Isto precisa ser demonstrado e documentado
explicitamente, não presumido.

## Objetivo

1. Provar, contra PostgreSQL real, que uma view criada **com
   `security_invoker = true`** sobre uma tabela RLS preserva isolamento de
   tenant corretamente através de `tx.db.select().from(view)`.
2. Provar, como **contraprova de segurança** (não endosso), o que acontece
   **sem** `security_invoker` quando dono da view ≠ role de aplicação —
   documentar o resultado real observado, sem prometer proteção que não foi
   demonstrada.
3. Exercitar `refreshMaterializedView` (já presente em
   `TenantQueryDatabase`/`ContextQueryDatabase` desde o pick de métodos
   original, nunca executado contra Postgres real) sobre uma materialized
   view, confirmando que a API funciona e documentando que `REFRESH
   MATERIALIZED VIEW` roda fora de qualquer policy RLS por natureza (é uma
   operação de manutenção, não uma leitura tenant-scoped — limite a
   documentar, não a "corrigir").

## Escopo e limites explícitos

- **Dentro:** uma view simples (`CREATE VIEW ... WITH (security_invoker =
  true) AS SELECT ...`) sobre o schema RLS já existente (perfil `text`);
  contraprova com view sem `security_invoker` e dono diferente; uma
  materialized view mínima + `refreshMaterializedView`.
- **Fora:** parser de SQL genérico no core ("No arbitrary SQL parser in
  core"); suporte geral a qualquer categoria de view/materialized view
  (explicitamente não prometido pelo TSV: "No generic support for
  definer/materialized views;list still pending" — este fechamento cobre
  só os casos acima, não declara suporte universal); mudança em `src/`
  (`refreshMaterializedView` já é público; só falta execução real).
- **Allowlist:** `packages/tenancy/tests/views-sql-objects.integration.ts`
  (novo), `packages/tenancy/scripts/run-tests.mjs` (registrar lane),
  `docs/security.md` (achado de segurança, se o arquivo existir —
  verificar antes de criar) ou `docs/compatibility.md` (fallback),
  `docs/stories/README.md`, esta story.

## Critérios de aceite

- AC1: view com `security_invoker = true`, mesma role (`fixture_app`) como
  dono e invocador — isolamento preservado, dataset A/B conhecido.
- AC2: contraprova documentada — view **sem** `security_invoker`, dono
  diferente da role de aplicação, resultado real observado (vaza ou não,
  com evidência, sem suposição).
- AC3: `refreshMaterializedView` executado real sobre uma materialized view
  mínima; documentado que o refresh em si não é tenant-scoped.
- AC4: lane real executada contra Docker, zero resíduo confirmado.
- AC5: achado de segurança (security_invoker) documentado explicitamente em
  local apropriado (`docs/security.md` se existir, senão
  `docs/compatibility.md`), sem alterar claims existentes.

## Checklist, parecer e parada

- [x] Verificar se `docs/security.md` existe antes de escrever.
- [x] Testes de integração reais contra Docker.
- [x] Gates completos (lint/typecheck/build/test:tooling/npm test).
- [x] Documentação atualizada.
- [x] QA independente (PASS, 11/11/2026 — ver "QA Record" ao final).

Memória consultada: sim (sessão corrente — pesquisa real via WebFetch da
documentação oficial PostgreSQL CREATE VIEW, roadmap TSV).

## Dev Agent Record — autoria e execução real, 11/11/2026

### Mudança em arquivo frozen — autorizada explicitamente pelo usuário

A infraestrutura de fixture existente (`fixture_app` só tem `USAGE`+DML na
schema RLS, nunca `CREATE`) não permitia demonstrar o cenário positivo
(view com `security_invoker=true`) sem tocar `postgres-harness.ts`. O
usuário confirmou explicitamente ("1") autorizar essa mudança frozen antes
de eu prosseguir — conforme exigido pelo modelo de segurança do projeto
("Se um finding real exigir mudança frozen, interromper e encaminhar
reabertura explícita, não contornar a proteção").

**3 novos doctor fixture cases adicionados** (aditivos, nenhum caso
existente alterado):
- `packages/tenancy/tests/support/doctor-fixture-cases.ts` — `'view-security-invoker'`
  e `'materialized-view'` adicionados ao array fechado `DOCTOR_FIXTURE_CASES`.
- `packages/tenancy/tests/support/postgres-harness.ts` — dois novos `case`
  em `configureDoctorCase`: `'view-security-invoker'` (`CREATE VIEW ...
  WITH (security_invoker = true)`, dono = role admin) e `'materialized-view'`
  (`CREATE MATERIALIZED VIEW ...`, dono = role admin); ambos com `GRANT
  SELECT` para `fixture_app`, mesmo padrão do caso `'view'` já existente.
- `packages/tenancy/tests/doctor.integration.ts` — `DOCTOR_FIXTURE_CASES.length`
  atualizado 37→39; duas novas entradas em `CLOSED_EXPECTATIONS`, ambas
  `outcome: 'unrecognized'` (mesma classificação do caso `'view'` já
  existente — o doctor não analisa views/matviews, fora do seu subset de
  relações regulares, por desenho).

**Zero mudança em qualquer outro arquivo `src/` ou lógica de negócio** —
só três entradas de dados aditivas num catálogo fechado de fixtures de
teste já existente.

### File List (allowlist original)

- `packages/tenancy/tests/views-sql-objects.integration.ts` (novo) — lane
  real `views-sql-objects`.
- `packages/tenancy/scripts/run-tests.mjs` — entrada `views-sql-objects`
  adicionada ao mapa `lanes`.
- `docs/security.md` — achado de segurança documentado (arquivo já
  existia, verificado antes de escrever).

### Achados reais do processo

1. **Confirmado real, não só pela doc:** view **sem** `security_invoker`
   sobre tabela RLS, dono ≠ invocador — vaza TODOS os tenants (`totalRows:
   3` em vez de 1), porque o dono da view (role admin) também é dono da
   tabela base e está isento de RLS por padrão do Postgres (sem `FORCE ROW
   LEVEL SECURITY`). Com `security_invoker=true`, a mesma consulta pela
   mesma role `fixture_app` respeita corretamente o isolamento (`ownTenantRows:
   1`).
2. **`REFRESH MATERIALIZED VIEW` exige ownership real no Postgres.**
   `fixture_app` (role de aplicação, sem `CREATE`/ownership por desenho de
   segurança) recebeu `permission denied for materialized view` (SQLSTATE
   `42501`) ao tentar `tx.db.refreshMaterializedView(matView)` — confirmando
   que refresh é uma operação administrativa fora do alcance da role de
   aplicação, não uma lacuna da lib.
3. **Um erro dentro de uma transação gerenciada aborta a transação inteira**
   (mesmo padrão já descoberto na story032): a primeira tentativa capturava
   o erro do refresh *dentro* do mesmo `db.transaction(...)` e seguia —
   isso fazia a transação Postgres ficar "aborted" internamente, e a
   checagem de confirmação pós-callback da lib falhava com erro genérico
   ("Tenant transaction command was not confirmed"), mascarando a causa
   real. Corrigido rodando o refresh em sua própria transação e usando
   `assert.rejects` no nível de `db.transaction(...)`.
4. **`DrizzleQueryError.cause`** (não `.code` direto) é onde o SQLSTATE
   nativo (`42501`) vive — mesmo padrão já usado em `sql-executor.integration.ts`
   e story030.

### Verificação

- `npm run lint` / `npm run typecheck` / `npm run build` — limpos
  (artifacts=110, consistente).
- `npm run test:tooling` — 37/37.
- `npm test` (suíte default) — 2270/2270, sem regressão.
- **Lane `doctor` reexecutada do zero** (com as env vars de handoff
  `DOCTOR013_PROD_MAIN_SHA256`/`DOCTOR013_HOST_FIX_SHA256` calculadas a
  partir dos arquivos reais) — **164/164**, incluindo os 3 novos doctor
  cases, todos classificados `unrecognized` como esperado. Zero resíduo
  Docker.
- **Lane real `views-sql-objects` rodada 2× contra Docker**: ambas
  idênticas — `invoker.ownTenantRows:1`, `definer.sawOtherTenant:true`
  (`totalRows:3`), `matview.refreshDeniedCode:"42501"`. Zero resíduo
  Docker confirmado manualmente após cada execução.

Memória consultada: sim (sessão corrente). Stop: autoria, pesquisa,
mudança frozen autorizada e execução real entregues; aguardando QA
independente (despachada em conjunto com story033 — mesmos arquivos
frozen tocados).

## QA Record — revisão independente, 11/11/2026

**Veredito: PASS.** Revisora (subagente @qa) não participou da implementação
desta story; tratada com rigor extra por modificar arquivo frozen
(`postgres-harness.ts`/`doctor-fixture-cases.ts`). Despachada em conjunto
com story033 (mesmos arquivos frozen tocados). Releu integralmente
story034, `docs/security.md` (seção nova, completa),
`packages/tenancy/tests/views-sql-objects.integration.ts` inteiro,
`docs/planning/x02-x05-feature-impact.tsv` (linha X02-08),
`.claude/rules/story-lifecycle.md`, antes de reexecutar e reverificar tudo
por conta própria.

### Diff real desta rodada — mudança frozen tratada com rigor extra

`git diff -- packages/tenancy/tests/support/doctor-fixture-cases.ts`: uma
única linha alterada, puramente aditiva — `'view-security-invoker'` e
`'materialized-view'` inseridos no array `DOCTOR_FIXTURE_CASES` logo após
`'view'`; nenhuma entrada existente removida, renomeada ou reordenada de
forma que alterasse semântica.

`git diff -- packages/tenancy/tests/support/postgres-harness.ts`: dois novos
`case` inseridos em `configureDoctorCase` (+6 linhas), nenhum `case`
existente tocado. Confirmado por leitura do switch inteiro (linhas 512-606):
`'view-security-invoker'` usa `CREATE VIEW ... WITH (security_invoker =
true) AS SELECT id, tenant_id, value FROM "Fixture Text".parents` +
`GRANT SELECT ... TO fixture_app`; `'materialized-view'` usa `CREATE
MATERIALIZED VIEW ... AS SELECT id, tenant_id, value FROM "Fixture
Text".parents` + mesmo `GRANT`. A mutação roda via `this.query(mutation)`
(linha 608), que por padrão (`app=false`, linha 380-387) executa como
`fixture_admin` — confirmando que o dono de ambos os novos objetos é a role
administrativa, exatamente como a story declara, não uma suposição.

`git diff -- packages/tenancy/tests/doctor.integration.ts`:
`DOCTOR_FIXTURE_CASES.length` alterado de `37` para `39` (bate
exatamente com as 2 entradas novas); 2 novas entradas em
`CLOSED_EXPECTATIONS`, ambas `outcome: 'unrecognized'` — mesma
classificação da entrada `view` já existente (`'explicit shared view is
outside regular-relation subset'`), com texto de `reason` coerente e
distinto para cada caso novo, não copiado sem adaptação.

`git diff --stat` completo confirma exatamente os 7 arquivos modificados
declarados (nenhum arquivo extra, nenhum arquivo de `src/` tocado) mais os
2 arquivos novos (`views-sql-objects.integration.ts` e `033-...md`/
`034-...md`, estes últimos compartilhados com story033).

### Verificação independente da citação oficial do PostgreSQL

Fonte buscada diretamente por esta revisora (WebFetch de
`postgresql.org/docs/current/sql-createview.html`, seção Notes), não aceita
por transcrição do autor. Texto oficial encontrado, íntegra:

> "If any of the underlying base relations has row-level security enabled,
> then by default, the row-level security policies of the view owner are
> applied, and access to any additional relations referred to by those
> policies is determined by the permissions of the view owner. However, if
> the view has security_invoker set to true, then the policies and
> permissions of the invoking user are used instead, as if the base
> relations had been referenced directly from the query using the view."

Comparado palavra por palavra com a citação em `docs/security.md` e no
Dev Agent Record desta story: **idêntica, sem paráfrase, sem corte fora de
contexto.** A citação é fiel à fonte primária.

### Verificação independente do código do teste

- **Isolamento de fixtures:** `runViewInvoker`, `runViewDefinerCounterproof`
  e `runMaterializedView` cada uma chama `withCase(...)` separadamente, que
  por sua vez instancia `new PostgresFixture(local.docker, signal)` própria
  — confirmado lendo o código (linhas 25-31, 33-53, 55-80, 82-116): três
  containers Docker independentes, cada um com seu próprio `fixture.cleanup()`
  em `finally`, sem estado compartilhado entre os três cenários.
- **AC1 prova isolamento real, não apenas ausência de erro:** o teste do
  `security_invoker=true` faz `assert.ok(rows.every(row => row.tenantId
  === a))` antes de contar `ownTenantRows` — se qualquer linha de outro
  tenant vazasse, o `assert.ok` falharia antes do resultado ser reportado
  como `ok:true`.
- **AC2 (contraprova) documenta honestamente, sem alegar proteção
  inexistente:** o comentário no código (linhas 64-70) e a prosa de
  `docs/security.md` são explícitos — "Never claim this is 'protected'" no
  código, e o texto publicado nunca descreve o vazamento como aceitável ou
  como limitação tolerável da lib; atribui corretamente a causa a uma
  propriedade documentada do Postgres sobre ownership de views, fora do
  controle da biblioteca.
- **AC3 (materialized view refresh):** `refreshMaterializedView` roda
  dentro do seu próprio `db.transaction(...)`, separado do `select`
  anterior (linhas 92-106) — confirmando o achado 3 do Dev Agent Record
  (erro dentro da mesma transação gerenciada aborta a transação inteira). O
  `assert.rejects` não é vazio: o segundo argumento extrai
  `error.cause` quando `error instanceof DrizzleQueryError` (padrão
  idêntico ao já usado em `sql-executor.integration.ts`,
  `batch-pipeline.integration.ts` e `pgbouncer-tenancy-runtime.integration.ts`),
  e **após** o `assert.rejects` resolver, uma linha separada
  (`assert.equal(refreshDeniedCode, '42501')`) valida o SQLSTATE exato —
  não aceitaria qualquer erro genérico como passagem.

### Reexecução independente dos gates (Node v26.13.0 via nvm, não era a versão ativa por padrão)

- `npm run lint` — limpo.
- `npm run typecheck` — `TYPECHECK: CLEAN; nativeExit=0; accepted=0;
  unexpected=0`.
- `npm run pretest` — `ADMISSION: CLEAN; ADR0013 explicit patch;
  drizzle-orm@1.0.0-rc.5`.
- `npm run build` — `EMISSION: nativeExit=0; artifacts=110` (bate
  exatamente com o valor declarado no Dev Agent Record).
- `npm run test:tooling` — `tests 37; pass 37; fail 0`.
- `npm test` (suíte default) — `tests 2270; pass 2270; fail 0`, sem
  regressão.
- **Lane `doctor` reexecutada do zero** com as env vars de handoff
  recalculadas localmente (`DOCTOR013_PROD_MAIN_SHA256`/
  `DOCTOR013_HOST_FIX_SHA256` via `shasum -a 256` dos arquivos reais) —
  `tests 164; pass 164; fail 0`. Confirmado por leitura direta do log que
  os 3 casos novos (`view`, `view-security-invoker`, `materialized-view`)
  rodaram e foram classificados `unrecognized`, igual ao esperado — a prova
  de que a mudança frozen não quebrou nenhum caso existente.
- **Lane real `views-sql-objects` rodada 2× independentes contra Docker**:
  ambas idênticas — `{"invoker":{"ok":true,"ownTenantRows":1},"definer":
  {"sawOtherTenant":true,"totalRows":3},"matview":{"selectOk":true,
  "refreshDeniedCode":"42501"}}`, exit 0 nas duas execuções.
- **Resíduo Docker verificado manualmente após a lane `doctor` e após cada
  execução de `views-sql-objects`**: `docker ps -a --filter
  name=rls004-c` e `docker network ls --filter name=rls004-n-` vazios em
  todas as verificações.
- **Processos pendurados:** `ps aux | grep -i "run-tests\|npm test"` vazio
  ao final desta revisão.

### Achado não bloqueante — F034-QA-01 (precisão da causa citada para o bypass de RLS)

`docs/security.md` atribui a exposição ao fato de que "o dono de uma tabela
está isento de RLS por padrão do Postgres (sem `FORCE ROW LEVEL SECURITY`
na tabela)". Essa frase é verdadeira em geral, mas no fixture concreto deste
projeto a role `fixture_admin` é criada via `POSTGRES_USER` da imagem
oficial `postgres` (confirmado em `postgres-harness.ts`, criação do
container), que por padrão dessa imagem Docker recebe privilégios de
superusuário — e um superusuário ignora RLS **independentemente** de
`FORCE ROW LEVEL SECURITY` (que só afeta donos não-superusuário). Ou seja,
mesmo que a tabela base tivesse `FORCE ROW LEVEL SECURITY` ativado, o
resultado observado (`totalRows:3`) seria idêntico neste fixture
específico, por um motivo ligeiramente diferente do texto publicado. Isto
**não torna a recomendação prática incorreta** — "criar a view com
`security_invoker=true` quando o dono não é a role de aplicação" continua
correta e robusta também para o caso geral (dono não-superusuário sem
`FORCE RLS`), que é o cenário real de scripts de migração/administração
mencionado no texto. Não bloqueante; opcional: adicionar uma nota de rodapé
em `docs/security.md` distinguindo "dono comum sem FORCE RLS" de
"dono/superuser, que ignora RLS independente de FORCE RLS" para precisão
completa.

**Veredito final: PASS.** Gate: `docs/qa/gates/034-views-sql-objects.yml`.

## Dev Agent Record — remediação do achado F034-QA-01, 11/11/2026

Corrigido a pedido do coordenador em `docs/security.md`: o texto agora
distingue explicitamente que `fixture_admin` (dono da view/tabela neste
fixture) é um **superusuário** (via `POSTGRES_USER` da imagem Docker
oficial), que ignora RLS incondicionalmente — não apenas "dono sem FORCE ROW
LEVEL SECURITY". O texto preserva a generalização correta: para um dono
comum (não superusuário) sem `FORCE RLS`, o mesmo vazamento ocorreria pela
razão original (RLS não se aplica por padrão ao dono comum), então a
recomendação prática (`security_invoker=true` sempre que dono ≠ role de
aplicação) permanece válida nos dois casos. Nenhuma nova rodada de QA
despachada — achado era low/não bloqueante e a correção é só de precisão de
prosa, sem mudança de código/teste/comando.

Memória consultada: sim (sessão corrente). Stop: achado corrigido; story
pronta para commit.
