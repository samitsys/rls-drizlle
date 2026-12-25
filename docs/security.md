# Segurança — fronteiras e evidências

## Story034/X02-08 — views sobre tabelas RLS: ownership determina a policy aplicada

**11/11/2026.** Confirmado real contra PostgreSQL 18.6, não apenas pela
documentação: uma view criada **sem** `security_invoker=true` sobre uma
tabela com RLS usa, por padrão, as policies do **dono da view**, não do
usuário que executa a query (comportamento documentado oficialmente em
[CREATE VIEW, §Notes](https://www.postgresql.org/docs/current/sql-createview.html)).
No fixture deste projeto, o dono de uma view criada pela role administrativa
(`fixture_admin`, o `POSTGRES_USER` da imagem Docker oficial) é um
**superusuário** — e superusuários ignoram RLS incondicionalmente, inclusive
com `FORCE ROW LEVEL SECURITY` ativo na tabela (RLS nunca se aplica a um
superusuário). Resultado observado: `fixture_app` consultando essa view viu
**todos os 3 tenants** (`totalRows: 3`), não apenas o seu. Para um dono NÃO
superusuário sem `BYPASSRLS` que seja apenas dono comum da tabela, o mesmo
vazamento ocorreria pela razão mais específica de dono-sem-`FORCE ROW LEVEL
SECURITY` (RLS por padrão não se aplica ao dono comum de uma tabela) — a
recomendação prática (`security_invoker=true` sempre que dono ≠ role de
aplicação) vale igualmente nos dois casos; este fixture especificamente
demonstra o caso superusuário.

**Isto não é um bypass introduzido ou tolerado pela biblioteca** — é uma
propriedade do Postgres sobre ownership de views, documentada oficialmente,
fora do controle de qualquer código desta lib. A mesma consulta, pela mesma
role, através de uma view com `security_invoker=true`, preservou o
isolamento corretamente (`ownTenantRows: 1`).

**Implicação prática para qualquer consumidor:** se uma view for criada
sobre uma tabela RLS por uma role diferente da role de aplicação (comum em
scripts de migração/administração), **ela deve ser criada com
`security_invoker=true`** (PostgreSQL 15+), ou o isolamento de tenant pode
ser integralmente contornado através dela — nenhuma garantia de RLS feita
por esta biblioteca se estende automaticamente a views; cada view exige
verificação própria de ownership/`security_invoker`.

Adicionalmente, `REFRESH MATERIALIZED VIEW` exige ownership real no
Postgres — a role de aplicação (`fixture_app`), que por desenho deste
projeto nunca tem `CREATE`/ownership sobre objetos RLS, recebeu
corretamente `permission denied` (SQLSTATE `42501`) ao tentar. Isso reforça
que refresh de materialized view é uma operação administrativa de
manutenção, nunca tenant-scoped, e não deveria ser alcançável pela role de
aplicação de qualquer forma.

Evidência completa, comandos e JSON: [Story034](stories/034-views-sql-objects.md).

## Candidato024 — premissas, não garantias executadas

O adapter postgres.js autorado exige Sql novo exclusivo consumer-owned. Sem root
queries/listen/reserve/end paralelos, callbacks de driver que façam SQL, mutação
de opções/codecs ou uso do mesmo Sql por múltiplas cópias do pacote. WeakMap/Pick
não são sandbox. Auth externa precede gate; GUCs transacionais e ACK RowList são
verificados antes do work. Falha mantém quarentena até callback/native drain e
close/stats0; falha de cleanup é terminal, sem retry ou end implícito.

Queries/builders já retidos não são revogados. Callback/close que nunca settle não
têm drain finito prometido. O transporte TCP de fault é owned/opaco, não interpreta
frames nem mede ACK individual. `lostAck: NOT_MEASURED` e
`individualLifecycleAcks: NOT_EXPOSED` permanecem limites; timeout/cancel não
prometem rollback universal nem resultado de COMMIT incerto. O corpus novo ainda
não foi executado nesta autoria. [Matriz/limites024](implementation/024-postgres-js-adapter-delivery.md).

## Core022 — recorte aprovado e limites preservados

Runtime `/context` não executa nem protege SQL/filas/cache por si. Authorizer
continua externo; snapshots não autenticam, não cancelam trabalho desanexado e não
revogam handles já retidos. A mesma instância recusa reentry e nova entrada em
ancestry fechada, não IO já iniciado.

Recurso→DB usa contextos independentes e reautoriza no DB; igualdade canônica deve
preceder a **query protegida**. BEGIN/preflight/LOCAL podem ocorrer antes do
callback. Mismatch provoca erro/rollback, não deve ser capturado para continuar a
query. Comparação não aceita metadata como access nem elimina revogação/TOCTOU
após a nova autorização. Perfis distintos e omissão versus array vazio diferem.
Não exportar principal/candidates/SQL/params/DSN/chaves de recurso em observação
padrão; hooks de integridade internos não são observação best-effort.

[QA R6](qa/022-shared-core-review-r6.md): composto local experimental aprovado,
com recurso→SQL instalado em consumidor/exemplo e negações antes da query; SQL nas
duas imagens e HTTP R5 retidos por impacto. Cleanup owned confirmado. Isso não é
garantia decorrente apenas de tipos/autoria, nem cobertura universal. ACK
transacional individual opaco/lost-ACK não medido; native0 do corpus SQL mantém
`complete:false` e `fullG4Approved:false`. Provas nativas históricas retidas têm
cadeia/alcance próprio. [Provas022 e freeze](implementation/022-shared-core-delivery.md).

## Adendo X01 — aceite do recorte local experimental

[QA R8](qa/019-cli-expansion-x01-review-r8.md) aprovou os32 casos X01
por instalação do mesmo tgz, complementando doctor162/162 e PG X0153/53 da R4.
Init/check não conectam/aplicam SQL; check regenera ambos os artefatos contra
intenção externa. Probes leem somente após guards de role/policies/deps/tipos/heap/
índices, com READ ONLY/LOCAL, oracle de conteúdo e missing-before/after; não seedam.
Índices são advisory e batch não descobre targets. Cleanup real passou, inclusive
deadline/cancel após autenticação, sem afirmar cancelamento de SQL já executando.

Fault missing-after e fault de root rollback foram aplicados ao bin instalado
nos dois modos, com witnesses reais e cleanup físico completo. O primeiro injeta
uma resposta no proxy privado: **não é policy DB vazando fisicamente**. No segundo,
global3/CLEANUP_FAILED preserva probe3, doctor interrompido5 e target não iniciado;
erro de rollback reportado não significa falha de remoção de recursos do harness.
Não houve dispensa de isolamento/cleanup ou certificação universal. READ ONLY não é sandbox,
planos não autenticam principals e locks não congelam alterações administrativas.
Limites FS confiável/sem writer concorrente, oracle stale e TEXT grande continuam
explícitos. [Uso/pendências](implementation/019-cli-expansion-delivery.md).

## Baseline anterior001–017

Estado em 06/11/2026: executor011 e integração012 aceitos nos seus recortes;
[QA final014](qa/014-cli-final-validation.md) validou o candidato local experimental
instalado, PostgreSQL real/role efetiva, HTTP/CLI e exemplo no mesmo tgz. Esta
página não transforma tipos, imports ou testes unitários em prova de isolamento.

## Identidade e autorização

### Contexto015–017: contrato e recorte instalado

I-CONTEXT executou17 cenários e9 HTTP em cada lane, com oracles separados.
A [QA externa r2](qa/017-external-postgres-validation-r2.md) cobriu quatro faults
instalados no segundo/último setter: nativos22012 e ACK inválido após SET real,
callback0, rollback1/ACK1, commit0, descarte e replacement limpo. São16/16 casos
com18 oracles e cleanup próprio completo; não generalizar além desse mecanismo.
O [aceite conjunto](qa/001-015-017-closure-review.md) reconcilia015–017; o recorte
novo não herda automaticamente as provas011/012.
O handler fixa um perfil de bootstrap; cliente não pode pedir perfil mais fraco.
Principal `unknown` não é autenticado pela biblioteca. Authorizer da aplicação
verifica autenticação, membership e correlação organização↔contas↔sujeito e devolve
somente `{profile,values}` canônico. Candidatos opacos não são valores SQL efetivos
nem fallback para dimensão ausente. Identidade-only tem subject, sem tenant fake
e sem acesso administrativo. Testes autorados incluem conta de outra organização,
candidate alias≠UUID, spoofing e tentativa de downgrade pelo header.

Ausência required, resolução inválida e `[]` com deny negam antes de acquire/work.
Array optional allow pode ser omitido ou conter `[]`, serializado `'{}'`; isso só
serve operação independente e não amplia perfil dependente. `null`/undefined
presentes não são omissão. Config/resolução estrutural contextual rejeita getter,
campos extras, símbolos/prototypes não previstos; copia/freeze arrays próprias.
Os [budgets](architecture.md#budgets-contextuais-fixos-sem-override) são fixos,
sem override permissivo. Snapshot não autentica o principal e não resolve TOCTOU:
revogação durante await/acquire/tx continua responsabilidade da aplicação.

Preflight consulta **todas** as chaves geridas antes de qualquer setter, inclusive
fora do perfil atual e dimensões omitidas. Somente null/placeholder vazio `''`
representam ausência; whitespace, `'{}'` e qualquer residual significativo negam.
Não faz RESET. Namespace e Pool dedicado devem ser consumer-owned e confiáveis.
Setters parametrizados LOCAL usam a mesma conexão/tx e verificam ACK exato; erro
parcial não libera callback. Desde a 0.1.2 o preflight é um único `SELECT` com uma
coluna por chave e os setters são outro `SELECT`, sempre depois dele: transação
vazia tem quatro comandos (BEGIN, preflight, setters, COMMIT), qualquer que seja o
número de dimensões. Colunas têm nomes gerados (`c0`, `c1`…), chaves e valores são
sempre parâmetros, e forma, ordem, tipo e valor são conferidos por posição. O filho
de `withContext` aplica e restaura com um `SELECT` cada. Reuse saudável no mesmo PID, LOCAL/ROLLBACK no mesmo
backend e erro/discard com PID substituto são provas distintas, não intercambiáveis.

Erros próprios contextuais usam mensagens estáticas sem valores. Falha do
authorizer contextual vira `CONTEXT_AUTHORIZATION_FAILED`, não cause bruto; o
legado preserva a identidade da rejeição que já fazia parte do contrato. Erros
de aplicação/pg/cleanup continuam privados, não payload seguro. Códigos lifecycle
`TENANT_*` são históricos compartilhados e não inventam tenant no modo contextual.

No doctor, eligibility/dependências/builtins/tipos/roles precisam ser conhecidos
**antes de deparse**. Build desconhecido→unsupported, metadata insuficiente→
inconclusive, drift demonstrado→finding. SQL custom, OR, subquery, permissão extra
ou allOf fora do subset não são aceitos por normalização ou inferência semântica.
Inventário protegido sujeito-only nunca vira shared para esconder lacuna.

- A aplicação autentica o principal e verifica sua permissão para o tenant.
  Header, claim, subdomínio ou mensagem são alegações, não autorização.
- O authorizer resolve a identidade canônica antes de adquirir a conexão. Ausência,
  rejeição ou contexto inválido não permitem executar o callback tenant-scoped.
- `AsyncLocalStorage` transporta contexto; não aplica RLS nem protege cache,
  mensagens, logs ou índices externos ao PostgreSQL.
- O AuthGuard/membership do exemplo HTTP é **demonstração**, não autenticação de
  produção. Não há extração transparente universal ou bypass administrativo público.

## Transação e PostgreSQL

O executor adquire um PoolClient do Pool dedicado da aplicação. Lifecycle é próprio,
via `pg`; queries Drizzle usam `tx.db` na mesma conexão. O tenant é configurado por
`set_config(settingKey, tenantId, true)` parametrizado, limitado à transação.
O preflight recusa contexto SQL pré-existente não vazio; não promete sanear um Pool
contaminado nem depende de variável persistente de sessão.

Para que RLS seja barreira efetiva, a aplicação precisa provisionar policies,
grants e roles corretos. A role runtime não deve ser superuser nem ter BYPASSRLS;
ownership e `FORCE ROW LEVEL SECURITY` exigem atenção. Separe migrations/admin da
execução. O `doctor` observa conformidade do catálogo, não demonstra isolamento por
si só e não corrige policies automaticamente.

Writes devem usar tenant explícito autorizado; RLS e constraints precisam proteger
inserts/updates/upserts. Não há promessa de injeção automática de tenant em todas as
queries. RLS tampouco protege automaticamente TRUNCATE, unicidade global, integridade
referencial, recursos externos ao banco ou privilégios administrativos.

## Código confiável, nesting e falhas

- Callbacks são código confiável e devem aguardar queries e children. O query view
  não é sandbox SQL: comandos hostis podem alterar GUC ou lifecycle.
- `tx.transaction` cria savepoints próprios seriais. O getter `tx.db` e os métodos
  próprios recusam contexto fechado/suspenso, mas DB/builders/prepared handles já
  obtidos **não são revogados**.
- `tx.withContext(request, work)` (só `ContextDatabase`, Story048) abre um filho em
  outro **perfil** via savepoint real na mesma conexão/transação: reautoriza contra
  o authorizer configurado, nega escalonamento (`CONTEXT_ESCALATION_DENIED`) quando
  o filho pediria dimensões além das já resolvidas/obrigatórias do pai, e restaura o
  `set_config` do perfil pai explicitamente **só no caminho de sucesso** — `RELEASE
  SAVEPOINT` não desfaz `set_config` local sozinho, `ROLLBACK TO SAVEPOINT` desfaz. Um
  filho concorrente da mesma transação enfileira FIFO (sem rodar sobreposto na mesma
  conexão); um ramo tentando reentrar em si mesmo (filho chamando o pai) é
  `TENANT_TRANSACTION_BUSY` imediato, nunca enfileira — evita deadlock. `tx.transaction()`
  aninhado dentro de uma transação já ativa da mesma instância `ContextDatabase`
  também passa a entrar automaticamente na transação corrente via `AsyncLocalStorage`
  (join, mesmo perfil), em vez do erro de reentrada do `TenantDatabase` legado.
- O executor drena callbacks/descendants gerenciados antes de finalizar o client.
  Erros primários e secundários de lifecycle/release/cleanup são preservados;
  AggregateError externo é opaco, sem promessa de payload seguro para serialização.
- COMMIT rejeitado deixa resultado incerto. Não há retry/replay nem garantia de
  que um rollback posterior desfez um commit possivelmente executado.
- HTTP abort e sinais não garantem cancelamento SQL. As provas de sinais011
  observaram COMMIT real e drain/cleanup, não cancelamento da query.
- A aplicação é dona do Pool e de seu shutdown. A biblioteca não chama `pool.end()`.

## `query()` trust boundary (Story050)

`ContextDatabase.query()`/`ContextTransaction.query()` (Story050) executam
texto SQL na conexão/transação do frame ativo do CHAMADOR, sem savepoint e
sem fallback para o pool em nenhuma circunstância — rejeição é final.

- **`text` é SQL de aplicação, confiável por contrato** — exatamente a mesma
  disciplina que `tx.db.execute(sql\`...\`)` já exige hoje (ver seção acima,
  "o query view não é sandbox SQL"). `query()` não introduz uma superfície
  nova de confiança: ele reaproveita a mesma. Nenhum valor vindo de entrada
  não confiável deve compor `text`; valores de entrada vão sempre em `params`
  (`$1`/`$2`), nunca concatenados. `query()` não torna SQL arbitrário seguro
  só por passar por ele — quem decide o `text` continua sendo a aplicação.
- **Barreira pré-envio, não sandbox:** antes de qualquer SQL ser enviado,
  `query()` recusa (i) mais de uma instrução (`;` fora de string/comentário)
  e (ii) um conjunto fixo de comandos de controle de transação/sessão
  (`BEGIN`/`START`/`COMMIT`/`END`/`ROLLBACK`/`ABORT`/`SAVEPOINT`/`RELEASE`/
  `SET`/`RESET`/`DISCARD`/`PREPARE`, pelo primeiro token do texto, case e
  comentário líder insensíveis). A checagem (`scanStatementBoundary`,
  `src/drizzle/transaction.ts`) é um scanner de limite de instrução — entende
  string `'...'`/`''`, identificador `"..."`/`""`, dollar-quote `$tag$...$tag$`
  e comentários `--`/`/* */` do Postgres — **não um parser SQL completo**.
  Falha local (texto bloqueado) nunca reserva a conexão nem a envia ao
  Postgres; nunca tainta a transação externa.
- **Limitações explícitas, não resolvidas pela API:**
  - Não detecta um `SELECT` que chama uma função (inclusive `SECURITY
    DEFINER`) cujo efeito colateral interno equivale a `set_config`,
    `COMMIT`, ou qualquer outra mutação de sessão/transação — a defesa real
    contra isso é a aplicação nunca conceder `EXECUTE` arbitrário à role de
    runtime, não este scanner.
  - Não é prova de ausência de SQL injection na aplicação chamadora: um
    `text` montado por concatenação de entrada não confiável continua
    inseguro mesmo passando pela checagem (ela só barra um subconjunto fixo
    de comandos, não valida a intenção da query).
  - A garantia de isolamento de dados por tenant continua vindo do RLS real
    e da role não-superuser/sem `BYPASSRLS` (ver "Transação e PostgreSQL"
    acima) — `query()` herda essa garantia por rodar na MESMA conexão/
    transação já configurada, não por validação própria de conteúdo.
- **Contexto:** `CONTEXT_NOT_ACTIVE` quando a instância de `ContextDatabase`
  nunca teve um frame aberto neste `AsyncLocalStorage`; `TENANT_SCOPE_CLOSED`
  quando o frame existiu e já foi encerrado/invalidado. Vínculo a outra
  instância ou outro ramo concorrente é estruturalmente impossível (cada
  instância tem sua própria ALS; `executing.getStore()` só enxerga a cadeia
  causal do próprio chamador) — não é uma checagem condicional, é geometria.
- **Concorrência:** reaproveita o mesmo mecanismo FIFO/BUSY de
  `transaction()`/`withContext()` (Story048): nunca roda sobreposto na mesma
  conexão, um frame com `query()` em voo mantém a transação aberta até ela
  resolver (nunca fecha com a query pendente), e um auto-deadlock (filho
  chamando `query()` no próprio pai) é `TENANT_TRANSACTION_BUSY` imediato.

## Privacidade e isolamento fora do banco

Erros pg/usuário podem carregar SQL, parâmetros, rows e credenciais. Não serialize
causas brutas para HTTP, logs ou telemetria. A fronteira SafeErrors do exemplo não
substitui uma política de privacidade para providers, processos e instrumentação.
O [registro Nest018](decisions/0011-private-nest-registration.md) mantém a capacidade
de binding fora do DI e tolera proxies de forwarding sem alteração semântica, não
instrumentadores hostis que substituam o grafo, coletem capacidades ou omitam hooks.
Markers primitivos discriminam registros; não são credenciais de autorização.
Na019 os métodos instrumentáveis são accessors próprios sem setter que devolvem
funções estáveis em closure. Objetos frozen, capacidade fora do DI e gates de
lifecycle permanecem; o wrapper não ganha direito de emitir/bindar novamente.
[QA real Observe/consumidor externo](qa/019-observe-method-accessors.md) cobre o artefato019,
sem prometer segurança contra instrumentador hostil ou qualquer implementação Proxy.
Cache compartilhado pode contornar o banco; não anunciar cache tenant-aware sem
mecanismo e testes próprios. Filas/RPC/transports não recebem isolamento por inércia.

## Evidência aceita e pendências

Adendo de autoria I2/017: o relatório instalado acrescenta `fixtureResources`
com slots separados legacy/context/CLI negativos, IDs observados de container e
network, run ID público da fixture e binding da invocação. O ID público de dados
não é o token privado de ownership. Remoção continua exclusivamente no helper
fechado, que confere seus IDs/labels privados; metadata do relatório não autoriza
deletes. Só depois de cleanup bem-sucedido são observados ownershipChecked e
ausência por recurso. Aggregate `fixtureRemoved:true` não substitui a lista nem
prova limpeza do contexto por si só. Validador recusa IDs duplicados, binding
alheio, ausência não observada ou recurso contextual omitido numa entrega pronta.
O estado AUTHORED_PENDING_QA descreve somente a autoria I2 histórica. Posteriormente,
a QA014 observou os88 casos instalados e seus recursos/cleanup reais; a r2 acima
acrescenta uma fixture externa identificada por OID/owner/marker, com DB/role/sessões
observados ausentes. Metadata pública continua sem autorizar adoção ou delete.

- [011 / QA-B](qa/011-pg-owned-availability-signals-validation.md): SQL21 IDs/47
  markers, handoff MAX1/MAX2, dez cenários nativos e quatro perfis de
  disponibilidade/sinais. Aprovação delimitada das fixtures PostgreSQL reais.
- [012 / QA-C](qa/012-integrated-nest-review.md): DI29 e HTTP26, com auth/membership,
  spoofing, erros e cleanup no recorte documentado; não pacote instalado.
- [013 / CLI](qa/013-cli-final-review.md): inventário e doctor read-only no contrato
  mínimo; observação de catálogo não equivale a executar uma contraprova RLS.
- [014](stories/014-local-package-candidate.md): build/exports/tgz,88 casos instalados,
  exemplo e quatro audits validados no mesmo digest. Tipos conservam os quatro
  TS2420 admitidos pelo ADR0010, não TSC/G5 strict PASS. O aceite não é herdado
  por outro artefato nem por versões/builds não testados.

Essas evidências não comprovam paridade total com a referência, todas as versões de
PostgreSQL/Nest, PgBouncer, outros drivers/runtimes ou segurança contra código hostil.
Veja [compatibilidade](compatibility.md) e [arquitetura](architecture.md).
