# Story023 — X02-01: prepared statements com pg direto

## Status e autorização

**Done — recorte source-only pg direto, local experimental.** Unidade `X02-01`,
célula `PG-D`; não é composição instalada ALL-01 ou suporte PgBouncer/postgres.js.

Review → Done — coordenador após [QA independente R1 PASS](../qa/023-pg-prepared-statements-review.md),
SHA256 `a31698cf9031601c4834dc92586918826408a9bb6845fc3546ddfd6c7cabef0e`:
24/24 records P01–P08 × text/uuid/override e T01 aprovados; cinco gates native0,
2187/2187 testes, zero findings. Três inputs,21 fontes core e dependências sem
drift; cleanup owned verificado pela QA na mesma execução. Classificações022
`complete:false`/`fullG4Approved:false` preservadas. Fechamento documental sem
repetir produto. [Registro](../implementation/023-pg-prepared-delivery.md).

InProgress → Review — coordenador: três paths de testes entregues pelo Dev,
hashes e ownership conferidos. Autoria não é PASS; QA independente verificará
matriz24/T01, gates frescos e cleanup no mesmo snapshot.

Ready → InProgress — coordenador: inicia autoria Dev restrita à matriz test-only.
Gates/SQL são da QA independente no freeze posterior, não do autor.

Draft → Ready — coordenador: PO GO conferido; usuário escolheu **“Aprovar e implementar”**
na pergunta de continuidade desta sessão `ses_e474c0285ffed2wIEuvcTQbJqV`. O hash da
versão preparada é `f78827cd420254fc98ee7476b9db16bf69804bfdffcaade9036df4b9c6e1541f`.
Admissão restrita aos paths test-only abaixo, sem nova decisão estrutural/core.
PostgreSQL18 DISCARD consultado via grounded-docs: PLANS força replan na próxima
utilização, sem equivaler a DEALLOCATE. P08 deve fixar o expected por leitura local
antes de implementar e não adaptá-lo a um run bem-sucedido.
Preparação SM/PO apenas: não houve implementação, QA, compiler, npm, banco ou
provisionamento. Não transicionar unilateralmente para Ready.

O despacho do coordenador registra a decisão humana posterior **“Aprovar e
implementar”**, após o plano ALL-01. Ela permite avançar em etapas com contratos,
stories e validação; não permite publicação, push, PR, merge, commit ou WIP na main.
O coordenador deve vincular a referência exata desse aceite e o SHA256 desta story
no seu registro antes de despachar Dev. Não atribuir esse aceite ao texto antigo
do plano, cuja fase documental ainda dizia aguardar aprovação.

Worktree exclusiva: `/Users/satanare/.local/share/opencode/worktree/a98b0a/x02`,
branch `opencode/x02`. Main e cópia Symphony são somente referência, não destinos.
O coordenador é o único escritor de `.aiox/integrated-execution.json`.

## Story e resultado esperado

Como mantenedor da biblioteca reutilizável NestJS/Drizzle/PostgreSQL, quero ampliar
as provas de prepared statements **pg direto**, para delimitar isolamento,
placeholders e lifecycle por mecanismo real, sem alterar o executor congelado ou
anunciar cache/retry/eviction transparente que não foi implementado e testado.

Entrega preferencial **test-only**, com documentação dos resultados nesta story.
Prepared já existe no baseline: `contextSemantics` prepara `ctx015_orgs`, e os
contratos de tipos já preservam `{ id: number }[]`. O teste `TX03-CACHE01-MAX1-ABA`
prova reuse A/B/A, mas não é, por si, prova da nova matriz de prepared nomeado.
Esta story não é paridade total, suporte geral, benchmark ou fechamento ALL-01.

## Fontes, dependências e freeze

- [Escopo aprovado](../planning/x02-approved-scope.md), requisitos prepared e pg.
- [Impacto](../planning/x02-x05-feature-impact.tsv), linha `X02-01`.
- Plano ALL-01 read-only:
  `/Users/satanare/dev/symphony/elixir/tmp/rls-drizlle-workspaces/MONDAY-13497209427/docs/planning/ALL-01-x02-composition.md`,
  §§3–5,8–9: PG-D, prepared/reuse, expected independente e cleanup.
- [Closure022](../implementation/evidence/022-core-closure.json): Done experimental
  B0–B5, QA R6 scoped,21 fontes comuns congeladas; política de reabertura vigente.
  Digest dos inputs R6: `f109c5b6eaa7dc5cabf649211f61b2a4bcbb8dc8ebe6ac3a880e9e05e9b4f886`;
  SHA256 QA R6: `25c8f9fdbbeef836a8d9be192275bcc23708ed97aa86ee739bc2c3da07f37b15`.
  Reaproveitar SQL/HTTP R5 e B3 conforme impacto; não repetir probes020/022.
- Nest018/Observe019 já preservados na composição022; remoto main `384e4f4`
  não autoriza merge. O coordenador relata reconferência sem drift dos21 hashes
  e `core022.activeSessions=[]`; esta preparação não reexecuta essa investigação.
- Pins preservados: Node26.13.0, npm11.20.0, pg/@types/pg8.23.1,
  Drizzle1.0.0-rc.5, TypeScript7.0.2; strict/EOPT true, skipLibCheck false.
  Patches explícitos020/022 autorizados nesta worktree não autorizam novos patches.
- Runtime/DDL/imagem/digest permanecem os do harness owned existente, com versão
  real capturada na execução. Não escolher outra imagem ou serviço nesta story.

Documentação externa já consultada **pelo coordenador via grounded-docs nesta
tarefa**, reutilizada sem nova pesquisa:

1. https://node-postgres.com/features/queries — nome/plan cache por conexão,
   Parse na primeira execução. Documentação rolling, não prova pg8.23.1.
2. https://orm.drizzle.team/docs/perf-queries — `.prepare(name)`,
   `sql.placeholder`, `.execute(params)`; rolling, não garantia do pin RC.5.
3. https://www.postgresql.org/docs/18/sql-deallocate.html — escopo de sessão de
   prepared e `DEALLOCATE`; não demonstra bookkeeping de pg nem retry Drizzle.

Dev deve conferir declarations **e runtime locais** RC.5/pg8.23.1 antes de usar
essas APIs. Para `DISCARD PLANS`, consultar a documentação PostgreSQL18 relevante
via grounded-docs antes da implementação, além da conferência local. Docs não
substituem prova SQL. API incompatível ou fonte indisponível é bloqueio informado,
não autorização para cast/shim, trocar pin ou inventar fallback.

## Contrato de implementação e ownership

Todos os paths abaixo são relativos à worktree absoluta indicada acima.

| Path permitido na etapa futura | Ownership e limite |
| --- | --- |
| `packages/tenancy/tests/support/pg-prepared-cases.ts` | Dev: helper focal novo, catálogo nominal, assertions e evidência própria |
| `packages/tenancy/tests/sql-executor.integration.ts` | Dev: import, chamada aguardada na lane existente e inclusão de evidência no relatório; sem refactor do runner/corpus |
| `packages/tenancy/tests/pg-prepared.types.ts` | Dev: se necessário, inferência/negativos adicionais; sem enfraquecer os anteriores |
| `docs/stories/023-pg-prepared-statements.md` | SM/PO nesta preparação; depois progresso/File List/resultados por responsável, fechamento pelo coordenador |
| `docs/qa/023-pg-prepared-statements-review.md` | QA independente: parecer futuro, não aprovação do autor |
| `docs/qa/evidence/023-pg-prepared/` | QA: evidência saneada owned futura, sem credenciais ou recursos efêmeros residuais |

Opção concreta preferencial: chamar o helper dentro de `reuseAndLimits`, no
`ownedPool(context, 1, reuse-${profile.name}, ...)` existente, para `text`, `uuid`
e `override`. Reutilizar pool/ownership/cleanup já instrumentados e preservar a
configuração max1; não adicionar labels de pools ao catálogo022. Coletar resultados
numa propriedade separada do relatório (ex.: `pgPreparedEvidence`), não inserir IDs
novos em `records`/`selectedCases` históricos. A chamada deve lançar se qualquer
assertion/evidência obrigatória faltar: não pode ser best-effort nem produzir
exit0 com a matriz incompleta. Preservar `complete:false`/`fullG4Approved:false`.

**Antes de código**, se essa opção não comportar a prova, Dev apresenta delta
concreto ao coordenador (path, seleção, contrato de saída e motivo). Novo selector,
classifier, source core ou harness exige autorização de delta; esta story não o
concede. `sql-corpus-completion.ts`, seus testes, scripts, manifests/locks,
tsconfigs, schemas, fixture/harness compartilhados e as21 fontes congeladas não
podem ser alterados. Não criar script, bundler, driver, export ou API pública.

Nenhum objeto `tx`, prepared handle ou builder ligado ao lease fechado pode ser
executado depois do callback. Para A/B/A, reconstruir a query **dentro de cada tx**
com o mesmo nome e SQL; reutiliza-se o prepared da sessão do driver, não o handle
da transação anterior. Não prometer revogação de handles escapados pelo core.

## Critérios de aceite e matriz nominal

Cada caso abaixo deve possuir `caseId`, perfil, API/pins/configuração efetiva,
SQL/nome, parâmetros saneados, expected independente, rows/erro observado,
PID/identidade pública de client, GUC residual e resultado de cleanup. Capturar
SQLSTATE/cause real quando aplicável, sem fabricar mensagem/erro esperado.
Matriz PG-D: casos P01–P08 × perfis `text`, `uuid`, `override`; T01 é estático.
Não multiplicar para postgres.js/PgBouncer/Nest instalado neste incremento.

| AC / caso | Ação e resultado exigido | Evidência causal |
| --- | --- | --- |
| AC1 / P01 `PGP-ABA-NAMED` | A→B→A no mesmo backend saudável, mesmo nome/texto SQL; rows exatas de cada tenant e tentativa de ler B sob A vazia | PID igual em todas as tx e fora delas, configuração max1, `pg_prepared_statements` na mesma sessão antes/depois, SQL e nome iguais; GUC LOCAL correto dentro e ausente fora |
| AC2 / P02 `PGP-PLACEHOLDERS` | Executar parâmetros distintos e repetidos, incluindo placeholder reutilizado na mesma query e execuções repetidas sem preservar valor anterior | Comparar SQL/ordem e valores de bind produzidos pela API local, rows canônicas; repetir sob A/B/A, sem tenant hardcoded no SQL que mascare RLS |
| AC3 / P03 `PGP-AUTH-NO-ACQUIRE` | Missing e principal A alegando B negados; authorizer aguardado antes do acquire e callback | Contadores delimitados: acquire0/callback0 nos negados; barreira causal no authorizer pendente com acquire0/callback0; nenhuma query preparada executada antes da autorização |
| AC4 / P04 `PGP-WORK-ERROR-ROLLBACK` | Prepared seguido de escrita temporária e erro SQL nativo; rollback confirmado por oracle, próximo tenant B com prepared correto | SQLSTATE/cause preservado, dataset sem escrita temporária; contrato atual de descarte observado por release/remove/end/client distinto e PID novo; não chamar isso de healthy reuse |
| AC5 / P05 `PGP-HEALTHY-REUSE` | Commit e rollback controlado em conexão direta owned saudável não conservam GUC LOCAL; prepared continua isolando próximo tenant | Testemunha SQL direta com BEGIN/set_config LOCAL/query/ROLLBACK no mesmo client, PID igual e GUC ausente antes do próximo tenant; distinguir essa contraprova do erro no executor que descarta |
| AC6 / P06 `PGP-RECONNECT-REPREPARE` | Encerrar/descarregar explicitamente o client idle owned por API pública (`release(true)` após checkout) e executar próxima tx com mesmo nome/texto | remove/end observado, backend antigo ausente via oracle existente, client/PID novo, statement inicialmente ausente e presente após execução na nova sessão; nenhuma troca de string de nome usada para simular reconnect |
| AC7 / P07 `PGP-DISCARD-PLANS` | Executar `DISCARD PLANS` na sessão owned entre tx; executar novamente prepared nomeado sob outro tenant | Comando SQL real e PID estável, inventário antes/depois e rows corretas. Nomear como invalidation forçada dos planos, não remoção de nome/bookkeeping; sem alegar contagem de replan não observada |
| AC8 / P08 `PGP-DEALLOCATE-CLIENT-STATE` | `DEALLOCATE` nominal após preparar, inventário confirma remoção; repetir mesmo nome/texto no mesmo client e registrar o comportamento real pg/RC.5 | Distinguir remoção servidor e cache cliente: se Bind sem novo Parse falha, capturar SQLSTATE real (candidato26000), rollback/descarte e reprepare explícito em nova sessão. Não limpar internals pg nem prometer retry transparente |
| AC9 / T01 `PGP-TYPES` | Inferência de resultado preservada, sem any/casts que mascarem perda; positivos e negativos para o contrato realmente exposto | Arquivo de tipos no pipeline vigente, igualdade do resultado e negativo atribuindo id number a string. Conferir assinatura de params RC.5; se aceitar `Record<string, unknown>`, registrar limitação em vez de prometer rejeição estática de placeholder ausente/tipo errado |
| AC10 / transversal `PGP-ORACLE-CLEANUP` | Expected dataset e persistência independentes; todos os casos obrigatórios observados uma vez por perfil, sem extras ou omissões; cleanup mesmo em falha | Catálogo literal independente no helper, comparação de frequência e assertions; oracle segregado da fixture antes/depois; pools/leases/sockets/backend e container/network/scratch owned ausentes conforme harness |

P05 é testemunha de semântica PostgreSQL/driver, não novo contrato de rollback
saudável do executor. Em P08, fechar o expected específico após leitura do runtime
local e **antes** da execução QA; comportamento divergente da previsão deve gerar
finding, não adaptação do expected aos resultados. P07 não implica DDL invalidation
universal; P08 não implica eviction LRU ou sincronização automática de caches.
O bookkeeping cliente somente pode ser inferido por comportamento/SQL documentado
e observável; não acessar/mutar campos privados pg. Sem novas policies, objetos
ou mudanças de dataset permanente para simular esses mecanismos.

### Oracle, segurança e cleanup

- Usar role runtime real sem superuser/BYPASSRLS/ownership e RLS/FORCE/grants
  conferidos pela fixture existente. A identidade/principal vem do authorizer de
  teste, não do GUC. Uma conexão oracle privilegiada não executa o trabalho protegido.
- Expected por perfil deriva do dataset canônico da fixture (`rlsBaseline`,
  `RLS_TENANTS`, seed independente), não das rows retornadas pelo executor; registrar
  valores esperados antes das ações e confirmar a persistência por `oracleRls`.
- `pg_prepared_statements` é session-local: consultar pelo mesmo client/backend
  comprovado, nunca pelo admin oracle e presumir que representa o runtime.
  Registrar `name`, `statement` e campos públicos pertinentes disponíveis na versão.
- Verificar GUC residual no mesmo backend após commit/rollback saudável; medir
  descarte/replacement separadamente. PID novo sozinho não prova limpeza LOCAL.
- Listeners e clients emprestados têm finally; aguardar trabalho e fechamento.
  Não remover container com pool incerto. Não usar sleeps como única causalidade,
  `pg_terminate_backend` arbitrário, alvo externo ou cleanup por prefixo amplo.
- Fixture owned local descartável é obrigatória. Herda cleanup verificado e
  ausência independente por IDs do run; preservar brutos saneados mesmo no erro.
  Falha de isolamento, integridade ou cleanup bloqueia o aceite.

## Fora do escopo

postgres.js (X02-04), PgBouncer session/transaction (X02-02/03), SQL PREPARE como
contrato separado, LRU automática, retry/reprepare transparente, Drizzle result
cache, batch/pipeline, relações/objetos novos, instrumentação e performance.
Não anunciar cobertura instalada pelo teste source: sentinela/pacote instalado e
artefato único pertencem à composição ALL-01, ainda obrigatória no seu fechamento.
Não repetir HTTP/B3 ou o corpus histórico por conveniência; nova execução SQL tem
motivo específico: casos prepared novos dentro do runner existente.

## Plano e checklist

- [x] Conferir ID023 livre, fontes locais, runner/classifier e limites de ownership.
- [x] Definir ACs/matriz, distinções de mecanismo, expected e cleanup obrigatório.
- [x] Coordenador registrar aceite humano exato + hash da story e autorizar Ready.
- [x] Dev conferir APIs/declarations/runtime RC.5/pg8.23.1 e documentação P07;
  registrar expected P08 e eventual delta bloqueador antes de código.
- [x] Dev implementar somente paths permitidos; preservar corpus/freeze e negativos.
- [x] QA independente executar uma rodada no código congelado, registrar brutos,
  verificar catálogo/casos e cleanup; nenhuma autoaprovação do autor.
- [x] Coordenador atualizar resultado, File List e retenção, respeitando
  `Draft → Ready → InProgress → Review → Done`.

### Comandos futuros existentes — exclusivamente na rodada QA desta story

Executar com `workdir` explícito da worktree x02, runtime pinado e supervisão/
ambiente owned já previstos pelos guards atuais. Não executar agora nem duplicar
antes pelo principal. Não criar seletores/scripts para economizar a rodada.

```sh
mise exec node@26.13.0 -- npm run lint
mise exec node@26.13.0 -- npm run typecheck
mise exec node@26.13.0 -- npm test
mise exec node@26.13.0 -- npm run build
mise exec node@26.13.0 -- npm run test:sql
```

Capturar argv, UTC, versões físicas, hashes, exits nativos, relatório SQL completo
e seção prepared separada. Não somar as novas testemunhas ao catálogo022 ou
reclassificar resultados históricos. Native0 anterior R6 é histórico, não gate023.
Rerun somente por código novo/finding; falha de parser/coleta é `falha própria`,
não finding do produto e não motivo para repetir teste se os brutos bastarem.

### Quality planning / CodeRabbit Integration

Risco alto de interpretação falsa de lifecycle e de cobertura de isolamento;
revisão independente QA de segurança/driver/tipos é obrigatória. Nenhuma sessão
CodeRabbit, DevOps ou ferramenta remota está autorizada nesta preparação; não
inventar resultado CodeRabbit nem substituir provas SQL por revisão textual.
Architect só entra se houver decisão nova/delta de core realmente necessária.

## Parecer SM/PO e critério de parada

**PO GO para encaminhamento da story preparada**, não aprovação do produto e não
transição Ready. Gaps operacionais rastreados: coordenador vincular aceite/hash;
Dev validar APIs exatas e expected P08; documentação P07; QA executar matriz e
cleanup. Esses itens não são testes aprovados. Se a alternativa test-only exigir
novo selector/classifier/core, interromper e apresentar opção concreta antes de
implementar; freeze não se reabre por conveniência.

Parada desta missão: somente esta story gravada e hash reportado; nenhum outro
arquivo alterado pelo preparador. Parada futura: matriz P01–P08/T01 comprovada,
parecer QA independente e cleanup explícito, ou blocker com evidência e ownership.

## File List / registro desta preparação

Entrega final: esta story; `packages/tenancy/tests/support/pg-prepared-cases.ts`;
`packages/tenancy/tests/sql-executor.integration.ts`;
`packages/tenancy/tests/pg-prepared.types.ts`;
`docs/qa/023-pg-prepared-statements-review.md`;
`docs/implementation/023-pg-prepared-delivery.md`; nota em `README.md` e índice
`docs/stories/README.md`; registro do coordenador em `.aiox/integrated-execution.json`.
Brutos locais ignorados em `docs/qa/evidence/023-pg-prepared/r1/`.

- `docs/stories/023-pg-prepared-statements.md` — único arquivo criado nesta missão.
- Execução SM/PO única: motivo novo, preparar contrato X02-01 após autorização
  posterior ALL-01; leituras/git readonly e patch documental, sem rerun de provas.
- Memória consultada: **sim, pelo coordenador e resumida no despacho**; reutilizado
  fechamento022/R6, freeze sem drift, retenção SQL/HTTP R5/B3 e composição018/019.
  Sem consulta MCP adicional ou alteração de escopo de sessão pelo subagente.
- Documentação reutilizada: pg8.23.1 alvo (queries rolling), Drizzle1.0.0-rc.5 alvo
  (perf-queries rolling), PostgreSQL18 DEALLOCATE; não equivale a validação runtime.

## Dev Agent Record — expected fixado antes do código

- Leitura física: `node_modules/{pg,@types/pg}/package.json` 8.23.1,
  `node_modules/drizzle-orm/package.json` 1.0.0-rc.5 e
  `node_modules/typescript/package.json` 7.0.2. Sem execução de dependências.
- P08 expected: após DEALLOCATE nominal confirmado no catálogo da mesma sessão,
  repetir nome/texto causa `DrizzleQueryError` com `DatabaseError` cause e
  SQLSTATE **26000**. O executor descarta a conexão; a próxima transação deve
  preparar explicitamente o mesmo nome/texto em outro client/PID. Divergência é
  finding QA, não motivo para mudar o expected.
- Base da previsão: `node_modules/pg/lib/query.js:185–234` (`hasBeenParsed`,
  Parse condicional e Bind); `node_modules/drizzle-orm/node-postgres/session.js:40–50`
  (name/text passados ao client sem retry); `pg-core/async/session.js:41–50`
  (fillPlaceholders e cause preservada); `pg-core/async/session.d.ts:23`
  aceita `Record<string, unknown>`. Nenhum teste lerá ou alterará bookkeeping privado.
- Documentação grounded-docs reutilizada do despacho: queries node-postgres,
  Drizzle perf-queries, PostgreSQL18 DEALLOCATE e DISCARD. PLANS não remove nomes.
- Memória consultada: sim, resumo delegado do coordenador (022/R6 e freeze,
  SQL/HTTP R5/B3 retidos). Sem replay ou consulta MCP de outro projeto.

### Implementação entregue para freeze QA (não é PASS)

- P01: A/B/A reconstruído dentro de cada lease, mesmo nome/SQL, catálogo da
  sessão, PID/client estáveis, GUC LOCAL e tentativa cruzada vazia.
- P02: quatro binds (`lo`, `hi`, `pick`, `pick`), comparados com
  `fillPlaceholders(getQuery().params, params)` público do pin; execuções
  distintas/repetidas e vazias sob A/B/A, SQL constante e catálogo/GUC/PID.
- P03: missing/spoof com códigos específicos e acquire/callback zero; barreira
  causal no authorizer aguardado, depois execução preparada autorizada.
- P04: prepared, INSERT temporário923 e divisão por zero22012; oracleRls confirma
  dataset original; release(true)/remove/end, ausência do backend e replacement.
- P05: commit pelo executor e rollback SQL direto saudável, mesmo client/PID,
  GUC ausente depois e prepared sob B. Não chama descarte de healthy reuse.
- P06: checkout owned e release(true) em finally; remove/end, backend antigo
  ausente, catálogo vazio e reprepare do mesmo nome/SQL em novo client/PID.
- P07: DISCARD PLANS real mantém nome/SQL e PID; próximo tenant continua isolado.
  Contadores públicos de catálogo são registrados, sem alegar replan contado.
- P08: DEALLOCATE nominal real, remoção confirmada, expected26000 imutável,
  causa nativa, descarte e reprepare explícito após replacement.
- T01: resultado exato `{ id: number }[]`, negativo number→string e assinatura
  RC.5 `Record<string, unknown> | undefined`; params ausentes/tipo errado são
  aceitos estaticamente pela dependência, sem falsa promessa de rejeição.
- AC10: catálogo literal P01–P08 com comparação de frequência dentro da closure
  por perfil; oracle segregado antes/depois, leases equilibrados e listeners
  removidos em finally. Ausência do PID usa o pool runtime **existente e separado**
  `context.pool`/`pg_stat_activity` (mesma role); integridade usa oracleRls
  privilegiado existente. Cleanup final de pool/container/network/scratch continua
  obrigatório no harness original, ligado no relatório por `counts`/`result`.
- API local adicional conferida por leitura: `@types/pg/index.d.ts:184–243,321`
  (Pool/options/events/connect/release), `drizzle-orm/pg-core/async/select.d.ts:30–31`,
  `pg-core/session.d.ts:15–16` e `session.js:12–14` (getQuery),
  `drizzle-orm/index.d.ts:11,22` (export fillPlaceholders),
  `packages/tenancy/tsconfig.json:9` (inclusão do T01 no pipeline vigente).
- Execução Dev única: leituras, git readonly, patches e conferência estática;
  `git diff --check` dos paths tracked sem saída. Nenhum compiler/lint/typecheck/
  test/build/SQL/probe/install/docker executado. Nenhum resultado QA fabricado.
- Runtime do produto,21 fontes congeladas, scripts, schemas, manifests, locks e
  configs não alterados nesta autoria; WIP preexistente preservado. Evidência nova
  somente em `pgPreparedEvidence`, sem IDs novos no corpus022/classifier, sem
  mudar `complete:false`/`fullG4Approved:false`. Nenhum recurso criado.
- Limites: prova source-only pg direto; QA deve executar catálogo24 (8×3), T01 e
  cleanup. Sem suporte instalado/geral, pooler, postgres.js, retry/eviction ou
  nova API. Nenhum blocker de allowlist identificado por leitura; execução não
  validada. Status e ACs de produto permanecem sob responsabilidade externa.

### File List — autoria Dev023

- `packages/tenancy/tests/support/pg-prepared-cases.ts` — helper novo test-only.
- `packages/tenancy/tests/sql-executor.integration.ts` — import/tipo, recipiente de
  evidência, chamada awaited na lane max1 existente e propriedade no relatório.
- `packages/tenancy/tests/pg-prepared.types.ts` — T01 compile-only novo.
- `docs/stories/023-pg-prepared-statements.md` — registro Dev/checklist/File List.
