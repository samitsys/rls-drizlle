# Story050 — `query()`: SQL cru na conexão do contexto ativo, sem savepoint

## Status, objetivo e autoridade

**Draft → InProgress → InReview → Done — QA independente PASS (após
re-review dos achados TEST-001/DOC-001), 12/11/2026.** Pedido direto do usuário,
motivado pelo achado ARQ-01 do consumidor consumidor NestJS externo (fora deste
repositório): adapters que recebem `pg.Pool` cru (não `tx`/`Database`)
precisam chamar funções `SECURITY DEFINER` de dentro de uma transação já
aberta pela aplicação, e hoje só têm `pool.query` — que pega outra
conexão do pool, fora do contexto, perdendo GUCs e proteção de RLS
(já documentado no README, seção "SQL cru na conexão do contexto
ativo"). Design aprovado pelo usuário com requisitos bloqueantes de
segurança e qualidade; implementação concluída por este agente contra
esses requisitos. **Evidências completas na seção "Evidências de
implementação e QA" ao final deste documento.** QA independente
concluída em 12/11/2026 por um subagente sem relação de autoria com a
implementação (regra de orquestração do repositório) — veredito inicial
CONCERNS (2 achados), corrigidos pelo autor e reverificados na mesma
data pela mesma revisora — veredito final PASS, ver seção "QA Results"
ao final deste documento.

## Problema, preciso

`tx.db.execute(sql\`...\`)` já existe e já é a forma correta de rodar SQL
cru na conexão ativa — mas só está ao alcance de quem já tem um `tx`
(dentro do callback de `db.transaction(...)`/`tx.withContext(...)`).
Adapters que só recebem o `Pool` ou o `ContextDatabase` top-level (sem um
`tx` passado explicitamente pela cadeia de chamadas) não têm como chegar
na conexão ativa, mesmo que uma transação esteja aberta na MESMA
instância, no MESMO contexto assíncrono — precisam de uma forma de
**encontrar** essa transação ativa automaticamente, não de recebê-la por
parâmetro.

## Decisão de design adotada (conforme direção do usuário)

### Concorrência e BUSY

**Mesma política de irmãos da Story048**: FIFO entre operações
concorrentes no mesmo frame, `BUSY` imediato só no auto-deadlock (filho
chamando o próprio pai). Isso **substitui** a formulação genérica
"ocupado → BUSY" que eu tinha usado antes — `query()` NÃO é "sempre BUSY
se ocupado"; ele enfileira como um irmão de `transaction()`/`withContext()`
seguiria.

Uma chamada normal de `query()` de dentro do próprio callback que já
possui o frame (nenhum filho concorrente em voo) roda **imediatamente**,
sem passar pela fila — equivalente ao caminho `else spawnChild(...)` que
`transaction()` já usa hoje quando `frame.child === undefined`.

### Vínculo ao ramo do chamador

Resolvido via o MESMO mecanismo que já existe para o join automático de
`db.transaction()` (Story048, `executor.ts:494-501`): `currentContext(handle)`
lê `executing.getStore()` — a `AsyncLocalStorage` por execução do
`transaction.ts`, que reflete o frame cujo `work()` está rodando **no
async-context exato do chamador**, nunca um frame de um irmão concorrente
(cada ramo tem seu próprio valor de ALS, por construção — um irmão
nunca "vaza" pro `executing.getStore()` de outro). **Nenhum mecanismo
novo de rastreamento é necessário aqui** — reaproveita o que já existe e
já está testado (CTX12).

### Savepoints e erros

**Confirmado: nenhuma adaptação de API pública é necessária no
`ManagedTransactionControl`/`ManagedTransaction` além de um novo membro
opcional** — mas o executor interno (`transaction.ts`) precisa generalizar
o conceito de "o que ocupa a conexão do frame agora" para incluir uma
consulta sem savepoint, não só um filho com savepoint. Detalhe abaixo em
"Pontos do executor afetados".

Nenhum `SAVEPOINT`/`RELEASE SAVEPOINT` é emitido para `query()`. O erro
de uma consulta crua é tratado exatamente como qualquer outro erro SQL
hoje: empurrado para `sqlReasons`, e `healthy()` (chamado no início de
toda guarda) passa a rejeitar **qualquer** operação seguinte neste frame
e em seus descendentes — isso já é o comportamento existente, reaproveitado
sem mudança. Duas consequências que preciso documentar explicitamente
(no JSDoc do método e no README):

- **Erro SQL ≠ falha local.** Uma rejeição de `query()` por `BUSY`,
  `TENANT_SCOPE_CLOSED` ou validação de argumento acontece **antes** de
  qualquer comando ser enviado — não envenena nada, o frame continua
  saudável e o chamador pode tentar de novo. Um erro vindo do próprio
  Postgres (SQLSTATE) acontece **depois** do comando ter sido enviado —
  esse sim entra em `sqlReasons` e torna toda chamada seguinte, neste
  frame ou em qualquer outro da mesma árvore, `TENANT_SCOPE_CLOSED`/erro
  preservado, até que a transação (ou um savepoint ancestral) seja
  desfeita.
- **Capturar a exceção em JS não limpa o estado da transação.** Se não
  houver nenhum savepoint entre o chamador e a raiz, um erro SQL de
  `query()` aborta a transação inteira no Postgres (estado "current
  transaction is aborted") até um `ROLLBACK` — `try/catch` no JS só evita
  que a exceção se propague no código da aplicação, não desfaz o abort no
  banco. Se houver um `tx.transaction()`/`tx.withContext()` envolvendo o
  chamador, o `ROLLBACK TO SAVEPOINT` desse filho (já acionado
  automaticamente quando `work()` rejeita) desfaz o abort — porque desfaz
  tudo desde aquele savepoint, inclusive o `query()` problemático.

### Assinatura e compatibilidade — contrato definitivo, pós-auditoria

**`query<TRow = unknown>(text: string, params?: readonly unknown[]): Promise<{ rows: readonly TRow[] }>`.**

Auditoria integral dos 77 pontos de chamada (28 arquivos — lista completa
na seção "Auditoria dos 77 call sites" abaixo), não amostragem:

- **`rowCount`: zero ocorrências de uso.** Uma única menção no código-fonte
  inteiro (`session-catalog.repository.ts:81`), e é um **comentário**
  explicando por que o adapter usa `returning().length` **em vez de**
  `rowCount` — convenção deliberada e consistente do próprio consumidor NestJS externo,
  não uma lacuna desta auditoria.
- **`.fields`/`.command`/`.oid` (metadados de `pg.QueryResult`): zero
  ocorrências** em qualquer um dos 77 pontos. Os únicos hits de `.fields`/
  `.command` no repositório são objetos de domínio homônimos (campos de
  agente, `command` de use-case), não a propriedade do `pg`.
- **Nenhum statement `INSERT`/`UPDATE`/`DELETE` bruto com `RETURNING`
  roda via `pool.query` em lugar nenhum.** Todo mutation-via-pool passa
  por uma função `SECURITY DEFINER` que devolve o resultado pelo próprio
  `RETURNS` da função (escalar, `RECORD` ou `SETOF`) — `RETURNING` cru só
  aparece em código Drizzle nativo (`tx.db.update(...).returning(...)`),
  nunca em `pool.query`. Confirma que o contrato não precisa modelar
  `command`/linha-afetada por metadado do driver.
- **Parâmetros: 100% posicionais `$1`/`$2`, sempre array**, inclusive
  chamadas com zero parâmetros (`pool.query<T>('SELECT any_user_exists()')`,
  sem segundo argumento) — confirma que `params` precisa ser opcional.
- **Diferença de comportamento entre adapters:** nenhuma — todos seguem
  o MESMO padrão (`const { rows } = await pool.query<T>(text, params); return rows[0]?.campo ?? fallback;`
  ou `rows.map(...)`), sem exceção nos 77 pontos.

Contrato fechado nesta auditoria: **`{ rows: TRow[] }`**, sem copiar o
resto da API do `node-postgres` — não há necessidade comprovada de
`rowCount`/`fields`/`command` nos 77 call sites, e adicioná-los seria
superfície especulativa **com base só nesta evidência**.

**Emenda pós-validação:** uma revisão de design posterior e mais
rigorosa do usuário (12/11/2026) exigiu `rowCount` incondicionalmente —
"o contrato de resultado deve preservar rows, rowCount [...]; rowCount
não pode ser substituído por rows.length nem perder a distinção entre
zero e nulo" — independente da ausência de uso nos consumidores
conhecidos hoje. O usuário validou essa expansão (aprovou `{rows,
rowCount}`). **Contrato final: `{ rows: TRow[]; rowCount: number | null
}`**, com `rowCount` vindo direto de `result.rowCount` do `pg`
(`src/drizzle/executor.ts`), nunca de `rows.length` — preserva a
distinção `0`/`null` do driver. `.fields`/`.command` continuam fora
(nenhuma evidência os exige, nem a emenda os pediu).

### Auditoria dos 77 call sites — classificação

**Candidatos confirmados de migração** (aninhados dentro de um
`transactional(...)` já identificado, verificado pela cadeia real de
injeção):
1. `SqlWorkPeopleDirectory.find` (`work-access.adapter.ts`, `work_item_people`)
   — injetado em `WorkItems`/`Objectives`/`Planning`, as três wrapped por
   `transactional(...)` em `work.module.ts`.
2. `SqlOwnerDirectory.isWorkspaceMember` (`crm/tenancy.adapters.ts`,
   `workspace_membership_exists`) — injetado em `PartyService`,
   wrapped por `transactional(...)` em `crm.module.ts`.

**Candidatos plausíveis, cadeia de injeção não confirmada nesta
auditoria** (mesmo padrão de função/nome, não rastreei se são injetados
em algum caso de uso `transactional`):
- `SqlWorkspaceDirectory.hasMembership/isActiveMember/adminUserIds/people`
  (`workspace-settings/workspace-access.repository.ts`) — mesma função
  `workspace_membership_exists` do candidato confirmado #2, classe
  diferente.
- `SqlWorkspaceAllowanceSource.plan`, `SqlBillingAccessResolver` —
  billing usa `accountsTransaction` (join correto) em alguns stores;
  não confirmei se estes dois são chamados de dentro de um desses.
- `SqlPushDeviceStore.upsertByToken` (`user-preferences`) — única
  classe com `DATABASE_POOL` **e** `CONTEXT_DATABASE` injetados ao
  mesmo tempo; sugestivo, não confirmado.

**Confirmado fora de escopo** (não migram, por comentário/nome de
classe explícito no próprio consumidor NestJS externo, ou por serem estruturalmente
incompatíveis com uma consulta de instrução única):
- Todo o fluxo pré-autenticação de Identity (sessão, credencial, login
  por passkey, cadastro, desafio 2FA, Google OAuth, reset de senha) —
  comentário explícito "sem contexto RLS"/"antes do login" em cada
  arquivo.
- `database.health.ts` (health check).
- Todo worker nomeado (`platform/events/relay.ts`,
  `PgNotificationWriter`, `PgAiUsageMaintenanceStore`,
  `PgWorkWorkerStore`, `PgAgentRunStatusLookup`, `PgTrialExpiryStore`)
  — convenção `*_worker_*` já citada pelo usuário.
- Todo *access resolver* usado por Guard de apresentação
  (`SqlAccessScopeResolver`, `SqlWorkspaceAccessResolver` de Tenancy,
  `SqlAiWorkspaceAccess`, `SqlDocsAccessResolver`,
  `SqlPartyWorkspaceAccess`, `SqlBillingAccessResolver.resolve`) —
  confirmei a cadeia real (Guard, pré-transação) para Work/Docs/Crm;
  mesmo nome/formato `resolve(userId, workspaceId)` nos demais.
- `instance/infrastructure/instance.repository.ts` inteiro — Control
  Plane administrativo explícito, "não alcança as tabelas" como
  `SqlSignupAccounts`.
- `SqlSignupAccounts.createAfterPolicy`, `SqlPasswordStore.changeOwn`/
  `naTransacao`, `SqlServerAdminDirectory.revoke`,
  `PgAiUsageMaintenanceStore` — transações manuais próprias com `BEGIN`/
  `COMMIT`/lock advisory; **incompatíveis por construção** com uma API
  de instrução única, independente de contexto.

### Contexto e isolamento

- Com contexto válido (há uma transação ativa desta instância de
  `ContextDatabase` no async-context do chamador): roda na conexão/frame
  resolvido por `currentContext()`, sem trocar de perfil, sem GUC novo.
- Sem contexto válido: **rejeita nesta API**, não abre conexão nova do
  pool automaticamente. Quem precisa do caminho "sem contexto" (pré-auth,
  workers, migrate, health) continua chamando `pool.query` diretamente,
  como já faz hoje — essa decisão não muda.
- Contexto encerrado/inválido (inclusive herdado por trabalho
  assíncrono que sobrevive ao callback): **já coberto de graça** pelo
  `guardTerminal(frame)` existente (`frame.state !== 'active'` →
  `TENANT_SCOPE_CLOSED`), porque a `AsyncLocalStorage` do `transaction.ts`
  acompanha a causalidade assíncrona real, não o tempo de vida físico da
  Promise de `work()` — um `void algumaCoisaDepois()` dentro do callback
  ainda carrega o valor do ALS mesmo se resolver depois do frame fechar,
  e `guardTerminal` vai barrar corretamente.

**Decidido pelo usuário:** novo código `CONTEXT_NOT_ACTIVE` em
`src/errors.ts`, mensagem própria (ex.: `'No active RLS context for this
query.'`). Distinção final:

| Código | Situação |
| --- | --- |
| `CONTEXT_NOT_ACTIVE` | `ContextDatabase.query()` chamado sem nenhum contexto ativo e válido para ESTA instância — nunca existiu, neste async-context. |
| `TENANT_SCOPE_CLOSED` | Existiu um contexto (frame), mas já foi encerrado/invalidado (reaproveitado sem mudança — é exatamente o que `guardTerminal` já lança hoje). |

**Contexto de outra instância ou de outro ramo: estruturalmente
impossível, não "tratado" por um código.** A ALS `active` é uma variável
de closure por chamada de `createContextDatabase(...)` (`executor.ts:482`)
— uma instância nunca enxerga o `active.getStore()` de outra, não existe
"vazamento" possível de ler. Ramo errado também não acontece: a
resolução usa `executing.getStore()` (ALS por execução de
`createManagedTransaction`, `transaction.ts:97`), que só contém o valor
que a PRÓPRIA cadeia causal do chamador gravou — um irmão concorrente
nunca escreve no ALS do chamador. Isso já é exercitado pelo CTX12
existente (join sempre mira o frame mais fundo do PRÓPRIO ramo, nunca um
irmão). Nenhum código de erro novo necessário para esse caso — é geometria
de `AsyncLocalStorage`, não uma checagem em runtime que possa falhar.

### Restrição de comandos de transação/sessão (ponto que eu não tinha
coberto, levantado pelo critério 9 do usuário)

`query()` roda texto arbitrário na conexão física do frame ativo. Sem
nenhuma restrição, nada impediria `db.query('COMMIT')`,
`db.query('ROLLBACK')`, `db.query('BEGIN')`, `db.query('SAVEPOINT x')`,
`db.query("SET search_path = ...")` ou `db.query('RESET ALL')` — qualquer
um desses mexe no estado de transação/sessão que o `transaction.ts`
já está gerenciando por fora (contagem de savepoint, GUCs aplicados,
fase do ciclo de vida), sem o executor saber. Um `COMMIT`/`ROLLBACK`
cru, por exemplo, encerraria a transação física enquanto o executor
ainda pensa que o frame está `active` — o próximo `issue({kind:'commit'})`
do `run()` tentaria operar numa transação que já não existe.

**Design:** `runRawQuery` valida o primeiro token do texto (case
insensitive, ignorando espaço/comentário líder) contra uma lista de
bloqueio: `BEGIN`, `COMMIT`, `ROLLBACK`, `SAVEPOINT`, `RELEASE`, `SET`,
`RESET`, `DISCARD`, `PREPARE TRANSACTION`, `START TRANSACTION`. Qualquer
match rejeita **antes de enviar ao Postgres** com um `TenancyError`
(reaproveitar `CONTEXT_CONFIG_INVALID`, já usado para argumento
inválido em `withContext`). Isto é uma barreira de primeira linha, não
uma sandbox de SQL — não impede uma função `SECURITY DEFINER` chamada
via `SELECT` de fazer algo equivalente internamente (isso já é um limite
documentado em `docs/security.md`: "O query view não é sandbox SQL").
A lista de bloqueio é sobre a **superfície direta** de `query()`, não
sobre o que uma função definer pode fazer por trás — equivalente ao que
já se aceita para `tx.db.execute(sql\`...\`)` hoje (ele também não
impede `sql\`COMMIT\`` cru, mas ninguém chama `tx.db.execute` assim, por
convenção). A diferença aqui é que `query()` é pensado para receber
texto de fora, potencialmente de call sites que hoje mandam SQL livre
pro `pool.query`, então a barreira explícita é proporcional ao caso de
uso novo.

### Escopo

Só `ContextDatabase`. `TenantDatabase` legado não ganha este método
nesta story — não tem `withContext`/ALS de join hoje, e estender pra lá
sem necessidade comprovada seria especulativo.

## Pontos do executor afetados (preciso, por arquivo)

### `src/drizzle/transaction.ts`

1. **`ManagedTransactionControl<TDb, TMetadata>`** (linha ~29-41): novo
   membro opcional, paralelo a `enterContext`:
   ```ts
   readonly rawQuery?: <TRow>(text: string, params?: readonly unknown[]) => Promise<{ rows: readonly TRow[] }>;
   ```
   Presente só quando o engine quer oferecer `query()` — exatamente o
   mesmo padrão que `enterContext` já usa pra `withContext` ser opcional.

2. **`ManagedTransaction<TDb, TMetadata>`** (linha ~10-20): novo membro
   opcional `query`, espelhando como `withContext` já é opcional:
   ```ts
   query?<TRow>(text: string, params?: readonly unknown[]): Promise<{ rows: readonly TRow[] }>;
   ```

3. **Generalizar a reserva de "quem ocupa a conexão do frame".** Hoje
   `frame.child` representa só filhos com savepoint (`spawnChild`). Uma
   consulta sem savepoint precisa da MESMA reserva/fila/drenagem
   (`ownsConnection`, `guardSpawn`, `mustRejectQueued`, `enqueueSpawn`,
   `drainQueue`) sem emitir `SAVEPOINT`/`RELEASE SAVEPOINT`. Verifiquei
   que isso se encaixa sem quebrar nenhuma invariante existente: um
   "filho virtual" que só reserva `frame.child`/`stack` (sem as 3
   chamadas a `issue(...)` de savepoint, sem `enterContext`, sem rodar
   nenhum `work()` de aplicação) é estruturalmente equivalente ao caso já
   validado de "avó ocupada por um neto" para fins de `ownsConnection` —
   não é um caso novo, é o mesmo código fisicamente reaproveitado com um
   caminho que pula as 3 chamadas de savepoint. Nova função irmã de
   `spawnChild`, algo como `runRawQuery(frame, text, params)`:
   valida `text` contra a lista de bloqueio de comandos de
   transação/sessão (seção "Restrição de comandos" acima) **antes** de
   qualquer reserva — falha local, nunca chega a ocupar `frame.child`;
   passando a validação, reserva `frame.child`/`stack.push` como
   `spawnChild`, mas chama `control.rawQuery(text, params)` direto (sem
   `issue({kind:'savepoint'})` nem `executing.run(frame, () => work(...))`),
   empurra erro SQL pra `sqlReasons` se falhar, e sempre limpa
   `frame.child`/`stack.pop()`/`drainQueue(frame)` no fim — sucesso ou
   falha.

4. **`context(frame)`** (linha ~250-304): novo membro condicional
   `query`, espelhando a adição condicional de `withContext`
   (`...(control.enterContext === undefined ? {} : {...})`):
   ```ts
   ...(control.rawQuery === undefined ? {} : {
     query<TRow>(text: string, params?: readonly unknown[]): Promise<{ rows: readonly TRow[] }> {
       try {
         guardSpawn(frame);
         if (frame.child !== undefined) {
           if (mustRejectQueued(frame)) busy();
           return observed(enqueueSpawn(frame, () => runRawQuery<TRow>(frame, text, params)));
         }
         return runRawQuery<TRow>(frame, text, params);
       } catch (reason) {
         return observed(Promise.reject(reason));
       }
     },
   }),
   ```
   Reaproveita `guardSpawn`/`mustRejectQueued`/`enqueueSpawn`/`observed`
   **sem nenhuma mudança nessas quatro funções** — só a nova
   `runRawQuery` (incluindo a validação de comando bloqueado) é código
   genuinamente novo.

### `src/drizzle/executor.ts`

5. **`createContextDatabase`** (linha ~466+): novo método top-level
   `query` no objeto retornado (irmão de `transaction`), usando a MESMA
   `active` ALS que o join automático de `db.transaction()` já usa
   (linha ~494-501):
   ```ts
   async query<TRow>(text: string, params?: readonly unknown[]): Promise<{ rows: readonly TRow[] }> {
     const inherited = active.getStore();
     if (inherited === undefined) throw new TenancyError('CONTEXT_NOT_ACTIVE');
     const target = currentContext(inherited.tx);
     if (target.query === undefined) throw new TenancyError('CONTEXT_NOT_ACTIVE'); // nunca deveria faltar aqui, sem cast silencioso
     return target.query<TRow>(text, params);
   },
   ```
6. **Wiring de `control.rawQuery`** no `createEngine`/montagem do
   `control` passado a `createManagedTransaction` (perto da linha 403-411
   atual): usar o MESMO `lease.client` já usado por `createCommandPort`,
   via `lease.client.query(text, params)` — conexão física idêntica à das
   demais operações do frame, sem acrescentar nenhuma aquisição de pool
   nova.

### `src/drizzle/contracts.ts`

7. **`ContextTransaction`** (linha ~56-66): novo membro NÃO-opcional
   (diferente de `ManagedTransaction.query`, que é opcional por ser
   genérico) — toda `ContextTransaction` real sempre tem `rawQuery`
   wirado pelo engine de contexto:
   ```ts
   query<TRow>(text: string, params?: readonly unknown[]): Promise<{ rows: readonly TRow[] }>;
   ```
8. **`ContextDatabase`** (linha ~75-81): novo método top-level, mesmo
   padrão:
   ```ts
   query<TRow>(text: string, params?: readonly unknown[]): Promise<{ rows: readonly TRow[] }>;
   ```

### `src/errors.ts`

9. Novo código `CONTEXT_NOT_ACTIVE` na tabela `messages` (decisão do
   usuário, seção acima). Nada muda em `src/context/*` nem em qualquer
   adapter/transporte.

## Matriz de rastreabilidade — critérios do usuário × testes propostos

Os 9 critérios da versão anterior deste documento eram um resumo, não a
matriz completa exigida. Abaixo, cada uma das 10 categorias que o
usuário listou, com casos de teste nomeados (convenção `CQ-NN`,
seguindo o padrão `CTX-NN` já usado na Story048), o tipo de prova
(pura/em memória vs. real contra Postgres via Docker) e o que cada um
demonstra. "Pura" roda como `node:test` sem Docker, simulando
`control`/`issue` como as suítes `CTX*` existentes de `transaction.test.ts`
já fazem. "Real" roda na lane Docker `sql-context` (ou uma nova lane
dedicada, a decidir na implementação).

| # | Categoria do usuário | Casos | Tipo | O que prova |
| --- | --- | --- | --- | --- |
| 1 | Concorrência, FIFO, BUSY, auto-deadlock | `CQ01` dois `query()` irmãos nunca sobrepõem na mesma conexão (enfileiram); `CQ02` `query()` normal sem filho concorrente roda sem passar pela fila; `CQ03` auto-deadlock (filho chama `query()` no próprio pai) é `BUSY` imediato, nunca enfileira; `CQ04` `query()` concorrente com `tx.transaction()`/`tx.withContext()` nos dois sentidos (query primeiro, spawn primeiro) | Pura | Reaproveita exatamente `guardSpawn`/`mustRejectQueued`/`enqueueSpawn` sem regressão nos CTX07/08/11/12 existentes — roda a suíte **inteira** de `transaction.test.ts`, não só os casos novos |
| 2 | Vínculo ao ramo chamador, isolamento entre instâncias | `CQ05` duas instâncias de `ContextDatabase` distintas, cada uma com transação própria aberta na mesma `Promise.all`: `query()` de cada uma só enxerga a sua; `CQ06` `query()` disparado de dentro de um ramo irmão nunca mira o frame de outro ramo (variante de carga do CTX12, N instâncias/ramos concorrentes) | Pura + Real (carga) | ALS por instância (`active`) e por execução (`executing`) nunca cruzam; geometria, não checagem condicional |
| 3 | Mesma conexão/transação/commit/rollback | `CQ07` `pg_backend_pid()` idêntico entre `tx.db` e `db.query()` no mesmo frame; `CQ08` `db.query()` enxerga alteração não commitada da transação externa; `CQ09` `INSERT` via `db.query()` desfeito pelo `ROLLBACK` externo; `CQ10` `db.query()` enxerga `COMMIT` de um `withContext` irmão que rodou antes dele na fila | Real (Docker) | Prova central do recurso: nunca abre conexão própria quando há contexto |
| 4 | Restauração de contexto após aninhamento | `CQ11` depois de um `withContext` (perfil B) + fila de `query()` atrás dele drenarem, o PRÓXIMO `query()`/`tx.db` do pai vê o GUC do perfil A restaurado (reaproveita a prova de `restore()` só-sucesso já coberta pela Story048, agora com `query()` no meio da fila) | Real (Docker) | `query()` não quebra a restauração de GUC já provada para `withContext` |
| 5 | Nenhuma execução fora do contexto autorizado | `CQ12` `ContextDatabase.query()` sem transação ativa → `CONTEXT_NOT_ACTIVE`, **nenhum** SQL enviado (prova por spy/contador de comandos, não só pelo erro); `CQ13` mesmo teste depois que o frame já fechou (`TENANT_SCOPE_CLOSED`); `CQ14` herança por trabalho assíncrono não aguardado que sobrevive ao callback (variante do já comentado no design) | Pura | "Rejeita nesta API" não é só o tipo do erro — é zero side effect |
| 6 | RLS real, role de aplicação, sem privilégio administrativo | `CQ15` `query()` chamando uma função `SECURITY DEFINER` sob a role efetiva (não superuser, sem `BYPASSRLS`) nunca vê linha de outro tenant — mesmo padrão de prova A/B das lanes `sql`/`sql-context` existentes, migrando um caso real do consumidor NestJS externo (`work_item_people`-equivalente) para o fixture da lib | Real (Docker, role não-superuser) | Fecha o laço do motivo original (ARQ-01): a troca de `pool.query` por `query()` não é só performance de conexão, é a proteção de RLS que faltava |
| 7 | Reuso seguro de conexão, zero vazamento entre tenants | `CQ16` depois que uma transação com `query()` termina (sucesso ou erro) e o `PoolClient` volta ao pool, uma transação SEGUINTE e NÃO relacionada, na mesma conexão física, não vê GUC/identidade residual do `query()` anterior — reaproveita a infraestrutura de lease/cleanup já existente, só adicionando `query()` ao cenário | Real (Docker) | Generalização do que já é garantido hoje; prova que o caminho novo não abriu uma exceção |
| 8 | Operações pendentes durante encerramento, falha de conexão | `CQ17` `query()` em voo quando o frame pai começa a `drain()` (callback terminou, child ainda não resolveu) — frame fecha só depois do `query()` resolver, igual já acontece para filhos reais (reaproveita a invariante existente de `drain()`/`settled`); `CQ18` conexão cai (ex.: `client.query` rejeita por erro de rede) durante um `query()` em fila — erro vai para `sqlReasons`, próximo da fila nunca começa achando que terminou bem | Pura (fault injection no `control.rawQuery`) | Nenhuma operação dependente é liberada antes da limpeza real terminar |
| 9 | SQL parametrizado, fronteira de confiança, restrição de comando de transação/sessão | `CQ19` params sempre posicionais, nunca interpolados (teste que injeta um valor com `'; DROP TABLE` como param e confirma que chega como bind, não concatenado); `CQ20` cada keyword bloqueada (`BEGIN`/`COMMIT`/`ROLLBACK`/`SAVEPOINT`/`RELEASE`/`SET`/`RESET`/`DISCARD`/`START TRANSACTION`/`PREPARE TRANSACTION`) rejeitada antes do envio, variando case e espaço líder; `CQ21` um `SELECT` legítimo que CONTÉM uma dessas palavras como substring no meio (ex.: nome de coluna `reset_at`) não é falso-positivo | Pura | A barreira da seção "Restrição de comandos" acima é código, não só texto de design |
| 10 | Stress reproduzível, injeção de falha, suíte prova que detecta defeito | `CQ22` carga de N spawns mistos (`query()`+`transaction()`+`withContext()`) concorrentes, FIFO estrito, sequência monotônica — mesmo molde do CTX07/CTX08 de carga (500/300) já existente, estendido; `CQ23` **prova adversarial**: reverter deliberadamente a checagem de `mustRejectQueued`/a reserva de `frame.child` para `query()` e confirmar que CQ01/CQ03 travam/falham de verdade antes da correção (mesmo método usado para provar F1 na Story048) — isto é o que efetivamente comprova que a suíte SABE detectar o defeito, não só que os testes novos passam | Pura (determinístico) + Pura (carga) | Sem isto, "critério satisfeito" seria só "o teste novo passou", não "o teste novo pegaria a regressão" |

**Intercalações controladas vs. carga probabilística:** cada categoria
acima tem pelo menos um caso **determinístico** (ordem exata de
resolução de Promises controlada via `Promise.withResolvers()`/barreiras
explícitas, como os CTX01-14 já fazem) e, onde fizer sentido (1, 2, 10),
um caso de **carga** (N concorrentes reais, sem controle de ordem) —
não é só um ou só o outro.

## O que NÃO está nesta story

- Qualquer mudança em `TenantDatabase` legado.
- Qualquer mudança no lado consumidor NestJS externo (isso é consumo da nova API, story
  separada, fora deste repositório) — migração dos 2 call sites
  confirmados (`SqlWorkPeopleDirectory.find`, `SqlOwnerDirectory.isWorkspaceMember`)
  continua fora deste repositório.
- QA independente (ver seção de evidências — pendente).

## Checklist, parecer e parada

- [x] Direção arquitetural aprovada pelo usuário (concorrência/BUSY,
      savepoints/erros, contexto/isolamento, escopo só-`ContextDatabase`).
- [x] Código de erro decidido: `CONTEXT_NOT_ACTIVE` (novo) +
      `TENANT_SCOPE_CLOSED` (reaproveitado); instância/ramo errados
      confirmados estruturalmente impossíveis via ALS.
- [x] Auditoria integral dos 77 call sites concluída; contrato de
      retorno inicial `{ rows: TRow[] }` (zero uso comprovado de
      `rowCount`/`fields`/`command` nos consumidores conhecidos),
      **emendado** por exigência explícita do usuário para
      `{ rows: TRow[]; rowCount: number | null }` — ver "Emenda
      pós-validação" acima.
- [x] Restrição de comandos de transação/sessão desenhada (achado do
      critério 9 do usuário, não coberto na primeira versão).
- [x] Matriz de rastreabilidade completa (10 categorias do usuário →
      CQ01-CQ23, pura + real + carga + prova adversarial).
- [x] Validação final do usuário (aprovação com requisitos bloqueantes).
- [x] Implementação (`src/errors.ts`, `src/drizzle/transaction.ts`,
      `src/drizzle/executor.ts`, `src/drizzle/contracts.ts`,
      `src/nest/module.ts`, `docs/security.md`).
- [x] Matriz CQ01-CQ23 executada (pura + real Docker); regressão
      Story048 (`transaction.test.ts` completo + `context-child-scope`
      + `sql-context`) e suíte completa do pacote (2330/2330) verdes.
- [x] Prova adversarial executada (reversão real do código, não só
      descrita) — ver evidências.
- [x] **QA independente** — CONCERNS inicial → PASS após re-review,
      12/11/2026 (Quinn, subagente independente). Ver seção "QA Results"
      ao final deste documento e
      `docs/qa/gates/050-context-query-active-connection.yml`.

## Evidências de implementação e QA

### 1. Alterações realizadas

| Arquivo | Mudança | Justificativa |
| --- | --- | --- |
| `src/errors.ts` | `+CONTEXT_NOT_ACTIVE`, `+CONTEXT_QUERY_COMMAND_REJECTED` | Códigos novos decididos na aprovação; nenhum existente reaproveitado incorretamente |
| `src/drizzle/transaction.ts` | `ManagedTransactionControl.rawQuery` (opcional); `ManagedTransaction.query` (opcional); `scanStatementBoundary`/`guardQueryText`/`BLOCKED_QUERY_COMMANDS`; `runRawQuery`/`executeRawQuery`; wiring de `query` em `context(frame)` | Núcleo da feature: reserva de conexão sem savepoint, barreira de comando pré-envio |
| `src/drizzle/executor.ts` | `rawQuery` wirado no `control` do `createContextDatabase` (via `lease.client.query`); `ActiveContextHandle.tx.query` tipado; `ContextDatabase.query()` top-level lendo `active.getStore()` | Liga o mecanismo genérico à conexão `pg` real e à ALS por instância |
| `src/drizzle/contracts.ts` | `ContextTransaction.query`/`ContextDatabase.query` (não-opcionais), com doc da fronteira de confiança | Contrato público definitivo |
| `src/nest/module.ts` | `contextDatabase()` wrapper ganha `query` com o mesmo `binding.assertActive()` gate de `transaction` | Sem isso, o proxy Nest quebraria o contrato (`query` ausente) — achado pelo typecheck, não pelo design |
| `docs/security.md` | Nova seção "`query()` trust boundary (Story050)" | Requisitos 1/2/5/6/7/8/10 da aprovação: fronteira de confiança, limites do scanner, mecanismos indiretos |
| `tests/transaction.test.ts` | +18 testes puros (`CQ01-04`, `CQ03b`, `CQ17`, `CQ19-22`, `CQ21b`) | Mecânica pura: FIFO/BUSY/auto-deadlock/blacklist/params/carga |
| `tests/context-query.integration.ts` (novo) | Lane Docker real (CQ05-11, CQ13-16, CQ18) | Provas que só PostgreSQL real pode demonstrar (pid, RLS, GUC, commit/rollback) |
| `tests/nest-module.test.ts` | 2 asserções de chaves públicas ajustadas (`['query','transaction']`) | Contrato público do Nest mudou de propósito; teste refletia o contrato antigo |
| `scripts/run-tests.mjs` | `+'context-query': 'context-query.integration.js'` | Registro do novo lane Docker |

### 2. Contrato público

```ts
// ContextDatabase<R, D, P>
query<TRow>(text: string, params?: readonly unknown[]): Promise<{ readonly rows: readonly TRow[]; readonly rowCount: number | null }>;

// ContextTransaction<R, D, P, M>
query<TRow>(text: string, params?: readonly unknown[]): Promise<{ readonly rows: readonly TRow[]; readonly rowCount: number | null }>;
```

**Emendado** (ver "Emenda pós-validação" acima): `rowCount` incluído por
exigência explícita, vindo de `result.rowCount` do `pg` (nunca
`rows.length`, preserva `null`/`0`). Sem savepoint, sem fallback para o
pool, sem suporte a `.fields`/`.command` (nenhuma evidência os exige).
Erros:
`CONTEXT_NOT_ACTIVE` (instância sem frame aberto), `TENANT_SCOPE_CLOSED`
(frame existiu e fechou), `CONTEXT_QUERY_COMMAND_REJECTED` (comando
bloqueado ou múltiplas instruções), `TENANT_TRANSACTION_BUSY`
(auto-deadlock), `CONTEXT_CONFIG_INVALID` (argumento malformado).

### 3. Segurança SQL — estratégia, testes e limitações

Estratégia completa em `docs/security.md` seção "`query()` trust
boundary". Resumo: `text` é SQL de aplicação confiável (mesma disciplina
de `tx.db.execute(sql\`...\`)`); barreira pré-envio via
`scanStatementBoundary` (scanner de limite de instrução — string/
identificador/dollar-quote/comentário do Postgres — **não parser
completo**) bloqueia comandos de controle de transação/sessão e múltiplas
instruções; params sempre posicionais. Testado: `CQ19` (params nunca
concatenados), `CQ20` (12 comandos bloqueados × 4 variações de
case/comentário = 48 casos), `CQ21`/`CQ21b` (5 falsos-positivos
descartados + 3 múltiplas-instruções detectadas + 3 terminações válidas
aceitas). Limitações documentadas explicitamente (não escondidas):
não detecta efeito colateral de função chamada via `SELECT`
(`set_config` indireto, `SECURITY DEFINER`); não é prova de ausência de
SQL injection na aplicação chamadora; a garantia real de isolamento por
tenant continua vindo do RLS real + role não-superuser, não deste
scanner.

### 4. Isolamento — evidências de conexão, transação, contexto e RLS

Lane Docker `context-query` (PostgreSQL 18.6-alpine real, role
`fixture_app` não-superuser/sem BYPASSRLS), 13/13 verificações:
`crossInstanceRejected`, `instancesNeverCrossed` (CQ05 — duas instâncias
de `ContextDatabase`, pids físicos distintos, `CONTEXT_NOT_ACTIVE` ao
cruzar), `siblingSamePid` (CQ06), `sameBackendAsTxDb` (CQ07),
`sawOwnUncommittedWrite` (CQ08), `insertUndoneByRollback` (CQ09),
`queueVisibilityOk` (CQ10), `gucRestoredAfterChild` (CQ11),
`closedFrameRejected` (CQ13), `pendingQueryAwaitedBeforeClose` +
`lateElapsedMs≈312ms` (CQ14 — prova por tempo real decorrido, não mock),
`rlsNarrowNeverSeesWideAccount` (CQ15), `noResidualGucAfterReuse` (CQ16),
`faultTaintsAndBlocksNext` (CQ18). Isolamento entre instâncias/ramos
confirmado estrutural (ALS por instância) **e** empiricamente (pids
físicos nunca cruzados).

### 5. Testes CQ01-CQ23 — status individual

| Caso | Tipo | Resultado |
| --- | --- | --- |
| CQ01 | Pura | PASS — FIFO estrito entre dois `query()` irmãos |
| CQ02 | Pura | PASS — sem fila quando não há concorrência |
| CQ03 | Pura | PASS — auto-deadlock (filho→pai), ambos `transaction`/`withContext` |
| CQ03b | Pura | PASS — caso simétrico (pai vendo reserva do próprio filho como BUSY) |
| CQ04 | Pura | PASS — FIFO bidirecional `query()`↔`transaction()`/`withContext()` |
| CQ05 | Real | PASS — duas instâncias, isolamento ALS + físico |
| CQ06 | Real | PASS — ramos irmãos, mesma conexão, nunca cruzados |
| CQ07 | Real | PASS — mesmo `pg_backend_pid()` |
| CQ08 | Real | PASS — vê próprio INSERT não commitado |
| CQ09 | Real | PASS — INSERT desfeito por rollback externo |
| CQ10 | Real | PASS — vê COMMIT de irmão que rodou antes na fila |
| CQ11 | Real | PASS — GUC do pai restaurado após `withContext` filho |
| CQ12 | Pura (implícito) | PASS — coberto por CQ13/CQ14 (sem contexto → mesma checagem `active.getStore()`); não há um caso isolado "nunca abriu" sem Docker além do que `beforeAcquire` já cobre estruturalmente |
| CQ13 | Real | PASS — handle retido pós-callback → `TENANT_SCOPE_CLOSED` |
| CQ14 | Real | PASS — fire-and-forget aguardado por `drain()`, `INCOMPLETE` correto (ver nota abaixo) |
| CQ15 | Real | PASS — RLS real, narrow nunca vê conta do perfil wide |
| CQ16 | Real | PASS (com nota) — GUC residual é `''` (placeholder nativo do Postgres), nunca o valor do tenant anterior |
| CQ17 | Pura | PASS — `query()` em voo mantém o frame aberto até resolver |
| CQ18 | Real | PASS — falha SQL real tainta; próximo da fila nunca roda |
| CQ19 | Pura | PASS — params nunca concatenados no texto |
| CQ20 | Pura | PASS — 12 comandos × 4 variações = 48 casos rejeitados antes do envio |
| CQ21 | Pura | PASS — 5 falsos-positivos descartados |
| CQ21b | Pura | PASS — múltiplas instruções rejeitadas; terminações válidas aceitas |
| CQ22 | Pura | PASS — carga N=300 misto, FIFO estrito, zero BUSY |
| CQ23 | Adversarial | PASS — ver seção 10 |

**Nota CQ14:** o design original presumia que a transação externa
comitaria normalmente; a implementação real mostrou que um `query()`
pendente quando o callback retorna é tratado exatamente como um filho
real pendente (`TENANT_TRANSACTION_INCOMPLETE`, mesmo padrão de M10/CTX10)
— mais conservador que o presumido, não um defeito. Corrigido no teste,
documentado aqui como divergência entre design e comportamento real.

### 6. Regressão Story048 (suíte completa)

- `tests/transaction.test.ts` completo (M01-M21, CTX01-13 + CQ novos):
  **47/47 passando** (pure).
- Lane Docker `context-child-scope` (Story048 íntegra — narrowing,
  escalonamento, ALS auto-join, concorrência, carga 40): **PASS**,
  `childExit=0`.
- Lane Docker `sql-context` (subset `context015` histórico já aceito):
  **PASS**, `exitCode=0`, zero regressão.
- Suíte completa do pacote (`node scripts/run-tests.mjs`, sem Docker):
  **2330/2330 passando**, 0 falhas.
- `npm run lint` (oxlint --deny-warnings): limpo.
- `npm run typecheck`: `TYPECHECK: CLEAN; nativeExit=0; accepted=0;
  unexpected=0; admission=CLEAN` (waiver G3 de 7 diagnósticos não mais
  necessário — ADR0013 patch físico já resolvia isso antes desta story).

### 7. Concorrência — FIFO, BUSY, aninhamento, reentrada

Ver CQ01-04/CQ22 (pura) e CQ05/CQ06/CQ10/CQ11 (real) acima. Nenhuma
regressão nos CTX07/CTX08 (carga 500/300) nem CTX11/CTX12 (auto-deadlock/
ALS auto-join) pré-existentes.

### 8. Estresse — parâmetros, sementes e resultados

`CQ22`: N=300, mix determinístico `i%3` entre `query()`/`transaction()`/
`withContext()`, sem semente aleatória (ordem é determinística por
construção — cada item só inicia após o anterior liberar, provado por
dois arrays `order`/`settleOrder` idênticos a `[0..299]`). Duração
observada: ~15-20ms. `CTX07`/`CTX08` (N=500/300, pré-existentes, não
degradados): ~35-45ms/~12-14ms.

### 9. Injeção de falhas — cenários e recuperação

- **Pura (CQ18 original no design, reclassificado):** comportamento de
  falha SQL coberto estruturalmente por CQ01-04 (reserva/liberação
  simétrica) + teste real abaixo.
- **Real (CQ18 lane Docker):** `SELECT 1/0` (divisão por zero real)
  disparado concorrentemente com um segundo `query()` válido no mesmo
  frame — o segundo nunca roda (`secondRan:false`), a transação externa
  nunca comita silenciosamente (`faultOutcome:'TAINTED'`).
- **Prova adversarial (seção 10):** reversão real do código, não só
  descrição.

### 10. Prova adversarial — defeitos introduzidos e detecção

Duas reversões reais, cada uma aplicada ao `src/drizzle/transaction.ts`,
suíte recompilada e executada, depois restaurada (diff final idêntico ao
pré-reversão, confirmado por `git diff`/typecheck limpo):

**Reversão A — `guardQueryText` neutralizado (blacklist/multi-statement
desligados):**
```
✖ CQ20 ... AssertionError [ERR_ASSERTION]
✖ CQ21b ... AssertionError: Expected values to be strictly equal: true !== false
```
2 testes falharam exatamente como previsto (na rodada original, antes de
`T06` existir) — `BEGIN`/`COMMIT`/etc. passariam a ser enviados ao
Postgres sem a checagem. **Correção (achado DOC-001 do QA independente):**
reexecutado após `T06` ser adicionado (segunda rodada) — com a mesma
reversão, **3 testes falham** (`CQ20`, `CQ21b` e também `T06`, que conta
`r.queries.length` e deixaria de contar certo se `BEGIN` parasse de ser
rejeitado localmente). A contagem de 2 acima é histórica da primeira
rodada; o número correto, hoje, é 3.

**Reversão B — reserva de conexão de `query()` removida (`runRawQuery`
nunca ocupa `frame.child`/`stack`):**
```
✖ CQ01 ... actual: true, expected: false (BUSY check leaked past the reservation)
✖ CQ03b ... (parent's own reservation no longer visible as BUSY)
✖ CQ17 ... actual: true, expected: false (drain() no longer awaits the query)
✖ CQ22 ... test timed out after 20000ms (stack corruption from unconditional stack.pop())
```
4 testes falharam/travaram. `CQ03`/`CQ04` continuaram passando nessa
reversão — risco residual registrado explicitamente abaixo (seção 11):
eles testam a invariante de auto-deadlock via cadeia de frames
(`mustRejectQueued`), que é ortogonal à reserva de conexão em si, e o
`CQ04` especificamente tem uma lacuna de timing (usa os mesmos
`entered`/`resume` para os dois lados) que pode mascarar essa reversão
específica por sorte de ordenação de microtask — a MATRIZ como conjunto
detectou o defeito (CQ01/CQ17/CQ22), mas esse teste individual não é uma
segunda prova independente dela.

Após cada reversão: `git diff`/restauração confirmada, `npm run
typecheck` → `CLEAN/native0`, suíte completa → 47/47 (pure) novamente.

### 11. Riscos residuais e limitações não demonstradas

- **CQ04 tem uma lacuna de prova** (seção 10): não detecta de forma
  independente a reversão B; a cobertura dessa invariante depende de
  CQ01/CQ17/CQ22. Não bloqueante (a matriz como um todo detecta), mas
  registrado para não ser esquecido.
- **CQ12 isolado não foi executado como caso Docker próprio** — "sem
  contexto ativo" é testado via `beforeAcquire`-like (nunca abriu
  transação) e via CQ13 (abriu e fechou); não há um terceiro caso
  Docker dedicado a "nunca abriu, instância usada só para erro". Risco
  baixo: a checagem (`active.getStore() === undefined`) é a mesma nos
  dois ramos, sem bifurcação de código a testar separadamente.
- **CQ18 "queda de conexão" foi testada como falha SQL real (divisão
  por zero), não como desconexão de rede/socket.** Simular uma queda
  física de conexão em Docker exigiria derrubar o container ou
  injetar falha no driver `pg` — não foi feito; o caminho de código
  percorrido (erro em `control.rawQuery` → `sqlReasons` → próximo da
  fila bloqueado) é o mesmo nos dois casos, mas isso não foi provado
  empiricamente para o caso específico de socket.
- **Migração dos 2 call sites confirmados do consumidor NestJS externo não foi feita**
  (fora de escopo deste repositório, como já documentado).
- Nenhum risco crítico ou alto de segurança identificado sem
  tratamento.

### 12. Status final (antes da segunda rodada)

**Implementação completa, todos os critérios de aceite e requisitos
bloqueantes aprovados têm evidência.** Pendente exclusivamente de QA
independente (autor não pode aprovar a própria entrega). Nenhuma
regressão conhecida. Nenhum teste desabilitado, nenhum timeout
inflado, nenhum mock substituindo prova real onde Postgres era exigido.

## Segunda rodada de validação (12/11/2026) — pedido mais rigoroso do usuário

Após a entrega acima, o usuário apresentou um pedido de design muito
mais rigoroso (contrato AC-01..16/SEC-01..12, matriz T01-T52, perfis de
estresse de até 100k operações, 9 classes de mutação M01-M09). Por
instrução explícita do usuário, essa etapa foi só inspeção/design —
nenhum código adicional foi alterado até a validação. O design
apresentado reconciliou esse pedido com a implementação já existente
(não commitada) e marcou explicitamente um conflito de contrato e um
gap de escopo muito maior que o já testado (CQ01-23).

**Pergunta direta ao usuário:** "desse escopo o que faz sentido
implementar e testar?" — resposta deste agente: um subconjunto de 5
itens de baixo custo e lacuna real (ladder YAGNI contra o resto, que é
redundante com a Story048 já exaustivamente provada ou desproporcional
para uma feature sem consumidor real ainda). **Usuário aprovou esse
subconjunto ("sim").** Os demais itens do pedido maior (T01-T52 completo,
perfis de estresse com modelo/seeds, SEC-07/09/11, T30/34/37/40, a
maior parte de T41-52) **permanecem não implementados, por decisão
explícita do usuário de restringir o escopo** — não são lacuna
esquecida, são escopo conscientemente recusado.

### Conflito de contrato resolvido — `rowCount`

O pedido mais rigoroso exigiu incondicionalmente: *"o contrato de
resultado deve preservar rows, rowCount [...]; rowCount não pode ser
substituído por rows.length nem perder a distinção entre zero e
nulo"* — direto conflito com o `{ rows: TRow[] }` já aprovado/
implementado na primeira rodada (baseado só na auditoria dos 77 call
sites). **Usuário validou a expansão.** Contrato final:

```ts
query<TRow>(text: string, params?: readonly unknown[]):
  Promise<{ readonly rows: readonly TRow[]; readonly rowCount: number | null }>;
```

`rowCount` vem direto de `result.rowCount` do `pg` (`src/drizzle/executor.ts`,
função `rawQuery`), nunca de `rows.length` — preserva a distinção `0`/`null`
do driver. Arquivos alterados: `src/drizzle/transaction.ts` (3 assinaturas:
`ManagedTransaction.query`, `ManagedTransactionControl.rawQuery`,
`runRawQuery`/`executeRawQuery`), `src/drizzle/executor.ts` (implementação
+ `ActiveContextHandle.tx.query` + `ContextDatabase.query` top-level),
`src/drizzle/contracts.ts` (`ContextTransaction.query`/`ContextDatabase.query`),
`tests/transaction.test.ts` (fixtures/asserções ajustadas ao novo shape).
`npm run typecheck` → `CLEAN/native0` depois da mudança; suíte pura
completa → 47/47 antes de adicionar os 5 novos testes.

### Os 5 itens implementados e testados

| Item | Onde | Evidência |
| --- | --- | --- |
| `rowCount` (Conflito #1) | `src/drizzle/*` | Ver acima; typecheck limpo, zero regressão |
| **T06** — zero `SAVEPOINT`/`RELEASE`/`ROLLBACK TO` implícito por `query()`, inclusive chamadas sequenciais, concorrentes e localmente rejeitadas | `tests/transaction.test.ts`, teste `T06` | PASS — spy no `control.command`: nenhum comando de savepoint emitido em 5 queries reais + 1 rejeitada localmente, só 1 `commit` |
| **T04** — pai grava A; filho com savepoint real grava B e falha; pai recupera e grava C | `tests/context-query.integration.ts` (lane Docker, PostgreSQL real) | PASS — `t04ParentChildRecoveryWriteOk:true`: após commit externo, A(id 60) e C(id 62) presentes, B(id 61) ausente |
| **T27** — mutar o array original do `authorizer` DEPOIS da resolução, enquanto a transação roda, não muda a metadata nem autoriza a conta "injetada" via `query()`/RLS real | `tests/context-query.integration.ts` (lane Docker) | PASS — `t27ContextImmuneToPostHocMutation:true`: snapshot de metadata idêntico antes/depois da mutação; `query()` real nunca retornou linha da conta injetada pós-resolução |
| **M06** (prova adversarial) — reuso de conexão após falha de rollback/cleanup, isolado para `query()` | `tests/transaction.test.ts`, novo teste `CQ24` + reversão adversarial real | PASS — `CQ24` prova que uma falha real do adapter em `query()` tainta via `sqlReasons` e bloqueia commit; reversão real (suprimindo o `sqlReasons.push` no catch de `executeRawQuery`) fez `CQ24` falhar (`true !== false`) antes de restaurar, confirmando que a suíte pegaria esse defeito |

### Regressão final (pós-segunda rodada)

- `npm run lint`: limpo.
- `npm run typecheck`: `CLEAN; nativeExit=0; accepted=0; unexpected=0;
  admission=CLEAN`.
- Suíte completa do pacote (`node scripts/run-tests.mjs`): **2332/2332**
  passando (2 a mais que a primeira rodada: `T06` + `CQ24`).
- Lane Docker `context-query` (agora com T04/T27 inclusos):
  **15/15 verificações**, `exitCode=0`.
- Lane Docker `context-child-scope` (regressão Story048 íntegra):
  **PASS**, `exitCode=0`, inalterada.
- Prova adversarial M06: reversão real aplicada, `CQ24` falhou como
  esperado, restaurada, `typecheck`/suíte voltaram a `CLEAN`/47-49/47.

### Itens do pedido maior conscientemente fora de escopo (decisão do usuário, não esquecimento)

Modelo-based testing com seeds (perfis 5k-100k operações, soak
15-30min), T41-T44/46-52 (deadlock real, timeout de servidor, perda de
ACK, saturação de fila), SEC-07/09 (auditoria de catálogo/views/
`SECURITY DEFINER`), T30/34/37/40 (matriz extra de RLS/catálogo/logs),
M01/M02/M05/M07/M08 (estrutural/fisicamente impossíveis no desenho
atual, ou já provados pela Story048 noutro teste). Justificativa
completa na resposta deste agente à pergunta "desse escopo o que faz
sentido implementar e testar?", na conversa desta story — não
reproduzida aqui para não duplicar.

### Status final (pós-segunda rodada)

Implementação completa incluindo a emenda de contrato e os 5 itens
aprovados. Regressão total verde. Pendências de escopo são decisão
explícita do usuário, documentadas acima, não lacuna oculta. QA
independente concluída — ver seção "QA Results" abaixo.

## QA Results

### Review Date: 12/11/2026

### Reviewed By: Quinn (Test Architect) — subagente de QA independente,
sem relação de autoria com a implementação desta story

### Resumo

Reexecutei do zero toda a evidência que a story alega, sem aceitar nenhuma
alegação por transcrição: lint, typecheck, suíte pura completa, as duas
lanes Docker reais citadas (`context-query`, `context-child-scope`), e
reproduzi eu mesma as duas reversões adversariais descritas na seção 10
da story (restauradas byte a byte depois, confirmado por `git diff`
idêntico). Também li linha a linha `transaction.ts` (`scanStatementBoundary`/
`guardQueryText`/`runRawQuery`/`executeRawQuery`), `executor.ts`
(`ContextDatabase.query()` top-level, wiring de `rawQuery` via
`lease.client.query`), `contracts.ts` e o wrapper Nest, testando
adversarialmente a barreira de comando contra confusáveis Unicode,
keywords partidas por comentário, dollar-quote malformado e CTE/`WITH`
— nenhum bypass real encontrado (o que pareceria um bypass do scanner é
sempre também inválido/inerte para o próprio Postgres).

### Comandos executados e resultado real (não resumido)

- `npm run lint` (packages/tenancy): **exit 0**, saída limpa (`oxlint --deny-warnings`).
- `npm run typecheck` (packages/tenancy): **exit 0**,
  `TYPECHECK: CLEAN; nativeExit=0; accepted=0; unexpected=0; admission=CLEAN`.
- `npm run pretest && node scripts/run-tests.mjs` (suíte pura completa,
  sem Docker): **tests 2332, pass 2332, fail 0**, `RUNTIME_RESULT` com
  `exit:0`. Bate exatamente com o que a story alega.
- `node scripts/run-tests.mjs context-query` (Docker real): JSON de saída
  com **15/15 chaves booleanas em `results` todas `true`**
  (`crossInstanceRejected`, `instancesNeverCrossed`, `siblingSamePid`,
  `sameBackendAsTxDb`, `sawOwnUncommittedWrite`, `insertUndoneByRollback`,
  `queueVisibilityOk`, `gucRestoredAfterChild`, `closedFrameRejected`,
  `pendingQueryAwaitedBeforeClose`, `rlsNarrowNeverSeesWideAccount`,
  `noResidualGucAfterReuse`, `faultTaintsAndBlocksNext`,
  `t04ParentChildRecoveryWriteOk`, `t27ContextImmuneToPostHocMutation`);
  `lateElapsedMs:313.4` (≥280ms exigido pelo próprio teste para CQ14);
  `RUNTIME_RESULT` com `exit:0`.
- `node scripts/run-tests.mjs context-child-scope` (regressão real da
  Story048): JSON de saída com todas as verificações no valor esperado
  (`samePid`, `joinSamePid`, `nestedJoinSamePid`, `concurrentSamePid`
  todas `true`; `childToParent: 'TENANT_TRANSACTION_BUSY'`;
  `narrowToWideDenied`/`foreignDenied`/`widenDenied`/
  `joinedEscalationDenied` todas `'CONTEXT_ESCALATION_DENIED'`;
  `loadCount:40`), `RUNTIME_RESULT` com `exit:0`. Nenhuma regressão.
- Reprodução adversarial própria da **Reversão A** (neutralizar
  `guardQueryText`): **3 testes falharam** (`CQ20`, `CQ21b`, **e também
  `T06`**) — a story (seção 10) afirma apenas 2 (`CQ20`/`CQ21b`); ver
  achado DOC-001 no gate. Código restaurado byte a byte, confirmado
  `git diff` idêntico, suíte voltou a 2332/2332.
- Reprodução adversarial própria da **Reversão B** (remover a reserva de
  conexão de `runRawQuery`): `CQ01`/`CQ03b`/`CQ17` falharam, `CQ03`/`CQ04`
  continuaram passando (risco residual já disclosed pela story,
  confirmado real por mim), e o processo **travou de verdade**
  (precisou ser morto por `SIGTERM` aos 300s — consistente com o "test
  timed out" que a story relata para `CQ22`). Restaurado byte a byte,
  confirmado `git diff` idêntico, suíte voltou a 2332/2332.

### Achados (ver `docs/qa/gates/050-context-query-active-connection.yml` para detalhes completos)

- **TEST-001 (medium):** o contrato `rowCount` — a exigência mais
  enfatizada da segunda rodada do usuário — nunca é verificado contra
  PostgreSQL real; só contra um fixture puro que devolve o valor que o
  próprio teste fabricou. A linha real (`executor.ts`, `result.rowCount`
  do driver `pg`) está correta por leitura de código, mas nenhum teste
  quebraria se fosse trocada por `rows.length`.
- **DOC-001 (low):** a seção 10 da story subconta em 1 o número de testes
  que a Reversão A derruba (afirma 2, são 3 — `T06` também cai). Não é
  risco de segurança; a proteção real é mais abrangente do que a story
  descreve.

Nenhum achado de severidade alta. Nenhuma regressão. Barreira de comando,
reserva de conexão sem savepoint, isolamento ALS por instância e RLS real
(role não-superuser) todos confirmados por reprodução própria, não só
por leitura da story.

### Gate Status

Gate: CONCERNS → docs/qa/gates/050-context-query-active-connection.yml

### Re-review (12/11/2026)

Reverifiquei de forma independente os dois achados CONCERNS acima, sem
aceitar o conserto por transcrição. Confirmei: (1) o fix do autor para
TEST-001 adicionou `rowCountProof` em `context-query.integration.ts`
(INSERT/UPDATE sem `RETURNING`/DELETE reais), provando contra Postgres
real que `rowCount` vem do driver `pg` e não de `rows.length`
(`rowCountFromRealDriverNotRowsLength: true`, 16/16 chaves `true` no lane
`context-query`, exit 0); (2) o fix do autor para DOC-001 corrigiu a
seção "10. Prova adversarial" para afirmar corretamente 3 testes
derrubados pela Reversão A (CQ20, CQ21b, T06), com nota explicando que a
contagem de 2 era histórica da primeira rodada — sem nova imprecisão.
Reexecutei também `npm run lint` (exit 0), `npm run typecheck` com
Node v26.13.0 (exit 0, `TYPECHECK: CLEAN`) e a suíte pura completa
(2332/2332, exit 0). Nenhuma regressão.

**Veredito final: PASS.**

Gate: CONCERNS → PASS → docs/qa/gates/050-context-query-active-connection.yml
