# Story026 — X02-03: PgBouncer transaction

## Status, objetivo e autoridade

**Done — QA independente PASS (autoria completa dos 18 casos `PB-T-*` +
execução real validada de forma independente, 10/11/2026, incluindo 25/25
execuções isoladas do CHURN sem falha). Nenhuma pendência bloqueante
remanescente. Runtime de produção CONTINUA BLOCKED por desenho, não por
pendência** (ver "QA Record — revisão independente" e "Consolidação do
coordenador" ao final).

Draft → Ready — coordenador, 09/11/2026: ownership024 liberado (story024/X02-04
Done, QA R15 PASS pleno, mergeada em main `3fb2883`). Mesmos quatro sub-itens de
readiness fechados documentados em Story025 e
[`docs/planning/pgbouncer-source-selection.json`](../planning/pgbouncer-source-selection.json)
(proveniência por correlação de commit `f0b69975ff`, aceita explicitamente pelo
usuário em 09/11/2026 — não é atestação assinada/SBOM; comportamento do
`entrypoint.sh`; UID/GID 70/70 do usuário `postgres`, rastreado até
`postgresql-common.pre-install` do Alpine3.24; implicação de permissões 0600/0700
para credenciais montadas). Aplicam-se igualmente aqui por compartilharem a
mesma imagem/fixture.

**Isto NÃO é GO para runtime.** Implementação real de preflight/falhas/cleanup
(código) e aprovação formal da etapa após essa implementação continuam abertas.
Ready libera o Dev **integrador único** (ver allowlist/DAG abaixo) para escrever
somente os arquivos fechados desta story e de025; não libera runtime/pull/SQL/
Docker sem o preflight codificado e nova aprovação explícita do coordenador/
usuário para execução real.

**Draft (histórico) — PO GO_CONDITIONAL documental; runtime BLOCKED por preflight de imagem.**
ID026 reconferido livre. Nenhum AC de produto concluído ou suporte/QA presumido.
Como mantenedor, quero provar transações tenant-aware pg/Drizzle através de
PgBouncer transaction, incluindo churn causal e prepared protocol-level/LRU,
para garantir vínculo BEGIN/LOCAL/work no mesmo backend sem alterar core/executor.

Worktree exclusiva `/Users/satanare/.local/share/opencode/worktree/a98b0a/x02`.
X02 em etapas já autorizado; pré-condições administrativas locais owned não
exigem pedir autorização humana redundante. Nesta preparação só se escrevem
stories025/026 novas: sem runtime/pull/npm/install/compilers/gates/SQL/recursos ou
subagentes. Snapshot024 QA2/34 inputs intocado; sem main/Symphony. Coordenador é
único escritor ledger/status/seleção de fontes; sequência futura
`Draft → Ready → InProgress → Review → Done`, nenhuma Ready unilateral.

## Fontes, dependências e preflight bloqueante

AGENTS local, ADR0016 e desenho025–026 lidos integralmente; hashes reconferidos:

| Fonte | SHA256 |
| --- | --- |
| `docs/decisions/0016-pgbouncer-validation.md` | `1584289d2fa541a9cd512f50f1cd094ad57ba91d1b3addd4371786f71b74e5ba` |
| `docs/implementation/025-026-pgbouncer-design.md` | `459dae4723a6576133893e06febe23b0e150fcc3d4ac2d8f134f5e2e99826f76` |

Fonte funcional: desenho §§1–7, coluna transaction e scheduling§4. Seleção
`docs/planning/pgbouncer-source-selection.json` somente leitura. Depende023/X02-01
Done pg source24/T01; isso não prova pooler. 025 não precisa encerrar para026:
ambas compartilham fixture/QA, mas resultados são independentes. 024 ainda QA2,
não aprovada: variantes postgres.js **CONDITIONAL/NOT_MEASURED** dependem04 aprovada
e prova transaction própria; não bloqueiam planejamento/lane pg nem herdam claims.
Core022/21 fontes frozen, pg executor, patches020/022 e pins Node26.13.0,
pg8.23.1, Drizzle1.0.0-rc.5, TypeScript7.0.2/flags rigorosos preservados.

Candidata PgBouncer1.26.1, third-party **não oficial**
`edoburu/pgbouncer:v1.26.1-p0`, index
`sha256:488422e38cff912895d0d65d8963fcd306e6ac589a724398b6eb8e294e94d624`,
linux/arm64 manifest
`sha256:3e89f38939cf42bb3639563e758a0d6f8a06f674bae790bf50c6415bf54d14ed`.
PG existente `postgres:18.6-alpine`, image/config ID
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.
Index/manifest/config/image ID são identidades distintas; PgBouncer local config
ID/binário/entrypoint/UID/GID/permissões ainda **não comprovados**.

Grounded-docs reutilizado da consulta do coordenador: PgBouncer config/features/
changelog rolling e
`https://raw.githubusercontent.com/pgbouncer/pgbouncer/pgbouncer_1_26_1/doc/config.md`.
1.26.1 observada e três security fixes justificam seleção, não teste do produto.
URLs versionadas da imagem edoburu vieram vazias; não inventar paths/bootstrap.
Legacy CVEs não são findings runtime desta biblioteca. Nenhuma nova consulta/probe.

Antes de código operacional dependente da imagem: fechar fontes/proveniência,
entrypoint/permissões e estratégia de config/auth verificáveis. Após024 liberar
ownership/coordenador admitir etapa, preprovisionar imagem exata local owned;
runtime preflight correlaciona index→platform manifest→config digest→inspect,
versão binária1.26.1/plataforma, receita/mounts antes de workload. Lane usa
`--pull=never`. Mismatch/lacuna bloqueia, sem latest, tag alternativa, ACL relaxada,
build próprio ou banco externo; mudança de escopo/pin exige decisão nova, não a
simples execução do preflight já autorizado. Readiness operacional não é PASS.

## Configuração transaction fechada

`T-BASE`: INI privado distinto, `pool_mode=transaction`, listen0.0.0.0:6432 só
container; host bind somente `127.0.0.1::6432/tcp`. SCRAM-SHA-256, auth_file path
verificado, admin_users=controle gerado, stats_users vazio.

| Parâmetros | Valores base |
| --- | --- |
| default_pool_size/min_pool_size/reserve_pool_size/reserve_pool_timeout | 2 / 0 / 0 / 5s |
| max_client_conn/max_db_connections/max_user_connections | 8 / 2 / 2 |
| max_prepared_statements/server_round_robin | 2 / 0 |
| server_reset_query/server_reset_query_always | DISCARD ALL / 0; não resetar normalmente por tx |
| server_lifetime/server_idle_timeout | 3600s / 600s |
| server_connect_timeout/server_login_retry | 5s / 1s |
| query_wait_timeout/query_timeout | 10s / 0 |
| client_idle_timeout/idle_transaction_timeout | 0 / 15s |
| max_packet_size | 1048576 bytes |
| track_extra_parameters/ignore_startup_parameters | vazios |
| client_tls_sslmode/server_tls_sslmode | disable / disable, somente fixture local |
| log_connections/log_disconnections/log_pooler_errors | 0 / 0 / 0 |

Um alias owned `x02_<hex>`/host interno verificado/5432/dbname fixture, sem
wildcard/fallback/user forçado. `[users] fixture_app pool_size2/reserve0`. Auth
somente fixture_app e controle com passwords aleatórias; controle só console
pgbouncer, não role PostgreSQL nem fixture_admin. Config/auth0600, dir0700 owned,
stdin/cópia controlada após confirmar UID/permissões; sem secrets argv/env/log,
symlink/volume persistente, rede host, privileged ou promessa TLS de produção.

Variante adicional nominal **`T-CAP0`**: somente max_prepared_statements0, INI/hash
próprio, counterproof unsupported. Não substituir base positiva nem declarar
prepared suportado por sucesso acidental. Não aplicar variante session reuse1
ao churn transaction. Release normal não depende de server_reset_query.
Budgets:10s/ação,45s readiness,20s cleanup,300s/lane; holds/barreiras com deadline,
sem sleep-oracle. Statement timeout nominal somente LOCAL na própria tx; não
cancelamento de protocolo/universal nem novo default. Sem promessa CPU/performance.

## ACs nominais transaction

Catálogo pg fechado abaixo. AUTH, ROLE-CRUD, ABA, RAW-MISSING, ROLLBACK, OVERLAP
e LEASE: text/uuid/override. Demais runtime: text. T-BASE exceto CAP0. Identidade
caseId+perfil+config; todas as variantes aplicáveis enumeradas antes do freeze,
sem catálogo aprendido de observações. postgres.js fica condicional separado, não
contado como PASS ou eliminado silenciosamente. Todos os ACs permanecem pendentes.

| caseId | Ação → witness/oracle exigido |
| --- | --- |
| PB-T-PREFLIGHT | Cadeia real imagem/binário/permissões/config; SHOW CONFIG/versão/databases/users/pools campos allowlisted coincidem template. App não admin, controle não acessa alias, auth inválida sem protected callback; SHOW CONFIG não prova RLS |
| PB-T-AUTH | Missing/unauthorized/spoof no boundary, principal externo validado → acquire0/callback0/setter0/protectedQuery0; separar conexões de preflight; RLS não autentica |
| PB-T-ROLE-CRUD | Role fixture_app efetiva sem superuser/BYPASSRLS/membership/ownership, RLS/FORCE/grants e catálogo íntegro; A/B CRUD/raw/cross-write WITH CHECK negado; BEGIN/setup LOCAL/work/commit no mesmo PID |
| PB-T-ABA | Mesmo frontend A/B/A e prepared/placeholder dentro de cada lease → PID estável por tx, tenant/rows corretos; entre tx PID pode variar, não exigir churn aleatório ou usar sucesso para inferi-lo |
| PB-T-RAW-MISSING | Nativo sem LOCAL fora da tx → zero rows scoped/write negada/GUC null-vazio, PID registrado. Probe isolado não substitui witness de cleanup same-backend |
| PB-T-ROLLBACK | Write seguida erro/rollback → oracle independente sem write, próximo tenant/contexto corretos após backend release; substituição não prova limpeza LOCAL |
| PB-T-OVERLAP | Dois frontends/tx em barreiras determinísticas → PIDs distintos/dados A/B isolados e contextos de callback corretos simultaneamente |
| PB-T-REUSE | Release normal sem reset e nova tx no mesmo PID comprovado → LOCAL ausente/próximo tenant íntegro; não aceitar DISCARD ALL como explicação do cleanup transaction |
| PB-T-CHURN | Schedule causal F1/F2/F3 abaixo força mesmo frontend migrar P1→P2; mesmo prepared frontend funciona por tracking/rewrite, rows/PID corroborados, não mera reconexão de frontend |
| PB-T-LRU | Cap2, três SQL estruturalmente distintos no mesmo backend/tx → primeiro presente→evicted→presente após reexecução, rows tenant corretas. Inventário não preparado/filtrado por SQL próprio; nome backend PGBOUNCER_N não é nome frontend |
| PB-T-SQL-PREPARE | PREPARE/EXECUTE/DEALLOCATE nominal não reescritos: controle negativo força backend diferente, EXECUTE ausente/erro esperado. Sucesso acidental não vira suporte; limpar statements/conexões antes do próximo caso |
| PB-T-RESET-TRACK | DISCARD ALL/DEALLOCATE ALL fora de tx, tracking/inventário observado na sessão/backend correto; novo comando protocolo/handle para recuperação. Handle pg antigo não recebe retry fictício |
| PB-T-LEASE | Boundary fechado conforme API existente, não executar handles preparados/builder escapados após lease; nenhuma nova API/revogação ou interceptação transparente de objeto retido |
| PB-T-RECONNECT | Console RECONNECT alias owned entre tx terminadas → backend antigo fecha/PID novo/prepared+tenant novo; não replay nem conclusão sobre lost-ACK |
| PB-T-CAP0 | T-CAP0 força backend diferente com protocolo nomeado; classificar falha/sucesso acidental corretamente como counterproof unsupported, não PASS de suporte ou substituto do T-BASE |
| PB-T-TIMEOUT | statement_timeout LOCAL fechado → erro/rollback/próximo tenant/oracle dados e contexto/identidades; holds liberados em prazo, sem atribuir timeout query a cancelamento protocolo |
| PB-T-CONTROLS | Contraprovas dataset/missing-row/policy antes companion, restauradas. Unitários rejeitam PID ausente/igual no churn, inventário preparado inexistente, catálogo/config/role errados e IDs missing/duplicate/unknown; Docker fake cobre aquisição parcial e teardown |
| PB-T-CLEANUP | SIGINT/SIGTERM antes/depois acquire/readiness failure/query failure/companion interrompido, finally independe sinal; todos recursos owned ausentes, primário+cleanup conservados; zero exit0 com resíduos/incerteza |

### Schedule obrigatório: churn e LRU

Preaquecer por ações observáveis, não sleep: F1 abre tx/prepared em P1; F2 abre e
segura P2; F3 aguarda backend. F1 commit libera P1; esperar ACK/witness F3 já em
tx em P1. F2 commit libera P2; F1, **mesmo frontend/nome**, inicia tx e executa
em P2. Registrar ordem/barreiras/PIDs/holds; se witnesses não acontecerem, schedule
falhou, não classificar churn concluído. Não aumentar pools ou mudar config para
obter PASS. Finally libera todos holds mesmo no timeout.

LRU: uma tx/backend, cap2, três SQL diferentes com marcadores fechados. Consultar
`pg_prepared_statements` por query **não preparada**, mesmo PID, filtrando SQL
próprio. Não comparar frontend name com `PGBOUNCER_{unique_id}` nem contar setters/
statements alheios. Primeiro deve estar presente antes de eviction, ausente depois,
presente após reexecução. Stats console só corroboram; nenhum contador inventado.
SQL PREPARE segue unsupported transaction e statement pooling está excluído porque
o contrato é multistatement; schema qualificado, sem depender de search_path.

## Oracle, lifecycle físico e relatório

Wrapper privado sem alterar harness existente: antes do companion, usar API pública
PG preflight/acquire/ready/setupRls/oracle/counterproofs/endpoint. Correlacionar
container/rede/labels/membership único por inspect, snapshot privado; companion na
mesma rede, host PG interno verificado. Com companion ativo, wrapper verifica dois
IDs exatos/mounts/imagens/labels/endpoints antes de cada ação; **não** chamar métodos
PostgresFixture que revalidam rede, incluindo endpoint/oracle/cleanup. Witness app
direto usa endpoint já capturado, sem admin SQL arbitrário. Evidence é output, não
autoridade para destruir recursos. Nenhuma segunda rede no PG.

Expected dataset canônico/erros independentes do executor; SQL protegido role real,
auth/principal fora de RLS. Oracle segregado antes/depois valida persistência e
catálogo, sem rodar trabalho protegido como admin. Contexto LOCAL é medido no mesmo
backend saudável antes/depois; PID novo não prova limpeza. Inventário prepared
é sessão/backend-local, não usar console/admin conectado em outro backend como oracle.

Intent de recurso antes create, IDs depois; lost response só reconciliado por
nome único+labels+inspect. Teardown finally: liberar barreiras → rollback/fechar
frontends → controle/witness → remover companion com ownership/ausência comprovados
→ membership PG-only → oracle PG original → cleanup original → verificar ambos IDs/
rede/process groups/pools/scratches/leases ausentes. Cleanup deadline independente
do sinal abortado; sem prune/remoção ampla ou membro estrangeiro. Oracle bloqueado
não dispensa cleanup seguro; erro combinado preserva primário e cleanup.

Report versionado fechado: run/source/pins/config-template hashes/imagens/perfil/
caseId/ações/PIDs/identidades frontend opacas/fases BEGIN-LOCAL-query-COMMIT-ROLLBACK,
contadores causais/SQLSTATE allowlisted/inventário próprio/catálogo antes-depois/
exits/cancelamento/cleanup. Reject unknown/missing/duplicate IDs/configs; completefalse
até todos witnesses aplicáveis. Sanitizar antes de persistir: nenhum segredo/DSN/
auth_file/conninfo/raw Docker-config/SQL livre/params/env/error livre. Contagem de
logs ou config textual não comprova capability. Fonte023 não conta como execução026.

## Allowlist futura exata, ownership e sequência

Só após024 encerrar QA/liberar ownership e coordenador admitir etapa; nenhuma
edição desses paths agora. Um Dev comum025/026 escreve arquivos compartilhados:

- `packages/tenancy/tests/support/pgbouncer-fixture.ts`
- `packages/tenancy/tests/support/pgbouncer-cases.ts`
- `packages/tenancy/tests/support/pgbouncer-report.ts`
- `packages/tenancy/tests/pgbouncer-fixture.test.ts`
- `packages/tenancy/tests/pgbouncer-report.test.ts`
- Próprio026: `packages/tenancy/tests/pgbouncer-transaction.integration.ts`.
- Próprio025, não editável por026 por inércia:
  `packages/tenancy/tests/pgbouncer-session.integration.ts`.
- Integrador único: `packages/tenancy/scripts/run-tests.mjs` somente adicionar
  `pg-bouncer-session`→`pgbouncer-session.integration.js` e
  `pg-bouncer-transaction`→`pgbouncer-transaction.integration.js` ao mapa lanes;
  `packages/tenancy/scripts/checked-tooling.test.mjs` só assert dessas duas entradas
  se necessário; preservar supervisão/lease/receipt/RUNTIME_RESULT.

Sem manifest/lock/dependency/npm script/export novo; INI é dado privado gerado em
helper permitido, não arquivo config adicional. Não alterar core21/src/pg executor/
compile-checked/harness/SQL fixtures/probes/helpers023/024/README/compatibility.
Coordenador mantém story/ledger/seleção. Evidência QA futura em
`docs/qa/evidence/026-pgbouncer-transaction/`. Leitura do mapa runner/tsconfig glob
não mostrou gap extra de path; isso não garante implementação. Se API/harness
insuficiente, parar e reconciliar **antes** de qualquer ampliação.

DAG: fontes/entrypoint/permissões comprováveis → liberação ownership024/admissão
coordenador → implementação fixtures/casos/contraprovas e integração serial →
preprovisionamento exato/preflight local → freeze coerente025/026 → rodada QA
independente agrupada → pareceres por modo/cleanup. Gates comuns uma vez por
snapshot, sem autoretest autor/principal. Session025 não autoriza transaction026
por analogia; mesmo freeze não significa mesmo resultado.

Comandos existentes futuros (workdir x02 explícito, runtime pinado e ambiente owned):
`npm run lint`, `npm run typecheck`, `npm run test:tooling`, `npm test`,
`npm run build`. Comando **PROPOSTO, lane inexistente hoje**, somente após checked
compile normal e receipt válido, não invocação direta de `.test-dist`:

```sh
node packages/tenancy/scripts/run-tests.mjs pg-bouncer-transaction
```

Sem novo wrapper/pack authority/dependência Node, sem bootstrap/pull argv inventado.
Reaproveitar020/022/023 por impacto, não replay sem motivo. Rerun só por finding,
código ou schedule corrigido e motivo registrado; parser/metadata é falha própria,
usar brutos saneados se suficientes. ALL01 futuro prova composição instalada pelo
mesmo artefato; estas lanes source não provam Nest/pooler, postgres.js ou installed.

## Checklist, parecer e parada

- [x] Coordenador vincular aceites/hash, liberar ownership024 e admitir Ready.
- [x] Resolver proveniência/entrypoint/permissões/identidades reais antes workload.
- [x] Implementar allowlist sem mudar frozen e fechar catálogo/configs/freeze.
- [x] QA independente executar ACs, contraprovas e cleanup, sem waiver segurança.
- [x] Coordenador fechar com limites e status corretos; sem autoaprovação.

**PO GO_CONDITIONAL documental mantido para RUNTIME; Ready liberada para autoria
test-only** pelos preflights de código/aprovação de etapa ainda declarados.
Pg-only não depende da aprovação funcional04, mas respeita freeze/QA024 ativa antes
de tocar compartilhados. Não é entrega pooler por docs, tag ou source pg histórico.
Novos paths/pins/infra não são inferidos deste parecer.

File List desta missão: somente esta story e025. Execução1 SM/PO conjunta, motivo
novo: preparar session/transaction pelo desenho0016, sem replay023/024 ou gates,
compilers/npm/install/pull/Docker/SQL/recursos/subagentes. Memória consultada:
**sim, via resumo do coordenador**, scope X02/closure022/023/024 QA2. Fontes externas
reutilizadas: PgBouncer1.26.1 config versionada+docs rolling, sem alegar runtime.
Stop: Drafts+pareceres+paths/hashes; nenhuma Ready unilateral ou aprovação produto.

## Consolidação do coordenador, 10/11/2026

Checklist fechado: os 5 itens desta story estão concluídos. QA independente
(subagente dedicado, sem participação na autoria) deu **PASS** — releu story
completa, desenho025-026, reexecutou todos os gates (lint/typecheck/build/
test:tooling 37/37/npm test 2261/2261/unitários fixture-report 16/16 sem
regressão em025) e a lane real 2× contra Docker (32/32 casos, 18 caseIds
distintos, 3/3 negativos), **mais um loop isolado de 25 execuções do CHURN**
(excedendo as 15 do autor) sem nenhuma falha — supera a barra normalmente
exigida e dá confiança adicional específica contra a flakiness que já havia
sido encontrada e corrigida uma vez nesta mesma rodada.

- **O que está realmente entregue:** os 18 casos `PB-T-*` (incluindo CHURN
  com schedule de 3 frontends/2 backends e LRU com cap de prepared
  statements, os dois mais arriscados da story), variante `T-CAP0` isolada,
  matriz SIGINT/SIGTERM/setup-failure, perfis uuid/override para os 7 casos
  com variante — tudo validado contra Docker/PgBouncer/PostgreSQL reais, não
  mock, em duas execuções completas da lane mais a verificação adicional de
  CHURN. Generalização de `PoolVariant` em `pgbouncer-fixture.ts` sem
  regressão confirmada na story025 (já Done).
- **Achados reais corrigidos no processo** (documentados no Dev Agent
  Record e reconfirmados pela QA, não apenas alegados): PgBouncer renomeia
  prepared statements para `PGBOUNCER_N` (exigiu trocar o filtro de nome
  para texto SQL); `DISCARD ALL` não roda dentro de transação; a técnica de
  "forçar backend diferente" precisou ser invertida (ocupar a vaga liberada,
  não a que já estava livre); e uma race real no schedule de CHURN, corrigida
  com uma barreira adicional e validada por 25 execuções sem falha.
- **O que isto NÃO é:** GO para runtime de produção. A suíte test-only
  validada aqui foi sob aprovação pontual do usuário para esta etapa
  específica ("vamos iniciar o x2"), não autoriza preprovisionamento
  contínuo, pipeline oficial, ou execução adicional sem nova aprovação
  explícita — mesmo limite já aplicado à story025.
- **Pendências herdadas para rodadas futuras** (não bloqueiam este
  fechamento): nenhuma identificada como bloqueante pela QA; o canal
  ASCII-only de `docker cp` (compartilhado com 025) permanece não exercitado
  contra bytes >0x7F reais, mas os dados gerados por esta story continuam
  sempre ASCII.
- **Status final desta etapa:** Done. Ambas as stories do par 025/026
  (X02-02 session, X02-03 transaction) estão agora fechadas com QA
  independente PASS.

Memória consultada: sim, via todo o histórico desta sessão (pivô Temporal,
fechamento de story025 rodada2, início e execução completa de story026 do
zero, incluindo o despacho do subagente de QA independente e seu veredito
PASS com verificação extra do CHURN).

## Dev Agent Record — autoria completa + execução real, 10/11/2026

**Escopo desta rodada:** implementação completa da allowlist (18 casos
`PB-T-*`, incluindo CHURN/LRU/CAP0) e execução real contra Docker, rodada 2x
para idempotência, com gates completos. Diferente da rodada 025 original,
aqui a implementação já nasceu com execução real incluída (autorização
explícita do usuário concedida antes de começar).

### File List

- `packages/tenancy/tests/support/pgbouncer-fixture.ts` — generalizado para
  `PoolVariant = SessionVariant | TransactionVariant`; `TRANSACTION_VARIANTS`
  (`T-BASE`, `T-CAP0`) adicionadas sem alterar `SESSION_VARIANTS` existente.
- `packages/tenancy/tests/support/pgbouncer-cases.ts` — `preflightWitness`
  fatorado (compartilhado por `PB-S-PREFLIGHT`/`PB-T-PREFLIGHT`, sem mudar
  comportamento session); `TRANSACTION_CASE_IDS`/`runTransactionCase` (18
  casos) + `churnSchedule`/`lruSchedule`/`runCap0Case` (novo).
- `packages/tenancy/tests/pgbouncer-transaction.integration.ts` — entrypoint
  da lane `pg-bouncer-transaction`, executado de verdade (novo).
- `packages/tenancy/scripts/run-tests.mjs` — entrada `pg-bouncer-transaction`
  adicionada ao mapa `lanes`.

### Achados reais do processo (não eram conhecidos antes desta rodada)

1. **PgBouncer renomeia prepared statements nomeados para `PGBOUNCER_N`.**
   Confirmado empiricamente contra o PgBouncer real: o nome escolhido pelo
   cliente (`{name, text}` do node-postgres, protocolo Parse/Bind) nunca
   aparece em `pg_prepared_statements.name` — PgBouncer sempre usa seu
   próprio esquema interno. PB-T-LRU e PB-T-RESET-TRACK foram corrigidos
   para filtrar por **texto do SQL** (`pg_prepared_statements.statement`),
   não por nome — exatamente o que o desenho §4 já advertia ("não comparar
   nomes frontend com `PGBOUNCER_{unique_id}`"), mas que só ficou claro na
   prática ao rodar contra Docker real.
2. **`DISCARD ALL` não roda dentro de transação** (erro nativo do Postgres).
   PB-T-RESET-TRACK foi redesenhado para rodar fora de `BEGIN`/`COMMIT`
   (autocommit por statement), com `SET` em vez de `SET LOCAL` para o
   marcador de contaminação (LOCAL não persiste fora de uma transação).
3. **Forçar "backend diferente" exige ocupar o backend liberado, não o que
   ainda está livre.** A primeira versão de PB-T-SQL-PREPARE tentava manter
   um `holder` segurando sua própria vaga desde o início — mas com
   `pool_size=2` isso deixa só UMA vaga livre durante toda a vida do caso,
   então a segunda transação do `client` inevitavelmente reusa essa mesma
   vaga (não há terceira vaga para "forçar" nada). Corrigido reaproveitando
   o reuse LIFO já comprovado por PB-T-REUSE: `client` libera sua vaga,
   `holder` reivindica exatamente essa vaga liberada (confirmado por
   assert), e só então `client` é forçado para a única vaga restante.
4. **Race real no schedule de CHURN** (3 frontends F1/F2/F3 sobre 2
   backends): a primeira versão liberava o commit de F3 assim que F3
   confirmava ter tomado P1, **antes** de F1 confirmar ter capturado P2 —
   deixando P1 e P2 livres quase simultaneamente e disputando o reuse LIFO.
   Falhou de forma intermitente (passou 2x, falhou na 3ª tentativa
   isolada). Corrigido com uma barreira adicional (`f1SecondCaptured`): F3
   só pode liberar P1 depois que F1 prova ter capturado P2 com segurança.
   Validado com **15/15 execuções isoladas** do caso após o fix, sem
   nenhuma falha.
5. **PB-T-CAP0 (counterproof, não suporte):** com `max_prepared_statements=0`,
   a execução nomeada **não falhou** — classificado corretamente como
   `cap0-accidental-success` no report, nunca como PASS de suporte prepared
   (conforme a story exige explicitamente).

### Verificação

- `npm run lint` / `npm run typecheck` / `npm run build` — limpos.
- `npm run test:tooling` — 37/37 (uma execução teve 1 teste cancelado por
  timeout transitório do sistema sob carga de Docker; reexecução imediata
  deu 37/37 limpo, sem relação com código desta story).
- `npm test` (suíte default) — 2261/2261, sem regressão.
- **Lane real `pg-bouncer-transaction` rodada 2× contra Docker**: ambas
  `complete:true`, `cleanup:{companionAbsent:true,pgAbsent:true}`, **32/32
  entradas em `cases[]` `ok:true`** (18 `caseId` distintos: 7 com 3
  variantes de perfil cada = 21, mais 11 únicos = 32), **3/3 negativos**
  (`--pbt-setup-failure-child` exit1, `--pbt-sigint-child` exit130,
  `--pbt-sigterm-child` exit143) todos com `independentAbsence:true`.
  Ausência física de resíduo confirmada manualmente (`docker ps -a`/
  `docker network ls`) após cada execução, zero containers/redes residuais.
- CHURN validado isoladamente 15× consecutivas pós-fix, sem falha.

Memória consultada: sim (todo o histórico desta sessão — pivô Temporal,
rodada 2 de story025, e o início desta story026 do zero). Stop: autoria e
execução real entregues; aguardando QA independente (não autoaprovado).

## QA Record — revisão independente, 10/11/2026

**Veredito: PASS.** Revisora não participou da implementação desta story;
releu integralmente story026 (incluindo o Dev Agent Record com os 5 achados
do autor), story025 (padrão já aprovado de fixture/report/console/signal-matrix
compartilhado), ADR0016, desenho025-026 (`§4 Scheduling determinístico
transaction`) e `.claude/rules/story-lifecycle.md` antes de reverificar tudo
por conta própria. Nenhuma claim do autor foi aceita sem reverificação direta.

### Diff real desta rodada (nada commitado)

`git status --porcelain` confirmou exatamente os 4 arquivos esperados
modificados/novos da allowlist (`pgbouncer-fixture.ts`, `pgbouncer-cases.ts`,
`run-tests.mjs` modificados; `pgbouncer-transaction.integration.ts` novo) mais
esta própria story. Nenhum arquivo fora da allowlist tocado.
`pgbouncer-session.integration.ts` (próprio da story025, proibido editar por
inércia) confirmado **intocado**: `git diff --stat` vazio para esse arquivo.
Cada diff foi lido linha a linha (`pgbouncer-fixture.ts`: 18 linhas, puramente
aditivo — `SESSION_VARIANTS`/`S-BASE`/`S-REUSE1` preservados textualmente,
apenas `TRANSACTION_VARIANTS`/`PoolVariant` acrescentados; `run-tests.mjs`:
1 linha, exatamente a entrada de lane autorizada; `pgbouncer-cases.ts`: 468
linhas, o grosso da implementação nova) antes de qualquer reexecução.

### Reconfirmação independente de cada claim do autor

- **Rename `PGBOUNCER_N` / filtro por texto SQL**: confirmado por leitura —
  `preparedStatementTexts` consulta `pg_prepared_statements` filtrando pela
  coluna `statement` (texto SQL), nunca `name`; usado corretamente por
  `PB-T-LRU` e `PB-T-RESET-TRACK`. Nenhuma comparação de nome frontend com
  `PGBOUNCER_{unique_id}` encontrada no código.
- **`DISCARD ALL` fora de transação**: confirmado — o bloco de `PB-T-RESET-TRACK`
  não contém `BEGIN`/`COMMIT` ao redor do `DISCARD ALL`; usa `SET` (não `SET
  LOCAL`) para o marcador de contaminação, consistente com autocommit
  per-statement fora de uma tx.
- **`PB-T-SQL-PREPARE` força backend diferente via reuse LIFO, não timing
  acidental**: tracei a sequência completa — `client` abre tx em `pidFirst`,
  prepara nominal, `COMMIT` (libera `pidFirst`); `holder` conecta e abre tx,
  `assert.equal(holderPid, pidFirst)` prova que o reuse LIFO já comprovado por
  `PB-T-REUSE` deu a `holder` exatamente o backend liberado; só então `client`
  abre nova tx e `assert.notEqual(pidSecond, pidFirst)` prova que foi para o
  único outro backend (determinístico dado `max_db_connections=2` e apenas 1
  backend em uso neste ponto, não corrida de timing). `EXECUTE` do nome
  nominal rejeitado via `assert.rejects`, SQLSTATE capturado para o report.
- **`PB-T-CHURN`: barreira adicional `f1SecondCaptured` elimina a race
  original**: tracei as 7 barreiras (`f1Ready`, `f1CanCommit`, `f2Ready`,
  `f2CanCommit`, `f3InP1`, `f3CanCommit`, `f1SecondCaptured`) e o fluxo de
  `orchestrate`. Confirmado que F3 só pode liberar P1 (via `f3CanCommit`,
  resolvido pelo `orchestrate` somente após `f1SecondCaptured`) depois que F1
  prova ter capturado P2 com segurança — elimina a corrida original (P1/P2
  livres quase simultaneamente disputando reuse LIFO). **Revalidado
  empiricamente, não apenas por leitura**: escrevi um script ad-hoc
  (`/tmp/qa026-churn/churn-loop.mjs`, apagado após uso) que importou
  `runTransactionCase`/`PostgresFixture`/`PoolerFixture` de `.test-dist` e
  rodou **apenas `PB-T-CHURN`, 25 vezes consecutivas**, contra um único
  companion/pooler `T-BASE` adquirido uma única vez (sem recriar Docker a cada
  iteração). Resultado: **25/25 passaram, zero falha** — supera e corrobora o
  15/15 relatado pelo autor, sem nenhuma intermitência residual observada.
- **`PB-T-CAP0` usa companion dedicado, nunca o `T-BASE` compartilhado**:
  confirmado em `pgbouncer-transaction.integration.ts` — `pooler` (T-BASE) é
  `cleanup()`-ado antes de `cap0Pooler` (variant `'T-CAP0'`) sequer ser
  instanciado/adquirido; `runCap0Case` roda contra o endpoint do `cap0Pooler`
  isoladamente. O resultado observado na lane real foi
  `phases: ["cap0-dedicated-companion", "cap0-accidental-success"]` e
  `counters.capZeroSupportClaimed: 0` — classificado corretamente como
  counterproof, nunca como PASS de suporte prepared.
- **Lane real rodada 2× contra Docker**: ambas as execuções desta revisora
  (independentes das do autor) deram `complete:true`,
  `cleanup:{companionAbsent:true,pgAbsent:true}`, **32/32 entradas em
  `cases[]` `ok:true`**, **exatamente 18 `caseId` distintos** (7 com 3
  variantes de perfil = 21: `AUTH`/`ROLE-CRUD`/`ABA`/`RAW-MISSING`/
  `ROLLBACK`/`OVERLAP`/`LEASE`; 11 com 1 variante = 11), **3/3 negativos**
  (`--pbt-setup-failure-child` exit1, `--pbt-sigint-child` exit130,
  `--pbt-sigterm-child` exit143) todos com `independentAbsence:true` —
  confirmado por parsing programático do JSON em ambas as execuções
  (resultados idênticos entre rodadas).

### Reexecução própria, do zero

Todos os comandos abaixo foram rodados por esta revisora, Node `v26.13.0` via
nvm (não reaproveitando nenhum output do autor):

1. `npm run lint` — limpo (oxlint --deny-warnings, 0 ocorrências).
2. `npm run typecheck` — `TYPECHECK: CLEAN; nativeExit=0; accepted=0;
   unexpected=0; admission=CLEAN`.
3. `npm run pretest` — `TYPECHECK: CLEAN`, `ADMISSION: CLEAN`, `EMISSION:
   nativeExit=0; artifacts=126`, `PREPARE: wrapperExit=0`.
4. `npm run build` — `TYPECHECK: CLEAN`, `EMISSION: nativeExit=0;
   artifacts=102`.
5. `npm run test:tooling` — **37/37 passando**.
6. `npm test` (suíte default completa) — **2261/2261 passando**, exit 0,
   `RUNTIME_RESULT` com `exit:0`.
7. `node --test .test-dist/tests/pgbouncer-fixture.test.js
   .test-dist/tests/pgbouncer-report.test.js` — **16/16 passando**, zero
   regressão na suíte unitária compartilhada com story025.
8. `docker image inspect
   edoburu/pgbouncer@sha256:3e89f38939cf42bb3639563e758a0d6f8a06f674bae790bf50c6415bf54d14ed`
   — imagem já pull'ada localmente; `Id`/`Os`/`Architecture` batem com
   `linux/arm64` e o digest usado como `X02_PGBOUNCER_IMAGE_ID`.
9. **Lane real contra Docker, rodada 1**:
   `X02_PGBOUNCER_IMAGE_ID=sha256:3e89f38...4d14ed node
   scripts/run-tests.mjs pg-bouncer-transaction` — exit 0; JSON parseado
   programaticamente (ver contagens acima).
10. Verificação física de resíduo pós-lane: `docker ps -a --filter
    name=rls005-pb-c`, `docker ps -a --filter name=rls004-c`, `docker
    network ls --filter name=rls004-n-` — **todos vazios**.
11. **Lane real rodada 2** (idempotência): mesmo comando repetido — resultado
    idêntico (32/32 `ok:true`, 18 caseIds distintos, mesmos 3 negativos) e
    resíduo zero novamente.
12. **Loop isolado de `PB-T-CHURN`, 25× consecutivas**, contra um único
    companion adquirido uma vez (ver detalhes acima) — **25/25 OK, zero
    falha**. Resíduo físico verificado e zero após o loop.

Nenhuma limpeza manual de resíduo Docker foi necessária em nenhum momento
desta revisão (lane rodada 1, lane rodada 2, ou loop de CHURN) — todas as
verificações `docker ps -a`/`docker network ls` já vieram vazias.

### Avaliação dos 7 critérios do projeto e do GO_CONDITIONAL (ADR0016)

Code review (diff linha a linha dos 4 arquivos + leitura completa do novo
entrypoint), testes unitários (16/16, sem regressão session025), ACs
transaction (32 execuções de caso + loop dedicado de 25× para o caso de maior
risco de flakiness, todos contra Docker real), ausência de regressão (suíte
completa 2261/2261), segurança (role sem superuser/BYPASSRLS confirmada em
`PB-T-ROLE-CRUD`, cross-tenant write negado, app não acessa console admin,
controle não acessa alias de dados via `preflightWitness` compartilhado,
report sanitizado sem DSN/senha/auth_file), documentação (story/ADR/desenho
coerentes com o código) — todos satisfatórios. Performance não é alvo nesta
etapa. Runtime de produção permanece corretamente **BLOCKED** por desenho
(fora do escopo desta autoria test-only), o que é esperado, não um achado.

### Achados desta rodada

Nenhum achado bloqueante. Observação não bloqueante: diferente de
`OBS025-QA-02` (herdado de session025, onde `PB-S-CHURN`/`PB-S-RECONNECT` têm
implementação idêntica), aqui `PB-T-CHURN` e `PB-T-RECONNECT` têm
implementações claramente distintas (schedule causal multi-frontend vs.
console `RECONNECT` simples) — não é um achado, apenas uma nota de que a
observação de session025 não se repete em transaction026.

### Gate

`docs/qa/gates/026-pgbouncer-transaction.yml` (novo) — `gate: PASS`,
`integrated_verdict: PASS`, sem waiver de segurança.

Memória consultada: não (contexto integral veio da leitura desta sessão —
story026 completa incluindo o Dev Agent Record, story025, ADR0016,
desenho025-026, `story-lifecycle.md`, os 4 arquivos de diff e suas
reexecuções). Stop: parecer entregue; transição de status e consolidação de
limites seguem sendo decisão exclusiva do coordenador, registradas aqui apenas
como reflexo do veredito desta QA.
