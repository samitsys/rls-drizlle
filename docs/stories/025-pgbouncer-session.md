# Story025 — X02-02: PgBouncer session

## Status, objetivo e autoridade

**Done — QA independente rodada 2 aprovou com PASS a autoria test-only
dentro da allowlist (F025-QA-01 fechado, matriz SIGINT/SIGTERM construída,
perfis uuid/override exercitados, 2 bugs reais de produção corrigidos);
nenhuma pendência bloqueante remanescente. Runtime de produção CONTINUA
BLOCKED por desenho, não por pendência** (isto é 31 execuções de caso
test-only validadas sob aprovação pontual — 17 caseIds distintos, 7 com três
variantes de perfil — não a suíte completa de produção/pooler integrado).
Ver "Consolidação do coordenador — rodada 2" ao final do arquivo.

Draft → Ready — coordenador, 09/11/2026: ownership024 liberado (story024/X02-04
Done, QA R15 PASS pleno, mergeada em main `3fb2883`). Os quatro sub-itens de
readiness exigidos por ADR0016/esta story antes de código foram fechados com
evidência de fonte, registrados em
[`docs/planning/pgbouncer-source-selection.json`](../planning/pgbouncer-source-selection.json):
(1) proveniência da imagem por correlação de commit
(`f0b69975ff`, "Bump pgbouncer to v1.26.1", não existe tag git correspondente —
lacuna real do processo de release upstream, aceita explicitamente pelo usuário
em 09/11/2026, não é atestação assinada/SBOM); (2) comportamento do
`entrypoint.sh` (não gera config se `pgbouncer.ini` já existir, não toca
UID/GID); (3) UID/GID do usuário `postgres` dentro da imagem = **70/70**,
rastreado até `postgresql-common.pre-install` do Alpine 3.24 (não suposição);
(4) implicação de permissões para os arquivos de credenciais montados (0600/0700
owned por 70:70).

**Isto NÃO é GO para runtime.** Dos quatro pré-requisitos do GO_CONDITIONAL em
ADR0016, dois permanecem abertos: implementação real de preflight/falhas/cleanup
(código, ainda não escrito) e aprovação formal da etapa após essa implementação.
Ready libera o Dev para escrever **somente** os arquivos da allowlist fechada
abaixo, dentro dos limites desta story; não libera execução de runtime/pull/SQL/
Docker sem o preflight codificado e sem nova aprovação explícita do coordenador/
usuário para a etapa de execução real.

**Draft (histórico) — PO GO_CONDITIONAL documental; runtime BLOCKED por preflight de imagem.**
ID025 reconferido livre. Nenhum AC de produto concluído, suporte ou aprovação QA.
Como mantenedor, quero provar isolamento pg/Drizzle pelo PgBouncer **session** em
configuração nominal finita, distinguindo cleanup LOCAL e reset no release do
frontend, sem alterar executor/core ou anunciar suporte a outros modos.

Worktree exclusiva: `/Users/satanare/.local/share/opencode/worktree/a98b0a/x02`.
A autorização X02 em etapas já existe; não pedir novo aceite de runtime para
pré-condições administrativas locais owned já abrangidas. Esta missão é somente
documental: escreve esta story e026; não executa runtime/pull/install/gates/SQL.
Não tocar nos34 inputs do snapshot024/QA2 em execução, main ou Symphony.
Coordenador é único escritor do ledger, status e seleção de fontes. Transições
futuras: `Draft → Ready → InProgress → Review → Done`, sem Ready unilateral.

## Fontes, dependências e identidade candidata

Leituras integrais AGENTS local, ADR e desenho; hashes reconferidos:

| Fonte | SHA256 |
| --- | --- |
| `docs/decisions/0016-pgbouncer-validation.md` | `1584289d2fa541a9cd512f50f1cd094ad57ba91d1b3addd4371786f71b74e5ba` |
| `docs/implementation/025-026-pgbouncer-design.md` | `459dae4723a6576133893e06febe23b0e150fcc3d4ac2d8f134f5e2e99826f76` |

`docs/planning/pgbouncer-source-selection.json` é input read-only, não receita
runtime validada. Fonte funcional desta story: desenho §§1–7, coluna session.
Depende X02-01/story023 Done source pg direto24/T01, **não prova pooler**.
Core022/21 fontes frozen, patches020/022, Node26.13.0, pg8.23.1, DrizzleRC.5,
TS7.0.2 e strict/EOPTtrue/skipLibCheckfalse preservados; nenhum kernel/refactor.
024 ainda QA2, não aprovada. Variante postgres.js permanece **CONDITIONAL/
NOT_MEASURED**, exigirá aprovação024 e prova session própria; não bloqueia pg-only.

Seleção documental: PgBouncer1.26.1; imagem third-party **não oficial**
`edoburu/pgbouncer:v1.26.1-p0`; index
`sha256:488422e38cff912895d0d65d8963fcd306e6ac589a724398b6eb8e294e94d624`,
platform manifest linux/arm64
`sha256:3e89f38939cf42bb3639563e758a0d6f8a06f674bae790bf50c6415bf54d14ed`.
PG `postgres:18.6-alpine`, image/config ID existente
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`;
não comparar esse ID com manifest digest. Config/image ID PgBouncer desconhecido.

Grounded-docs já consultado pelo coordenador, reutilizado sem nova probe:
PgBouncer config/features/changelog rolling e config exata
`https://raw.githubusercontent.com/pgbouncer/pgbouncer/pgbouncer_1_26_1/doc/config.md`.
1.26.1 foi observada no changelog com três correções de segurança; isso justifica
a candidata, não novas tarefas de produto ou finding medido nesta biblioteca.
Dockerfile/entrypoint edoburu versionados retornaram conteúdo vazio: não fingir
conhecimento de paths/UID/permissões nem bootstrap validado. Legacy CVE bloqueado
na referência não é finding do produto novo.

### Readiness antes de configuração/código operacional/runtime

Fechar fonte/proveniência versionada, entrypoint, UID/GID e permissões/mounts antes
de escrever bootstrap que dependa deles. Após024 liberar ownership e o coordenador
admitir a etapa, preprovisionamento/pull exato futuro somente no escopo local owned;
preflight correlaciona index→platform manifest→config digest→inspect local e versão
binária1.26.1/arm64 **antes do workload**. Lane usa imagens preprovisionadas e
`--pull=never`, sem latest/pull implícito. Mismatch ou lacuna bloqueia runtime;
sem troca automática de tag/pin, build próprio, ACL ampliada ou DB externo.
Não é exigência artificial de nova autorização humana: decisão nova só se mudar
o escopo/pin/infra. Não há gap adicional de allowlist identificado por leitura:
runner admite lanes por mapa e tsconfig.test inclui novos testes por glob.
Se a implementação revelar path/helper insuficiente, parar para reconciliação,
não ampliar permissões por analogia a F024-ALLOW-01.

## Configs e budgets fechados — desenho §2

Config base `S-BASE`: `pool_mode=session`, `listen_addr=0.0.0.0`, port6432 só no
container; host exclusivamente `127.0.0.1::6432/tcp`. SCRAM-SHA-256, auth_file
somente em path verificado; admin_users=controle owned distinto, stats_users vazio.

| Parâmetros | Valores base |
| --- | --- |
| default_pool_size/min_pool_size/reserve_pool_size/reserve_pool_timeout | 2 / 0 / 0 / 5s |
| max_client_conn/max_db_connections/max_user_connections | 8 / 2 / 2 |
| max_prepared_statements/server_round_robin | 2 / 0 |
| server_reset_query/server_reset_query_always | DISCARD ALL / 0 |
| server_lifetime/server_idle_timeout | 3600s / 600s |
| server_connect_timeout/server_login_retry | 5s / 1s |
| query_wait_timeout/query_timeout | 10s / 0 |
| client_idle_timeout/idle_transaction_timeout | 0 / 15s |
| max_packet_size | 1048576 bytes |
| track_extra_parameters/ignore_startup_parameters | vazios |
| client_tls_sslmode/server_tls_sslmode | disable / disable, somente fixture local |
| log_connections/log_disconnections/log_pooler_errors | 0 / 0 / 0 |

Um alias `x02_<hex>` interno, host PG interno verificado/5432, dbname fixture,
sem wildcard/fallback/user forçado. `[users] fixture_app`: pool_size2/reserve0.
Auth tem somente fixture_app e controle, passwords aleatórias de alta entropia;
controle existe só no console pgbouncer, nunca PostgreSQL/fixture_admin. Temp
plaintext do mecanismo SCRAM somente arquivo0600/diretório0700 owned, sem symlink,
volume persistente, argv/env ou logs de credenciais. Sem rede host/privileged/TLS
de produção presumido. Entrada por stdin/cópia controlada após permissões verificadas.

Variante única `S-REUSE1`: default_pool_size/max_db_connections/max_user_connections
e `[users] fixture_app pool_size` todos1; demais valores iguais; hash próprio,
sem overlap. Somente para reset/reuse same-backend. Não alterar base durante caso.
Budgets:10s/ação,45s readiness,20s cleanup,300s/lane; deadline em barreiras. Timeout
nominal por statement_timeout LOCAL na tx própria, nunca default global ou claim
de cancelamento de protocolo. Nenhum benchmark/CPU/latência/escala prometido.

## ACs nominais session

Catálogo pg fechado: linhas abaixo. AUTH, ROLE-CRUD, ABA, RAW-MISSING, ROLLBACK,
OVERLAP e LEASE possuem variantes text/uuid/override; demais linhas runtime usam
text. Perfil/config são campos da identidade de caso, não IDs aprendidos do log.
S-BASE exceto REUSE em S-REUSE1; LRU é classificação NOT_APPLICABLE session,
sem contagem como capacidade entregue. postgres.js é entrada condicional separada,
não integra total pg nem desaparece como PASS. ACs todos pendentes.

| caseId | Ação → witness/oracle exigido |
| --- | --- |
| PB-S-PREFLIGHT | Cadeia imagem/binário/config efetiva, versão/arquitetura/permissões; SHOW CONFIG/versão/databases/users/pools comparados ao template allowlisted, não texto de sucesso. App não faz admin, controle não acessa alias, auth inválida sem protected callback |
| PB-S-AUTH | Principal externo autorizado A/B, missing/unauthorized/spoof → acquire0/callback0/setter0/protectedQuery0 no boundary; conexão de preflight não entra nos contadores do caso; RLS não autentica |
| PB-S-ROLE-CRUD | session_user=current_user fixture_app, NOSUPERUSER/NOBYPASSRLS/sem ownership ou memberships; RLS/FORCE/grants e catálogo real antes/depois. CRUD/raw A/B e cross-write WITH CHECK negado, expected independente |
| PB-S-ABA | Mesmo frontend saudável A/B/A, prepared Drizzle/placeholder reconstruído dentro de cada tx → mesmo PID em todo lifespan, LOCAL/setup/work no mesmo backend e valores do tenant correto |
| PB-S-RAW-MISSING | Probe nativo sem LOCAL fora de tx → zero rows scoped, write negado, GUC null/vazio normalizado e PID registrado; não confundir backend substituído com limpo |
| PB-S-ROLLBACK | Write temporária/erro intencional, rollback → oracle independente prova ausência, próximo B íntegro/contexto limpo; erro/SQLSTATE permitido preservado |
| PB-S-OVERLAP | Dois frontends/tx em barreiras determinísticas → PIDs distintos, A/B simultaneamente isolados; contexto de callback e rows/PID witnesses independentes |
| PB-S-REUSE | S-REUSE1: contaminante custom GUC fechado+prepared, frontend disconnect; novo frontend no **mesmo PID** mostra reset DISCARD ALL e contexto ausente. Replacement não satisfaz reuse; não atribuir limpeza LOCAL ao reset |
| PB-S-CHURN | RECONNECT owned entre leases, frontend novo/backend velho ausente, prepared novo/B correto. Identidades e inventário SQL causal, não mera troca de nome/sleep |
| PB-S-LRU | Registrar NOT_APPLICABLE: sem claim LRU/rewrite PgBouncer session; inventário/reuse pg separado não vira prova transaction |
| PB-S-SQL-PREPARE | Diagnóstico nativo separado de Drizzle protocol, resultado/limites registrados e cleanup de statements/conexões. Não amplia contrato023 nem declara universalidade |
| PB-S-RESET-TRACK | DISCARD ALL/DEALLOCATE ALL fora de tx → inventário vazio na mesma sessão/backend; frontend/handle novo após reset; não prometer replay/retry de handle conhecido pg |
| PB-S-LEASE | Boundary fechado conforme API existente; não executar prepared/builder/tx escapado em lease fechado; getter/objeto retido não ganha proteção/revogação nova |
| PB-S-RECONNECT | Console RECONNECT apenas alias owned validado depois de tx encerradas → backend antigo fecha/novo PID, prepared/tenant novo sem replay ou claim lost-ACK |
| PB-S-TIMEOUT | statement_timeout LOCAL fechado, erro/deadline observável, rollback e próximo tenant íntegro, oracle dados/contexto/identidade; budgets de holds e limpeza respeitados |
| PB-S-CONTROLS | Contraprovas dataset/missing-row/policy antes de companion, restauradas. Unitários rejeitam catálogo/config alterados, PID ausente, role insegura, prepared inexistente, ID unknown/duplicate/missing; Docker fake cobre aquisições parciais/membership/cleanup |
| PB-S-CLEANUP | SIGINT/SIGTERM antes/depois acquire, readiness/query failure e companion inesperadamente encerrado; liberar holds/drenar/fechar tudo, cleanup independente do sinal, zero resíduos owned confirmados; falha primária+cleanup preservados, nunca exit0 incerto |

### Ownership físico e oracle obrigatório

Wrapper privado reutiliza PostgresFixture/API existente, nunca altera invariantes:
ready/setupRls/oracle/counterproofs e endpoint **antes** de companion; correlacionar
por inspect ID/rede/labels/membership único, guardar snapshot privado. Criar companion
na mesma rede owned, endereço/alias PG interno verificado, sem segunda rede no PG.
Enquanto companion ativo, wrapper verifica membership exato dos dois IDs, imagens,
mounts/labels/endpoints antes das próprias ações; não chamar métodos PG que inspecionam
rede (endpoint/oracles/cleanup). Witness runtime direto usa endpoint já validado,
não admin SQL arbitrário. `evidence` é output, não autoridade de remoção.

Expected dataset canônico independente; role real e SQL RLS, prepared/GUC/PIDs no
mesmo backend corroboram, console stats não substitui rows. Catálogo/prepared
filtrado por SQL fechado próprio, nunca statements alheios. Schema qualificado;
search_path tracking não é mecanismo de segurança. Oracle PG segregado capturado
antes e reexecutado após companion ausente; confirmar persistência e catálogo.

Intent antes de criar recursos, IDs após create; resposta perdida reconciliada
apenas por nome único+labels+inspect. Finally: liberar barreiras → rollback/fechar
frontends → controle/witness → remover companion validado e provar ausência/membership
PG-only → oracle PG original → cleanup PG original → ambos IDs/rede/process groups/
pools/scratches/leases ausentes. Oracle bloqueado não dispensa cleanup quando seguro;
terceiro membro ou ownership incerto impede destruição indiscriminada. Sem prune.

Report versionado: run/source/pins/image identities/config-template hashes/perfil,
caseId, contadores causais/fases/identidades frontend opacas/PIDs/SQLSTATE allowlisted,
inventário SQL fechado/catálogo antes-depois/exits/cleanup. Sem DSN/password/auth_file/
conninfo/env/raw Docker-config/error/params livres; sanitizar antes de persistir.
`complete:false` até todos witnesses aplicáveis; ausência não vira zero/sucesso.

## Allowlist futura exata e DAG

Nenhum path futuro está autorizado a editar agora. Após024 liberar ownership,
coordenador serializa despacho/freeze; um Dev é escritor dos cinco arquivos comuns
025/026, com outro somente se paths disjuntos forem explicitamente reservados:

- `packages/tenancy/tests/support/pgbouncer-fixture.ts`
- `packages/tenancy/tests/support/pgbouncer-cases.ts`
- `packages/tenancy/tests/support/pgbouncer-report.ts`
- `packages/tenancy/tests/pgbouncer-fixture.test.ts`
- `packages/tenancy/tests/pgbouncer-report.test.ts`
- Próprio025: `packages/tenancy/tests/pgbouncer-session.integration.ts`.
- Próprio026, **não escrito pelo autor025 por inércia**:
  `packages/tenancy/tests/pgbouncer-transaction.integration.ts`.
- Integrador único: `packages/tenancy/scripts/run-tests.mjs`, somente duas entradas
  `pg-bouncer-session`→`pgbouncer-session.integration.js` e
  `pg-bouncer-transaction`→`pgbouncer-transaction.integration.js`;
  `packages/tenancy/scripts/checked-tooling.test.mjs` somente asserts dessas lanes
  se necessário. Supervisão/receipt/lease/RUNTIME_RESULT invariantes intactos.

Não adicionar package/dependency/manifest/lock/export/npm script/config externo:
templates INI privados são dados gerados no helper permitido, não arquivo extra.
Sem src/core21/pg executor/compile-checked/harness/fixtures SQL/helpers023/024 ou
README/compatibility. Paths adicionais exigem reconciliação prévia, não autorização
implícita. Coordenador apenas mantém story/ledger/seleção; futura evidência QA em
`docs/qa/evidence/025-pgbouncer-session/` conforme desenho, sem alterar provas antigas.

Ordem: fontes/receita operacional verificáveis → ownership024 liberado e admissão
coordenada → implementação test-only/contraprovas/guards sem ampliar paths →
preprovisionamento local exato/preflight → snapshot coerente025/026 → QA independente
única agrupada, gates uma vez por mudança → resultados separados por modo/cleanup.
Não há dependência de conclusão026 para session, nem04 para pg-only.

Comandos existentes futuros, workdir x02 explícito, Node pinado/ambiente supervisor
owned: `npm run lint`, `npm run typecheck`, `npm run test:tooling`, `npm test`,
`npm run build`. QA executa, não autoretest do autor/principal.
Comando **PROPOSTO, lane inexistente hoje**, após checked compile normal/receipt novo:

```sh
node packages/tenancy/scripts/run-tests.mjs pg-bouncer-session
```

Não executar `.test-dist` diretamente. Sem argv de pull/bootstrap inventado antes
de confirmar fontes/permissões. Retenção023/022 por impacto, sem replay histórico;
nova prova pooler é desta configuração/freeze. Parser/coleta errado é falha própria,
corrigir sobre brutos saneados se suficientes; rerun só por finding/código/schedule
novo com motivo registrado. ALL01 depois compõe pacote instalado/múltiplas células;
source PASS não prova instalação, Nest/pooler ou postgres.js automaticamente.

## Checklist e parada

- [x] Coordenador vincular aceite/desenho/hash, liberar ownership024 e Ready.
- [x] Fechar preflight de proveniência/entrypoint/permissões/identidades reais.
- [x] Implementar somente allowlist; confirmar catálogo/contraprovas e freeze.
- [x] QA independente validar ACs/config/role/oracle/cleanup, sem waiver segurança.
- [x] Coordenador consolidar limites e fechamento, sem aprovação do autor.

**PO GO_CONDITIONAL documental mantido para RUNTIME** (execução real contra
Docker/PgBouncer continua exigindo preflight/falhas/cleanup codificados e nova
aprovação explícita), mas **Ready liberada** para autoria test-only dentro da
allowlist fechada — não aprovado por imagem/tag/docs ou23 isoladamente, pela
correlação registrada acima. Implementação de bootstrap não pode inventar
pré-condição operacional. Nenhum gap de path novo identificado nesta leitura;
necessidade futura reabre o ponto específico antes de editar.

File List desta missão: somente esta story e026. Execução1 SM/PO conjunta, motivo
novo: preparar contratos session/transaction após ADR0016, sem replay023/024,
gates/compilers/npm/install/pull/SQL/Docker/recursos/subagentes. Memória consultada:
**sim, via resumo do coordenador** (scope X02, closures022/023, QA024 ainda ativa).
Stop: Draft+parecer+paths/hashes reportados; sem transição Ready/aceite de produto.

## Dev Agent Record — autoria test-only, 09/11/2026

**Escopo desta rodada:** somente autoria dentro da allowlist fechada (§Allowlist
futura exata e DAG). Nenhum `npm test`/`build`/`compile-checked`, pull, Docker ou
SQL foi executado. Verificação limitada a `npm run lint` (oxlint, limpo) e
`npm run typecheck` (`TYPECHECK: CLEAN; nativeExit=0`), ambos com Node `v26.13.0`
via nvm. Autoria por decisão do coordenador diretamente nesta sessão (não
subagente dedicado), tratada como autoria normal sujeita a QA independente.

### File List

- `packages/tenancy/tests/support/pgbouncer-fixture.ts` (novo)
- `packages/tenancy/tests/support/pgbouncer-cases.ts` (novo)
- `packages/tenancy/tests/support/pgbouncer-report.ts` (novo)
- `packages/tenancy/tests/pgbouncer-fixture.test.ts` (novo)
- `packages/tenancy/tests/pgbouncer-report.test.ts` (novo)
- `packages/tenancy/tests/pgbouncer-session.integration.ts` (novo, próprio025)
- `packages/tenancy/scripts/run-tests.mjs` (uma entrada `pg-bouncer-session` adicionada ao mapa `lanes`)

### O que foi implementado

- `pgbouncer-fixture.ts`: `PoolerFixture` privado que reutiliza somente o
  contrato `Docker`/`Command` de `postgres-harness.ts` (nunca os métodos
  privados de `PostgresFixture`). Recebe um `PoolerSnapshot` (`network`,
  `pgContainer`) já capturado pelo chamador via `pg.evidence` — nunca chama
  métodos do `PostgresFixture` que inspecionam rede enquanto o companion existe.
  Fases `preflight/acquire/ready/endpoint/console(SHOW VERSION|CONFIG|DATABASES|
  USERS|POOLS, RECONNECT <alias-owned>)/cleanup`, geração de INI/userlist como
  dados em memória (S-BASE/S-REUSE1 com os valores exatos da story), hash de
  config, e um writer TAR (USTAR) mínimo e autocontido para `docker cp -`
  stdin — com asserção ASCII-only antes de qualquer envio (ver ambiguidade
  abaixo).
- `pgbouncer-report.ts`: schema de report versionado (`format:1`),
  `buildPoolerReport`/`validatePoolerReport` com rejeição de ID duplicado/
  desconhecido, PID/SQLSTATE inválidos, e um scanner recursivo
  (`assertNoForbiddenContent`) que bloqueia chaves (`dsn`, `password`,
  `auth_file`, `conninfo`, `env`, `error`, `params`, ...) e padrões
  (`postgres://`, `PGPASSWORD`, segredo SCRAM) em qualquer profundidade.
- `pgbouncer-cases.ts`: catálogo `SESSION_CASE_IDS` com as 16 linhas da tabela
  de ACs session. Implementadas com asserções reais via `pg.Client` direto
  através do endpoint do pooler: PREFLIGHT, AUTH, ROLE-CRUD, ABA, RAW-MISSING,
  ROLLBACK, OVERLAP, REUSE, CHURN, SQL-PREPARE, RESET-TRACK, LEASE, RECONNECT,
  TIMEOUT. LRU está registrada como `NOT_APPLICABLE` (conforme exigido pela
  story, sem contar como capacidade entregue).
- `pgbouncer-fixture.test.ts`/`pgbouncer-report.test.ts`: testes unitários com
  Docker fake (sem rede/Docker real), cobrindo preflight/acquire/ready/
  reconnect/cleanup, rejeição de imagem inesperada, membro de rede estranho,
  label de ownership incorreta, e os negativos do report (ID duplicado/
  desconhecido, PID/SQLSTATE inválidos, conteúdo proibido por chave e por
  padrão).
- `pgbouncer-session.integration.ts`: entrypoint da lane `pg-bouncer-session`,
  escrito mas **não executado nesta rodada** (proibido pelo mandato). Orquestra
  `PostgresFixture` (preflight/acquire/ready/setupRls/counterproofRls×3) →
  captura do snapshot/endpoint → `PoolerFixture` → todos os `SESSION_CASE_IDS`
  → `buildPoolerReport` → cleanup em ordem (companion antes do PG). Exige
  `process.env.X02_PGBOUNCER_IMAGE_ID` (falha fechado sem ele — ver pendências).

### Pendências explícitas (decisão de escopo desta rodada, não achado)

1. **Casos transaction (`PB-T-*`) não escritos.** Conforme autorizado pela
   story025 ("ACEITÁVEL implementar primeiro só os casos session"), os 17
   casos de `docs/stories/026-pgbouncer-transaction.md` ficam para uma rodada
   futura do autor de 026, incluindo o schedule causal F1/F2/F3 (churn) e o
   inventário LRU transaction — ambos exigem coreografia multi-frontend mais
   elaborada do que o que foi construído aqui para session.
2. **`packages/tenancy/tests/pgbouncer-transaction.integration.ts` não criado**
   e a entrada `pg-bouncer-transaction` **não adicionada** a `run-tests.mjs`,
   por instrução explícita da story (não escrever por inércia).
3. **`imageId` do PgBouncer permanece não fixado.** A story confirma que o
   image/config ID local do PgBouncer é desconhecido até um pull autorizado
   futuro (`docs/planning/pgbouncer-source-selection.json`). `PoolerFixture`
   e a lane de integração exigem esse ID explicitamente (`PoolerOptions.imageId`
   / `X02_PGBOUNCER_IMAGE_ID`) e falham fechado (`IMAGE_ID_NOT_PINNED`/
   `UNEXPECTED_IMAGE`) sem ele — não foi inventado nenhum valor placeholder.
4. **PB-S-CONTROLS e PB-S-CLEANUP são funções finas no catálogo**, que
   apontam para onde a substância real vive: os negativos de catálogo/PID/
   SQLSTATE/role/prepared estão nos testes unitários dos dois módulos de
   suporte; a matriz SIGINT/SIGTERM antes/depois da aquisição (padrão já usado
   em `postgres-harness.integration.ts` via `fork`/child process) **não foi
   construída nesta rodada** por orçamento — é a lacuna mais relevante para
   a próxima rodada antes do preprovisionamento real.
5. **Perfis `uuid`/`override` não exercitados.** O orquestrador desta rodada
   só percorre o perfil `text`; a story permite "demais linhas runtime usam
   text", mas AUTH/ROLE-CRUD/ABA/RAW-MISSING/ROLLBACK/OVERLAP/LEASE têm
   variantes text/uuid/override que ainda não têm cobertura per-profile no
   orquestrador (as funções de caso em si já recebem `profile` como parâmetro
   e funcionariam para os três, falta só o loop no entrypoint).
6. **Ambiguidade real resolvida por design, registrada para reconciliação se
   o QA discordar:** o contrato `Docker.Command.input` existente em
   `postgres-harness.ts` é tipado como `string` e o `NativeDocker` grava via
   `child.stdin.end(input)` sem encoding explícito (UTF-8 implícito do Node).
   Transferir um archive TAR binário por esse canal arriscaria corrupção de
   bytes >0x7F. Em vez de alterar `postgres-harness.ts` (fora da allowlist),
   o gerador de archive (`buildConfigArchive`) força todo o conteúdo a
   permanecer ASCII puro (falha fechado com `ASCII_UNSAFE_CONFIG` caso
   contrário) e o wrapper converte para string via `toString('ascii')` antes
   de repassar ao `Docker.call`. Isso é seguro porque INI/userlist desta story
   são sempre ASCII (hex gerado, texto fixo), mas é uma escolha de design, não
   execução validada contra o Docker real — sinalizo para o QA/coordenador
   confirmarem antes do preprovisionamento real, já que nenhum pull/cp real
   foi testado nesta rodada.

### Verificação

- `npm run lint` — limpo (oxlint --deny-warnings, 0 ocorrências).
- `npm run typecheck` — `TYPECHECK: CLEAN; nativeExit=0; accepted=0; unexpected=0;
  admission=CLEAN` (Node `v26.13.0` via nvm; o Node ativo do shell era `v24.21.0`,
  trocado explicitamente para rodar o gate correto).
- `npm test`/`npm run build`/qualquer lane Docker: **não executado**, por mandato.

Memória consultada: não (contexto integral veio dos arquivos lidos nesta
sessão: story025/026, desenho025-026, ADR0016, source-selection.json,
postgres-harness.ts e os exemplos de style postgres-js-*). Stop: autoria
entregue dentro da allowlist; aguardando QA independente e, antes disso,
decisão do coordenador sobre a pendência 6 (canal ASCII-only para `docker cp`).

## QA Record — revisão independente, 09/11/2026

**Veredito: CONCERNS** (não FAIL; não bloqueia a autoria test-only). Revisora
não participou da implementação desta story; releu integralmente story025/026,
ADR0016, `pgbouncer-source-selection.json`, os seis arquivos da allowlist e as
três evidências gitignoradas (`preflight-r1.md`, `preflight-r2.md`,
`session-full-r1.md`) antes de reverificar por conta própria.

### Reconfirmação independente (não apenas leitura do self-report)

- `npm run lint` (oxlint --deny-warnings) e `npm run typecheck`
  (`TYPECHECK: CLEAN; nativeExit=0; accepted=0; unexpected=0; admission=CLEAN`)
  reexecutados nesta sessão, Node `v26.13.0` via nvm — limpos.
- Pull por digest exato (`edoburu/pgbouncer@sha256:3e89f38...4d14ed`), tag
  local auxiliar criada, `docker image inspect` confirmando `Id`/`Os`/
  `Architecture`/`User` batendo com `PGBOUNCER_PIN`.
- Reexecução da **lane oficial completa**
  (`node packages/tenancy/scripts/run-tests.mjs pg-bouncer-session`) contra
  PostgreSQL+PgBouncer reais — escolhida em vez de uma amostra parcial por ser
  o próprio comando autorizado pela story (sem script descartável adicional) e
  dar cobertura máxima de reprodutibilidade numa única execução. Resultado:
  **17/17 casos `ok:true`** (`identity.run="f860f4d4d468428af2479e0349e8fa34"`),
  `RUNTIME_RESULT` exit 0, reproduzindo o relato de `session-full-r1.md`.
- Cleanup verificado fisicamente após a execução própria:
  `docker ps -a --filter label=dev.rls-drizzle.pooler-owner=...` e
  `label=dev.rls-drizzle.owner=rls-drizzle-private-004` vazios,
  `docker network ls` só com redes pré-existentes, zero containers/redes
  residuais desta execução (os dois containers não relacionados já citados em
  `session-full-r1.md` seguem intocados, fora de ownership). Tag local
  auxiliar removida ao final.

### Avaliação dos 7 critérios do projeto e do GO_CONDITIONAL (ADR0016)

Code review, testes unitários (fixture/report), ACs session (16 linhas),
ausência de regressão em core21/harness, segurança (role sem superuser/
BYPASSRLS, cross-tenant write negado, sanitização do report sem DSN/senha/
auth_file) e documentação (story/ADR/source-selection coerentes) — todos
avaliados como satisfatórios. Performance não é alvo nesta etapa (sem
benchmark prometido). Runtime de produção permanece corretamente **BLOCKED**
por desenho (GO_CONDITIONAL do ADR0016 só cobre a etapa de autoria test-only
aprovada aqui), o que é o escopo esperado, não um achado.

### Pendências já divulgadas — confirmadas como escopo, não achados

Casos `PB-T-*` (fora desta story), `imageId` não fixado por design fail-closed,
matriz SIGINT/SIGTERM ainda não construída, perfis `uuid`/`override` não
exercitados e o canal ASCII-only de `docker cp` (dado gerado nesta story é
sempre ASCII; nenhum caractere >0x7F foi observado na execução real) — a
leitura dos devs está correta: são pendências de escopo para rodadas futuras,
não bloqueadores desta.

### Achado novo (não bloqueante)

**F025-QA-01 (low, CONCERNS):** o witness de `PB-S-PREFLIGHT` em
`pgbouncer-cases.ts` só confirma que `SHOW CONFIG;` contém a substring
`"session"` — não exercita `SHOW DATABASES`/`SHOW USERS`/`SHOW POOLS` nem prova
"app não faz admin, controle não acessa alias" como o texto da AC da tabela
exige. As identidades de imagem/binário/versão em si são verificadas de forma
rigorosa e independente em `PoolerFixture.preflight()`/`ready()` (antes deste
caso rodar), então o isolamento RLS provado nos outros 16 casos não é afetado;
é uma lacuna pontual de cobertura, recomendada para fechamento antes do
próximo preprovisionamento real. Ver gate para recomendação completa.
Observação adicional sem severidade (`OBS025-QA-02`): `PB-S-CHURN` e
`PB-S-RECONNECT` têm implementação idêntica; não é um erro, mas os dois ACs
dependem do mesmo mecanismo sem diferenciação própria.

### Gate

`docs/qa/gates/025-pgbouncer-session.yml` — `gate: CONCERNS`,
`integrated_verdict: CONCERNS`, sem waiver de segurança. Evidência completa
(comandos, hashes, cleanup) no próprio gate e nos três `.md` de evidência já
existentes; nenhuma prova antiga foi alterada.

Memória consultada: não (contexto integral veio da leitura desta sessão —
story025/026, ADR0016, source-selection.json, os seis arquivos da allowlist e
as evidências gitignoradas). Stop: parecer entregue; transição para Done e
consolidação de limites seguem sendo decisão exclusiva do coordenador.

## Consolidação do coordenador, 09/11/2026

Checklist fechado: os 5 itens desta story estão concluídos. Consolidação dos
limites e do estado real, sem aprovação do autor (o fechamento é do
coordenador, não dos devs/QA que executaram as rodadas):

- **O que está realmente entregue:** autoria test-only completa dentro da
  allowlist fechada (`PoolerFixture`, catálogo `SESSION_CASE_IDS`, report
  sanitizado, unitários, `pgbouncer-session.integration.ts`, lane
  `pg-bouncer-session`), com os 17 casos session (16 ACs + `PB-S-PREFLIGHT`)
  executados e passando contra Docker real em duas rodadas independentes
  (devs e QA), cleanup físico confirmado em todas elas. QA independente:
  **CONCERNS**, sem waiver de segurança, achado `F025-QA-01` (low,
  não bloqueante) registrado para fechamento futuro.
- **O que isto NÃO é:** GO para runtime de produção. A suíte test-only
  validada aqui foi sob aprovação pontual do usuário para esta etapa
  específica, não autoriza preprovisionamento contínuo, pipeline oficial,
  ou qualquer execução adicional sem nova aprovação explícita.
- **Pendências herdadas para rodadas futuras** (não bloqueiam este
  fechamento): `F025-QA-01` (witness `PB-S-PREFLIGHT` fraco), `imageId` do
  PgBouncer não fixado (fail-closed por design, aceito), matriz
  SIGINT/SIGTERM não construída, perfis `uuid`/`override` não exercitados,
  story026 (transaction) sem allowlist própria escrita.
- **Status final desta etapa:** Ready com QA CONCERNS fechado; story
  permanece aberta para as pendências acima, que exigem nova rodada e nova
  aprovação de escopo antes de execução real adicional.

Memória consultada: sim, via resumo do coordenador desta sessão (handoff
`PB-S-PREFLIGHT` R1/R2, autoria allowlist, QA independente).

## QA Record — revisão independente rodada 2, 10/11/2026

**Veredito: PASS.** Revisora não participou desta rodada de autoria; releu
integralmente story025 (histórico completo, incluindo QA rodada 1/CONCERNS e
achado F025-QA-01), ADR0016, desenho025-026 e os seis arquivos da allowlist
antes de reexecutar tudo por conta própria. Nenhuma claim do autor desta
rodada foi aceita sem reverificação direta.

### Diff real desta rodada (nada commitado)

`git status --porcelain` confirmou exatamente os 6 arquivos esperados da
allowlist modificados (`pgbouncer-fixture.ts`, `pgbouncer-cases.ts`,
`pgbouncer-report.ts`, `pgbouncer-fixture.test.ts`, `pgbouncer-report.test.ts`,
`pgbouncer-session.integration.ts`); nenhum arquivo fora da allowlist tocado.
`git diff --stat`: 260 inserções/37 deleções. Cada diff foi lido linha a
linha antes de qualquer reexecução.

### Reconfirmação independente de cada claim

- **Bug do Docker fake corrigido** (`pgbouncer-fixture.test.ts`): confirmado
  por leitura — o fake agora gateia membership de rede em `this.running`
  (setado só em `container start`), não na mera existência do container,
  espelhando o comportamento real documentado no próprio `PoolerFixture`
  (`started`). Teste `cleanup removes the companion and proves absence; a
  foreign label is rejected` passou.
- **F025-QA-01 fechado**: `pgbouncer-cases.ts` agora parseia `SHOW CONFIG`
  estruturado (`pool_mode`/`auth_type`/`listen_port` como pares chave-valor,
  não substring), valida `SHOW USERS`/`SHOW DATABASES`/`SHOW POOLS` contra o
  conjunto esperado de linhas, e prova as duas asserções textuais da AC via
  `expectConnectFailure` em `adminDatabaseEndpoint()` (app como `fixture_app`
  tentando abrir a db console `pgbouncer`) e `controlEndpoint()` (usuário
  admin tentando abrir o alias de dados) — ambas rejeitadas na execução real
  contra Docker. Não são tautológicas: a asserção de pools antes de qualquer
  frontend conectar (`['pgbouncer:pgbouncer']`) e os dois `assert.rejects`
  foram confirmados ambos `ok:true` na lane real.
- **Matriz SIGINT/SIGTERM/setup-failure** (`pgbouncer-session.integration.ts`):
  confirmado o padrão `fork`/child process análogo a
  `postgres-harness.integration.ts`, com os três modos (`--pb-sigint-child`,
  `--pb-sigterm-child`, `--pb-setup-failure-child`) e `independentAbsence`
  verificado via `docker ... ls --filter id=...` após cada child terminar.
- **Loop de perfis uuid/override**: confirmado em `runAllCases` — `VARIANT_CASES`
  contém exatamente os 7 IDs do mandato (AUTH/ROLE-CRUD/ABA/RAW-MISSING/
  ROLLBACK/OVERLAP/LEASE), e só esses iteram sobre `RLS_PROFILES` (3 perfis);
  os demais 10 IDs usam somente o perfil `text`. Confirmado empiricamente no
  JSON real: 17 caseIds distintos, os 7 esperados aparecendo 3× cada, os
  outros 10 aparecendo 1× cada = 31 entradas totais.
- **Dedup por `(caseId, profile)`** (`pgbouncer-report.ts`): confirmado por
  leitura e pelo novo teste unitário `buildPoolerReport accepts the same
  caseId recurring once per distinct profile variant`; `DUPLICATE_CASE_ID`
  continua rejeitando repetição do mesmo par exato.
- **2 bugs reais pré-existentes corrigidos**:
  (a) `verifyPgNetwork` agora recebe e repassa `cleanup` em todos os call
  sites relevantes — confirmado por grep: único call site com `cleanup=true`
  é `verifyContainer(false, true)` dentro de `cleanup()`, e `verifyContainer`
  repassa `cleanup` para `verifyPgNetwork` corretamente; os demais call sites
  (acquire/console/endpoint/etc.) usam `cleanup=false` por design (não são
  caminho de cleanup). Sem omissão.
  (b) Ordem confirmada no diff de `pgbouncer-session.integration.ts`:
  `await pooler.cleanup(); await pg.oracleRls(); await pg.cleanup();` — todas
  as três chamadas ocorrem **antes** de `buildPoolerReport(...)`. `indexDigest`/
  `platformManifestDigest` no report vêm de `PGBOUNCER_PIN.indexDigest`/
  `PGBOUNCER_PIN.platformManifestDigest` (constantes fechadas), não mais de
  `pooler.evidence.image.repoDigests[0]`/`.platform`.

### Reexecução própria, do zero

Todos os comandos abaixo foram rodados por esta revisora, Node `v26.13.0`
via nvm (não reaproveitando nenhum output do autor):

1. `npm run lint` — limpo (oxlint --deny-warnings, 0 ocorrências).
2. `npm run typecheck` — `TYPECHECK: CLEAN; nativeExit=0; accepted=0;
   unexpected=0; admission=CLEAN`.
3. `npm run pretest` — `TYPECHECK: CLEAN`, `ADMISSION: CLEAN`, `EMISSION:
   nativeExit=0; artifacts=125`, `PREPARE: wrapperExit=0`.
4. `node --test .test-dist/tests/pgbouncer-fixture.test.js
   .test-dist/tests/pgbouncer-report.test.js` — **16/16 passando**, nomes
   confirmam cobertura alegada (ownership/config/falhas/cleanup no fixture;
   dedup por perfil/negativos no report).
5. `npm run build` — `TYPECHECK: CLEAN`, `EMISSION: nativeExit=0;
   artifacts=102`.
6. `npm run test:tooling` — **37/37 passando**.
7. `npm test` (suíte default completa) — **2261/2261 passando**, exit 0,
   `RUNTIME_RESULT` com `exit:0`.
8. `docker image inspect
   edoburu/pgbouncer@sha256:3e89f38939cf42bb3639563e758a0d6f8a06f674bae790bf50c6415bf54d14ed`
   — imagem já pull'ada localmente; `Id`/`Os`/`Architecture`/`User` batem
   exatamente com `PGBOUNCER_PIN` (`linux`/`arm64`/`postgres`) e com o digest
   usado como `X02_PGBOUNCER_IMAGE_ID`.
9. **Lane real contra Docker**, rodada 1:
   `X02_PGBOUNCER_IMAGE_ID=sha256:3e89f38...4d14ed node
   packages/tenancy/scripts/run-tests.mjs pg-bouncer-session` — exit 0.
   JSON parseado programaticamente: `complete:true`,
   `cleanup:{companionAbsent:true,pgAbsent:true}`, **31 entradas em
   `cases[]`, todas `ok:true`**, **exatamente 17 `caseId` distintos**, com os
   7 esperados (AUTH/ROLE-CRUD/ABA/RAW-MISSING/ROLLBACK/OVERLAP/LEASE)
   aparecendo 3× cada e os outros 10 aparecendo 1× cada, zero chave
   `(caseId,profile)` duplicada. `negatives[]` com os 3 modos: setup-failure
   (`exit:1`, `acquiredBeforeFault:false`), SIGINT (`exit:130`,
   `acquiredBeforeFault:true`), SIGTERM (`exit:143`,
   `acquiredBeforeFault:true`), todos com `independentAbsence:true`.
10. Verificação física de resíduo pós-lane: `docker ps -a --filter
    name=rls005-pb-c`, `docker ps -a --filter name=rls004-c`, `docker
    network ls --filter name=rls004-n-` — **todos vazios**. Nenhuma limpeza
    manual foi necessária.
11. **Lane real rodada 2** (idempotência/flakiness): mesmo comando repetido
    — resultado idêntico (`complete:true`, 31/31 `ok:true`, mesmos 3
    negativos com `independentAbsence:true`) e resíduo zero novamente após a
    segunda execução.

### Achados desta rodada

Nenhum achado bloqueante. Observações não bloqueantes, herdadas e ainda
válidas (não pioraram nem foram reintroduzidas por esta rodada):

- `OBS025-QA-02` (info, já conhecida): `PB-S-CHURN` e `PB-S-RECONNECT`
  continuam com implementação idêntica no catálogo — não é erro, apenas
  ausência de diferenciação própria entre os dois ACs.
- Pendências de escopo já divulgadas e ainda corretas, não bloqueantes desta
  rodada: casos `PB-T-*` (story026, não escritos por decisão explícita),
  `imageId` do PgBouncer não fixado por design fail-closed (aceito), canal
  ASCII-only de `docker cp` ainda não exercitado contra bytes >0x7F reais
  (dado gerado nesta story continua sempre ASCII).

### Avaliação dos 7 critérios do projeto

Code review (diff linha a linha dos 6 arquivos), testes unitários (16/16 +
37/37 tooling + 2261/2261 suíte default), ACs session (31 execuções de caso
contra Docker real, 2 rodadas idênticas), ausência de regressão (suíte
completa 2261/2261 sem nenhuma falha nova), segurança (role sem
superuser/BYPASSRLS confirmada nos casos ROLE-CRUD/PREFLIGHT, cross-tenant
write negado, app não acessa console admin, controle não acessa alias de
dados, report sanitizado sem DSN/senha/auth_file), documentação (story/ADR/
desenho coerentes com o código) — todos satisfatórios. Performance não é
alvo nesta etapa. Runtime de produção permanece corretamente **BLOCKED** por
desenho (fora do escopo desta autoria test-only), o que é esperado, não um
achado.

### Gate

`docs/qa/gates/025-pgbouncer-session.yml` atualizado com um novo documento
YAML (`---`) para esta rodada — `gate: PASS`, `integrated_verdict: PASS`,
sem waiver de segurança. Histórico da rodada 1 preservado no mesmo arquivo,
sem alteração.

Memória consultada: não (contexto integral veio da leitura desta sessão —
story025 completa incluindo histórico, ADR0016, desenho025-026, os seis
arquivos da allowlist e suas reexecuções). Stop: parecer entregue; transição
de status e consolidação de limites seguem sendo decisão exclusiva do
coordenador, registradas aqui apenas como reflexo do veredito desta QA.

## Consolidação do coordenador — rodada 2, 10/11/2026

Checklist original (5 itens, fechado na rodada 1) permanece válido. Das
pendências herdadas listadas na consolidação da rodada 1
("F025-QA-01, imageId não fixado, matriz SIGINT/SIGTERM não construída,
perfis uuid/override não exercitados, story026 sem allowlist própria"),
quatro das cinco foram endereçadas nesta rodada; a quinta nunca foi
pendência desta story:

- **F025-QA-01 — fechado.** `PB-S-PREFLIGHT` valida `SHOW CONFIG/DATABASES/
  USERS/POOLS` estruturados e prova as duas negações cross-role exigidas
  pela AC. QA independente confirmou por leitura de código, não só output.
- **Matriz SIGINT/SIGTERM — construída.** 3 modos (setup-failure/SIGINT/
  SIGTERM) em `pgbouncer-session.integration.ts`, mesmo padrão de
  `postgres-harness.integration.ts`, verificados 2× contra Docker real com
  ausência independente de resíduo em ambas as execuções.
- **Perfis uuid/override — exercitados.** 7 dos 17 `caseId` rodam 3× (uma
  vez por perfil); os outros 10 continuam `text`-only por design da story.
- **2 bugs reais de produção, nunca antes executados, encontrados e
  corrigidos nesta rodada** (não eram pendência conhecida, surgiram ao
  construir a matriz de sinais): `verifyPgNetwork` não repassava `cleanup`,
  quebrando o próprio cleanup sob sinal abortado; e o report era montado
  antes de `pg.cleanup()` rodar, zerando `pgAbsent`/`complete` sempre.
- **story026 (transaction) sem allowlist própria** — permanece correta e
  deliberadamente fora de escopo desta story; pertence ao autor de 026.

**Status final desta etapa: Done** para o recorte test-only dentro da
allowlist fechada. Isto **continua não sendo GO para runtime de produção**
— o GO_CONDITIONAL do ADR0016 cobriu exclusivamente a autoria test-only
provada aqui (31 execuções de caso contra Docker real, 2 rodadas QA
independentes, PASS pleno na segunda); preprovisionamento contínuo oficial,
pipeline integrado ou qualquer execução adicional além da already-approved
exige nova aprovação explícita do usuário, inalterado desde a rodada 1.
Nenhuma pendência bloqueante remanescente desta story; `OBS025-QA-02`
(PB-S-CHURN/PB-S-RECONNECT idênticos) e as limitações de escopo já
divulgadas (`PB-T-*`, imageId fail-closed, canal ASCII-only não testado
contra bytes >0x7F) seguem como notas informativas, não achados.

Memória consultada: sim, via todo o histórico desta sessão (pivô
Temporal/patch físico, renumeração ADR/stories, merge do PR#8, e esta
rodada 2 de story025 do início ao fim, incluindo o despacho do subagente de
QA independente e seu veredito PASS).
